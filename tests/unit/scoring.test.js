import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE_POINTS, scoreFraction, isCorrect, evaluate, maxPoints } from '../../js/core/scoring.js';

const mc = { type: 'mc', difficulty: 'easy', options: ['A', 'B', 'C', 'D'], answer: 2 };
const tf = { type: 'tf', difficulty: 'medium', answer: false };
const est = { type: 'estimate', difficulty: 'easy', answer: 500, min: 0, max: 1000, step: 10 };
const order = { type: 'order', difficulty: 'easy', items: ['a', 'b', 'c', 'd'], orderLabel: 'x' };
const match = {
  type: 'match', difficulty: 'easy',
  pairs: [['1', 'one'], ['2', 'two'], ['3', 'three'], ['4', 'four']],
};
const typed = { type: 'type', difficulty: 'easy', answers: ['Budapest'] };

test('BASE_POINTS', () => {
  assert.deepEqual(BASE_POINTS, { easy: 100, medium: 150, hard: 200 });
});
test('mc', () => {
  assert.deepEqual(evaluate(mc, 2), { fraction: 1, points: 100, correct: true });
  assert.deepEqual(evaluate(mc, 1), { fraction: 0, points: 0, correct: false });
  assert.equal(evaluate({ ...mc, difficulty: 'hard' }, 2).points, 200);
});
test('tf', () => {
  assert.equal(scoreFraction(tf, false), 1);
  assert.equal(scoreFraction(tf, true), 0);
  assert.equal(evaluate(tf, false).points, 150);
});
test('estimate', () => {
  assert.equal(scoreFraction(est, 500), 1);
  assert.equal(scoreFraction(est, 510), 1);
  assert.equal(scoreFraction(est, 520), 1);
  assert.equal(scoreFraction(est, 750), 0);
  assert.equal(scoreFraction(est, 1000), 0);
  assert.ok(Math.abs(scoreFraction(est, 635) - 0.5) < 1e-9);
  assert.ok(Math.abs(scoreFraction(est, 365) - 0.5) < 1e-9);
  assert.equal(isCorrect(est, 0.8), true);
  assert.equal(isCorrect(est, 0.79), false);
});
test('order', () => {
  const [a, b, c, d] = order.items;
  assert.equal(scoreFraction(order, [a, b, c, d]), 1);
  assert.equal(scoreFraction(order, [a, b, d, c]), 0.5);
  assert.equal(scoreFraction(order, [d, c, b, a]), 0);
});
test('match', () => {
  assert.equal(scoreFraction(match, { 1: 'one', 2: 'two', 3: 'three', 4: 'four' }), 1);
  const r = evaluate(match, { 1: 'one', 2: 'two', 3: 'three', 4: 'x' });
  assert.equal(r.fraction, 0.75);
  assert.equal(r.correct, false);
  assert.equal(r.points, 75);
});
test('type', () => {
  assert.equal(scoreFraction(typed, 'budapset'), 1);
  assert.equal(scoreFraction(typed, 'Vienna'), 0);
  assert.equal(scoreFraction({ ...typed, answers: ['1867'] }, '1868'), 0);
});
test('null response scores 0 for every type', () => {
  for (const q of [mc, tf, est, order, match, typed]) {
    assert.equal(scoreFraction(q, null), 0, q.type);
    assert.equal(scoreFraction(q, undefined), 0, q.type);
    assert.equal(evaluate(q, null).correct, false, q.type);
  }
});
test('maxPoints', () => {
  assert.equal(maxPoints([mc, { ...mc, difficulty: 'hard' }]), 300);
  assert.equal(maxPoints([]), 0);
});
