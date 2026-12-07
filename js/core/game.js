import { evaluate } from './scoring.js';

const MODES = ['solo', 'daily', 'review', 'duel'];

function invalid() {
  return new Error('Invalid phase');
}

export function createGame({ mode, topic, questions, players } = {}) {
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
    topic,
    questions,
    players: names.map((name) => ({ name, score: 0, correct: 0 })),
    index: 0,
    turn: 0,
    phase: mode === 'duel' ? 'handoff' : 'answer',
    results: questions.map(() => []),
  };
}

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
    i === s.index ? [...r, { response, fraction, points, correct }] : r);
  const players = s.players.map((p, i) =>
    i === s.turn
      ? { ...p, score: p.score + points, correct: p.correct + (correct ? 1 : 0) }
      : p);
  const lastPlayer = s.turn === s.players.length - 1;
  if (!lastPlayer) return { ...s, players, results, turn: s.turn + 1, phase: 'handoff' };
  return { ...s, players, results, phase: 'reveal' };
}

export function next(s) {
  if (s.phase !== 'reveal') throw invalid();
  if (s.index + 1 >= s.questions.length) return { ...s, phase: 'done' };
  return {
    ...s,
    index: s.index + 1,
    turn: 0,
    phase: s.mode === 'duel' ? 'handoff' : 'answer',
  };
}

export function winner(s) {
  if (s.players.length === 1) return 0;
  const [a, b] = s.players;
  if (a.score === b.score) return -1;
  return a.score > b.score ? 0 : 1;
}
