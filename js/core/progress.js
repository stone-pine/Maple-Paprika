// Per-topic stats, mistakes list and daily streak. DOM-free; storage is injected.
export const STORAGE_KEY = 'mp.progress.v1';

function defaults() {
  return { version: 1, topics: {}, mistakes: [], daily: { lastDate: null, streak: 0, scores: {} } };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function sanitize(raw) {
  const d = defaults();
  if (!isObj(raw)) return d;
  if (isObj(raw.topics)) {
    const num = (v) => (Number.isFinite(v) ? v : 0);
    for (const [id, t] of Object.entries(raw.topics)) {
      if (!isObj(t)) continue;
      d.topics[id] = {
        bestPct: num(t.bestPct),
        bestScore: num(t.bestScore),
        bestLength: num(t.bestLength),
        answered: num(t.answered),
        correct: num(t.correct),
      };
    }
  }
  if (Array.isArray(raw.mistakes)) d.mistakes = [...new Set(raw.mistakes.filter((x) => typeof x === 'string'))];
  if (isObj(raw.daily)) {
    d.daily.lastDate = typeof raw.daily.lastDate === 'string' ? raw.daily.lastDate : null;
    d.daily.streak = Number.isFinite(raw.daily.streak) ? raw.daily.streak : 0;
    if (isObj(raw.daily.scores)) {
      for (const [k, v] of Object.entries(raw.daily.scores)) {
        if (Number.isFinite(v)) d.daily.scores[k] = v;
      }
    }
  }
  return d;
}

function parseKey(k) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// Local calendar-day difference b - a (DST safe via rounding).
function dayDiff(a, b) {
  return Math.round((parseKey(b) - parseKey(a)) / 86400000);
}

export function createProgress(storage) {
  let state = defaults();
  try {
    const raw = storage && storage.getItem(STORAGE_KEY);
    if (raw) state = sanitize(JSON.parse(raw));
  } catch {
    state = defaults();
  }

  function save() {
    try {
      if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // private mode / quota: keep working in memory
    }
  }

  function topic(id) {
    return (state.topics[id] ??= { bestPct: 0, bestScore: 0, bestLength: 0, answered: 0, correct: 0 });
  }

  return {
    data: () => state,

    recordAnswer(q, correct) {
      const t = topic(q.topic);
      t.answered += 1;
      if (correct) {
        t.correct += 1;
        state.mistakes = state.mistakes.filter((id) => id !== q.id);
      } else if (!state.mistakes.includes(q.id)) {
        state.mistakes.push(q.id);
      }
      save();
    },

    recordRound(topicId, score, max, length) {
      if (!(max > 0)) return;
      const t = topic(topicId);
      const pct = Math.round((score / max) * 100);
      if (t.bestLength === 0 || pct > t.bestPct) {
        t.bestPct = pct;
        t.bestScore = score;
        t.bestLength = length;
      }
      save();
    },

    recordDaily(dateKey, score) {
      const d = state.daily;
      if (d.lastDate === dateKey) return;
      d.streak = d.lastDate && dayDiff(d.lastDate, dateKey) === 1 ? d.streak + 1 : 1;
      d.lastDate = dateKey;
      d.scores[dateKey] = score;
      save();
    },

    dailyStatus(dateKey) {
      const d = state.daily;
      const played = Object.hasOwn(d.scores, dateKey);
      const gap = d.lastDate ? dayDiff(d.lastDate, dateKey) : Infinity;
      return { played, score: played ? d.scores[dateKey] : 0, streak: gap <= 1 ? d.streak : 0 };
    },

    reset() {
      state = defaults();
      try {
        if (storage) storage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    },
  };
}
