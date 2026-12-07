import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProgress } from '../../js/core/progress.js';

function fakeStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    m,
  };
}
const KEY = 'mp.progress.v1';

test('recordAnswer counts per topic', () => {
  const p = createProgress(fakeStorage());
  p.recordAnswer({ id: 'ca-1', topic: 'canada' }, true);
  p.recordAnswer({ id: 'ca-2', topic: 'canada' }, false);
  assert.equal(p.data().topics.canada.answered, 2);
  assert.equal(p.data().topics.canada.correct, 1);
});

test('mistakes: add, unique, remove on correct', () => {
  const p = createProgress(fakeStorage());
  const q = { id: 'ca-1', topic: 'canada' };
  p.recordAnswer(q, false);
  p.recordAnswer(q, false);
  assert.deepEqual(p.data().mistakes, ['ca-1']);
  p.recordAnswer(q, true);
  assert.deepEqual(p.data().mistakes, []);
});

test('recordRound only improves best', () => {
  const p = createProgress(fakeStorage());
  p.recordRound('canada', 7, 10, 10);
  assert.equal(p.data().topics.canada.bestPct, 70);
  p.recordRound('canada', 5, 10, 10);
  assert.equal(p.data().topics.canada.bestPct, 70);
  assert.equal(p.data().topics.canada.bestScore, 7);
  p.recordRound('canada', 18, 20, 5);
  const t = p.data().topics.canada;
  assert.deepEqual([t.bestPct, t.bestScore, t.bestLength], [90, 18, 5]);
});

test('recordRound with max 0 is ignored', () => {
  const p = createProgress(fakeStorage());
  p.recordRound('canada', 0, 0, 0);
  assert.equal(p.data().topics.canada?.bestPct ?? 0, 0);
});

test('daily streak: consecutive across month end, same day, gap', () => {
  const p = createProgress(fakeStorage());
  p.recordDaily('2026-02-28', 100);
  assert.equal(p.data().daily.streak, 1);
  p.recordDaily('2026-03-01', 200);
  assert.equal(p.data().daily.streak, 2);
  p.recordDaily('2026-03-01', 300);
  assert.equal(p.data().daily.streak, 2);
  assert.equal(p.data().daily.scores['2026-03-01'], 200);
  p.recordDaily('2026-03-04', 50);
  assert.equal(p.data().daily.streak, 1);
});

test('dailyStatus', () => {
  const p = createProgress(fakeStorage());
  p.recordDaily('2026-03-01', 120);
  p.recordDaily('2026-03-02', 80);
  assert.deepEqual(p.dailyStatus('2026-03-02'), { played: true, score: 80, streak: 2 });
  assert.deepEqual(p.dailyStatus('2026-03-03'), { played: false, score: 0, streak: 2 });
  assert.deepEqual(p.dailyStatus('2026-03-04'), { played: false, score: 0, streak: 0 });
});

test('persists across instances and uses the key', () => {
  const s = fakeStorage();
  const a = createProgress(s);
  a.recordAnswer({ id: 'x-1', topic: 'science' }, false);
  assert.ok(s.m.has(KEY));
  const b = createProgress(s);
  assert.deepEqual(b.data().mistakes, ['x-1']);
  assert.equal(b.data().topics.science.answered, 1);
});

test('reset clears everything', () => {
  const s = fakeStorage();
  const p = createProgress(s);
  p.recordAnswer({ id: 'x-1', topic: 'science' }, false);
  p.reset();
  assert.deepEqual(p.data().mistakes, []);
  assert.deepEqual(p.data().topics, {});
  assert.deepEqual(createProgress(s).data().topics, {});
});

test('corrupt JSON or wrong shape falls back to defaults', () => {
  for (const bad of ['{not json', 'null', '[]', '{"version":1,"topics":5,"mistakes":"x","daily":null}']) {
    const p = createProgress(fakeStorage({ [KEY]: bad }));
    const d = p.data();
    assert.equal(d.version, 1);
    assert.deepEqual(d.topics, {});
    assert.deepEqual(d.mistakes, []);
    assert.deepEqual(d.daily, { lastDate: null, streak: 0, scores: {} });
    p.recordAnswer({ id: 'a', topic: 't' }, false);
    assert.deepEqual(p.data().mistakes, ['a']);
  }
});

test('throwing storage works in memory', () => {
  const s = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('denied'); },
  };
  const p = createProgress(s);
  assert.doesNotThrow(() => p.recordAnswer({ id: 'a', topic: 't' }, false));
  assert.doesNotThrow(() => p.recordDaily('2026-01-01', 5));
  assert.doesNotThrow(() => p.reset());
  p.recordAnswer({ id: 'b', topic: 't' }, false);
  assert.deepEqual(p.data().mistakes, ['b']);
  assert.equal(p.data().topics.t.answered, 1);
  p.recordDaily('2026-01-01', 5);
  p.recordDaily('2026-01-02', 6);
  assert.equal(p.data().daily.streak, 2);
});

test('malformed nested entries are normalised', () => {
  const bad = '{"topics":{"canada":5,"croatia":{}},"daily":{"scores":{"2026-01-01":"x"}}}';
  const p = createProgress(fakeStorage({ [KEY]: bad }));
  assert.equal(p.data().topics.canada, undefined);
  assert.deepEqual(p.data().daily.scores, {});
  assert.doesNotThrow(() => {
    p.recordAnswer({ id: 'a', topic: 'canada' }, true);
    p.recordAnswer({ id: 'b', topic: 'croatia' }, false);
    p.recordRound('croatia', 3, 4, 5);
  });
  assert.deepEqual(p.data().topics.canada, { bestPct: 0, bestScore: 0, bestLength: 0, answered: 1, correct: 1 });
  assert.deepEqual(p.data().topics.croatia, { bestPct: 75, bestScore: 3, bestLength: 5, answered: 1, correct: 0 });
});

test('no storage argument works in memory', () => {
  const p = createProgress();
  p.recordAnswer({ id: 'a', topic: 't' }, true);
  assert.equal(p.data().topics.t.correct, 1);
});

test('a first finished round with 0 percent still sets the best', () => {
  const p = createProgress(fakeStorage());
  p.recordRound('canada', 0, 500, 5);
  const t = p.data().topics.canada;
  assert.equal(t.bestLength, 5);
  assert.equal(t.bestPct, 0);
  p.recordRound('canada', 100, 500, 5);
  assert.equal(p.data().topics.canada.bestPct, 20);
});
