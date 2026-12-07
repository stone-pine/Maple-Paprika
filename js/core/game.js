import { evaluate } from './scoring.js';

const MODES = ['solo', 'daily', 'review', 'duel'];

function invalid() {
  return new Error('Invalid phase');
}

export function createGame({ mode, topics, roundKey = null, questions, players } = {}) {
  if (!MODES.includes(mode)) throw new Error(`Unknown mode: ${mode}`);
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('A game needs at least one question');
  }
  let names;
  if (mode === 'duel') {
    if (!Array.isArray(players) || players.length !== 2) {
      throw new Error('Duel needs exactly two players');
    }
    names = players;
  } else {
    names = [players && players[0] ? players[0] : 'You'];
  }
  return {
    mode,
    topics,
    roundKey,
    questions,
    players: names.map((name) => ({ name, score: 0, correct: 0 })),
    index: 0,
    turn: 0,
    phase: mode === 'duel' ? 'handoff' : 'answer',
    // results[i][p] is player p's result for question i (undefined until they answer).
    results: questions.map(() => names.map(() => undefined)),
  };
}

// Duels alternate who answers first: A on the 1st question, B on the 2nd, and so on.
export const starterOf = (s, index = s.index) => (s.mode === 'duel' ? index % 2 : 0);

export const currentQuestion = (s) => s.questions[s.index];
export const currentPlayer = (s) => s.players[s.turn];

export function beginTurn(s) {
  if (s.phase !== 'handoff') throw invalid();
  return { ...s, phase: 'answer' };
}

export function submitAnswer(s, response) {
  if (s.phase !== 'answer') throw invalid();
  const { fraction, points, correct } = evaluate(currentQuestion(s), response);
  const results = s.results.map((r, i) =>
    i === s.index ? r.map((slot, p) => (p === s.turn ? { response, fraction, points, correct } : slot)) : r);
  const players = s.players.map((p, i) =>
    i === s.turn
      ? { ...p, score: p.score + points, correct: p.correct + (correct ? 1 : 0) }
      : p);
  if (s.turn === starterOf(s)) {
    if (s.players.length === 1) return { ...s, players, results, phase: 'reveal' };
    return { ...s, players, results, turn: 1 - s.turn, phase: 'handoff' };
  }
  return { ...s, players, results, phase: 'reveal' };
}

export function next(s) {
  if (s.phase !== 'reveal') throw invalid();
  if (s.index + 1 >= s.questions.length) return { ...s, phase: 'done' };
  const index = s.index + 1;
  // The next question's starter picks up the phone straight away: no handoff screen.
  return { ...s, index, turn: starterOf(s, index), phase: 'answer' };
}

export function winner(s) {
  if (s.players.length === 1) return 0;
  const [a, b] = s.players;
  if (a.score === b.score) return -1;
  return a.score > b.score ? 0 : 1;
}
