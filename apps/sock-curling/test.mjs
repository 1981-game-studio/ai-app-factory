import assert from 'node:assert/strict';
import P from './app/src/main/assets/physics.js';
function run(s){for(let i=0;i<2000&&!s.done;i++)P.step(s,1/120);assert(s.done);}
for(const l of P.levels){let attainable=false;for(let p=0;p<=100;p++){const s=P.make(l);assert(P.launch(s,p/100));assert(!P.launch(s,1));run(s);if(P.points(s)>=60)attainable=true;assert(s.x>=0&&s.x<=560);assert(s.v===0);}assert(attainable,l.name+' must be playable');}
const a=P.make(P.levels[0]),b=P.make(P.levels[0]);assert(!P.brake(a));P.launch(a,.9);P.launch(b,.9);for(let i=0;i<80;i++){P.step(a,1/120);P.step(b,1/120);}assert(P.brake(b));assert(!P.brake(b));run(a);run(b);assert(b.x<a.x);
const invalid=P.make(P.levels[0]);assert(!P.launch(invalid,NaN));assert(!invalid.started);
const crash=P.make(P.levels[0]);P.launch(crash,1);run(crash);assert(crash.crash);assert.equal(P.points(crash),0);
console.log('Sock Curling physics checks passed: playability, braking, limits, crash.');
