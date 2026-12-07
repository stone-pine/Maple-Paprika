import { topicById } from './topics.js';

const DIFFICULTIES = ['easy', 'medium', 'hard'];
const TYPES = ['mc', 'tf', 'estimate', 'order', 'match', 'type'];
const ID_RE = /^[a-z]{2}-\d{3}$/;

const isStr = (s) => typeof s === 'string' && s.trim() !== '';
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const unique = (arr) => new Set(arr).size === arr.length;

// Returns a list of error strings (empty = valid); each starts with the id.
export function validateQuestion(q) {
  if (!q || typeof q !== 'object') return ['(unknown): question is not an object'];
  const id = typeof q.id === 'string' ? q.id : String(q.id);
  const errs = [];
  const err = (m) => errs.push(`${id}: ${m}`);

  if (typeof q.id !== 'string' || !ID_RE.test(q.id)) err('id must match /^[a-z]{2}-\\d{3}$/');
  const topic = topicById(q.topic);
  if (!topic) err(`unknown topic "${q.topic}"`);
  else if (typeof q.id === 'string' && ID_RE.test(q.id) && !q.id.startsWith(topic.prefix + '-')) {
    err(`id prefix does not match topic "${q.topic}" (expected "${topic.prefix}-")`);
  }
  if (!DIFFICULTIES.includes(q.difficulty)) err(`bad difficulty "${q.difficulty}"`);
  if (!isStr(q.prompt)) err('prompt is empty');
  if (!isStr(q.explanation)) err('explanation is empty');
  if (typeof q.source !== 'string' || !q.source.startsWith('https://')) err('source must start with https://');

  switch (q.type) {
    case 'mc':
      if (!Array.isArray(q.options) || q.options.length !== 4 || !q.options.every(isStr) || !unique(q.options)) {
        err('mc needs 4 unique non-empty options');
      }
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) err('mc answer must be an integer 0-3');
      break;
    case 'tf':
      if (typeof q.answer !== 'boolean') err('tf answer must be a boolean');
      break;
    case 'estimate':
      if (![q.answer, q.min, q.max, q.step].every(isNum)) err('estimate answer, min, max, step must be numbers');
      else if (q.answer < q.min || q.answer > q.max) err('estimate answer outside [min, max]');
      else if (q.step <= 0) err('estimate step must be > 0');
      break;
    case 'order':
      if (!Array.isArray(q.items) || q.items.length < 3 || q.items.length > 5 || !q.items.every(isStr) || !unique(q.items)) {
        err('order needs 3-5 unique non-empty items');
      }
      if (!isStr(q.orderLabel)) err('order needs an orderLabel');
      break;
    case 'match': {
      const p = q.pairs;
      if (!Array.isArray(p) || p.length < 3 || p.length > 4
        || !p.every((x) => Array.isArray(x) && x.length === 2 && isStr(x[0]) && isStr(x[1]))) {
        err('match needs 3-4 pairs of non-empty strings');
      } else if (!unique(p.map((x) => x[0])) || !unique(p.map((x) => x[1]))) {
        err('match has duplicate left or right values');
      }
      break;
    }
    case 'type':
      if (!Array.isArray(q.answers) || q.answers.length === 0 || !q.answers.every(isStr)) {
        err('type needs a non-empty list of accepted answers');
      }
      break;
    default:
      err(`unknown type "${q.type}"`);
  }
  return errs;
}

export function validateBank(qs) {
  const errs = [];
  const seen = new Set();
  const dupes = new Set();
  for (const q of qs) {
    errs.push(...validateQuestion(q));
    if (q && typeof q.id === 'string') {
      if (seen.has(q.id) && !dupes.has(q.id)) {
        dupes.add(q.id);
        errs.push(`${q.id}: duplicate id`);
      }
      seen.add(q.id);
    }
  }
  return errs;
}
