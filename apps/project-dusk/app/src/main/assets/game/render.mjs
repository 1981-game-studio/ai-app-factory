import {WIDTH, HEIGHT, WALL, OBSTACLES, PLAYER_RADIUS, ENEMY_ATTACK_RANGE, ENEMY_WINDUP, ATTACK_RANGE} from './engine.mjs';

const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function makeFloor(){
  const canvas=document.createElement('canvas'); canvas.width=WIDTH; canvas.height=HEIGHT;
  const c=canvas.getContext('2d',{alpha:false});
  const palette=['#1b2d2a','#1d302d','#20332e','#223531','#243832'];
  let seed=14595;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  rect(c,'#101d1c',0,0,WIDTH,HEIGHT);
  for(let y=WALL;y<HEIGHT-WALL;y+=16)for(let x=WALL;x<WIDTH-WALL;x+=16){
    rect(c,palette[Math.floor(random()*palette.length)],x,y,Math.min(16,WIDTH-WALL-x),Math.min(16,HEIGHT-WALL-y));
    if(random()<.45)rect(c,'#304338',x+3,y+4,3,1);
    if(random()<.45)rect(c,'#142522',x+10,y+10,3,2);
  }
  for(let y=0;y<HEIGHT;y+=16){rect(c,'#344941',0,y,WALL,13);rect(c,'#344941',WIDTH-WALL,y,WALL,13);rect(c,'#52644e',0,y,1,13);}
  for(let x=0;x<WIDTH;x+=16){rect(c,'#425047',x,0,13,WALL);rect(c,'#425047',x,HEIGHT-WALL,13,WALL);}
  for(const o of OBSTACLES){
    rect(c,'#0f1b1a',o.x-2,o.y+3,o.w+4,o.h+4);
    rect(c,'#34423b',o.x,o.y,o.w,o.h);
    for(let x=o.x;x<o.x+o.w;x+=12){rect(c,'#526151',x,o.y,10,10);rect(c,'#263831',x,o.y+11,11,1);}
    rect(c,'#58664f',o.x,o.y,o.w,2);rect(c,'#202f28',o.x,o.y+o.h-4,o.w,4);
    rect(c,'#7f7454',o.x+5,o.y+7,5,2);rect(c,'#526d49',o.x+o.w-10,o.y+3,8,4);
  }
  return canvas;
}

function ring(c,x,y,r,color,width=1,dash=[]){
  c.save();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.beginPath();c.arc(Math.round(x),Math.round(y),r,0,2*Math.PI);c.stroke();c.restore();
}
function player(c,p){
  const x=Math.round(p.x),y=Math.round(p.y);
  // Original lantern courier pixel silhouette; model position is the foot anchor.
  rect(c,'#0c1616',x-6,y+2,12,3);
  if(p.dodgeTicks>0){ring(c,x,y,PLAYER_RADIUS+2,'#b6e4dc',2);}
  if(p.hitTicks>0){ring(c,x,y,PLAYER_RADIUS+4,'#ffc6b6');}
  rect(c,'#708d95',x-4,y-8,8,10);rect(c,'#374e58',x-5,y-3,10,6);
  rect(c,'#23363d',x-5,y-10,10,3);rect(c,'#536c6b',x-3,y-12,6,3);
  rect(c,'#e8c79e',x-2,y-7,4,3);rect(c,'#1f2833',x-3,y+2,2,2);rect(c,'#1f2833',x+1,y+2,2,2);
  const litX=x+(p.facingX<-.2?-7:6);
  rect(c,'#5a492f',litX-1,y-2,5,5);rect(c,'#ffd078',litX,y-1,3,3);
}
function enemy(c,e){
  const x=Math.round(e.x),y=Math.round(e.y);
  rect(c,'#0d1715',x-7,y+2,14,4);rect(c,'#624e55',x-5,y-6,10,8);
  rect(c,'#86707a',x-3,y-9,6,3);rect(c,'#ad777a',x-6,y-6,2,5);rect(c,'#b68c82',x+4,y-6,2,5);
  rect(c,'#d7c692',x-3,y-3,2,2);rect(c,'#d7c692',x+1,y-3,2,2);
  if(e.state==='windup')rect(c,'#ffe2bb',x-2,y-14,4,4);
  if(e.state==='recover')rect(c,'#76a99c',x-2,y-13,4,1);
  rect(c,'#0a1515',x-8,y-12,16,2);rect(c,'#d99384',x-8,y-12,Math.max(0,Math.round(16*e.hp/e.maxHp)),2);
}

export function createRenderer(canvas){
  const c=canvas.getContext('2d',{alpha:false});
  if(!c)throw Error('Canvas2D unavailable');
  const floor=makeFloor();
  const actors=[];const effects=[];const light=document.createElement('canvas');
  light.width=64;light.height=64;const lc=light.getContext('2d');
  const g=lc.createRadialGradient(32,32,3,32,32,31);
  g.addColorStop(0,'#ffcf7533');g.addColorStop(1,'#ffcf7500');lc.fillStyle=g;lc.fillRect(0,0,64,64);
  c.imageSmoothingEnabled=false;
  return {
    reset(){effects.length=0;},
    consume(events,tick){
      for(const e of events){
        if(!['slash','dodge','hit','enemyHit','kill'].includes(e.type))continue;
        if(effects.length===128)effects.shift();
        effects.push({...e,end:tick+12});
      }
    },
    draw(state){
      c.drawImage(floor,0,0);
      const p=state.player;
      c.drawImage(light,Math.round(p.x)-32,Math.round(p.y)-32,64,64);
      // Pattern and outline communicate danger independently of the red tint.
      for(const e of state.enemies){
        if(e.hp>0 && e.state==='windup'){
          c.fillStyle='#e36c6c22';c.beginPath();c.arc(e.x,e.y,ENEMY_ATTACK_RANGE,0,2*Math.PI);c.fill();
          ring(c,e.x,e.y,ENEMY_ATTACK_RANGE,'#ffd3ae',1,[3,3]);
          ring(c,e.x,e.y,Math.max(4,ENEMY_ATTACK_RANGE*(1-Math.min(ENEMY_WINDUP,e.timer)/ENEMY_WINDUP)),'#d97576');
        }
      }
      actors.length=0;actors.push(p);for(const e of state.enemies)if(e.hp>0)actors.push(e);
      actors.sort((a,b)=>a.y-b.y);
      for(const a of actors)if(a===p)player(c,p);else enemy(c,a);
      for(const o of state.projectiles??[])rect(c,'#ffd19b',o.x-2,o.y-2,4,4);
      for(let i=effects.length-1;i>=0;i--){
        const f=effects[i];if(f.end<state.tick){effects.splice(i,1);continue;}
        const age=12-(f.end-state.tick);
        if(f.type==='slash'){
          const angle=Math.atan2(f.facingY??0,f.facingX??1);
          c.strokeStyle='#ffe2a0';c.lineWidth=2;c.beginPath();c.arc(f.x,f.y,ATTACK_RANGE,angle-Math.PI/3,angle+Math.PI/3);c.stroke();
        } else if(f.type==='dodge')ring(c,f.x,f.y,6+age,'#c8e8df');
        else {
          const color=f.type==='kill'?'#ffd078':f.type==='hit'?'#ffe0d0':'#ebaa87';
          for(let j=0;j<4;j++){const dir=j*Math.PI/2;rect(c,color,f.x+Math.cos(dir)*age,f.y+Math.sin(dir)*age,2,2);}
        }
      }
    }
  };
}
