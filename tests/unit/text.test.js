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

test('subscript and superscript digits normalize to ASCII digits', () => {
  assert.equal(normalize('CO₂'), 'co2');
  assert.equal(normalize('m²'), 'm2');
  const co2 = ['Carbon dioxide', 'CO2', 'CO₂'];
  assert.equal(matchesTyped('c', co2), false);
  assert.equal(matchesTyped('o', co2), false);
  assert.equal(matchesTyped('CO₂', co2), true);
  assert.equal(matchesTyped('co2', co2), true);
});

test('targets with digits or 3 characters or fewer need an exact match', () => {
  const co2 = ['Carbon dioxide', 'CO2', 'CO₂'];
  for (const wrong of ['o2', 'co', 'co3', 'c02x']) assert.equal(matchesTyped(wrong, co2), false, wrong);
  for (const ok of ['CO₂', 'co2', 'carbon dioxide']) assert.equal(matchesTyped(ok, co2), true, ok);
  assert.equal(matchesTyped('ra', ['Rab']), false);
  assert.equal(matchesTyped('Rab', ['Rab']), true);
  assert.equal(matchesTyped('Rom', ['Rome']), true);
  assert.equal(matchesTyped('budapset', ['Budapest']), true);
});

test('German leading articles are ignored in typed answers', () => {
  assert.equal(matchesTyped('das Dorf', ['Dorf']), true);
  assert.equal(matchesTyped('Die Beringstraße', ['Beringstraße']), true);
  assert.equal(matchesTyped('die Republik Ragusa', ['Republik Ragusa']), true);
  assert.equal(matchesTyped('Beringstraße', ['die Beringstraße']), true);
  for (const art of ['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer']) {
    assert.equal(matchesTyped(`${art} Donau`, ['Donau']), true, art);
  }
});

test('an answer that is only an article matches nothing else', () => {
  assert.equal(matchesTyped('die', ['Donau']), false);
  assert.equal(matchesTyped('der', ['Rhein']), false);
  assert.equal(normalize('die'), 'die');
  assert.equal(normalize('die x'), 'die x'); // fewer than 2 characters would remain
});
