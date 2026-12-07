import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localizeQuestion, germanCoverageProblems } from '../../js/data/localize.js';

const mc = { id: 'ca-001', topic: 'canada', difficulty: 'easy', type: 'mc',
  prompt: 'Capital?', options: ['Toronto', 'Montreal', 'Ottawa', 'Vancouver'], answer: 2,
  explanation: 'Ottawa.', source: 'https://example.org/a' };
const est = { id: 'ca-002', topic: 'canada', difficulty: 'easy', type: 'estimate',
  prompt: 'How long?', answer: 5000, min: 0, max: 10000, step: 10, unit: 'miles',
  explanation: 'Long.', source: 'https://example.org/b' };
const order = { id: 'ca-003', topic: 'canada', difficulty: 'easy', type: 'order',
  prompt: 'West to east', items: ['Vancouver', 'Calgary', 'Toronto'], orderLabel: 'West to east',
  explanation: 'Map.', source: 'https://example.org/c' };
const match = { id: 'ca-004', topic: 'canada', difficulty: 'easy', type: 'match',
  prompt: 'Match', pairs: [['Alberta', 'Edmonton'], ['Manitoba', 'Winnipeg']],
  explanation: 'Capitals.', source: 'https://example.org/d' };
const typed = { id: 'de-005', topic: 'germany', difficulty: 'easy', type: 'type',
  prompt: 'Cathedral city?', answers: ['Cologne', 'Koeln'],
  explanation: 'Dom.', source: 'https://example.org/e' };
const tf = { id: 'de-006', topic: 'germany', difficulty: 'easy', type: 'tf',
  prompt: 'True or false: x.', answer: true, explanation: 'Yes.', source: 'https://example.org/f' };

const DE = {
  canada: {
    'ca-001': { prompt: 'Hauptstadt?', options: ['Toronto', 'Montreal', 'Ottawa', 'Vancouver'], explanation: 'Ottawa.' },
    'ca-002': { prompt: 'Wie lang?', unit: 'Meilen', explanation: 'Lang.' },
    'ca-003': { prompt: 'West nach Ost', items: ['Vancouver', 'Calgary', 'Toronto'], orderLabel: 'Von West nach Ost', explanation: 'Karte.' },
    'ca-004': { prompt: 'Ordne zu', pairs: [['Alberta', 'Edmonton'], ['Manitoba', 'Winnipeg']], explanation: 'Hauptstädte.' },
  },
  germany: {
    'de-005': { prompt: 'Domstadt?', answers: ['Köln', 'Koeln'], explanation: 'Dom.' },
    'de-006': { prompt: 'Richtig oder falsch: x.', explanation: 'Ja.' },
  },
};

test('localizeQuestion replaces text fields and keeps id, answer, numbers and source', () => {
  const q = localizeQuestion(est, 'de', DE);
  assert.equal(q.prompt, 'Wie lang?');
  assert.equal(q.unit, 'Meilen');
  assert.equal(q.explanation, 'Lang.');
  for (const k of ['id', 'topic', 'difficulty', 'type', 'answer', 'min', 'max', 'step', 'source']) assert.equal(q[k], est[k], k);
  assert.equal(est.prompt, 'How long?', 'the English question is not mutated');

  const m = localizeQuestion(mc, 'de', DE);
  assert.equal(m.prompt, 'Hauptstadt?');
  assert.deepEqual(m.options, DE.canada['ca-001'].options);
  assert.equal(m.answer, 2);

  const o = localizeQuestion(order, 'de', DE);
  assert.deepEqual(o.items, DE.canada['ca-003'].items);
  assert.equal(o.orderLabel, 'Von West nach Ost');

  const p = localizeQuestion(match, 'de', DE);
  assert.deepEqual(p.pairs, DE.canada['ca-004'].pairs);
  assert.equal(p.prompt, 'Ordne zu');
});

test('localizeQuestion: type answers are German first, English still accepted, no duplicates', () => {
  const q = localizeQuestion(typed, 'de', DE);
  assert.deepEqual(q.answers, ['Köln', 'Koeln', 'Cologne']);
  assert.deepEqual(typed.answers, ['Cologne', 'Koeln']);
});

test('localizeQuestion: English or a missing overlay returns the question unchanged', () => {
  assert.equal(localizeQuestion(mc, 'en', DE), mc);
  assert.equal(localizeQuestion({ ...mc, id: 'ca-099' }, 'de', DE).prompt, 'Capital?');
  assert.equal(localizeQuestion(mc, 'de', {}), mc);
  assert.equal(localizeQuestion(mc, 'de', { canada: {} }), mc);
  assert.equal(localizeQuestion(mc, 'de', undefined), mc);
});

test('germanCoverageProblems: a complete overlay has no problems', () => {
  assert.deepEqual(germanCoverageProblems([mc, est, order, match, typed, tf], DE), []);
});

test('germanCoverageProblems: missing entry', () => {
  const de = { canada: { 'ca-001': DE.canada['ca-001'] } };
  const probs = germanCoverageProblems([mc, { ...mc, id: 'ca-099' }], de);
  assert.equal(probs.length, 1);
  assert.match(probs[0], /^ca-099: .*missing/);
});

test('germanCoverageProblems: options length mismatch', () => {
  const de = { canada: { 'ca-001': { ...DE.canada['ca-001'], options: ['a', 'b', 'c'] } } };
  const probs = germanCoverageProblems([mc], de);
  assert.equal(probs.length, 1);
  assert.match(probs[0], /^ca-001: options/);
});

test('germanCoverageProblems: pairs length mismatch', () => {
  const de = { canada: { 'ca-004': { ...DE.canada['ca-004'], pairs: [['Alberta', 'Edmonton']] } } };
  const probs = germanCoverageProblems([match], de);
  assert.equal(probs.length, 1);
  assert.match(probs[0], /^ca-004: pairs/);
});

test('germanCoverageProblems: unknown key', () => {
  const de = { canada: { 'ca-001': { ...DE.canada['ca-001'], answer: 1 } } };
  const probs = germanCoverageProblems([mc], de);
  assert.equal(probs.length, 1);
  assert.match(probs[0], /^ca-001: unknown key "answer"/);
});

test('germanCoverageProblems: empty string', () => {
  const de = { canada: { 'ca-001': { ...DE.canada['ca-001'], explanation: '  ' } } };
  assert.match(germanCoverageProblems([mc], de)[0], /^ca-001: explanation/);
  const de2 = { canada: { 'ca-003': { ...DE.canada['ca-003'], items: ['Vancouver', '', 'Toronto'] } } };
  assert.match(germanCoverageProblems([order], de2)[0], /^ca-003: items/);
});

test('germanCoverageProblems: required translated fields per type', () => {
  const de = {
    canada: {
      'ca-001': { prompt: 'x', explanation: 'y' }, // no options
      'ca-002': { prompt: 'x', explanation: 'y' }, // no unit
      'ca-003': { prompt: 'x', explanation: 'y', items: order.items }, // no orderLabel
      'ca-004': { prompt: 'x', explanation: 'y' }, // no pairs
    },
    germany: { 'de-005': { prompt: 'x', explanation: 'y' } }, // no answers
  };
  const probs = germanCoverageProblems([mc, est, order, match, typed], de);
  assert.deepEqual(probs.map((p) => p.split(':')[0]), ['ca-001', 'ca-002', 'ca-003', 'ca-004', 'de-005']);
});

test('germanCoverageProblems: an overlay id with no question in the bank', () => {
  const de = { canada: { ...DE.canada, 'ca-777': { prompt: 'x', explanation: 'y' } } };
  const probs = germanCoverageProblems([mc, est, order, match], de);
  assert.equal(probs.length, 1);
  assert.match(probs[0], /^ca-777: /);
});

test('germanCoverageProblems: an empty English unit means no German unit', () => {
  const yearQ = { ...est, unit: '' };
  const ok = { canada: { 'ca-002': { prompt: 'x', explanation: 'y' } } };
  assert.deepEqual(germanCoverageProblems([yearQ], ok), []);
  const extra = { canada: { 'ca-002': { prompt: 'x', explanation: 'y', unit: 'Jahr' } } };
  assert.match(germanCoverageProblems([yearQ], extra)[0], /^ca-002: unit has no English counterpart/);
});
