// Tiny DOM helpers for the screens.
//   h('button', { class: 'btn btn-primary', onClick: start, 'data-testid': 'start' }, 'Start')
// attrs: class, data-*, aria-*, on<Event> handlers (onClick -> 'click'), style (string),
// value/checked/disabled/selected set as properties, true -> empty attribute, false/null skipped.
// children: strings/numbers (text nodes, never parsed as HTML), nodes, nested arrays; null/false skipped.

const PROPS = new Set(['value', 'checked', 'disabled', 'selected']);

export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
    children.unshift(attrs);
    attrs = null;
  }
  for (const [key, val] of Object.entries(attrs || {})) {
    if (val === null || val === undefined || val === false) continue;
    if (/^on[A-Z]/.test(key) && typeof val === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (key === 'class' || key === 'className') {
      el.className = val;
    } else if (PROPS.has(key)) {
      el[key] = val;
    } else {
      el.setAttribute(key, val === true ? '' : String(val));
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false || c === true) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : String(c));
  }
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}
