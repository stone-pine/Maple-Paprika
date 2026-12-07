import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, editDistance, matchesTyped } from '../../js/core/text.js';

test('normalize', () => {
  assert.equal(normalize('  Zagreb! '), 'zagreb');
  assert.equal(normalize('Pécs'), 'pecs');
  assert.equal(normalize('Straße'), 'strasse');
  assert.equal(normalize('Đakovo'), 'dakovo');
  assert.equal(normalize('The Danube'), 'danube');
  assert.equal(normalize('a  b'), 'a b');
});
test('editDistance', () => {
  assert.equal(editDistance('kitten', 'sitting'), 3);
  assert.equal(editDistance('ab', 'ba'), 1);
});
test('matchesTyped text', () => {
  assert.equal(matchesTyped('Budapest', ['Budapest']), true);
  assert.equal(matchesTyped('budapset', ['Budapest']), true);
  assert.equal(matchesTyped('Buda', ['Budapest']), false);
  assert.equal(matchesTyped('Rom', ['Rome']), true);
  assert.equal(matchesTyped('Rm', ['Rome']), false);
  assert.equal(matchesTyped('Ottawa river', ['Ottawa']), false);
});
test('numbers and years are exact', () => {
  assert.equal(matchesTyped('1868', ['1867']), false);
  assert.equal(matchesTyped('1867', ['1867']), true);
});
test('alternates and empty input', () => {
  assert.equal(matchesTyped('Magyarorszag', ['Hungary', 'Magyarország']), true);
  assert.equal(matchesTyped('', ['Hungary']), false);
  assert.equal(matchesTyped('   ', ['Hungary']), false);
});
