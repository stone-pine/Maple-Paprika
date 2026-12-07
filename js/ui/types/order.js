// Order: a list the player rearranges with ↑/↓ buttons or by dragging the grip.
// Starts shuffled and never already in the correct order. Response = string[] in the player's order.
import { h } from '../dom.js';
import { icon } from '../art.js';
import { shuffle } from '../../core/rng.js';
import { submitButton, mark } from './shared.js';
import { t } from '../../i18n.js';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const same = (a, b) => a.every((x, i) => x === b[i]);

function initialOrder(items, rng) {
  let order = shuffle(items, rng);
  for (let i = 0; i < 5 && same(order, items); i++) order = shuffle(items, rng);
  if (same(order, items)) order = [order[1], order[0], ...order.slice(2)];
  return order;
}

export function mount(container, q, { onSubmit, rng = Math.random, footer }) {
  let order = initialOrder(q.items, rng);
  let locked = false;
  const list = h('ol', { class: 'order-list', 'aria-label': q.orderLabel || t('order.aria') });

  function rows() {
    return [...list.children];
  }

  // Re-render; animate rows from their old to their new spot (FLIP).
  function render(focusKey) {
    const before = new Map(rows().map((r) => [r.dataset.value, r.getBoundingClientRect().top]));
    list.replaceChildren(...order.map((text, i) => row(text, i)));
    if (!reduced()) {
      for (const r of rows()) {
        const old = before.get(r.dataset.value);
        const d = old === undefined ? 0 : old - r.getBoundingClientRect().top;
        if (d) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
      }
    }
    if (focusKey) {
      const target = list.querySelector(`[data-focus-key="${focusKey}"]`);
      if (target && !target.disabled) target.focus({ preventScroll: true });
      else rows().find((r) => r.dataset.value === focusKey.split('|')[1])?.querySelector('.order-btn:not(:disabled)')?.focus({ preventScroll: true });
    }
  }

  function move(from, to) {
    if (locked || to < 0 || to >= order.length || from === to) return;
    const next = order.slice();
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    order = next;
  }

  function row(text, i) {
    const up = h('button', {
      class: 'order-btn', type: 'button', 'aria-label': t('order.up', { item: text }), 'data-testid': `order-up-${i}`,
      'data-focus-key': `up|${text}`, disabled: i === 0,
      onClick: () => { move(i, i - 1); render(`up|${text}`); },
    }, icon('up', 22));
    const down = h('button', {
      class: 'order-btn', type: 'button', 'aria-label': t('order.down', { item: text }), 'data-testid': `order-down-${i}`,
      'data-focus-key': `down|${text}`, disabled: i === order.length - 1,
      onClick: () => { move(i, i + 1); render(`down|${text}`); },
    }, icon('down', 22));
    const grip = h('span', { class: 'order-grip', 'aria-hidden': 'true' }, icon('grip', 22));
    grip.addEventListener('pointerdown', (e) => startDrag(e, i));
    return h('li', { class: 'order-item', 'data-testid': `order-item-${i}`, 'data-value': text },
      h('span', { class: 'order-pos', 'aria-hidden': 'true' }, String(i + 1)),
      grip,
      h('span', { class: 'order-text' }, text),
      h('span', { class: 'order-ctl' }, up, down),
    );
  }

  // Drag by the grip: the row follows the finger, the others slide out of the way.
  function startDrag(e, from) {
    if (locked) return;
    e.preventDefault();
    const els = rows();
    const el = els[from];
    const tops = els.map((r) => r.getBoundingClientRect().top);
    const slot = els.length > 1 ? tops[1] - tops[0] : 1;
    const startY = e.clientY;
    let to = from;
    el.classList.add('dragging');
    el.setPointerCapture?.(e.pointerId);

    function onMove(ev) {
      const dy = ev.clientY - startY;
      const minDy = (0 - from) * slot - slot * 0.3;
      const maxDy = (els.length - 1 - from) * slot + slot * 0.3;
      const cdy = Math.max(minDy, Math.min(maxDy, dy));
      el.style.transform = `translateY(${cdy}px)`;
      to = Math.max(0, Math.min(els.length - 1, Math.round(from + cdy / slot)));
      els.forEach((r, j) => {
        if (j === from) return;
        let shift = 0;
        if (from < to && j > from && j <= to) shift = -slot;
        if (from > to && j < from && j >= to) shift = slot;
        r.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    }
    // pointerup commits the new position; pointercancel (e.g. the system took the touch)
    // puts everything back where it was.
    function end(commit) {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      els.forEach((r) => { r.style.transform = ''; });
      el.classList.remove('dragging');
      if (commit) move(from, to);
      list.replaceChildren(...order.map((text, i) => row(text, i)));
    }
    const onUp = () => end(true);
    const onCancel = () => end(false);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);
  }

  render();
  const view = h('div', { class: 'order' },
    q.orderLabel ? h('p', { class: 'order-label' }, icon('down', 16), q.orderLabel) : null,
    list,
  );
  container.append(view);
  const submit = submitButton(container, footer, () => {
    locked = true;
    submit.disabled = true;
    list.classList.add('locked');
    for (const b of list.querySelectorAll('button')) b.disabled = true;
    onSubmit(order.slice());
  });

  return {
    showFeedback() {
      rows().forEach((r, i) => {
        const ok = order[i] === q.items[i];
        r.classList.add(ok ? 'is-right' : 'is-wrong');
        if (!ok) r.querySelector('.order-text').append(h('span', { class: 'order-fix' }, t('order.fix', { n: q.items.indexOf(order[i]) + 1 })));
        r.append(mark(ok));
      });
    },
  };
}
