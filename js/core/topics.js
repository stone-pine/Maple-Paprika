export const TOPICS = [
  { id: 'canada', prefix: 'ca', name: 'Canada' },
  { id: 'germany', prefix: 'de', name: 'Germany' },
  { id: 'croatia', prefix: 'hr', name: 'Croatia' },
  { id: 'hungary', prefix: 'hu', name: 'Hungary' },
  { id: 'world', prefix: 'wo', name: 'World & Geography' },
  { id: 'science', prefix: 'sc', name: 'Science & Nature' },
  { id: 'history', prefix: 'hi', name: 'History' },
  { id: 'food', prefix: 'fo', name: 'Food & Culture' },
];

export const MIXED = 'mixed';

export function topicById(id) {
  return TOPICS.find((t) => t.id === id);
}
