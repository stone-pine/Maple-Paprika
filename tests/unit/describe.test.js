import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeAnswer, describeResponse } from '../../js/core/describe.js';

const mc = { type: 'mc', options: ['A', 'B', 'C', 'D'], answer: 2 };
const tf = { type: 'tf', answer: true };
const est = { type: 'estimate', answer: 9984670, min: 0, max: 1e7, step: 1, unit: 'km²' };
const order = { type: 'order', items: ['a', 'b', 'c'] };
const match = { type: 'match', pairs: [['1', 'one'], ['2', 'two']] };
const typed = { type: 'type', answers: ['Budapest', 'Buda'] };

test('describeAnswer', () => {
  assert.equal(describeAnswer(mc), 'C');
  assert.equal(describeAnswer(tf), 'True');
  assert.equal(describeAnswer({ type: 'tf', answer: false }), 'False');
  assert.equal(describeAnswer(est), '9,984,670 km²');
  assert.equal(describeAnswer({ ...est, unit: undefined }), '9,984,670');
  assert.equal(describeAnswer(order), 'a → b → c');
  assert.equal(describeAnswer(match), '1 → one; 2 → two');
  assert.equal(describeAnswer(typed), 'Budapest');
});
test('describeResponse', () => {
  assert.equal(describeResponse(mc, 1), 'B');
  assert.equal(describeResponse(tf, false), 'False');
  assert.equal(describeResponse(est, 1500), '1,500 km²');
  assert.equal(describeResponse(order, ['c', 'a', 'b']), 'c → a → b');
  assert.equal(describeResponse(match, { 1: 'two', 2: 'one' }), '1 → two; 2 → one');
  assert.equal(describeResponse(match, { 1: 'two' }), '1 → two; 2 → —');
  assert.equal(describeResponse(typed, ' Vienna '), 'Vienna');
});
test('describeResponse null', () => {
  for (const q of [mc, tf, est, order, match, typed]) {
    assert.equal(describeResponse(q, null), 'No answer');
    assert.equal(describeResponse(q, undefined), 'No answer');
  }
});
