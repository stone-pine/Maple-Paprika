import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeAnswer, describeResponse, formatNumber } from '../../js/core/describe.js';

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
  assert.equal(describeResponse(est, 1500), '1500 km²');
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
test('formatNumber groups thousands only from 10,000 up', () => {
  assert.equal(formatNumber(1867), '1867');
  assert.equal(formatNumber(9999), '9999');
  assert.equal(formatNumber(10000), '10,000');
  assert.equal(formatNumber(9984670), '9,984,670');
  assert.equal(formatNumber(-12000), '-12,000');
  assert.equal(formatNumber(2.5), '2.5');
  assert.equal(formatNumber(0), '0');
});
test('estimate years and small numbers have no separator', () => {
  const year = { type: 'estimate', answer: 1867, min: 1700, max: 1900, step: 1 };
  assert.equal(describeAnswer(year), '1867');
  assert.equal(describeResponse(year, 1868), '1868');
  const km = { type: 'estimate', answer: 5959, min: 3000, max: 7000, step: 1, unit: 'km' };
  assert.equal(describeAnswer(km), '5959 km');
  assert.equal(describeResponse(km, 10000), '10,000 km');
});
test('German number format: "." thousands from 10 000, "," decimals', () => {
  assert.equal(formatNumber(12345, 'de'), '12.345');
  assert.equal(formatNumber(9984670, 'de'), '9.984.670');
  assert.equal(formatNumber(2.5, 'de'), '2,5');
  assert.equal(formatNumber(1867, 'de'), '1867');
  assert.equal(formatNumber(-12000, 'de'), '-12.000');
  assert.equal(formatNumber(2.5, 'en'), '2.5');
  assert.equal(describeAnswer(est, 'de'), '9.984.670 km²');
  assert.equal(describeResponse({ ...est, unit: 'm' }, 2.5, 'de'), '2,5 m');
});
test('German true/false and no answer', () => {
  assert.equal(describeAnswer(tf, 'de'), 'Richtig');
  assert.equal(describeAnswer({ type: 'tf', answer: false }, 'de'), 'Falsch');
  assert.equal(describeResponse(tf, true, 'de'), 'Richtig');
  assert.equal(describeResponse(tf, false, 'de'), 'Falsch');
  assert.equal(describeResponse(mc, null, 'de'), 'Keine Antwort');
  assert.equal(describeResponse(mc, 9, 'de'), 'Keine Antwort');
  assert.equal(describeAnswer(mc, 'de'), 'C');
});
