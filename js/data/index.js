import canada from './questions/canada.js';
import germany from './questions/germany.js';
import croatia from './questions/croatia.js';
import hungary from './questions/hungary.js';
import world from './questions/world.js';
import science from './questions/science.js';
import history from './questions/history.js';
import food from './questions/food.js';
import deCanada from './questions/de/canada.js';
import deGermany from './questions/de/germany.js';
import deCroatia from './questions/de/croatia.js';
import deHungary from './questions/de/hungary.js';
import deWorld from './questions/de/world.js';
import deScience from './questions/de/science.js';
import deHistory from './questions/de/history.js';
import deFood from './questions/de/food.js';

export const BANK = [
  ...canada, ...germany, ...croatia, ...hungary,
  ...world, ...science, ...history, ...food,
];

// German overlays by topic id, then question id (shape: js/data/localize.js).
export const DE = {
  canada: deCanada, germany: deGermany, croatia: deCroatia, hungary: deHungary,
  world: deWorld, science: deScience, history: deHistory, food: deFood,
};
