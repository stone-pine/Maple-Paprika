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

test('going home through the UI does not stack history entries', async () => {
  const { context, page } = await pixel();
  try {
    await page.goto(`${env.base}?seed=1`);
    const before = await page.evaluate(() => history.length);
    for (let i = 0; i < 3; i++) {
      await tid(page, 'mode-solo').click();
      await tid(page, 'start').waitFor();
      await tid(page, 'back').click();
      await tid(page, 'mode-solo').waitFor();
    }
    assert.ok((await page.evaluate(() => history.length)) <= before + 1, 'at most one extra entry');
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
