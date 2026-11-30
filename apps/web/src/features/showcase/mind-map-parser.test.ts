import { describe, expect, it } from 'vitest';
import { parseMermaidMindMap } from './mind-map-parser';

describe('parseMermaidMindMap', () => {
  it('parses a flowchart tree with frontmatter, line breaks, and dashed planned classes', () => {
    const source = [
      '```mermaid',
      '---',
      'config:',
      '  flowchart:',
      '    curve: linear',
      '---',
      'flowchart LR',
      '  root("Platform") --> gov("Governance")',
      '  gov --> support("Support<br/>Tenants and channels")',
      '  root --> future("Roadmap")',
      '  future --> planned("API switch<br/>Planned scope")',
      '  classDef control fill:#f8f0df',
      '  classDef planned fill:#faf7f0,stroke-dasharray:5 4',
      '  class gov,support control',
      '  class future,planned planned',
      '  linkStyle default stroke:#687d8a',
      '```',
    ].join('\n');

    const parsed = parseMermaidMindMap(source);
    expect(parsed).not.toBeNull();
    expect(parsed?.nodeCount).toBe(5);
    expect(parsed?.root.title).toBe('Platform');
    expect(parsed?.root.children.map((child) => child.id)).toEqual(['gov', 'future']);
    expect(parsed?.root.children[0].tone).toBe('control');
    expect(parsed?.root.children[0].children[0]).toMatchObject({
      id: 'support',
      title: 'Support',
      lines: ['Tenants and channels'],
      tone: 'control',
      dashed: false,
    });
    expect(parsed?.root.children[1].children[0]).toMatchObject({
      id: 'planned',
      title: 'API switch',
      lines: ['Planned scope'],
      tone: 'planned',
      dashed: true,
    });
  });

  it('returns null for non-tree graphs or unsupported directives so Mermaid fallback stays active', () => {
    const dag = '```mermaid\nflowchart LR\na-->b\na-->c\nb-->d\nc-->d\n```';
    expect(parseMermaidMindMap(dag)).toBeNull();

    const sub = '```mermaid\nflowchart LR\nsubgraph s\na-->b\nend\n```';
    expect(parseMermaidMindMap(sub)).toBeNull();
  });
});
