import {createGame,tap,step} from './engine.mjs';
const $=id=>document.getElementById(id),c=$('field'),ctx=c.getContext('2d'),level=$('level');
let unlocked=1;try{const n=Number(localStorage.getItem('pulse-unlocked'));if(Number.isInteger(n)&&n>=1&&n<=10)unlocked=n;}catch{}
let g=createGame(),paused=false,aim={x:180,y:320},keyboard=false;
function options(){level.replaceChildren();for(let i=1;i<=unlocked;i++){const o=document.createElement('option');o.value=i;o.textContent=i;level.append(o);}level.value=g.level;}
function reset(n){g=createGame(n);paused=false;$('pause').textContent='일시정지';options();}
options();level.onchange=()=>reset(Number(level.value));$('restart').onclick=()=>reset(g.level);$('next').onclick=()=>{if(g.state==='CLEARED'&&g.level<10)reset(g.level+1);};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'계속':'일시정지';};
document.addEventListener('visibilitychange',()=>{if(document.hidden){paused=true;$('pause').textContent='계속';}});
c.addEventListener('pointerdown',e=>{keyboard=false;if(paused)return;const r=c.getBoundingClientRect();tap(g,(e.clientX-r.left)*360/r.width,(e.clientY-r.top)*640/r.height);});
c.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;e.preventDefault();keyboard=true;if(e.key==='Enter'||e.key===' '){if(!paused)tap(g,aim.x,aim.y);return;}aim.x=Math.max(0,Math.min(360,aim.x+(e.key==='ArrowRight'?12:e.key==='ArrowLeft'?-12:0)));aim.y=Math.max(0,Math.min(640,aim.y+(e.key==='ArrowDown'?12:e.key==='ArrowUp'?-12:0)));});
let last=0,acc=0;
function frame(t){acc+=Math.min(.1,(t-(last||t))/1000);last=t;while(acc>=1/60){if(!paused)step(g);acc-=1/60;}
if(g.state==='CLEARED'&&g.level<10&&unlocked<=g.level){unlocked=g.level+1;try{localStorage.setItem('pulse-unlocked',String(unlocked));}catch{}options();}
const hud='목표 '+g.score+'/'+g.target+' · 터치 '+g.taps;if($('hud').textContent!==hud)$('hud').textContent=hud;
const result=paused?'일시정지':g.state==='CLEARED'?'성공!':g.state==='FAILED'?'다시 도전하세요':g.state==='CHAIN'?'연쇄 폭발 중':'터치하여 폭발시키세요';if($('result').textContent!==result)$('result').textContent=result;
$('next').disabled=g.state!=='CLEARED'||g.level===10;
ctx.clearRect(0,0,360,640);
for(const b of g.balls){if(!b.alive)continue;ctx.fillStyle=['#5eead4','#fb923c','#c084fc','#f472b6'][b.type];ctx.beginPath();ctx.arc(b.x,b.y,5,0,Math.PI*2);ctx.fill();if(b.type){ctx.strokeStyle='#fff';ctx.strokeRect(b.x-2,b.y-2,4,4);}}
for(const w of g.waves){ctx.strokeStyle='#67e8f9';ctx.beginPath();ctx.arc(w.x,w.y,w.max*Math.min(1,w.age/.35),0,Math.PI*2);ctx.stroke();}
for(const h of g.holes){ctx.strokeStyle='#f472b6';ctx.beginPath();ctx.arc(h.x,h.y,100,0,Math.PI*2);ctx.stroke();}
if(keyboard){ctx.strokeStyle='#fff';ctx.strokeRect(aim.x-6,aim.y-6,12,12);}requestAnimationFrame(frame);}
requestAnimationFrame(frame);