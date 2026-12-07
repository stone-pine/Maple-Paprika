// Quiz: progress bar, question n/N, topic, difficulty badge, type hint and the type view.
// Solo, Daily and Review show inline feedback + explanation + Next after each answer.
// In a duel the view is always freshly mounted for the current player and the app moves
// on as soon as they submit, so nothing of the other player's answer is ever shown here.
import { h, settle } from '../dom.js';
import { icon } from '../art.js';
import { scrollIntoScreen } from '../viewport.js';
import { badge, iconButton, topicChip, playerPill, reducedMotion } from '../parts.js';
import { describeAnswer } from '../../core/describe.js';
import { confirmSheet } from '../sheet.js';
import { currentQuestion, currentPlayer } from '../../core/game.js';
import * as mc from '../types/mc.js';
import * as tf from '../types/tf.js';
import * as estimate from '../types/estimate.js';
import * as order from '../types/order.js';
import * as match from '../types/match.js';
import * as typed from '../types/type.js';
import { t, getLang } from '../../i18n.js';

const VIEWS = { mc, tf, estimate, order, match, type: typed };

// The quit-confirm sheet; also opened by the Android Back button (js/app.js).
export function openQuit(app) {
  const g = app.game;
  confirmSheet({
    title: g.mode === 'duel' ? t('quit.titleDuel') : t('quit.title'),
    body: g.mode === 'duel'
      ? t('quit.bodyDuel')
      : g.mode === 'daily'
        ? t('quit.bodyDaily')
        : t('quit.body'),
    confirmLabel: g.mode === 'duel' ? t('quit.endDuel') : t('quit.leave'),
    danger: true,
    testid: 'quit',
    onConfirm: () => app.quit(),
  });
}

export function quitButton(app) {
  return iconButton('close', t('quit.leave'), () => openQuit(app), { 'data-testid': 'quit' });
}

export function quizHeader(app) {
  const g = app.game;
  const n = g.index + 1;
  const total = g.questions.length;
  return h('header', { class: 'quiz-top' },
    quitButton(app),
    h('div', {
      class: 'progress grow',
      role: 'progressbar',
      'aria-label': t('quiz.progress'),
      'aria-valuemin': '0',
      'aria-valuemax': String(total),
      'aria-valuenow': String(n),
      style: `--p: ${(n - 1) / total}`,
    }),
    h('span', { class: 'quiz-count', 'data-testid': 'question-count' }, h('strong', null, String(n)), `/${total}`),
  );
}

export function render(app) {
  const g = app.game;
  const q = currentQuestion(g);
  const duel = g.mode === 'duel';
  const last = g.index === g.questions.length - 1;

  const container = h('div', {
    class: 'answer-view',
    'data-testid': 'answer-view',
    'data-type': q.type,
    'data-qid': q.id,
  });
  const footer = h('div', { class: 'footer' });
  const after = h('div', { class: 'after' });

  const view = VIEWS[q.type].mount(container, q, {
    rng: app.rng,
    footer,
    onSubmit(response) {
      const res = app.submit(response);
      if (duel) return; // the app already moved on to the handoff / reveal screen
      view.showFeedback(res);
      showResult(res);
    },
  });

  function showResult(res) {
    const tone = res.correct ? 'correct' : res.points > 0 ? 'close' : 'wrong';
    const title = res.correct
      ? (res.fraction < 0.999 ? t('quiz.closeEnough') : t('quiz.correct'))
      : res.points > 0 ? t('quiz.partly') : t('quiz.wrong');
    const showAnswer = !res.correct && (q.type === 'order' || q.type === 'match');
    const card = h('div', { class: `result result-${tone}` },
      h('p', { class: `feedback ${res.correct ? 'correct' : 'wrong'}`, 'data-testid': 'feedback', 'data-correct': String(res.correct) },
        h('span', { class: 'feedback-icon' }, icon(res.correct ? 'check' : res.points > 0 ? 'minus' : 'cross', 20)),
        h('span', { class: 'grow' }, title),
        h('span', { class: 'points' }, `+${res.points}`)),
      showAnswer ? h('p', { class: 'result-answer' }, h('span', { class: 'small' }, t('common.answer')), describeAnswer(q, getLang())) : null,
      h('p', { class: 'explanation', 'data-testid': 'explanation' }, q.explanation),
    );
    after.append(card);
    settle(footer); // Next appears where Submit was: ignore the rest of a double-tap
    footer.replaceChildren(h('button', {
      class: 'btn btn-primary', type: 'button', 'data-testid': 'next', onClick: () => app.next(),
    }, last ? t('quiz.seeResults') : t('quiz.next')));
    progress.style.setProperty('--p', (g.index + 1) / g.questions.length);
    requestAnimationFrame(() => scrollIntoScreen(card, { smooth: !reducedMotion() }));
  }

  const header = quizHeader(app);
  const progress = header.querySelector('.progress');
  return h('section', { class: `screen quiz quiz-${q.type}` },
    header,
    h('div', { class: 'quiz-meta' },
      duel ? playerPill(currentPlayer(g).name, g.turn) : topicChip(q.topic),
      badge(q.difficulty),
    ),
    h('h2', { class: 'prompt' }, q.prompt),
    h('p', { class: 'hint small' }, t(`hint.${q.type}`)),
    container,
    after,
    h('div', { class: 'grow' }),
    footer,
  );
}
