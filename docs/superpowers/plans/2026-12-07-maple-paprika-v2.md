# Maple & Paprika v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add German, Android fixes, multi-topic rounds and an alternating duel to the existing PWA.

**Architecture:** Static ES-module PWA, no build step. Core logic in `js/core/` (DOM-free, unit-tested with `node --test`), UI in `js/ui/`, data in `js/data/`. German lives in a UI dictionary (`js/i18n.js`) plus per-topic question overlays merged at runtime.

**Tech Stack:** Vanilla JS, Node 22 test runner (`npm test`), Playwright e2e (`npm run test:e2e`, loaded from `/opt/npm-tools/node_modules/playwright`), sharp (from `/opt/npm-tools/node_modules/sharp`) for icons. No network, no npm installs.

**Spec:** `docs/superpowers/specs/2026-12-07-maple-paprika-v2-design.md` (builds on `docs/superpowers/specs/2026-12-07-maple-paprika-design.md`)

## Global Constraints

- No dependencies, no build step, no network installs. Plain ES modules.
- Every `.js` file under `js/` must be listed in `sw.js` `FILES` (enforced by `tests/unit/sw.test.js`).
- All existing tests keep passing: `npm test` and `npm run test:e2e`.
- Default language English; German via `js/i18n.js`. No user-visible English string may be hard-coded in `js/ui/` after Task 3 (everything through `t()`); question text through `localizeQuestion`.
- German: du-Form, natural and concise, same facts and numbers as the English; "Richtig oder falsch:" for TF prompts; German quotation marks „…“.
- `results[i][p]` belongs to player `p` regardless of answer order.
- Duel privacy: the second player of a question never sees the first player's answer before answering.
- Storage keys: progress `mp.progress.v1` (unchanged), language `mp.lang`.
- Commit after each task; messages end with the session's attribution lines.

## Review Focus

1. Duel with an odd question count (e.g. 5): last question starts with A, winner and recap columns still map to the right players.
2. German typed answers with umlauts/ß typed without them ("Koeln", "Strasse") are accepted the same way English accents are.
3. Switching language after a round: stats, mistakes review and daily status still match by id (nothing keyed by text).
4. Selecting topics whose combined pool is under 5 questions, and deselecting the last topic.
5. Android back button on the handoff screen of a duel: must open the quit sheet, never reveal the question.

---

### Task 1: Alternating duel order

**Files:**
- Modify: `js/core/game.js`, `js/ui/screens/handoff.js`, `js/ui/screens/reveal.js`, `js/app.js` (only if flow needs it)
- Test: `tests/unit/game.test.js`, `tests/e2e/play.test.mjs` (and `doubletap.test.mjs` if it assumes A starts every question)

**Interfaces:**
- Produces: `starterOf(state, index = state.index) -> 0|1` exported from `game.js`; `results[i][p]` slot per player.

- [ ] **Step 1: failing unit tests** in `game.test.js`:
  - `duel alternates the starting player`: with 4 questions, `currentPlayer` at the answer phase of Q1 is A, after A submits it is B; Q2 starts with B then A; Q3 A; Q4 B.
  - `duel next() skips handoff`: after reveal of Q1, `next()` gives phase `answer` with `turn === 1`. Before Q1 the phase is `handoff` (unchanged), and between the two players of a question it is `handoff`.
  - `duel results are stored by player`: on Q2 B answers first with a wrong answer and A second with the right one; `results[1][0].correct === true`, `results[1][1].correct === false`; scores go to the right player.
  - `odd count`: 5 questions, Q5 starts with A; `winner` correct.
- [ ] **Step 2:** run `npm test` — the new tests fail.
- [ ] **Step 3:** implement in `game.js`: starter = `index % 2` in duel (0 in solo); second player = the other; submit stores at `results[index][turn]`; reveal when both slots filled; `next()` in duel → `{ phase: 'answer', turn: starterOf(newIndex) }`.
- [ ] **Step 4:** UI: handoff copy — before Q1 "Hand the phone to <A>. <B>, no peeking."; second player of any question "<First> has answered. Pass the phone to <Second>." Reveal's next button: "Next: <Starter> starts" (last question keeps its existing "See results" label). Recap/reveal keep reading by player index.
- [ ] **Step 5:** e2e: update the duel flow in `play.test.mjs` to the new order (Q2 answered by B first with no handoff after reveal) and add a privacy assertion for Q2 (A's view mounted fresh, no B answer state visible). Run `npm test && npm run test:e2e` — all pass.
- [ ] **Step 6:** commit `feat: alternate the starting player in duels`.

### Task 2: Multi-topic selection

**Files:**
- Modify: `js/core/select.js`, `js/ui/screens/setup.js`, `js/app.js`, `css/styles.css` (tile pressed state if needed)
- Test: `tests/unit/select.test.js`, `tests/e2e/play.test.mjs`

**Interfaces:**
- Consumes: `TOPICS`, `MIXED` from `topics.js`.
- Produces: `pickQuestions(bank, { topics, count, rng, exclude })` and `countOptions(bank, topics)` where `topics` is an array of topic ids or `MIXED`; `roundKey(topics) -> topicId | 'mixed' | null` in `select.js` (one id → that id; all 8 or `MIXED` → `'mixed'`; otherwise `null`). App config becomes `{ mode, topics, count, players }`; game state keeps `topics` (array) and `roundKey`.

- [ ] **Step 1: failing tests** in `select.test.js`: `pickQuestions` with `['canada','food']` returns only those topics and `count` items; `countOptions` sums the pools (`['canada','food']` → 5..30); `countOptions` of an empty list → `[]`; `roundKey(['canada'])==='canada'`, `roundKey(TOPICS ids)==='mixed'`, `roundKey(MIXED)==='mixed'`, `roundKey(['canada','food'])===null`. Keep existing single-topic tests working by passing arrays.
- [ ] **Step 2:** `npm test` fails.
- [ ] **Step 3:** implement in `select.js`.
- [ ] **Step 4:** setup UI: tiles are toggles (`aria-pressed`); "All topics" tile (testid `topic-mixed`) is pressed when all 8 are selected; tapping it when not all selected selects all, when all selected reduces to the first topic. Tapping the only selected topic does nothing (never 0). Summary: 1–2 topics named ("10 questions from Canada, Hungary"), more → "from N topics", all → "from all topics". Counts recomputed on every change. `app.start` passes `topics`; `app.js` records best via `roundKey` (skip when `null`). Results screen shows no best badge when `roundKey` is `null`.
- [ ] **Step 5:** e2e: select Canada + Food, play 5 questions, every question id starts `ca-` or `fo-` (use the existing seed/test hooks). `npm test && npm run test:e2e` pass.
- [ ] **Step 6:** commit `feat: choose several topics for a round`.

### Task 3: i18n infrastructure, UI strings, language switch

**Files:**
- Create: `js/i18n.js`, `js/data/questions/de/{canada,germany,croatia,hungary,world,science,history,food}.js` (each `export default {}` for now), `js/data/localize.js`
- Modify: every file in `js/ui/**`, `js/core/describe.js`, `js/app.js`, `js/data/index.js` (export `DE` overlays map by topic), `index.html` (`<html lang>` set at runtime), `sw.js` FILES, `css/styles.css` (language control)
- Test: create `tests/unit/i18n.test.js`, `tests/unit/localize.test.js`; modify `tests/unit/describe.test.js`; e2e language test in `tests/e2e/play.test.mjs`

**Interfaces:**
- Produces: `t(key, params?) -> string` (params interpolate `{name}`), `getLang() -> 'en'|'de'`, `setLang(lang)`, `detectLang(languages: string[], stored: string|null) -> 'en'|'de'`, `initLang(storage, navigator)`, `STRINGS = { en, de }` from `js/i18n.js`. `localizeQuestion(q, lang, overlays) -> question` and `germanCoverageProblems(bank, overlays) -> string[]` from `js/data/localize.js`. `formatNumber(n, lang='en')`, `describeAnswer(q, lang='en')`, `describeResponse(q, r, lang='en')`.

- [ ] **Step 1: failing tests**:
  - `i18n.test.js`: `detectLang(['de-AT','en'], null)==='de'`; `detectLang(['en-US'], null)==='en'`; stored `'en'` wins over `['de']`; invalid stored value ignored; `Object.keys(STRINGS.en)` equals `Object.keys(STRINGS.de)` (sorted); no empty values; every `{param}` in an `en` value also appears in the `de` value; `t` falls back to the key when missing; `t('x', {name:'Ana'})` interpolates.
  - `localize.test.js`: with a hand-made overlay, `localizeQuestion` replaces prompt/explanation/options/items/pairs/orderLabel/unit, keeps id/answer/min/max/step/source; for `type` returns `answers = [...de, ...en]` without duplicates; `lang 'en'` or missing overlay returns the question unchanged; `germanCoverageProblems` reports a missing entry, an options length mismatch, a pairs length mismatch, an unknown key, an empty string.
  - `describe.test.js`: `formatNumber(12345,'de')==='12.345'`, `formatNumber(2.5,'de')==='2,5'`, `formatNumber(1867,'de')==='1867'`; `describeAnswer(tf,'de')` is `'Richtig'`/`'Falsch'`; `describeResponse(q,null,'de')==='Keine Antwort'`.
- [ ] **Step 2:** `npm test` fails.
- [ ] **Step 3:** implement `i18n.js`, `localize.js`, describe changes. Move every user-visible string in `js/ui/**` and `js/app.js` into `STRINGS.en` with a German counterpart (topic names too: Kanada, Deutschland, Kroatien, Ungarn, Welt & Geografie, Wissenschaft & Natur, Geschichte, Essen & Kultur; "Daily" → "Tagesquiz", "Duel" → "Duell"). `app.start` localizes the picked questions with `localizeQuestion(q, getLang(), DE)` when it creates the game (the language cannot change mid-game), so screens and scoring both see the localized question; ids, answer indices and numbers are unchanged, so progress, mistakes and daily stay keyed by id.
- [ ] **Step 4:** language control on home (segmented EN | DE, testids `lang-en`/`lang-de`, `aria-pressed`), `setLang` persists `mp.lang`, updates `document.documentElement.lang`, re-renders home. `app.js` calls `initLang(localStorage, navigator)` before first render (storage errors tolerated).
- [ ] **Step 5:** e2e: tap DE → home shows German title strings (e.g. „Duell“); reload keeps German; play a solo round with an empty overlay → question falls back to English without errors. Update `sw.js` FILES. `npm test && npm run test:e2e` pass.
- [ ] **Step 6:** commit `feat: German UI and language switch`.

### Task 4: German questions — Canada and Germany
### Task 5: German questions — Croatia and Hungary
### Task 6: German questions — World and Science
### Task 7: German questions — History and Food

(Tasks 4–7 share this shape; each covers its two topic files.)

**Files:**
- Modify: `js/data/questions/de/<topicA>.js`, `js/data/questions/de/<topicB>.js`
- Test: `tests/unit/bank.test.js`

**Interfaces:**
- Consumes: overlay shape and `germanCoverageProblems` from Task 3; English questions in `js/data/questions/<topic>.js` (read only — do not change English unless a factual error is found, then report it).

- [ ] **Step 1: failing test**: in `bank.test.js` a `GERMAN_DONE` list of topic ids (add this task's two; Task 7 replaces the list with all `TOPICS` ids) and a test asserting `germanCoverageProblems` is empty for every bank question in those topics; plus for every `type` question in them, each German answer passes `matchesTyped(q_de, answer)` and the German first answer typed without diacritics (ä→a, ö→o, ü→u, ß→ss) passes too; TF German prompts start with "Richtig oder falsch:".
- [ ] **Step 2:** `npm test` fails.
- [ ] **Step 3:** write the overlays: every question id of the topic; translate prompt, explanation, options, items, pairs (both sides), orderLabel, unit; `answers` for `type` questions with the German form(s) first (include common spellings, e.g. „Köln“ and „Koeln“ only if both are common; English stays accepted automatically). Proper names that are the same in German stay unchanged. Keep option/item/pair order exactly as English.
- [ ] **Step 4:** `npm test` passes.
- [ ] **Step 5:** commit `feat: German questions for <topicA> and <topicB>`.

### Task 8: Android and release

**Files:**
- Modify: `manifest.webmanifest`, `tools/make-icons.mjs`, `index.html`, `js/app.js`, `README.md`, `sw.js`
- Create: `icons/icon-192.png`, `icons/icon-512-maskable.png`, `tests/e2e/android.test.mjs`
- Test: `tests/unit/sw.test.js` (CACHE value), new manifest unit test in `tests/unit/sw.test.js` or `tests/unit/manifest.test.js`

**Interfaces:**
- Consumes: quit-confirm sheet (`quitButton` / `confirmSheet` in `js/ui/screens/quiz.js`, `js/ui/sheet.js`), `app.go`.

- [ ] **Step 1: failing tests**: manifest has `id`, a `192x192` PNG, a `512x512` PNG with `purpose: "maskable"` whose files exist; `sw.js` CACHE is `maple-paprika-v5` and FILES includes the new icons. e2e `android.test.mjs` with `devices['Pixel 7']`: open setup, `page.goBack()` → home is shown and the page is still the app; start a solo round, `page.goBack()` → quit sheet visible, question still mounted; in a duel at the handoff of Q1 part 2, back → quit sheet, no question text in DOM; a full solo round of 5 completes with taps.
- [ ] **Step 2:** run — fails.
- [ ] **Step 3:** implement: icons via `tools/make-icons.mjs` (maskable = logo on cream background inside the 80% safe zone); manifest `id: "./"`, new icons; viewport adds `interactive-widget=resizes-content`; `app.js` history: one pushed state while off home; `popstate` → in a game open the quit sheet and push the state again, elsewhere `go('home')`; going home must not stack entries. README: Android install section in English-only README matching the iPhone section. Bump CACHE to `maple-paprika-v5`.
- [ ] **Step 4:** `npm test && npm run test:e2e` pass.
- [ ] **Step 5:** commit `feat: Android install icons and back button; cache v5`.
