export const LEVELS = [[20,0,0,0,8],[25,0,0,0,12],[30,0,0,0,18],[28,2,0,0,18],[32,3,0,0,24],[30,2,3,0,24],[35,3,4,0,30],[32,2,3,1,27],[38,3,4,2,35],[42,4,5,2,40]];
const W=360,H=640,R=5,DT=1/60;
export function createGame(level=1){
 if(!Number.isInteger(level)||level<1||level>10) throw RangeError('level');
 let seed=level; const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const spec=LEVELS[level-1], balls=[];
 for(let type=0;type<4;type++) for(let i=0;i<spec[type];i++){
 let x,y; for(let attempt=0;attempt<100;attempt++){x=R+rand()*(W-2*R);y=R+rand()*(H-2*R);if(balls.every(b=>Math.hypot(b.x-x,b.y-y)>=2*R))break;}
 const a=rand()*Math.PI*2,v=35+rand()*45;balls.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,type,alive:true});
 }
 return {level,balls,waves:[],holes:[],score:0,target:spec[4],taps:2,state:'READY'};
}
function wave(g,x,y,max,type=0){g.waves.push({x,y,max,age:0,type});}
export function tap(g,x,y){
 if(g.state!=='READY'||g.taps<=0||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>W||y<0||y>H)return false;
 g.taps--;g.state='CHAIN';wave(g,x,y,64);return true;
}
export function step(g){
 if(g.state!=='READY'&&g.state!=='CHAIN')return;
 for(const b of g.balls){if(!b.alive)continue;
 for(const h of g.holes){const dx=h.x-b.x,dy=h.y-b.y,d=Math.hypot(dx,dy);if(d>0&&d<100){const pull=Math.min(d,120*DT);b.x+=dx/d*pull;b.y+=dy/d*pull;}}
 b.x+=b.vx*DT;b.y+=b.vy*DT;
 if(b.x<R||b.x>W-R){b.x=Math.max(R,Math.min(W-R,b.x));b.vx=b.x===R?Math.abs(b.vx):-Math.abs(b.vx);}
 if(b.y<R||b.y>H-R){b.y=Math.max(R,Math.min(H-R,b.y));b.vy=b.y===R?Math.abs(b.vy):-Math.abs(b.vy);}
 }
 if(g.state!=='CHAIN')return;
 for(const h of g.holes){h.age+=DT;if(h.age>=.6)wave(g,h.x,h.y,64,3);}
 g.holes=g.holes.filter(h=>h.age<.6);
 const active=g.waves.slice();
 for(const w of active){w.age+=DT;const radius=w.max*Math.min(1,w.age/.35);
 for(const b of g.balls){if(!b.alive||Math.hypot(b.x-w.x,b.y-w.y)>radius+R)continue;
 b.alive=false;g.score++;
 if(b.type===3)g.holes.push({x:b.x,y:b.y,age:0});
 else if(b.type===2){for(let i=0;i<3;i++){const a=i*Math.PI*2/3;wave(g,b.x+20*Math.cos(a),b.y+20*Math.sin(a),32,2);}}
 else wave(g,b.x,b.y,b.type===1?96:48,b.type);
 }}
 g.waves=g.waves.filter(w=>w.age<.8);
 if(!g.waves.length&&!g.holes.length)g.state=g.score>=g.target?'CLEARED':g.taps?'READY':'FAILED';
}
