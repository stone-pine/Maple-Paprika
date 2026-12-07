// German question text, merged over the English bank at round start.
//
// Overlay shape (see js/data/index.js `DE`): keyed by topic id, then by question id:
//   { canada: { 'ca-001': { prompt, explanation, options?, items?, pairs?, orderLabel?, unit?, answers? } } }
// Arrays are index-aligned with the English question (options[i] translates options[i],
// pairs[i] = [left, right] translates pairs[i]), so answer indices and order stay valid.
// Ids, answers, numbers (min/max/step) and sources are never overlaid.
// For `type` questions the German answers come first (shown as "the answer") and the English
// ones are still accepted.

const TEXT_KEYS = ['prompt', 'explanation', 'orderLabel', 'unit'];
const ARRAY_KEYS = ['options', 'items', 'pairs'];
const ALLOWED = new Set([...TEXT_KEYS, ...ARRAY_KEYS, 'answers']);

const isStr = (s) => typeof s === 'string' && s.trim() !== '';

function entryFor(q, overlays) {
  return overlays && overlays[q.topic] ? overlays[q.topic][q.id] : undefined;
}

export function localizeQuestion(q, lang, overlays) {
  if (lang !== 'de') return q;
  const o = entryFor(q, overlays);
  if (!o) return q;
  const out = { ...q };
  for (const k of [...TEXT_KEYS, ...ARRAY_KEYS]) if (o[k] !== undefined) out[k] = o[k];
  if (q.type === 'type' && Array.isArray(o.answers)) out.answers = [...new Set([...o.answers, ...q.answers])];
  return out;
}

// Problems with the German overlay for the questions in `bank` (empty = complete and
// shape-valid). Every question needs prompt + explanation, plus whatever translatable text
// its type carries: options (mc), items (order), pairs (match), answers (type), and orderLabel
// / unit when the English question has one. Each problem starts with the question id.
export function germanCoverageProblems(bank, overlays) {
  const out = [];
  const ids = new Set(bank.map((q) => q.id));
  const topics = new Set(bank.map((q) => q.topic));

  for (const q of bank) {
    const err = (m) => out.push(`${q.id}: ${m}`);
    const o = entryFor(q, overlays);
    if (!o || typeof o !== 'object') { err('missing German entry'); continue; }

    for (const k of Object.keys(o)) if (!ALLOWED.has(k)) err(`unknown key "${k}"`);
    for (const k of ['prompt', 'explanation']) if (!isStr(o[k])) err(`${k} is missing or empty`);

    const sameStrings = (key, expectLen) => {
      const a = o[key];
      if (!Array.isArray(a)) return err(`${key} is missing`);
      if (a.length !== expectLen) return err(`${key} has ${a.length} entries, English has ${expectLen}`);
      if (!a.every(isStr)) return err(`${key} has an empty entry`);
      if (new Set(a).size !== a.length) return err(`${key} has duplicates`);
      return null;
    };
    if (q.type === 'mc') sameStrings('options', q.options.length);
    else if (o.options !== undefined) err('options only belong to mc questions');
    if (q.type === 'order') sameStrings('items', q.items.length);
    else if (o.items !== undefined) err('items only belong to order questions');

    if (q.type === 'match') {
      const p = o.pairs;
      if (!Array.isArray(p)) err('pairs is missing');
      else if (p.length !== q.pairs.length) err(`pairs has ${p.length} entries, English has ${q.pairs.length}`);
      else if (!p.every((x) => Array.isArray(x) && x.length === 2 && isStr(x[0]) && isStr(x[1]))) err('pairs has an empty or malformed entry');
      else if (new Set(p.map((x) => x[0])).size !== p.length || new Set(p.map((x) => x[1])).size !== p.length) err('pairs has duplicates');
    } else if (o.pairs !== undefined) err('pairs only belong to match questions');

    if (q.type === 'type') {
      if (!Array.isArray(o.answers) || o.answers.length === 0) err('answers is missing');
      else if (!o.answers.every(isStr)) err('answers has an empty entry');
    } else if (o.answers !== undefined) err('answers only belong to type questions');

    for (const k of ['orderLabel', 'unit']) {
      // An empty English value (e.g. unit: '' on year questions) means "none": no German one either.
      const has = isStr(q[k]);
      if (has && !isStr(o[k])) err(`${k} is missing or empty`);
      else if (!has && o[k] !== undefined) err(`${k} has no English counterpart`);
    }
  }

  // Entries that translate nothing (typo'd or deleted ids), for the topics checked here.
  for (const topic of topics) {
    for (const id of Object.keys((overlays && overlays[topic]) || {})) {
      if (!ids.has(id)) out.push(`${id}: German entry has no question in the bank`);
    }
  }
  return out;
}
