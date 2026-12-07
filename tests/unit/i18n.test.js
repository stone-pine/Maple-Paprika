import { test } from 'node:test';
import assert from 'node:assert/strict';
import { t, tn, getLang, setLang, detectLang, initLang, STRINGS } from '../../js/i18n.js';

function memoryStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
}

test('detectLang: first supported browser language wins', () => {
  assert.equal(detectLang(['de-AT', 'en'], null), 'de');
  assert.equal(detectLang(['en-US'], null), 'en');
  assert.equal(detectLang(['fr-FR', 'de'], null), 'de');
  assert.equal(detectLang(['fr-FR'], null), 'en');
  assert.equal(detectLang([], null), 'en');
  assert.equal(detectLang(undefined, null), 'en');
});

test('detectLang: a stored choice wins; an invalid stored value is ignored', () => {
  assert.equal(detectLang(['de'], 'en'), 'en');
  assert.equal(detectLang(['en-US'], 'de'), 'de');
  assert.equal(detectLang(['de'], 'fr'), 'de');
  assert.equal(detectLang(['en'], ''), 'en');
});

test('STRINGS: en and de have the same keys', () => {
  assert.deepEqual(Object.keys(STRINGS.de).sort(), Object.keys(STRINGS.en).sort());
});

test('STRINGS: no empty values', () => {
  for (const lang of ['en', 'de']) {
    for (const [k, v] of Object.entries(STRINGS[lang])) {
      assert.ok(typeof v === 'string' && v.trim() !== '', `${lang}.${k} is empty`);
    }
  }
});

test('STRINGS: every {param} of an en value appears in the de value', () => {
  for (const [k, v] of Object.entries(STRINGS.en)) {
    for (const [p] of v.matchAll(/\{\w+\}/g)) {
      assert.ok(STRINGS.de[k].includes(p), `de.${k} lacks ${p}`);
    }
  }
});

test('t: falls back to the key; interpolates params', () => {
  setLang('en');
  assert.equal(t('no.such.key'), 'no.such.key');
  assert.equal(t('Hi {name}', { name: 'Ana' }), 'Hi Ana');
  assert.equal(t('handoff.title', { name: 'Ana' }), 'Ana, your turn');
  assert.equal(t('handoff.title'), '{name}, your turn', 'missing params stay as placeholders');
});

test('setLang / getLang switch the dictionary; bad values are ignored', () => {
  setLang('de');
  assert.equal(getLang(), 'de');
  assert.equal(t('mode.duel'), 'Duell');
  assert.equal(t('topic.world'), 'Welt & Geografie');
  setLang('xx');
  assert.equal(getLang(), 'de');
  setLang('en');
  assert.equal(t('mode.duel'), 'Duel');
});

test('German topic names', () => {
  const want = {
    canada: 'Kanada', germany: 'Deutschland', croatia: 'Kroatien', hungary: 'Ungarn',
    world: 'Welt & Geografie', science: 'Wissenschaft & Natur', history: 'Geschichte', food: 'Essen & Kultur',
  };
  for (const [id, name] of Object.entries(want)) assert.equal(STRINGS.de[`topic.${id}`], name);
  assert.equal(STRINGS.de['home.dailyKicker'], 'Tagesquiz');
});

test('tn picks _one / _other', () => {
  setLang('de');
  assert.equal(tn('setup.questionCount', 1), '1 Frage');
  assert.equal(tn('setup.questionCount', 12), '12 Fragen');
  setLang('en');
  assert.equal(tn('setup.questionCount', 1), '1 question');
  assert.equal(tn('setup.questionCount', 12), '12 questions');
});

test('initLang reads mp.lang, falls back to navigator; setLang persists', () => {
  const store = memoryStorage({ 'mp.lang': 'de' });
  initLang(store, { languages: ['en-US'] });
  assert.equal(getLang(), 'de');
  setLang('en');
  assert.equal(store.map.get('mp.lang'), 'en');

  initLang(memoryStorage(), { languages: ['de-CH'] });
  assert.equal(getLang(), 'de');
  initLang(memoryStorage(), { language: 'en-GB' });
  assert.equal(getLang(), 'en');
});

test('initLang / setLang tolerate missing or throwing storage', () => {
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  initLang(throwing, { languages: ['de'] });
  assert.equal(getLang(), 'de');
  setLang('en');
  assert.equal(getLang(), 'en');
  initLang(null, undefined);
  assert.equal(getLang(), 'en');
});
