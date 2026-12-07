// Estimate: slider over [min, max] in `step`s, starting at the midpoint, with a live value
// and −/+ buttons for fine control. Response = a number (never a string).
import { h } from '../dom.js';
import { icon } from '../art.js';
import { numberParts } from '../parts.js';
import { submitButton, lockAll } from './shared.js';

function decimals(step) {
  const s = String(step);
  return s.includes('.') ? s.length - s.indexOf('.') - 1 : 0;
}

export function mount(container, q, { onSubmit, footer }) {
  const dp = decimals(q.step);
  const snap = (v) => {
    const n = Math.round((v - q.min) / q.step) * q.step + q.min;
    return Number(Math.min(q.max, Math.max(q.min, n)).toFixed(dp));
  };
  let value = snap((q.min + q.max) / 2);
  const frac = (v) => (v - q.min) / (q.max - q.min);

  const out = h('output', { class: 'estimate-value', 'data-testid': 'estimate-value', 'aria-live': 'polite' });
  const slider = h('input', {
    class: 'range',
    type: 'range',
    min: q.min,
    max: q.max,
    step: q.step,
    'aria-label': 'Your estimate',
    'data-testid': 'estimate-slider',
    onInput: () => set(Number(slider.value)),
  });
  const pin = h('div', { class: 'range-pin', hidden: true });
  const minus = h('button', { class: 'nudge', type: 'button', 'aria-label': 'Less', 'data-testid': 'estimate-minus', onClick: () => set(value - q.step) }, icon('minus'));
  const plus = h('button', { class: 'nudge', type: 'button', 'aria-label': 'More', 'data-testid': 'estimate-plus', onClick: () => set(value + q.step) }, icon('plus'));
  const text = (n) => { const p = numberParts(q, n); return p.unit ? `${p.num} ${p.unit}` : p.num; };
  // Big number with a smaller unit after it.
  const big = (n, cls = '') => { const p = numberParts(q, n); return [h('span', { class: `est-num ${cls}` }, p.num), p.unit ? h('span', { class: 'est-unit' }, p.unit) : null]; };
  const scale = h('div', { class: 'range-scale small' }, h('span', null, text(q.min)), h('span', null, text(q.max)));
  const result = h('div', { class: 'estimate-result', hidden: true });

  function set(v) {
    value = snap(v);
    slider.value = String(value);
    slider.style.setProperty('--f', frac(value));
    out.replaceChildren(...big(value).filter(Boolean));
    slider.setAttribute('aria-valuetext', text(value));
  }
  slider.value = String(value);
  set(value);

  const view = h('div', { class: 'estimate card' },
    h('div', { class: 'estimate-head' }, minus, out, plus),
    h('div', { class: 'range-wrap' }, slider, pin),
    scale,
    result,
  );
  container.append(view);
  const submit = submitButton(container, footer, () => {
    lockAll(view);
    submit.disabled = true;
    onSubmit(value);
  }, 'Lock in guess');

  return {
    showFeedback(res) {
      pin.style.setProperty('--f', frac(q.answer));
      pin.hidden = false;
      view.classList.add(res.correct ? 'is-right' : res.points > 0 ? 'is-close' : 'is-wrong');
      result.append(
        h('div', null, h('span', { class: 'small' }, 'Your guess'), h('strong', null, big(value))),
        h('div', { class: 'est-answer' }, h('span', { class: 'small' }, 'Answer'), h('strong', null, big(q.answer))),
      );
      result.hidden = false;
    },
  };
}
