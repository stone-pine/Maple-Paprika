// True / false: two big buttons, submits on tap. Response = boolean.
import { h } from '../dom.js';
import { icon } from '../art.js';
import { lockAll, mark } from './shared.js';
import { t as tr } from '../../i18n.js';

export function mount(container, q, { onSubmit }) {
  let chosen = null;
  const make = (value) => h('button', {
    class: `option option-tf ${value ? 'is-true' : 'is-false'}`,
    type: 'button',
    'data-testid': value ? 'tf-true' : 'tf-false',
    onClick: () => {
      if (chosen !== null) return;
      chosen = value;
      (value ? t : f).classList.add('selected');
      lockAll(row);
      onSubmit(value);
    },
  }, h('span', { class: 'tf-glyph', 'aria-hidden': 'true' }, icon(value ? 'check' : 'cross', 28)), h('span', null, tr(value ? 'answer.true' : 'answer.false')));
  const t = make(true);
  const f = make(false);
  const row = h('div', { class: 'tf-row' }, t, f);
  container.append(row);

  return {
    showFeedback() {
      for (const [btn, value] of [[t, true], [f, false]]) {
        btn.classList.remove('selected');
        if (value === q.answer) { btn.classList.add('correct'); btn.append(mark(true)); }
        else if (value === chosen) { btn.classList.add('wrong'); btn.append(mark(false)); }
        else btn.classList.add('dim');
      }
    },
  };
}
