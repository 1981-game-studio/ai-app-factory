// Execute the production game's state machine in a deterministic Node VM.
// This is NOT a browser/layout/audio test: DOM and canvas are explicitly stubbed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync(new URL('./app/src/main/assets/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function boot(saved = {}, ads = false) {
  const nodes = new Map(), listeners = new Map(), storage = new Map();
  const screens = [], requests = [], cancelled = [];
  storage.set('perfect-stack-v1', JSON.stringify(saved));
  function node(id) {
    if (!nodes.has(id)) {
      const classes = new Set();
      nodes.set(id, {
        id, style: {}, textContent: '', innerHTML: '', disabled: false,
        offsetWidth: 100,
        classList: {
          add: (...names) => names.forEach(name => classes.add(name)),
          remove: (...names) => names.forEach(name => classes.delete(name)),
          contains: name => classes.has(name),
          toggle(name, force = !classes.has(name)) {
            if (force) classes.add(name); else classes.delete(name);
            return force;
          }
        },
        getContext: () => ({}),
        getBoundingClientRect: () => ({ width: 360, height: 780 }),
        addEventListener: (type, fn) => listeners.set(id + ':' + type, fn),
        click() { this.onclick?.(); }
      });
    }
    return nodes.get(id);
  }
  const document = {
    hidden: false,
    documentElement: { style: { setProperty: (key, value) => { node('root').style[key] = value; } } },
    getElementById: node, querySelector: node, querySelectorAll: () => [],
    addEventListener: (type, fn) => listeners.set('document:' + type, fn)
  };
  const sandbox = {
    document, navigator: {}, devicePixelRatio: 1,
    performance: { now: () => 1000 },
    matchMedia: () => ({ matches: true }),
    Image: class {},
    requestAnimationFrame: () => 1, addEventListener: () => {},
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value)
    }
  };
  sandbox.window = sandbox;
  if (ads) sandbox.StackUpRewardAds = {
    screen: value => screens.push(value),
    show: id => requests.push(id), cancel: id => cancelled.push(id)
  };
  const context = createContext(sandbox);
  const run = code => runInContext(code, context, { timeout: 2000 });
  run(script);
  run('draw = () => {}'); // Rendering is outside this suite.
  return { run, node, document, listeners, storage, screens, requests, cancelled };
}
const place = (game, offset = 0) => game.run(
  'moving[axis] = stack.at(-1)[axis] + ' + offset + '; place()'
);
const value = (game, expr, expected) => assert.equal(game.run(expr), expected, expr);

// Classic: accurate placement, alternating axes, partial overlap and exact one-time settlement.
{
  const g = boot({ coins: 12, mode: 'classic' });
  assert.equal(g.node('home').classList.contains('hidden'), false);
  g.node('playBtn').click();
  value(g, 'state', 'play');
  for (let i = 0; i < 5; i++) {
    value(g, 'axis', i % 2 ? 'z' : 'x');
    place(g);
  }
  value(g, 'score', 5); value(g, 'maxCombo', 5);
  assert.equal(g.node('comboNow').textContent, 'COMBO 5');
  g.run('window.stackUpSafeTop(32)');
  assert.equal(g.node('root').style['--native-top'], '32px');
  place(g, 20);
  value(g, 'score', 6); value(g, 'combo', 0);
  assert.equal(g.node('comboNow').textContent, 'COMBO 0');
  place(g, 1000);
  // Advance a generous number of frames to support a future game-over animation.
  for (let t = 1000; t <= 3500; t += 20) g.run('tick(' + t + ')');
  value(g, 'state', 'result'); value(g, 'data.coins', 28);
  value(g, 'data.bests.classic', 6);
  g.run('finish(); place();');
  value(g, 'data.coins', 28);
  assert.equal(JSON.parse(g.storage.get('perfect-stack-v1')).coins, 28);
  g.node('retry').click();
  value(g, 'state', 'play'); value(g, 'score', 0);
  value(g, 'data.coins', 28);
}

// Combo challenge ends at the first non-perfect successful placement.
{
  const g = boot({ mode: 'combo' });
  g.node('playBtn').click(); place(g); place(g, 5);
  for (let t = 1000; t <= 3500; t += 20) g.run('tick(' + t + ')');
  value(g, 'state', 'result'); value(g, 'score', 2);
  value(g, 'perfects', 1); value(g, 'data.coins', 4);
  value(g, 'data.bests.combo', 2);
}

// Time attack, pause and foreground state: no score or time advances while paused.
{
  const g = boot({ mode: 'time' });
  g.node('playBtn').click(); place(g);
  g.node('pauseBtn').click();
  value(g, 'state', 'modal');
  g.run('tick(1000); tick(3000); place()');
  value(g, 'elapsed', 0); value(g, 'score', 1);
  g.node('closeModal').click();
  value(g, 'state', 'play');
  g.document.hidden = true;
  g.listeners.get('document:visibilitychange')();
  value(g, 'state', 'modal');
  g.document.hidden = false;
  g.node('closeModal').click();
  g.run('elapsed = 59.99; tick(4000); tick(4020)');
  for (let t = 4040; t <= 6500; t += 20) g.run('tick(' + t + ')');
  value(g, 'state', 'result'); value(g, 'data.bests.time', 1);
  value(g, 'data.coins', 3);
}

// All world thresholds and persistent unlocks through the real placement path.
{
  const g = boot();
  g.node('playBtn').click();
  for (let i = 1; i <= 200; i++) {
    place(g);
    if ([49, 50, 99, 100, 199, 200].includes(i)) {
      value(g, 'activeWorld', i < 50 ? 0 : i < 100 ? 1 : i < 200 ? 2 : 3);
      value(g, 'data.worldHigh', i);
    }
  }
  assert.equal(JSON.parse(g.storage.get('perfect-stack-v1')).worldHigh, 200);
  value(g, 'worldAvailable(3)', true);
  value(g, 'landings.length', 0); // Reduced-motion preference is active.
  value(g, 'particles.length', 0);
}

// Reward path is opt-in and cannot pay twice; an interrupted request preserves base coins.
{
  const g = boot({}, true);
  g.node('playBtn').click(); place(g); g.run('finish()');
  for (let t = 1000; t <= 3500; t += 20) g.run('tick(' + t + ')');
  value(g, 'data.coins', 3);
  assert.equal(g.screens.at(-1), 'result');
  g.node('rewardAd').click(); g.node('rewardAd').click();
  assert.equal(g.requests.length, 1);
  const first = g.requests[0];
  g.run('window.stackUpRewardComplete(' + first + ',false,"closed")');
  value(g, 'data.coins', 3);
  g.node('rewardAd').click();
  const second = g.requests.at(-1);
  assert.notEqual(first, second);
  g.run('window.stackUpRewardComplete(' + first + ',true,"earned")');
  value(g, 'data.coins', 3);
  g.run('window.stackUpRewardComplete(' + second + ',true,"earned")');
  g.run('window.stackUpRewardComplete(' + second + ',true,"earned")');
  value(g, 'data.coins', 6);
  g.node('retry').click(); place(g); g.run('finish()');
  for (let t = 4000; t <= 6500; t += 20) g.run('tick(' + t + ')');
  g.node('rewardAd').click();
  const third = g.requests.at(-1);
  g.node('toHome').click();
  assert.equal(g.cancelled.at(-1), third);
  g.run('window.stackUpRewardComplete(' + third + ',true,"earned")');
  value(g, 'data.coins', 9);
}
console.log('PASS: production state machine — 3 modes, pause, 200 placements, unlocks, persistence and reward lifecycle (VM stubs; not browser QA).');
