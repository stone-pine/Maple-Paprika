import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK, DE } from '../../js/data/index.js';
import { germanCoverageProblems, localizeQuestion } from '../../js/data/localize.js';
import { matchesTyped } from '../../js/core/text.js';

const MINE = new Set(['history', 'food']);
const mine = BANK.filter((q) => MINE.has(q.topic));
const plain = (s) => s.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/Ä/g, 'A').replace(/Ö/g, 'O').replace(/Ü/g, 'U').replace(/ß/g, 'ss');

test('history and food: 50 questions, complete German overlay', () => {
  assert.equal(mine.length, 50);
  assert.deepEqual(germanCoverageProblems(mine, DE), []);
});

test('type questions: German answers match, also without diacritics', () => {
  const typed = mine.filter((q) => q.type === 'type');
  assert.ok(typed.length >= 4);
  for (const q of typed) {
    const de = localizeQuestion(q, 'de', DE);
    for (const a of DE[q.topic][q.id].answers) assert.ok(matchesTyped(a, de.answers), `${q.id}: ${a}`);
    assert.ok(matchesTyped(plain(de.answers[0]), de.answers), `${q.id}: plain ${de.answers[0]}`);
  }
});

test('true/false prompts start with "Richtig oder falsch:"', () => {
  for (const q of mine.filter((x) => x.type === 'tf')) {
    assert.ok(localizeQuestion(q, 'de', DE).prompt.startsWith('Richtig oder falsch:'), q.id);
  }
});
