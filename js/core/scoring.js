import { matchesTyped } from './text.js';

export const BASE_POINTS = { easy: 100, medium: 150, hard: 200 };

const FULL_CREDIT_ERR = 0.02; // fraction of range
const ZERO_CREDIT_ERR = 0.25;

export function scoreFraction(q, response) {
  if (response === null || response === undefined) return 0;
  switch (q.type) {
    case 'mc':
      return response === q.answer ? 1 : 0;
    case 'tf':
      return response === q.answer ? 1 : 0;
    case 'estimate': {
      const r = Number(response);
      if (!Number.isFinite(r)) return 0;
      const range = q.max - q.min;
      if (!(range > 0)) return r === q.answer ? 1 : 0;
      const err = Math.abs(r - q.answer) / range;
      if (err <= FULL_CREDIT_ERR) return 1;
      if (err >= ZERO_CREDIT_ERR) return 0;
      return (ZERO_CREDIT_ERR - err) / (ZERO_CREDIT_ERR - FULL_CREDIT_ERR);
    }
    case 'order': {
      if (!Array.isArray(response)) return 0;
      const hits = q.items.filter((item, i) => response[i] === item).length;
      return hits / q.items.length;
    }
    case 'match': {
      if (typeof response !== 'object') return 0;
      const hits = q.pairs.filter(([l, r]) => response[l] === r).length;
      return hits / q.pairs.length;
    }
    case 'type':
      return matchesTyped(String(response), q.answers) ? 1 : 0;
    default:
      return 0;
  }
}

export function isCorrect(q, fraction) {
  return fraction >= (q.type === 'estimate' ? 0.8 : 0.999);
}

export function evaluate(q, response) {
  const fraction = scoreFraction(q, response);
  return {
    fraction,
    points: Math.round(BASE_POINTS[q.difficulty] * fraction),
    correct: isCorrect(q, fraction),
  };
}

export function maxPoints(questions) {
  return questions.reduce((sum, q) => sum + BASE_POINTS[q.difficulty], 0);
}
