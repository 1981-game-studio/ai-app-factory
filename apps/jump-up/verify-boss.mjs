import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]||'assets');const read=n=>fs.readFileSync(resolve(root,n),'utf8');
const a=new Function(read('game.js')+';return {makeGame,makePracticeGame,flightFor,windowFor,impact,tap,timingGauge,timingQuality,advance,BREAKTHROUGHS,gateCeiling,activeBreakthrough,rhythmFor,MAX_HEIGHT,superCharge,continueRun,canContinue,settleRun}')();
assert.deepEqual(a.BREAKTHROUGHS.map(b=>b.required),[5,7,10,12,15]);
for(let i=0;i<5;i++){
 const b=a.BREAKTHROUGHS[i],g=a.makeGame(42);g.gateIndex=i;g.height=a.gateCeiling(b)/1.08;g.perfectStreak=20;g.gateProgress=2;g.gateAttempt=4;a.impact(g,'perfect');assert(a.activeBreakthrough(g));assert.equal(g.gateProgress,0);assert.equal(g.gateAttempt,0);assert.equal(a.superCharge(g),0);
 const lengths=new Set();for(let j=0;j<b.required-1;j++){const f=a.flightFor(g),w=a.windowFor(g);lengths.add(a.rhythmFor(g).factor);assert.equal(w.perfect,b.perfect);assert.equal(a.superCharge(g),0);let cursor=-1;for(let k=0;k<=200;k++){g.elapsed=(f+.36)*k/200;const model=a.timingGauge(g);assert(model.cursor>=0&&model.cursor<=1);if(j%2!==0)assert(model.cursor>=cursor-1e-9);cursor=model.cursor;assert.equal(a.flightFor(g),f);assert.equal(model.quality,a.timingQuality(g));assert.equal(model.quality,Math.abs(g.elapsed-f)<=w.perfect+1e-8?'perfect':Math.abs(g.elapsed-f)<=w.good+1e-8?'good':'miss');}for(const [delta,key] of [[-w.good,'goodStart'],[-w.perfect,'perfectStart'],[0,'landing'],[w.perfect,'perfectEnd'],[w.good,'goodEnd']]){g.elapsed=f+delta;let m=a.timingGauge(g);assert(Math.abs(m.cursor-m[key])<1e-9)}g.elapsed=f;assert.equal(a.tap(g),'perfect');assert(!g.superJump);assert.equal(g.gateProgress,j+1);assert.equal(g.gateIndex,i);assert(g.height<b.height)}assert(lengths.size>1);
 g.elapsed=a.flightFor(g)+(.5*(b.perfect+b.good));assert.equal(a.tap(g),'good');assert.equal(g.gateProgress,i>=2?b.required-1:0);assert.equal(g.gateIndex,i);
 for(let j=0;j<(i>=2?1:b.required);j++){g.elapsed=a.flightFor(g);assert.equal(a.tap(g),'perfect');assert(!g.superJump)}assert.equal(g.gateIndex,i+1);assert.equal(g.gateProgress,0);assert(g.height>=b.height);assert(g.gateNotice.includes('+50'));
 const boundary=a.makeGame();
 boundary.gateIndex=i;
 boundary.height=a.gateCeiling(b);
 boundary.elapsed=a.flightFor(boundary)+a.windowFor(boundary).good;
 assert.equal(a.timingQuality(boundary),'good');
 a.advance(boundary,0);
 assert.equal(boundary.impacts,0,'The inclusive late GOOD edge must survive clock synchronization');
 assert.equal(a.tap(boundary),'good');
 boundary.elapsed=a.flightFor(boundary)+a.windowFor(boundary).good;
 a.advance(boundary,.001);
 assert.equal(boundary.timingStats.timeout,1);
 const m=a.makeGame();m.height=a.gateCeiling(b);m.gateIndex=i;a.impact(m,'perfect');a.impact(m,'miss');assert.equal(m.gateProgress,0);assert.equal(m.gateAttempt,0);assert.equal(m.lives,2);assert(!a.activeBreakthrough(m));assert(m.height<b.height);
 if(i===4){while(!g.done)a.advance(g,.05);assert(g.cleared)}
}
const g=a.makeGame();let guard=0;while(!g.done&&guard++<50000){if(g.ending){a.advance(g,.025);continue}const dt=Math.min(.025,a.flightFor(g)-g.elapsed);if(dt>1e-9)a.advance(g,dt);if(!g.ending&&g.elapsed>=a.flightFor(g)-1e-8)a.tap(g)}assert(g.cleared&&g.gateIndex===5);assert.equal(g.perfectCount,218);assert.equal(g.coins,1119);assert.equal(g.score,139400);console.log('PASS: 5 independent bosses, caps, retry/reset, exact gauge boundaries, bounded cursor, calm-flight monotonicity, rhythm changes, super suppressed, one-time rewards, full clear');
for(const id of ['bossBand','bossTitle','bossMeter','bossCount','normalSuperBand'])assert(read('index.html').includes('id="'+id+'"'));assert(read('ui.js').includes("$('bossBand').classList.toggle('hidden',!b)"));console.log('PASS: boss HUD wiring');

for(const invalid of [-1,5,1.2,'1',null])assert.equal(a.makePracticeGame(invalid),null);
for(const [index,b] of a.BREAKTHROUGHS.entries()){
 const practice=a.makePracticeGame(index);
 assert.equal(practice.height,a.gateCeiling(b));
 assert.equal(a.activeBreakthrough(practice),b);
 const regular=a.makeGame();
 regular.gateIndex=index;
 regular.height=practice.height;
 for(let i=0;i<b.required-1;i++){
   assert.equal(a.flightFor(practice),a.flightFor(regular));
   assert.deepEqual(a.windowFor(practice),a.windowFor(regular));
   practice.elapsed=regular.elapsed=a.flightFor(practice);
   assert.equal(a.tap(practice),'perfect');
   assert.equal(a.tap(regular),'perfect');
 }
 practice.elapsed=a.flightFor(practice)+a.windowFor(practice).good+.01;
 a.advance(practice,0);
 assert.equal(practice.timingStats.timeout,1);
 assert.equal(practice.lives,2);
 assert.equal(practice.gateProgress,0);
 assert.equal(practice.gateBest[index],b.required-1);
 assert.equal(practice.height,a.gateCeiling(b));
 for(let i=0;i<b.required;i++){
   practice.elapsed=a.flightFor(practice);
   assert.equal(a.tap(practice),'perfect');
 }
 assert(practice.done&&!practice.ending&&!practice.cleared);
 assert.equal(practice.gateIndex,index);
 assert.equal(practice.gateBest[index],b.required);
 assert.equal(practice.coins,0);
 assert.equal(practice.score,0);
 const wallet={coins:500};
 assert(!a.canContinue(practice));
 assert(!a.continueRun(practice,wallet,'coin'));
 assert(!a.settleRun(practice,wallet,practice.height));
 assert.deepEqual(wallet,{coins:500});
}
console.log('PASS practice rules: all five gates, matching rhythms and timing windows, timeout, retained best, isolated rewards');

// v0.18.2: late-gate targets and rhythm decks are stable within each flight.
for(const [i,b] of a.BREAKTHROUGHS.entries()){
 const sequences=new Set();
 for(const seed of [0,1,42,1592639710,4294967295]){
  const g=a.makeGame(seed);g.gateIndex=i;g.height=a.gateCeiling(b);const factors=[],targets=[];
  for(let j=0;j<b.pattern.length;j++){
   g.gateAttempt=j;g.impacts=100+j;g.elapsed=0;
   const f=a.flightFor(g),m=a.timingGauge(g),w=a.windowFor(g);factors.push(a.rhythmFor(g).factor);targets.push(m.landing);
   assert(m.landing>=.60&&m.landing<=.85);assert(m.goodStart<m.perfectStart&&m.perfectStart<m.landing&&m.landing<m.perfectEnd&&m.perfectEnd<m.goodEnd);
   for(let k=0;k<=200;k++){g.elapsed=(f+.36)*k/200;assert.equal(a.flightFor(g),f);assert.equal(a.timingGauge(g).landing,m.landing)}
   for(const [delta,key] of [[-w.good,'goodStart'],[-w.perfect,'perfectStart'],[0,'landing'],[w.perfect,'perfectEnd'],[w.good,'goodEnd']]){g.elapsed=f+delta;const z=a.timingGauge(g);assert(Math.abs(z.cursor-z[key])<1e-9)}
  }
  assert.deepEqual(factors.slice().sort((a,b)=>a-b),b.pattern.slice().sort((a,b)=>a-b));assert.equal(new Set(targets).size===1,i<2);sequences.add(factors.join(','));
 }
 if(i>=2)assert(sequences.size>1);
}
console.log('PASS late gates: seeded rhythm decks, variable visible target, stable flight and exact timing boundaries');
