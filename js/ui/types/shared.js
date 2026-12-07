// Helpers shared by the question-type views.
import { h } from '../dom.js';
import { icon } from '../art.js';
import { t } from '../../i18n.js';

// The Submit button lives in the screen's sticky footer when one is given (thumb reach),
// otherwise at the end of the view.
export function submitButton(container, footer, onClick, label = t('type.submit')) {
  const btn = h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'submit', onClick }, label);
  (footer || container).append(btn);
  return btn;
}

// Small round result mark shown inside an option after feedback.
export function mark(ok) {
  return h('span', { class: `mark ${ok ? 'mark-ok' : 'mark-bad'}` }, icon(ok ? 'check' : 'cross', 18));
}

export function lockAll(root) {
  for (const el of root.querySelectorAll('button, input')) el.disabled = true;
}
