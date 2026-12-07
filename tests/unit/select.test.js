import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  localDateKey, countOptions, pickQuestions, dailyQuestions, reviewQuestions, roundKey,
} from '../../js/core/select.js';
import { createRng } from '../../js/core/rng.js';
import { TOPICS, MIXED } from '../../js/core/topics.js';

function makeBank(perTopic) {
  const bank = [];
  for (const t of TOPICS) {
    for (let i = 1; i <= perTopic; i++) {
      bank.push({ id: `${t.prefix}-${String(i).padStart(3, '0')}`, topic: t.id });
    }
  }
  return bank;
}
const bank = makeBank(10);

test('localDateKey uses local date parts', () => {
  assert.equal(localDateKey(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(localDateKey(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});

test('countOptions', () => {
  const b = (n) => Array.from({ length: n }, (_, i) => ({ id: `ca-${i}`, topic: 'canada' }));
  assert.deepEqual(countOptions(b(28), ['canada']), [5, 10, 15, 20, 25]);
  assert.deepEqual(countOptions(b(40), ['canada']), [5, 10, 15, 20, 25, 30]);
  assert.deepEqual(countOptions(b(3), ['canada']), [3]);
  assert.deepEqual(countOptions(b(0), ['canada']), []);
  assert.deepEqual(countOptions(b(5), ['canada']), [5]);
  assert.deepEqual(countOptions(b(10), ['germany']), []);
  assert.deepEqual(countOptions(b(40), MIXED), [5, 10, 15, 20, 25, 30]);
});

test('pickQuestions with a topic returns only that topic', () => {
  const r = pickQuestions(bank, { topics: ['canada'], count: 5, rng: createRng(1) });
  assert.equal(r.length, 5);
  assert.ok(r.every((q) => q.topic === 'canada'));
  assert.equal(new Set(r.map((q) => q.id)).size, 5);
});

test('pickQuestions mixed draws from all topics', () => {
  const r = pickQuestions(bank, { topics: MIXED, count: 30, rng: createRng(2) });
  assert.equal(r.length, 30);
  assert.ok(new Set(r.map((q) => q.topic)).size > 1);
});

test('pickQuestions count above available returns all available', () => {
  const r = pickQuestions(bank, { topics: ['canada'], count: 30, rng: createRng(3) });
  assert.equal(r.length, 10);
});

test('pickQuestions same seed gives same picks and does not mutate bank', () => {
  const copy = bank.slice();
  const a = pickQuestions(bank, { topics: MIXED, count: 10, rng: createRng(7) }).map((q) => q.id);
  const b = pickQuestions(bank, { topics: MIXED, count: 10, rng: createRng(7) }).map((q) => q.id);
  assert.deepEqual(a, b);
  assert.deepEqual(bank, copy);
});

test('dailyQuestions: 7 questions, same date same ids even if bank reversed', () => {
  const a = dailyQuestions(bank, '2026-03-04').map((q) => q.id);
  const b = dailyQuestions(bank.slice().reverse(), '2026-03-04').map((q) => q.id);
  assert.equal(a.length, 7);
  assert.deepEqual(a, b);
});

test('dailyQuestions: different date gives different set', () => {
  const a = dailyQuestions(bank, '2026-03-04').map((q) => q.id);
  const b = dailyQuestions(bank, '2026-03-05').map((q) => q.id);
  assert.notDeepEqual(a, b);
});

test('reviewQuestions ignores unknown ids', () => {
  const r = reviewQuestions(bank, ['ca-001', 'zz-999'], createRng(1));
  assert.deepEqual(r.map((q) => q.id), ['ca-001']);
});

test('reviewQuestions with no ids is empty', () => {
  assert.deepEqual(reviewQuestions(bank, [], createRng(1)), []);
});

test('reviewQuestions caps at 30 and dedupes ids', () => {
  const ids = bank.slice(0, 40).map((q) => q.id);
  assert.equal(reviewQuestions(bank, ids, createRng(1)).length, 30);
  assert.equal(reviewQuestions(bank, ['ca-001', 'ca-001'], createRng(1)).length, 1);
});

test('pickQuestions prefers unseen questions and fills up with seen ones', () => {
  const ids = (qs) => qs.map((q) => q.id);
  const first = pickQuestions(bank, { topics: ['canada'], count: 6, rng: createRng(1) });
  const seen = new Set(ids(first));
  const next = pickQuestions(bank, { topics: ['canada'], count: 4, rng: createRng(2), exclude: seen });
  assert.equal(next.length, 4);
  for (const q of next) assert.ok(!seen.has(q.id));
  // only 4 unseen left in a 10-question topic: asking for 8 fills with seen ones
  const more = pickQuestions(bank, { topics: ['canada'], count: 8, rng: createRng(3), exclude: [...seen] });
  assert.equal(more.length, 8);
  assert.equal(new Set(ids(more)).size, 8);
  const unseenFirst = ids(more).slice(0, 4);
  for (const id of unseenFirst) assert.ok(!seen.has(id));
  const again = pickQuestions(bank, { topics: ['canada'], count: 8, rng: createRng(3), exclude: seen });
  assert.deepEqual(ids(again), ids(more));
});

test('pickQuestions with several topics returns only those topics', () => {
  const r = pickQuestions(bank, { topics: ['canada', 'food'], count: 12, rng: createRng(4) });
  assert.equal(r.length, 12);
  assert.ok(r.every((q) => q.topic === 'canada' || q.topic === 'food'));
  assert.ok(new Set(r.map((q) => q.topic)).size === 2);
});

test('countOptions sums the pools of several topics', () => {
  const b = (n, topic) => Array.from({ length: n }, (_, i) => ({ id: `${topic}-${i}`, topic }));
  const two = [...b(10, 'canada'), ...b(12, 'food'), ...b(50, 'world')];
  assert.deepEqual(countOptions(two, ['canada', 'food']), [5, 10, 15, 20]);
  assert.deepEqual(countOptions(bank, ['canada', 'food']), [5, 10, 15, 20]);
  assert.deepEqual(countOptions(bank, ['canada', 'food', 'world']), [5, 10, 15, 20, 25, 30]);
  assert.deepEqual(countOptions(bank, []), []);
});

test('roundKey', () => {
  assert.equal(roundKey(['canada']), 'canada');
  assert.equal(roundKey(TOPICS.map((t) => t.id)), 'mixed');
  assert.equal(roundKey(TOPICS.map((t) => t.id).reverse()), 'mixed');
  assert.equal(roundKey(MIXED), 'mixed');
  assert.equal(roundKey(['canada', 'food']), null);
  assert.equal(roundKey([]), null);
});
