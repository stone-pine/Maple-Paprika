import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashString, createRng, shuffle } from '../../js/core/rng.js';
import { TOPICS, MIXED, topicById } from '../../js/core/topics.js';

const seq = (r, n = 5) => Array.from({ length: n }, () => r());

test('same seed gives same sequence', () => {
  assert.deepEqual(seq(createRng(42)), seq(createRng(42)));
});
test('different seeds differ', () => {
  assert.notDeepEqual(seq(createRng(1)), seq(createRng(2)));
});
test('values in [0,1)', () => {
  for (const v of seq(createRng(7), 1000)) assert.ok(v >= 0 && v < 1);
});
test('string seed equals hashed seed', () => {
  assert.deepEqual(seq(createRng('abc')), seq(createRng(hashString('abc'))));
});
test('hashString is uint32 and stable (FNV-1a)', () => {
  assert.equal(hashString(''), 0x811c9dc5);
  assert.equal(hashString('a'), 0xe40c292c);
});
test('shuffle is a deterministic non-mutating permutation', () => {
  const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const copy = [...input];
  const out = shuffle(input, createRng(5));
  assert.deepEqual(input, copy);
  assert.notEqual(out, input);
  assert.deepEqual([...out].sort((a, b) => a - b), copy);
  assert.deepEqual(out, shuffle(input, createRng(5)));
});

test('topics', () => {
  assert.deepEqual(TOPICS.map((t) => t.id + ':' + t.prefix),
    ['canada:ca', 'germany:de', 'croatia:hr', 'hungary:hu', 'world:wo', 'science:sc', 'history:hi', 'food:fo']);
  assert.equal(topicById('world').name, 'World & Geography');
  assert.equal(topicById('nope'), undefined);
  assert.equal(MIXED, 'mixed');
});
