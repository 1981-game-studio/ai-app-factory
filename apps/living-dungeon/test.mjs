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

function campaign(guided){const s=E.create();for(let w=0;w<5;w++){if(guided){for(const id of [3,6,5,8])if(s.gold>=40)E.buy(s,id,s.rooms[id].type);}E.start(s);for(let i=0;i<4000&&s.phase==='battle';i++){if(guided){const h=s.heroes.find(h=>h.node===4&&h.mode==='wait');if(h)E.gate(s,h.type==='knight'?'left':'right');}E.tick(s,.05);}assert.notEqual(s.phase,'battle');if(s.phase==='reward')E.reward(s,guided?'heal':'gold');else break;}return s;}
const passive=campaign(false),guided=campaign(true);assert.equal(passive.phase,'lost');assert.equal(guided.phase,'won');assert(guided.casts>0);assert(guided.king>0);
const a=E.create();E.start(a);for(let i=0;i<100&&!a.heroes.some(h=>h.node===4&&h.mode==='wait');i++)E.tick(a,.05);const h=a.heroes.find(h=>h.node===4&&h.mode==='wait');assert(h);assert(E.gate(a,'left'));assert.equal(E.path(a,h,4)[1],3);for(let i=0;i<35;i++)E.tick(a,.05);assert(h.node===3||h.to===3);console.log('Campaign and live routing strategy tests passed');
