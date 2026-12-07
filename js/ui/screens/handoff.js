// Handoff (duel): full-screen "<Name>, your turn". The question is not on this screen and
// neither is anything about the other player's answer (not even the scores, which would
// give away whether they were right).
import { h } from '../dom.js';
import { avatar } from '../parts.js';
import { quitButton } from './quiz.js';
import { currentPlayer, starterOf } from '../../core/game.js';
import { t } from '../../i18n.js';

export function render(app) {
  const g = app.game;
  const p = currentPlayer(g);
  const other = g.players[1 - g.turn];
  // Before the first question the starter is handed the phone cold; afterwards a handoff
  // only ever happens between the two players of one question.
  const lead = g.index === 0 && g.turn === starterOf(g)
    ? t('handoff.first', { name: p.name, other: other.name })
    : t('handoff.pass', { name: p.name, other: other.name });

  return h('section', { class: `screen handoff p${g.turn + 1}`, 'data-testid': 'handoff' },
    h('header', { class: 'handoff-top' }, quitButton(app),
      h('span', { class: 'handoff-q' }, t('handoff.question', { n: g.index + 1, total: g.questions.length }))),
    h('div', { class: 'grow handoff-body' },
      avatar(p.name, g.turn, 'xl'),
      h('h1', { class: 'handoff-title' }, t('handoff.title', { name: p.name })),
      h('p', { class: 'handoff-lead' }, lead),
    ),
    h('div', { class: 'footer' },
      h('button', { class: 'btn btn-handoff', type: 'button', 'data-testid': 'handoff-go', onClick: () => app.beginTurn() },
        t('handoff.go', { name: p.name }))),
  );
}
