// Handoff (duel): full-screen "<Name>, your turn". The question is not on this screen and
// neither is anything about the other player's answer (not even the scores, which would
// give away whether they were right).
import { h } from '../dom.js';
import { avatar } from '../parts.js';
import { quitButton } from './quiz.js';
import { currentPlayer, starterOf } from '../../core/game.js';

export function render(app) {
  const g = app.game;
  const p = currentPlayer(g);
  const other = g.players[1 - g.turn];
  // Before the first question the starter is handed the phone cold; afterwards a handoff
  // only ever happens between the two players of one question.
  const lead = g.index === 0 && g.turn === starterOf(g)
    ? `Hand the phone to ${p.name}. ${other.name}, no peeking.`
    : `${other.name} has answered. Pass the phone to ${p.name}.`;

  return h('section', { class: `screen handoff p${g.turn + 1}`, 'data-testid': 'handoff' },
    h('header', { class: 'handoff-top' }, quitButton(app),
      h('span', { class: 'handoff-q' }, `Question ${g.index + 1} of ${g.questions.length}`)),
    h('div', { class: 'grow handoff-body' },
      avatar(p.name, g.turn, 'xl'),
      h('h1', { class: 'handoff-title' }, `${p.name}, your turn`),
      h('p', { class: 'handoff-lead' }, lead),
    ),
    h('div', { class: 'footer' },
      h('button', { class: 'btn btn-handoff', type: 'button', 'data-testid': 'handoff-go', onClick: () => app.beginTurn() },
        `Show ${p.name}’s question`)),
  );
}
