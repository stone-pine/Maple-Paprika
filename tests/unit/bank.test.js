import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK, DE } from '../../js/data/index.js';
import { germanCoverageProblems, localizeQuestion } from '../../js/data/localize.js';
import { validateBank } from '../../js/core/validate.js';
import { TOPICS } from '../../js/core/topics.js';
import { normalize } from '../../js/core/text.js';

const COUNTRIES = ['canada', 'germany', 'croatia', 'hungary'];
const TYPES = ['mc', 'tf', 'estimate', 'match', 'type', 'order'];
const DIFFS = ['easy', 'medium', 'hard'];

test('bank validates with no errors', () => {
  assert.deepEqual(validateBank(BANK), []);
});

for (const t of TOPICS) {
  const qs = BANK.filter((q) => q.topic === t.id);
  const country = COUNTRIES.includes(t.id);
  test(`${t.id}: size`, () => {
    assert.ok(qs.length >= (country ? 28 : 20), `${t.id} has ${qs.length}`);
  });
  if (country) {
    test(`${t.id}: at least 2 of each type`, () => {
      for (const ty of TYPES) {
        const n = qs.filter((q) => q.type === ty).length;
        assert.ok(n >= 2, `${t.id} has ${n} ${ty}`);
      }
    });
  }
  test(`${t.id}: every difficulty present`, () => {
    for (const d of DIFFS) assert.ok(qs.some((q) => q.difficulty === d), `${t.id} lacks ${d}`);
  });
}

test('no duplicate normalized prompts', () => {
  const seen = new Map();
  for (const q of BANK) {
    const k = normalize(q.prompt);
    assert.ok(!seen.has(k), `duplicate prompt: ${q.id} and ${seen.get(k)}`);
    seen.set(k, q.id);
  }
});

test('typed answers are not so short that they can collapse', () => {
  for (const q of BANK.filter((x) => x.type === 'type')) {
    for (const a of q.answers) {
      const n = normalize(a);
      assert.ok(n.length >= 3 || /^[0-9 ]+$/.test(n), `${q.id}: answer "${a}" normalizes to "${n}"`);
    }
  }
});

test('typed questions reject generic wrong inputs', async () => {
  const { matchesTyped } = await import('../../js/core/text.js');
  for (const q of BANK.filter((x) => x.type === 'type')) {
    for (const wrong of ['', 'a', 'x', 'no', 'yes']) {
      assert.equal(matchesTyped(wrong, q.answers), false, `${q.id} accepts "${wrong}"`);
    }
  }
});

test('every question in the bank has a German translation', () => {
  assert.deepEqual(germanCoverageProblems(BANK, DE), []);
});

test('German typed answers still match with a leading article', async () => {
  const { matchesTyped } = await import('../../js/core/text.js');
  for (const q of BANK.filter((x) => x.type === 'type')) {
    const { answers } = localizeQuestion(q, 'de', DE);
    if (/^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|the|an?) /i.test(answers[0])) continue;
    assert.equal(matchesTyped(`die ${answers[0]}`, answers), true, `${q.id}: "die ${answers[0]}"`);
  }
});
