// Small building blocks shared by several screens.
import { h } from './dom.js';
import { icon, emblem } from './art.js';
import { TOPICS, topicById, MIXED } from '../core/topics.js';

export const DIFFICULTY_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export function topicName(id) {
  return id === MIXED ? 'Mixed' : topicById(id)?.name ?? id;
}

// Label for a set of topics: one or two are named, more are counted, all is "All topics".
export function topicsLabel(topics) {
  if (topics === MIXED || topics.length >= TOPICS.length) return 'All topics';
  if (topics.length <= 2) return topics.map(topicName).join(', ');
  return `${topics.length} topics`;
}

export function badge(difficulty) {
  return h('span', { class: `badge badge-${difficulty}` }, DIFFICULTY_LABEL[difficulty]);
}

export function iconButton(name, label, onClick, attrs = {}) {
  return h('button', { class: 'icon-btn', type: 'button', 'aria-label': label, onClick, ...attrs }, icon(name));
}

// Top bar for secondary screens: back button + title.
export function topBar(title, onBack) {
  return h('header', { class: 'topbar' },
    iconButton('back', 'Back', onBack, { 'data-testid': 'back' }),
    h('h1', { class: 'title' }, title),
  );
}

export function topicChip(id) {
  return h('span', { class: 'topic-chip' }, emblem(id, 22), topicName(id));
}

// Player colour: Player 1 maple, Player 2 paprika, used across the duel screens.
export function avatar(name, index, size = 'md') {
  return h('span', { class: `avatar avatar-${size} p${index + 1}`, 'aria-hidden': 'true' }, (name.trim()[0] || '?').toUpperCase());
}

export function playerPill(name, index) {
  return h('span', { class: `player-pill p${index + 1}` }, avatar(name, index, 'sm'), name);
}

// Three-segment bar showing the easy / medium / hard share of a topic.
export function mixBar(counts) {
  const total = counts.easy + counts.medium + counts.hard || 1;
  return h('span', {
    class: 'mix',
    role: 'img',
    'aria-label': `${counts.easy} easy, ${counts.medium} medium, ${counts.hard} hard`,
  },
  h('span', { class: 'mix-easy', style: `flex-grow:${counts.easy / total}` }),
  h('span', { class: 'mix-medium', style: `flex-grow:${counts.medium / total}` }),
  h('span', { class: 'mix-hard', style: `flex-grow:${counts.hard / total}` }));
}

export const fmt = (n) => Number(n).toLocaleString('en-US');

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

