// UI language: English (default) and German.
//   t('handoff.title', { name: 'Ana' })  -> 'Ana, your turn'  ({param} placeholders)
//   tn('setup.questionCount', 1)         -> '1 question'      (picks key_one / key_other, adds {n})
// A key missing from the current language falls back to English, then to the key itself.
// The choice is stored under mp.lang; with nothing stored the browser languages decide.
// Question text is translated separately (js/data/localize.js); this file is the UI only.

export const LANGS = ['en', 'de'];
const KEY = 'mp.lang';

const en = {
  // shared
  'common.back': 'Back',
  'common.cancel': 'Cancel',
  'common.home': 'Home',
  'common.answer': 'Answer',
  'common.questions': 'Questions',
  'common.topics': 'Topics',
  'common.pct': '{n}%',
  'answer.true': 'True',
  'answer.false': 'False',
  'answer.none': 'No answer',
  'difficulty.easy': 'Easy',
  'difficulty.medium': 'Medium',
  'difficulty.hard': 'Hard',
  'mix.aria': '{easy} easy, {medium} medium, {hard} hard',
  'streak_one': '{n}-day streak',
  'streak_other': '{n}-day streak',

  // topics
  'topic.canada': 'Canada',
  'topic.germany': 'Germany',
  'topic.croatia': 'Croatia',
  'topic.hungary': 'Hungary',
  'topic.world': 'World & Geography',
  'topic.science': 'Science & Nature',
  'topic.history': 'History',
  'topic.food': 'Food & Culture',
  'topic.mixed': 'Mixed',
  'topics.all': 'All topics',
  'topics.count': '{n} topics',

  // modes
  'mode.solo': 'Solo',
  'mode.duel': 'Duel',

  // home
  'home.language': 'Language',
  'home.streakNone': 'Start a streak',
  'home.dailyKicker': 'Daily challenge',
  'home.pointsToday': 'points today',
  'home.dailyDone': 'Done for today. New questions tomorrow.',
  'home.dailyTitle_one': 'Today’s {n}',
  'home.dailyTitle_other': 'Today’s {n}',
  'home.dailySub': 'The same mixed questions all day. One go each day.',
  'home.play': 'Play',
  'home.soloSub': 'Pick a topic and play',
  'home.duelSub': 'Two players, one phone',
  'home.review': 'Review mistakes',
  'home.reviewSub': 'Replay the questions you missed',
  'home.reviewNone': 'Nothing to review yet',
  'home.stats': 'Stats',
  'home.statsSub': 'Best scores, accuracy and streak',

  // setup
  'setup.player': 'Player {n}',
  'setup.playerName': 'Player {n} name',
  'setup.errBoth': 'Enter both names to start.',
  'setup.errSame': 'Use two different names.',
  'setup.questionCount_one': '{n} question',
  'setup.questionCount_other': '{n} questions',
  'setup.countAria': 'Number of questions',
  'setup.startDuel': 'Start duel',
  'setup.startRound': 'Start round',
  'setup.summaryAll_one': '{n} question from all topics',
  'setup.summaryAll_other': '{n} questions from all topics',
  'setup.summary_one': '{n} question from {topics}',
  'setup.summary_other': '{n} questions from {topics}',
  'setup.players': 'Players',
  'setup.playersSub': 'Take turns on this phone. Each player answers every question.',

  // quiz
  'hint.mc': 'Pick one answer',
  'hint.tf': 'Tap True or False',
  'hint.estimate': 'Slide to your best guess',
  'hint.order': 'Drag the handles or use the arrows',
  'hint.match': 'Tap an item, then its partner',
  'hint.type': 'Type your answer',
  'quit.leave': 'Leave round',
  'quit.titleDuel': 'End this duel?',
  'quit.title': 'Leave this round?',
  'quit.bodyDuel': 'The duel ends here without a winner.',
  'quit.bodyDaily': 'Today’s challenge stays open, so you can start it again later.',
  'quit.body': 'Answers you already gave still count toward your stats.',
  'quit.endDuel': 'End duel',
  'quiz.progress': 'Round progress',
  'quiz.closeEnough': 'Close enough!',
  'quiz.correct': 'Correct!',
  'quiz.partly': 'Partly right',
  'quiz.wrong': 'Not quite',
  'quiz.seeResults': 'See results',
  'quiz.next': 'Next question',

  // question types
  'type.submit': 'Submit',
  'estimate.aria': 'Your estimate',
  'estimate.less': 'Less',
  'estimate.more': 'More',
  'estimate.lock': 'Lock in guess',
  'estimate.yours': 'Your guess',
  'match.pairedAria': '{value}, paired with {other}. Tap to undo.',
  'match.status': '{n} of {total} paired',
  'match.left': 'Left items',
  'match.right': 'Right items',
  'match.fix': 'Pairs with {other}',
  'order.aria': 'Order',
  'order.up': 'Move {item} up',
  'order.down': 'Move {item} down',
  'order.fix': 'Goes at {n}',
  'typed.placeholder': 'Your answer',
  'typed.note': 'Spelling can be a little off. Accents are optional.',
  'typed.accepted': 'Accepted answer: ',
  'typed.answer': 'Answer: ',

  // handoff
  'handoff.first': 'Hand the phone to {name}. {other}, no peeking.',
  'handoff.pass': '{other} has answered. Pass the phone to {name}.',
  'handoff.question': 'Question {n} of {total}',
  'handoff.title': '{name}, your turn',
  'handoff.go': 'Show {name}’s question',

  // reveal
  'reveal.both': 'Both players answered',
  'reveal.correct': 'Correct answer',
  'reveal.tally': 'Score so far',
  'reveal.seeWinner': 'See who won',
  'reveal.next': 'Next: {name} starts',

  // results
  'verdict.top': 'Outstanding round.',
  'verdict.great': 'Great round.',
  'verdict.solid': 'Solid effort.',
  'verdict.low': 'Plenty learned this time.',
  'results.solo': 'Round complete',
  'results.daily': 'Daily challenge done',
  'results.review': 'Review done',
  'results.streakStarted': 'Streak started: 1 day',
  'results.reviewEmpty': 'Your mistakes list is empty.',
  'results.reviewLeft': '{n} still to review.',
  'results.reviewAgain': 'Review again',
  'results.playAgain': 'Play again',
  'results.mistakes': 'Your mistakes',
  'results.of': 'of {max} points',
  'results.ofMax': 'of max',
  'results.correct': 'correct',
  'results.draw': 'It’s a draw',
  'results.wins': '{name} wins!',
  'results.playerCorrect': '{n} of {total} correct',
  'results.winner': 'Winner',
  'results.duelHead_one': '{topics}, {n} question',
  'results.duelHead_other': '{topics}, {n} questions',
  'results.rematch': 'Rematch',

  // stats
  'stats.mixedRounds': 'Mixed solo rounds',
  'stats.mixedNone': 'No mixed round yet',
  'stats.accuracy': '{pct}% right of {n} answered',
  'stats.notPlayed': 'Not played yet',
  'stats.bestOf': 'best of {n}',
  'stats.best': 'best',
  'stats.streak_one': 'day streak',
  'stats.streak_other': 'day streak',
  'stats.right': 'of {n} right',
  'stats.toReview': 'to review',
  'stats.note': 'Best is your top solo round as a share of the maximum points. Accuracy counts Solo, Daily and Review answers. Duels are not counted.',
  'stats.resetTitle': 'Reset all progress?',
  'stats.resetBody': 'This clears best scores, accuracy, your daily streak and today’s Daily result, and empties the mistakes list. It can’t be undone.',
  'stats.reset': 'Reset progress',
};

const de = {
  'common.back': 'Zurück',
  'common.cancel': 'Abbrechen',
  'common.home': 'Startseite',
  'common.answer': 'Antwort',
  'common.questions': 'Fragen',
  'common.topics': 'Themen',
  'common.pct': '{n} %',
  'answer.true': 'Richtig',
  'answer.false': 'Falsch',
  'answer.none': 'Keine Antwort',
  'difficulty.easy': 'Leicht',
  'difficulty.medium': 'Mittel',
  'difficulty.hard': 'Schwer',
  'mix.aria': '{easy} leicht, {medium} mittel, {hard} schwer',
  'streak_one': '{n} Tag in Folge',
  'streak_other': '{n} Tage in Folge',

  'topic.canada': 'Kanada',
  'topic.germany': 'Deutschland',
  'topic.croatia': 'Kroatien',
  'topic.hungary': 'Ungarn',
  'topic.world': 'Welt & Geografie',
  'topic.science': 'Wissenschaft & Natur',
  'topic.history': 'Geschichte',
  'topic.food': 'Essen & Kultur',
  'topic.mixed': 'Gemischt',
  'topics.all': 'Alle Themen',
  'topics.count': '{n} Themen',

  'mode.solo': 'Solo',
  'mode.duel': 'Duell',

  'home.language': 'Sprache',
  'home.streakNone': 'Starte eine Serie',
  'home.dailyKicker': 'Tagesquiz',
  'home.pointsToday': 'Punkte heute',
  'home.dailyDone': 'Für heute geschafft. Morgen gibt es neue Fragen.',
  'home.dailyTitle_one': 'Heute: {n} Frage',
  'home.dailyTitle_other': 'Heute: {n} Fragen',
  'home.dailySub': 'Den ganzen Tag dieselben gemischten Fragen. Ein Versuch pro Tag.',
  'home.play': 'Spielen',
  'home.soloSub': 'Thema wählen und loslegen',
  'home.duelSub': 'Zwei Spieler, ein Handy',
  'home.review': 'Fehler wiederholen',
  'home.reviewSub': 'Spiel die falsch beantworteten Fragen noch mal',
  'home.reviewNone': 'Noch nichts zu wiederholen',
  'home.stats': 'Statistik',
  'home.statsSub': 'Bestwerte, Trefferquote und Serie',

  'setup.player': 'Spieler {n}',
  'setup.playerName': 'Name von Spieler {n}',
  'setup.errBoth': 'Gib beide Namen ein, um zu starten.',
  'setup.errSame': 'Nimm zwei verschiedene Namen.',
  'setup.questionCount_one': '{n} Frage',
  'setup.questionCount_other': '{n} Fragen',
  'setup.countAria': 'Anzahl der Fragen',
  'setup.startDuel': 'Duell starten',
  'setup.startRound': 'Runde starten',
  'setup.summaryAll_one': '{n} Frage aus allen Themen',
  'setup.summaryAll_other': '{n} Fragen aus allen Themen',
  'setup.summary_one': '{n} Frage aus {topics}',
  'setup.summary_other': '{n} Fragen aus {topics}',
  'setup.players': 'Spieler',
  'setup.playersSub': 'Gebt das Handy hin und her. Jeder beantwortet jede Frage.',

  'hint.mc': 'Wähle eine Antwort',
  'hint.tf': 'Tippe auf Richtig oder Falsch',
  'hint.estimate': 'Schieb den Regler auf deine Schätzung',
  'hint.order': 'Zieh an den Griffen oder nutze die Pfeile',
  'hint.match': 'Tippe auf ein Element, dann auf sein Gegenstück',
  'hint.type': 'Tippe deine Antwort ein',
  'quit.leave': 'Runde verlassen',
  'quit.titleDuel': 'Duell beenden?',
  'quit.title': 'Runde verlassen?',
  'quit.bodyDuel': 'Das Duell endet hier ohne Sieger.',
  'quit.bodyDaily': 'Das heutige Tagesquiz bleibt offen, du kannst es später neu starten.',
  'quit.body': 'Deine bisherigen Antworten zählen trotzdem für die Statistik.',
  'quit.endDuel': 'Duell beenden',
  'quiz.progress': 'Fortschritt der Runde',
  'quiz.closeEnough': 'Knapp dran, zählt!',
  'quiz.correct': 'Richtig!',
  'quiz.partly': 'Teilweise richtig',
  'quiz.wrong': 'Leider nicht',
  'quiz.seeResults': 'Zum Ergebnis',
  'quiz.next': 'Nächste Frage',

  'type.submit': 'Abgeben',
  'estimate.aria': 'Deine Schätzung',
  'estimate.less': 'Weniger',
  'estimate.more': 'Mehr',
  'estimate.lock': 'Schätzung abgeben',
  'estimate.yours': 'Deine Schätzung',
  'match.pairedAria': '{value}, verbunden mit {other}. Tippen, um die Verbindung aufzuheben.',
  'match.status': '{n} von {total} verbunden',
  'match.left': 'Linke Spalte',
  'match.right': 'Rechte Spalte',
  'match.fix': 'Gehört zu {other}',
  'order.aria': 'Reihenfolge',
  'order.up': '{item} nach oben',
  'order.down': '{item} nach unten',
  'order.fix': 'Gehört auf Platz {n}',
  'typed.placeholder': 'Deine Antwort',
  'typed.note': 'Kleine Tippfehler sind okay. Umlaute und Akzente sind optional.',
  'typed.accepted': 'Akzeptierte Antwort: ',
  'typed.answer': 'Antwort: ',

  'handoff.first': 'Gib das Handy an {name}. {other}, nicht spicken!',
  'handoff.pass': '{other} hat geantwortet. Gib das Handy an {name} weiter.',
  'handoff.question': 'Frage {n} von {total}',
  'handoff.title': '{name}, du bist dran',
  'handoff.go': 'Frage für {name} zeigen',

  'reveal.both': 'Beide haben geantwortet',
  'reveal.correct': 'Richtige Antwort',
  'reveal.tally': 'Punktestand bisher',
  'reveal.seeWinner': 'Wer hat gewonnen?',
  'reveal.next': 'Weiter: {name} beginnt',

  'verdict.top': 'Herausragende Runde.',
  'verdict.great': 'Starke Runde.',
  'verdict.solid': 'Solide Leistung.',
  'verdict.low': 'Diesmal viel dazugelernt.',
  'results.solo': 'Runde geschafft',
  'results.daily': 'Tagesquiz geschafft',
  'results.review': 'Wiederholung geschafft',
  'results.streakStarted': 'Serie gestartet: 1 Tag',
  'results.reviewEmpty': 'Deine Fehlerliste ist leer.',
  'results.reviewLeft': 'Noch {n} zu wiederholen.',
  'results.reviewAgain': 'Noch eine Runde',
  'results.playAgain': 'Noch mal spielen',
  'results.mistakes': 'Deine Fehler',
  'results.of': 'von {max} Punkten',
  'results.ofMax': 'vom Maximum',
  'results.correct': 'richtig',
  'results.draw': 'Unentschieden',
  'results.wins': '{name} gewinnt!',
  'results.playerCorrect': '{n} von {total} richtig',
  'results.winner': 'Sieger',
  'results.duelHead_one': '{topics}, {n} Frage',
  'results.duelHead_other': '{topics}, {n} Fragen',
  'results.rematch': 'Revanche',

  'stats.mixedRounds': 'Gemischte Solorunden',
  'stats.mixedNone': 'Noch keine gemischte Runde',
  'stats.accuracy': '{pct} % richtig bei {n} Antworten',
  'stats.notPlayed': 'Noch nicht gespielt',
  'stats.bestOf': 'bei {n} Fragen',
  'stats.best': 'Bestwert',
  'stats.streak_one': 'Tag in Folge',
  'stats.streak_other': 'Tage in Folge',
  'stats.right': 'von {n} richtig',
  'stats.toReview': 'zu wiederholen',
  'stats.note': 'Der Bestwert ist deine beste Solorunde als Anteil an der Höchstpunktzahl. Die Trefferquote zählt Antworten aus Solo, Tagesquiz und Wiederholung. Duelle zählen nicht.',
  'stats.resetTitle': 'Gesamten Fortschritt löschen?',
  'stats.resetBody': 'Das löscht Bestwerte, Trefferquote, deine Serie und das heutige Tagesquiz-Ergebnis und leert die Fehlerliste. Das lässt sich nicht rückgängig machen.',
  'stats.reset': 'Fortschritt löschen',
};

export const STRINGS = { en, de };

let lang = 'en';
let store = null;

const valid = (l) => LANGS.includes(l);

export function getLang() {
  return lang;
}

export function t(key, params) {
  const s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (m, p) => (params[p] === undefined || params[p] === null ? m : String(params[p])));
}

// Plural: key_one for 1, key_other otherwise; n is passed on as {n}.
export function tn(key, n, params = {}) {
  return t(`${key}_${n === 1 ? 'one' : 'other'}`, { n, ...params });
}

// Stored choice first, then the first browser language we support, then English.
export function detectLang(languages, stored) {
  if (valid(stored)) return stored;
  for (const l of languages || []) {
    const base = String(l).toLowerCase().split('-')[0];
    if (valid(base)) return base;
  }
  return 'en';
}

function applyToDocument() {
  if (typeof document !== 'undefined' && document.documentElement) document.documentElement.lang = lang;
}

// storage: localStorage-like or null; nav: navigator-like (languages / language) or undefined.
export function initLang(storage, nav) {
  store = storage || null;
  let stored = null;
  try {
    stored = store ? store.getItem(KEY) : null;
  } catch { /* blocked storage: detect from the browser */ }
  const langs = nav ? (nav.languages && nav.languages.length ? nav.languages : [nav.language]) : [];
  lang = detectLang(langs.filter(Boolean), stored);
  applyToDocument();
  return lang;
}

export function setLang(next) {
  if (!valid(next)) return lang;
  lang = next;
  try {
    if (store) store.setItem(KEY, next);
  } catch { /* the choice lasts for this session only */ }
  applyToDocument();
  return lang;
}
