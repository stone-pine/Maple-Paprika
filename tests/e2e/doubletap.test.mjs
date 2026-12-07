// A double-tap (two taps at the same point) on Next, Submit / option and the handoff button must
// not skip feedback, auto-answer the next question, or skip a handoff / reveal.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, tid, byId, prepare, freshProblems } from './helpers.mjs';

let env;
before(async () => { env = await launch(); });
after(async () => { await env.close(); });

let gapToggle = 0;
async function doubleTap(page, locator) {
  await locator.waitFor({ timeout: 3000 });
  await page.waitForFunction(() => !document.querySelector('.settling'));
  const b = await locator.boundingBox();
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  const gap = [0, 120, 250][gapToggle++ % 3]; // instant, typical and slow double-tap
  await page.touchscreen.tap(x, y);
  if (gap) await page.waitForTimeout(gap);
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(80);
}
const count = (page) => tid(page, 'question-count').textContent().then((t) => t.replace(/\s/g, ''));
const isFresh = async (page) => (await freshProblems(page, await qNow(page))).length === 0;
const qNow = async (page) => byId.get(await tid(page, 'answer-view').getAttribute('data-qid'));

test('solo: double-tap on option/Submit and Next never skips a question or its feedback', async () => {
  const { context, page, errors } = await env.newPage();
  try {
    await page.goto(`${env.base}?seed=7`);
    await tid(page, 'mode-solo').click();
    await tid(page, 'topic-mixed').click();
    await tid(page, 'count-30').click();
    await tid(page, 'start').click();
    for (let i = 1; i <= 30; i++) {
      const q = await qNow(page);
      assert.equal(await count(page), `${i}/30`, `q${i}: index before answering`);
      assert.ok(await isFresh(page), `q${i}: answer view fresh (not auto-submitted by a double-tap on Next)`);
      await doubleTap(page, await prepare(page, q, true));
      assert.equal(await tid(page, 'explanation').count(), 1, `q${i} (${q.type}): feedback shown after double-tap`);
      assert.equal(await count(page), `${i}/30`, `q${i}: still on the same question`);
      await doubleTap(page, tid(page, 'next'));
    }
    assert.equal(await tid(page, 'final-score').count(), 1);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('duel: double-tap on handoff-go, answer and Next never skips a handoff or the reveal', async () => {
  const { context, page, errors } = await env.newPage();
  try {
    await page.goto(`${env.base}?seed=7`);
    await tid(page, 'mode-duel').click();
    await tid(page, 'name-a').fill('Ana');
    await tid(page, 'name-b').fill('Ben');
    await tid(page, 'topic-mixed').click();
    await tid(page, 'count-10').click();
    await tid(page, 'start').click();
    for (let i = 1; i <= 10; i++) {
      const [first, second] = i % 2 === 1 ? ['Ana', 'Ben'] : ['Ben', 'Ana'];
      if (i === 1) {
        assert.equal(await page.locator('.handoff-title').textContent(), 'Ana, your turn', 'Ana\'s opening handoff');
        assert.equal(await page.locator('.handoff-q').textContent(), 'Question 1 of 10');
        await doubleTap(page, tid(page, 'handoff-go'));
      }
      // For q2+ the answer view comes straight from Next: a double-tap there must not auto-answer it.
      assert.ok(await isFresh(page), `q${i}: ${first}'s view fresh (double-tap on ${i === 1 ? 'handoff-go' : 'Next'} did not answer)`);
      assert.equal((await page.locator('.player-pill').textContent()).slice(1), first);
      const q = await qNow(page);
      await doubleTap(page, await prepare(page, q, true));
      assert.equal(await page.locator('.handoff-title').textContent(), `${second}, your turn`, `q${i} (${q.type}): ${second}'s handoff not skipped`);
      await doubleTap(page, tid(page, 'handoff-go'));
      assert.ok(await isFresh(page), `q${i}: ${second}'s view fresh`);
      assert.equal((await page.locator('.player-pill').textContent()).slice(1), second);
      await doubleTap(page, await prepare(page, q, true));
      assert.equal(await tid(page, 'reveal').count(), 1, `q${i}: reveal not skipped`);
      await doubleTap(page, tid(page, 'next'));
    }
    assert.equal(await tid(page, 'winner').count(), 1);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
