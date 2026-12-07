import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateQuestion, validateBank } from '../../js/core/validate.js';

const base = {
  id: 'ca-001', topic: 'canada', difficulty: 'easy',
  prompt: 'Prompt?', explanation: 'Because.', source: 'https://example.com/x',
};
const fixtures = {
  mc: { ...base, type: 'mc', options: ['a', 'b', 'c', 'd'], answer: 2 },
  tf: { ...base, type: 'tf', answer: false },
  estimate: { ...base, type: 'estimate', answer: 1867, min: 1700, max: 1900, step: 1 },
  order: { ...base, type: 'order', items: ['a', 'b', 'c'], orderLabel: 'Oldest first' },
  match: { ...base, type: 'match', pairs: [['a', '1'], ['b', '2'], ['c', '3']] },
  type: { ...base, type: 'type', answers: ['Ottawa'] },
};

for (const [name, q] of Object.entries(fixtures)) {
  test(`valid ${name} fixture has no errors`, () => {
    assert.deepEqual(validateQuestion(q), []);
  });
}

const one = (q) => {
  const e = validateQuestion(q);
  assert.equal(e.length, 1, JSON.stringify(e));
  assert.ok(e[0].startsWith(q.id === undefined ? '' : String(q.id)), e[0]);
  return e[0];
};

const bad = [
  ['bad id format', { ...fixtures.mc, id: 'ca-1' }],
  ['uppercase id', { ...fixtures.mc, id: 'CA-001' }],
  ['id prefix mismatch', { ...fixtures.mc, id: 'de-001' }],
  ['unknown topic', { ...fixtures.mc, topic: 'mars' }],
  ['bad difficulty', { ...fixtures.mc, difficulty: 'brutal' }],
  ['empty prompt', { ...fixtures.mc, prompt: '  ' }],
  ['empty explanation', { ...fixtures.mc, explanation: '' }],
  ['http source', { ...fixtures.mc, source: 'http://example.com' }],
  ['missing source', { ...fixtures.mc, source: undefined }],
  ['unknown type', { ...fixtures.mc, type: 'essay' }],
  ['mc 3 options', { ...fixtures.mc, options: ['a', 'b', 'c'] }],
  ['mc duplicate options', { ...fixtures.mc, options: ['a', 'b', 'c', 'c'] }],
  ['mc empty option', { ...fixtures.mc, options: ['a', 'b', 'c', ''] }],
  ['mc answer 4', { ...fixtures.mc, answer: 4 }],
  ['mc answer -1', { ...fixtures.mc, answer: -1 }],
  ['tf non-boolean', { ...fixtures.tf, answer: 'true' }],
  ['estimate answer above max', { ...fixtures.estimate, answer: 1901 }],
  ['estimate answer below min', { ...fixtures.estimate, answer: 1699 }],
  ['estimate step 0', { ...fixtures.estimate, step: 0 }],
  ['estimate non-number min', { ...fixtures.estimate, min: '1700' }],
  ['order 2 items', { ...fixtures.order, items: ['a', 'b'] }],
  ['order 6 items', { ...fixtures.order, items: list(6) }],
  ['order duplicate items', { ...fixtures.order, items: ['a', 'a', 'b'] }],
  ['order missing label', { ...fixtures.order, orderLabel: undefined }],
  ['match 2 pairs', { ...fixtures.match, pairs: [['a', '1'], ['b', '2']] }],
  ['match 5 pairs', { ...fixtures.match, pairs: [['a', '1'], ['b', '2'], ['c', '3'], ['d', '4'], ['e', '5']] }],
  ['match duplicate left', { ...fixtures.match, pairs: [['a', '1'], ['a', '2'], ['c', '3']] }],
  ['match duplicate right', { ...fixtures.match, pairs: [['a', '1'], ['b', '1'], ['c', '3']] }],
  ['type empty answers', { ...fixtures.type, answers: [] }],
];
function list(n) { return Array.from({ length: n }, (_, i) => 'x' + i); }

for (const [name, q] of bad) {
  test(`rejects ${name} with one message`, () => {
    one(q);
  });
}

test('non-object question is rejected', () => {
  assert.equal(validateQuestion(null).length, 1);
});

test('validateBank reports duplicate ids', () => {
  const errs = validateBank([fixtures.mc, { ...fixtures.tf }]);
  assert.equal(errs.length, 1);
  assert.match(errs[0], /ca-001.*duplicate/i);
});

test('validateBank aggregates question errors', () => {
  const errs = validateBank([fixtures.mc, { ...fixtures.tf, id: 'ca-002', difficulty: 'x' }]);
  assert.equal(errs.length, 1);
  assert.ok(errs[0].startsWith('ca-002'));
});

test('validateBank of valid bank is empty', () => {
  assert.deepEqual(validateBank([fixtures.mc, { ...fixtures.tf, id: 'ca-002' }]), []);
});
