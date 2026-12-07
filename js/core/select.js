import { MIXED } from './topics.js';
import { createRng, shuffle } from './rng.js';

export const DAILY_COUNT = 7;
export const MAX_REVIEW = 30;

export function localDateKey(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function inTopic(bank, topic) {
  return topic === MIXED ? bank : bank.filter((q) => q.topic === topic);
}

export function countOptions(bank, topicId) {
  const available = inTopic(bank, topicId).length;
  if (available === 0) return [];
  if (available < 5) return [available];
  const max = Math.floor(Math.min(30, available) / 5) * 5;
  const out = [];
  for (let n = 5; n <= max; n += 5) out.push(n);
  return out;
}

// `exclude` (Set or array of ids): questions already played this session.
// Unseen questions come first; seen ones only fill up when the topic runs out.
export function pickQuestions(bank, { topic, count, rng, exclude }) {
  const seen = new Set(exclude || []);
  const pool = shuffle(inTopic(bank, topic), rng);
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
