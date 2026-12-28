// Optional local run from apps/one-tile with Playwright and system Chromium:
// node tests/browser.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'https://appassets.androidplatform.net';
const assets = path.resolve(__dirname, '../app/src/main/assets');
const sizes = [[320, 568], [360, 640], [390, 844], [412, 915],
  [673, 780], [780, 673], [640, 320], [320, 400], [320, 320]];
const errors = [];

async function openPage(browser, locale, controlled, legacy = true) {
  const page = await browser.newPage({ locale, hasTouch: true, viewport: { width: 390, height: 844 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || !/^\/(index\.html|styles\.css|game\/[a-z0-9/-]+\.(mjs|json))$/i.test(url.pathname)) {
      errors.push(url.href);
      return route.abort();
    }
    const mime = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.json': 'application/json' };
    await route.fulfill({ path: path.join(assets, url.pathname), contentType: mime[path.extname(url.pathname)] });
  });
  if (controlled) {
    const time = Date.UTC(2026, 0, 1);
    await page.clock.install({ time });
    await page.clock.pauseAt(time + 10000);
  }
  await page.goto(origin + '/index.html');
  if (legacy) {
    await page.locator('#r-legacy').evaluate(node => node.click());
    await page.locator('body[data-screen=legacy][data-phase=PREVIEW]').waitFor({state:'attached'});
  }
  assert.deepEqual(errors, []);
  assert.equal(await page.locator('html').getAttribute('lang'), locale.split('-')[0]);
  return page;
}

async function layout(page, selectors) {
  const failures = await page.evaluate(ids => {
    const issues = [];
    const root = document.documentElement;
    if (root.scrollWidth > innerWidth || root.scrollHeight > innerHeight) issues.push('scroll');
    for (const id of ids) {
      const node = document.getElementById(id);
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.left < -0.5 || rect.top < -0.5 ||
          rect.right > innerWidth + 0.5 || rect.bottom > innerHeight + 0.5 ||
          getComputedStyle(node).visibility !== 'visible') issues.push(id + ' outside viewport');
      if (node.matches('button') && (rect.width < 44 || rect.height < 44)) issues.push(id + ' under 44px');
      if (['goal', 'time', 'moves'].includes(id) && (!node.textContent.trim() ||
          node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1)) {
        issues.push(id + ' empty or clipped');
      }
    }
    return issues;
  }, selectors);
  assert.deepEqual(failures, [], JSON.stringify(page.viewportSize()) + ': ' + failures.join(', '));
}

const phase = async (page, expected) =>
  assert.equal(await page.locator('body').getAttribute('data-phase'), expected);
const moves = async (page, expected) =>
  assert.equal(await page.locator('#moves').innerText(), String(expected));
const click = async (page, id) => {
  const box = await page.locator('#' + id).boundingBox();
  assert.ok(box, id + ' should be visible');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
async function cell(page, row, col) {
  const box = await page.locator('#board').boundingBox();
  return [box.x + (col + 0.5) * box.width / 4, box.y + (row + 0.5) * box.height / 5];
}
async function drag(page, row, col) {
  await page.mouse.move(...await cell(page, 1, 2));
  await page.mouse.down();
  await page.mouse.move(...await cell(page, row, col), { steps: 4 });
  await page.mouse.up();
}

async function interruptedTouch(page) {
  const cdp = await page.context().newCDPSession(page);
  const [x, y] = await cell(page, 1, 2);
  const [tx, ty] = await cell(page, 2, 2);
  const first = { id: 1, x, y };
  const second = { id: 2, x: tx, y: ty };
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [first]);
  assert.equal(await page.locator('#source').getAttribute('aria-pressed'), 'true');
  await touch('touchStart', [first, second]);
  assert.equal(await page.locator('#source').getAttribute('aria-pressed'), 'false');
  await touch('touchEnd', [first]);
  await touch('touchMove', [{ id: 1, x: tx, y: ty }]);
  await touch('touchEnd', []);
  await cdp.detach();
}

async function capture(page, id) {
  if (process.env.ONE_TILE_CAPTURES) {
    await page.screenshot({ path: path.join(process.env.ONE_TILE_CAPTURES, id + '.png') });
  }
}

async function play(page) {
  const run = ms => page.clock.runFor(ms);
  // Keep each simulated frame below the session's 500 ms suspension threshold.
  const skip = async ms => {
    while (ms > 400) {
      await page.clock.fastForward(400);
      ms -= 400;
    }
    await run(ms);
  };
  await click(page, 'retry');
  await phase(page, 'PREVIEW');
  await run(1150);
  await phase(page, 'RUNNING');
  await capture(page, 'C01');
  await drag(page, 2, 1);
  await run(100);
  await moves(page, 1);
  await drag(page, 2, 2);
  await run(100);
  await moves(page, 0);
  await run(5000);
  await phase(page, 'RESULT');
  await layout(page, ['again', 'next', 'menu']);
  assert.ok(await page.locator('#next').isEnabled());

  await click(page, 'again');
  await run(1150);
  await moves(page, 1);
  await page.touchscreen.tap(...await cell(page, 1, 2));
  await page.touchscreen.tap(...await cell(page, 2, 2));
  await run(100);
  await moves(page, 0);
  await run(5000);
  await phase(page, 'RESULT');
  assert.ok(await page.locator('#next').isEnabled());

  await click(page, 'again');
  await run(1150);
  // No animation frame can commit this move before pause.
  await drag(page, 2, 2);
  await click(page, 'pause');
  await phase(page, 'PAUSED');
  await layout(page, ['resume']);
  const remaining = await page.locator('#time').textContent();
  await run(4000);
  await phase(page, 'PAUSED');
  assert.equal(await page.locator('#time').textContent(), remaining);
  await click(page, 'resume');
  await run(100);
  await phase(page, 'RUNNING');
  await moves(page, 1);

  await drag(page, 2, 2);
  await page.evaluate(() => {
    window.resized = new Promise(resolve => addEventListener('resize', () => resolve(), { once: true }));
  });
  await page.setViewportSize({ width: 673, height: 780 });
  await page.evaluate(() => window.resized);
  await run(100);
  if (await page.locator('#resume').isVisible()) await click(page, 'resume');
  await run(100);
  await moves(page, 1);
  await run(4000);
  await phase(page, 'RESULT');
  assert.ok(await page.locator('#next').isDisabled());
  await click(page, 'menu');
  await phase(page, 'HOME');
  await layout(page, ['play']);
  await page.locator('[data-level=C01]').evaluate(node => node.click());
  await phase(page, 'PREVIEW');
  await run(1150);
  await interruptedTouch(page);
  await run(100);
  await moves(page, 1);
  await drag(page, 2, 2);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await phase(page, 'PAUSED');
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await run(500);
  await phase(page, 'PAUSED');
  await click(page, 'resume');
  await run(100);
  await moves(page, 1);
  await drag(page, 2, 2);
  await run(5000);
  await phase(page, 'RESULT');
  await click(page, 'next');
  assert.equal(await page.locator('#stage').innerText(), 'C02');
  await run(1150);
  await capture(page, 'C02');
  for (const id of ['source', 'target']) {
    await page.locator('#' + id).focus();
    await page.keyboard.press('Enter');
  }
  await run(100);
  await moves(page, 0);
  await run(5000);
  await phase(page, 'RESULT');
  assert.equal(await page.locator('#stars').innerText(), '★★★');
  for (let number = 3; number <= 10; number++) {
    const id = 'C' + String(number).padStart(2, '0');
    const level = require('./fixtures/' + id + '.json');
    const { from, to, tick, expectedSafe } = level.solution;
    await click(page, 'next');
    assert.equal(await page.locator('#stage').innerText(), id);
    const tap = async ({ r, c }) => {
      const box = await page.locator('#board').boundingBox();
      await page.touchscreen.tap(box.x + (c + 0.5) * box.width / level.cols,
        box.y + (r + 0.5) * box.height / level.rows);
    };
    // Every level must permit a free retry after a no-input loss.
    await skip(level.previewMs + level.durationTicks * 50 + 1000);
    await phase(page, 'RESULT');
    assert.ok(await page.locator('#next').isDisabled());
    assert.ok(await page.locator('#reward').isHidden());
    assert.equal(await page.locator('#stars .earned').count(), 0);
    await click(page, 'again');
    await run(level.previewMs + (tick - 1) * 50 + 25);
    await phase(page, 'RUNNING');
    await capture(page, id);
    await tap(from);
    await tap(to);
    await run(100);
    await moves(page, 0);
    await skip((level.durationTicks - tick) * 50 + 1000);
    await phase(page, 'RESULT');
    assert.equal(await page.locator('#stars').innerText(), '★★★', id);
    assert.equal(await page.locator('#stars .earned').count(), 3);
    assert.ok(await page.locator('#reward').isVisible());
    assert.ok((await page.locator('#reward').innerText()).includes('+' + (expectedSafe - 1) * 50));
    if (id === 'C10') await capture(page, 'victory');
    const summary = await page.locator('#summary').innerText();
    assert.ok(summary.includes(expectedSafe + '/' + expectedSafe), summary);
    assert.ok(summary.includes(String(150 * expectedSafe - 50)), summary);
  }
  assert.ok(await page.locator('#next').isHidden());
  await click(page, 'menu');
  await phase(page, 'HOME');
  assert.equal(await page.locator('#levels button:enabled').count(), 10);
  await capture(page, 'home');
  await page.locator('[data-level=C08]').evaluate(node => node.click());
  assert.equal(await page.locator('#stage').innerText(), 'C08');
}

async function retries(browser) {
  const page = await openPage(browser, 'en-US', false);
  const session = await page.context().newCDPSession(page);
  async function sample(count) {
    await page.evaluate(async n => {
      for (let i = 0; i < n; i++) {
        const retry = document.querySelector('#retry');
        if (retry.disabled || !retry.getClientRects().length) throw Error('Retry unavailable');
        retry.click();
        if (document.body.dataset.phase !== 'PREVIEW') throw Error('Retry failed');
        await new Promise(requestAnimationFrame);
      }
    }, count);
    await session.send('HeapProfiler.collectGarbage');
    const { jsEventListeners, nodes } = await session.send('Memory.getDOMCounters');
    const { usedSize } = await session.send('Runtime.getHeapUsage');
    return { jsEventListeners, nodes, usedSize };
  }
  const before = await sample(10);
  const after = await sample(100);
  console.log('100 retries after warmup, GC samples', { before, after });
  assert.equal(after.jsEventListeners, before.jsEventListeners);
  // Allow JIT/cache growth while catching retained per-retry allocations.
  assert.ok(after.usedSize - before.usedSize < 1024 * 1024, 'heap grew by at least 1 MiB');
  await page.close();
}

async function prototype(browser, locale) {
  const page=await openPage(browser,locale,false,false);
  for(let i=0;i<3;i++){
    await page.locator('#r-level-'+i).click();
    const expected=[3,3,6][i];
    const count=()=>page.locator('#r-moves').innerText();
    const tile=id=>page.locator('#r-board [data-tile="'+id+'"]');
    const dir=d=>page.locator('#r-directions [data-dir="'+d+'"]');
    await tile('A').click();
    await dir('up').click();
    // R03 can move up: retry restores the exact initial state.
    await page.locator('#r-retry').click();
    assert.ok((await count()).endsWith(expected+'/'+expected));
    const moves=i===0?[['A','down']]:i===1?[['A','down'],['A','down']]:
      [['A','right'],['A','right'],['A','down'],['B','down'],['C','down']];
    for(const [id,d] of moves){await tile(id).click();await dir(d).click();}
    assert.ok(await page.locator('#r-route').evaluate(node=>node.classList.contains('r-won')));
    for(const [width,height] of [[320,568],[390,844],[673,780],[780,673],[640,320]]){
      await page.setViewportSize({width,height});
      const rect=await page.locator('.r-cell').first().boundingBox();
      assert.ok(rect.width>=44&&rect.height>=44);
    }
    await page.locator('#r-home').click();
    await page.setViewportSize({width:390,height:844});
  }
  await page.locator('#r-legacy').click();
  await page.locator('body[data-screen=legacy]').waitFor({state:'attached'});
  await page.locator('#home').click();
  await page.locator('#r-return').click();
  await page.locator('#r-level-0').waitFor();
  await page.close();
}
async function main() {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    for (const locale of ['ko-KR', 'en-US']) {
      await prototype(browser,locale);
      const page = await openPage(browser, locale, true);
      let minTile = Infinity;
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.clock.runFor(35);
        await layout(page, ['board', 'goal', 'time', 'moves', 'pause', 'retry', 'home']);
        const box = await page.locator('#board').boundingBox();
        minTile = Math.min(minTile, box.width / 4, box.height / 5);
      }
      assert.ok(minTile >= 44, 'Tile target too small');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.clock.runFor(850);
      await phase(page, 'RUNNING');
      await page.evaluate(() => window.dispatchEvent(new Event('gameback')));
      await phase(page, 'PAUSED');
      await click(page, 'resume');
      await page.clock.runFor(4200);
      await phase(page, 'RESULT');
      await layout(page, ['again', 'next', 'menu']);
      console.log(locale, sizes.length, 'layouts passed, minimum tile size in CSS pixels', minTile);
      await page.close();
    }
    const page = await openPage(browser, 'ko-KR', true);
    await play(page);
    await page.close();
    await retries(browser);
    assert.deepEqual(errors, []);
    console.log('One Tile browser checks passed');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
