import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));

test('manifest has a stable id', () => {
  assert.equal(manifest.id, './');
});

test('manifest has a 192 PNG and a 512 maskable PNG, and the files exist', () => {
  const find = (size, purpose) => manifest.icons.find((i) => i.sizes === size && i.type === 'image/png' && (i.purpose || 'any') === purpose);
  assert.ok(find('192x192', 'any'), '192x192 PNG icon');
  assert.ok(find('512x512', 'any'), '512x512 PNG icon');
  assert.ok(find('512x512', 'maskable'), '512x512 maskable PNG icon');
  for (const i of manifest.icons) assert.ok(statSync(join(root, i.src)).isFile(), `${i.src} exists`);
});

test('viewport resizes content with the on-screen keyboard', () => {
  assert.match(readFileSync(join(root, 'index.html'), 'utf8'), /interactive-widget=resizes-content/);
});
