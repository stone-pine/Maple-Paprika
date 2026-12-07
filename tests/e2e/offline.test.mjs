// Service worker: installs, precaches every file listed in sw.js, and the app loads offline.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launch, tid } from './helpers.mjs';
import { ROOT } from './server.mjs';

let env;
before(async () => { env = await launch({ serviceWorkers: 'allow' }); });
after(async () => { await env.close(); });

test('service worker precaches the shell and the app works offline', async () => {
  const src = readFileSync(`${ROOT}sw.js`, 'utf8');
  const cacheName = src.match(/const CACHE = '([^']+)'/)[1];
  const files = [...src.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const { context, page, errors } = await env.newPage();
  try {
    await page.goto(env.base);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(async (name) => (await caches.keys()).includes(name) && (await (await caches.open(name)).keys()).length > 30, cacheName, { timeout: 15000 });
    const cached = await page.evaluate(async (name) => (await (await caches.open(name)).keys()).map((r) => new URL(r.url).pathname), cacheName);
    for (const f of files) {
      const path = f === './' ? '/' : '/' + f.slice(2);
      assert.ok(cached.includes(path), `${path} is precached`);
    }
    await context.setOffline(true);
    await page.reload();
    await tid(page, 'mode-solo').waitFor();
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
