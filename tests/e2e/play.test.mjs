// End-to-end tests: the real app in headless Chrome with an iPhone 15 viewport and touch.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, tid, selectTopics, BANK, DE, byId, localizeQuestion, currentQuestion, answerSolo, answerDuel, startRound, freshProblems } from './helpers.mjs';

let env;
before(async () => { env = await launch(); });
after(async () => { await env.close(); });

async function fresh() { return env.newPage(); }

const bodyText = (page) => page.evaluate(() => document.body.innerText);
const nextOrResults = async (page, last) => {
  await tid(page, 'next').click();
  if (last) await tid(page, 'final-score').waitFor();
  else await tid(page, 'answer-view').waitFor();
};

test('solo: Canada, 5 questions, seed 1, every type answered through its controls', async () => {
  const { context, page, errors } = await fresh();
  try {
    await startRound(page, env.base, { topic: 'canada', count: 5, seed: 1 });
    for (let i = 1; i <= 5; i++) {
      assert.equal((await tid(page, 'question-count').textContent()).replace(/\s/g, ''), `${i}/5`);
      const { q } = await answerSolo(page, i % 2 === 1);
      assert.equal(q.topic, 'canada');
      assert.ok(await tid(page, 'explanation').isVisible(), `explanation visible after question ${i}`);
      assert.equal((await tid(page, 'explanation').textContent()).trim(), q.explanation);
      await nextOrResults(page, i === 5);
    }
    assert.match((await tid(page, 'final-score').textContent()).replace(/\D/g, ''), /^\d+$/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

for (const type of ['mc', 'tf', 'estimate', 'order', 'match', 'type']) {
  test(`question type ${type}: a correct answer shows correct feedback`, async () => {
    const { context, page, errors } = await fresh();
    try {
      let found = false;
      for (const seed of [1, 2, 3, 4, 5]) {
        await startRound(page, env.base, { count: 30, seed });
        for (let i = 1; i <= 30 && !found; i++) {
          const q = await currentQuestion(page);
          assert.equal(await tid(page, 'answer-view').getAttribute('data-type'), q.type);
          const { correct } = await answerSolo(page, true);
          assert.equal(correct, true, `${q.id} (${q.type}) answered correctly should be correct`);
          if (q.type === type) found = true;
          else if (i < 30) await nextOrResults(page, false);
        }
        if (found) break;
      }
      assert.ok(found, `no ${type} question in seeded mixed rounds`);
      assert.equal(await tid(page, 'feedback').getAttribute('data-correct'), 'true');
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
}

test('duel: the second player never sees the first player\'s answer; the starter alternates', async () => {
  const { context, page, errors } = await fresh();
  try {
    const seen = new Set();
    await startRound(page, env.base, { mode: 'duel', count: 30, seed: 1, names: ['Ana', 'Ben'] });
    for (let i = 1; i <= 30; i++) {
      const [first, second] = i % 2 === 1 ? ['Ana', 'Ben'] : ['Ben', 'Ana'];
      if (i === 1) {
        assert.equal(await page.locator('.handoff-title').textContent(), 'Ana, your turn');
        assert.match(await page.locator('.handoff-lead').textContent(), /Hand the phone to Ana\. Ben, no peeking\./);
        await tid(page, 'handoff-go').click();
      }
      // After a reveal the next starter goes straight to their question: no handoff screen.
      await tid(page, 'answer-view').waitFor();
      assert.equal(await tid(page, 'handoff').count(), 0, `q${i}: no handoff before the starter`);
      assert.equal((await page.locator('.player-pill').textContent()).slice(1), first, `q${i}: ${first} starts`);
      const q0 = await currentQuestion(page);
      assert.deepEqual(await freshProblems(page, q0), [], `q${i}: ${first}'s view is freshly mounted`);
      // Ana is right on even questions, wrong on odd ones; Ben is always right.
      const q = await answerDuel(page, first === 'Ben' || i % 2 === 0);
      seen.add(q.type);

      await tid(page, 'handoff').waitFor();
      assert.equal(await page.locator('.handoff-title').textContent(), `${second}, your turn`);
      assert.match(await page.locator('.handoff-lead').textContent(), new RegExp(`${first} has answered\\. Pass the phone to ${second}\\.`));
      const handoffText = await bodyText(page);
      assert.ok(!handoffText.includes(q.prompt), 'handoff screen must not show the question');
      assert.equal(await tid(page, 'answer-view').count(), 0);

      await tid(page, 'handoff-go').click();
      await tid(page, 'answer-view').waitFor();
      assert.equal((await page.locator('.player-pill').textContent()).slice(1), second);
      assert.deepEqual(await freshProblems(page, q), [], `${second} sees no trace of ${first}'s response (${q.type})`);
      await answerDuel(page, second === 'Ben' || i % 2 === 0);

      await tid(page, 'reveal').waitFor();
      const reveal = await tid(page, 'reveal').textContent();
      assert.match(reveal, /Ana/);
      assert.match(reveal, /Ben/);
      // Reveal rows stay in player order, whoever answered first.
      assert.match(await tid(page, 'reveal-player-0').textContent(), /Ana/);
      assert.match(await tid(page, 'reveal-player-1').textContent(), /Ben/);
      if (i < 30) assert.match(await tid(page, 'next').textContent(), new RegExp(`Next: ${i % 2 === 1 ? 'Ben' : 'Ana'} starts`));
      await tid(page, 'next').click();
    }
    assert.deepEqual([...seen].sort(), ['estimate', 'match', 'mc', 'order', 'tf', 'type'], 'privacy checked on every question type');
    await tid(page, 'winner').waitFor();
    assert.equal(await tid(page, 'winner').getAttribute('data-winner'), 'Ben', 'Ben answered everything right');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('duel does not touch stats or mistakes', async () => {
  const { context, page } = await fresh();
  try {
    await startRound(page, env.base, { mode: 'duel', count: 5, seed: 3, names: ['Ana', 'Ben'] });
    for (let i = 1; i <= 5; i++) {
      if (i === 1) { await tid(page, 'handoff-go').click(); }
      await tid(page, 'answer-view').waitFor();
      await answerDuel(page, false);
      await tid(page, 'handoff-go').click(); await tid(page, 'answer-view').waitFor();
      await answerDuel(page, false);
      await tid(page, 'reveal').waitFor();
      await tid(page, 'next').click();
    }
    await tid(page, 'winner').waitFor();
    await tid(page, 'home').click();
    assert.equal(await tid(page, 'review-count').textContent(), '0');
    assert.ok(await tid(page, 'mode-review').isDisabled());
  } finally { await context.close(); }
});

test('daily: play 7, tile shows today\'s score and cannot be started again; stats show a best % after solo', async () => {
  const { context, page, errors } = await fresh();
  try {
    await page.goto(`${env.base}?seed=1`);
    assert.ok(await tid(page, 'mode-daily').isEnabled());
    await tid(page, 'mode-daily').click();
    for (let i = 1; i <= 7; i++) {
      await tid(page, 'answer-view').waitFor();
      assert.equal((await tid(page, 'question-count').textContent()).replace(/\s/g, ''), `${i}/7`);
      await answerSolo(page, true);
      await nextOrResults(page, i === 7);
    }
    // The score counts up on the results screen: wait until it settles.
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-testid="final-score"]');
      const now = el.textContent;
      const settled = el.dataset.prev === now;
      el.dataset.prev = now;
      return settled;
    }, null, { polling: 300 });
    const score = Number((await tid(page, 'final-score').textContent()).replace(/\D/g, ''));
    assert.ok(score > 0);
    await tid(page, 'home').click();
    assert.equal(Number((await tid(page, 'daily-score').textContent()).replace(/\D/g, '')), score);
    assert.ok(await tid(page, 'mode-daily').isDisabled(), 'daily is not startable twice');

    // Stats: a solo round gives a best % for its topic.
    await tid(page, 'mode-solo').click();
    await selectTopics(page, ['canada']);
    await tid(page, 'count-5').click();
    await tid(page, 'start').click();
    for (let i = 1; i <= 5; i++) {
      await tid(page, 'answer-view').waitFor();
      await answerSolo(page, true);
      await nextOrResults(page, i === 5);
    }
    await tid(page, 'home').click();
    await tid(page, 'stats').click();
    assert.match(await tid(page, 'best-canada').textContent(), /^\d+%$/);
    assert.equal(await tid(page, 'best-germany').textContent(), '–');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('review: a wrong answer shows up, replaying it right clears it and disables Review', async () => {
  const { context, page, errors } = await fresh();
  try {
    await startRound(page, env.base, { topic: 'canada', count: 5, seed: 1 });
    for (let i = 1; i <= 5; i++) {
      await answerSolo(page, i !== 1);
      await nextOrResults(page, i === 5);
    }
    await tid(page, 'home').click();
    assert.equal(await tid(page, 'review-count').textContent(), '1');
    assert.ok(await tid(page, 'mode-review').isEnabled());

    await tid(page, 'mode-review').click();
    await tid(page, 'answer-view').waitFor();
    assert.equal((await tid(page, 'question-count').textContent()).replace(/\s/g, ''), '1/1');
    const { correct } = await answerSolo(page, true);
    assert.equal(correct, true);
    await nextOrResults(page, true);
    await tid(page, 'home').click();
    assert.equal(await tid(page, 'review-count').textContent(), '0');
    assert.ok(await tid(page, 'mode-review').isDisabled());
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('app survives unavailable localStorage', async () => {
  const { context, page, errors } = await fresh();
  try {
    await context.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });
    });
    await startRound(page, env.base, { topic: 'canada', count: 5, seed: 1 });
    await answerSolo(page, true);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('bank is large enough for the tests above', () => {
  assert.ok(BANK.filter((q) => q.topic === 'canada').length >= 5);
});

test('multi-topic: Canada + Food gives only those questions, toggles behave, no best is stored', async () => {
  const { context, page, errors } = await fresh();
  try {
    await page.goto(`${env.base}?seed=1`);
    await tid(page, 'mode-solo').click();
    const pressed = async (id) => (await tid(page, `topic-${id}`).getAttribute('aria-pressed')) === 'true';
    assert.ok(await pressed('mixed') && await pressed('germany'), 'every topic starts selected');
    assert.match(await page.locator('.setup-summary').textContent(), /from all topics/);
    // "All topics" while all are selected reduces to the first topic; the last topic cannot be removed.
    await tid(page, 'topic-mixed').click();
    assert.ok(await pressed('canada') && !(await pressed('mixed')) && !(await pressed('germany')));
    await tid(page, 'topic-canada').click();
    assert.ok(await pressed('canada'), 'never zero topics');
    await tid(page, 'topic-food').click();
    assert.match(await page.locator('.setup-summary').textContent(), /from Canada, Food/);
    await tid(page, 'topic-hungary').click();
    assert.match(await page.locator('.setup-summary').textContent(), /from 3 topics/);
    await tid(page, 'topic-hungary').click();
    await tid(page, 'topic-mixed').click();
    assert.ok(await pressed('mixed'), 'All topics selects everything when not all are selected');
    // With everything selected, tapping one topic tile selects only that topic.
    await tid(page, 'topic-food').click();
    assert.ok(await pressed('food') && !(await pressed('canada')) && !(await pressed('mixed')), 'one tap picks just that topic');
    assert.match(await page.locator('.setup-summary').textContent(), /from Food/);
    await tid(page, 'topic-food').click();
    assert.ok(await pressed('food'), 'still never zero topics');
    await selectTopics(page, ['canada', 'food']);
    await tid(page, 'count-5').click();
    await tid(page, 'start').click();
    for (let i = 1; i <= 5; i++) {
      await tid(page, 'answer-view').waitFor();
      const { q } = await answerSolo(page, true);
      assert.match(q.id, /^(ca|fo)-/);
      await nextOrResults(page, i === 5);
    }
    await tid(page, 'home').click();
    await tid(page, 'stats').click();
    assert.equal(await tid(page, 'best-canada').textContent(), '–');
    assert.equal(await tid(page, 'best-food').textContent(), '–');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('language: DE switch translates the UI and persists; questions show the German overlay (English where there is none)', async () => {
  const { context, page, errors } = await fresh();
  try {
    await page.goto(`${env.base}?seed=1`);
    const htmlLang = () => page.evaluate(() => document.documentElement.lang);
    assert.equal(await htmlLang(), 'en', 'en-US browser starts in English');
    assert.equal(await tid(page, 'lang-en').getAttribute('aria-pressed'), 'true');
    assert.match(await tid(page, 'mode-duel').textContent(), /Duel/);

    await tid(page, 'lang-de').click();
    assert.equal(await tid(page, 'lang-de').getAttribute('aria-pressed'), 'true');
    assert.equal(await tid(page, 'lang-en').getAttribute('aria-pressed'), 'false');
    assert.match(await tid(page, 'mode-duel').textContent(), /Duell/);
    assert.match(await tid(page, 'mode-daily').textContent(), /Tagesquiz/);
    assert.equal(await htmlLang(), 'de');

    await page.reload();
    assert.match(await tid(page, 'mode-duel').textContent(), /Duell/, 'German survives a reload');
    assert.equal(await htmlLang(), 'de');
    assert.equal(await page.evaluate(() => localStorage.getItem('mp.lang')), 'de');

    await tid(page, 'mode-solo').click();
    assert.equal(await tid(page, 'start').textContent(), 'Runde starten');
    await selectTopics(page, ['canada']);
    assert.match(await page.locator('.setup-summary').textContent(), /Fragen aus Kanada/);
    await tid(page, 'count-5').click();
    await tid(page, 'start').click();
    for (let i = 1; i <= 5; i++) {
      await tid(page, 'answer-view').waitFor();
      const id = await tid(page, 'answer-view').getAttribute('data-qid');
      const de = localizeQuestion(byId.get(id), 'de', DE); // German text, or English where the overlay has no entry
      assert.equal(await page.locator('.prompt').textContent(), de.prompt, `${id}: prompt from the German bank`);
      if (de.type === 'mc') assert.equal(await tid(page, 'option-0').locator('.option-text').textContent(), de.options[0]);
      if (de.type === 'order') assert.deepEqual(await page.locator('[data-testid^="order-item-"]').evaluateAll((els) => els.map((e) => e.dataset.value)).then((v) => v.sort()), de.items.slice().sort());
      if (de.type === 'match') assert.deepEqual(await page.locator('[data-testid^="match-left-"]').evaluateAll((els) => els.map((e) => e.dataset.value)), de.pairs.map(([l]) => l));
      const { q, correct } = await answerSolo(page, true); // the helper answers from the localized question
      assert.equal(q.prompt, de.prompt);
      assert.equal(correct, true, `${id} (${de.type}) answered with the German answer`);
      assert.match(await tid(page, 'feedback').textContent(), /Richtig!|Knapp dran/);
      assert.equal((await tid(page, 'explanation').textContent()).trim(), de.explanation);
      await nextOrResults(page, i === 5);
    }
    assert.match(await page.locator('.results .title').textContent(), /Runde geschafft/);
    await tid(page, 'home').click();
    await tid(page, 'lang-en').click();
    assert.match(await tid(page, 'mode-duel').textContent(), /Duel/);
    assert.doesNotMatch(await tid(page, 'mode-duel').textContent(), /Duell/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('language: a German browser starts in German', async () => {
  const context = await env.browser.newContext({ locale: 'de-DE', viewport: { width: 393, height: 852 } });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  try {
    const page = await context.newPage();
    await page.goto(`${env.base}?seed=1`);
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'de');
    assert.equal(await tid(page, 'lang-de').getAttribute('aria-pressed'), 'true');
    assert.match(await tid(page, 'mode-duel').textContent(), /Duell/);
  } finally { await context.close(); }
});
