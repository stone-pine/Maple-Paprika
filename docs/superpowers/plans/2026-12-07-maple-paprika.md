# Maple & Paprika Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An English trivia PWA for iPhone (solo, pass-and-play duel, daily challenge, review mistakes; six question types; explanations) served from GitHub Pages.

**Architecture:** Static site, no build step. DOM-free logic in `js/core/*` (ES modules, unit-tested with `node --test`), question data in `js/data/questions/*.js`, DOM rendering in `js/ui/*`, wiring in `js/app.js`. Service worker precaches everything for offline use, like the Lift app (`/home/claude/Lift-app`).

**Tech Stack:** Vanilla JS (ES2022 modules), CSS, Node 22 built-in test runner, Playwright library at `/opt/npm-tools/node_modules/playwright` for e2e, sharp at `/opt/npm-tools/node_modules/sharp` for icon PNGs.

**Spec:** `docs/superpowers/specs/2026-12-07-maple-paprika-design.md`

## Global Constraints

- All user-facing text in English. App name exactly `Maple & Paprika`.
- No runtime dependencies except the Google web font; no npm installs (network is off). `package.json` has `"type": "module"` and no dependencies.
- Points: easy 100, medium 150, hard 200. Estimate full credit within 2 % of range, zero at 25 %, linear between; estimate counts as correct at fraction ≥ 0.8, all other types at ≥ 0.999.
- Round length 5–30 in steps of 5, capped at available questions. Daily = 7 mixed questions seeded by local date, once per day.
- Duel: winner = most points, equal = draw; duel rounds do not touch stats or mistakes.
- Storage key `mp.progress.v1`.
- Topics (id → prefix → name): canada ca Canada · germany de Germany · croatia hr Croatia · hungary hu Hungary · world wo World & Geography · science sc Science & Nature · history hi History · food fo Food & Culture. `mixed` = all.
- iPhone: `viewport-fit=cover`, safe-area insets, `apple-mobile-web-app-capable`, `black-translucent` status bar, no zoom, tap targets ≥ 44 px, `prefers-reduced-motion` respected.
- Commits end with the session attribution lines (see conversation).

## Review Focus

1. A typed answer that is a number or year (e.g. `1867`) must match exactly — no typo tolerance — else `1868` is accepted. → Task 1 test.
2. In a duel, Player B must never see Player A's response (no selected state, no feedback, nothing in the DOM) before B has answered. → Task 9 e2e test.
3. localStorage that is missing, holds corrupt JSON, or throws (private mode / quota) must not break the app; progress falls back to defaults / memory. → Task 5 test.
4. Requested count larger than available (Review with 2 mistakes, small topic) yields a shorter round, and Review with 0 mistakes is disabled, not an empty game. → Task 3 test + Task 8 UI.
5. After an update, installed phones must get new files: every shipped file is listed in `sw.js` precache and `CACHE` name is bumped. → Task 9 test.

---

### Task 1: Project scaffold, topics, RNG and text matching

**Files:**
- Create: `package.json`, `.gitignore`, `js/core/topics.js`, `js/core/rng.js`, `js/core/text.js`
- Test: `tests/unit/rng.test.js`, `tests/unit/text.test.js`

**Interfaces:**
- Produces:
  - `TOPICS: {id, prefix, name}[]` (8 entries, order as in Global Constraints), `MIXED = 'mixed'`, `topicById(id) -> topic|undefined` — `js/core/topics.js`
  - `hashString(s: string) -> number` (uint32, FNV-1a), `createRng(seed: number|string) -> () => number` in [0,1) (mulberry32), `shuffle<T>(arr: T[], rng) -> T[]` (new array, Fisher–Yates) — `js/core/rng.js`
  - `normalize(s) -> string`, `editDistance(a, b) -> number` (optimal string alignment / Damerau), `matchesTyped(input: string, answers: string[]) -> boolean` — `js/core/text.js`

- [ ] **Step 1: Write failing tests**
  - `package.json`: `{"name":"maple-paprika","private":true,"type":"module","scripts":{"test":"node --test tests/unit/","test:e2e":"node --test tests/e2e/"}}`
  - rng: same seed → same sequence of 5 values; different seeds differ; values in [0,1); `createRng('abc')` equals `createRng(hashString('abc'))` sequence; `shuffle` returns a permutation, does not mutate input, is deterministic per seed.
  - text:
    - `normalize('  Zagreb! ')` → `'zagreb'`; `normalize('Pécs')` → `'pecs'`; `normalize('Straße')` → `'strasse'`; `normalize('Đakovo')` → `'dakovo'`; `normalize('The Danube')` → `'danube'`; `normalize('a  b')` → `'a b'`
    - `editDistance('kitten','sitting')` → 3; `editDistance('ab','ba')` → 1
    - `matchesTyped('Budapest', ['Budapest'])` true; `matchesTyped('budapset', ['Budapest'])` true (transposition); `matchesTyped('Buda', ['Budapest'])` false; `matchesTyped('Rom', ['Rome'])` true (len ≤ 6, dist 1); `matchesTyped('Rm', ['Rome'])` false; `matchesTyped('Ottawa river', ['Ottawa'])` false
    - Review Focus 1: `matchesTyped('1868', ['1867'])` false; `matchesTyped('1867', ['1867'])` true
    - alternates: `matchesTyped('Magyarorszag', ['Hungary','Magyarország'])` true; empty / whitespace input → false
- [ ] **Step 2:** Run `npm test` → FAIL (modules missing)
- [ ] **Step 3:** Implement. `normalize`: lower-case, `ß→ss`, `đ→d`, `ł→l`, NFD and strip `\p{M}`, replace non-`[a-z0-9 ]` with space, collapse spaces, trim, drop one leading `the `/`a `/`an `. `matchesTyped`: compare normalized; if a normalized answer is all digits/spaces → exact only; else allowed distance 1 if answer length ≤ 6, else 2.
- [ ] **Step 4:** Run `npm test` → PASS
- [ ] **Step 5:** Commit `feat: scaffold, topics, seeded rng, forgiving text match`

### Task 2: Scoring and answer descriptions

**Files:**
- Create: `js/core/scoring.js`, `js/core/describe.js`
- Test: `tests/unit/scoring.test.js`, `tests/unit/describe.test.js`

**Interfaces:**
- Consumes: `matchesTyped` (Task 1)
- Produces:
  - Responses by type: mc `number` (option index) · tf `boolean` · estimate `number` · order `string[]` (player's order) · match `{[left]: right}` · type `string`. `null`/`undefined` = no answer.
  - `BASE_POINTS = {easy:100, medium:150, hard:200}`
  - `scoreFraction(q, response) -> number` 0..1
  - `isCorrect(q, fraction) -> boolean`
  - `evaluate(q, response) -> {fraction, points, correct}` (points = `Math.round(BASE_POINTS[q.difficulty] * fraction)`)
  - `maxPoints(questions) -> number`
  - `describeAnswer(q) -> string` (correct answer as text: mc option text; tf `'True'`/`'False'`; estimate `answer` formatted with `toLocaleString('en-US')` + ` unit`; order items joined `' → '`; match `'L → R'` joined `'; '`; type first accepted answer)
  - `describeResponse(q, response) -> string` (same format for a player's response; `'No answer'` for null)

- [ ] **Step 1: Write failing tests** with fixtures for each type. Key assertions:
  - mc correct → `{fraction:1, points:100, correct:true}` (easy); wrong → 0/0/false; hard correct → 200
  - estimate `{min:0,max:1000,answer:500}`: response 510 (1 %) → 1; 520 (2 %) → 1; 750 (25 %) → 0; 1000 → 0; 635 (13.5 %) → 0.5 ± 1e-9; correct at fraction 0.8, not at 0.79
  - order items `[a,b,c,d]`: `[a,b,c,d]` → 1; `[a,b,d,c]` → 0.5; `[d,c,b,a]` → 0
  - match 4 pairs, 3 right → 0.75, `correct` false; all right → 1
  - type uses `matchesTyped`; tf `false` vs answer `false` → 1
  - `null` response → fraction 0 for every type
  - `maxPoints([easy, hard])` → 300
  - describe: estimate `{answer: 9984670, unit:'km²'}` → `'9,984,670 km²'`; `describeResponse(q, null)` → `'No answer'`
- [ ] **Step 2:** Run `npm test` → FAIL
- [ ] **Step 3:** Implement both modules.
- [ ] **Step 4:** Run `npm test` → PASS
- [ ] **Step 5:** Commit `feat: scoring and answer descriptions for all six types`

### Task 3: Question validation and selection

**Files:**
- Create: `js/core/validate.js`, `js/core/select.js`
- Test: `tests/unit/validate.test.js`, `tests/unit/select.test.js`

**Interfaces:**
- Consumes: `TOPICS`, `MIXED`, `createRng`, `shuffle`
- Produces:
  - `validateQuestion(q) -> string[]` (empty = valid; messages start with the id)
  - `validateBank(qs) -> string[]` (all question errors + duplicate ids)
  - `localDateKey(d: Date) -> 'YYYY-MM-DD'` (local time)
  - `countOptions(bank, topicId) -> number[]` (5,10,…, up to `min(30, available)` floored to 5; if 0 < available < 5 → `[available]`; 0 → `[]`)
  - `pickQuestions(bank, {topic, count, rng}) -> Question[]`
  - `dailyQuestions(bank, dateKey) -> Question[]` (7 from all, rng seed `'daily-' + dateKey`, picked from bank sorted by id so order of files doesn't matter)
  - `reviewQuestions(bank, ids: string[], rng) -> Question[]` (unknown ids ignored, max 30)

- [ ] **Step 1: Write failing tests**
  - validate rejects, each with one message: bad id format (`/^[a-z]{2}-\d{3}$/`), id prefix not matching topic, unknown topic, bad difficulty, empty prompt/explanation, `source` not starting `https://`, mc not 4 unique non-empty options or answer outside 0–3, tf answer not boolean, estimate answer outside [min,max] or step ≤ 0 or non-numbers, order not 3–5 unique items or missing `orderLabel`, match not 3–4 pairs or duplicate left/right, type with empty `answers`; a valid fixture of each type → `[]`; `validateBank` reports duplicate id.
  - select: `pickQuestions` with topic `canada` only returns canada; `mixed` draws from all; count > available returns all available (Review Focus 4); same seed → same picks; `countOptions` for 28 → `[5,10,15,20,25]`, for 40 → `[5..30]`, for 3 → `[3]`, for 0 → `[]`; `dailyQuestions` same date → same 7 ids even if bank array is reversed, different date → different set; `reviewQuestions` with `['ca-001','zz-999']` returns only ca-001, with `[]` returns `[]`; `localDateKey(new Date(2026,0,5))` → `'2026-01-05'`.
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `feat: question schema validation and selection`

### Task 4: Game state machine (solo, daily, review, duel)

**Files:**
- Create: `js/core/game.js`
- Test: `tests/unit/game.test.js`

**Interfaces:**
- Consumes: `evaluate` (Task 2)
- Produces (all pure, return new state objects):
  - `createGame({mode: 'solo'|'daily'|'review'|'duel', topic, questions, players: string[]}) -> State`; solo-like modes have one player (name `'You'` default), duel exactly two.
  - `State = {mode, topic, questions, players:[{name, score, correct}], index, turn, phase: 'handoff'|'answer'|'reveal'|'done', results: Array<Array<{response, fraction, points, correct}>>}`
  - Solo-like flow: `answer → reveal → (next) answer … → done`. Duel flow per question: `handoff(turn 0) → answer → handoff(turn 1) → answer → reveal → (next) handoff(turn 0) …`
  - `beginTurn(s)` handoff→answer; `submitAnswer(s, response)` only in `answer`; `next(s)` only in `reveal`; calls in the wrong phase throw `Error('Invalid phase')`.
  - `currentQuestion(s)`, `currentPlayer(s)`, `winner(s) -> number` (player index, `-1` = draw; solo always 0)

- [ ] **Step 1: Write failing tests**: solo 2-question game walks phases and sums score; duel: initial phase `handoff`, turn 0; after A submits → `handoff`, turn 1, A's result stored; after B submits → `reveal` with both results; `next` → handoff turn 0 on question 2; after last reveal `next` → `done`; `winner` picks higher points even when the other has more correct answers; equal points → -1; `submitAnswer` in `reveal` throws; input state not mutated.
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `feat: game state machine for solo and pass-and-play duel`

### Task 5: Progress storage

**Files:**
- Create: `js/core/progress.js`
- Test: `tests/unit/progress.test.js`

**Interfaces:**
- Produces: `createProgress(storage?: {getItem, setItem, removeItem}) -> Progress` with
  - `data() -> {version:1, topics:{[id]:{bestPct, bestScore, bestLength, answered, correct}}, mistakes: string[], daily:{lastDate, streak, scores:{[dateKey]: number}}}`
  - `recordAnswer(q, correct: boolean)` — counts under `q.topic`; wrong adds `q.id` to mistakes (unique), right removes it
  - `recordRound(topicId, score, max, length)` — updates best when `score/max` is higher (pct rounded to integer %)
  - `recordDaily(dateKey, score)` — streak +1 if lastDate is the day before, unchanged if same day, else 1
  - `dailyStatus(dateKey) -> {played, score, streak}` (streak shown as 0 if lastDate older than yesterday)
  - `reset()`
  - Persists after each change to key `mp.progress.v1`.

- [ ] **Step 1: Write failing tests** with an in-memory fake storage: answer counting; mistakes add/remove/unique; best only improves; daily streak across `2026-02-28 → 2026-03-01` (+1), gap of 2 days → resets to 1, same day twice → unchanged; `dailyStatus` after a missed day shows streak 0; data persists across two `createProgress` instances on the same storage; Review Focus 3: corrupt JSON → defaults; `getItem`/`setItem` throwing → works in memory without throwing; no storage argument → in memory.
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Implement (day arithmetic via `new Date(y, m-1, d)` to stay local).
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `feat: local progress, mistakes and daily streak`

### Task 6: Question bank (content) with fact-check

Runs in parallel with Tasks 1–5 once Task 3's schema is fixed (schema is in the spec).

**Files:**
- Create: `js/data/questions/{canada,germany,croatia,hungary,world,science,history,food}.js` (each `export default [ … ]`), `js/data/index.js` (`export const BANK = [...]`)
- Test: `tests/unit/bank.test.js`

**Interfaces:**
- Consumes: `validateBank`, `TOPICS`
- Produces: `BANK: Question[]`

- [ ] **Step 1: Write failing test** `bank.test.js`: `validateBank(BANK)` deep-equals `[]`; per country topic ≥ 28 questions and ≥ 2 of each of the six types; other topics ≥ 20; per topic each difficulty present; no two questions with identical normalized prompt.
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Per topic, a writer subagent drafts the file to the spec targets (35 per country, 25 other; ~40/35/25 % easy/medium/hard; all six types; English; explanation 1–3 sentences; avoid time-varying facts or date them; mc distractors plausible; estimate ranges sensible with `step`; `source` URL per question).
- [ ] **Step 4:** Per topic, a fresh fact-check subagent (did not write it) verifies every question with web search, corrects or drops, fixes `source`, and reports changes.
- [ ] **Step 5:** `npm test` → PASS
- [ ] **Step 6:** Commit `content: <topic> questions` per topic.

### Task 7: App shell, design system, logo, icons, offline

**Files:**
- Create: `index.html`, `css/styles.css`, `manifest.webmanifest`, `sw.js`, `icons/logo.svg`, `icons/icon-180.png`, `icons/icon-512.png`, `tools/make-icons.mjs`, `js/ui/dom.js`
- Test: `tests/unit/sw.test.js`

**Interfaces:**
- Produces: `h(tag, attrs?, ...children) -> HTMLElement` (attrs: `class`, `data-*`, `on*` handlers, `aria-*`), `clear(el)` — `js/ui/dom.js`; CSS custom properties `--cream --ink --maple --paprika --green --wrong --card --muted --line --shadow --display --ui` and component classes `.screen .card .btn .btn-primary .chip .badge .progress`.

- [ ] **Step 1: Write failing test** `sw.test.js` (Review Focus 5): read `sw.js`, extract `FILES`; assert it contains `./index.html`, `./manifest.webmanifest`, `./css/styles.css`, icons, and every `.js` file under `js/` (walk the directory); `CACHE` matches `/^maple-paprika-v\d+$/`.
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Use the frontend-design skill. Head tags as Lift's `index.html:1-11`; title/apple title `Maple & Paprika`; `<main id="app">`; `<script type="module" src="js/app.js">`. Logo: original SVG combining a stylised maple leaf (maple red) and a paprika pepper (paprika orange, green stem) on cream rounded square; wordmark separate. `tools/make-icons.mjs` renders PNGs with sharp. Service worker as Lift's `sw.js` (cache-first, font caching, old caches deleted) with `CACHE = 'maple-paprika-v1'`.
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `feat: app shell, design system, logo and offline cache`

### Task 8: Screens and question-type views

**Files:**
- Create: `js/ui/types/{mc,tf,estimate,order,match,type}.js`, `js/ui/screens/{home,setup,quiz,handoff,reveal,results,stats}.js`, `js/app.js`
- Modify: `css/styles.css`, `sw.js` (FILES, bump CACHE)

**Interfaces:**
- Consumes: everything in `js/core`, `BANK`, `h`
- Produces:
  - Each type module: `mount(container, q, {onSubmit(response)}) -> {showFeedback(result)}`. mc/tf submit on tap; estimate: slider (`min/max/step`, starts at midpoint, live value with unit) + Submit; order: list with ↑/↓ buttons (and drag on touch) + Submit, items initially shuffled and never in correct order; match: tap left then right to pair, re-tap to undo, Submit when all paired, rights shuffled; type: text input (`autocapitalize=off`, `autocorrect=off`) + Submit, Enter submits.
  - `app.js` holds `{progress, game, screen}` and renders screens; `?seed=<n>` query sets the RNG seed (for e2e); test hooks via `data-testid` (`mode-solo`, `mode-duel`, `mode-daily`, `mode-review`, `topic-<id>`, `count-<n>`, `start`, `option-<i>`, `tf-true`, `tf-false`, `submit`, `handoff-go`, `next`, `explanation`, `final-score`, `winner`, `answer-view`).
- Screens: Home (logo, Solo, Duel, Daily tile with streak / today's score, Review Mistakes with count — disabled at 0 (Review Focus 4), Stats); Setup (topic grid with difficulty mix, count chips from `countOptions`, two name fields for duel); Quiz (progress bar, question n/N, difficulty badge, type hint, the type view; solo: after submit inline feedback + explanation card + Next); Handoff (full-screen "<Name>, your turn", question hidden); Reveal (duel: correct answer, explanation, each player's `describeResponse` and points); Results (score, % , per-question recap, Play again / Home; duel: winner or draw); Stats (per topic best % and accuracy, streak, Reset progress with confirm in-app sheet, not `window.confirm`).
- Solo/daily/review rounds call `recordAnswer` per question and, at the end, `recordRound` (solo only) / `recordDaily` (daily). Duel calls neither.

- [ ] **Step 1:** Build views and screens (no new unit tests; covered by Task 9 e2e).
- [ ] **Step 2:** Manual check with a Playwright screenshot script at 393×852 for each screen and each type; fix layout issues.
- [ ] **Step 3:** `npm test` → PASS (sw FILES test includes new files)
- [ ] **Step 4:** Commit `feat: screens and question-type views`

### Task 9: End-to-end tests and release

**Files:**
- Create: `tests/e2e/server.mjs` (static file server via `node:http`, random port), `tests/e2e/play.test.mjs`
- Modify: `README.md` (play link, install-on-iPhone steps, how to add questions, bump CACHE)

- [ ] **Step 1: Write e2e tests** (Playwright from `/opt/npm-tools/node_modules/playwright` via `createRequire`, iPhone 15 viewport, `isMobile`, `hasTouch`):
  - solo: pick `canada`, 5 questions, `?seed=1`; answer each question whatever its type via the type controls; explanation visible after each; results show `final-score`; no console errors.
  - one test per question type that finds a question of that type (seeded mixed round of 30) and answers it correctly → feedback shows correct.
  - duel (Review Focus 2): names Ana/Ben, 5 questions; for each question: handoff → A answers; handoff screen shows "Ben" and no question text; after `handoff-go`, `answer-view` has no element with class `selected`/`correct`/`wrong` and no `explanation`; B answers; reveal lists both names; end shows `winner`.
  - daily: play 7, home tile shows today's score and is not startable again; stats after a solo round show a best %.
  - review: answer one solo question wrong deliberately → Review shows count 1 → play → answer right → count 0 and button disabled.
- [ ] **Step 2:** `npm run test:e2e` → fix until PASS; `npm test` → PASS
- [ ] **Step 3:** Commit, push `main`. Owner enables Pages (Settings → Pages → Deploy from branch `main` / root). Verify the live URL loads once enabled.
