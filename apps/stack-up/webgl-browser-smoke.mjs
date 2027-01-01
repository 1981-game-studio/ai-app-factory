// Optional real Chromium smoke. Requires Playwright + a Chromium binary:
//   npx playwright install chromium
//   node apps/stack-up/webgl-browser-smoke.mjs
// Or set STACKUP_CHROMIUM_PATH to an installed browser executable.
// For headless software GL only, set STACKUP_SWIFTSHADER=1; this relaxes
// failIfMajorPerformanceCaveat only in this test, never in production.
// This is a desktop browser check, not evidence of Android WebView/GPU performance.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const software = process.env.STACKUP_SWIFTSHADER === '1';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.STACKUP_CHROMIUM_PATH ? { executablePath: process.env.STACKUP_CHROMIUM_PATH } : {}),
  args: software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
});
const entry = new URL('./app/src/main/assets/index.html', import.meta.url).href;

try {
  const page = await browser.newPage({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 3 });
  const errors = [], network = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (/^https?:/i.test(req.url())) network.push(req.url()); });
  await page.addInitScript(software => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    window.stackupGlContexts = [];
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (software && type === 'webgl2') args[0] = { ...args[0], failIfMajorPerformanceCaveat: false };
      const context = getContext.call(this, type, ...args);
      if (type === 'webgl2' && context) window.stackupGlContexts.push(context);
      return context;
    };
    window.stackupGlDraws = [];
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const original = WebGL2RenderingContext.prototype[name];
      WebGL2RenderingContext.prototype[name] = function (...args) {
        window.stackupGlDraws.push({ name, instances: name.endsWith('Instanced') ? args.at(-1) : 1 });
        return original.apply(this, args);
      };
    }
  }, software);
  await page.goto(entry);
  const report = await page.evaluate(async () => {
    if (!(await window.StackUpWebGL.load())) throw Error('Could not load bundled Three.js');
    const renderer = window.StackUpWebGL.create();
    if (!renderer) throw Error('WebGL2 renderer unavailable in browser');
    const block = { x: -40, z: -30, w: 80, d: 60, y: 80, height: 18, color: '#68b9ec', role: 'stack', skin: 0 };
    const frame = { width: 360, height: 640, dpr: 3, anchor: 230, scale: 1, camX: 0, blocks: [block] };
    const first = renderer.render(frame);
    if (!first) throw Error('First frame failed');
    function compositeBounds(canvas, width, height) {
      // Exercise the real application's immediate WebGL -> Canvas2D composition.
      const copy = document.createElement('canvas');
      copy.width = width;
      copy.height = height;
      const ctx = copy.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(canvas, 0, 0, width, height);
      const { data } = ctx.getImageData(0, 0, width, height);
      const bounds = [width, height, -1, -1];
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (data[(y * width + x) * 4 + 3] > 40) {
            bounds[0] = Math.min(bounds[0], x);
            bounds[1] = Math.min(bounds[1], y);
            bounds[2] = Math.max(bounds[2], x);
            bounds[3] = Math.max(bounds[3], y);
          }
        }
      }
      return bounds;
    }
    const firstSize = [first.width, first.height];
    const firstBounds = compositeBounds(first, frame.width, frame.height);
    const next = { ...frame, width: 420, height: 700, anchor: 340, camX: 25, scale: .85 };
    const second = renderer.render(next);
    if (!second) throw Error('Resized frame failed');
    const secondBounds = compositeBounds(second, next.width, next.height);
    // Check an oversized frame and an over-budget block list separately.
    const huge = renderer.render({ ...frame, width: 1800, height: 1800, dpr: 4 });
    if (!huge) throw Error('Large frame failed');
    const hugeSize = [huge.width, huge.height];
    window.stackupGlDraws.length = 0;
    const tall = renderer.render({ ...frame, blocks: Array.from({ length: 48 }, (_, i) => ({
      ...block, y: i * 18, color: '#ffc35b',
    })) });
    if (!tall) throw Error('Tall frame failed');
    const draws = [...window.stackupGlDraws];
    const tooMany = renderer.render({ ...frame, blocks: Array.from({ length: 49 }, () => block) }) === null;
    const context = window.stackupGlContexts.find(gl => gl.canvas === tall);
    if (!context) throw Error('Did not observe actual WebGL2 context');
    const extension = context.getExtension('WEBGL_lose_context');
    if (!extension) throw Error('WEBGL_lose_context unavailable');
    const lostEvent = new Promise(resolve => tall.addEventListener('webglcontextlost', () => resolve(true), { once: true }));
    extension.loseContext();
    const lost = await Promise.race([lostEvent, new Promise(resolve => setTimeout(() => resolve(false), 2000))]);
    const lostFallback = renderer.render(frame) === null;
    renderer.dispose();
    const disposedFallback = renderer.render(frame) === null;
    return { firstSize, hugeSize, firstBounds, secondBounds, draws, tooMany, lost, lostFallback, disposedFallback };
  });
  function assertBounds(actual, expected) {
    assert(actual[2] >= actual[0] && actual[3] >= actual[1], 'No visible composited block');
    actual.forEach((v, i) => assert(Math.abs(v - expected[i]) < 5, `Bounds mismatch: ${actual} vs ${expected}`));
  }
  assertBounds(report.firstBounds, [127.5, 106.8, 232.5, 175.2]);
  // x = W/2 + (.75*(x-z)-camX)*scale; y = anchor + (.36*(x+z)-y)*scale.
  assertBounds(report.secondBounds, [144.125, 235.28, 233.375, 293.42]);
  assert(report.firstSize[0] <= 540 && report.firstSize[1] <= 960, 'DPR cap exceeded');
  assert(report.hugeSize[0] * report.hugeSize[1] <= 1_503_000, 'Pixel budget exceeded');
  assert(report.draws.length === 1 && report.draws[0].instances > 0 && report.draws[0].instances <= 48,
    `Instanced draw budget exceeded: ${JSON.stringify(report.draws)}`);
  assert(report.tooMany && report.lost && report.lostFallback && report.disposedFallback);
  // Enable the prototype through its actual settings UI and play on the
  // original canvas. This should produce new WebGL draws, not a second input
  // surface or an independent simulation.
  await page.locator('#settingsBtn').click();
  assert.equal(await page.locator('#webgl3d').isChecked(), false);
  await page.locator('#webgl3d').check();
  await page.locator('#menuBack').click();
  await page.evaluate(() => { window.stackupGlDraws.length = 0; });
  await page.locator('#playBtn').click();
  await page.locator('#hud').waitFor({ state: 'visible' });
  await page.waitForFunction(() => window.stackupGlDraws.some(draw => draw.instances > 0));
  await page.locator('#scene').click({ position: { x: 180, y: 380 } });
  assert(await page.evaluate(() => !!document.getElementById('scene').getContext('2d')));
  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
  await page.close();

  const unsupported = await browser.newPage({ viewport: { width: 360, height: 780 } });
  await unsupported.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') return null;
      return original.call(this, type, ...args);
    };
  });
  await unsupported.goto(entry);
  assert(await unsupported.evaluate(async () => {
    await window.StackUpWebGL.load();
    return window.StackUpWebGL.create() === null && !!document.getElementById('scene').getContext('2d');
  }), 'Unsupported WebGL2 should retain original 2D canvas');
  await unsupported.locator('#settingsBtn').click();
  await unsupported.locator('#webgl3d').check();
  await unsupported.locator('#menuBack').click();
  await unsupported.locator('#playBtn').click();
  await unsupported.locator('#hud').waitFor({ state: 'visible' });
  await unsupported.waitForFunction(() => webglState === 'failed');
  console.log('PASS: local entry, two projected composite frames, DPR/pixel cap, bounded instancing, real WebGL2 loss, disposal, offline and 2D fallback.');
} finally {
  await browser.close();
}
