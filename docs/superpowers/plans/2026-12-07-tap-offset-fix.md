# Tap-Offset Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On iPhone (and Android) every button, field and slider reacts exactly where it is drawn, also after the on-screen keyboard was open.

**Architecture:** Every page (`.screen`) and the quit sheet (`.scrim`, `.sheet`) are `position: fixed` today. iOS 26 WebKit has a known bug: after the keyboard closes, the visual viewport keeps an offset (`visualViewport.offsetTop`/height not restored). Fixed elements are painted in place, but touches are hit-tested with the stale offset, so the user must tap beside a control (WebKit bugs 254861, 297779, 300523; Apple forum thread 800125). The keyboard opens in this app for typed answers and duel names. Fix at the source: no app layer is positioned against the viewport any more (absolute inside a full-height `#app`, so painting and hit-testing share one coordinate space), and the page scroll is reset to the top whenever a text field loses focus or the visual viewport resizes with no field focused. The reveal card stops using `scrollIntoView` (which can pan the document/visual viewport) and scrolls only its own `.screen`. Separately, iOS range inputs ignore a tap on the track, which makes the estimate slider feel like it needs a pixel-exact hit: a tap (click) on the slider sets the value under the finger.

**Tech Stack:** Vanilla ES modules, no build step, `node --test`, Playwright Chromium from `/opt/npm-tools/node_modules/playwright` (no WebKit in this sandbox, no network).

**Spec:** this header (bug report from the user: "On iPhone some buttons, fields and sliders don't react where they are; you have to tap slightly above. Test on Android too.") plus the root cause above.

## Global Constraints

- Static PWA, vanilla ES modules, no new dependencies, no build step.
- The look must not change: same layout, spacing and animations at 393×852 (iPhone 15) and Pixel 7.
- `npm test` (196 unit tests) and `npm run test:e2e` stay green; new e2e tests run in both an iPhone-sized context (`env.newPage()`) and `devices['Pixel 7']`.
- `sw.js` `CACHE` becomes `'maple-paprika-v6'` (any shipped file changes).
- Commit trailers on every commit:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01Hi6hAn4cQH3aBiKindiJPM`
- Implementers do not dispatch subagents.

## Review Focus

- Sheet over a scrolled quiz: the scrim must still cover the whole visible screen and the sheet sit at the bottom edge.
- Order drag (grip, pointer events) and match taps must still work after the layout change.
- Sticky footer and its fade must still sit at the bottom of each screen.
- Moving focus from name A to name B (Enter = "next") must not cause a visible jump; reset only when no text field keeps focus.
- Slider: a drag must still work; a tap must not fire twice or move the value when the slider is disabled after locking.

---

### Task 1: No viewport-fixed layers, viewport reset, own-screen scrolling

**Files:**
- Modify: `css/styles.css` (`#app`, `.screen`, `.scrim`, `.sheet`)
- Create: `js/ui/viewport.js`
- Modify: `js/app.js` (install the guard once at start-up)
- Modify: `js/ui/screens/quiz.js:107` (replace `card.scrollIntoView`)
- Modify: `sw.js` (CACHE `maple-paprika-v6`, add `js/ui/viewport.js` to FILES)
- Test: `tests/e2e/taps.test.mjs` (new)

**Interfaces:**
- Produces: `installViewportGuard(win = window): void` in `js/ui/viewport.js`. It listens to `focusout` on the document and `resize` on `win.visualViewport` (if present). After a `focusout`, on the next animation frame, if `document.activeElement` is not an `input`/`textarea`, and `win.scrollX || win.scrollY` is non-zero, it calls `win.scrollTo(0, 0)`. Same check on `visualViewport` `resize`.
- Produces: `scrollIntoScreen(el: Element, { smooth: boolean }): void` in `js/ui/viewport.js` — scrolls `el.closest('.screen')` (only that element) the minimum needed to make `el` fully visible (bottom-aligned if it is below the visible area, top-aligned if above); never scrolls the document.

- [ ] **Step 1: Write the failing tests** in `tests/e2e/taps.test.mjs`, each run for both contexts (iPhone `env.newPage()` and Pixel 7, see `tests/e2e/android.test.mjs` for the Pixel 7 setup):
  1. `no app layer is positioned against the viewport`: visit home, solo setup, duel setup, a quiz question, and the quit sheet (open it via the quiz back control); on each, assert that no element in `document.body` has computed `position === 'fixed'`.
  2. `the page scrolls back to the top when a text field loses focus`: make the document scrollable from the test only (`page.addStyleTag({ content: 'body::after{content:"";display:block;height:2000px}' })`), open duel setup, focus `name-a`, `window.scrollTo(0, 300)` (stands in for iOS panning to the field), then blur it (click on a non-input area, or `document.activeElement.blur()`); assert `window.scrollY === 0` (poll up to 500 ms).
  3. `focus moving between the two name fields does not reset early`: same setup, focus `name-a`, scroll to 300, press Enter (focus moves to `name-b`); assert `window.scrollY === 300` after 200 ms.
  4. `the page scrolls back when the visual viewport resizes with no field focused`: spacer, scroll to 300, `visualViewport.dispatchEvent(new Event('resize'))`; assert `scrollY === 0`.
  5. `the reveal card scrolls only its own screen`: spacer added, at scrollY 0, answer a type question on a 375×667 viewport (use `?seed=` and helpers to reach a type question, or answer whatever comes until a reveal) ; after the reveal assert `window.scrollY === 0` and the explanation (`tid explanation`) bottom ≤ the `.screen`'s bottom minus the footer height (visible).
  6. `every control reacts over its whole face`: on home, solo setup, duel setup, each question type reached in a round (option, estimate, order, match, type), the reveal, results and the quit sheet: for each visible `button`, `input`, `.topic-tile`, `.option` whose box is inside the viewport and not under the sticky footer (unless it is in the footer), `document.elementFromPoint` at its centre and at 6 px inside its top and bottom edges (horizontal centre) returns the control or a descendant. Then `page.touchscreen.tap` 6 px inside the top edge of the primary start button on setup and of the first option of an option question, and assert the expected next state.
- [ ] **Step 2: Run** `node --test tests/e2e/taps.test.mjs` — expected FAIL for tests 1, 2, 4 (test 6 is a guard and may already pass; 3 and 5 may pass).
- [ ] **Step 3: Implement.** CSS: `#app { position: relative; height: 100%; }`, `.screen { position: absolute; inset: 0; … }` (rest unchanged), `.scrim { position: absolute; … }`, `.sheet { position: absolute; … }` — the sheet host is `#app`, so they cover exactly the app area. `viewport.js` as in Interfaces; `app.js` calls `installViewportGuard()` once on start-up; `quiz.js` uses `scrollIntoScreen(card, { smooth: !reducedMotion() })` inside the existing `requestAnimationFrame`. Bump `sw.js`.
- [ ] **Step 4: Run** `node --test tests/e2e/taps.test.mjs`, then `npm test && npm run test:e2e` — all PASS.
- [ ] **Step 5: Commit** `fix: taps land where controls are drawn after the iOS keyboard closes`.

### Task 2: A tap on the estimate slider sets the value under the finger

**Files:**
- Modify: `js/ui/types/estimate.js`
- Test: `tests/e2e/taps.test.mjs` (add)

**Interfaces:**
- Consumes: nothing from Task 1 beyond the test file and its context helpers.
- Produces: `valueAt(clientX: number, rect: DOMRect): number` (local to `estimate.js`, exported for a unit test if convenient) — fraction `f = (clientX - rect.left - 16) / (rect.width - 32)` clamped to [0, 1] (the thumb is 32 px wide, its centre runs from 16 px to width − 16 px), value `snap(min + f * (max - min))`.

- [ ] **Step 1: Write the failing test** `a tap on the slider track sets the value under the finger` (iPhone and Pixel 7): reach an estimate question; read the slider's box; dispatch a synthetic `click` (`new MouseEvent('click', { bubbles: true, clientX, clientY })`) at 80 % of the track (the way iOS delivers a track tap: a click, no value change by the platform); assert the slider value equals `snap(min + f*(max-min))` for that x (compute in the test with the same formula and the question's `step`) and the `estimate-value` text changed. Also: after locking (`submit`), the same click does not change the value.
- [ ] **Step 2: Run** — expected FAIL (synthetic click does not move a range input).
- [ ] **Step 3: Implement** an `onClick` on the slider: if not disabled, `set(valueAt(e.clientX, slider.getBoundingClientRect()))`. A real tap in Chromium/Android already moved the value natively; recomputing from the same x yields the same value, so nothing doubles.
- [ ] **Step 4: Run** `npm test && npm run test:e2e` — all PASS.
- [ ] **Step 5: Commit** `fix: tapping the estimate slider track sets the value (iOS)`.
