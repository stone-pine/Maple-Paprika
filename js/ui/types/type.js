// Type the answer: a text field with autocorrect off; Enter or Submit sends it. Response = string.
import { h } from '../dom.js';
import { describeAnswer } from '../../core/describe.js';
import { submitButton } from './shared.js';

export function mount(container, q, { onSubmit, footer }) {
  let sent = false;
  const input = h('input', {
    class: 'input type-input',
    type: 'text',
    inputmode: 'text',
    autocapitalize: 'off',
    autocorrect: 'off',
    autocomplete: 'off',
    spellcheck: 'false',
    enterkeyhint: 'done',
    maxlength: '60',
    placeholder: 'Your answer',
    'aria-label': 'Your answer',
    'data-testid': 'type-input',
    onInput: () => { submit.disabled = !input.value.trim(); },
    onKeydown: (e) => {
      if (e.key !== 'Enter' || e.isComposing) return; // Enter that confirms an IME composition is not a submit
      e.preventDefault();
      send();
    },
  });
  const note = h('p', { class: 'small type-note' }, 'Spelling can be a little off. Accents are optional.');
  const view = h('div', { class: 'type-view' }, input, note);
  container.append(view);

  function send() {
    const value = input.value.trim();
    if (sent || !value) return;
    sent = true;
    input.disabled = true;
    submit.disabled = true;
    input.blur();
    onSubmit(value);
  }
  const submit = submitButton(container, footer, send);
  submit.disabled = true;

  return {
    showFeedback(res) {
      view.classList.add(res.correct ? 'is-right' : 'is-wrong');
      note.replaceChildren(res.correct ? 'Accepted answer: ' : 'Answer: ', h('strong', null, describeAnswer(q)));
    },
  };
}
