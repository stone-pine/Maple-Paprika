// Home: logo, language switch, Daily challenge tile, Solo and Duel, Review mistakes, Stats.
import { h } from '../dom.js';
import { icon } from '../art.js';
import { fmt } from '../parts.js';
import { DAILY_COUNT } from '../../core/select.js';
import { t, tn, getLang } from '../../i18n.js';

// EN | DE segmented control. Each language is labelled in its own language.
function langSwitch(app) {
  const btn = (code, label, name) => h('button', {
    class: 'lang-btn',
    type: 'button',
    lang: code,
    'aria-label': name,
    'aria-pressed': String(getLang() === code),
    'data-testid': `lang-${code}`,
    onClick: () => { if (getLang() !== code) app.setLang(code); },
  }, label);
  return h('div', { class: 'lang-switch', role: 'group', 'aria-label': t('home.language') },
    btn('en', 'EN', 'English'), btn('de', 'DE', 'Deutsch'));
}

export function render(app) {
  const daily = app.progress.dailyStatus(app.today());
  const mistakes = app.reviewCount();

  const streak = daily.streak > 0
    ? h('span', { class: 'streak' }, icon('flame', 18), tn('streak', daily.streak))
    : h('span', { class: 'streak streak-none' }, icon('flame', 18), t('home.streakNone'));

  const dailyTile = h('button', {
    class: `daily${daily.played ? ' is-done' : ''}`,
    type: 'button',
    'data-testid': 'mode-daily',
    disabled: daily.played,
    onClick: () => app.start({ mode: 'daily' }),
  },
  h('span', { class: 'daily-top' }, h('span', { class: 'daily-kicker' }, icon('calendar', 18), t('home.dailyKicker')), streak),
  daily.played
    ? [
      h('span', { class: 'daily-score' }, h('span', { class: 'num', 'data-testid': 'daily-score' }, fmt(daily.score)), h('span', null, t('home.pointsToday'))),
      h('span', { class: 'daily-sub' }, t('home.dailyDone')),
    ]
    : [
      h('span', { class: 'daily-title' }, t('home.dailyTitle', { n: DAILY_COUNT })),
      h('span', { class: 'daily-sub' }, t('home.dailySub')),
      h('span', { class: 'daily-cta' }, t('home.play')),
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
      langSwitch(app),
    ),
    dailyTile,
    h('div', { class: 'modes' },
      mode('solo', 'person', t('mode.solo'), t('home.soloSub'), () => app.go('setup', { mode: 'solo' })),
      mode('duel', 'people', t('mode.duel'), t('home.duelSub'), () => app.go('setup', { mode: 'duel' })),
    ),
    h('div', { class: 'list card' },
      row('mode-review', 'repeat', t('home.review'),
        mistakes ? t('home.reviewSub') : t('home.reviewNone'),
        h('span', { class: `count${mistakes ? '' : ' count-zero'}`, 'data-testid': 'review-count' }, String(mistakes)),
        () => app.start({ mode: 'review' }), mistakes === 0),
      row('stats', 'chart', t('home.stats'), t('home.statsSub'), icon('chevron', 20), () => app.go('stats')),
    ),
  );
}
