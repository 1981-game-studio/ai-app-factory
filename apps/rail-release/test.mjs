import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const html=read('./app/src/main/assets/index.html'),js=html.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(js);
const {startGame,release,advance,duration,stageFor,rewardAttempt}=new Function(js.slice(0,js.indexOf('const $='))+';return {startGame,release,advance,duration,stageFor,rewardAttempt}')();
for(const p of [.59,.675,.72,.765,.85]){const g=startGame(8);g.phase=p;assert(release(g));assert.equal(g.delivered,1)}
for(const p of [0,.58,.86,1]){const g=startGame(8);g.phase=p;assert(!release(g));assert.equal(g.lives,2)}
for(let seed=0;seed<10;seed++){const g=startGame(seed);for(let i=0;i<65;i++){if(g.station!==g.target){const old=g.target;g.phase=.999;advance(g,.1);assert(g.target===old&&g.station===g.target&&g.lives===3)}g.phase=.72;assert(release(g));assert(g.delivered===i+1&&g.lives===3)}assert.equal(stageFor(g.delivered),3);assert(duration(g)>=1.25)}
const fail=startGame(1);for(let i=0;i<3;i++){fail.phase=0;release(fail)}assert(fail.done&&fail.lives===0);assert(!release(fail));
const wrong=startGame(8);wrong.phase=.72;wrong.station=(wrong.target+1)%4;assert(!release(wrong));assert.equal(wrong.lives,2);
const missed=startGame(8);missed.phase=.999;advance(missed,.1);assert.equal(missed.lives,2);
for(const [n,w] of [[0,0],[14,0],[15,1],[29,1],[30,2],[44,2],[45,3]])assert.equal(stageFor(n),w);
const run={amount:5,pending:1,claimed:false};assert.equal(rewardAttempt(run,1,true),5);assert.equal(rewardAttempt(run,2,true),0);assert.equal(rewardAttempt(run,1,false),0);assert.equal(rewardAttempt({...run,claimed:true},1,true),0);
assert.match(js,/localStorage\.setItem\('rail-release-v1'/);assert.doesNotMatch(read('./app/src/main/AndroidManifest.xml'),/android\.permission\.INTERNET/);
assert.match(read('./app/src/adtest/java/com/factory/railrelease/RewardAds.java'),/ca-app-pub-3940256099942544\/9214589741/);assert.doesNotMatch(read('./app/src/adfree/java/com/factory/railrelease/RewardAds.java'),/com\.google\.android\.gms/);
console.log('PASS: timing windows, 650 deliveries, wrong stations, misses, world boundaries, rewards and ads isolation');
