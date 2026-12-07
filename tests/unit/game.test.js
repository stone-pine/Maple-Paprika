import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, beginTurn, submitAnswer, next,
  currentQuestion, currentPlayer, winner, starterOf,
} from '../../js/core/game.js';

const Q = [
  { id: 'q1', type: 'mc', difficulty: 'easy', answer: 1, options: ['a', 'b'] },
  { id: 'q2', type: 'tf', difficulty: 'hard', answer: true },
];

test('solo walks phases and sums score', () => {
  let s = createGame({ mode: 'solo', topics: ['canada'], questions: Q });
  assert.equal(s.phase, 'answer');
  assert.equal(s.index, 0);
  assert.equal(s.players.length, 1);
  assert.equal(s.players[0].name, 'You');
  assert.equal(currentQuestion(s).id, 'q1');
  s = submitAnswer(s, 1);
  assert.equal(s.phase, 'reveal');
  assert.equal(s.results[0][0].points, 100);
  s = next(s);
  assert.equal(s.phase, 'answer');
  assert.equal(s.index, 1);
  s = submitAnswer(s, true);
  s = next(s);
  assert.equal(s.phase, 'done');
  assert.equal(s.players[0].score, 300);
  assert.equal(s.players[0].correct, 2);
  assert.equal(winner(s), 0);
});

test('daily and review are solo-like', () => {
  for (const mode of ['daily', 'review']) {
    const s = createGame({ mode, topics: ['canada'], questions: Q });
    assert.equal(s.phase, 'answer');
    assert.equal(s.players.length, 1);
  }
});

test('duel flow', () => {
  let s = createGame({ mode: 'duel', topics: ['canada'], questions: Q, players: ['Ann', 'Bob'] });
  assert.equal(s.phase, 'handoff');
  assert.equal(s.turn, 0);
  assert.equal(currentPlayer(s).name, 'Ann');
  s = beginTurn(s);
  assert.equal(s.phase, 'answer');
  s = submitAnswer(s, 1);
  assert.equal(s.phase, 'handoff');
  assert.equal(s.turn, 1);
  assert.equal(currentPlayer(s).name, 'Bob');
  assert.equal(s.results[0][0].points, 100);
  s = beginTurn(s);
  s = submitAnswer(s, 0);
  assert.equal(s.phase, 'reveal');
  assert.equal(s.results[0].length, 2);
  assert.equal(s.results[0][1].points, 0);
  s = next(s);
  assert.equal(s.phase, 'answer');
  assert.equal(s.turn, 1);
  assert.equal(s.index, 1);
  s = submitAnswer(s, true);
  s = submitAnswer(beginTurn(s), true);
  assert.equal(s.phase, 'reveal');
  s = next(s);
  assert.equal(s.phase, 'done');
  assert.equal(s.players[0].score, 300);
  assert.equal(s.players[1].score, 200);
  assert.equal(winner(s), 0);
});

test('winner by points, not by correct count; ties draw', () => {
  const qs = [
    { id: 'a', type: 'tf', difficulty: 'easy', answer: true },
    { id: 'b', type: 'tf', difficulty: 'easy', answer: true },
    { id: 'c', type: 'tf', difficulty: 'hard', answer: true },
  ];
  const play = (aAns, bAns) => {
    let s = createGame({ mode: 'duel', topics: ['t'], questions: qs, players: ['A', 'B'] });
    for (let i = 0; i < qs.length; i++) {
      if (s.phase === 'handoff') s = beginTurn(s);
      const [first, second] = starterOf(s) === 0 ? [aAns, bAns] : [bAns, aAns];
      s = submitAnswer(s, first[i]);
      s = submitAnswer(beginTurn(s), second[i]);
      s = next(s);
    }
    return s;
  };
  // A: 2 correct (200 pts); B: 1 correct (200 hard) -> equal -> draw
  let s = play([true, true, false], [false, false, true]);
  assert.equal(s.players[0].correct, 2);
  assert.equal(s.players[1].correct, 1);
  assert.equal(winner(s), -1);
  // B has equal correct count but more points
  s = play([true, false, false], [false, false, true]);
  assert.equal(winner(s), 1);
  s = play([false, false, true], [true, true, false]);
  assert.equal(winner(s), -1);
  s = play([true, true, true], [true, false, false]);
  assert.equal(winner(s), 0);
});

test('wrong-phase calls throw', () => {
  const solo = createGame({ mode: 'solo', topics: ['t'], questions: Q });
  const rev = submitAnswer(solo, 1);
  assert.throws(() => submitAnswer(rev, 1), /Invalid phase/);
  assert.throws(() => beginTurn(solo), /Invalid phase/);
  assert.throws(() => next(solo), /Invalid phase/);
  const duel = createGame({ mode: 'duel', topics: ['t'], questions: Q, players: ['A', 'B'] });
  assert.throws(() => submitAnswer(duel, 1), /Invalid phase/);
  assert.throws(() => next(duel), /Invalid phase/);
});

test('input state is not mutated', () => {
  const s0 = createGame({ mode: 'duel', topics: ['t'], questions: Q, players: ['A', 'B'] });
  const snap = JSON.stringify(s0);
  const s1 = beginTurn(s0);
  const s2 = submitAnswer(s1, 1);
  assert.equal(JSON.stringify(s0), snap);
  const snap2 = JSON.stringify(s2);
  submitAnswer(beginTurn(s2), 0);
  assert.equal(JSON.stringify(s2), snap2);
});

test('createGame validates players and questions', () => {
  assert.throws(() => createGame({ mode: 'duel', topics: ['t'], questions: Q, players: ['A'] }));
  assert.throws(() => createGame({ mode: 'solo', topics: ['t'], questions: [] }));
});

test('winner is decided by points even when the other player has more correct answers', () => {
  const qs = [
    { id: 'a', type: 'tf', difficulty: 'easy', answer: true },
    { id: 'b', type: 'estimate', difficulty: 'hard', answer: 50, min: 0, max: 100 },
  ];
  let s = createGame({ mode: 'duel', topics: ['t'], questions: qs, players: ['A', 'B'] });
  // A: easy correct (100 pts, 1 correct) + estimate way off (0)
  // B: easy wrong (0) + estimate 60 -> partial credit, not "correct", but 130 pts
  s = submitAnswer(beginTurn(s), true);
  s = submitAnswer(beginTurn(s), false);
  s = next(s);
  s = submitAnswer(s, 60); // B starts question 2
  s = submitAnswer(beginTurn(s), 0);
  s = next(s);
  assert.equal(s.players[0].correct, 1);
  assert.equal(s.players[1].correct, 0);
  assert.equal(s.players[0].score, 100);
  assert.equal(s.players[1].score, 130);
  assert.equal(winner(s), 1);
});

test('all transitions throw in the done phase', () => {
  let s = createGame({ mode: 'solo', topics: ['t'], questions: Q });
  s = next(submitAnswer(s, 1));
  s = next(submitAnswer(s, true));
  assert.equal(s.phase, 'done');
  assert.throws(() => submitAnswer(s, 1), /Invalid phase/);
  assert.throws(() => beginTurn(s), /Invalid phase/);
  assert.throws(() => next(s), /Invalid phase/);
});

const TF = (id) => ({ id, type: 'tf', difficulty: 'easy', answer: true });
const duelOf = (n) => createGame({
  mode: 'duel', topics: ['t'], questions: Array.from({ length: n }, (_, i) => TF(`q${i}`)), players: ['A', 'B'],
});

// Plays one duel question: both players answer true (correct) unless told otherwise.
function playQuestion(s, first = true, second = true) {
  if (s.phase === 'handoff') s = beginTurn(s);
  s = submitAnswer(s, first);
  return submitAnswer(beginTurn(s), second);
}

test('duel alternates the starting player', () => {
  let s = duelOf(4);
  assert.deepEqual([0, 1, 2, 3].map((i) => starterOf(s, i)), [0, 1, 0, 1]);
  const order = [];
  for (let i = 0; i < 4; i++) {
    if (s.phase === 'handoff') s = beginTurn(s);
    order.push(s.turn);
    s = submitAnswer(s, true);
    order.push(s.turn);
    s = submitAnswer(beginTurn(s), true);
    s = next(s);
  }
  assert.deepEqual(order, [0, 1, 1, 0, 0, 1, 1, 0]);
  assert.equal(s.phase, 'done');
});

test('starterOf is always the first player outside duels', () => {
  const s = createGame({ mode: 'solo', topics: ['t'], questions: Q });
  assert.equal(starterOf(s, 1), 0);
  assert.equal(starterOf(s), 0);
});

test('duel next() skips the handoff', () => {
  let s = duelOf(3);
  assert.equal(s.phase, 'handoff');
  s = playQuestion(s);
  assert.equal(s.phase, 'reveal');
  s = next(s);
  assert.equal(s.phase, 'answer');
  assert.equal(s.turn, 1);
  assert.equal(currentPlayer(s).name, 'B');
  s = submitAnswer(s, true);
  assert.equal(s.phase, 'handoff');
  assert.equal(s.turn, 0);
});

test('duel results are stored by player, not by answer order', () => {
  let s = duelOf(2);
  s = next(playQuestion(s));
  s = submitAnswer(s, false); // B first, wrong
  s = submitAnswer(beginTurn(s), true); // A second, right
  assert.equal(s.phase, 'reveal');
  assert.equal(s.results[1][0].correct, true);
  assert.equal(s.results[1][1].correct, false);
  assert.equal(s.players[0].score, 200);
  assert.equal(s.players[1].score, 100);
  assert.equal(s.players[0].correct, 2);
  assert.equal(s.players[1].correct, 1);
});

test('duel with an odd question count ends with A starting the last one', () => {
  let s = duelOf(5);
  for (let i = 0; i < 4; i++) s = next(playQuestion(s));
  assert.equal(s.index, 4);
  assert.equal(s.turn, 0);
  assert.equal(s.phase, 'answer');
  s = submitAnswer(s, true);
  s = submitAnswer(beginTurn(s), false);
  s = next(s);
  assert.equal(s.phase, 'done');
  assert.equal(s.players[0].score, 500);
  assert.equal(s.players[1].score, 400);
  assert.equal(winner(s), 0);
});

test('createGame keeps topics and roundKey', () => {
  const s = createGame({ mode: 'solo', topics: ['canada', 'food'], roundKey: null, questions: Q });
  assert.deepEqual(s.topics, ['canada', 'food']);
  assert.equal(s.roundKey, null);
});
