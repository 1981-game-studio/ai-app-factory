import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const html=read('./app/src/main/assets/index.html'),js=html.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(js);
const {startGame,release,advance,duration,route,eligible,windowWidth,rewardAttempt}=new Function(js.slice(0,js.indexOf('const $='))+';return {startGame,release,advance,duration,route,eligible,windowWidth,rewardAttempt}')();
for(let seed=0;seed<20;seed++){const g=startGame(seed);for(let i=0;i<75;i++){g.intermission=0;let skipped=0;while(!eligible(g)){const cargo=g.queue[0];g.phase=.999;advance(g,.1);assert.equal(g.queue[0],cargo);assert.equal(g.lives,3);assert(++skipped<=2)}g.phase=g.center;assert(release(g));assert.equal(g.delivered,i+1);assert.equal(g.lives,3);assert(g.queue.length>0);assert(g.queue.length<=route(g).count);assert(duration(g)>=1.15)}assert(g.completed>=6);assert(g.bonus>0)}
const g=startGame(1);assert.equal(g.queue.length,3);assert(!release(g));assert.equal(g.lives,3);g.intermission=0;for(let i=0;i<3;i++){g.phase=0;assert(!release(g))}assert(g.done);assert.equal(g.lives,0);
for(const delta of [-.15,-.04,0,.04,.15]){const g=startGame(8);g.intermission=0;g.phase=g.center+delta;assert(release(g))}
const special=startGame(12,3);special.intermission=0;special.hazard='';special.station=special.target;special.queue[0].type='fragile';assert.equal(windowWidth(special),.085);special.phase=special.center+.1;assert(!release(special));assert.equal(special.lives,2);
const gold=startGame(1);gold.intermission=0;gold.queue[0].type='gold';gold.phase=gold.center;assert(release(gold));assert.equal(gold.score,320);assert.equal(gold.bonus,5);
const cold=startGame(1,3);cold.intermission=0;cold.queue[0].type='cold';cold.queue[0].ttl=.05;cold.hazard='공사 중';cold.phase=.999;advance(cold,.1);assert.equal(cold.lives,2);assert.equal(cold.event,'냉동 화물 온도 초과');
const blocked=startGame(1,3);blocked.intermission=0;blocked.hazard='열차 통과';blocked.phase=blocked.center;assert(!release(blocked));assert.equal(blocked.lives,2);
const missed=startGame(1);missed.intermission=0;missed.phase=.999;advance(missed,.1);assert.equal(missed.lives,2);
const run={amount:5,pending:1,claimed:false};assert.equal(rewardAttempt(run,1,true),5);assert.equal(rewardAttempt(run,2,true),0);assert.equal(rewardAttempt(run,1,false),0);assert.equal(rewardAttempt({...run,claimed:true},1,true),0);
assert.match(js,/localStorage\.setItem\('rail-release-v1'/);assert.doesNotMatch(read('./app/src/main/AndroidManifest.xml'),/android\.permission\.INTERNET/);assert.match(read('./gradle.properties'),/android\.useAndroidX=true/);
for(let seed=0;seed<12;seed++){const g=startGame(seed,2);for(let i=0;i<30;i++){let steps=0;while(g.intermission>0||!eligible(g)||g.phase<g.center){advance(g,.02);if(g.done||g.lives!==3)throw Error(JSON.stringify({seed,i,g}));assert(++steps<400)}assert(release(g));assert.equal(g.delivered,i+1)}}
console.log('PASS: 1500 deliveries, six routes, special cargo, hazards, timing windows, rewards, offline manifest');

// Independently authored vector art, deterministic coordinates and offline assets.
const artSource=js.slice(js.indexOf('const THEMES='),js.indexOf('function tick('));
const art=new Function(artSource+';return {THEMES,mainPoint,branchPoint,landscape,vehicle,station,rail}')();
assert.equal(art.THEMES.length,4);
for(const s of [-1,1]){const p=art.branchPoint(s,0);assert.equal(p.x,133);assert.equal(p.y,186);for(let i=0;i<=100;i++){const p=art.branchPoint(s,i/100);assert(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.a))}}
const fake=new Proxy({}, {get:(target,key)=>key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});
for(let n=0;n<4;n++){art.landscape(fake,n);art.station(fake,art.branchPoint(1,1),'#df748a','◆','역',art.THEMES[n],false);art.rail(fake,Array.from({length:40},(_,i)=>art.mainPoint(i*5)),art.THEMES[n],true)}
assert.match(html,/aria-label="Rail Release"/);assert.match(js,/function terrainImage/);assert.match(js,/function vehicle/);assert.match(js,/function station/);
console.log('PASS: original art, four environments, valid branch geometry and mocked canvas drawing');
