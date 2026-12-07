# Maple & Paprika

An English trivia game for iPhone, built as a small installable web app (PWA). It is plain static
HTML, CSS and vanilla ES modules: no build step, no runtime dependencies (only the Google web font).
It works offline once loaded and keeps your progress on the phone.

**Play:** https://stone-pine.github.io/Maple-Paprika/

## Install on iPhone

1. Open the play link in **Safari**.
2. Tap **Share**.
3. Choose **Add to Home Screen**, then **Add**.

It then opens full screen like an app and works without a connection.

## Install on Android

1. Open the play link in **Chrome**.
2. Tap the **⋮** menu.
3. Choose **Install app** (or **Add to Home screen**), then confirm.

The Back button works as expected: during a round it asks whether to leave, elsewhere it goes home.

The app is available in English and German: switch the language with the buttons on the home screen.

## Modes

- **Solo**: pick a topic (or Mixed) and 5 to 30 questions, in steps of 5.
- **Duel**: two players share one phone. Each answers every question in turn behind a hand-off
  screen, so the second player never sees the first player's answer. Most points wins. Duels do
  not count towards stats or mistakes.
- **Daily challenge**: 7 mixed questions, the same for everyone on a given day, one go per day, with a streak.
- **Review mistakes**: replays the questions you got wrong; a correct answer removes a question from the list.
- **Stats**: best score per topic, accuracy and daily streak. Progress is stored in `localStorage`
  (key `mp.progress.v1`); if storage is unavailable the app still works from memory.

Topics: Canada, Germany, Croatia, Hungary, World & Geography, Science & Nature, History, Food & Culture.
Question types: multiple choice, true/false, estimate (slider), put in order, match pairs, type the answer.
Points: easy 100, medium 150, hard 200.

## Run it locally

Serve the folder with any static server (service workers need `http://localhost` or HTTPS):

```sh
python3 -m http.server 8000   # then open http://localhost:8000/
```

Add `?seed=1` to the URL to make the questions and shuffles deterministic.

## Tests

```sh
npm test            # unit tests (node:test), including validation of every question in the bank
npm run test:e2e    # end-to-end tests in headless Chrome, iPhone 15 viewport
```

The e2e tests use Playwright, loaded from `/opt/npm-tools/node_modules/playwright` (it is not a
dependency of this project). Adjust the path in `tests/e2e/helpers.mjs` if Playwright lives elsewhere.
Google Fonts requests are blocked in the tests; the app falls back to a system font.

## Add questions

Questions live in `js/data/questions/<topic>.js`, one file per topic, each exporting an array.
IDs are the topic prefix plus a three-digit number (`ca-001`, `de-012`, `hr-007`, `hu-003`,
`wo-`, `sc-`, `hi-`, `fo-`), unique across the bank.

Every question has `id`, `topic`, `difficulty` (`easy` | `medium` | `hard`), `type`, `prompt`,
`explanation` and `source` (an `https://` link), plus fields for its type:

| type | extra fields |
| --- | --- |
| `mc` | `options` (4 unique strings), `answer` (index 0-3) |
| `tf` | `answer` (boolean) |
| `estimate` | `answer`, `min`, `max`, `step` (numbers; `min <= answer <= max`), optional `unit` |
| `order` | `items` (3-5 strings in the correct order), `orderLabel` |
| `match` | `pairs` (3-4 `[left, right]` pairs) |
| `type` | `answers` (list of accepted strings) |

Run `npm test`: it validates every question (schema, ID prefix, duplicates) and fails with the
question ID if something is wrong.

**Fact-check rule:** every fact must be checked against a reliable source before it goes in. Put that
source in `source`, and write an `explanation` that states the fact correctly. When in doubt, leave the question out.

## Using it on iPhone

iOS keeps Home Screen app storage separate from Safari, so progress made in a Safari tab does not
carry over to the installed app. Offline play works after the first launch from the Home Screen
while online (that launch caches the app files).

## Release

Installed phones keep the cached copy until the service worker changes. **Bump `CACHE` in `sw.js`
on every release** (for example `maple-paprika-v4` to `maple-paprika-v5`), and list any new file in
its `FILES` array (a unit test fails if a file under `js/` is missing). The site is deployed from the
`main` branch (root) with GitHub Pages.
