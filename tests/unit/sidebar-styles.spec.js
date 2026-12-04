// @vitest-environment node
import { test, expect } from 'vitest';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { build } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import postcss from 'postcss';
import { nativeSidebarStyles } from '../../plugins/sidebar-styles.js';

async function removeFixture(directory) {
  if (
    path.dirname(directory) !== os.tmpdir() ||
    !path.basename(directory).startsWith('preview-sidebar-styles-')
  ) {
    throw new Error('Unexpected fixture directory');
  }
  await fs.rm(directory, { recursive: true, force: true });
}

test('actual application CSS entries bound sidebar utilities and resets before bundling', async () => {
  const workspace = fileURLToPath(new URL('../../', import.meta.url));
  const main = path.join(workspace, 'apps/web/src/main.tsx');
  const ast = parse(await fs.readFile(main, 'utf8'), {
    sourceType: 'module',
    plugins: ['typescript', 'jsx'],
  });
  const imports = ast.program.body.filter(
    (node) => node.type === 'ImportDeclaration' && node.source.value.endsWith('.css'),
  );
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'preview-sidebar-styles-'));
  try {
    const entry = path.join(temporary, 'entry.js');
    await fs.writeFile(
      entry,
      imports
        .map(
          (node) =>
            `import ${JSON.stringify(path.resolve(path.dirname(main), node.source.value).replaceAll('\\', '/'))};`,
        )
        .join('\n'),
    );
    const result = await build({
      configFile: false,
      envFile: false,
      root: workspace,
      logLevel: 'silent',
      plugins: [tailwindcss()],
      css: { postcss: { plugins: [nativeSidebarStyles()] } },
      build: { write: false, minify: false, cssMinify: false, lib: { entry, formats: ['es'] } },
    });
    const css = (Array.isArray(result) ? result : [result])
      .flatMap((bundle) => bundle.output)
      .filter((item) => item.type === 'asset' && item.fileName.endsWith('.css'))
      .map((item) => String(item.source))
      .join('\n');
    const tree = postcss.parse(css);
    const scoped = (node) => {
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (
          parent.type === 'atrule' &&
          parent.name === 'scope' &&
          parent.params === '(.rental-animate-scope) to ([data-admin-content])'
        )
          return true;
      }
      return false;
    };
    const utilities = [];
    tree.walkRules((rule) => {
      if (rule.selector.includes('text-accent-foreground')) utilities.push(rule);
    });
    expect(utilities.length).toBeGreaterThan(2);
    expect(utilities.every(scoped)).toBe(true);
    const resets = [];
    tree.walkRules((rule) => {
      if (
        rule.nodes.some((node) => node.prop === 'box-sizing' && node.value === 'border-box') &&
        /:{1,2}before\b/.test(rule.selector)
      )
        resets.push(rule);
    });
    expect(resets.some(scoped)).toBe(true);
    expect(css).toContain('--asb-font-sans');
    const businessRules = [];
    tree.walkRules((rule) => {
      if (rule.selector.includes('.native-page')) businessRules.push(rule);
    });
    expect(businessRules.length).toBeGreaterThan(0);
    expect(businessRules.every((rule) => !scoped(rule))).toBe(true);
  } finally {
    await removeFixture(temporary);
  }
}, 30000);
