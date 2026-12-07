// Reveal (duel): the correct answer, the explanation, and what each player answered with
// the points they got. Running totals underneath.
import { h } from '../dom.js';
import { icon } from '../art.js';
import { badge, avatar, fmt } from '../parts.js';
import { describeAnswer, describeResponse } from '../../core/describe.js';
import { quizHeader } from './quiz.js';
import { currentQuestion, starterOf } from '../../core/game.js';
import { t, getLang } from '../../i18n.js';

export function render(app) {
  const g = app.game;
  const q = currentQuestion(g);
  const answers = g.results[g.index];
  const last = g.index === g.questions.length - 1;

  const playerRow = (p, i) => {
    const r = answers[i];
    const tone = r.correct ? 'ok' : r.points > 0 ? 'close' : 'bad';
    return h('li', { class: `reveal-player tone-${tone}`, 'data-testid': `reveal-player-${i}` },
      avatar(p.name, i),
      h('span', { class: 'reveal-text' },
        h('span', { class: 'reveal-name' }, p.name),
        h('span', { class: 'reveal-said' }, describeResponse(q, r.response, getLang()))),
      h('span', { class: 'reveal-points' },
        h('span', { class: 'reveal-mark' }, icon(r.correct ? 'check' : r.points > 0 ? 'minus' : 'cross', 16)),
        `+${r.points}`),
    );
  };

  return h('section', { class: 'screen reveal', 'data-testid': 'reveal' },
    quizHeader(app),
    h('div', { class: 'quiz-meta' }, h('span', { class: 'small' }, t('reveal.both')), badge(q.difficulty)),
    h('h2', { class: 'prompt prompt-sm' }, q.prompt),
    h('div', { class: 'answer-card' },
      h('span', { class: 'small' }, t('reveal.correct')),
      h('p', { class: 'answer-text' }, describeAnswer(q, getLang()))),
    h('ul', { class: 'reveal-players card' }, g.players.map(playerRow)),
    h('p', { class: 'explanation card', 'data-testid': 'explanation' }, q.explanation),
    h('div', { class: 'grow' }),
    h('div', { class: 'footer' },
      h('div', { class: 'tally', 'aria-label': t('reveal.tally') },
        g.players.map((p, i) => h('span', { class: `tally-p p${i + 1}` }, h('span', null, p.name), h('strong', null, fmt(p.score))))),
      h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'next', onClick: () => app.next() },
        last ? t('reveal.seeWinner') : t('reveal.next', { name: g.players[starterOf(g, g.index + 1)].name })),
    ),
  );
}
