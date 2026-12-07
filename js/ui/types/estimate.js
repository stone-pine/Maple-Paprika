// Estimate: slider over [min, max] in `step`s, starting at the midpoint, with a live value
// and −/+ buttons for fine control. Response = a number (never a string).
import { h } from '../dom.js';
import { icon } from '../art.js';
import { formatNumber } from '../../core/describe.js';
import { submitButton, lockAll } from './shared.js';
import { t, getLang } from '../../i18n.js';

function decimals(step) {
  const s = String(step);
  return s.includes('.') ? s.length - s.indexOf('.') - 1 : 0;
}

export function mount(container, q, { onSubmit, footer }) {
  const lang = getLang();
  const num = (n) => formatNumber(n, lang);
  const dp = decimals(q.step);
  const snap = (v) => {
    const n = Math.round((v - q.min) / q.step) * q.step + q.min;
    return Number(Math.min(q.max, Math.max(q.min, n)).toFixed(dp));
  };
  let value = snap((q.min + q.max) / 2);
  // The 32px thumb's centre runs from 16px to width - 16px.
  const valueAt = (clientX, rect) => {
    const f = (clientX - rect.left - 16) / (rect.width - 32);
    return snap(q.min + Math.min(1, Math.max(0, f)) * (q.max - q.min));
  };
  const frac = (v) => (v - q.min) / (q.max - q.min);

  let downValue = null;
  const out = h('output', { class: 'estimate-value', 'data-testid': 'estimate-value', 'aria-live': 'polite' });
  const slider = h('input', {
    class: 'range',
    type: 'range',
    min: q.min,
    max: q.max,
    step: q.step,
    'aria-label': t('estimate.aria'),
    'data-testid': 'estimate-slider',
    onInput: () => set(Number(slider.value)),
    onPointerdown: () => { downValue = slider.value; },
    // iOS ignores a tap on the track but still sends a click. Act only when the platform did nothing:
    // not for keyboard/assistive clicks (detail 0), not when the value already moved since pointerdown
    // (native tap, any drag), and not for a tap on the thumb itself.
    onClick: (e) => {
      if (slider.disabled || e.detail === 0 || slider.value !== downValue) return;
      const r = slider.getBoundingClientRect();
      const thumbX = r.left + 16 + frac(value) * (r.width - 32);
      if (Math.abs(e.clientX - thumbX) <= 16) return;
      set(valueAt(e.clientX, r));
    },
  });
  const pin = h('div', { class: 'range-pin', hidden: true });
  const minus = h('button', { class: 'nudge', type: 'button', 'aria-label': t('estimate.less'), 'data-testid': 'estimate-minus', onClick: () => set(value - q.step) }, icon('minus'));
  const plus = h('button', { class: 'nudge', type: 'button', 'aria-label': t('estimate.more'), 'data-testid': 'estimate-plus', onClick: () => set(value + q.step) }, icon('plus'));
  const text = (n) => (q.unit ? `${num(n)} ${q.unit}` : num(n));
  // Big number with a smaller unit after it.
  const big = (n) => [h('span', { class: 'est-num' }, num(n)), q.unit ? h('span', { class: 'est-unit' }, q.unit) : null];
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
  }, t('estimate.lock'));

  return {
    showFeedback(res) {
      pin.style.setProperty('--f', frac(q.answer));
      pin.hidden = false;
      view.classList.add(res.correct ? 'is-right' : res.points > 0 ? 'is-close' : 'is-wrong');
      result.append(
        h('div', null, h('span', { class: 'small' }, t('estimate.yours')), h('strong', null, big(value))),
        h('div', { class: 'est-answer' }, h('span', { class: 'small' }, t('common.answer')), h('strong', null, big(q.answer))),
      );
      result.hidden = false;
    },
  };
}
