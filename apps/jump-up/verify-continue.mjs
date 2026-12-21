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
run(`art.ready=true; data.coins=200; data.bestScore=20; start(); gate.ready=0; for(let i=0;i<7;i++){g.elapsed=flightFor(g);action()} for(let i=0;i<3;i++){g.elapsed=0;action()}`);ok("continueOffer && state==='result' && !g.settled && data.coins===200 && data.bestScore===20");assert(!elem('continuePanel').classList.contains('hidden'));assert.equal(elem('resultDetails').open,false);
run(`requestContinueAd()`);assert.equal(events.length,1);let id=events[0];run(`window.jumpUpRewardComplete(${id},false)`);ok('continueOffer&&!continueAdId&&data.coins===200');run(`window.jumpUpRewardComplete(${id},true)`);ok('continueOffer&&!g.continued');
run(`$('continueCoin').onclick()`);ok("state==='play'&&g.continued&&g.lives===1&&data.coins===100");run(`gate.ready=0;g.elapsed=0;action()`);ok("state==='result'&&g.settled&&!continueOffer&&data.bestScore===20&&data.assistedBestScore===g.score&&data.coins===100+g.coins");assert.match(elem('resultMode').textContent,/이어하기 · 별도 기록/);
assert.equal(elem('rewardAd').textContent,'광고 보고 코인 × 2');assert.equal(elem('reward').textContent,'+'+run('formatScore(g.coins)'));assert(!elem('retry').classList.contains('hidden'));assert(!elem('toHome').classList.contains('hidden'));run(`const paidBalance=data.coins;finalizeRun();`);ok('data.coins===paidBalance');run(`requestAd()`);id=events.at(-1);run(`window.jumpUpRewardComplete(${id},true)`);ok('data.coins===paidBalance+g.coins');run(`window.jumpUpRewardComplete(${id},true)`);ok('data.coins===paidBalance+g.coins');
run(`start();gate.ready=0;for(let i=0;i<3;i++){g.elapsed=0;action()}requestContinueAd()`);id=events.at(-1);run(`window.jumpUpRewardComplete(${id},true)`);ok('g.continued&&state==="play"&&g.lives===1');run(`window.jumpUpRewardComplete(${id},true)`);ok('g.lives===1');
run(`start();gate.ready=0;for(let i=0;i<3;i++){g.elapsed=0;action()} window.jumpUpBack();window.jumpUpBack()`);ok('endScene!==null&&!g.settled&&continueOffer');run(`$('gameOverSkip').onclick()`);ok('g.settled&&!g.continued&&!continueOffer');
console.log('PASS UI harness: offer, canceled/stale ad, coin revive, duplicate settlement, duplicate double reward, successful mock ad, back preserves cinematic, explicit result settles');
run(`start();gate.ready=0;g.height=gateCeiling(BREAKTHROUGHS[0]);g.elapsed=0;refresh()`);assert(!elem('bossBand').classList.contains('hidden'));assert(elem('normalSuperBand').classList.contains('hidden'));assert.equal(elem('bossCount').textContent,'0/5');run(`g.elapsed=flightFor(g);action()`);assert.equal(elem('bossCount').textContent,'1/5');run(`for(let i=0;i<4;i++){g.elapsed=flightFor(g);action()}`);assert(elem('bossBand').classList.contains('hidden'));assert(!elem('normalSuperBand').classList.contains('hidden'));ok('g.gateIndex===1');console.log('PASS UI harness: boss entry, progress, exit and normal meter restoration');
// v0.14.2: real event-time synchronization with the original DOM harness.
run(`start(); gate.ready=0; g.gateIndex=4; g.height=gateCeiling(BREAKTHROUGHS[4]); last=1000; g.elapsed=flightFor(g)-.030; action({timeStamp:1020})`);
ok("g.last==='perfect' && g.gateProgress===1 && g.timingStats.taps===1 && g.lastTiming.ms===10 && last===1020");
assert.equal(elem('bossCount').textContent,'1/15');
run(`stepPlay(.010)`);ok('Math.abs(g.elapsed-.01)<1e-9');
run(`last=2000; g.elapsed=flightFor(g)-.04; action({timeStamp:2005})`);ok("g.last==='good' && g.gateProgress===1 && g.gateBest[4]===1 && g.timingStats.early===1");assert.match(elem('judgmentCombo').textContent,/빠름 35ms/);assert.equal(elem('bossCount').textContent,'1/15');
run(`last=3000; g.elapsed=flightFor(g)+.04; action({timeStamp:3005})`);ok("g.last==='good' && g.timingStats.late===1");assert.match(elem('judgmentCombo').textContent,/늦음 45ms/);
run(`last=4000; g.elapsed=flightFor(g)+windowFor(g).good-.005; action({timeStamp:4020})`);ok("g.last==='miss' && g.gateProgress===0 && g.timingStats.timeout===1 && g.timingStats.taps===3 && g.impacts===4 && g.lives===2");assert.equal(elem('judgmentCombo').textContent,'시간 초과');
run(`g.elapsed=0;action();g.elapsed=0;action()`);ok('continueOffer && !g.settled');assert.match(elem('timingSummary').textContent,/평균 착지 오차 .*빠름 3 \/ 늦음 1 \/ 미입력 1/);assert.match(elem('gateSummary').textContent,/관문 4\/5.*블랙홀 진입 최고 1\/15/);
run(`data.coins=200; resumeContinue('coin')`);ok('g.gateBest[4]===1 && g.timingStats.timeout===1 && g.lastTiming===null');
run(`start()`);ok('g.gateBest.every(x=>x===0) && g.timingStats.taps===0 && g.lastTiming===null');
console.log('PASS timing UI: event-time correction, remainder, early/late, no double timeout, best gate across continue, new run reset');

// Practice is no longer a public mode; engine coverage stays in verify-boss and verify-pacing.
assert.doesNotMatch(html,/practiceBtn|data-practice|resultCollection|resultChallenge|actualPeak|costumesBtn/);
assert.doesNotMatch(ui,/practiceMenu|finishPractice|makePracticeGame|fxCostumes|function costumes\(/);
run(`home();const beforeShop=JSON.stringify(data);$('shopBtn').onclick()`);
ok("state==='menuPage' && JSON.stringify(data)===beforeShop");
assert.match(elem('pageBody').innerHTML,/점프 궤적/);
assert.doesNotMatch(elem('pageBody').innerHTML,/기존 의상|fxCostumes/);
run(`closeMenuPage();$('skinBtn').onclick()`);assert.equal(screens.at(-1),'select');
run(`home();$('play').onclick()`);ok("state==='select' && selectStep===0");run(`$('selectSlot1').onclick()`);ok("state==='select' && selectStep===1");run(`$('selectNext').onclick()`);ok("state==='play' && g.practiceGate===null && g.gateIndex===0 && g.height===3");
console.log('PASS streamlined UI: no retired menus, effect shop and character select remain, normal start');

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
assert(elem('retryTiming').classList.contains('hidden'));
assert(elem('resultDetails').classList.contains('hidden'));elem('resultDetails').open=true;run(`endContinue()`);assert.equal(elem('resultDetails').open,false);assert(!elem('resultDetails').classList.contains('hidden'));assert.equal(elem('rewardLabel').textContent,'획득 코인');
run('revealEndScene()');
const detailSave=run('JSON.stringify(data)');const detailReward=elem('reward').textContent;
run("$('resultDetailsToggle').onclick({preventDefault(){}})");
assert.equal(elem('resultDetails').open,true);assert.equal(elem('resultActions').inert,true);assert.equal(elem('resultContent').tabIndex,-1);
elem('resultDetailBody').scrollTop=120;
run("window.jumpUpBack()");ok("state==='result'");assert.equal(elem('resultDetails').open,false);assert.equal(elem('resultActions').inert,false);
run("$('resultDetailsToggle').onclick({preventDefault(){}})");assert.equal(elem('resultDetailBody').scrollTop,0);
run("$('resultDetailsClose').onclick()");assert.equal(elem('resultDetails').open,false);
run("$('resultDetailsToggle').onclick({preventDefault(){}});$('resultDetailOverlay').onclick({target:$('resultDetailOverlay')})");assert.equal(elem('resultDetails').open,false);assert.equal(run('JSON.stringify(data)'),detailSave);assert.equal(elem('reward').textContent,detailReward);
console.log('PASS U01b isolated detail panel, reset, back/close/backdrop and unchanged settlement');

assert.match(elem('retryTiming').textContent,/빠른 터치/);
assert(!elem('retryTiming').classList.contains('hidden'));

run(`data.bestScore=150; start(); g.score=250; g.done=true; finalizeRun()`);
ok("data.bestScore===250 && data.assistedBestScore===800");
run(`start(); g.score=250; g.done=true; finalizeRun()`);
run(`start(); g.score=100; g.done=true; finalizeRun()`);

run(`start(); g.score=100; g.done=true; g.continued=true; finalizeRun()`);
ok("data.bestScore===250 && data.assistedBestScore===800");
run(`start(); g.score=900; g.done=true; g.continued=true; finalizeRun()`);
ok("data.bestScore===250 && data.assistedBestScore===900");

run(`$('retry').onclick()`);ok("state==='play' && g.practiceGate===null && g.height===3 && g.lives===3");
console.log('PASS compact results: hidden details during continue, reset details on finish, separate assisted records, normal retry, timing advice and score cap');

// A normal student miss starts at the fail clip; the actual result keeps its collapse pose.
run(`const drawnStudent=[],resultStudent=[];
    atmosphere=()=>{};
    sprite=(q,x,y,scale,color,pose,flip,variant,id)=>{if(variant===5)(q===ctx?drawnStudent:resultStudent).push(id)};
    data.team=teamIndex([5,0]); start(); gate.ready=0;
    playLayout=playSceneLayout(H,W,180,H-85); g.elapsed=0; action(); draw()`);
ok("state==='play' && !g.done && drawnStudent.at(-1)===44");
run(`g.elapsed=0;action();g.elapsed=0;action();draw();stepEndScene(1.2)`);
ok("state==='result' && continueOffer && g.done && endScene!==null && drawnStudent.at(-1)===47 && resultStudent.at(-1)===47");
assert(elem('resultPanel').classList.contains('hidden'));
run(`resultStudent.length=0;$('gameOverContinue').onclick()`);
ok("endScene===null && resultStudent.at(-1)===47");
assert(!elem('studentResultPose').classList.contains('hidden'));
assert(!elem('scene').classList.contains('hidden'));
run(`endContinue();draw()`);
ok("state==='result' && g.settled && drawnStudent.at(-1)===47 && resultStudent.length===2");
assert(!elem('studentResultPose').classList.contains('hidden'));
run(`start();g.done=true;g.cleared=true;finalizeRun()`);
assert(elem('studentResultPose').classList.contains('hidden'));
run(`data.team=teamIndex([0,1]);start();gate.ready=0;for(let i=0;i<3;i++){g.elapsed=0;action()}`);
assert(elem('studentResultPose').classList.contains('hidden'));
console.log('PASS student sprite transitions from ordinary MISS to persistent collapse on game-over results');

run(`start();g.gateIndex=1;g.height=altitudeEventThreshold(g,0);g.elapsed=flightFor(g);gate.ready=0;action()`);ok('g.eventsEnabled&&g.eventIndex===0');assert.match(elem('routeGoal').textContent,/구름 질주|난기류 버티기/);run(`const activeMission=altitudeEvent(g);for(let j=0;j<activeMission.required;j++){g.elapsed=flightFor(g);action()}`);ok('g.eventBonus===12&&g.eventIndex===-1');assert.match(elem('routeGoal').textContent,/성공! \+12 코인/);run(`g.done=true;finalizeRun()`);assert.match(elem('eventResult').textContent,/\+12 코인/);console.log('PASS actual UI: bonus event entry, completion and collapsed result breakdown');

run(`home();data.coins=1000;effectShop('trail');const shopSnapshot=JSON.stringify(data);$('fx-pick-confetti').onclick()`);ok("shopOpen&&shopItem==='confetti'&&JSON.stringify(data)===shopSnapshot");run(`$('fxCompare').onclick()`);ok('JSON.stringify(data)===shopSnapshot');run(`$('fx-buy-confetti').onclick()`);ok("data.coins===550&&data.cosmeticEquip.trail==='confetti'");run(`$('fx-buy-confetti').onclick()`);ok("data.coins===550&&data.cosmeticEquip.trail===''");run(`$('fx-buy-confetti').onclick();closeMenuPage()`);ok("data.coins===550&&data.cosmeticEquip.trail==='confetti'&&!shopOpen&&state==='home'");console.log('PASS shop UI preview, comparison, purchase, toggle, exit');
run(`home();data.coins=2400;effectShop('aura');`);assert.match(elem('pageBody').innerHTML,/수집 .*\/16종/);run(`$('fx-pick-duckfleet').onclick()`);ok("shopItem==='duckfleet'&&data.coins===2400");run(`$('fx-buy-duckfleet').onclick()`);ok("data.coins===0&&data.cosmeticEquip.aura==='duckfleet'");assert.match(elem('pageBody').innerHTML,/수집 .*\/16종/);run(`closeMenuPage()`);

run(`home();$('challengeBtn').onclick()`);assert.match(elem('pageBody').innerHTML,/오늘의 도전/);run(`$('lifetimeTab').onclick()`);assert.match(elem('pageBody').innerHTML,/첫 구름을 향해/);run(`$('dailyTab').onclick()`);assert.match(elem('pageBody').innerHTML,/판 종료 시 자동 집계/);
run(`home();start();data.daily=dailyState(null,dailyKey());data.coins=1000;g.perfectCount=100;g.superCount=10;g.coins=300;g.eventWins=4;g.gateIndex=5;g.maxCombo=40;g.maxPerfectStreak=40;g.flawlessPeak=100000;runPeak=100000;g.done=true;finalizeRun()`);ok("data.daily.allPaid&&data.coins>=1540&&rewardRun.amount===300");assert.match(elem('dailyResult').textContent,/오늘의 도전 보상/);run(`const dailyPaidBalance=data.coins;finalizeRun()`);ok('data.coins===dailyPaidBalance');run(`requestAd()`);id=events.at(-1);run(`window.jumpUpRewardComplete(${id},true)`);ok('data.coins===dailyPaidBalance+300');console.log('PASS daily UI tabs and reward settlement independent of ad doubling');

run(`home();data.bestScore=12345;data.bestCombo=17;data.actualBest=1234;data.assistedBestScore=678;home();const homeSnapshot=JSON.stringify(data);$('recordBtn').onclick()`);
ok("state==='menuPage'&&JSON.stringify(data)===homeSnapshot");assert.equal(elem('pageTitle').textContent,'최고 기록');assert.match(elem('pageBody').innerHTML,/12,345/);assert.match(elem('pageBody').innerHTML,/최고 콤보/);assert.match(elem('pageBody').innerHTML,/이어하기 최고 점수/);run(`closeMenuPage()`);ok("state==='home'&&JSON.stringify(data)===homeSnapshot");console.log('PASS full-screen home record, no mutation and back navigation');

// Full-screen navigation and native banner screen routing; pause remains an overlay.
for(const [button,title] of [['shopBtn','코인 상점'],['collectionBtn','하늘 발견 도감'],['challengeBtn','도전 과제'],['recordBtn','최고 기록'],['settingsBtn','설정'],['helpBtn','게임 방법']]){
 run("home();$('"+button+"').onclick()");ok("state==='menuPage'");assert.equal(elem('pageTitle').textContent,title);assert.equal(screens.at(-1),'menuPage');assert(elem('modal').classList.contains('hidden'));assert(elem('homeBackdrop').classList.contains('hidden'));assert(!elem('menuPage').classList.contains('hidden'));
 run("window.jumpUpBack()");ok("state==='home'&&!shopOpen");assert.equal(screens.at(-1),'home');
}
run("home();data.coins=249;effectShop('super','','potburst')");assert.match(elem('pageBody').innerHTML,/2,951 코인 부족/);assert.match(elem('pageBody').innerHTML,/id="fx-buy-potburst" class="btn" disabled/);assert(!elem('pageBody').innerHTML.includes('id="fx-buy-nova"'));assert.match(elem('pageBody').innerHTML,/id="fx-pick-nova"/);
run("const staleBuy=$('fx-buy-potburst').onclick; $('fx-pick-nova').onclick(); staleBuy()");ok("shopItem==='nova'&&data.coins===249");run("$('pageBack').onclick();start();gate.ready=0; $('pauseBtn').onclick()");ok("state==='modal'");assert.equal(screens.at(-1),'modal');assert(!elem('modal').classList.contains('hidden'));run("closeModal()");ok("state==='play'");assert.equal(screens.at(-1),'hud');
console.log('PASS six dedicated pages, header/back, native screen routing, selected-only purchase, stale button guard and pause overlay');

run("home();const guideSave=JSON.stringify(data);$('helpBtn').onclick()");ok("state==='menuPage'&&JSON.stringify(data)===guideSave");assert.equal(elem('menuPage').dataset.kind,'guide');assert.match(elem('pageBody').innerHTML,/착지 순간, 딱 한 번/);assert.match(elem('pageBody').innerHTML,/연속 5회/);assert.match(elem('pageBody').innerHTML,/누적 15회/);assert.equal((elem('pageBody').innerHTML.match(/class="guideGate"/g)||[]).length,5);assert.equal((elem('pageBody').innerHTML.match(/<i>P<\/i>/g)||[]).length,7);assert.match(elem('pageBody').innerHTML,/생명 1개 감소/);assert.equal(screens.at(-1),'menuPage');run("window.jumpUpBack()");ok("state==='home'&&JSON.stringify(data)===guideSave");console.log('PASS illustrated help, live engine gate counts, unchanged save and back navigation');

 // Central warnings, cursor-only gust, legacy meteor shake and opt-in vibration.
run(`start();gate.ready=0;const warningCues=[];const originalCue=audio.cue;audio.cue=name=>warningCues.push(name);const warningVibes=[];navigator.vibrate=p=>warningVibes.push(p);data.haptic=true;g.height=gateCeiling(BREAKTHROUGHS[0]);const warningBefore=JSON.stringify(g);refresh();refresh()`);
assert.equal(elem('warningTitle').textContent,'돌발 강풍!');assert.match(elem('warningDetail').textContent,/PERFECT 5회/);
assert(!elem('encounterWarning').classList.contains('hidden'));assert(!elem('timingGauge').classList.contains('encounterShake'));assert.match(elem('difficultyLabel').textContent,/돌풍 · 커서 교란/);ok("gaugeHazard(g).name==='돌풍'");
ok("warningCues.filter(n=>n==='warning').length===1&&warningVibes.length===1&&warningVibes[0].length===3");
run(`clock+=1200;refresh()`);assert(elem('encounterWarning').classList.contains('hidden'));assert(!elem('timingGauge').classList.contains('encounterShake'));ok("warningCues.filter(n=>n==='warning').length===1");
run(`start();gate.ready=0;data.haptic=false;g.height=gateCeiling(BREAKTHROUGHS[0]);refresh()`);ok("warningVibes.length===1&&warningCues.filter(n=>n==='warning').length===2");
run(`g.height=3;g.eventIndex=2;g.eventsEnabled=true;refresh()`);assert.match(elem('warningTitle').textContent,/유성우/);assert(elem('timingGauge').classList.contains('encounterShake'));
run(`g.done=true;refresh();audio.cue=originalCue;home()`);assert(elem('encounterWarning').classList.contains('hidden'));assert(!elem('timingGauge').classList.contains('encounterShake'));
const warningModel=new Function(game+';return {makeGame,encounterWarning,gateCeiling,BREAKTHROUGHS,flightFor,timingGauge}')();
const wg=warningModel.makeGame();wg.height=warningModel.gateCeiling(warningModel.BREAKTHROUGHS[0]);const snapshot=JSON.stringify(wg);const gaugeBefore=warningModel.timingGauge(wg);assert.equal(warningModel.encounterWarning(wg).title,'돌발 강풍!');assert.equal(JSON.stringify(wg),snapshot);assert.deepEqual(warningModel.timingGauge(wg),gaugeBefore);
console.log('PASS central encounter warning, one-shot sound/haptic, gust cursor-only, meteor shake, timeout and unchanged timing model');

 // Dedicated failure cinematic uses existing result settlement, art and audio.
run(`home();start();gate.ready=0;const endingCues=[];const savedEndCue=audio.cue;audio.cue=n=>endingCues.push(n);for(let i=0;i<3;i++){g.elapsed=0;action()}`);
ok("state==='result'&&continueOffer&&endScene!==null&&!g.settled");
assert(!elem('gameOverScene').classList.contains('hidden'));assert(elem('resultPanel').classList.contains('hidden'));assert.equal(screens.at(-1),'hud');assert.match(elem('gameOverGag').textContent,/ · /);
assert.equal(elem('gameOverScore').textContent,run('formatScore(g.score)'));assert.equal(elem('gameOverHeight').textContent,run('formatHeight(runPeak)'));assert.equal(elem('gameOverCombo').textContent,run('formatScore(g.maxCombo)'));assert.match(elem('gameOverHint').textContent,/금색 구간/);assert.equal(elem('gameOverTimeBar').value,10000);assert.equal(elem('gameOverContinueTimer').dataset.urgent,'false');
ok("endingCues.filter(n=>n==='fail'+teamFor(data.team)[g.turn]).length>=1");
run(`stepEndScene(1.2);stepEndScene(9.99)`);ok("endScene!==null&&continueOffer&&!g.settled");assert.equal(elem('gameOverCountdown').textContent,'1');assert.equal(elem('gameOverTimeBar').value,10);assert.equal(elem('gameOverContinueTimer').dataset.urgent,'true');run(`$('gameOverContinue').onclick()`);ok("endScene===null&&continueOffer&&!g.settled");assert.equal(screens.at(-1),'result');assert(!elem('resultPanel').classList.contains('hidden'));assert(elem('gameOverScene').classList.contains('hidden'));
run(`endContinue();start();gate.ready=0;for(let i=0;i<3;i++){g.elapsed=0;action()} $('gameOverSkip').onclick()`);ok("endScene===null&&!continueOffer&&g.settled");run(`start();gate.ready=0;for(let i=0;i<3;i++){g.elapsed=0;action()}stepEndScene(1.2);document.hidden=true;stepEndScene(60);document.hidden=false`);ok("endScene!==null&&!g.settled&&endScene.remaining===10000");run(`stepEndScene(10);stepEndScene(60)`);ok("endScene===null&&!continueOffer&&g.settled");run(`audio.cue=savedEndCue;home()`);
ok("state==='home'&&endScene===null");assert.equal(run('END_GAGS.length'),12);console.log('PASS game-over scene, countdown/choice/timeout, 12 gags, native banner and unchanged settlement');

{
 const api=new Function(game+';return {dailyState,dailyMissions,nextDailyGoal}')();
 for(let i=1;i<=28;i++){
  const key='2026-12-'+String(i).padStart(2,'0'),d=api.dailyState(null,key),tasks=api.dailyMissions(key);
  const snapshot=JSON.stringify(d);assert(api.nextDailyGoal(d,key,[0,1]));assert.equal(JSON.stringify(d),snapshot);
  assert.equal(api.nextDailyGoal(d,'2026-11-01',[0,1]),null);
  const starter=tasks.length-1;assert.equal(tasks[starter].id,'starter');
  d.progress[0]=tasks[0].target-1;assert.equal(api.nextDailyGoal(d,key,[0,1]).id,'starter');
  d.progress[starter]=tasks[starter].target;d.paid|=1<<starter;
  assert.equal(api.nextDailyGoal(d,key,[0,1]).id,tasks[0].id);
  d.paid=(1<<tasks.length)-1;assert.equal(api.nextDailyGoal(d,key,[0,1]),null);
 }
}
run(`home();start();data.daily=dailyState(null,dailyKey());g.done=true;finalizeRun()`);
assert(!elem('resultHighlights').classList.contains('hidden'));assert(!elem('nextDailyGoal').classList.contains('hidden'));assert.match(elem('nextDailyTitle').textContent,/다음 도전 · 오늘도 한 걸음/);
assert(elem('resultGoalBody').classList.contains('hidden'));assert(!elem('resultGoalToggle').classList.contains('hidden'));assert.match(elem('resultGoalToggle').textContent,/오늘도 한 걸음/);
const compactGoalSave=run('JSON.stringify(data)'),compactGoalReward=elem('reward').textContent;
run("$('resultGoalToggle').onclick()");assert(!elem('resultGoalBody').classList.contains('hidden'));
run("renderResultGoals(true)");assert(!elem('resultGoalBody').classList.contains('hidden'));
run("$('resultGoalToggle').onclick()");assert(elem('resultGoalBody').classList.contains('hidden'));
run("$('resultGoalToggle').onclick();renderResultSummary()");assert(elem('resultGoalBody').classList.contains('hidden'));
assert.equal(run('JSON.stringify(data)'),compactGoalSave);assert.equal(elem('reward').textContent,compactGoalReward);
console.log('PASS U01c compact result goals disclosure, reset and reward/save preservation');
run(`start();gate.ready=0;for(let i=0;i<3;i++){g.elapsed=0;action()}`);
assert(elem('resultHighlights').classList.contains('hidden'));run(`revealEndScene();endContinue();home()`);
console.log('PASS read-only next daily goal, result highlights, continue visibility and date lock');
run(`home();start();data.coins=300;data.costumeOwned=[];data.costumeEquipped={};g.done=true;g.coins=0;finalizeRun()`);
assert.match(elem('nextCostumeGoal').textContent,/프로게이머/);
run(`data.costumeOwned=['blue-pro'];renderResultGoals(true)`);
assert.match(elem('nextCostumeGoal').textContent,/휴가 나온 김부장/);
assert.match(elem('nextCostumeGoal').textContent,/500 코인 남음/);
run(`data.coins=800;renderResultGoals(true)`);
assert.match(elem('nextCostumeGoal').textContent,/구매 가능한 코인 확보/);
run(`renderResultGoals(false)`);assert.equal(elem('nextCostumeGoal').textContent,'');
run(`data.costumeOwned.push('boss-vacation');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/치킨 인형탈/);
run(`data.costumeOwned.push('chicken-mascot');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/특급 배송복/);
run(`data.costumeOwned.push('courier-express');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/콘서트 패션/);
run(`data.costumeOwned.push('fan-concert');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/보디빌더/);
run(`data.costumeOwned.push('gym-builder');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/야간 근무복/);
run(`data.costumeOwned.push('pc-night');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/축제 덕후/);
run(`data.costumeOwned.push('red-festival');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/휴가 복장/);
run(`data.costumeOwned.push('reserve-leave');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/체육복/);
run(`data.costumeOwned.push('student-sports');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/수리 기사/);
run(`data.costumeOwned.push('vendor-repair');renderResultGoals(true)`);assert.match(elem('nextCostumeGoal').textContent,/전통시장 상인/);
run(`data.costumeOwned.push('yogurt-market');renderResultGoals(true)`);assert.equal(elem('nextCostumeGoal').textContent,'');
run(`data.costumeOwned=[];home()`);
console.log('PASS result savings goal, current wallet and unsettled/owned exclusions');

{
 const coachQA=new Function(game+';return {makeGame,firstPlayCoach,timingGauge,flightFor,noteTiming,impact}')();
 const g=coachQA.makeGame(),before=JSON.stringify(g);
 let model=coachQA.timingGauge(g);
 assert.equal(coachQA.firstPlayCoach(g,0,model,0).phase,'wait');assert.equal(JSON.stringify(g),before);
 g.elapsed=coachQA.flightFor(g);model=coachQA.timingGauge(g);assert.equal(coachQA.firstPlayCoach(g,0,model,0).phase,'now');
 assert.equal(coachQA.firstPlayCoach(g,7,model,0),null);
 g.elapsed=0;coachQA.noteTiming(g,'miss',-1);coachQA.impact(g,'miss');model=coachQA.timingGauge(g);
 assert.equal(coachQA.firstPlayCoach(g,0,model,100).prompt,'조금 더 기다려!');
 assert.equal(coachQA.firstPlayCoach(g,0,model,700).phase,'wait');
 g.jumps=7;assert.equal(coachQA.firstPlayCoach(g,0,model,100),null);
 g.jumps=0;g.continued=true;assert.equal(coachQA.firstPlayCoach(g,0,model,100),null);
}
run(`home();data.bestCombo=0;start();gate.ready=0;refresh()`);
assert.equal(elem('timingGauge').dataset.coach,'wait');assert.match(elem('difficultyLabel').textContent,/금색/);
run(`g.elapsed=flightFor(g);refresh()`);assert.equal(elem('timingGauge').dataset.coach,'now');
run(`data.bestCombo=7;refresh()`);assert.equal(elem('timingGauge').dataset.coach,'');run(`home()`);
console.log('PASS first-play contextual coach, exact timing and experienced-player suppression');

{
 const api=new Function(game+';return {nextMasteryGoal,masteryState}')();
 const d={mastery:api.masteryState([])};d.mastery[5]=98;const before=JSON.stringify(d);
 assert.equal(api.nextMasteryGoal(d,[4,5]).id,5);assert.equal(api.nextMasteryGoal(d,[4,5]).remaining,2);assert.equal(JSON.stringify(d),before);
 d.mastery[4]=d.mastery[5]=1500;assert.equal(api.nextMasteryGoal(d,[4,5]).inTeam,false);
 d.mastery.fill(1500);assert.equal(api.nextMasteryGoal(d,[4,5]),null);assert.equal(api.nextMasteryGoal(d,[4,4]),null);
}
run(`home();start();data.mastery=masteryState([]);g.done=true;finalizeRun()`);
assert(!elem('nextMasteryGoal').classList.contains('hidden'));assert.match(elem('nextMasteryText').textContent,/다음 칭호/);assert(!elem('resultChangeTeam').classList.contains('hidden'));
run(`$('resultChangeTeam').onclick()`);ok("state==='select'&&selectStartsGame");assert.match(elem('selectMastery').textContent,/100회/);
run(`home();start();gate.ready=0;for(let i=0;i<3;i++){g.elapsed=0;action()}`);assert(elem('resultChangeTeam').classList.contains('hidden'));run(`revealEndScene();endContinue();home()`);
console.log('PASS mastery goals, team change from final results, selection preview and continue guard');

// U01 display values and fresh scroll position for both provisional and settled results.
run(`home();start();gate.ready=0;g.impacts=10;g.perfectCount=7;g.maxCombo=6;g.done=true;g.lives=0;data.coins=300;$('resultContent').scrollTop=200;$('resultActions').scrollTop=150;showContinueOffer()`);
assert.equal(elem('resultPerfectRate').textContent,'70%');assert.equal(elem('resultMaxCombo').textContent,'6');
assert.equal(elem('resultContent').scrollTop,0);assert.equal(elem('resultActions').scrollTop,0);
assert.equal(elem('rewardLabel').textContent,'획득 예정 코인');
elem('resultContent').scrollTop=180;run(`endContinue()`);
assert.equal(elem('resultContent').scrollTop,0);assert.equal(elem('rewardLabel').textContent,'획득 코인');
assert.equal(elem('resultPerfectRate').textContent,'70%');assert.equal(elem('resultMaxCombo').textContent,'6');
assert(!elem('retry').classList.contains('hidden'));assert(!elem('toHome').classList.contains('hidden'));
run(`home();start();g.done=true;finalizeRun()`);
assert.equal(elem('resultPerfectRate').textContent,'0%');assert.equal(elem('resultMaxCombo').textContent,'0');
run(`home()`);
console.log('PASS U01 provisional/settled metrics, reset scroll and zero-impact run');

// U02: assisted HUD grid state follows the run, not previous screen or previous run.
run(`home();start();gate.ready=0;refresh()`);
assert(!elem('hud').classList.contains('assistedRun'));assert(elem('assistedHUD').classList.contains('hidden'));
run(`g.continued=true;refresh()`);
assert(elem('hud').classList.contains('assistedRun'));assert(!elem('assistedHUD').classList.contains('hidden'));
run(`g.height=gateCeiling(BREAKTHROUGHS[0]);refresh()`);
assert(elem('hud').classList.contains('bossActive'));assert(!elem('bossBand').classList.contains('hidden'));assert(elem('normalSuperBand').classList.contains('hidden'));
run(`home();start();gate.ready=0;refresh()`);
assert(!elem('hud').classList.contains('assistedRun'));assert(!elem('hud').classList.contains('bossActive'));assert(!elem('normalSuperBand').classList.contains('hidden'));
run(`home()`);
console.log('PASS U02 assisted/normal and boss HUD state reset');

// U03 shared wallet, tabs, per-category item/scroll and collection return.
run(`home();data.coins=799;const unifiedBefore=JSON.stringify(data);$('shopBtn').onclick()`);
assert.equal(elem('pageTitle').textContent,'코인 상점');assert.match(elem('pageBody').innerHTML,/id="tab-costume"/);
run(`$('fx-pick-confetti').onclick();$('pageBody').scrollTop=120;$('tab-costume').onclick()`);
assert.match(elem('pageBody').innerHTML,/id="wardrobePreview"/);assert.match(elem('pageBody').innerHTML,/id="tab-trail"/);
run(`$('tab-trail').onclick()`);ok("shopItem==='confetti'&&shopOpen&&JSON.stringify(data)===unifiedBefore");assert.equal(elem('pageBody').scrollTop,120);
run(`$('tab-costume').onclick();$('pageBack').onclick()`);ok("state==='home'");
run(`collection();$('pageBody').scrollTop=72;$('costumeCollectionTab').onclick();$('tab-aura').onclick();$('pageBack').onclick()`);
assert.equal(elem('pageTitle').textContent,'하늘 발견 도감');assert.equal(elem('pageBody').scrollTop,72);
run(`masteryCollection();$('pageBody').scrollTop=34;$('costumeCollectionTab').onclick();$('pageBack').onclick()`);
assert.equal(elem('pageTitle').textContent,'캐릭터 숙련도');assert.equal(elem('pageBody').scrollTop,34);
run(`home()`);
console.log('PASS U03 tab/item/scroll restoration, no wallet mutation and collection return');

// U04 direct slot edit, duplicate protection, cancel and one-tap confirmation.
run(`home();data.team=teamIndex([0,1]);const u04before=data.team;skins(true);$('selectSlot1').onclick();selectPick(0)`);
ok("selectStep===1&&selectDraft[0]===0&&selectDraft[1]===1&&data.team===u04before");
run(`selectPick(2);$('selectSlot0').onclick();selectPick(2)`);
ok("selectDraft[0]===2&&selectDraft[1]===0&&data.team===u04before");
run(`$('selectSlot1').onclick();window.jumpUpBack()`);ok("state==='home'&&data.team===u04before&&selectDraft===null");
run(`skins(true);$('selectSlot1').onclick();selectPick(3);$('selectNext').onclick()`);
ok("state==='play'&&data.team===teamIndex([0,3])&&selectDraft===null");
run(`home();skins(false);$('selectSlot0').onclick();selectPick(4);$('selectNext').onclick()`);
ok("state==='home'&&data.team===teamIndex([4,3])");
console.log('PASS U04 both slots, swap/duplicate protection, cancel and single commit');

// U06 read-only home and grouped missions, date lock, and settings persistence.
run(`home();data.team=teamIndex([4,6]);data.daily=dailyState(null,dailyKey());renderHomeQuick();const u06Before=JSON.stringify(data)`);
assert.match(elem('homeTeamNames').textContent,/김부장.*요구르트 아줌마/);
assert.match(elem('homeDailyText').textContent,/오늘도 한 걸음/);assert.equal(elem('homeDailyProgress').value,0);
run(`$('homeTeamBtn').onclick()`);ok("state==='select'&&!selectStartsGame&&JSON.stringify(data)===u06Before");
run(`selectBack();$('homeDailyBtn').onclick()`);ok("state==='menuPage'&&JSON.stringify(data)===u06Before");
for(const title of ['입문 미션','기본 미션','추가 도전','오늘의 기본 미션 올클리어'])assert(elem('pageBody').innerHTML.includes(title));
run(`home();data.daily.paid=(1<<dailyMissions(data.daily.day).length)-1;renderHomeQuick()`);
assert.equal(elem('homeDailyProgress').value,100);assert.equal(elem('homeDailyLabel').textContent,'오늘의 미션 완료');
run(`data.daily=dailyState(null,'2099-01-01');renderHomeQuick()`);assert.equal(elem('homeDailyText').textContent,'일일 보상 잠김');
run(`data.daily=dailyState(null,dailyKey());home();settingsPage()`);
assert.match(elem('pageBody').innerHTML,/사운드/);assert.match(elem('pageBody').innerHTML,/조작 피드백/);assert.match(elem('pageBody').innerHTML,/광고 개인정보 설정/);
run(`$('music').onchange({target:{checked:false}})`);ok('data.music===false');
run(`home()`);
console.log('PASS U06 team/goal, grouped mission, date lock and settings persistence');
