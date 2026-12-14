// S08a: candidate prices only; no production catalog or user telemetry.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {baselineSamples} from './difficulty-analysis.mjs';
export const candidates=Object.freeze([120,350,900,1800]);
const total=candidates.reduce((a,b)=>a+b,0);
function random(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return (s+.5)/4294967296};}
export function economySession(samples,seed,adRate=0,initial=0){
 const draw=random(seed),ad=random(seed^0x9e3779b9);
 let balance=initial,seconds=0,runs=0,first=null,all=null;
 if(balance>=candidates[0])first={runs:0,seconds:0};
 if(balance>=total)all={runs:0,seconds:0};
 while(!all&&runs<10000){
  const v=samples[Math.floor(draw()*samples.length)],double=v.reward>0&&ad()<adRate;
  balance+=v.reward*(double?2:1);seconds+=v.seconds+5+(double?30:0);runs++;
  if(!first&&balance>=candidates[0])first={runs,seconds};
  if(balance>=total)all={runs,seconds};
 }
 return {first,all,capped:!all};
}
function summarize(sessions,key){
 const values=sessions.map(s=>s[key]);assert(values.every(Boolean));
 const q=(field,p)=>{const a=values.map(v=>v[field]).sort((a,b)=>a-b);return a[Math.floor((a.length-1)*p)]};
 return {p10:q('runs',.1),p50:q('runs',.5),p90:q('runs',.9),minutes50:Math.round(q('seconds',.5)/6)/10};
}
export function economyRows(){
 const rows=[];
 for(const {profile,mode,values} of baselineSamples())for(const adRate of [0,.25]){
  const sessions=Array.from({length:100},(_,i)=>economySession(values,501+i*7919,adRate));
  rows.push({profile,mode,adRate,n:sessions.length,first:summarize(sessions,'first'),all:summarize(sessions,'all'),capped:sessions.filter(s=>s.capped).length});
 }
 return rows;
}
export function verifyEconomy(){
 const rows=economyRows();assert.equal(total,3170);assert.equal(rows.length,24);assert.deepEqual(rows,economyRows());
 for(const r of rows){assert.equal(r.capped,0);for(const v of [r.first,r.all])assert(v.p10<=v.p50&&v.p50<=v.p90);assert(r.first.p50<=r.all.p50);}
 const fixed=[{reward:30,seconds:25}];
 assert.deepEqual(economySession(fixed,1,0,120).first,{runs:0,seconds:0});
 assert.equal(economySession(fixed,1,0,3170).all.runs,0);
 assert.equal(economySession(fixed,1,0).first.runs,4);
 assert.equal(economySession(fixed,1,0).all.runs,106);
 assert.equal(economySession(fixed,1,1).first.runs,2);
 return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(verifyEconomy(),null,2));
