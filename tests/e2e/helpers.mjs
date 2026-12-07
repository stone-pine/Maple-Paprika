// Shared helpers for the e2e tests: browser launch (iPhone 15 viewport), the question bank,
// and a driver that answers any question type from the UI.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { BANK, DE } = await import(fileURLToPath(new URL('../../js/data/index.js', import.meta.url)));
const { localizeQuestion } = await import(fileURLToPath(new URL('../../js/data/localize.js', import.meta.url)));

export { BANK, DE, localizeQuestion };
export const byId = new Map(BANK.map((q) => [q.id, q]));

export async function launch({ serviceWorkers = 'block' } = {}) {
  const server = await startServer();
  const browser = await chromium.launch();
  return {
    server,
    browser,
    base: server.url,
    async close() { await browser.close(); await server.close(); },
    // A fresh iPhone-sized context + page with error collection. Web fonts are blocked (sandbox
    // has no network to Google Fonts) and are not counted as app errors.
    async newPage() {
      const context = await browser.newContext({
        viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers,
      });
      await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => {
        if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|ERR_FAILED/.test(m.text() + (m.location()?.url || ''))) errors.push(m.text());
      });
      return { context, page, errors };
    },
  };
}

export const tid = (page, id) => page.locator(`[data-testid="${id}"]`);

// The question on screen as the app sees it: the bank question localized for the page's
// language (<html lang>), exactly as app.start does, so answers use the text on screen.
export async function currentQuestion(page) {
  const q = byId.get(await tid(page, 'answer-view').getAttribute('data-qid'));
  const lang = await page.evaluate(() => document.documentElement.lang);
  return localizeQuestion(q, lang, DE);
}

// Fill in an answer for q without submitting. `right` picks the correct answer, else a wrong one.
// Returns the locator to press to submit (or, for mc/tf, the option that submits on tap).
export async function prepare(page, q, right = true) {
  switch (q.type) {
    case 'mc':
      return tid(page, `option-${right ? q.answer : (q.answer + 1) % 4}`);
    case 'tf':
      return tid(page, (right ? q.answer : !q.answer) ? 'tf-true' : 'tf-false');
    case 'estimate': {
      const v = right ? q.answer : (q.answer - q.min > q.max - q.answer ? q.min : q.max);
      await tid(page, 'estimate-slider').evaluate((el, n) => { el.value = String(n); el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
      return tid(page, 'submit');
    }
    case 'type':
      await tid(page, 'type-input').fill(right ? q.answers[0] : 'zzz qqq');
      return tid(page, 'submit');
    case 'order': {
      // Selection-sort the list into the target order with the up buttons; for a wrong answer
      // leave it shuffled-then-reverse-ish by swapping the first two of the correct order.
      const target = right ? q.items.slice() : [q.items[1], q.items[0], ...q.items.slice(2)].reverse();
      for (let i = 0; i < target.length; i++) {
        const cur = await page.locator('[data-testid^="order-item-"]').evaluateAll((els) => els.map((e) => e.dataset.value));
        let from = cur.indexOf(target[i]);
        while (from > i) {
          await tid(page, `order-up-${from}`).click();
          from -= 1;
        }
      }
      return tid(page, 'submit');
    }
    case 'match': {
      const pairs = right ? q.pairs : q.pairs.map(([l], i) => [l, q.pairs[(i + 1) % q.pairs.length][1]]);
      for (const [l, r] of pairs) {
        await page.locator(`[data-testid^="match-left"][data-value="${l}"]`).click();
        await page.locator(`[data-testid^="match-right"][data-value="${r}"]`).click();
      }
      return tid(page, 'submit');
    }
    default: throw new Error(`unknown type ${q.type}`);
  }
}

// Answer the question on screen (solo): returns { q, correct } from the feedback element.
export async function answerSolo(page, right = true) {
  const q = await currentQuestion(page);
  await (await prepare(page, q, right)).click();
  await tid(page, 'feedback').waitFor();
  return { q, correct: (await tid(page, 'feedback').getAttribute('data-correct')) === 'true' };
}

// Duel answer for whichever player is up: prepare + submit, no feedback is shown.
export async function answerDuel(page, right = true) {
  const q = await currentQuestion(page);
  await (await prepare(page, q, right)).click();
  return q;
}

// Topic tiles are toggles; with every topic selected, tapping one tile selects only that topic.
// Narrow the selection to exactly `topics` (an array of ids; 'mixed' or omitted keeps all).
export async function selectTopics(page, topics) {
  if (!topics || topics === 'mixed') return;
  const pressed = async (id) => (await tid(page, `topic-${id}`).getAttribute('aria-pressed')) === 'true';
  if (!(await pressed('mixed'))) await tid(page, 'topic-mixed').click(); // normalise to "all selected"
  await tid(page, `topic-${topics[0]}`).click(); // all selected -> only this topic
  for (const id of topics.slice(1)) if (!(await pressed(id))) await tid(page, `topic-${id}`).click();
}

export async function startRound(page, base, { mode = 'solo', topic = 'mixed', topics, count = 5, seed = 1, names } = {}) {
  await page.goto(`${base}?seed=${seed}`);
  await tid(page, `mode-${mode}`).click();
  if (names) { await tid(page, 'name-a').fill(names[0]); await tid(page, 'name-b').fill(names[1]); }
  await selectTopics(page, topics ?? (topic === 'mixed' ? null : [topic]));
  await tid(page, `count-${count}`).click();
  await tid(page, 'start').click();
  await tid(page, mode === 'duel' ? 'handoff' : 'answer-view').waitFor();
}

// Everything that would reveal a previous answer or result on the answer view now on screen.
// Returns a list of problems (empty = the view is pristine). Used for Player B's view in a duel
// and for the "not auto-submitted" check.
export async function freshProblems(page, q) {
  const problems = await page.evaluate(() => {
    const out = [];
    const v = document.querySelector('[data-testid="answer-view"]');
    if (!v) return ['no answer view'];
    const marks = '.selected, .correct, .wrong, .paired, .mark, .is-right, .is-wrong, .is-close';
    const n = v.querySelectorAll(marks).length + (v.matches(marks) ? 1 : 0);
    if (n) out.push(`${n} element(s) with a selected/result class`);
    if (document.querySelector('[data-testid="explanation"], .explanation, [data-testid="feedback"], .result')) out.push('feedback or explanation in the DOM');
    if (v.querySelector('[aria-pressed="true"]')) out.push('aria-pressed=true');
    const input = v.querySelector('[data-testid="type-input"]');
    if (input && (input.value !== '' || input.disabled)) out.push(`type input carries "${input.value}" / disabled=${input.disabled}`);
    if (v.querySelector('[data-testid="estimate-slider"]:disabled')) out.push('estimate slider locked');
    if (v.querySelector('[data-testid^="order-item-"]') && !v.querySelector('.order-btn:not(:disabled)')) out.push('order view locked');
    return out;
  });
  if (q.type === 'estimate') {
    const dp = String(q.step).includes('.') ? String(q.step).length - String(q.step).indexOf('.') - 1 : 0;
    const mid = Number(Math.min(q.max, Math.max(q.min, Math.round(((q.min + q.max) / 2 - q.min) / q.step) * q.step + q.min)).toFixed(dp));
    const val = Number(await tid(page, 'estimate-slider').inputValue());
    if (val !== mid) problems.push(`estimate slider at ${val}, default is ${mid}`);
  }
  return problems;
}
