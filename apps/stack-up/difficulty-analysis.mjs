// Deterministic difficulty model; no production code changes or user telemetry.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('./app/src/main/assets/index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
// Match production contracts explicitly: fail rather than silently drift.
for(const anchor of ["axis,tolerance=4","const BW=134,BH=29","dir*180","speed=Math.min(320,110+score*3.3)","Math.min(10,BW-r.placed[d])","combo%5===0","elapsed>=60","data.mode==='combo'&&!r.perfect","score+perfects*2"])assert(script.includes(anchor),'Production contract changed: '+anchor);
const resolve=new Function(script.slice(script.indexOf('function resolvePlacement'),script.indexOf('const $='))+';return resolvePlacement')();
const profiles=[{"name":"beginner","sigma":100},{"name":"regular","sigma":60},{"name":"skilled","sigma":30},{"name":"expert","sigma":15}];
const scenarios=[{"name":"baseline","tolerance":4,"baseSpeed":110,"slope":3.3,"cap":320},{"name":"tolerance6","tolerance":6,"baseSpeed":110,"slope":3.3,"cap":320},{"name":"slower","tolerance":4,"baseSpeed":100,"slope":2.8,"cap":300}];
const modes=["classic","time","combo"],runs=100;
function simulate(resolve,mode,sigma,seed,scenario){
 let s=seed>>>0;const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return (s+.5)/4294967296};
 const normal=()=>Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand());
 let top={x:-67,z:-67,w:134,d:134,c:0},score=0,combo=0,maxCombo=0,perfects=0,seconds=0,attempts=0,reason="cap";
 while(score<500){
  const axis=score%2?"z":"x",dim=axis==="x"?"w":"d",dir=score%2?-1:1;
  const speed=Math.min(scenario.cap,scenario.baseSpeed+score*scenario.slope);
  const offset=Math.max(-179,Math.min(179,normal()*sigma/1000*speed));
  const delay=(180+offset)/speed;
  if(mode==="time"&&seconds+delay>=60){seconds=60;reason="time";break;}
  seconds+=delay;attempts++;
  const result=resolve(top,{...top,[axis]:top[axis]+dir*offset,c:score+1},axis,scenario.tolerance);
  if(result.miss){reason="miss";break;}
  score++;top=result.placed;
  if(result.perfect){perfects++;combo++;maxCombo=Math.max(maxCombo,combo);if(combo%5===0){const grow=Math.min(10,134-top[dim]);top={...top,[axis]:top[axis]-grow/2,[dim]:top[dim]+grow};}}
  else combo=0;
  if(mode==="combo"&&!result.perfect){reason="combo";break;}
 }
 return {score,combo:maxCombo,perfects,seconds,attempts,reward:score+2*perfects,reason};
}
function summarize(values){
 const quant=(key,p)=>{const a=values.map(x=>x[key]).sort((a,b)=>a-b);return a[Math.floor((a.length-1)*p)];};
 const mean=key=>Math.round(values.reduce((n,x)=>n+x[key],0)/values.length*10)/10;
 const pct=fn=>Math.round(values.filter(fn).length/values.length*100);
 return {p10:quant("score",.1),p50:quant("score",.5),p90:quant("score",.9),combo50:quant("combo",.5),seconds50:Math.round(quant("seconds",.5)*10)/10,early:pct(x=>x.score<5),reach20:pct(x=>x.score>=20),reach50:pct(x=>x.score>=50),reach100:pct(x=>x.score>=100),reach200:pct(x=>x.score>=200),rewardMean:mean("reward"),capped:values.filter(x=>x.reason==="cap").length};
}
function analyze(resolve){const rows=[];for(const scenario of scenarios)for(const profile of profiles)for(const mode of modes){const values=Array.from({length:runs},(_,i)=>simulate(resolve,mode,profile.sigma,12345+i*7919,scenario));rows.push({scenario:scenario.name,profile:profile.name,sigma:profile.sigma,mode,n:runs,...summarize(values)});}return rows;}
export function difficultyRows(){return analyze(resolve);}
// S08 consumes the same 1,200 baseline runs; no gameplay changes.
export function baselineSamples(){return profiles.flatMap(profile=>modes.map(mode=>({profile:profile.name,mode,values:Array.from({length:runs},(_,i)=>simulate(resolve,mode,profile.sigma,12345+i*7919,scenarios[0]))})));}
export function verifyDifficulty(){const rows=difficultyRows();assert.equal(rows.length,36);assert.deepEqual(rows,difficultyRows());for(const row of rows){assert.equal(row.n,100);assert(row.p10<=row.p50&&row.p50<=row.p90);assert(row.reach20>=row.reach50&&row.reach50>=row.reach100&&row.reach100>=row.reach200);assert(row.capped===0);if(row.mode==='time')assert(row.seconds50<=60);}
for(const mode of modes){const perfect=simulate(resolve,mode,0,42,scenarios[0]);assert.equal(perfect.perfects,perfect.score);assert.equal(perfect.reward,perfect.score*3);if(mode==='time')assert.equal(perfect.seconds,60);else assert.equal(perfect.score,500);}
return rows;}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(verifyDifficulty(),null,2));
