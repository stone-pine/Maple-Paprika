// Home: logo, Daily challenge tile, Solo and Duel, Review mistakes, Stats.
import { h } from '../dom.js';
import { icon } from '../art.js';
import { fmt } from '../parts.js';
import { DAILY_COUNT } from '../../core/select.js';

export function render(app) {
  const daily = app.progress.dailyStatus(app.today());
  const mistakes = app.reviewCount();

  const streak = daily.streak > 0
    ? h('span', { class: 'streak' }, icon('flame', 18), `${daily.streak}-day streak`)
    : h('span', { class: 'streak streak-none' }, icon('flame', 18), 'Start a streak');

  const dailyTile = h('button', {
    class: `daily${daily.played ? ' is-done' : ''}`,
    type: 'button',
    'data-testid': 'mode-daily',
    disabled: daily.played,
    onClick: () => app.start({ mode: 'daily' }),
  },
  h('span', { class: 'daily-top' }, h('span', { class: 'daily-kicker' }, icon('calendar', 18), 'Daily challenge'), streak),
  daily.played
    ? [
      h('span', { class: 'daily-score' }, h('span', { class: 'num', 'data-testid': 'daily-score' }, fmt(daily.score)), h('span', null, 'points today')),
      h('span', { class: 'daily-sub' }, 'Done for today. New questions tomorrow.'),
    ]
    : [
      h('span', { class: 'daily-title' }, `Today’s ${DAILY_COUNT}`),
      h('span', { class: 'daily-sub' }, 'The same mixed questions all day. One go each day.'),
      h('span', { class: 'daily-cta' }, 'Play'),
    ]);

  const mode = (id, glyph, title, sub, onClick) => h('button', { class: `mode mode-${id}`, type: 'button', 'data-testid': `mode-${id}`, onClick },
    h('span', { class: 'mode-icon' }, icon(glyph, 28)),
    h('span', { class: 'mode-title' }, title),
    h('span', { class: 'mode-sub' }, sub));

  const row = (testid, glyph, title, sub, trailing, onClick, disabled = false) => h('button', {
    class: 'list-row', type: 'button', 'data-testid': testid, onClick, disabled,
  },
  h('span', { class: 'list-icon' }, icon(glyph, 22)),
  h('span', { class: 'list-text' }, h('span', { class: 'list-title' }, title), h('span', { class: 'small' }, sub)),
  trailing);

  return h('section', { class: 'screen home' },
    h('header', { class: 'home-head' },
      h('img', { class: 'logo', src: 'icons/logo.svg', alt: '', width: 64, height: 64 }),
      h('h1', { class: 'wordmark' }, 'Maple ', h('span', { class: 'amp' }, '&'), h('br'), 'Paprika'),
    ),
    dailyTile,
    h('div', { class: 'modes' },
      mode('solo', 'person', 'Solo', 'Pick a topic and play', () => app.go('setup', { mode: 'solo' })),
      mode('duel', 'people', 'Duel', 'Two players, one phone', () => app.go('setup', { mode: 'duel' })),
    ),
    h('div', { class: 'list card' },
      row('mode-review', 'repeat', 'Review mistakes',
        mistakes ? 'Replay the questions you missed' : 'Nothing to review yet',
        h('span', { class: `count${mistakes ? '' : ' count-zero'}`, 'data-testid': 'review-count' }, String(mistakes)),
        () => app.start({ mode: 'review' }), mistakes === 0),
      row('stats', 'chart', 'Stats', 'Best scores, accuracy and streak', icon('chevron', 20), () => app.go('stats')),
    ),
  );
}
