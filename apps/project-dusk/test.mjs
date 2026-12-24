import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  createRun,step,walkable,moveBody,lineOfSight,WIDTH,HEIGHT,WALL,OBSTACLES,PLAYER_RADIUS,ENEMY_RADIUS,
  DODGE_DURATION,DODGE_IFRAMES,DODGE_COOLDOWN,ATTACK_WINDUP,ATTACK_PERIOD,ENEMY_WINDUP
} from './app/src/main/assets/game/engine.mjs';
import {createClock,advanceClock,resetClock,TICK_MS,MAX_TICKS} from './app/src/main/assets/game/clock.mjs';
import {createInput,beginMove,movePointer,endMove,queueDodge,clearInput,sampleInput} from './app/src/main/assets/game/input.mjs';

function near(a,b,tol=1e-7){assert(Math.abs(a-b)<=tol,`${a} != ${b}`);}
function idle(s,n){for(let i=0;i<n;i++)step(s);return s;}
function fixture(x=112,y=100){
  const s=createRun(1);
  Object.assign(s.player,{x,y,facingX:0,facingY:-1,lastMoveX:0,lastMoveY:-1});
  s.enemies=[{id:1,x:x+20,y,hp:28,maxHp:28,type:'root',state:'recover',timer:9999,aimX:-1,aimY:0}];
  return s;
}
test('1000 seeds, normal and stress, collision free deterministic spawns',()=>{
  for(let seed=0;seed<1000;seed++)for(const stress of [false,true]){
    const s=createRun(seed,stress);
    assert.deepEqual(s,createRun(seed,stress));
    assert.equal(s.enemies.length,stress?12:3);
    assert(walkable(s.player.x,s.player.y));
    for(const [i,e] of s.enemies.entries()){
      assert(walkable(e.x,e.y,ENEMY_RADIUS));
      assert(Math.hypot(e.x-s.player.x,e.y-s.player.y)>52);
      for(const other of s.enemies.slice(i+1))assert(Math.hypot(e.x-other.x,e.y-other.y)>2*ENEMY_RADIUS);
    }
  }
  assert.notDeepEqual(createRun(1).enemies,createRun(2).enemies);
});
test('same seed and input traces produce byte-identical state',()=>{
  let a=createRun(99,true),b=createRun(99,true);
  for(let i=0;i<1200;i++){
    const input={x:Math.cos(i/40),y:Math.sin(i/40),dodge:i%101===0};
    step(a,input);step(b,input);
  }
  assert.equal(JSON.stringify(a),JSON.stringify(b));
});
test('movement fixed speed, diagonal normalization, invalid input safe',()=>{
  const a=fixture(),b=fixture();
  step(a,{x:1,y:0});step(b,{x:1,y:1});
  near(Math.hypot(a.player.x-112,a.player.y-100),88/60);
  near(Math.hypot(b.player.x-112,b.player.y-100),88/60);
  const p={x:b.player.x,y:b.player.y};
  step(b,{x:NaN,y:Infinity});near(b.player.x,p.x);near(b.player.y,p.y);
});
test('movement and dash stay within walls and obstacle',()=>{
  const r=PLAYER_RADIUS,o=OBSTACLES[0];
  const b={x:WALL+r,y:WALL+r};moveBody(b,-40,-40,r);
  near(b.x,WALL+r);near(b.y,WALL+r);
  Object.assign(b,{x:WIDTH-WALL-r,y:HEIGHT-WALL-r});moveBody(b,40,40,r);
  near(b.x,WIDTH-WALL-r);near(b.y,HEIGHT-WALL-r);
  Object.assign(b,{x:o.x-r-2,y:o.y+10});moveBody(b,42,0,r);
  assert(b.x<=o.x-r);assert(walkable(b.x,b.y,r));
  const s=fixture(o.x-r-2,o.y+10); s.player.lastMoveX=1;s.player.lastMoveY=0;
  s.enemies[0].x=190;s.enemies[0].y=330;
  step(s,{dodge:true});idle(s,DODGE_DURATION-1);
  assert(s.player.x<=o.x-r);assert(walkable(s.player.x,s.player.y));
});
test('auto attack chooses nearest by stable ID, locks facing, hits once per enemy',()=>{
  const s=fixture();
  s.enemies.push({...s.enemies[0],id:2,x:92});
  s.enemies.reverse();
  step(s);assert.equal(s.player.targetId,1);assert.equal(s.player.facingX,1);
  idle(s,ATTACK_WINDUP-1);assert.equal(s.enemies.find(e=>e.id===1).hp,28);
  step(s);assert.equal(s.enemies.find(e=>e.id===1).hp,14);
  assert.equal(s.enemies.find(e=>e.id===2).hp,28);
  assert.equal(s.events.filter(e=>e.type==='slash').length,1);
  idle(s,ATTACK_PERIOD-1);assert.equal(s.enemies.find(e=>e.id===1).hp,14);
  step(s);assert.equal(s.enemies.find(e=>e.id===1).hp,0);assert.equal(s.ember,1);
});
test('obstacle blocks line of sight and target lock',()=>{
  const s=fixture(79,182); s.enemies[0].x=145;s.enemies[0].y=182;
  assert(!lineOfSight(s.player,s.enemies[0]));idle(s,100);
  assert.equal(s.player.targetId,null);assert.equal(s.enemies[0].hp,28);
});
test('dodge prioritizes prior move direction and cancels attack without damage',()=>{
  const s=fixture();step(s,{x:0,y:1});assert(s.player.attackTicks>0);
  const y=s.player.y;
  step(s,{dodge:true,x:1,y:0});
  assert.equal(s.player.attackTicks,0);assert.equal(s.player.cooldown,DODGE_COOLDOWN);
  assert.equal(s.player.dodgeTicks,DODGE_DURATION-1);
  idle(s,DODGE_DURATION-1);
  near(s.player.y-y,42);assert.equal(s.enemies[0].hp,28);
  for(let n=DODGE_DURATION;n<DODGE_COOLDOWN;n++)step(s,{dodge:true});
  assert.equal(s.player.cooldown,1);assert.equal(s.player.dodgeTicks,0);
  step(s,{dodge:true});assert.equal(s.player.cooldown,DODGE_COOLDOWN);
});
test('enemy tell precedes hit, one active hit and recovery period',()=>{
  const s=fixture();s.player.attackCooldown=9999; s.enemies[0].state='chase';s.enemies[0].timer=0;
  step(s);assert.equal(s.enemies[0].state,'windup');assert.equal(s.enemies[0].timer,ENEMY_WINDUP);
  idle(s,ENEMY_WINDUP-1);assert.equal(s.player.hp,100);
  step(s);assert.equal(s.player.hp,92);assert.equal(s.enemies[0].state,'recover');
  idle(s,20);assert.equal(s.player.hp,92);
});
test('dodge immunity includes first 12 ticks but not 13th',()=>{
  for(let hitTick=1;hitTick<=DODGE_DURATION;hitTick++){
    const s=fixture(14,100); // left-wall dodge stays in the strike circle
    Object.assign(s.player,{lastMoveX:-1,lastMoveY:0,attackCooldown:999});
    Object.assign(s.enemies[0],{x:32,y:100,state:'windup',timer:hitTick});
    step(s,{dodge:true});idle(s,hitTick-1);
    assert.equal(s.player.hp,hitTick<=DODGE_IFRAMES?100:92,`hit tick ${hitTick}`);
  }
});
test('simultaneous hits are guarded and windup concurrency is bounded',()=>{
  const s=fixture();s.player.attackCooldown=9999;
  s.enemies=[1,2,3].map((id,i)=>({...s.enemies[0],id,x:112+i*7,y:114,state:'chase'}));
  step(s);assert.equal(s.enemies.filter(e=>e.state==='windup').length,2);
  idle(s,ENEMY_WINDUP);assert.equal(s.player.hp,92);
});
test('100 seeded rooms, foes approach around obstacle, terminal states settle once',()=>{
  for(let seed=1;seed<=100;seed++){
    const s=createRun(seed);
    idle(s,3000);assert.notEqual(s.status,'PLAY',`seed ${seed} stalled`);
    assert.equal(s.ember,s.enemies.filter(e=>e.hp===0).length);
    const terminal=JSON.stringify(s);step(s,{dodge:true,x:1});assert.equal(JSON.stringify(s),terminal);
  }
});
test('death terminal and last-kill clear are explicit',()=>{
  const a=fixture();a.player.hp=8;a.player.attackCooldown=999;a.enemies[0].state='windup';a.enemies[0].timer=1;
  step(a);assert.equal(a.status,'DEAD');
  const b=fixture();b.enemies[0].hp=14;step(b);idle(b,ATTACK_WINDUP);
  assert.equal(b.status,'CLEAR');assert.equal(b.ember,1);
});
test('stress case maintains caps, bounds and entity health',()=>{
  const s=createRun(7,true);
  for(let n=0;n<1200;n++){
    step(s,{x:Math.sin(n/30),y:Math.cos(n/30),dodge:n%95===0});
    assert(s.enemies.length<=12);assert(s.projectiles.length<=32);
    assert(s.enemies.filter(e=>e.hp>0&&e.state==='windup').length<=2);
    assert(s.player.hp>=0&&s.player.hp<=s.player.maxHp);
    assert(walkable(s.player.x,s.player.y));
    for(const e of s.enemies){assert(walkable(e.x,e.y,ENEMY_RADIUS));assert(e.hp>=0&&e.hp<=e.maxHp);}
  }
});
test('clock produces 60 deterministic ticks at 30, 60 and 120Hz',()=>{
  const snapshots=[];
  for(const fps of [30,60,120]){
    const c=createClock(),s=createRun(3);
    for(let i=0;i<fps;i++)advanceClock(c,1000/fps,()=>step(s,{x:1,y:0}));
    assert.equal(s.tick,60);snapshots.push(JSON.stringify(s));
  }
  assert.equal(snapshots[0],snapshots[1]);assert.equal(snapshots[1],snapshots[2]);
});
test('clock caps slow frames and drops owed ticks on reset',()=>{
  const c=createClock();let ticks=0;
  assert.equal(advanceClock(c,9000,()=>ticks++),MAX_TICKS);assert.equal(ticks,MAX_TICKS);
  assert.equal(advanceClock(c,0,()=>ticks++),0);
  advanceClock(c,TICK_MS/2,()=>ticks++);resetClock(c);
  assert.equal(advanceClock(c,TICK_MS/2,()=>ticks++),0);
  assert.equal(advanceClock(c,NaN,()=>ticks++),0);
});
test('one thumb ownership, deadzone, release/cancel and one-shot dodge',()=>{
  const i=createInput();
  assert(beginMove(i,1,90,110));assert(!beginMove(i,2,50,50));assert(!queueDodge(i,2));
  assert(movePointer(i,1,94,110));assert.deepEqual(sampleInput(i),{x:0,y:0,dodge:false});
  assert(!movePointer(i,2,200,110));assert(movePointer(i,1,300,110));
  near(i.x,1);near(i.currentX,126);
  assert(endMove(i,1));assert(queueDodge(i,1));assert(!queueDodge(i,1));
  assert.deepEqual(sampleInput(i),{x:0,y:0,dodge:true});
  assert.deepEqual(sampleInput(i),{x:0,y:0,dodge:false});
  assert(beginMove(i,3,50,50));movePointer(i,3,70,70);clearInput(i);
  assert.equal(i.id,null);assert.deepEqual(sampleInput(i),{x:0,y:0,dodge:false});
});

test('Android P0 packages only the local modules and declares no permissions or bridge', async()=>{
  const {readFileSync, existsSync}=await import('node:fs');
  const read=(path)=>readFileSync(new URL(path,import.meta.url),'utf8');
  const manifest=read('./app/src/main/AndroidManifest.xml');
  const activity=read('./app/src/main/java/com/factory/projectdusk/MainActivity.java');
  const html=read('./app/src/main/assets/index.html');
  assert.doesNotMatch(manifest,/<uses-permission\b/);
  assert.match(manifest,/android:allowBackup="false"/);
  assert.match(manifest,/android:usesCleartextTraffic="false"/);
  for (const setting of ['setAllowFileAccess(false)','setAllowContentAccess(false)','setBlockNetworkLoads(true)','setDomStorageEnabled(false)']) {
    assert(activity.includes(setting),`Missing ${setting}`);
  }
  assert.doesNotMatch(activity,/addJavascriptInterface\s*\(/);
  assert.match(html,/connect-src 'none'/);
  assert.doesNotMatch(html,/(?:src|href)="https?:/);
  for(const file of ['index.html','styles.css','game/engine.mjs','game/clock.mjs','game/input.mjs','game/render.mjs','game/ui.mjs']) {
    assert(activity.includes('"/assets/'+file+'"'),`Not allowlisted: ${file}`);
    assert(existsSync(new URL('./app/src/main/assets/'+file,import.meta.url)),`Missing ${file}`);
  }
  assert.match(activity,/text\/javascript/);
  assert.match(activity,/getOnBackInvokedDispatcher\(\)/);
  assert.match(activity,/onKeyUp\(int keyCode, KeyEvent event\)/);
  assert.doesNotMatch(activity,/void onBackPressed\(/);
});
