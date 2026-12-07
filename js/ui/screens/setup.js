// Setup for Solo and Duel: topic grid (with each topic's difficulty mix), question count
// chips from countOptions, and two player names for a duel (required, non-empty, different).
import { h } from '../dom.js';
import { emblem } from '../art.js';
import { topBar, topicName, topicsLabel, mixBar, avatar, difficultyLabel } from '../parts.js';
import { TOPICS, MIXED } from '../../core/topics.js';
import { countOptions } from '../../core/select.js';
import { t, tn } from '../../i18n.js';

function mixOf(bank, id) {
  const c = { easy: 0, medium: 0, hard: 0 };
  for (const q of bank) if (id === MIXED || q.topic === id) c[q.difficulty] += 1;
  return c;
}

export function render(app, { mode }) {
  const duel = mode === 'duel';
  const prefs = app.prefs[duel ? 'duel' : 'solo'];

  // --- names (duel) ---
  const nameError = h('p', { class: 'field-error small', 'aria-live': 'polite' });
  const nameInputs = [0, 1].map((i) => h('input', {
    class: 'input name-input',
    type: 'text',
    value: prefs.names?.[i] ?? '',
    maxlength: '16',
    placeholder: t('setup.player', { n: i + 1 }),
    autocomplete: 'off',
    autocorrect: 'off',
    autocapitalize: 'words',
    spellcheck: 'false',
    enterkeyhint: i === 0 ? 'next' : 'done',
    'aria-label': t('setup.playerName', { n: i + 1 }),
    'data-testid': i === 0 ? 'name-a' : 'name-b',
    onInput: () => { prefs.names[i] = nameInputs[i].value; update(); },
    onKeydown: (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (i === 0) nameInputs[1].focus(); else nameInputs[1].blur();
    },
  }));
  const avatars = [0, 1].map((i) => avatar(prefs.names?.[i] || `${i + 1}`, i));

  function names() {
    return nameInputs.map((el) => el.value.trim());
  }
  function namesProblem() {
    const [a, b] = names();
    if (!a || !b) return t('setup.errBoth');
    if (a.toLocaleLowerCase() === b.toLocaleLowerCase()) return t('setup.errSame');
    return '';
  }

  // --- topics ---
  // prefs.topics is an array of topic ids in TOPICS order; it is never empty.
  const allIds = TOPICS.map((x) => x.id);
  const isAll = () => prefs.topics.length === allIds.length;
  function toggle(id) {
    if (id === MIXED) {
      prefs.topics = isAll() ? [allIds[0]] : allIds.slice();
    } else if (isAll()) {
      prefs.topics = [id]; // everything selected: a tap picks just that topic
    } else if (prefs.topics.includes(id)) {
      if (prefs.topics.length > 1) prefs.topics = prefs.topics.filter((x) => x !== id);
    } else {
      prefs.topics = allIds.filter((x) => x === id || prefs.topics.includes(x));
    }
  }
  const pressed = (id) => (id === MIXED ? isAll() : prefs.topics.includes(id));
  const ids = [MIXED, ...TOPICS.map((x) => x.id)];
  const tiles = ids.map((id) => {
    const mix = mixOf(app.bank, id);
    const total = mix.easy + mix.medium + mix.hard;
    return h('button', {
      class: `topic-tile${id === MIXED ? ' topic-mixed' : ''}`,
      type: 'button',
      'data-testid': `topic-${id}`,
      'aria-pressed': 'false',
      disabled: total === 0,
      onClick: () => { toggle(id); fixCount(); update(); },
    },
    h('span', { class: 'topic-head' },
      emblem(id, 36),
      h('span', { class: 'topic-name' }, id === MIXED ? t('topics.all') : topicName(id))),
    h('span', { class: 'topic-meta' }, h('span', { class: 'small' }, tn('setup.questionCount', total)), mixBar(mix)));
  });

  // --- counts ---
  const counts = h('div', { class: 'row counts', role: 'group', 'aria-label': t('setup.countAria') });
  function fixCount() {
    const opts = countOptions(app.bank, prefs.topics);
    if (!opts.includes(prefs.count)) prefs.count = opts.filter((n) => n <= prefs.count).pop() ?? opts[0];
  }
  function renderCounts() {
    counts.replaceChildren(...countOptions(app.bank, prefs.topics).map((n) => h('button', {
      class: 'chip count-chip',
      type: 'button',
      'data-testid': `count-${n}`,
      'aria-pressed': String(n === prefs.count),
      onClick: () => { prefs.count = n; update(); },
    }, String(n))));
  }

  const start = h('button', {
    class: 'btn btn-primary',
    type: 'button',
    'data-testid': 'start',
    onClick: () => {
      if (duel && namesProblem()) return update(true);
      app.start({ mode, topics: prefs.topics.slice(), count: prefs.count, players: duel ? names() : undefined });
    },
  }, duel ? t('setup.startDuel') : t('setup.startRound'));
  const summary = h('p', { class: 'small center setup-summary' });

  function update(showErrors = false) {
    tiles.forEach((tile, i) => tile.setAttribute('aria-pressed', String(pressed(ids[i]))));
    renderCounts();
    summary.textContent = isAll()
      ? tn('setup.summaryAll', prefs.count)
      : tn('setup.summary', prefs.count, { topics: topicsLabel(prefs.topics) });
    if (duel) {
      const problem = namesProblem();
      const [a, b] = names();
      nameError.textContent = (a && b) || showErrors ? problem : '';
      if (problem && !nameError.textContent) summary.textContent = problem;
      start.disabled = Boolean(problem);
      avatars.forEach((av, i) => { av.textContent = (names()[i][0] || String(i + 1)).toUpperCase(); });
    }
  }

  fixCount();
  update();

  return h('section', { class: 'screen setup' },
    topBar(duel ? t('mode.duel') : t('mode.solo'), () => app.go('home')),
    duel ? h('div', { class: 'section' },
      h('h2', { class: 'section-title' }, t('setup.players')),
      h('p', { class: 'small' }, t('setup.playersSub')),
      h('div', { class: 'stack names', style: '--gap: 10px' },
        h('label', { class: 'name-field' }, avatars[0], nameInputs[0]),
        h('label', { class: 'name-field' }, avatars[1], nameInputs[1]),
      ),
      nameError,
    ) : null,
    h('div', { class: 'section' },
      h('h2', { class: 'section-title' }, t('common.topics')),
      h('div', { class: 'topic-grid' }, tiles),
      h('p', { class: 'small mix-legend' },
        h('span', { class: 'dot mix-easy' }), difficultyLabel('easy'), h('span', { class: 'dot mix-medium' }), difficultyLabel('medium'),
        h('span', { class: 'dot mix-hard' }), difficultyLabel('hard')),
    ),
    h('div', { class: 'section' },
      h('h2', { class: 'section-title' }, t('common.questions')),
      counts,
    ),
    h('div', { class: 'grow' }),
    h('div', { class: 'footer' }, summary, start),
  );
}
