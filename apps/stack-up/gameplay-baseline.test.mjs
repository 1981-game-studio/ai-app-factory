// Execute the production game's state machine in a deterministic Node VM.
// This is NOT a browser/layout/audio test: DOM and canvas are explicitly stubbed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync(new URL('./app/src/main/assets/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function boot(saved = {}, ads = false, reduceMotion = true, mockAudio = false, deviceLanguage = 'ko-KR') {
  const nodes = new Map(), listeners = new Map(), storage = new Map(), selections = new Map();
  const screens = [], requests = [], cancelled = [];
  let now = 1000, captured = null, writeFailure = false, writeCount = 0;
  const audioLog = [], hapticLog = [];
  let wallTime=new Date(2026,11,15,12).getTime();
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
        getBoundingClientRect: () => ({ left: 0, top: 0, right: 360, bottom: 780, width: 360, height: 780 }),
        setPointerCapture(id) { captured = id; },
        hasPointerCapture(id) { return captured === id; },
        releasePointerCapture(id) { if (captured === id) captured = null; },
        addEventListener: (type, fn) => listeners.set(id + ':' + type, fn),
        click() { this.onclick?.(); }
      });
    }
    return nodes.get(id);
  }
  const document = {
    hidden: false,
    documentElement: { style: { setProperty: (key, value) => { node('root').style[key] = value; } } },
    getElementById: node, querySelector: node, querySelectorAll: selector => selections.get(selector) || [],
    addEventListener: (type, fn) => listeners.set('document:' + type, fn)
  };
  const sandbox = {
    Date:class extends Date{constructor(...args){super(...(args.length?args:[wallTime]))}},
    document, navigator: { language:deviceLanguage, vibrate: p => { hapticLog.push(p); return true; } }, devicePixelRatio: 1,
    performance: { now: () => now },
    matchMedia: () => ({ matches: reduceMotion }),
    Image: class {},
    requestAnimationFrame: () => 1, addEventListener: (type, fn) => listeners.set('window:' + type, fn),
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => { if(writeFailure)throw Error('quota');storage.set(key,value);writeCount++; }
    }
  };
  if (mockAudio) sandbox.AudioContext = class {
    state = 'running'; get currentTime() { return now/1000; } destination = {};
    createOscillator() {
      const voice = { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}, disconnect() { this.disconnected = true; },
        start(t) { this.started = t; }, stop(t) { if(t === undefined) this.cancelled = true; else this.scheduledEnd = t; } };
      audioLog.push(voice); return voice;
    }
    createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }; }
    resume() { this.state = 'running'; return Promise.resolve(); }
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
  return { run, node, document, listeners, storage, screens, requests, cancelled, audioLog, hapticLog, selections, setWriteFailure: v => {writeFailure=v;}, writeCount:()=>writeCount, setDay:(y,m,d)=>{wallTime=new Date(y,m-1,d,12).getTime()}, setNow: t => { now = t; } };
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

// S02 — exercise actual registered pointer handlers, not synthetic click placement.
{
  const g = boot();
  const fire = (type, id = 1, extra = {}) => g.listeners.get('scene:' + type)(
    { pointerId: id, isPrimary: true, button: 0, clientX: 180, clientY: 390, preventDefault() {}, ...extra }
  );
  const align = () => g.run('moving[axis] = stack.at(-1)[axis]');
  g.node('playBtn').click();
  align(); fire('pointerup'); value(g, 'score', 0);
  fire('pointerdown', 2, { isPrimary: false }); fire('pointerup', 2); value(g, 'score', 0);
  fire('pointerdown'); fire('pointerdown', 2, { isPrimary: false }); fire('pointerup', 2);
  value(g, 'score', 0); fire('pointerup'); value(g, 'score', 1);
  fire('pointerup'); value(g, 'score', 1);
  align(); fire('pointerdown'); fire('pointercancel'); fire('pointerup'); value(g, 'score', 1);
  fire('pointerdown'); fire('lostpointercapture'); fire('pointerup'); value(g, 'score', 1);
  fire('pointerdown'); fire('pointerup', 1, { clientX: 361 }); value(g, 'score', 1);
  fire('pointerdown'); g.run('resize()'); fire('pointerup'); value(g, 'score', 1);
  fire('pointerdown'); g.node('pauseBtn').click(); g.node('closeModal').click(); fire('pointerup');
  value(g, 'score', 1);
  fire('pointerdown'); g.listeners.get('window:blur')(); value(g, 'state', 'modal');
  g.node('closeModal').click(); fire('pointerup'); value(g, 'score', 1);
  fire('pointerdown'); g.document.hidden = true; g.listeners.get('document:visibilitychange')();
  g.document.hidden = false; g.node('closeModal').click(); fire('pointerup'); value(g, 'score', 1);
  const key = (extra = {}) => g.listeners.get('document:keydown')(
    { code: 'Space', repeat: false, preventDefault() {}, ...extra }
  );
  key({ target: { closest: () => ({}) } }); key({ repeat: true }); value(g, 'score', 1);
  align(); fire('pointerdown'); key(); fire('pointerup'); value(g, 'score', 2);
  align(); fire('pointerdown'); fire('pointerup'); value(g, 'score', 3);
  assert.equal(g.listeners.has('scene:click'), false);
}

// Real active time is independent of capped movement/effect frame delta.
{
  const g = boot({ mode: 'time' });
  g.node('playBtn').click();
  assert.equal(g.node('timer').textContent, '60.0 s');
  g.setNow(11000); g.run('tick(11000)'); value(g, 'elapsed', 10);
  g.setNow(16000); g.node('pauseBtn').click(); value(g, 'elapsed', 15);
  g.setNow(46000); g.run('tick(46000)'); value(g, 'elapsed', 15);
  g.node('closeModal').click();
  g.setNow(66000); g.run('tick(66000)'); value(g, 'elapsed', 35);
  g.setNow(90999); g.run('tick(90999)'); value(g, 'state', 'play');
  g.setNow(91001); g.run('moving[axis] = stack.at(-1)[axis]; place()');
  value(g, 'state', 'result'); value(g, 'score', 0); value(g, 'elapsed', 60);
  g.run('finish(); place()'); value(g, 'data.coins', 0);
  g.node('retry').click(); value(g, 'elapsed', 0);
  assert.equal(g.node('timer').textContent, '60.0 s');
}
console.log('PASS: S02 pointer cancellation, keyboard routing, active time and expired-input protection (VM).');

// S03 — actual ending state, immediate one-time settlement, delayed result and lifecycle.
{
  const g = boot({ coins: 10 }, true, false);
  g.node('playBtn').click(); place(g);
  g.setNow(2000); place(g, 1000);
  value(g, 'state', 'ending'); value(g, 'endKind', 'miss'); value(g, 'moving', null);
  value(g, 'data.coins', 13); value(g, 'data.bests.classic', 1);
  assert.equal(JSON.parse(g.storage.get('perfect-stack-v1')).coins, 13);
  assert.equal(g.screens.at(-1), 'hud');
  assert.equal(g.node('result').classList.contains('hidden'), true);
  assert.equal(g.node('endNotice').classList.contains('hidden'), false);
  value(g, 'cuts.length', 1); value(g, 'cuts[0].side', 1);
  const settled = g.run('elapsed');
  g.run('finish(); place(); start(); home(); modal("x","");');
  value(g, 'window.stackUpBack()', true); value(g, 'state', 'ending');
  g.node('rewardAd').click(); assert.equal(g.requests.length, 0);
  g.setNow(2000); g.run('tick(2000)');
  g.setNow(2749); g.run('tick(2749)'); value(g, 'state', 'ending');
  value(g, 'cuts[0].fall > 0', true);
  g.setNow(2750); g.run('tick(2750)'); value(g, 'state', 'result');
  value(g, 'elapsed', settled); value(g, 'data.coins', 13);
  assert.equal(g.screens.at(-1), 'result');
  assert.equal(g.node('endNotice').classList.contains('hidden'), true);
  assert.equal(g.node('result').classList.contains('hidden'), false);
  assert.equal(g.node('endReason').textContent, '블록을 놓쳤어요!');
  g.setNow(65000); g.run('tick(65000); revealResult(); finish()');
  value(g, 'state', 'result'); value(g, 'data.coins', 13);
  g.node('resultDetails').click(); value(g, 'state', 'modal');
  value(g, 'window.stackUpBack()', true); value(g, 'state', 'result');
  g.node('retry').click(); value(g, 'state', 'play'); value(g, 'score', 0);
  value(g, 'endAt', 0); value(g, 'data.coins', 13);
  assert.equal(g.node('hud').classList.contains('ending'), false);
}
{
  const g = boot({ mode: 'combo' }, false, false);
  g.node('playBtn').click(); place(g); place(g, 5);
  value(g, 'state', 'ending'); value(g, 'endKind', 'combo'); value(g, 'data.coins', 4);
  g.run('resize()'); value(g, 'state', 'ending');
  g.document.hidden = true; g.listeners.get('document:visibilitychange')();
  value(g, 'state', 'result'); value(g, 'data.coins', 4);
  g.document.hidden = false; g.run('window.stackUpSuspend(); revealResult()');
  value(g, 'data.coins', 4);
  value(g, 'window.stackUpBack()', true); value(g, 'state', 'home');
  value(g, 'window.stackUpBack()', false);
}
{
  const g = boot({ mode: 'time' }, false, false);
  g.node('playBtn').click(); place(g);
  g.setNow(61000); g.run('tick(61000)');
  value(g, 'state', 'ending'); value(g, 'endKind', 'time'); value(g, 'elapsed', 60);
  value(g, 'data.coins', 3);
  g.listeners.get('window:blur')(); value(g, 'state', 'result');
  value(g, 'data.coins', 3); assert.equal(g.node('endReason').textContent, 'TIME UP!');
}
{
  const g = boot(); // reduced motion must not force a 750ms delay.
  g.node('playBtn').click(); place(g, 1000);
  value(g, 'state', 'result'); value(g, 'endAt', 0);
  value(g, 'window.stackUpBack()', true); value(g, 'state', 'home');
  g.node('playBtn').click(); value(g, 'window.stackUpBack()', true); value(g, 'state', 'modal');
  value(g, 'window.stackUpBack()', true); value(g, 'state', 'play');
}
console.log('PASS: S03 immediate settlement, ending delay, lifecycle, back, result detail and reduced motion (VM).');

// S05a: exercise combo feedback via actual placements, including a coincident world unlock.
{
 const g=boot({},false,false);
 g.node('playBtn').click();
 // Two cuts reduce both axes, then a 5-chain restores the actual current axis.
 place(g,20);place(g,20);
 for(let i=1;i<=20;i++){
  place(g);
  const tier=i>=20?'aurora':i>=10?'violet':i>=5?'gold':'aqua';
  assert.equal(g.node('comboNow').classList.contains('fx-'+tier),true);
  value(g,'landings.at(-1).visual.tier',tier);
  value(g,'landings.length<=8&&particles.length<=160',true);
  if(i===5){
   value(g,'landings.at(-1).recovery',10);
   assert.equal(g.node('perfectHeadline').textContent,'PERFECT!');
   assert.equal(g.node('perfectChain').textContent,'× 5 COMBO');
   assert.equal(g.node('perfectRecovery').textContent,'폭 +10 회복');
  }
 }
 value(g,'score',22);value(g,'perfects',20);value(g,'maxCombo',20);
 place(g,5);value(g,'combo',0);
 assert.equal(g.node('flash').classList.contains('pop'),false);
 for(const tier of ['aqua','gold','violet','aurora'])assert.equal(g.node('comboNow').classList.contains('fx-'+tier),false);
 g.run('finish(); window.stackUpSuspend()');value(g,'data.coins',63);
}
{
 const g=boot({},false,false);
 g.node('playBtn').click();
 for(let i=0;i<50;i++)place(g);
 value(g,'activeWorld',1);value(g,'landings.at(-1).kind','world');
 value(g,'landings.at(-1).visual.tier','aurora');
 value(g,'landings.at(-1).recovery',0);
 assert.equal(g.node('perfectChain').textContent,'× 50 COMBO');
 assert.equal(g.node('perfectRecovery').classList.contains('hidden'),true);
}
{
 const g=boot({},false,true);
 g.node('playBtn').click();
 for(let i=0;i<5;i++)place(g);
 value(g,'landings.length',0);value(g,'particles.length',0);
 assert.equal(g.node('perfectHeadline').textContent,'PERFECT!');
 assert.equal(g.node('perfectChain').textContent,'× 5 COMBO');
 assert.equal(g.node('perfectRecovery').classList.contains('hidden'),true);
 assert.equal(g.node('comboNow').classList.contains('fx-gold'),true);
}
console.log('PASS: S05a real placement feedback, geometry recovery, world coincidence, caps and reduced motion.');

// S05b: mock Web Audio nodes, exercise real cue scheduling and cancellation.
{
 const g=boot({music:false},true,false,true);
 g.node('playBtn').click();
 for(let i=0;i<20;i++){
  place(g);
  value(g,'audioGroups.length<=2&&audioGroups.reduce((n,v)=>n+v.size,0)<=12',true);
 }
 assert(g.audioLog.some(v=>v.type==='triangle'));
 assert(g.audioLog.some(v=>v.type==='sine'));
 assert(g.audioLog.some(v=>v.cancelled&&v.disconnected));
 const active=g.audioLog.filter(v=>!v.disconnected);
 assert(active.length<=12);
 active.forEach(v=>v.onended?.());
 value(g,'audioGroups.length',0);
 place(g);value(g,'audioGroups.length>0',true);
 g.node('pauseBtn').click();value(g,'audioGroups.length',0);
 g.node('closeModal').click();place(g);
 g.run('window.stackUpSuspend()');value(g,'audioGroups.length',0);
 g.node('closeModal').click();place(g);g.run('finish("miss"); revealResult()');
 g.node('rewardAd').click();value(g,'audioGroups.length',0);
 g.node('toHome').click();g.node('settingsBtn').click();
 g.node('snd').onchange({target:{checked:false}});
 g.node('menuBack').click();g.node('playBtn').click();
 const count=g.audioLog.length;place(g);value(g,'audioGroups.length',0);
 assert.equal(g.audioLog.length,count);
}
{
 const g=boot({mode:'time',music:false},false,true,true);
 g.node('playBtn').click();g.setNow(61000);g.run('tick(61000)');
 value(g,'state','result');value(g,'audioGroups.length',1);
 g.run('home()');value(g,'audioGroups.length',0);
}
console.log('PASS: S05b Web Audio mock scheduling, voice recycling, pause/mute/ad cancellation.');

// S06a: exercise the production block renderer with an instrumented canvas stub.
// This verifies finite path coordinates and bounded detail calls, not pixel quality/FPS.
{
 const g=boot();
 g.node('playBtn').click();
 g.run(`
  let materialOps={saves:0,clips:0,gradients:0};
  const finiteArgs=(...args)=>{if(!args.every(Number.isFinite))throw Error('nonfinite canvas coordinate')};
  Object.assign(ctx,{
   save(){materialOps.saves++},restore(){materialOps.saves--},
   beginPath(){},closePath(){},moveTo:finiteArgs,lineTo:finiteArgs,quadraticCurveTo:finiteArgs,
   fill(){},stroke(){},clip(){materialOps.clips++},
   createLinearGradient(...args){finiteArgs(...args);materialOps.gradients++;return {addColorStop(n,color){finiteArgs(n);if(typeof color!=='string')throw Error('bad color')}}}
  });
  scale=1;anchor=600;
 `);
 for(let i=0;i<6;i++){
  g.run(`data.skin=${i}; materialOps.clips=materialOps.gradients=0;block({x:-67,z:-67,w:134,d:134,c:1},1,-8,'moving');`);
  value(g,'materialOps.saves',0);value(g,'materialOps.clips',2);value(g,'materialOps.gradients',3);
  g.run("materialOps.clips=materialOps.gradients=0;block({x:0,z:0,w:1,d:134,c:1},1,0,'cut')");
  value(g,'materialOps.clips',0);value(g,'materialOps.gradients',3);value(g,'materialOps.saves',0);
 }
 for(let i=0;i<200;i++)place(g);
 g.run("materialOps.clips=materialOps.gradients=0;for(let i=stack.length-23;i<stack.length;i++)block(stack[i],i)");
 value(g,'materialOps.gradients',69);value(g,'materialOps.clips',10);value(g,'materialOps.saves',0);
 value(g,'score',200);value(g,'activeWorld',3);
 g.run("finish();window.stackUpSuspend()");value(g,'data.coins',600);
}
console.log('PASS: S06a production material paths, six skins, tiny cut and 200-floor bounded renderer (canvas stub).');

// S06b: actual state transitions and projected tower center, with canvas call tracing.
{
 const g=boot({},false,false);
 g.node('playBtn').click();
 for(let i=0;i<50;i++)place(g);
 value(g,'activeWorld',1);value(g,'oldWorld',0);value(g,'worldBlendAge',0);
 g.run(`
  let backdropCalls=[];
  worldSource=i=>({world:i,naturalWidth:720,naturalHeight:1280});
  Object.assign(ctx,{globalAlpha:1,save(){this.savedAlpha=this.globalAlpha},restore(){this.globalAlpha=this.savedAlpha},
    drawImage(a,x,y,w,h){if(x>1e-6||y>1e-6||x+w<W-1e-6||y+h<H-1e-6)throw Error('uncovered backdrop');backdropCalls.push([a.world,this.globalAlpha])}});
  background(1000);
 `);
 value(g,'backdropCalls.length',2);value(g,'backdropCalls[0][0]',0);value(g,'backdropCalls[1][0]',1);value(g,'backdropCalls[1][1]',0);
 g.setNow(1000);g.run('tick(1000)');g.setNow(1100);g.run('tick(1100)');
 value(g,'worldBlendAge',.1);
 g.node('pauseBtn').click();g.setNow(4100);g.run('tick(4100)');
 value(g,'worldBlendAge',.1);
 g.node('closeModal').click();
 for(let t=4200;t<=5300;t+=100){g.setNow(t);g.run('tick('+t+')')}
 value(g,'worldBlendAge',.9);g.run('backdropCalls=[];background(5300)');
 value(g,'backdropCalls.length',1);value(g,'backdropCalls[0][0]',1);
 for(let i=50;i<200;i++)place(g);
 value(g,'activeWorld',3);value(g,'oldWorld',2);value(g,'score',200);
 g.node('app').getBoundingClientRect=()=>({width:740,height:360});
 g.run('resize();scale=sceneScale(W,H);anchor=H*.79+cam*scale');
 value(g,'Math.abs(project(stack.at(-1).x+stack.at(-1).w/2,stack.at(-1).z+stack.at(-1).d/2,(stack.length+1)*BH)[0]-W/2)<1e-6',true);
 value(g,'Math.abs(project(stack.at(-1).x+stack.at(-1).w/2,stack.at(-1).z+stack.at(-1).d/2,(stack.length+1)*BH)[1]-H*.52)<1e-6',true);
 g.run('backdropCalls=[];background(5300)');value(g,'backdropCalls.length',2);
 g.run('finish();window.stackUpSuspend()');value(g,'data.coins',600);
}
{
 const g=boot({},false,true);
 g.node('playBtn').click();for(let i=0;i<50;i++)place(g);
 g.run(`
  let backdropCount=0;
  worldSource=i=>({naturalWidth:720,naturalHeight:1280});
  ctx.drawImage=()=>backdropCount++;
  background(1000);updateCamera(.016);
 `);
 value(g,'backdropCount',1);
 value(g,'cam===cameraGoal(stack.at(-1),stack.length,W,H).y',true);
 value(g,'camX===cameraGoal(stack.at(-1),stack.length,W,H).x',true);
}
console.log('PASS: S06b world crossfade/pause, resize projection, 200 floors and reduced-motion backdrop (canvas stub).');

// S07: mock Web Audio scheduling against a monotonic clock; no device sound assertion.
{
 const g=boot({sound:false,music:true},true,false,true);
 g.node('playBtn').click();g.run('tick(1000)');
 value(g,'musicWorld',0);value(g,'musicVoices.size',2);value(g,'audioGroups.length',0);
 const first=g.audioLog.slice();
 for(let t=1050;t<=4000;t+=50){
  g.setNow(t);g.run('tick('+t+')');
  value(g,'musicVoices.size<=8',true);
 }
 const count=g.audioLog.length;g.setNow(25000);g.run('tick(25000)');
 assert(g.audioLog.length-count<=2); // no catch-up burst
 g.run('moving[axis]=stack.at(-1)[axis];place()');
 value(g,'audioGroups.length',0);
 g.node('pauseBtn').click();value(g,'musicVoices.size',0);value(g,'musicNext',null);
 assert.equal(g.hapticLog.at(-1),0);
 g.node('closeModal').click();g.run('tick(25000)');value(g,'musicVoices.size>0',true);
 for(let i=1;i<50;i++)place(g);
 value(g,'activeWorld',1);value(g,'musicVoices.size',0);
 g.run('tick(25000)');value(g,'musicWorld',1);value(g,'musicStep',1);
 assert(first.every(v=>v.disconnected));
 for(let i=50;i<200;i++)place(g);
 value(g,'activeWorld',3);g.run('tick(25000)');value(g,'musicWorld',3);
 g.run('finish("miss")');value(g,'musicVoices.size',0);g.run('window.stackUpSuspend()');
 value(g,'state','result');value(g,'data.coins',600);
 g.node('rewardAd').click();value(g,'musicVoices.size',0);
 g.node('toHome').click();g.node('settingsBtn').click();
 g.node('music').onchange({target:{checked:false}});
 g.node('musicVolume').oninput({target:{value:'25'}});
 g.node('sndVolume').oninput({target:{value:'40'}});
 g.node('hap').onchange({target:{checked:false}});
 const saved=JSON.parse(g.storage.get('perfect-stack-v1'));
 assert.equal(saved.music,false);assert.equal(saved.musicVolume,.25);assert.equal(saved.soundVolume,.4);assert.equal(saved.haptic,false);
 g.node('menuBack').click();g.node('playBtn').click();g.run('tick(25000)');
 const after=g.hapticLog.length;place(g);assert.equal(g.hapticLog.length,after);
 value(g,'musicVoices.size',0);
}
{
 const g=boot({sound:false},false,true,true);
 value(g,'data.music',false);g.node('playBtn').click();g.run('tick(1000)');
 assert.equal(g.audioLog.length,0);
}
{
 const g=boot({sound:true,music:true},false,true,true);
 g.node('playBtn').click();g.run('tick(1000)');
 place(g);value(g,'audioGroups.length>0&&musicVoices.size>0',true);
 g.document.hidden=true;g.listeners.get('document:visibilitychange')();
 value(g,'audioGroups.length',0);value(g,'musicVoices.size',0);
 assert.equal(g.hapticLog.at(-1),0);
}
console.log('PASS: S07 independent music/SFX, bounded scheduling, world switch, pause, hide and saved settings (mocks).');

// S04: navigation, selection persistence, unlocked world guard and ad isolation.
{
 const g=boot({worldHigh:50,bests:{classic:12,time:8,combo:5},skin:0},true);
 const choice=(key,value)=>{const b=g.node(key+value);b.dataset={[key]:String(value)};return b};
 g.selections.set('[data-mode]',['classic','time','combo'].map(v=>choice('mode',v)));
 g.selections.set('[data-choice]',Array.from({length:6},(_,i)=>choice('choice',i)));
 g.selections.set('[data-world]',Array.from({length:4},(_,i)=>choice('world',i)));
 assert.equal(g.node('homeBest').textContent,12);
 assert.equal(g.node('homeWorld').textContent,'구름 왕국 · 50층');
 assert.equal(g.node('homeGoal').textContent,'성층권까지 50층');
 assert.equal(g.node('homeTip').classList.contains('hidden'),false);
 g.node('homeTipHide').click();value(g,'data.hideHomeTip',true);
 assert.equal(g.node('homeTip').classList.contains('hidden'),true);
 g.node('recordBtn').click();g.node('helpBtn').click();value(g,'state','menu');assert.equal(g.screens.at(-1),'menu');
 g.node('toggleHomeTip').click();value(g,'data.hideHomeTip',false);
 value(g,'window.stackUpBack()',true);value(g,'state','home');
 assert.equal(g.node('homeTip').classList.contains('hidden'),false);
 g.node('recordBtn').click();value(g,'state','menu');
 assert(g.node('menuBody').innerHTML.includes('최고 도달 50층'));
 assert(g.node('menuBody').innerHTML.includes('12층'));
 g.node('menuBack').click();value(g,'state','home');
 g.node('modeBtn').click();g.node('modetime').click();value(g,'data.mode','time');value(g,'state','home');
 assert.equal(g.node('homeBest').textContent,8);
 g.node('skinBtn').click();g.node('choice4').click();value(g,'data.skin',4);value(g,'state','menu');
 assert.equal(g.node('choice4').classList.contains('selected'),true);
 g.node('menuBack').click();
 g.node('themeBtn').click();g.node('world3').click();value(g,'data.worldPreview',-1);value(g,'state','menu');
 g.node('world1').click();value(g,'data.worldPreview',1);value(g,'state','home');
 g.node('themeBtn').click();g.node('autoWorld').click();value(g,'data.worldPreview',-1);
 g.node('settingsBtn').click();value(g,'state','menu');assert(g.node('menuBody').innerHTML.includes('musicVolume'));
 g.node('music').onchange({target:{checked:false}});g.node('menuBack').click();
 const saved=JSON.parse(g.storage.get('perfect-stack-v1'));
 assert.equal(saved.skin,4);assert.equal(saved.mode,'time');assert.equal(saved.worldPreview,-1);assert.equal(saved.music,false);
 g.node('playBtn').click();value(g,'state','play');
 value(g,'openMenu("x","y")',false);value(g,'state','play');
 place(g);g.run('finish();revealResult()');value(g,'state','result');
 const coins=g.run('data.coins');
 g.node('rewardAd').click();value(g,'rewardRun.pending>0',true);
 g.node('resultSkin').click();value(g,'state','menu');value(g,'menuOrigin','result');
 value(g,'rewardRun.pending',0);assert.equal(g.cancelled.length,1);
 g.node('choice2').click();value(g,'data.skin',2);
 value(g,'window.stackUpBack()',true);value(g,'state','result');value(g,'data.coins',coins);
 assert.equal(g.screens.at(-1),'result');value(g,'rewardRun.claimed',false);
 g.node('retry').click();value(g,'state','play');value(g,'score',0);
}
console.log('PASS: S04 standalone menu back stack, mode/skin/world selection, help persistence, result reward isolation.');

// S08b production integration: real menu, one-key persistence, failure and reload.
{
 const g=boot({coins:3170,skin:2,bests:{classic:50},ownedSkinIds:['future-skin'],skinCatalogVersion:1});
 const buttons=Array.from({length:6},(_,i)=>{const n=g.node('s08skin'+i);n.dataset={choice:String(i)};return n});
 g.selections.set('[data-choice]',buttons);
 g.node('skinBtn').click();value(g,'state','menu');
 const before=g.storage.get('perfect-stack-v1'),count=g.writeCount();
 assert(!g.node('menuBody').innerHTML.includes('목재'));
 assert.equal((g.node('menuBody').innerHTML.match(/data-choice=/g)||[]).length,6);
 value(g,'applySkinAction("purchase","wood").code','disabled');
 value(g,'applySkinAction("equip","wood").code','unavailable');
 assert.equal(g.writeCount(),count);
 g.setWriteFailure(true);buttons[4].click();
 value(g,'data.skin',2);value(g,'data.coins',3170);
 assert.equal(g.storage.get('perfect-stack-v1'),before);
 assert.equal(buttons[4].classList.contains('selected'),false);
 assert.match(g.node('skinNotice').textContent,/저장하지 못했/);
 g.setWriteFailure(false);buttons[4].click();
 value(g,'data.skin',4);value(g,'data.equippedSkinId','marble');
 value(g,'data.coins',3170);value(g,'skinEngine.effectiveIndex(data)',4);
 assert.equal(g.writeCount(),count+1);
 assert.equal(buttons[4].classList.contains('selected'),true);
 buttons[4].click();assert.equal(g.writeCount(),count+1);
 const saved=JSON.parse(g.storage.get('perfect-stack-v1'));
 assert.deepEqual(saved.ownedSkinIds,['future-skin']);
 assert.equal(saved.bests.classic,50);
 const again=boot(saved);
 value(again,'skinEngine.effectiveIndex(data)',4);
 value(again,'data.coins',3170);
 g.node('menuBack').click();g.node('playBtn').click();
 value(g,'applySkinAction("equip","neon").code','invalid_state');
 place(g);g.run('finish();revealResult()');value(g,'data.coins',3173);
}
{
 const g=boot({coins:900,skin:8,equippedSkinId:'future-skin',ownedSkinIds:['future-skin']});
 value(g,'skinEngine.effectiveIndex(data)',0);
 g.node('skinBtn').click();
 assert.match(g.node('menuBody').innerHTML,/data-choice="0" aria-pressed="true"/);
 const saved=JSON.parse(g.storage.get('perfect-stack-v1'));
 assert.equal(saved.equippedSkinId,'future-skin');
 assert.equal(saved.skin,8);
 assert.deepEqual(saved.ownedSkinIds,['future-skin']);
 assert.equal(saved.coins,900);
}
console.log('PASS: S08b production sale gate, atomic free equip, storage failure, reload and future skin fallback.');

// S05c: real placements drive a large independent announcement every perfect.
{
 const g=boot({},false,false);
 g.node('playBtn').click();
 for(let i=1;i<=25;i++){
  place(g);
  assert.equal(g.node('perfectHeadline').textContent,'PERFECT!');
  assert.equal(g.node('perfectChain').textContent,i===1?'':'× '+i+' COMBO');
  assert.equal(g.node('perfectChain').classList.contains('hidden'),i===1);
  assert.equal(g.node('flash').classList.contains('milestone'),i%5===0);
  assert.equal(g.node('flash').classList.contains('pop'),true);
  assert.equal(g.node('perfectRecovery').classList.contains('hidden'),true);
  value(g,'landings.length<=8&&particles.length<=160',true);
 }
 place(g,8);assert.equal(g.node('flash').classList.contains('pop'),false);
 place(g);assert.equal(g.node('perfectChain').classList.contains('hidden'),true);
 g.run('finish();window.stackUpSuspend()');value(g,'state','result');value(g,'data.coins',79);
 g.node('retry').click();assert.equal(g.node('flash').classList.contains('pop'),false);
}
console.log('PASS: S05c actual perfect banner, escalating combos, reset/retry and visual caps.');

// S09b production integration: normal end only, same-key commit and day guard.
{
 const g=boot({coins:100,bests:{classic:50,time:50,combo:10},worldHigh:50},true);
 value(g,'data.progressV1.dayKey','2026-12-15');
 g.node('playBtn').click();place(g);g.run('home()');
 value(g,'data.progressV1.daily.floors',0);
 for(let i=0;i<3;i++){
  g.node('playBtn').click();for(let j=0;j<20;j++)place(g);
  g.run('finish();finish();revealResult()');
  value(g,'data.progressV1.daily.qualifiedRuns',i+1);
  value(g,'data.progressV1.daily.floors',(i+1)*20);
  value(g,'data.progressV1.lifetime.perfects',(i+1)*20);
  g.node('toHome').click();
 }
 value(g,'data.coins',280);
 const stored=JSON.parse(g.storage.get('perfect-stack-v1'));
 assert.equal(stored.progressV1.daily.floors,60);
 assert.equal(stored.coins,280);
 g.node('missionBtn').click();value(g,'state','menu');
 assert(g.node('menuBody').innerHTML.includes('3/3 달성'));
 assert(!g.node('menuBody').innerHTML.includes('data-claim='));
 value(g,'claimDaily("daily_runs").code','disabled');value(g,'data.coins',280);
 g.node('badgesBtn').click();assert(g.node('menuBody').innerHTML.includes('5/12 업적 달성'));
 assert(g.node('menuBody').innerHTML.includes('세계 탐험 2/4'));
 g.node('backMissions').click();value(g,'window.stackUpBack()',true);value(g,'state','home');
 g.node('playBtn').click();for(let j=0;j<5;j++)place(g);
 g.setDay(2026,12,16);g.run('finish();revealResult()');
 value(g,'data.progressV1.dayKey','2026-12-16');
 value(g,'data.progressV1.daily.floors',0);value(g,'data.progressV1.lifetime.perfects',65);
 assert.match(g.node('progressNotice').textContent,/누적 업적/);
 g.node('toHome').click();g.setDay(2026,12,15);g.node('missionBtn').click();
 assert(g.node('menuBody').innerHTML.includes('잠겼습니다'));
 g.node('menuBack').click();g.node('playBtn').click();place(g);g.run('finish();revealResult()');
 value(g,'data.progressV1.daily.floors',0);value(g,'data.progressV1.lifetime.perfects',66);
 g.node('toHome').click();g.setDay(2026,12,16);g.node('missionBtn').click();
 assert(!g.node('menuBody').innerHTML.includes('잠겼습니다'));
}
{
 const g=boot({coins:12},true);
 g.node('playBtn').click();for(let j=0;j<5;j++)place(g);
 const before=g.storage.get('perfect-stack-v1');
 g.setWriteFailure(true);g.run('finish();revealResult()');
 value(g,'data.coins',27);value(g,'data.progressV1.daily.floors',0);
 assert.equal(g.storage.get('perfect-stack-v1'),before);
 assert.match(g.node('progressNotice').textContent,/저장하지 못했/);
 g.setWriteFailure(false);g.node('rewardAd').click();
 const id=g.requests.at(-1);g.run('window.stackUpRewardComplete('+id+',true,"earned")');
 value(g,'data.coins',42);value(g,'data.progressV1.daily.floors',0);
 g.node('toHome').click();g.node('playBtn').click();place(g);g.run('finish();revealResult()');
 value(g,'data.progressV1.daily.floors',1);value(g,'data.coins',45);
 const again=boot(JSON.parse(g.storage.get('perfect-stack-v1')));
 value(again,'data.progressV1.daily.floors',1);value(again,'data.coins',45);
}
{
 const g=boot({coins:20,progressV1:{version:2,unknown:'preserve'}});
 g.node('missionBtn').click();assert(g.node('menuBody').innerHTML.includes('읽거나 저장할 수 없습니다'));
 g.node('menuBack').click();g.node('playBtn').click();place(g);g.run('finish();revealResult()');
 value(g,'data.coins',23);value(g,'data.progressV1.version',2);
 assert.equal(JSON.parse(g.storage.get('perfect-stack-v1')).progressV1.unknown,'preserve');
}
console.log('PASS: S09b actual mission navigation, completion, midnight/rollback, save failure, ad isolation and reload.');

// S10: locale switching, dynamic screens, save failure, reload, and device fallback.
{
 const g=boot({coins:25,worldHigh:50,bests:{classic:50}},true,true,false,'en-US');
 value(g,'uiLanguage','en');assert.equal(g.node('homeWorld').textContent,'Cloud Kingdom · 50 floors');
 g.node('settingsBtn').click();assert.equal(g.node('menuTitle').textContent,'Settings');
 assert(g.node('menuBody').innerHTML.includes('SFX volume'));
 g.node('languageSelect').onchange({target:{value:'ja'}});
 value(g,'uiLanguage','ja');assert.equal(g.node('menuTitle').textContent,'設定');
 assert.equal(JSON.parse(g.storage.get('perfect-stack-v1')).language,'ja');
 g.setWriteFailure(true);g.node('languageSelect').onchange({target:{value:'ko'}});
 value(g,'uiLanguage','ja');value(g,'data.language','ja');
 assert(g.node('languageNotice').textContent.includes('保存できません'));
 g.setWriteFailure(false);g.node('menuBack').click();
 assert.equal(g.node('homeGoal').textContent,'成層圏まであと50階');
 g.node('missionBtn').click();assert.equal(g.node('menuTitle').textContent,'今日のミッション');value(g,'menuPage','missions');
 assert(g.node('menuBody').innerHTML.includes('累計60階を積む'));
 g.node('badgesBtn').click();assert.equal(g.node('menuTitle').textContent,'コレクション');
 g.node('backMissions').click();g.node('menuBack').click();
 g.node('playBtn').click();for(let i=0;i<5;i++)place(g);g.run('finish();revealResult()');
 assert.equal(g.node('endReason').textContent,'チャレンジ終了');value(g,'data.coins',40);
 g.node('resultDetails').click();assert(g.node('panel').innerHTML.includes('到達階数'));g.node('closeModal').click();
 const again=boot(JSON.parse(g.storage.get('perfect-stack-v1')),false,true,false,'en-US');value(again,'uiLanguage','ja');value(again,'data.coins',40);
 again.node('settingsBtn').click();again.node('languageSelect').onchange({target:{value:''}});value(again,'uiLanguage','en');
 assert.equal(again.node('menuTitle').textContent,'Settings');
}
for(const [device,language] of [['ja-JP','ja'],['ko-KR','ko'],['fr-FR','en']]){const g=boot({},false,true,false,device);value(g,'uiLanguage',language);}
console.log('PASS: S10 language selection, locale fallback, localized dynamic screens and persistence.');

// S11a: all menu transitions must notify native; cancelled requests cannot pay a later run.
for(const language of ['ko','en','ja']){
 const g=boot({coins:10,language},true);
 for(const id of ['settingsBtn','recordBtn','skinBtn','themeBtn','missionBtn','modeBtn']){
  g.node(id).click();value(g,'state','menu');assert.equal(g.screens.at(-1),'menu');
  g.node('rewardAd').click();assert.equal(g.requests.length,0);
  g.node('menuBack').click();assert.equal(g.screens.at(-1),'home');
 }
 g.node('playBtn').click();assert.equal(g.screens.at(-1),'hud');
 g.node('pauseBtn').click();assert.equal(g.screens.at(-1),'modal');
 g.node('closeModal').click();assert.equal(g.screens.at(-1),'hud');
 place(g);g.run('finish();revealResult()');assert.equal(g.screens.at(-1),'result');
 value(g,'data.coins',13);
 g.node('rewardAd').click();const old=g.requests.at(-1);
 g.node('resultSkin').click();assert.equal(g.screens.at(-1),'menu');assert.equal(g.cancelled.at(-1),old);
 g.node('menuBack').click();g.node('rewardAd').click();const current=g.requests.at(-1);assert.notEqual(old,current);
 g.run('window.stackUpRewardComplete('+old+',true,"earned")');value(g,'data.coins',13);
 g.run('window.stackUpRewardComplete('+current+',false,"unavailable")');value(g,'data.coins',13);
 g.node('rewardAd').click();const earned=g.requests.at(-1);
 g.run('window.stackUpRewardComplete('+earned+',true,"earned");window.stackUpRewardComplete('+earned+',true,"earned")');
 value(g,'data.coins',16);value(g,'data.progressV1.daily.floors',1);
 g.node('rewardAd').click();assert.equal(g.requests.length,3);
 const saved=JSON.parse(g.storage.get('perfect-stack-v1'));assert.equal(saved.coins,16);
}
console.log('PASS: S11a three-language screen routing, cancellation, no-fill, late and duplicate callbacks.');

// S12: optional WebGL renderer consumes snapshots without owning the simulation.
{
  const g = boot({coins:12},true);
  value(g,'data.webgl3d === true',false);
  g.run(`let frames=[],disposals=0,creates=0,broken=false;
    ctx.drawImage=()=>{};
    window.StackUpWebGL={load:async()=>true,create:()=>{creates++;return {
      render(frame){frames.push(frame);return broken?null:{}},dispose(){disposals++}
    }}}`);
  g.node('settingsBtn').click();
  g.node('webgl3d').onchange({target:{checked:true}});
  await g.run('prepareWebGL()');
  value(g,'webglState','ready');
  assert.equal(JSON.parse(g.storage.get('perfect-stack-v1')).webgl3d,true);
  g.node('menuBack').click();
  g.node('playBtn').click();
  value(g,'drawWebGLBlocks()',true);
  value(g,'frames.at(-1).blocks.length',2);
  value(g,'frames.at(-1).blocks[1].role','moving');
  value(g,'creates',1);
  for(let i=0;i<205;i++)place(g);
  value(g,'drawWebGLBlocks()',true);
  value(g,'frames.at(-1).blocks.length',24);
  value(g,'score',205);
  value(g,'data.worldHigh',205);
  g.run('broken=true');
  value(g,'drawWebGLBlocks()',false);
  value(g,'webglState','failed');
  value(g,'disposals',1);
  value(g,'drawWebGLBlocks()',false);
  place(g,1000);
  for(let t=1000;t<3500;t+=20)g.run('tick('+t+')');
  value(g,'state','result');
  value(g,'data.bests.classic',205);
  // Reward callback behavior remains owned by the existing result state.
  assert(g.screens.includes('result'));
  g.node('rewardAd').click();
  assert.equal(g.requests.length,1);
}
{
  const g=boot();
  g.run('window.StackUpWebGL={load:async()=>false}');
  g.node('settingsBtn').click();
  g.node('webgl3d').onchange({target:{checked:true}});
  await g.run('prepareWebGL()');
  value(g,'webglState','failed');
  assert.match(g.node('webglStatus').textContent,/2D/);
  g.node('webgl3d').onchange({target:{checked:false}});
  value(g,'webglState','off');
  assert.equal(JSON.parse(g.storage.get('perfect-stack-v1')).webgl3d,false);
  // Late library resolution after disabling the preference must not re-enable it.
  g.run('let completeLoad;window.StackUpWebGL={load:()=>new Promise(resolve=>completeLoad=resolve)};data.webgl3d=true;let inFlight=prepareWebGL();data.webgl3d=false;stopWebGL();completeLoad(true)');
  await g.run('inFlight');
  value(g,'webglState','off');
}
console.log('PASS: S12 opt-in renderer, snapshot bounds, unchanged 205-floor gameplay, reward routing, failure and async disable (VM).');
