// Opt-in deterministic engine simulation; not a human or device playtest.
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../app/src/main/assets/game.js',import.meta.url),'utf8');
const candidates=[
 {name:'current',p:[.033,.028,.021],g:[.12,.105,.09]},
 {name:'perfect+5ms',p:[.038,.033,.026],g:[.12,.105,.09]},
 {name:'good+15ms',p:[.033,.028,.021],g:[.135,.12,.105]},
 {name:'both',p:[.038,.033,.026],g:[.135,.12,.105]}
];
function engine(c){
 let s=source;
 for(let i=0;i<3;i++){
  const anchor='required:'+ [10,12,15][i]+',perfect:'+['.033','.028','.021'][i]+',good:'+['.12','.105','.09'][i];
  if(s.split(anchor).length!==2)throw Error('Gate constants changed: review simulation candidate assumptions');
  s=s.replace(anchor,'required:'+ [10,12,15][i]+',perfect:'+c.p[i]+',good:'+c.g[i]);
 }
 return new Function(s+';return {makeGame,tap,advance,flightFor,windowFor,MAX_HEIGHT,BLACK_HOLE_SECONDS}')();
}
const median=v=>v.length?Math.round([...v].sort((a,b)=>a-b)[v.length>>1]):null;
function simulate(a,sd,n){
 let space=0,moon=0,clear=0,cap=0;const sessions=[],clears=[],coins=[],rates=[],wins=[];
 for(let i=0;i<n;i++){
  const seed=sd===0?1:12345+i*7919;let z=seed>>>0;
  const rnd=()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return (z+.5)/4294967296};
  const g=a.makeGame(seed,true);let sec=0,peak=3;
  for(let j=0;j<5000&&!g.done&&g.height<a.MAX_HEIGHT;j++){
   const f=a.flightFor(g),w=a.windowFor(g),err=sd/1000*Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
   g.elapsed=Math.max(0,f+Math.min(err,w.good+1e-6));sec+=g.elapsed;peak=Math.max(peak,g.height);
   if(err>w.good+1e-8)a.advance(g,0);else a.tap(g);
   peak=Math.max(peak,g.height);
  }
  if(g.height>=a.MAX_HEIGHT){sec+=a.flightFor(g)/2+a.BLACK_HOLE_SECONDS;clear++;clears.push(sec)}else if(!g.done)cap++;
  if(peak>=100000)space++;if(peak>=384400000)moon++;
  sessions.push(sec);coins.push(g.coins);rates.push(g.coins*60/sec);wins.push(g.eventWins);
 }
 return {sd,n,space:space/n*100,moon:moon/n*100,clear:clear/n*100,cap,medianClearSec:median(clears),medianSessionSec:median(sessions),medianCoins:median(coins),medianCoinsPerMin:median(rates),medianEventWins:median(wins)};
}
const results=candidates.map(c=>{const a=engine(c);return {candidate:c.name,results:(c.name==='current'?[0,20,35,50,75,100]:[20,35,50,75]).map(sd=>simulate(a,sd,sd===0?1:1000))}});
console.log(JSON.stringify(results,null,2));
