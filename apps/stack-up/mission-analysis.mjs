// S09a candidate-only daily mission simulation. No production rewards or telemetry.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {baselineSamples} from './difficulty-analysis.mjs';
function random(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return (s+.5)/4294967296}}
export function missionDay(samples,seed,plays){const draw=random(seed);let qualified=0,floors=0,perfects=0,base=0,seconds=0;for(let i=0;i<plays;i++){const v=samples[Math.floor(draw()*samples.length)];qualified+=Number(v.score>=5);floors+=v.score;perfects+=v.perfects;base+=v.reward;seconds+=v.seconds+5}const completed=[qualified>=3,floors>=60,perfects>=15];return {completed,bonus:completed.filter(Boolean).length*10,base,seconds}}
function summarizeDays(days){const round=n=>Math.round(n*10)/10,mean=k=>days.reduce((n,d)=>n+d[k],0)/days.length;return {qualifiedPct:round(100*days.filter(d=>d.completed[0]).length/days.length),floorsPct:round(100*days.filter(d=>d.completed[1]).length/days.length),perfectsPct:round(100*days.filter(d=>d.completed[2]).length/days.length),allPct:round(100*days.filter(d=>d.completed.every(Boolean)).length/days.length),meanBase:round(mean('base')),meanBonus:round(mean('bonus')),upliftPct:mean('base')?round(100*mean('bonus')/mean('base')):0,minutesMean:round(mean('seconds')/60)}}
function buildRows(samples){return samples.flatMap(({profile,mode,values})=>[3,5].map(plays=>({profile,mode,plays,n:100,...summarizeDays(Array.from({length:100},(_,i)=>missionDay(values,801+i*7919,plays)))})))}
export function missionRows(){return buildRows(baselineSamples())}
export function verifyMissions(){
 const rows=missionRows();assert.equal(rows.length,24);assert.deepEqual(rows,missionRows());
 for(const row of rows){assert.equal(row.n,100);assert(row.meanBonus>=0&&row.meanBonus<=30);for(const key of ['qualifiedPct','floorsPct','perfectsPct'])assert(row[key]>=row.allPct&&row[key]<=100);}
 for(const row of rows.filter(x=>x.plays===3)){const more=rows.find(x=>x.profile===row.profile&&x.mode===row.mode&&x.plays===5);assert(more.allPct>=row.allPct&&more.meanBonus>=row.meanBonus);}
 assert.equal(missionDay([{score:20,perfects:5,reward:30,seconds:25}],1,3).bonus,30);
 assert.equal(missionDay([{score:0,perfects:0,reward:0,seconds:1}],1,5).bonus,0);
 assert.equal(missionDay([{score:4,perfects:4,reward:12,seconds:5}],1,5).bonus,10);
 return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(verifyMissions(),null,2));
