// Multiple choice: four options, submits on tap. Response = option index.
import { h } from '../dom.js';
import { lockAll, mark } from './shared.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function mount(container, q, { onSubmit }) {
  let chosen = null;
  const buttons = q.options.map((text, i) => h('button', {
    class: 'option',
    type: 'button',
    'data-testid': `option-${i}`,
    onClick: () => {
      if (chosen !== null) return;
      chosen = i;
      buttons[i].classList.add('selected');
      lockAll(list);
      onSubmit(i);
    },
  }, h('span', { class: 'option-key', 'aria-hidden': 'true' }, LETTERS[i]), h('span', { class: 'option-text' }, text)));
  const list = h('div', { class: 'stack options' }, buttons);
  container.append(list);

  return {
    showFeedback() {
      buttons.forEach((b, i) => {
        b.classList.remove('selected');
        if (i === q.answer) { b.classList.add('correct'); b.append(mark(true)); }
        else if (i === chosen) { b.classList.add('wrong'); b.append(mark(false)); }
        else b.classList.add('dim');
      });
    },
  };
}
