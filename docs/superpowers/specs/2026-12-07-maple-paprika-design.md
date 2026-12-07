# Maple & Paprika — Design

Date: 2026-12-07
Status: approved by owner 2026-12-07

## Intent and why

A trivia quiz app for iPhone that the owner plays with friends and family, alone or as a
two-player duel on one phone. Topics centre on Canada, Germany, Croatia and Hungary, plus a
few broader general-knowledge topics, ranging from easy general knowledge to niche facts.
Every answer is followed by an explanation so players learn something. All app text is
in English. It is delivered like the owner's existing Lift app: a static web app on
GitHub Pages that is added to the home screen and runs offline like a native app.

## Goals

- **Solo mode:** pick a topic and the number of questions (5–30, step 5, capped at what the
  topic has), play, see a final score.
- **Duel mode (pass-and-play, one phone):** enter two names, pick topic and number of
  questions. For each question: Player A sees it and answers → hand-off screen
  ("Pass to <B>", hides A's choice) → Player B answers the same question → reveal screen
  with the correct answer, explanation, what each player answered and points each got.
  Final screen names the winner (or a draw).
- **Duel winner:** the player with the most points (owner's decision); the number of
  correct answers is shown alongside. Equal points = draw.
- **Daily Challenge:** 7 questions from the mixed pool, seeded by the phone's local date
  (owner's decision: no cross-device comparison needed). Playable once per day; after
  finishing, the Daily tile shows that day's score. The streak grows by one for each
  consecutive local day with a finished Daily (any score) and resets after a missed day.
- **Review Mistakes:** questions answered wrong in solo/daily play are saved; this mode
  replays them; a question leaves the list after being answered correctly once.
- **Six question types:**
  1. multiple choice (4 options)
  2. true / false
  3. estimate a number with a slider (points by closeness)
  4. put items in order (drag or tap-to-swap)
  5. match pairs (tap left, tap right)
  6. type the answer (forgiving match: case, accents, small typos, accepted alternatives)
- **After every question:** correct answer + a 1–3 sentence explanation.
- **Difficulty:** every question tagged easy / medium / hard and shown as a small badge.
- **Saved on the phone (localStorage):** best score and accuracy per topic, daily streak,
  mistakes list. A "Reset progress" button in Stats.
- **Modern, sleek design** (see Look and feel), app-like on iPhone: safe areas, no
  rubber-band scrolling, big tap targets, haptic-like micro-animations.
- **Offline** after first load (service worker, cache-first, versioned cache as in Lift).
- **Logo** for "Maple & Paprika" (original SVG artwork: a maple leaf and a paprika pepper),
  used as app icon (PNG 180/512) and on the home screen.

## Topics and question bank

| Topic | id | Target count |
|---|---|---|
| Canada | `canada` | 35 |
| Germany | `germany` | 35 |
| Croatia | `croatia` | 35 |
| Hungary | `hungary` | 35 |
| World & Geography | `world` | 25 |
| Science & Nature | `science` | 25 |
| History | `history` | 25 |
| Food & Culture | `food` | 25 |
| Mixed (all of the above) | `mixed` | — |

≈ 240 questions at launch. Per topic, roughly 40 % easy, 35 % medium, 25 % hard, and every
question type represented (at least 3 per type in each country topic). Every question is
checked by a separate fact-check pass; anything doubtful is rewritten or dropped.
Facts that change over time (populations, office holders) are avoided or phrased with a
year ("As of 2021 census …").

### Question schema

```js
{
  id: 'ca-012',              // unique, topic prefix
  topic: 'canada',
  difficulty: 'easy' | 'medium' | 'hard',
  type: 'mc' | 'tf' | 'estimate' | 'order' | 'match' | 'type',
  prompt: 'Which province …?',
  explanation: '…',          // shown after answering
  // type-specific:
  options: [4 strings], answer: 0..3            // mc
  answer: true | false                           // tf
  answer: number, min, max, step, unit?          // estimate (answer within [min,max])
  items: [3–5 strings in correct order], orderLabel: 'Oldest first'  // order
  pairs: [[left, right] × 3–4]                   // match
  answers: [accepted strings, first = canonical] // type
}
```

A validator (tested, and run over the whole bank in the test suite) enforces this schema,
unique ids, and sane values.

## Scoring

Base points by difficulty: easy 100, medium 150, hard 200. Score = base × fraction.

| Type | Fraction |
|---|---|
| mc, tf, type | 1 if correct, else 0 |
| estimate | 1 if within 2 % of the slider range from the answer, then linear down to 0 at 25 % of the range away |
| order | share of items in the correct position |
| match | share of correct pairs |

An answer counts as "correct" (for accuracy, mistakes, duel tally) when fraction ≥ 0.999,
except estimate, which counts as correct at fraction ≥ 0.8. Points are rounded to integers.

## Fact-checking (builder's call)

Fact-check subagents verify each question with web search and record one source URL per
question in a `source` field (kept in the data, not shown in the UI). Questions that can't
be verified are rewritten or dropped. Minimums after drops: 28 per country topic, 20 per
other topic, at least 2 of each type per country topic; refill rounds until met. The owner
can spot-check, but launch doesn't wait on a manual review.

## Stats (builder's call)

- **Best per topic** = best percentage of maximum points in a finished **solo** round
  (any length ≥ 5), plus the raw score and length of that round.
- **Accuracy per topic** counts every question answered in solo, Daily and Review
  rounds, attributed to the question's own topic. Duel rounds do not count toward stats
  and do not add mistakes (two players share one phone).
- Storage is one versioned JSON blob (`mp.progress.v1`) so it can be migrated later.

## Approaches considered

1. **Static web app, separate files, no build step** — `index.html` + ES modules for logic,
   UI and data; pure logic tested with Node's built-in test runner; served as-is by GitHub
   Pages. *Chosen by the owner.* Keeps Lift's simplicity and allows real TDD.
2. **Single `index.html`** exactly like Lift — simplest deploy, but logic is hard to test and
   the file gets huge with ~240 questions. Rejected.
3. **React/Vite with a build** — more tooling, needs a build pipeline and npm installs,
   no benefit for an app this size. Rejected.

## Architecture (builder's call within approach 1)

```
index.html                 shell, iOS meta tags (as Lift), loads js/app.js (type=module)
manifest.webmanifest       name "Maple & Paprika", standalone, icons
sw.js                      cache-first, versioned CACHE, precaches all files
css/styles.css
icons/logo.svg, icon-180.png, icon-512.png
js/core/                   pure, DOM-free, unit-tested
  rng.js                   seeded PRNG + shuffle
  text.js                  normalize + fuzzy compare for typed answers
  scoring.js               fraction + points per type
  validate.js              question schema validation
  select.js                pick questions (topic, count, daily seed, mistakes)
  game.js                  solo/duel state machine (pure reducer-style)
  progress.js              bests, accuracy, streak, mistakes over an injected storage
js/data/questions/*.js     one file per topic, default-export arrays; index.js combines
js/ui/                     DOM rendering: screens + one renderer per question type
js/app.js                  wires UI ↔ core ↔ localStorage
tests/unit/*.test.js       node --test
tests/e2e/*.spec.mjs       Playwright (installed globally) on an iPhone viewport
```

Testing: TDD (red → green) for everything in `js/core`; a bank test runs the validator on
all questions; Playwright smoke tests play a full solo round and a full duel round through
every question type at iPhone 15 viewport and check no console errors.

Development uses subagents: one per core module / UI chunk (implement with TDD), separate
subagents to write question batches per topic, and a separate fact-check subagent per batch
that has not seen the writing.

## Look and feel

Warm, modern, app-like. Off-white cream background, deep ink text, maple red and paprika
orange as accents, a forest green for "correct". Rounded cards with soft shadows, one bold
display font (Google Fonts, cached offline as in Lift) plus the system font for body text.
Topic tiles with a small illustrated emblem each (flags drawn in SVG for the four
countries). Answer feedback: correct option turns green with a short pop, wrong turns red
with a shake; progress bar on top of the quiz screen. Respects `prefers-reduced-motion`.
Light theme only.

## Non-goals

- No accounts, no server, no online multiplayer, no leaderboards across devices.
- No timer per question (friends-and-family pace; may come later).
- No German UI.
- No photos or copyrighted images.

## Anti-goals

- Wrong facts. A confidently wrong "correct answer" is the worst failure.
- Duel mode leaking Player A's answer to Player B before B has answered.
- Feeling like a website instead of an app on iPhone (browser bars, zooming, tiny targets).

## Constraints

- Hosting: GitHub Pages from `main` branch root of `stone-pine/Maple-Paprika`.
  The owner enables Pages (Settings → Pages). A private repo needs GitHub Pro for Pages;
  otherwise the repo is made public.
- No npm installs in the build environment; only Node built-ins and the globally installed
  Playwright/sharp for tests and icon generation. The shipped app has no dependencies
  except the web font.

## Left to the builder

Exact visual details, animations, file split within `js/ui`, the PRNG algorithm, the
typo tolerance (suggest Damerau-Levenshtein ≤ 1 for answers ≤ 6 chars, ≤ 2 above).
