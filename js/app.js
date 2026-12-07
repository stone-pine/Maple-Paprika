// Placeholder shell (Task 7): shows the logo and wordmark. Task 8 replaces this with the real screens.
import { h, clear } from './ui/dom.js';

const app = document.getElementById('app');

function home() {
  return h('section', { class: 'screen' },
    h('div', { class: 'stack grow home-hero' },
      h('img', { class: 'logo', src: 'icons/logo.svg', alt: '' }),
      h('h1', { class: 'wordmark' }, 'Maple ', h('span', { class: 'amp' }, '&'), ' Paprika'),
      h('p', { class: 'lead' }, 'Trivia about Canada, Germany, Croatia, Hungary and the wider world.'),
    ),
    h('div', { class: 'footer' },
      h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'start' }, 'Start'),
    ),
  );
}

clear(app).append(home());
