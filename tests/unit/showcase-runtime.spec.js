// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createNativeServer } from '../../packages/platform-server/src/server.js';
import { createShowcaseHandler } from '../../packages/platform-server/src/showcase-server.js';
import { TEST_MODULES, TEST_REGISTRY } from '../fixtures/project-catalog.js';

const fixtures = [];
afterEach(async () => {
  for (const item of fixtures.splice(0)) {
    await item.runtime?.close();
    if (path.dirname(item.root) !== tmpdir() || !path.basename(item.root).startsWith('preview-runtime-'))
      throw new Error('Unsafe fixture root');
    await fs.rm(item.root, { recursive: true, force: true });
  }
});

async function fixture({ compiled = false } = {}) {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'preview-runtime-'));
  const item = { root };
  fixtures.push(item);
  if (compiled) {
    await fs.mkdir(path.join(root, 'web'));
    await fs.writeFile(
      path.join(root, 'web/page-manifest.json'),
      JSON.stringify({
        schemaVersion: 1,
        entries: [
          {
            moduleKey: 'fixture-module',
            pageKey: 'item-groups',
            entry: 'page-assets/groups.js',
            assets: ['page-assets/groups.js', 'page-assets/groups.css', 'page-assets/shared.css'],
          },
        ],
      }),
    );
  }
  item.runtime = createNativeServer({
    dataDirectory: path.join(root, 'data'),
    contentRoot: path.join(root, 'missing-content'),
    pageSourceRoot: root,
    staticRoot: compiled ? path.join(root, 'web') : undefined,
    moduleCatalog: TEST_MODULES,
    componentRegistry: TEST_REGISTRY,
  });
  const store = item.runtime.store;
  item.store = store;
  item.admin = store.bootstrap({
    username: 'runtime-admin',
    displayName: 'Admin',
    password: 'fixture-password',
  });
  item.project = store.createProject(item.admin, {
    id: 'runtime-project',
    name: 'Runtime fixture',
    moduleKey: 'fixture-module',
    sourceId: 'published',
    contentKey: 'missing-content',
    links: [],
    clients: structuredClone(TEST_MODULES[0].initialClients),
  });
  await new Promise((resolve) => item.runtime.server.listen(0, '127.0.0.1', resolve));
  item.base = `http://127.0.0.1:${item.runtime.server.address().port}/api/native/showcase/runtime-project/operation`;
  return item;
}

test('runtime loading is independent of PRD availability and returns no business documents', async () => {
  const item = await fixture();
  const result = await fetch(`${item.base}/item-groups/runtime`);
  expect(result.status).toBe(200);
  expect(await result.json()).toEqual({
    entry: '/src/project-modules/fixture/item-groups/GroupsPage.tsx',
    styles: [],
  });
  // The document endpoint still validates its own source instead of silently returning empty content.
  expect((await fetch(`${item.base}/item-groups`)).status).toBe(503);
  expect((await fetch(`${item.base}/item-groups/markdown`)).status).toBe(503);
});

test('runtime keeps anonymous, explicit grant, revoke and hidden-page boundaries', async () => {
  const item = await fixture();
  const route = `${item.base}/item-transfer/runtime`;
  expect((await fetch(route)).status).toBe(401);
  const user = item.store.createAccount(item.admin, {
    username: 'runtime-reader',
    displayName: 'Reader',
    password: 'fixture-password',
    role: 'member',
  });
  item.store.changePassword(user, { currentPassword: 'fixture-password', password: 'changed-password' });
  const session = item.store.login(user.username, 'changed-password');
  const headers = { cookie: `preview_session=${session.token}` };
  expect((await fetch(route, { headers })).status).toBe(403);
  item.store.setPageGrant(item.admin, item.project.id, 'operation', 'item-transfer', user.id, true);
  expect((await fetch(route, { headers })).status).toBe(200);
  item.store.setPageGrant(item.admin, item.project.id, 'operation', 'item-transfer', user.id, false);
  expect((await fetch(route, { headers })).status).toBe(403);
  const changed = structuredClone(item.store.getProject(item.admin, item.project.id));
  changed.clients[0].pages[0].visible = false;
  changed.clients[0].defaultPage = 'item-transfer';
  item.store.updateProject(item.admin, item.project.id, changed);
  expect((await fetch(`${item.base}/item-groups/runtime`)).ok).toBe(false);
});

test('runtime uses the current compiled entry and styles and rejects an absent build', async () => {
  const item = await fixture({ compiled: true });
  expect(await (await fetch(`${item.base}/item-groups/runtime`)).json()).toEqual({
    entry: '/page-assets/groups.js',
    styles: ['/page-assets/groups.css', '/page-assets/shared.css'],
  });
  await fs.writeFile(
    path.join(item.root, 'web/page-manifest.json'),
    JSON.stringify({ schemaVersion: 1, entries: [] }),
  );
  expect((await fetch(`${item.base}/item-groups/runtime`)).status).toBe(503);
});

test('runtime rechecks the page revision after resolving the entry without reading the content package', async () => {
  const snapshot = vi.fn(() => {
    throw new Error('Runtime must not load PRDs');
  });
  const pageAccess = vi
    .fn()
    .mockReturnValueOnce({ project: { moduleKey: 'fixture-module', revision: 1 } })
    .mockReturnValueOnce({ project: { moduleKey: 'fixture-module', revision: 2 } });
  const handler = createShowcaseHandler({
    store: { authenticate: () => null, pageAccess },
    content: { snapshot },
    cookies: () => '',
    json: vi.fn(),
    moduleCatalog: TEST_MODULES,
    componentRegistry: TEST_REGISTRY,
  });
  await expect(
    handler(
      { method: 'GET', headers: {} },
      {},
      new URL('http://localhost/api/native/showcase/runtime-project/operation/item-groups/runtime'),
    ),
  ).rejects.toMatchObject({ status: 409 });
  expect(pageAccess).toHaveBeenCalledTimes(2);
  expect(snapshot).not.toHaveBeenCalled();
});
