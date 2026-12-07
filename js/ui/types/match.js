// Match pairs: tap an item on one side, then its partner on the other. Tapping a paired item
// undoes that pair. Right-hand items are shuffled. Submit unlocks when everything is paired.
// Response = { [left]: right }.
import { h } from '../dom.js';
import { shuffle } from '../../core/rng.js';
import { submitButton, mark } from './shared.js';
import { t } from '../../i18n.js';

export function mount(container, q, { onSubmit, rng = Math.random, footer }) {
  const lefts = q.pairs.map(([l]) => l);
  let rights = shuffle(q.pairs.map(([, r]) => r), rng);
  // Avoid a layout where every partner already sits on the same row.
  if (rights.every((r, i) => r === q.pairs[i][1])) rights = [...rights.slice(1), rights[0]];

  const pairs = new Map(); // left -> right
  const tone = new Map(); // left -> colour slot 0..4 (lowest free)
  let selected = null; // { side, value }
  let locked = false;

  const leftOf = (right) => [...pairs].find(([, r]) => r === right)?.[0];

  function tap(side, value) {
    if (locked) return;
    const pairedLeft = side === 'left' ? (pairs.has(value) ? value : undefined) : leftOf(value);
    if (pairedLeft !== undefined) {
      pairs.delete(pairedLeft);
      tone.delete(pairedLeft);
      selected = null;
    } else if (!selected || selected.side === side) {
      selected = selected && selected.value === value ? null : { side, value };
    } else {
      const l = side === 'left' ? value : selected.value;
      const r = side === 'right' ? value : selected.value;
      const used = new Set(tone.values());
      pairs.set(l, r);
      tone.set(l, [0, 1, 2, 3, 4].find((slot) => !used.has(slot)));
      selected = null;
    }
    paint();
  }

  const btn = (side, value, i) => h('button', {
    class: 'match-item',
    type: 'button',
    'data-testid': `match-${side}-${i}`,
    'data-value': value,
    onClick: () => tap(side, value),
  }, h('span', { class: 'match-tag', 'aria-hidden': 'true' }), h('span', { class: 'match-text' }, value));
  const leftBtns = lefts.map((v, i) => btn('left', v, i));
  const rightBtns = rights.map((v, i) => btn('right', v, i));

  function paint() {
    const style = (b, side, value) => {
      const l = side === 'left' ? (pairs.has(value) ? value : undefined) : leftOf(value);
      const isSel = selected && selected.side === side && selected.value === value;
      b.classList.toggle('selected', Boolean(isSel));
      b.classList.toggle('paired', l !== undefined);
      b.dataset.tone = l !== undefined ? String(tone.get(l)) : '';
      b.querySelector('.match-tag').textContent = l !== undefined ? String(lefts.indexOf(l) + 1) : '';
      b.setAttribute('aria-pressed', String(Boolean(isSel)));
      b.setAttribute('aria-label', l !== undefined
        ? t('match.pairedAria', { value, other: side === 'left' ? pairs.get(value) : l })
        : value);
    };
    leftBtns.forEach((b, i) => style(b, 'left', lefts[i]));
    rightBtns.forEach((b, i) => style(b, 'right', rights[i]));
    submit.disabled = locked || pairs.size !== lefts.length;
    status.textContent = t('match.status', { n: pairs.size, total: lefts.length });
  }

  const status = h('p', { class: 'small match-status', 'aria-live': 'polite' });
  const view = h('div', { class: 'match' },
    h('div', { class: 'match-cols' },
      h('div', { class: 'stack match-col', role: 'group', 'aria-label': t('match.left') }, leftBtns),
      h('div', { class: 'stack match-col', role: 'group', 'aria-label': t('match.right') }, rightBtns),
    ),
    status,
  );
  container.append(view);
  const submit = submitButton(container, footer, () => {
    locked = true;
    submit.disabled = true;
    for (const b of view.querySelectorAll('button')) b.disabled = true;
    onSubmit(Object.fromEntries(pairs));
  });
  paint();

  return {
    showFeedback() {
      view.classList.add('locked');
      const truth = new Map(q.pairs);
      leftBtns.forEach((b, i) => {
        const l = lefts[i];
        const ok = pairs.get(l) === truth.get(l);
        b.classList.add(ok ? 'is-right' : 'is-wrong');
        b.append(mark(ok));
        if (!ok) b.querySelector('.match-text').append(h('span', { class: 'match-fix' }, t('match.fix', { other: truth.get(l) })));
        const rb = rightBtns[rights.indexOf(pairs.get(l))];
        if (rb) rb.classList.add(ok ? 'is-right' : 'is-wrong');
      });
      status.hidden = true;
    },
  };
}
