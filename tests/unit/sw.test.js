import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const src = readFileSync(join(root, 'sw.js'), 'utf8');

function precached() {
  const m = src.match(/const FILES = \[([\s\S]*?)\];/);
  assert.ok(m, 'sw.js declares const FILES = [...]');
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('CACHE is v5', () => {
  assert.match(src, /const CACHE = 'maple-paprika-v5'/);
});

test('CACHE is a versioned maple-paprika name', () => {
  const m = src.match(/const CACHE = '([^']+)'/);
  assert.ok(m, 'sw.js declares const CACHE');
  assert.match(m[1], /^maple-paprika-v\d+$/);
});

test('FILES precaches the shell, styles, manifest and icons', () => {
  const files = precached();
  for (const f of ['./', './index.html', './manifest.webmanifest', './css/styles.css',
    './icons/logo.svg', './icons/icon-180.png', './icons/icon-512.png',
    './icons/icon-192.png', './icons/icon-512-maskable.png']) {
    assert.ok(files.includes(f), `FILES is missing ${f}`);
  }
});

test('FILES precaches every .js file under js/', () => {
  const files = precached();
  const js = walk(join(root, 'js'))
    .filter((p) => p.endsWith('.js'))
    .map((p) => './' + relative(root, p).split(sep).join('/'));
  assert.ok(js.length > 0);
  for (const f of js) assert.ok(files.includes(f), `FILES is missing ${f}`);
});

test('every precached local file exists', () => {
  for (const f of precached()) {
    if (f === './' || f.startsWith('http')) continue;
    assert.ok(statSync(join(root, f)).isFile(), `${f} does not exist`);
  }
});
