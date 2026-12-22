// Pure fixed-tick P0 simulation. Renderer and browser APIs are deliberately absent.
export const WIDTH = 224;
export const HEIGHT = 400;
export const WALL = 8;
export const OBSTACLES = Object.freeze([Object.freeze({x:88,y:172,w:48,h:32})]);
export const PLAYER_RADIUS = 6;
export const ENEMY_RADIUS = 7;
export const DODGE_COOLDOWN = 72;
export const DODGE_DURATION = 13;
export const DODGE_IFRAMES = 12;
export const ENEMY_ATTACK_RANGE = 24;
export const ENEMY_WINDUP = 39;
export const ENEMY_RECOVER = 42;
export const ATTACK_RANGE = 32;
export const TARGET_RANGE = 40;
export const ATTACK_PERIOD = 39;
export const ATTACK_WINDUP = 7;
const PLAYER_SPEED = 88 / 60;
const DODGE_SPEED = 42 / DODGE_DURATION;
const ENEMY_SPEED = 42 / 60;
const PLAYER_DAMAGE = 14;
const ENEMY_DAMAGE = 8;
const HIT_GUARD = 30;
const EPS = 1e-8;

const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const normalize = (x,y) => {
  const n = Math.hypot(x,y);
  return n > EPS && Number.isFinite(n) ? {x:x/n,y:y/n} : {x:0,y:0};
};
const expanded = (o,r=0) => ({left:o.x-r,right:o.x+o.w+r,top:o.y-r,bottom:o.y+o.h+r});

// Padded AABB player/enemy collision, swept in bounded substeps to prevent tunnelling.
export function walkable(x,y,r=PLAYER_RADIUS) {
  return Number.isFinite(x) && Number.isFinite(y) &&
    x>=WALL+r && x<=WIDTH-WALL-r && y>=WALL+r && y<=HEIGHT-WALL-r &&
    OBSTACLES.every(o=> {
      const b=expanded(o,r);
      return x<=b.left || x>=b.right || y<=b.top || y>=b.bottom;
    });
}
function segmentIntersects(a,b,box) {
  let lo=0,hi=1;
  for (const [start,end,min,max] of [[a.x,b.x,box.left,box.right],[a.y,b.y,box.top,box.bottom]]) {
    const d=end-start;
    if (Math.abs(d)<EPS) { if (start<min || start>max) return false; continue; }
    const t1=(min-start)/d,t2=(max-start)/d;
    lo=Math.max(lo,Math.min(t1,t2)); hi=Math.min(hi,Math.max(t1,t2));
    if(lo>hi) return false;
  }
  return true;
}
export function lineOfSight(a,b,padding=0) {
  return OBSTACLES.every(o=>!segmentIntersects(a,b,expanded(o,padding)));
}
export function moveBody(body,dx,dy,r) {
  if (!Number.isFinite(dx)||!Number.isFinite(dy)) return;
  // Normal P0 maximum speed is 42px / 13 ticks; cap protects invalid adapter input.
  dx=clamp(dx,-42,42); dy=clamp(dy,-42,42);
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
  for(let i=0;i<steps;i++) {
    const x=clamp(body.x+dx/steps,WALL+r,WIDTH-WALL-r);
    if(walkable(x,body.y,r)) body.x=x;
    const y=clamp(body.y+dy/steps,WALL+r,HEIGHT-WALL-r);
    if(walkable(body.x,y,r)) body.y=y;
  }
}
function nextRandom(state) {
  let x=state.rng>>>0;
  x ^= x<<13; x ^= x>>>17; x ^= x<<5;
  state.rng=x>>>0;
  return state.rng/4294967296;
}
function spawn(state,count) {
  const candidates=[];
  // Fixed safe slots with seeded ordering. No retries, spawn overlap, or inaccessible cells.
  for(const y of [54,106,146,236,280,322]) for(const x of [34,78,146,190]) {
    if(walkable(x,y,ENEMY_RADIUS) && distance({x,y},state.player)>52) candidates.push({x,y});
  }
  for(let i=candidates.length-1;i>0;i--) {
    const j=Math.floor(nextRandom(state)*(i+1));
    [candidates[i],candidates[j]]=[candidates[j],candidates[i]];
  }
  return candidates.slice(0,count).map(({x,y},i)=>({
    id:i+1,x,y,hp:state.stress?84:28,maxHp:state.stress?84:28,type:'root',state:'chase',timer:0,aimX:0,aimY:1
  }));
}
export function createRun(seed=1,stress=false) {
  const safeSeed=Number.isFinite(seed)?seed>>>0:1;
  const state={seed:safeSeed,rng:safeSeed||1,stress:!!stress,tick:0,status:'PLAY',ember:0,
    player:{x:112,y:350,hp:100,maxHp:100,facingX:0,facingY:-1,lastMoveX:0,lastMoveY:-1,
      dodgeX:0,dodgeY:-1,dodgeTicks:0,cooldown:0,hitTicks:0,attackTicks:0,
      attackCooldown:0,attackX:0,attackY:-1,targetId:null},
    enemies:[],projectiles:[],events:[]};
  state.enemies=spawn(state,stress?12:3);
  return state;
}
function emit(state,type,body,extra={}) {
  state.events.push({type,x:body.x,y:body.y,...extra});
}
function validTarget(p,e) {
  return e.hp>0 && distance(p,e)<=TARGET_RANGE && lineOfSight(p,e);
}
function chooseTarget(state) {
  const p=state.player;
  let target=state.enemies.find(e=>e.id===p.targetId && validTarget(p,e));
  if (!target) {
    let d=Infinity;
    for(const e of state.enemies) {
      if(!validTarget(p,e)) continue;
      const current=distance(p,e);
      if(current<d-EPS || (Math.abs(current-d)<=EPS && e.id<(target?.id??Infinity))) {
        target=e; d=current;
      }
    }
  }
  p.targetId=target?.id??null;
  return target;
}
function attack(state) {
  const p=state.player;
  emit(state,'slash',p,{facingX:p.attackX,facingY:p.attackY});
  // One active hit tick; cone dot/cos(60deg), stable entity ID order.
  for(const e of state.enemies) {
    if(e.hp<=0 || distance(p,e)>ATTACK_RANGE || !lineOfSight(p,e)) continue;
    const dir=normalize(e.x-p.x,e.y-p.y);
    if(distance(p,e)>EPS && dir.x*p.attackX+dir.y*p.attackY<0.5-EPS) continue;
    e.hp=Math.max(0,e.hp-PLAYER_DAMAGE);
    emit(state,'enemyHit',e,{targetId:e.id,damage:PLAYER_DAMAGE});
    if(e.hp===0) {
      e.state='dead'; e.timer=0;
      state.ember+=1;
      emit(state,'kill',e,{targetId:e.id,ember:1});
    }
  }
}
function enemyDirection(e,p) {
  const o=OBSTACLES[0], b=expanded(o,ENEMY_RADIUS+2);
  const corners=[{x:b.left,y:b.top},{x:b.right,y:b.top},{x:b.right,y:b.bottom},{x:b.left,y:b.bottom}];
  let goal={x:clamp(p.x,WALL+ENEMY_RADIUS,WIDTH-WALL-ENEMY_RADIUS),
    y:clamp(p.y,WALL+ENEMY_RADIUS,HEIGHT-WALL-ENEMY_RADIUS)};
  // If the player is against the wall, chase a closest reachable approach point.
  if(!walkable(goal.x,goal.y,ENEMY_RADIUS+1)) {
    goal=[{x:b.left,y:goal.y},{x:b.right,y:goal.y},{x:goal.x,y:b.top},{x:goal.x,y:b.bottom}]
      .sort((a,b)=>distance(a,p)-distance(b,p))[0];
  }
  if(lineOfSight(e,goal,ENEMY_RADIUS)) return normalize(goal.x-e.x,goal.y-e.y);
  // Small deterministic visibility graph around the authored obstacle. Choosing a
  // complete path avoids oscillating between its two nearest corners.
  const nodes=[e,...corners,goal], count=nodes.length, target=count-1;
  const costs=Array(count).fill(Infinity), first=Array(count).fill(-1), done=Array(count).fill(false);
  costs[0]=0;
  for(let round=0;round<count;round++) {
    let i=-1;
    for(let k=0;k<count;k++) if(!done[k]&&(i===-1||costs[k]<costs[i])) i=k;
    if(i===-1||!Number.isFinite(costs[i]))break;
    if(i===target)break;
    done[i]=true;
    for(let j=1;j<count;j++){
      if(done[j]||i===j||!lineOfSight(nodes[i],nodes[j],ENEMY_RADIUS))continue;
      const cost=costs[i]+distance(nodes[i],nodes[j]);
      if(cost<costs[j]-EPS){costs[j]=cost;first[j]=i===0?j:first[i];}
    }
  }
  const next=nodes[first[target]];
  return next?normalize(next.x-e.x,next.y-e.y):normalize(goal.x-e.x,goal.y-e.y);
}
function enemyTick(state,e) {
  if(e.hp<=0) return;
  const p=state.player;
  if(e.state==='windup') {
    if(--e.timer<=0) {
      if(p.hp>0 && distance(p,e)<=ENEMY_ATTACK_RANGE && lineOfSight(e,p)
          && p.dodgeTicks<=DODGE_DURATION-DODGE_IFRAMES && p.hitTicks===0) {
        p.hp=Math.max(0,p.hp-ENEMY_DAMAGE);
        p.hitTicks=HIT_GUARD;
        emit(state,'hit',p,{targetId:e.id,damage:ENEMY_DAMAGE});
      }
      e.state='recover';e.timer=ENEMY_RECOVER;
    }
    return;
  }
  if(e.state==='recover') {
    if(--e.timer<=0) {e.state='chase';e.timer=0;}
    return;
  }
  const d=distance(e,p);
  if(d<=20 && lineOfSight(e,p)) {
    if(state.enemies.filter(o=>o.hp>0&&o.state==='windup').length<2) {
      const aim=normalize(p.x-e.x,p.y-e.y);
      e.aimX=aim.x;e.aimY=aim.y;
      e.state='windup'; e.timer=ENEMY_WINDUP;
    }
    return;
  }
  const dir=enemyDirection(e,p);
  e.aimX=dir.x;e.aimY=dir.y;
  const oldX=e.x,oldY=e.y;
  moveBody(e,dir.x*ENEMY_SPEED,dir.y*ENEMY_SPEED,ENEMY_RADIUS);
  // Gentle deterministic body separation. Player can pass enemies; walls cannot be crossed.
  for(const other of state.enemies) {
    if(other.id===e.id||other.hp<=0)continue;
    const delta=distance(e,other);
    const before=Math.hypot(oldX-other.x,oldY-other.y);
    if(delta<2*ENEMY_RADIUS-1 && delta<before-EPS){e.x=oldX;e.y=oldY;break;}
  }
}
export function step(state,input={}) {
  if(state.status!=='PLAY') return state;
  state.events=[];
  state.tick++;
  const p=state.player;
  p.cooldown=Math.max(0,p.cooldown-1);
  p.attackCooldown=Math.max(0,p.attackCooldown-1);
  p.hitTicks=Math.max(0,p.hitTicks-1);
  const rawX=Number.isFinite(input.x)?clamp(input.x,-1,1):0,rawY=Number.isFinite(input.y)?clamp(input.y,-1,1):0;
  const move=normalize(rawX,rawY);
  const intensity=Math.min(1,Math.hypot(rawX,rawY));
  // A dodge request has priority over movement and cancels a pending attack.
  if(input.dodge===true && p.cooldown===0 && p.dodgeTicks===0) {
    p.dodgeX=p.lastMoveX;p.dodgeY=p.lastMoveY;
    p.facingX=p.dodgeX;p.facingY=p.dodgeY;
    p.dodgeTicks=DODGE_DURATION;p.cooldown=DODGE_COOLDOWN;p.attackTicks=0;
    emit(state,'dodge',p,{facingX:p.dodgeX,facingY:p.dodgeY});
  }
  if(p.dodgeTicks>0) {
    moveBody(p,p.dodgeX*DODGE_SPEED,p.dodgeY*DODGE_SPEED,PLAYER_RADIUS);
  } else {
    if(intensity>EPS) {
      p.lastMoveX=move.x;p.lastMoveY=move.y;
      if(p.attackTicks===0){p.facingX=move.x;p.facingY=move.y;}
      moveBody(p,move.x*intensity*PLAYER_SPEED,move.y*intensity*PLAYER_SPEED,PLAYER_RADIUS);
    }
    if(p.attackTicks>0) {
      if(--p.attackTicks===0) attack(state);
    } else if(p.attackCooldown===0) {
      const target=chooseTarget(state);
      if(target) {
        const dir=normalize(target.x-p.x,target.y-p.y);
        p.attackX=dir.x||((dir.y===0)?p.facingX:0);
        p.attackY=dir.y||((dir.x===0)?p.facingY:0);
        p.facingX=p.attackX;p.facingY=p.attackY;
        p.attackTicks=ATTACK_WINDUP;p.attackCooldown=ATTACK_PERIOD;
      }
    }
  }
  for(const e of state.enemies) enemyTick(state,e);
  p.dodgeTicks=Math.max(0,p.dodgeTicks-1);
  if(p.hp<=0) {state.status='DEAD';emit(state,'dead',p);}
  else if(state.enemies.every(e=>e.hp<=0)) {state.status='CLEAR';emit(state,'clear',p);}
  return state;
}
