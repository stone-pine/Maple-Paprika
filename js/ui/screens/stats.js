// Stats: daily streak, totals, per-topic best % (solo rounds) and accuracy, and
// "Reset progress" behind an in-app confirm sheet.
import { h } from '../dom.js';
import { icon, emblem } from '../art.js';
import { topBar, topicName, fmt } from '../parts.js';
import { confirmSheet } from '../sheet.js';
import { TOPICS, MIXED } from '../../core/topics.js';
import { t, tn } from '../../i18n.js';

const pctOf = (a, b) => (b > 0 ? Math.round((a / b) * 100) : null);

export function render(app) {
  const data = app.progress.data(); // always fresh: reset() replaces the object
  const streak = app.progress.dailyStatus(app.today()).streak;
  const all = Object.values(data.topics);
  const answered = all.reduce((sum, x) => sum + x.answered, 0);
  const correct = all.reduce((sum, x) => sum + x.correct, 0);
  const accuracy = pctOf(correct, answered);
  const mistakes = app.reviewCount();

  const tile = (glyph, value, label, testid) => h('div', { class: 'stat-tile', 'data-testid': testid },
    h('span', { class: 'stat-icon' }, icon(glyph, 18)),
    h('span', { class: 'stat-value' }, value),
    h('span', { class: 'small' }, label));

  const ids = [...TOPICS.map((x) => x.id), MIXED];
  const rows = ids.map((id) => {
    const s = data.topics[id] || { bestPct: 0, bestScore: 0, bestLength: 0, answered: 0, correct: 0 };
    const acc = pctOf(s.correct, s.answered);
    const hasBest = s.bestLength > 0;
    return h('li', { class: 'stat-row', 'data-testid': `stat-${id}` },
      emblem(id, 36),
      h('span', { class: 'stat-row-text' },
        h('span', { class: 'stat-row-name' }, topicName(id)),
        h('span', { class: 'small' },
          id === MIXED ? (hasBest ? t('stats.mixedRounds') : t('stats.mixedNone'))
            : s.answered ? t('stats.accuracy', { pct: acc, n: fmt(s.answered) }) : t('stats.notPlayed')),
        id !== MIXED ? h('span', { class: 'acc-bar', style: `--p:${(acc ?? 0) / 100}`, 'aria-hidden': 'true' }) : null),
      h('span', { class: 'stat-best' },
        h('strong', { class: hasBest ? '' : 'none', 'data-testid': `best-${id}` }, hasBest ? t('common.pct', { n: s.bestPct }) : '–'),
        h('span', { class: 'small' }, hasBest ? t('stats.bestOf', { n: s.bestLength }) : t('stats.best'))),
    );
  });

  return h('section', { class: 'screen stats' },
    topBar(t('home.stats'), () => app.go('home')),
    h('div', { class: 'stat-tiles' },
      tile('flame', String(streak), tn('stats.streak', streak), 'stat-streak'),
      tile('check', accuracy === null ? '–' : t('common.pct', { n: accuracy }), t('stats.right', { n: fmt(answered) }), 'stat-accuracy'),
      tile('repeat', String(mistakes), t('stats.toReview'), 'stat-mistakes'),
    ),
    h('h2', { class: 'section-title' }, t('common.topics')),
    h('p', { class: 'small stats-note' }, t('stats.note')),
    h('ul', { class: 'stat-list card' }, rows),
    h('div', { class: 'grow' }),
    h('button', {
      class: 'btn btn-ghost btn-reset',
      type: 'button',
      'data-testid': 'reset',
      onClick: () => confirmSheet({
        title: t('stats.resetTitle'),
        body: t('stats.resetBody'),
        confirmLabel: t('stats.reset'),
        danger: true,
        testid: 'reset',
        onConfirm: () => { app.progress.reset(); app.go('stats'); },
      }),
    }, t('stats.reset')),
  );
}
