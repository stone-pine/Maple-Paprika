// Android: Pixel 7 viewport, hardware/gesture Back button (history navigation).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { launch, tid, currentQuestion, answerSolo, answerDuel, startRound } from './helpers.mjs';

const { devices } = createRequire(import.meta.url)('/opt/npm-tools/node_modules/playwright');

let env;
before(async () => { env = await launch(); });
after(async () => { await env.close(); });

async function pixel() {
  const context = await env.browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return { context, page, errors };
}

test('back from setup returns home and stays in the app', async () => {
  const { context, page, errors } = await pixel();
  try {
    await page.goto(`${env.base}?seed=1`);
    await tid(page, 'mode-solo').click();
    await tid(page, 'start').waitFor();
    await page.goBack();
    await tid(page, 'mode-solo').waitFor();
    assert.equal(await tid(page, 'start').count(), 0);
    assert.ok(page.url().startsWith(env.base), 'still on the app page');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('going home through the UI leaves no extra history entries behind', async () => {
  const { context, page } = await pixel();
  try {
    await page.goto('about:blank');
    await page.goto(`${env.base}?seed=1`);
    for (let i = 0; i < 3; i++) {
      await tid(page, 'mode-solo').click();
      await tid(page, 'start').waitFor();
      await tid(page, 'back').click();
      await tid(page, 'mode-solo').waitFor();
      await tid(page, 'stats').click();
      await tid(page, 'back').click();
      await tid(page, 'mode-solo').waitFor();
    }
    await page.waitForTimeout(300); // let the silent history pops settle
    assert.equal(await page.evaluate(() => history.state?.mp ?? null), null, 'home holds no app entry');
    await page.goBack();
    await page.waitForURL('about:blank');
    assert.equal(page.url(), 'about:blank', 'one Back from home leaves the app');
  } finally { await context.close(); }
});

test('back during the Daily opens the quit sheet and stays in the app', async () => {
  const { context, page } = await pixel();
  try {
    await page.goto(`${env.base}?seed=1`);
    await tid(page, 'mode-daily').click();
    await tid(page, 'answer-view').waitFor();
    await page.goBack();
    await tid(page, 'quit-sheet').waitFor();
    assert.ok(page.url().startsWith(env.base), 'still on the app page');
    assert.ok(await tid(page, 'answer-view').isVisible());
    await tid(page, 'quit-confirm').click();
    await tid(page, 'mode-solo').waitFor();
  } finally { await context.close(); }
});

test('back during Review opens the quit sheet', async () => {
  const { context, page } = await pixel();
  try {
    await context.addInitScript(() => {
      if (!localStorage.getItem('mp.progress.v1')) {
        localStorage.setItem('mp.progress.v1', JSON.stringify({ version: 1, topics: {}, mistakes: ['ca-001', 'ca-002', 'ca-003'], daily: { lastDate: null, streak: 0, scores: {} } }));
      }
    });
    await page.goto(`${env.base}?seed=1`);
    await tid(page, 'mode-review').click();
    await tid(page, 'answer-view').waitFor();
    await page.goBack();
    await tid(page, 'quit-sheet').waitFor();
    assert.ok(page.url().startsWith(env.base), 'still on the app page');
    assert.ok(await tid(page, 'answer-view').isVisible());
  } finally { await context.close(); }
});

test('back on a duel reveal opens the quit sheet', async () => {
  const { context, page } = await pixel();
  try {
    await startRound(page, env.base, { mode: 'duel', topic: 'canada', count: 5, seed: 1, names: ['Ana', 'Ben'] });
    await tid(page, 'handoff-go').click();
    await tid(page, 'answer-view').waitFor();
    await answerDuel(page, true);
    await tid(page, 'handoff').waitFor();
    await tid(page, 'handoff-go').click();
    await tid(page, 'answer-view').waitFor();
    await answerDuel(page, false);
    await tid(page, 'reveal').waitFor();
    await page.goBack();
    await tid(page, 'quit-sheet').waitFor();
    assert.ok(page.url().startsWith(env.base), 'still on the app page');
    assert.ok(await tid(page, 'reveal').isVisible());
  } finally { await context.close(); }
});

test('a reload mid-game leaves no stale history entry: Back from home leaves the app', async () => {
  const { context, page } = await pixel();
  try {
    await page.goto('about:blank');
    await startRound(page, env.base, { topic: 'canada', count: 5, seed: 1 });
    await page.reload();
    await tid(page, 'mode-solo').waitFor();
    await page.waitForTimeout(500); // the stale entry is popped silently on load
    await page.goBack();
    await page.waitForURL('about:blank');
    assert.equal(page.url(), 'about:blank');
  } finally { await context.close(); }
});

test('a reload during setup leaves no stale history entry', async () => {
  const { context, page } = await pixel();
  try {
    await page.goto('about:blank');
    await page.goto(`${env.base}?seed=1`);
    await tid(page, 'mode-solo').click();
    await tid(page, 'start').waitFor();
    await page.reload();
    await tid(page, 'mode-solo').waitFor();
    await page.waitForTimeout(500);
    await page.goBack();
    await page.waitForURL('about:blank');
    assert.equal(page.url(), 'about:blank');
  } finally { await context.close(); }
});

test('Back with a sheet that a re-render removed goes home instead of doing nothing', async () => {
  const { context, page } = await pixel();
  try {
    await page.goto(`${env.base}?seed=1`);
    await tid(page, 'stats').click();
    await tid(page, 'reset').click();
    await tid(page, 'reset-sheet').waitFor();
    // iOS resume: the visible-again refresh re-renders the screen under the open sheet.
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await tid(page, 'reset-sheet').waitFor({ state: 'detached' });
    await page.goBack();
    await tid(page, 'mode-solo').waitFor();
    assert.equal(await tid(page, 'reset').count(), 0, 'left the stats screen');
  } finally { await context.close(); }
});

test('back during a solo round opens the quit sheet; back again closes it', async () => {
  const { context, page } = await pixel();
  try {
    await startRound(page, env.base, { topic: 'canada', count: 5, seed: 1 });
    await page.goBack();
    await tid(page, 'quit-sheet').waitFor();
    assert.ok(await tid(page, 'answer-view').isVisible(), 'question still mounted');
    await page.goBack();
    await tid(page, 'quit-sheet').waitFor({ state: 'detached' });
    assert.equal(await tid(page, 'quit-sheet').count(), 0);
    assert.ok(await tid(page, 'answer-view').isVisible());
    await page.goBack();
    await tid(page, 'quit-sheet').waitFor();
    assert.equal(await tid(page, 'quit-sheet').count(), 1, 'never stacked');
    await tid(page, 'quit-confirm').click();
    await tid(page, 'mode-solo').waitFor();
  } finally { await context.close(); }
});

test('back at a duel handoff opens the quit sheet and the question is not in the DOM', async () => {
  const { context, page } = await pixel();
  try {
    await startRound(page, env.base, { mode: 'duel', topic: 'canada', count: 5, seed: 1, names: ['Ana', 'Ben'] });
    await tid(page, 'handoff-go').click();
    await tid(page, 'answer-view').waitFor();
    const q = await currentQuestion(page);
    await answerDuel(page, true);
    await tid(page, 'handoff').waitFor();
    await page.goBack();
    await tid(page, 'quit-sheet').waitFor();
    assert.equal(await tid(page, 'answer-view').count(), 0);
    assert.ok(!(await page.evaluate(() => document.body.innerText)).includes(q.prompt));
    assert.ok(!(await page.content()).includes(q.prompt.replace(/&/g, '&amp;')));
  } finally { await context.close(); }
});

test('a full solo round of 5 completes with taps on a Pixel 7', async () => {
  const { context, page, errors } = await pixel();
  try {
    await startRound(page, env.base, { topic: 'canada', count: 5, seed: 1 });
    for (let i = 1; i <= 5; i++) {
      await answerSolo(page, true);
      await tid(page, 'next').click();
    }
    await tid(page, 'final-score').waitFor();
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
