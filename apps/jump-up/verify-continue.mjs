import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('./app/src/main/assets/',import.meta.url);
const read=n=>fs.readFileSync(new URL(n,dir),'utf8');
const html=read('index.html'),game=read('game.js'),ui=read('ui.js');
const api=new Function(game+';return {makeGame,tap,impact,continueRun,canContinue,settleRun,assistedState,flightFor,MAX_HEIGHT}')();
const wallet=coins=>({coins,bestScore:20,best:3,bestCombo:0,actualBest:3,clearCount:0,bestClearTime:0,...api.assistedState({})});
function dead(){const g=api.makeGame();for(let i=0;i<7;i++){g.elapsed=api.flightFor(g);api.tap(g)}for(let i=0;i<3;i++)api.impact(g,'miss');return g;}
let g=dead(),d=wallet(99);assert(api.canContinue(g));assert(!api.continueRun(g,d,'coin'));assert.equal(d.coins,99);d.coins=200;const before={score:g.score,height:g.height,coins:g.coins,jumps:g.jumps};assert(api.continueRun(g,d,'coin'));assert.equal(d.coins,100);assert.equal(g.lives,1);assert(!g.done);assert.equal(g.elapsed,0);for(const k of Object.keys(before))assert.equal(g[k],before[k]);assert(!api.continueRun(g,d,'coin'));assert(!api.settleRun(g,d,900));api.impact(g,'miss');assert(g.done&&!api.canContinue(g));assert(api.settleRun(g,d,900));assert.equal(d.bestScore,20);assert.equal(d.actualBest,3);assert.equal(d.assistedBestScore,g.score);assert.equal(d.assistedBestHeight,900);assert.equal(d.coins,100+g.coins);assert(!api.settleRun(g,d,1000));assert.equal(d.coins,100+g.coins);
g=dead();d=wallet(0);assert(api.continueRun(g,d,'ad'));assert.equal(d.coins,0);g.done=true;g.cleared=true;g.playTime=360;assert(api.settleRun(g,d,api.MAX_HEIGHT));assert.equal(d.clearCount,0);assert.equal(d.assistedClearCount,1);assert.equal(d.assistedBestClearTime,360);
g=dead();d=wallet(100);assert(api.settleRun(g,d,80));assert.equal(d.bestScore,g.score);assert.equal(d.actualBest,80);assert(!api.canContinue(g));assert(!api.continueRun(g,d,'coin'));assert.equal(d.assistedBestScore,0);
assert.equal(api.assistedState({assistedBestScore:-1,assistedBestHeight:Infinity,assistedBestClearTime:-1}).assistedBestScore,0);
console.log('PASS model: balance, 1-life revive, no second revive, no early or duplicate payout, score/height/clear segregation, saved fields');
// Execute the actual UI in a deterministic DOM/bridge harness. No device rendering.
const elements=new Map(),store=new Map(),events=[];
function elem(id){if(elements.has(id))return elements.get(id);const cls=new Set();const e={id,textContent:'',disabled:false,dataset:{},style:{setProperty(){}},children:Array.from({length:15},()=>({classList:{toggle(){}}})),classList:{toggle(k,v){if(v===undefined)v=!cls.has(k);v?cls.add(k):cls.delete(k)},add(k){cls.add(k)},remove(k){cls.delete(k)},contains(k){return cls.has(k)}},getContext(){return new Proxy({},{get(){return ()=>{}}})},setAttribute(){},addEventListener(){},getBoundingClientRect(){return {width:390,height:844,bottom:200,top:0}},offsetWidth:390};elements.set(id,e);return e;}
for(const m of html.matchAll(/id="([^"]+)"/g))elem(m[1]);
const window={addEventListener(){},JumpUpRewardAds:{show(id){events.push(id)},cancel(){},screen(){}}};const document={getElementById:elem,addEventListener(){},hidden:false};const ctx=vm.createContext({window,document,navigator:{},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},requestAnimationFrame(){},console,Math,Image:class{set src(v){}},matchMedia:()=>({matches:false})});
for(const n of ['game.js','effects.js','sound.js','ui.js'])vm.runInContext(read(n),ctx,{filename:n});const run=s=>vm.runInContext(s,ctx);const ok=s=>assert(run(s),s);
run(`art.ready=true; data.coins=200; data.bestScore=20; start(); gate.ready=0; for(let i=0;i<7;i++){g.elapsed=flightFor(g);action()} for(let i=0;i<3;i++){g.elapsed=0;action()}`);ok("continueOffer && state==='result' && !g.settled && data.coins===200 && data.bestScore===20");assert(!elem('continuePanel').classList.contains('hidden'));
run(`requestContinueAd()`);assert.equal(events.length,1);let id=events[0];run(`window.jumpUpRewardComplete(${id},false)`);ok('continueOffer&&!continueAdId&&data.coins===200');run(`window.jumpUpRewardComplete(${id},true)`);ok('continueOffer&&!g.continued');
run(`$('continueCoin').onclick()`);ok("state==='play'&&g.continued&&g.lives===1&&data.coins===100");run(`gate.ready=0;g.elapsed=0;action()`);ok("state==='result'&&g.settled&&!continueOffer&&data.bestScore===20&&data.assistedBestScore===g.score&&data.coins===100+g.coins");assert.match(elem('resultMode').textContent,/이어하기 기록/);
run(`const paidBalance=data.coins;finalizeRun();`);ok('data.coins===paidBalance');run(`requestAd()`);id=events.at(-1);run(`window.jumpUpRewardComplete(${id},true)`);ok('data.coins===paidBalance+g.coins');run(`window.jumpUpRewardComplete(${id},true)`);ok('data.coins===paidBalance+g.coins');
run(`start();gate.ready=0;for(let i=0;i<3;i++){g.elapsed=0;action()}requestContinueAd()`);id=events.at(-1);run(`window.jumpUpRewardComplete(${id},true)`);ok('g.continued&&state==="play"&&g.lives===1');run(`window.jumpUpRewardComplete(${id},true)`);ok('g.lives===1');
run(`start();gate.ready=0;for(let i=0;i<3;i++){g.elapsed=0;action()} window.jumpUpBack()`);ok('g.settled&&!g.continued&&!continueOffer');
console.log('PASS UI harness: offer, canceled/stale ad, coin revive, duplicate settlement, duplicate double reward, successful mock ad, back finalizes');
run(`start();gate.ready=0;g.height=gateCeiling(BREAKTHROUGHS[0]);g.elapsed=0;refresh()`);assert(!elem('bossBand').classList.contains('hidden'));assert(elem('normalSuperBand').classList.contains('hidden'));assert.equal(elem('bossCount').textContent,'0/5');run(`g.elapsed=flightFor(g);action()`);assert.equal(elem('bossCount').textContent,'1/5');run(`for(let i=0;i<4;i++){g.elapsed=flightFor(g);action()}`);assert(elem('bossBand').classList.contains('hidden'));assert(!elem('normalSuperBand').classList.contains('hidden'));ok('g.gateIndex===1');console.log('PASS UI harness: boss entry, progress, exit and normal meter restoration');
// v0.14.2: real event-time synchronization with the original DOM harness.
run(`start(); gate.ready=0; g.gateIndex=4; g.height=gateCeiling(BREAKTHROUGHS[4]); last=1000; g.elapsed=flightFor(g)-.030; action({timeStamp:1020})`);
ok("g.last==='perfect' && g.gateProgress===1 && g.timingStats.taps===1 && g.lastTiming.ms===10 && last===1020");
assert.equal(elem('bossCount').textContent,'1/15');
run(`stepPlay(.010)`);ok('Math.abs(g.elapsed-.01)<1e-9');
run(`last=2000; g.elapsed=flightFor(g)-.04; action({timeStamp:2005})`);ok("g.last==='good' && g.gateProgress===0 && g.gateBest[4]===1 && g.timingStats.early===1");assert.match(elem('judgmentCombo').textContent,/빠름 35ms/);
run(`last=3000; g.elapsed=flightFor(g)+.04; action({timeStamp:3005})`);ok("g.last==='good' && g.timingStats.late===1");assert.match(elem('judgmentCombo').textContent,/늦음 45ms/);
run(`last=4000; g.elapsed=flightFor(g)+windowFor(g).good-.005; action({timeStamp:4020})`);ok("g.last==='miss' && g.timingStats.timeout===1 && g.timingStats.taps===3 && g.impacts===4 && g.lives===2");assert.equal(elem('judgmentCombo').textContent,'시간 초과');
run(`g.elapsed=0;action();g.elapsed=0;action()`);ok('continueOffer && !g.settled');assert.match(elem('timingSummary').textContent,/평균 착지 오차 .*빠름 3 \/ 늦음 1 \/ 미입력 1/);assert.match(elem('gateSummary').textContent,/관문 4\/5.*블랙홀 진입 최고 1\/15/);
run(`data.coins=200; resumeContinue('coin')`);ok('g.gateBest[4]===1 && g.timingStats.timeout===1 && g.lastTiming===null');
run(`start()`);ok('g.gateBest.every(x=>x===0) && g.timingStats.taps===0 && g.lastTiming===null');
console.log('PASS timing UI: event-time correction, remainder, early/late, no double timeout, best gate across continue, new run reset');
