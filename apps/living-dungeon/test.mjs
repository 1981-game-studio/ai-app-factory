import assert from 'node:assert/strict';
import E from './app/src/main/assets/engine.js';
const s=E.create();assert.equal(E.routes(s,1).length,2);assert(E.gate(s,'left'));assert.deepEqual(E.routes(s,1),[[1,4,3,6,7]]);assert(E.start(s));assert(E.gate(s,'right'));assert.equal(s.mana,7);assert(!E.gate(s,'left'));assert(!E.buy(s,3,'ice'));for(let i=0;i<61;i++)E.tick(s,.05);assert(E.gate(s,'left'));assert(s.mana<5);
function run(s){for(let i=0;i<4000&&s.phase==='battle';i++)E.tick(s,.05);assert.notEqual(s.phase,'battle');}
run(s);assert(s.kills+s.leaks===3||s.phase==='lost');assert(s.heroes.length===0||s.phase==='lost');
function seeded(){const s=E.create();E.start(s);run(s);return [s.king,s.kills,s.leaks,s.gold];}assert.deepEqual(seeded(),seeded());
const p=E.create();assert(E.buy(p,3,'fire'));assert.equal(p.rooms[3].level,2);assert.equal(p.gold,80);assert(!E.buy(p,0,'ice'));assert(!E.buy(p,5,'unknown'));assert(E.restore(JSON.stringify(p)));assert(!E.restore('{}'));
E.start(p);assert(!E.restore(JSON.stringify(p)));run(p);if(p.phase==='reward'){assert(E.reward(p,'heal'));assert.equal(p.wave,1);assert.equal(p.phase,'build');}
const fail=E.create();fail.king=1;fail.rooms[3]={type:'empty',level:1,hp:0};fail.rooms[5]={type:'empty',level:1,hp:0};fail.rooms[6]={type:'empty',level:1,hp:0};fail.rooms[8]={type:'empty',level:1,hp:0};E.start(fail);run(fail);assert.equal(fail.phase,'lost');
console.log('Living Dungeon: routing, mana, cooldown, deterministic battle, purchase, checkpoint and loss tests passed');
