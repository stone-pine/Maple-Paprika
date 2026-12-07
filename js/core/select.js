import { TOPICS, MIXED } from './topics.js';
import { createRng, shuffle } from './rng.js';

export const DAILY_COUNT = 7;
export const MAX_REVIEW = 30;

export function localDateKey(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// `topics` is an array of topic ids, or MIXED for every topic.
function inTopics(bank, topics) {
  if (topics === MIXED) return bank;
  const wanted = new Set(topics);
  return bank.filter((q) => wanted.has(q.topic));
}

// Key that per-topic bests are stored under: one topic -> its id, every topic -> 'mixed',
// any other combination -> null (no best is kept).
export function roundKey(topics) {
  if (topics === MIXED) return MIXED;
  const set = new Set(topics);
  if (set.size === 1) return [...set][0];
  if (set.size === TOPICS.length && TOPICS.every((t) => set.has(t.id))) return MIXED;
  return null;
}

export function countOptions(bank, topics) {
  const available = inTopics(bank, topics).length;
  if (available === 0) return [];
  if (available < 5) return [available];
  const max = Math.floor(Math.min(30, available) / 5) * 5;
  const out = [];
  for (let n = 5; n <= max; n += 5) out.push(n);
  return out;
}

// `exclude` (Set or array of ids): questions already played this session.
// Unseen questions come first; seen ones only fill up when the topic runs out.
export function pickQuestions(bank, { topics, count, rng, exclude }) {
  const seen = new Set(exclude || []);
  const pool = shuffle(inTopics(bank, topics), rng);
  const ordered = [...pool.filter((q) => !seen.has(q.id)), ...pool.filter((q) => seen.has(q.id))];
  return ordered.slice(0, count);
}

export function dailyQuestions(bank, dateKey) {
  const sorted = bank.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return shuffle(sorted, createRng('daily-' + dateKey)).slice(0, DAILY_COUNT);
}

export function reviewQuestions(bank, ids, rng) {
  const wanted = new Set(ids);
  const found = bank.filter((q) => wanted.has(q.id));
  return shuffle(found, rng).slice(0, MAX_REVIEW);
}
