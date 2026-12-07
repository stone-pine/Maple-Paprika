// Small building blocks shared by several screens.
import { h } from './dom.js';
import { icon, emblem } from './art.js';
import { TOPICS, topicById, MIXED } from '../core/topics.js';
import { t, getLang } from '../i18n.js';

export const difficultyLabel = (d) => t(`difficulty.${d}`);

// Topic names come from the UI dictionary (topic.<id>); topics.js keeps the English name.
export function topicName(id) {
  if (id !== MIXED && !topicById(id)) return id;
  return t(`topic.${id}`);
}

// Label for a set of topics: one or two are named, more are counted, all is "All topics".
export function topicsLabel(topics) {
  if (topics === MIXED || topics.length >= TOPICS.length) return t('topics.all');
  if (topics.length <= 2) return topics.map(topicName).join(', ');
  return t('topics.count', { n: topics.length });
}

export function badge(difficulty) {
  return h('span', { class: `badge badge-${difficulty}` }, difficultyLabel(difficulty));
}

export function iconButton(name, label, onClick, attrs = {}) {
  return h('button', { class: 'icon-btn', type: 'button', 'aria-label': label, onClick, ...attrs }, icon(name));
}

// Top bar for secondary screens: back button + title.
export function topBar(title, onBack) {
  return h('header', { class: 'topbar' },
    iconButton('back', t('common.back'), onBack, { 'data-testid': 'back' }),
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
    'aria-label': t('mix.aria', counts),
  },
  h('span', { class: 'mix-easy', style: `flex-grow:${counts.easy / total}` }),
  h('span', { class: 'mix-medium', style: `flex-grow:${counts.medium / total}` }),
  h('span', { class: 'mix-hard', style: `flex-grow:${counts.hard / total}` }));
}

// Scores and counts: always grouped ("1,250" / "1.250").
export const fmt = (n) => Number(n).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US');

// Locale for dates and numbers in the current UI language.
export const locale = () => (getLang() === 'de' ? 'de-DE' : 'en-GB');

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

