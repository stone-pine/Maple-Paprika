// Wires the screens to the core logic and to localStorage.
// State: { progress, game, screen }. Every change goes through render().
// ?seed=<n> fixes the random seed (question picks and shuffles) for end-to-end tests.
// Language: initLang picks it before the first render (stored mp.lang, else the browser);
// a round's questions are localized once at start, so the language never changes mid-game.
import { clear, settle } from './ui/dom.js';
import { BANK, DE } from './data/index.js';
import { localizeQuestion } from './data/localize.js';
import { initLang, setLang, getLang } from './i18n.js';
import { createRng } from './core/rng.js';
import { TOPICS, MIXED } from './core/topics.js';
import { localDateKey, roundKey, pickQuestions, dailyQuestions, reviewQuestions } from './core/select.js';
import { maxPoints } from './core/scoring.js';
import * as game from './core/game.js';
import { createProgress } from './core/progress.js';
import * as home from './ui/screens/home.js';
import * as setup from './ui/screens/setup.js';
import * as quiz from './ui/screens/quiz.js';
import * as handoff from './ui/screens/handoff.js';
import * as reveal from './ui/screens/reveal.js';
import * as results from './ui/screens/results.js';
import { dismissSheet } from './ui/sheet.js';
import { installViewportGuard } from './ui/viewport.js';
import * as stats from './ui/screens/stats.js';

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked storage: progress lives in memory
  }
}

initLang(storage(), window.navigator);
installViewportGuard();

const seedParam = new URLSearchParams(location.search).get('seed');
const seed = seedParam !== null && seedParam.trim() !== '' && Number.isFinite(Number(seedParam))
  ? Number(seedParam)
  : Math.floor(Math.random() * 2 ** 32);

const ALL_TOPICS = TOPICS.map((t) => t.id);
const root = document.getElementById('app');

const state = {
  progress: createProgress(storage()),
  game: null,
  screen: 'home', // home | setup | stats | play
  params: {},
  round: null, // { config, dateKey, finished }
  seen: new Set(), // ids of questions played this session (solo/duel avoid repeats)
};

const app = {
  bank: BANK,
  rng: createRng(seed),
  get progress() { return state.progress; },
  get game() { return state.game; },
  get round() { return state.round; },
  today: () => localDateKey(new Date()),
  // Remembered setup choices (topics, count, names) for this session.
  prefs: {
    solo: { topics: ALL_TOPICS.slice(), count: 10 },
    duel: { topics: ALL_TOPICS.slice(), count: 10, names: ['', ''] },
  },

  // Mistakes that still exist in the bank (ids from older banks are ignored).
  reviewCount() {
    const ids = new Set(state.progress.data().mistakes);
    return BANK.filter((q) => ids.has(q.id)).length;
  },

  // Switch the UI language (home screen only) and re-render.
  setLang(lang) {
    setLang(lang);
    render();
  },

  go(screen, params = {}) {
    state.screen = screen;
    state.params = params;
    if (screen !== 'play') state.game = null;
    syncHistory(screen);
    render();
  },

  // config: { mode: 'solo'|'duel'|'daily'|'review', topics?, count?, players? }
  start(config) {
    const { mode } = config;
    let questions = [];
    let topics = config.topics;
    const dateKey = app.today();
    if (mode === 'solo' || mode === 'duel') {
      questions = pickQuestions(BANK, { topics, count: config.count, rng: app.rng, exclude: state.seen });
      for (const q of questions) state.seen.add(q.id);
    } else if (mode === 'daily') {
      if (state.progress.dailyStatus(dateKey).played) return app.go('home');
      questions = dailyQuestions(BANK, dateKey);
      topics = MIXED;
    } else if (mode === 'review') {
      questions = reviewQuestions(BANK, state.progress.data().mistakes, app.rng);
      topics = MIXED;
    }
    if (questions.length === 0) return app.go('home');
    // Screens and scoring both see the localized question; ids, answer indices and numbers
    // are unchanged, so progress, mistakes and the daily stay keyed by id.
    const lang = getLang();
    questions = questions.map((q) => localizeQuestion(q, lang, DE));
    state.game = game.createGame({ mode, topics, roundKey: roundKey(topics), questions, players: config.players });
    state.round = { config, dateKey, finished: false };
    state.screen = 'play';
    syncHistory('play'); // Daily and Review start from home: Back must reach the quit sheet
    render();
  },

  beginTurn() {
    state.game = game.beginTurn(state.game);
    render();
  },

  // Records the answer and returns its result. Solo-style rounds stay on the quiz screen
  // to show feedback; a duel moves straight on (handoff or reveal) so nothing of
  // Player A's answer stays on screen for Player B.
  submit(response) {
    const g = state.game;
    const q = game.currentQuestion(g);
    state.game = game.submitAnswer(g, response);
    const res = state.game.results[g.index][g.turn];
    if (g.mode !== 'duel') state.progress.recordAnswer(q, res.correct);
    else render();
    return res;
  },

  next() {
    state.game = game.next(state.game);
    if (state.game.phase === 'done') finish();
    render();
  },

  quit() {
    app.go('home');
  },
};

// Android Back: one history entry is pushed while off the home screen. Back then pops it:
// in a game it opens the quit sheet (or closes it if open) and pushes the entry again,
// elsewhere it goes home. Leaving through the UI pops the entry silently, so none pile up.
let pushed = false;
let skipPop = false;
function syncHistory(screen) {
  if (screen !== 'home' && !pushed) {
    history.pushState({ mp: 1 }, '');
    pushed = true;
  } else if (screen === 'home' && pushed) {
    pushed = false;
    skipPop = true;
    history.back();
  }
}
// After a reload the browser still holds the entry pushed earlier (history.state survives a
// reload) while the app starts at home with pushed = false. Pop it, so Back from home leaves
// the app. history.back() rather than replaceState: replaceState would keep the extra entry in
// the stack, and Back would land on the same app page again. The pop reloads the page at the
// earlier entry (state null), which then starts at home. Same behaviour in Chrome and Safari.
if (history.state?.mp) history.back();
window.addEventListener('popstate', () => {
  if (skipPop) { skipPop = false; return; }
  pushed = false;
  const g = state.game;
  const inGame = state.screen === 'play' && g && g.phase !== 'done';
  const closedSheet = dismissSheet();
  if (closedSheet || inGame) {
    if (!closedSheet) quiz.openQuit(app);
    history.pushState({ mp: 1 }, '');
    pushed = true;
    return;
  }
  app.go('home');
});

function finish() {
  const r = state.round;
  if (r.finished) return;
  r.finished = true;
  const g = state.game;
  const score = g.players[0].score;
  if (g.mode === 'solo' && g.roundKey !== null) state.progress.recordRound(g.roundKey, score, maxPoints(g.questions), g.questions.length);
  if (g.mode === 'daily') state.progress.recordDaily(r.dateKey, score);
}

function currentScreen() {
  if (state.screen !== 'play' || !state.game) {
    if (state.screen === 'setup') return setup.render(app, state.params);
    if (state.screen === 'stats') return stats.render(app);
    return home.render(app);
  }
  const g = state.game;
  if (g.phase === 'handoff') return handoff.render(app);
  if (g.phase === 'done') return results.render(app);
  if (g.phase === 'reveal' && g.mode === 'duel') return reveal.render(app);
  return quiz.render(app);
}

function render() {
  dismissSheet(); // a sheet belongs to the screen being replaced; never leave a dead closer behind
  const view = currentScreen();
  view.classList.add('enter');
  settle(view); // a second tap of a double-tap must not hit the new screen's controls
  clear(root).append(view);
}

render();

// iOS can resume the PWA from memory days later: refresh the date-dependent screens.
function refreshIfStale() {
  if (state.screen === 'home' || state.screen === 'stats') render();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshIfStale();
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refreshIfStale();
});
