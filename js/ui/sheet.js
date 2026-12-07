// In-app confirm sheet (never window.confirm: it blocks automation and looks like a web page).
import { h, settle } from './dom.js';
import { t } from '../i18n.js';

export function confirmSheet({ title, body, confirmLabel, cancelLabel = t('common.cancel'), danger = false, testid = 'sheet', onConfirm }) {
  const host = document.getElementById('app');
  const prevFocus = document.activeElement;

  function close() {
    scrim.remove();
    sheet.remove();
    document.removeEventListener('keydown', onKey);
    if (prevFocus && prevFocus.isConnected) prevFocus.focus();
  }
  function onKey(e) {
    if (e.key === 'Escape') close();
  }

  const scrim = h('div', { class: 'scrim', onClick: close });
  const cancel = h('button', { class: 'btn', type: 'button', 'data-testid': `${testid}-cancel`, onClick: close }, cancelLabel);
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `${testid}-title`, 'data-testid': `${testid}-sheet` },
    h('div', { class: 'sheet-grabber', 'aria-hidden': 'true' }),
    h('h2', { class: 'heading', id: `${testid}-title` }, title),
    body ? h('p', { class: 'lead' }, body) : null,
    h('div', { class: 'stack sheet-actions' },
      h('button', {
        class: danger ? 'btn btn-danger' : 'btn btn-primary',
        type: 'button',
        'data-testid': `${testid}-confirm`,
        onClick: () => { close(); onConfirm(); },
      }, confirmLabel),
      cancel,
    ),
  );
  settle(sheet);
  host.append(scrim, sheet);
  document.addEventListener('keydown', onKey);
  cancel.focus({ preventScroll: true });
  return close;
}
