// Plain-text answers and responses for feedback, reveal and recap. `lang` picks the number
// format and the True / False / No answer words; question text is already localized.
import { STRINGS } from '../i18n.js';

const word = (lang, key) => (STRINGS[lang] || STRINGS.en)[key];

// Thousands separators only from 10,000 up, so years read naturally ("1867", not "1,867").
// German: "." groups thousands, "," marks decimals ("12.345", "2,5").
export function formatNumber(n, lang = 'en') {
  const x = Number(n);
  if (lang === 'de') return Math.abs(x) >= 10000 ? x.toLocaleString('de-DE') : String(x).replace('.', ',');
  return Math.abs(x) >= 10000 ? x.toLocaleString('en-US') : String(x);
}

function fmtNumber(q, n, lang) {
  const s = formatNumber(n, lang);
  return q.unit ? `${s} ${q.unit}` : s;
}

export function describeAnswer(q, lang = 'en') {
  switch (q.type) {
    case 'mc':
      return q.options[q.answer];
    case 'tf':
      return word(lang, q.answer ? 'answer.true' : 'answer.false');
    case 'estimate':
      return fmtNumber(q, q.answer, lang);
    case 'order':
      return q.items.join(' → ');
    case 'match':
      return q.pairs.map(([l, r]) => `${l} → ${r}`).join('; ');
    case 'type':
      return q.answers[0];
    default:
      return '';
  }
}

export function describeResponse(q, response, lang = 'en') {
  const none = word(lang, 'answer.none');
  if (response === null || response === undefined) return none;
  switch (q.type) {
    case 'mc':
      return q.options[response] ?? none;
    case 'tf':
      return word(lang, response ? 'answer.true' : 'answer.false');
    case 'estimate':
      return fmtNumber(q, response, lang);
    case 'order':
      return response.join(' → ');
    case 'match':
      return q.pairs.map(([l]) => `${l} → ${response[l] ?? '—'}`).join('; ');
    case 'type':
      return String(response).trim();
    default:
      return '';
  }
}
