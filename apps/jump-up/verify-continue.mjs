import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('./app/src/main/assets/',import.meta.url);
const read=n=>fs.readFileSync(new URL(n,dir),'utf8');
const html=read('index.html'),game=read('game.js'),ui=read('ui.js');
const api=new Function(game+';return {makeGame,tap,impact,continueRun,canContinue,settleRun,assistedState,flightFor,nextScoreTarget,timingAdvice,MAX_HEIGHT}')();
const wallet=coins=>({coins,bestScore:20,best:3,bestCombo:0,actualBest:3,clearCount:0,bestClearTime:0,...api.assistedState({})});
function dead(){const g=api.makeGame();for(let i=0;i<7;i++){g.elapsed=api.flightFor(g);api.tap(g)}for(let i=0;i<3;i++)api.impact(g,'miss');return g;}
let g=dead(),d=wallet(99);assert(api.canContinue(g));assert(!api.continueRun(g,d,'coin'));assert.equal(d.coins,99);d.coins=200;const before={score:g.score,height:g.height,coins:g.coins,jumps:g.jumps};assert(api.continueRun(g,d,'coin'));assert.equal(d.coins,100);assert.equal(g.lives,1);assert(!g.done);assert.equal(g.elapsed,0);for(const k of Object.keys(before))assert.equal(g[k],before[k]);assert(!api.continueRun(g,d,'coin'));assert(!api.settleRun(g,d,900));api.impact(g,'miss');assert(g.done&&!api.canContinue(g));assert(api.settleRun(g,d,900));assert.equal(d.bestScore,20);assert.equal(d.actualBest,3);assert.equal(d.assistedBestScore,g.score);assert.equal(d.assistedBestHeight,900);assert.equal(d.coins,100+g.coins);assert(!api.settleRun(g,d,1000));assert.equal(d.coins,100+g.coins);
g=dead();d=wallet(0);assert(api.continueRun(g,d,'ad'));assert.equal(d.coins,0);g.done=true;g.cleared=true;g.playTime=360;assert(api.settleRun(g,d,api.MAX_HEIGHT));assert.equal(d.clearCount,0);assert.equal(d.assistedClearCount,1);assert.equal(d.assistedBestClearTime,360);
g=dead();d=wallet(100);assert(api.settleRun(g,d,80));assert.equal(d.bestScore,g.score);assert.equal(d.actualBest,80);assert(!api.canContinue(g));assert(!api.continueRun(g,d,'coin'));assert.equal(d.assistedBestScore,0);
assert.equal(api.assistedState({assistedBestScore:-1,assistedBestHeight:Infinity,assistedBestClearTime:-1}).assistedBestScore,0);
console.log('PASS model: balance, 1-life revive, no second revive, no early or duplicate payout, score/height/clear segregation, saved fields');
// Execute the actual UI in a deterministic DOM/bridge harness. No device rendering.
const elements=new Map(),store=new Map(),events=[],screens=[];
function elem(id){if(elements.has(id))return elements.get(id);const cls=new Set();const e={id,textContent:'',disabled:false,dataset:{},style:{setProperty(){}},children:Array.from({length:15},()=>({classList:{toggle(){}}})),classList:{toggle(k,v){if(v===undefined)v=!cls.has(k);v?cls.add(k):cls.delete(k)},add(k){cls.add(k)},remove(k){cls.delete(k)},contains(k){return cls.has(k)}},getContext(){return new Proxy({},{get(){return ()=>{}}})},setAttribute(){},addEventListener(){},getBoundingClientRect(){return {width:390,height:844,bottom:200,top:0}},offsetWidth:390};elements.set(id,e);return e;}
for(const m of html.matchAll(/id="([^"]+)"/g))elem(m[1]);
const window={addEventListener(){},JumpUpRewardAds:{show(id){events.push(id)},cancel(){},screen(name){screens.push(name)}}};const document={getElementById:elem,addEventListener(){},hidden:false};const ctx=vm.createContext({window,document,navigator:{},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},requestAnimationFrame(){},console,Math,performance,Image:class{set src(v){}},matchMedia:()=>({matches:false})});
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

// Practice uses the normal timing model while isolating all progression and native ad surfaces.
run(`home();const beforePractice=JSON.stringify(data),beforeSave=localStorage.getItem('jump-up-v1');$('practiceBtn').onclick()`);
ok("state==='modal'");
assert.match(elem('panel').innerHTML,/practice-4.*블랙홀 진입 · 15회/);
assert.equal(screens.at(-1),'modal');
run(`$('practice-4').onclick();gate.ready=0;g.elapsed=flightFor(g)/2;refresh()`);
ok("state==='play' && g.practiceGate===4 && g.gateIndex===4 && !recordRun.target && !skyRun.node");
assert.equal(screens.at(-1),'hud');
assert.equal(elem('bossCount').textContent,'0/15');
run(`g.elapsed=flightFor(g);action();for(let i=0;i<3;i++){g.elapsed=0;action()}`);
ok("state==='result' && g.gateBest[4]===1 && !continueOffer && !rewardRun");
assert.equal(screens.at(-1),'modal');
assert.equal(elem('gateSummary').textContent,'최고 연속 PERFECT 1/15');
assert.equal(elem('resultTitle').textContent,'연습 종료');
assert.match(elem('timingSummary').textContent,/평균 착지 오차/);
assert(elem('continuePanel').classList.contains('hidden'));
assert(elem('rewardAd').classList.contains('hidden'));
run(`$('retry').onclick();gate.ready=0`);
ok("state==='play' && g.practiceGate===4 && g.gateBest[4]===0 && g.lives===3");
run(`for(let i=0;i<15;i++){g.elapsed=flightFor(g);action()}`);
ok("state==='result' && g.gateBest[4]===15 && !g.ending && !g.cleared && !g.coins && !g.score");
assert.equal(elem('resultTitle').textContent,'연습 성공!');
assert.equal(elem('gateSummary').textContent,'최고 연속 PERFECT 15/15');
ok("JSON.stringify(data)===beforePractice && localStorage.getItem('jump-up-v1')===beforeSave");
run(`$('toHome').onclick();$('skinBtn').onclick()`);
assert.equal(screens.at(-1),'modal');
run(`home();$('play').onclick()`);
ok("state==='play' && g.practiceGate===null && g.gateIndex===0 && g.height===3");
assert.equal(elem('result').dataset.practice,'false');
console.log('PASS practice UI: picker, native ad screen isolation, fail/retry/success, timing, no save changes, regular run reset');

// Goals use the historic score for comparison and the actual result for the next target.
for(const [score,prior,target] of [
 [0,0,100],[50,0,100],[100,0,150],[100,275,300],[150,150,200],[250,150,300],
 [0,149,150],[0,150,200],
 [Number.MAX_SAFE_INTEGER-1,10,Number.MAX_SAFE_INTEGER],
 [Number.MAX_SAFE_INTEGER,10,null],
])assert.equal(api.nextScoreTarget(score,prior),target);
for(const [early,late,timeout,match] of [
 [2,1,0,/빠른 터치/],[0,2,1,/늦은 터치/],[2,0,3,/미입력이 가장/],
 [2,2,1,/가운데/],[1,0,1,/가운데/],[0,0,0,/가운데/],
]){
 const practice=api.makeGame();
 Object.assign(practice.timingStats,{early,late,timeout});
 assert.match(api.timingAdvice(practice),match);
}
const precise=api.makeGame();
precise.elapsed=api.flightFor(precise);
api.tap(precise);
assert.match(api.timingAdvice(precise),/모든 터치가 PERFECT/);

run(`data.bestScore=0; data.assistedBestScore=800; start(); gate.ready=0;
    for (let i=0;i<3;i++){g.elapsed=0;action()}`);
assert(elem('retryGoal').classList.contains('hidden'));
assert(elem('retryTiming').classList.contains('hidden'));
run(`endContinue()`);
assert.equal(elem('retryGoal').textContent,'다음 목표 100점');
assert.match(elem('retryTiming').textContent,/빠른 터치/);
assert(!elem('retryGoal').classList.contains('hidden'));
assert(!elem('retryTiming').classList.contains('hidden'));

run(`data.bestScore=150; start(); g.score=250; g.done=true; finalizeRun()`);
assert.equal(elem('retryGoal').textContent,'이전 최고보다 +100점 · 다음 목표 300점');
ok("data.bestScore===250 && data.assistedBestScore===800");
run(`start(); g.score=250; g.done=true; finalizeRun()`);
assert.equal(elem('retryGoal').textContent,'이전 최고와 동점 · 다음 목표 300점');
run(`start(); g.score=100; g.done=true; finalizeRun()`);
assert.equal(elem('retryGoal').textContent,'이전 최고까지 150점 · 다음 목표 300점');

run(`start(); g.score=100; g.done=true; g.continued=true; finalizeRun()`);
assert.equal(elem('retryGoal').textContent,'이전 최고까지 700점 · 다음 이어하기 목표 850점');
ok("data.bestScore===250 && data.assistedBestScore===800");
run(`start(); g.score=900; g.done=true; g.continued=true; finalizeRun()`);
assert.equal(elem('retryGoal').textContent,'이전 최고보다 +100점 · 다음 이어하기 목표 950점');
ok("data.bestScore===250 && data.assistedBestScore===900");

run(`start(0); gate.ready=0; g.elapsed=flightFor(g); action();
    for(let i=0;i<3;i++){g.elapsed=0;action()}`);
assert.equal(elem('retryGoal').textContent,'다음 연습 목표 · 연속 PERFECT 2회');
run(`start(0); gate.ready=0; for(let i=0;i<5;i++){g.elapsed=flightFor(g);action()}`);
assert.equal(elem('retryGoal').textContent,'다음 연습에서도 연속 PERFECT 5회에 도전');
assert.match(elem('retryTiming').textContent,/모든 터치가 PERFECT/);
ok("data.bestScore===250 && data.assistedBestScore===900");
console.log('PASS retry feedback: fresh/below/tie/new records, separate assisted goals, hidden continue offer, attainable practice targets, timing advice and score cap');
