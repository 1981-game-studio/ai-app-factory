import assert from 'node:assert/strict';
import {createGame,tap,step,LEVELS} from './src/engine.mjs';
for(let l=1;l<=10;l++){const g=createGame(l);assert.deepEqual(g,createGame(l));assert.equal(g.balls.length,LEVELS[l-1].slice(0,4).reduce((a,b)=>a+b));assert.ok(g.target<=g.balls.length);}
const g=createGame();g.balls=[{x:100,y:100,vx:0,vy:0,type:0,alive:true}];g.target=1;assert.equal(tap(g,100,100),true);assert.equal(tap(g,100,100),false);for(let i=0;i<180;i++)step(g);assert.equal(g.score,1);assert.equal(g.state,'CLEARED');
const f=createGame();f.balls=[];for(let j=0;j<2;j++){assert.ok(tap(f,0,0));for(let i=0;i<60;i++)step(f);}assert.equal(f.state,'FAILED');
for(const type of [1,2,3]){const s=createGame();s.balls=[{x:100,y:100,vx:0,vy:0,type,alive:true}];s.target=1;tap(s,100,100);for(let i=0;i<180;i++)step(s);assert.equal(s.score,1);assert.equal(s.state,'CLEARED');}
console.log('PULSE engine tests passed');
