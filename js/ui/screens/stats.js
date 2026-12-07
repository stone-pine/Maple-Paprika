// Stats: daily streak, totals, per-topic best % (solo rounds) and accuracy, and
// "Reset progress" behind an in-app confirm sheet.
import { h } from '../dom.js';
import { icon, emblem } from '../art.js';
import { topBar, topicName, fmt } from '../parts.js';
import { confirmSheet } from '../sheet.js';
import { TOPICS, MIXED } from '../../core/topics.js';

const pctOf = (a, b) => (b > 0 ? Math.round((a / b) * 100) : null);

export function render(app) {
  const data = app.progress.data(); // always fresh: reset() replaces the object
  const streak = app.progress.dailyStatus(app.today()).streak;
  const all = Object.values(data.topics);
  const answered = all.reduce((s, t) => s + t.answered, 0);
  const correct = all.reduce((s, t) => s + t.correct, 0);
  const accuracy = pctOf(correct, answered);
  const mistakes = app.reviewCount();

  const tile = (glyph, value, label, testid) => h('div', { class: 'stat-tile', 'data-testid': testid },
    h('span', { class: 'stat-icon' }, icon(glyph, 18)),
    h('span', { class: 'stat-value' }, value),
    h('span', { class: 'small' }, label));

  const ids = [...TOPICS.map((t) => t.id), MIXED];
  const rows = ids.map((id) => {
    const t = data.topics[id] || { bestPct: 0, bestScore: 0, bestLength: 0, answered: 0, correct: 0 };
    const acc = pctOf(t.correct, t.answered);
    const hasBest = t.bestLength > 0;
    return h('li', { class: 'stat-row', 'data-testid': `stat-${id}` },
      emblem(id, 36),
      h('span', { class: 'stat-row-text' },
        h('span', { class: 'stat-row-name' }, topicName(id)),
        h('span', { class: 'small' },
          id === MIXED ? (hasBest ? 'Mixed solo rounds' : 'No mixed round yet')
            : t.answered ? `${acc}% right of ${fmt(t.answered)} answered` : 'Not played yet'),
        id !== MIXED ? h('span', { class: 'acc-bar', style: `--p:${(acc ?? 0) / 100}`, 'aria-hidden': 'true' }) : null),
      h('span', { class: 'stat-best' },
        h('strong', { class: hasBest ? '' : 'none', 'data-testid': `best-${id}` }, hasBest ? `${t.bestPct}%` : '–'),
        h('span', { class: 'small' }, hasBest ? `best of ${t.bestLength}` : 'best')),
    );
  });

  return h('section', { class: 'screen stats' },
    topBar('Stats', () => app.go('home')),
    h('div', { class: 'stat-tiles' },
      tile('flame', String(streak), 'day streak', 'stat-streak'),
      tile('check', accuracy === null ? '–' : `${accuracy}%`, `of ${fmt(answered)} right`, 'stat-accuracy'),
      tile('repeat', String(mistakes), 'to review', 'stat-mistakes'),
    ),
    h('h2', { class: 'section-title' }, 'Topics'),
    h('p', { class: 'small stats-note' }, 'Best is your top solo round as a share of the maximum points. Accuracy counts Solo, Daily and Review answers. Duels are not counted.'),
    h('ul', { class: 'stat-list card' }, rows),
    h('div', { class: 'grow' }),
    h('button', {
      class: 'btn btn-ghost btn-reset',
      type: 'button',
      'data-testid': 'reset',
      onClick: () => confirmSheet({
        title: 'Reset all progress?',
        body: 'This clears best scores, accuracy, your daily streak and today’s Daily result, and empties the mistakes list. It can’t be undone.',
        confirmLabel: 'Reset progress',
        danger: true,
        testid: 'reset',
        onConfirm: () => { app.progress.reset(); app.go('stats'); },
      }),
    }, 'Reset progress'),
  );
}
