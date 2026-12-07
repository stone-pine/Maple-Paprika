import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK, DE } from '../../js/data/index.js';
import { localizeQuestion, germanCoverageProblems } from '../../js/data/localize.js';
import { matchesTyped } from '../../js/core/text.js';

const MINE = new Set(['canada', 'germany']);
const bank = BANK.filter((q) => MINE.has(q.topic));
const plain = (s) => s.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/Ä/g, 'A').replace(/Ö/g, 'O').replace(/Ü/g, 'U').replace(/ß/g, 'ss');

test('canada and germany: 70 questions, German overlay complete and shape-valid', () => {
  assert.equal(bank.length, 70);
  assert.deepEqual(germanCoverageProblems(bank, DE), []);
});

test('canada and germany: typed German answers (and diacritic-free forms) are accepted', () => {
  for (const q of bank.filter((x) => x.type === 'type')) {
    const d = localizeQuestion(q, 'de', DE);
    for (const a of d.answers) assert.ok(matchesTyped(a, d.answers), `${q.id}: "${a}"`);
    assert.ok(matchesTyped(plain(d.answers[0]), d.answers), `${q.id}: diacritic-free "${plain(d.answers[0])}"`);
    for (const a of q.answers) assert.ok(matchesTyped(a, d.answers), `${q.id}: English "${a}" still accepted`);
  }
});

test('canada and germany: German true/false prompts start with "Richtig oder falsch:"', () => {
  for (const q of bank.filter((x) => x.type === 'tf')) {
    assert.match(localizeQuestion(q, 'de', DE).prompt, /^Richtig oder falsch: /, q.id);
  }
});
