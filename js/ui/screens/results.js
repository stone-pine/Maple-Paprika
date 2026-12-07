// Results: score, percentage and a per-question recap, then Play again / Home.
// Duel: the winner (most points) or a draw, with both players' points and correct answers.
import { h } from '../dom.js';
import { icon } from '../art.js';
import { avatar, fmt, locale, topicsLabel, reducedMotion } from '../parts.js';
import { describeAnswer } from '../../core/describe.js';
import { maxPoints } from '../../core/scoring.js';
import { winner } from '../../core/game.js';
import { t, tn, getLang } from '../../i18n.js';

// The one orchestrated moment: the final score counts up.
function countUp(el, to) {
  if (reducedMotion() || to === 0) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const dur = Math.min(900, 300 + to);
  el.textContent = '0';
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    el.textContent = fmt(Math.round(to * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function longDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
}

function verdict(pct) {
  if (pct >= 90) return t('verdict.top');
  if (pct >= 70) return t('verdict.great');
  if (pct >= 45) return t('verdict.solid');
  return t('verdict.low');
}

function recapRow(q, i, cells) {
  return h('li', { class: 'recap-row' },
    h('span', { class: 'recap-n' }, String(i + 1)),
    h('span', { class: 'recap-text' },
      h('span', { class: 'recap-prompt' }, q.prompt),
      h('span', { class: 'small' }, describeAnswer(q, getLang()))),
    cells);
}

function pointsCell(r) {
  const tone = r.correct ? 'ok' : r.points > 0 ? 'close' : 'bad';
  return h('span', { class: `recap-pts tone-${tone}` }, h('span', { class: 'reveal-mark' }, icon(r.correct ? 'check' : r.points > 0 ? 'minus' : 'cross', 14)), String(r.points));
}

function soloResults(app) {
  const g = app.game;
  const p = g.players[0];
  const max = maxPoints(g.questions);
  const pct = Math.round((p.score / max) * 100);
  const title = t(`results.${g.mode}`);
  const score = h('span', { class: 'num score-num', 'data-testid': 'final-score' }, fmt(p.score));
  countUp(score, p.score);

  let extra = null;
  if (g.mode === 'daily') {
    const streak = app.progress.dailyStatus(app.round.dateKey).streak;
    extra = h('p', { class: 'streak streak-result' }, icon('flame', 18), streak === 1 ? t('results.streakStarted') : tn('streak', streak));
  } else if (g.mode === 'review') {
    const left = app.reviewCount();
    extra = h('p', { class: 'small center' }, left === 0 ? t('results.reviewEmpty') : t('results.reviewLeft', { n: left }));
  }

  const again = g.mode === 'daily' || (g.mode === 'review' && app.reviewCount() === 0)
    ? null
    : h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'play-again', onClick: () => app.start(app.round.config) },
      g.mode === 'review' ? t('results.reviewAgain') : t('results.playAgain'));

  return h('section', { class: 'screen results' },
    h('header', { class: 'results-head' },
      h('p', { class: 'small' }, g.mode === 'solo' ? topicsLabel(g.topics) : g.mode === 'daily' ? longDate(app.round.dateKey) : t('results.mistakes')),
      h('h1', { class: 'title' }, title)),
    h('div', { class: 'score-card' },
      h('div', { class: 'score-main' }, score, h('span', { class: 'score-of' }, t('results.of', { max: fmt(max) }))),
      h('div', { class: 'score-stats' },
        h('span', null, h('strong', { 'data-testid': 'final-pct' }, t('common.pct', { n: pct })), t('results.ofMax')),
        h('span', null, h('strong', null, `${p.correct}/${g.questions.length}`), t('results.correct'))),
      h('p', { class: 'score-verdict' }, verdict(pct)),
      extra),
    h('h2', { class: 'section-title' }, t('common.questions')),
    h('ol', { class: 'recap card' }, g.questions.map((q, i) => recapRow(q, i, pointsCell(g.results[i][0])))),
    h('div', { class: 'footer' },
      again,
      h('button', { class: 'btn', type: 'button', 'data-testid': 'home', onClick: () => app.go('home') }, t('common.home'))),
  );
}

function duelResults(app) {
  const g = app.game;
  const w = winner(g);
  const headline = w === -1 ? t('results.draw') : t('results.wins', { name: g.players[w].name });

  const playerCard = (p, i) => h('div', { class: `duel-card p${i + 1}${w === i ? ' is-winner' : ''}`, 'data-testid': `duel-player-${i}` },
    avatar(p.name, i, 'lg'),
    h('span', { class: 'duel-name' }, p.name),
    h('span', { class: 'num duel-score' }, fmt(p.score)),
    h('span', { class: 'small' }, t('results.playerCorrect', { n: p.correct, total: g.questions.length })),
    w === i ? h('span', { class: 'duel-flag' }, t('results.winner')) : null);

  return h('section', { class: 'screen results results-duel' },
    h('header', { class: 'results-head center' },
      h('p', { class: 'small' }, tn('results.duelHead', g.questions.length, { topics: topicsLabel(g.topics) })),
      h('h1', { class: 'title winner-title', 'data-testid': 'winner', 'data-winner': w === -1 ? 'draw' : g.players[w].name }, headline)),
    h('div', { class: 'duel-cards' }, g.players.map(playerCard)),
    h('h2', { class: 'section-title' }, t('common.questions')),
    h('ol', { class: 'recap card' }, g.questions.map((q, i) => recapRow(q, i,
      h('span', { class: 'recap-duo' }, g.results[i].map((r, j) => h('span', { class: `recap-duo-cell p${j + 1}` }, pointsCell(r))))))),
    h('div', { class: 'footer' },
      h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'play-again', onClick: () => app.start(app.round.config) }, t('results.rematch')),
      h('button', { class: 'btn', type: 'button', 'data-testid': 'home', onClick: () => app.go('home') }, t('common.home'))),
  );
}

export function render(app) {
  return app.game.mode === 'duel' ? duelResults(app) : soloResults(app);
}
