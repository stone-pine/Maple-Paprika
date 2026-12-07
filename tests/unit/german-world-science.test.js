import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK, DE } from '../../js/data/index.js';
import { germanCoverageProblems, localizeQuestion } from '../../js/data/localize.js';
import { matchesTyped } from '../../js/core/text.js';

const TOPICS = ['world', 'science'];
const qs = BANK.filter((q) => TOPICS.includes(q.topic));
const noDia = (s) => s.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');

test('world and science: German coverage is complete', () => {
  assert.equal(qs.length, 50);
  assert.deepEqual(germanCoverageProblems(qs, DE), []);
});

for (const q of qs.filter((x) => x.type === 'type')) {
  test(`${q.id}: German typed answers match`, () => {
    const de = localizeQuestion(q, 'de', DE);
    assert.notDeepEqual(de.answers, q.answers);
    for (const a of de.answers) assert.ok(matchesTyped(a, de.answers), a);
    assert.ok(matchesTyped(noDia(de.answers[0]), de.answers), 'without diacritics');
    for (const a of q.answers) assert.ok(matchesTyped(a, de.answers), `English ${a} still accepted`);
  });
}

for (const q of qs.filter((x) => x.type === 'tf')) {
  test(`${q.id}: German TF prompt prefix`, () => {
    assert.ok(localizeQuestion(q, 'de', DE).prompt.startsWith('Richtig oder falsch:'));
  });
}
