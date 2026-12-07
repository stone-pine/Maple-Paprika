// Taps land where controls are drawn: no viewport-fixed layers (iOS 26 hit-tests them with a stale
// visual-viewport offset after the keyboard closed), a viewport reset, and own-screen scrolling.
// Every test runs in an iPhone-sized context and in a Pixel 7 context.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { launch, tid, currentQuestion, answerSolo, prepare, startRound } from './helpers.mjs';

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

const KINDS = [['iPhone', () => env.newPage()], ['Pixel 7', pixel]];
function each(name, fn) {
  for (const [kind, make] of KINDS) {
    test(`${name} (${kind})`, async () => {
      const { context, page, errors } = await make();
      try { await fn(page); assert.deepEqual(errors, []); } finally { await context.close(); }
    });
  }
}

const SPACER = 'body::after{content:"";display:block;height:2000px}';
const idle = (page) => page.waitForFunction(() => !document.querySelector('.settling'));
const scrollY = (page) => page.evaluate(() => window.scrollY);

async function fixedLayers(page) {
  return page.evaluate(() => [...document.body.querySelectorAll('*')]
    .filter((el) => getComputedStyle(el).position === 'fixed')
    .map((el) => `${el.tagName.toLowerCase()}.${el.className}`));
}

// Controls whose centre or a point 6px inside the top/bottom edge is covered by something else.
async function hitProblems(page, label, scope = 'body') {
  await idle(page);
  return page.evaluate(([where, within]) => {
    const out = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const inside = (p) => p.x >= 0 && p.y >= 0 && p.x <= vw && p.y <= vh;
    const controls = [...document.querySelector(within).querySelectorAll('button, input, .topic-tile, .option')];
    for (const el of controls) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width < 10 || r.height < 10 || cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
      const screen = el.closest('.screen');
      const footer = screen && screen.querySelector('.footer');
      if (footer && !footer.contains(el)) {
        const f = footer.getBoundingClientRect();
        if (r.bottom > f.top && r.top < f.bottom && r.right > f.left && r.left < f.right) continue; // under the sticky footer
      }
      const x = r.left + r.width / 2;
      for (const [name, y] of [['centre', r.top + r.height / 2], ['top', r.top + 6], ['bottom', r.bottom - 6]]) {
        if (!inside({ x, y })) continue;
        const hit = document.elementFromPoint(x, y);
        if (!hit || !(el === hit || el.contains(hit))) {
          out.push(`${where}: ${el.tagName.toLowerCase()}[${el.dataset.testid || el.className}] ${name} hit ${hit ? hit.tagName.toLowerCase() + '.' + hit.className : 'nothing'}`);
        }
      }
    }
    return out;
  }, [label, scope]);
}

async function nextQuestion(page) {
  await tid(page, 'next').click();
  await tid(page, 'answer-view').waitFor();
}

each('no app layer is positioned against the viewport', async (page) => {
  await page.goto(`${env.base}?seed=1`);
  await tid(page, 'mode-solo').waitFor();
  assert.deepEqual(await fixedLayers(page), [], 'home');
  await tid(page, 'mode-solo').click();
  await tid(page, 'start').waitFor();
  assert.deepEqual(await fixedLayers(page), [], 'solo setup');
  await tid(page, 'back').click();
  await tid(page, 'mode-duel').click();
  await tid(page, 'name-a').waitFor();
  assert.deepEqual(await fixedLayers(page), [], 'duel setup');
  await tid(page, 'back').click();
  await startRound(page, env.base, { count: 5, seed: 1 });
  assert.deepEqual(await fixedLayers(page), [], 'question');
  await tid(page, 'quit').click();
  await tid(page, 'quit-sheet').waitFor();
  assert.ok(await page.locator('.scrim').count() > 0 && await page.locator('.sheet').count() > 0, 'sheet and scrim exist');
  assert.deepEqual(await fixedLayers(page), [], 'quit sheet');
});

async function duelSetup(page) {
  await page.goto(`${env.base}?seed=1`);
  await page.addStyleTag({ content: SPACER });
  await tid(page, 'mode-duel').click();
  await tid(page, 'name-a').waitFor();
}

each('the page scrolls back to the top when a text field loses focus', async (page) => {
  await duelSetup(page);
  await tid(page, 'name-a').focus();
  await page.evaluate(() => window.scrollTo(0, 300));
  assert.equal(await scrollY(page), 300, 'test setup: the document scrolls');
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForFunction(() => window.scrollY === 0, null, { timeout: 500 });
});

each('focus moving between the two name fields does not reset early', async (page) => {
  await duelSetup(page);
  // 40px, not 300: with the screen in the document flow the browser itself scrolls a focused field
  // that is off-screen into view; the field stays visible here, so only a guard reset could move it.
  await tid(page, 'name-a').focus();
  await page.evaluate(() => window.scrollTo(0, 40));
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.testid), 'name-b', 'Enter moves to name B');
  await page.waitForTimeout(200);
  assert.equal(await scrollY(page), 40);
});

each('the page scrolls back when the visual viewport resizes with no field focused', async (page) => {
  await duelSetup(page);
  await page.evaluate(() => window.scrollTo(0, 300));
  assert.equal(await scrollY(page), 300, 'test setup: the document scrolls');
  await page.evaluate(() => window.visualViewport.dispatchEvent(new Event('resize')));
  await page.waitForFunction(() => window.scrollY === 0, null, { timeout: 500 });
});

each('the reveal card scrolls only its own screen', async (page) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await startRound(page, env.base, { count: 5, seed: 8 }); // seed 8 opens with a type question
  await page.addStyleTag({ content: SPACER });
  assert.equal((await currentQuestion(page)).type, 'type');
  assert.equal(await scrollY(page), 0);
  await answerSolo(page);
  await page.waitForTimeout(800); // smooth scroll settles
  assert.equal(await scrollY(page), 0, 'the document did not scroll');
  const box = await page.evaluate(() => ({
    expl: document.querySelector('[data-testid="explanation"]').getBoundingClientRect().bottom,
    footer: document.querySelector('.screen .footer').getBoundingClientRect().top,
  }));
  assert.ok(box.expl <= box.footer + 1, `explanation bottom ${box.expl} is above the footer top ${box.footer}`);
});

each('every control reacts over its whole face', async (page) => {
  const problems = [];
  const audit = async (label, scope) => problems.push(...await hitProblems(page, label, scope));
  await page.goto(`${env.base}?seed=1`);
  await tid(page, 'mode-solo').waitFor();
  await audit('home');
  await tid(page, 'mode-solo').click();
  await tid(page, 'start').waitFor();
  await audit('solo setup');
  await tid(page, 'back').click();
  await tid(page, 'mode-duel').click();
  await tid(page, 'name-a').waitFor();
  await audit('duel setup');
  await tid(page, 'back').click();

  // First question of seeded rounds: 1 mc, 2 estimate, 4 order, 5 match, 6 tf, 8 type.
  const seen = new Set();
  for (const seed of [1, 2, 4, 5, 6, 8]) {
    await startRound(page, env.base, { count: 5, seed });
    const q = await currentQuestion(page);
    seen.add(q.type);
    await audit(`question ${q.type}`);
    if (seed === 1) {
      await tid(page, 'quit').click();
      await tid(page, 'quit-sheet').waitFor();
      await audit('quit sheet', '.sheet'); // the scrim rightly covers the page behind it
      await tid(page, 'quit-cancel').click();
      await tid(page, 'quit-sheet').waitFor({ state: 'detached' });
      await answerSolo(page);
      await audit('reveal');
    }
  }
  assert.deepEqual([...seen].sort(), ['estimate', 'match', 'mc', 'order', 'tf', 'type'], 'every question type was audited');

  await startRound(page, env.base, { count: 5, seed: 1 });
  for (let i = 0; i < 5; i++) {
    await answerSolo(page);
    await tid(page, 'next').click();
  }
  await tid(page, 'final-score').waitFor();
  await audit('results');
  assert.deepEqual(problems, []);
});

// A tap 6px inside the top edge of a control must act like a tap in its centre.
each('a tap near the top edge of a button acts', async (page) => {
  await page.goto(`${env.base}?seed=1`);
  await tid(page, 'mode-solo').click();
  await tid(page, 'start').waitFor();
  await idle(page);
  const b = await tid(page, 'start').boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + 6);
  await tid(page, 'answer-view').waitFor({ timeout: 2000 });

  // First option of an option question (multiple choice / true-false) answers on tap.
  let q = await currentQuestion(page);
  for (let i = 0; !['mc', 'tf'].includes(q.type); i++) {
    assert.ok(i < 29, 'an option question comes up');
    await answerSolo(page);
    await nextQuestion(page);
    q = await currentQuestion(page);
  }
  await idle(page);
  const o = await page.locator('[data-testid="answer-view"] .option').first().boundingBox();
  await page.touchscreen.tap(o.x + o.width / 2, o.y + 6);
  await tid(page, 'feedback').waitFor({ timeout: 2000 });
});

// iOS ignores a tap on a range track (only dragging the thumb works) but still delivers a click,
// preceded by pointerdown and with detail 1. The app acts on that click only when the platform did nothing.
async function sliderSetup(page) {
  await startRound(page, env.base, { count: 5, seed: 2 }); // seed 2 opens with an estimate question
  const q = await currentQuestion(page);
  assert.equal(q.type, 'estimate');
  await idle(page);
  const slider = tid(page, 'estimate-slider');
  const b = await slider.boundingBox();
  const dp = String(q.step).includes('.') ? String(q.step).length - String(q.step).indexOf('.') - 1 : 0;
  const snapAt = (x) => {
    const f = Math.min(1, Math.max(0, (x - b.x - 16) / (b.width - 32)));
    return Number(Math.min(q.max, Math.max(q.min, Math.round(f * (q.max - q.min) / q.step) * q.step + q.min)).toFixed(dp));
  };
  const value = async () => Number(await slider.inputValue());
  // What iOS sends for a tap the platform ignores: pointerdown, then click.
  const iosTap = (x, detail = 1) => slider.evaluate((el, [cx, d]) => {
    const y = el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2;
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: cx, clientY: y }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: cx, clientY: y, detail: d }));
  }, [x, detail]);
  return { q, slider, b, snapAt, value, iosTap, y: b.y + b.height / 2 };
}

each('a tap on the slider track sets the value under the finger', async (page) => {
  const { slider, b, snapAt, value, iosTap } = await sliderSetup(page);
  const x = b.x + b.width * 0.8;
  const before = await tid(page, 'estimate-value').textContent();
  await iosTap(x);
  assert.equal(await value(), snapAt(x));
  assert.notEqual(await tid(page, 'estimate-value').textContent(), before);

  // Locked: the same kind of tap changes nothing.
  const locked = await value();
  await tid(page, 'submit').click();
  await tid(page, 'feedback').waitFor();
  await iosTap(b.x + b.width * 0.2);
  assert.equal(await value(), locked);
});

each('a real touch tap on the slider track sets the value under the finger', async (page) => {
  const { b, snapAt, value, y } = await sliderSetup(page);
  const x = b.x + b.width * 0.8;
  await page.touchscreen.tap(x, y);
  assert.equal(await value(), snapAt(x));
});

each('a tap on the slider thumb leaves the value alone', async (page) => {
  const { b, value, iosTap } = await sliderSetup(page);
  const start = await value();
  await iosTap(b.x + b.width / 2 + 10); // the thumb starts at the midpoint
  assert.equal(await value(), start);
});

each('a click with detail 0 (keyboard or assistive tech) leaves the value alone', async (page) => {
  const { b, value, iosTap } = await sliderSetup(page);
  const start = await value();
  await iosTap(b.x + b.width * 0.8, 0);
  assert.equal(await value(), start);
});

each('a drag started off-centre keeps its value on release', async (page) => {
  const { b, value, y } = await sliderSetup(page);
  const centre = b.x + b.width / 2;
  await page.mouse.move(centre + 10, y);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.7, y, { steps: 5 });
  const dragged = await value();
  assert.notEqual(dragged, await tid(page, 'estimate-slider').getAttribute('min'));
  await page.mouse.up(); // fires a click at the release point
  assert.equal(await value(), dragged);
});
