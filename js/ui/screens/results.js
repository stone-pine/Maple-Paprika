// Results: score, percentage and a per-question recap, then Play again / Home.
// Duel: the winner (most points) or a draw, with both players' points and correct answers.
import { h } from '../dom.js';
import { icon } from '../art.js';
import { avatar, fmt, topicsLabel, reducedMotion } from '../parts.js';
import { describeAnswer } from '../../core/describe.js';
import { maxPoints } from '../../core/scoring.js';
import { winner } from '../../core/game.js';

// The one orchestrated moment: the final score counts up.
function countUp(el, to) {
  if (reducedMotion() || to === 0) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const dur = Math.min(900, 300 + to);
  el.textContent = '0';
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    el.textContent = fmt(Math.round(to * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function longDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function verdict(pct) {
  if (pct >= 90) return 'Outstanding round.';
  if (pct >= 70) return 'Great round.';
  if (pct >= 45) return 'Solid effort.';
  return 'Plenty learned this time.';
}

function recapRow(q, i, cells) {
  return h('li', { class: 'recap-row' },
    h('span', { class: 'recap-n' }, String(i + 1)),
    h('span', { class: 'recap-text' },
      h('span', { class: 'recap-prompt' }, q.prompt),
      h('span', { class: 'small' }, describeAnswer(q))),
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
  const title = { solo: 'Round complete', daily: 'Daily challenge done', review: 'Review done' }[g.mode];
  const score = h('span', { class: 'num score-num', 'data-testid': 'final-score' }, fmt(p.score));
  countUp(score, p.score);

  let extra = null;
  if (g.mode === 'daily') {
    const streak = app.progress.dailyStatus(app.round.dateKey).streak;
    extra = h('p', { class: 'streak streak-result' }, icon('flame', 18), streak === 1 ? 'Streak started: 1 day' : `${streak}-day streak`);
  } else if (g.mode === 'review') {
    const left = app.reviewCount();
    extra = h('p', { class: 'small center' }, left === 0 ? 'Your mistakes list is empty.' : `${left} still to review.`);
  }

  const again = g.mode === 'daily' || (g.mode === 'review' && app.reviewCount() === 0)
    ? null
    : h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'play-again', onClick: () => app.start(app.round.config) },
      g.mode === 'review' ? 'Review again' : 'Play again');

  return h('section', { class: 'screen results' },
    h('header', { class: 'results-head' },
      h('p', { class: 'small' }, g.mode === 'solo' ? topicsLabel(g.topics) : g.mode === 'daily' ? longDate(app.round.dateKey) : 'Your mistakes'),
      h('h1', { class: 'title' }, title)),
    h('div', { class: 'score-card' },
      h('div', { class: 'score-main' }, score, h('span', { class: 'score-of' }, `of ${fmt(max)} points`)),
      h('div', { class: 'score-stats' },
        h('span', null, h('strong', { 'data-testid': 'final-pct' }, `${pct}%`), 'of max'),
        h('span', null, h('strong', null, `${p.correct}/${g.questions.length}`), 'correct')),
      h('p', { class: 'score-verdict' }, verdict(pct)),
      extra),
    h('h2', { class: 'section-title' }, 'Questions'),
    h('ol', { class: 'recap card' }, g.questions.map((q, i) => recapRow(q, i, pointsCell(g.results[i][0])))),
    h('div', { class: 'footer' },
      again,
      h('button', { class: 'btn', type: 'button', 'data-testid': 'home', onClick: () => app.go('home') }, 'Home')),
  );
}

function duelResults(app) {
  const g = app.game;
  const w = winner(g);
  const headline = w === -1 ? 'It’s a draw' : `${g.players[w].name} wins!`;

  const playerCard = (p, i) => h('div', { class: `duel-card p${i + 1}${w === i ? ' is-winner' : ''}`, 'data-testid': `duel-player-${i}` },
    avatar(p.name, i, 'lg'),
    h('span', { class: 'duel-name' }, p.name),
    h('span', { class: 'num duel-score' }, fmt(p.score)),
    h('span', { class: 'small' }, `${p.correct} of ${g.questions.length} correct`),
    w === i ? h('span', { class: 'duel-flag' }, 'Winner') : null);

  return h('section', { class: 'screen results results-duel' },
    h('header', { class: 'results-head center' },
      h('p', { class: 'small' }, `${topicsLabel(g.topics)}, ${g.questions.length} questions`),
      h('h1', { class: 'title winner-title', 'data-testid': 'winner', 'data-winner': w === -1 ? 'draw' : g.players[w].name }, headline)),
    h('div', { class: 'duel-cards' }, g.players.map(playerCard)),
    h('h2', { class: 'section-title' }, 'Questions'),
    h('ol', { class: 'recap card' }, g.questions.map((q, i) => recapRow(q, i,
      h('span', { class: 'recap-duo' }, g.results[i].map((r, j) => h('span', { class: `recap-duo-cell p${j + 1}` }, pointsCell(r))))))),
    h('div', { class: 'footer' },
      h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'play-again', onClick: () => app.start(app.round.config) }, 'Rematch'),
      h('button', { class: 'btn', type: 'button', 'data-testid': 'home', onClick: () => app.go('home') }, 'Home')),
  );
}

export function render(app) {
  return app.game.mode === 'duel' ? duelResults(app) : soloResults(app);
}
