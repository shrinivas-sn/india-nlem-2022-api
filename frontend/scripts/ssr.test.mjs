import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..');
const SSR_ENTRY = join(FRONTEND, 'dist-ssr', 'entry-server.js');

test('SSR renders every public route and 404 without errors', async () => {
  assert.ok(existsSync(SSR_ENTRY), 'dist-ssr/entry-server.js must exist before ssr test');
  const { render } = await import(pathToFileURL(SSR_ENTRY).href);
  const pkg = JSON.parse(readFileSync(join(FRONTEND, 'package.json'), 'utf8'));
  assert.ok(pkg.name);

  for (const route of [
    '/',
    '/nlem-2022-list',
    '/docs',
    '/playground',
    '/guides',
    '/guides/querying-pst-levels-and-therapeutic-sections',
    '/status',
    '/about',
  ]) {
    const html = render(route, 'https://india-nlem-2022-api.vercel.app');
    assert.ok(html.includes('<h1>'), `${route} missing <h1>`);
    assert.ok(html.includes('NLEM 2022 Essential Medicines API'), `${route} missing brand header`);
    if (route === '/nlem-2022-list') {
      assert.ok(html.includes('NLEM 2022 medicine list'), '/nlem-2022-list missing H1');
    }
  }

  const notFound = render('/nonexistent-route', 'https://india-nlem-2022-api.vercel.app');
  assert.ok(notFound.includes('Page not found'));
});
