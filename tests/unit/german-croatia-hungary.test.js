import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK, DE } from '../../js/data/index.js';
import { localizeQuestion, germanCoverageProblems } from '../../js/data/localize.js';
import { matchesTyped } from '../../js/core/text.js';

const TOPICS = ['croatia', 'hungary'];
const mine = BANK.filter((q) => TOPICS.includes(q.topic));

test('both topics have 35 questions each', () => {
  for (const t of TOPICS) assert.equal(mine.filter((q) => q.topic === t).length, 35);
});

test('German coverage is complete for croatia and hungary', () => {
  assert.deepEqual(germanCoverageProblems(mine, DE), []);
});

test('typed questions accept the German answers and the diacritic-free first answer', () => {
  const typed = mine.filter((q) => q.type === 'type');
  assert.ok(typed.length >= 6);
  for (const q of typed) {
    const g = localizeQuestion(q, 'de', DE);
    for (const a of g.answers) assert.ok(matchesTyped(a, g.answers), `${q.id}: "${a}"`);
    const plain = g.answers[0].replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
      .replace(/Ä/g, 'A').replace(/Ö/g, 'O').replace(/Ü/g, 'U');
    assert.ok(matchesTyped(plain, g.answers), `${q.id}: "${plain}"`);
    for (const a of q.answers) assert.ok(matchesTyped(a, g.answers), `${q.id}: English "${a}" still accepted`);
  }
});

test('true/false German prompts start with "Richtig oder falsch:"', () => {
  for (const q of mine.filter((x) => x.type === 'tf')) {
    const g = localizeQuestion(q, 'de', DE);
    assert.ok(g.prompt.startsWith('Richtig oder falsch:'), `${q.id}: ${g.prompt}`);
  }
});
