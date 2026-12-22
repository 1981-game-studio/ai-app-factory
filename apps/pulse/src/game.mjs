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
const coreColors=['#39ffe1','#ff9b43','#ad79ff','#ff56b1'];
function polygon(n,r,angle=-Math.PI/2){ctx.beginPath();for(let i=0;i<n;i++){const a=angle+i*Math.PI*2/n;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();}
function drawCore(b,t){
 const color=coreColors[b.type],r=5;
 ctx.save();ctx.translate(b.x,b.y);
 const glow=ctx.createRadialGradient(0,0,0,0,0,13);glow.addColorStop(0,color+'66');glow.addColorStop(1,color+'00');ctx.fillStyle=glow;ctx.fillRect(-13,-13,26,26);
 ctx.strokeStyle=color;ctx.lineWidth=.85;
 if(b.type===3){
 ctx.save();ctx.rotate(-.55);ctx.beginPath();ctx.ellipse(0,0,8,2.5,0,0,Math.PI*2);ctx.stroke();ctx.restore();
 ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle='#02030a';ctx.fill();ctx.stroke();
 ctx.save();ctx.rotate(-.55);ctx.beginPath();ctx.ellipse(0,0,8,2.5,0,0,Math.PI);ctx.stroke();ctx.restore();
 }else{
 ctx.save();if(b.type===0){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);}else polygon(b.type===1?6:3,r);
 const fill=ctx.createRadialGradient(-1,-1,0,0,0,r);fill.addColorStop(0,color);fill.addColorStop(1,'#101323');ctx.fillStyle=fill;ctx.fill();ctx.stroke();ctx.clip();
 for(let k=0;k<3;k++){const a=k*Math.PI*2/3+t*.002+b.x*.03;ctx.beginPath();ctx.moveTo(0,0);for(let j=1;j<=6;j++){const q=a+Math.sin(j*1.3+t*.009+k)*.35;ctx.lineTo(Math.cos(q)*j,Math.sin(q)*j);}ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();ctx.strokeStyle='#ffffffaa';ctx.lineWidth=.4;ctx.stroke();}
 ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
 ctx.strokeStyle=color;ctx.lineWidth=.65;ctx.globalAlpha=.65;
 if(b.type===0){for(let k=0;k<3;k++){const a=t*.001+k*Math.PI*2/3;ctx.beginPath();ctx.arc(0,0,7,a,a+.9);ctx.stroke();}}
 if(b.type===1){ctx.beginPath();for(let k=0;k<12;k++){const a=k*Math.PI/6,rr=k%2?5.5:7.5;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;k?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.stroke();}
 if(b.type===2)polygon(3,7),ctx.stroke();
 }
 ctx.restore();
}

let last=0,acc=0;
function frame(t){acc+=Math.min(.1,(t-(last||t))/1000);last=t;while(acc>=1/60){if(!paused)step(g);acc-=1/60;}
if(g.state==='CLEARED'&&g.level<10&&unlocked<=g.level){unlocked=g.level+1;try{localStorage.setItem('pulse-unlocked',String(unlocked));}catch{}options();}
const hud='목표 '+g.score+'/'+g.target+' · 터치 '+g.taps;if($('hud').textContent!==hud)$('hud').textContent=hud;
const result=paused?'일시정지':g.state==='CLEARED'?'성공!':g.state==='FAILED'?'다시 도전하세요':g.state==='CHAIN'?'연쇄 폭발 중':'터치하여 폭발시키세요';if($('result').textContent!==result)$('result').textContent=result;
$('next').disabled=g.state!=='CLEARED'||g.level===10;
ctx.clearRect(0,0,360,640);
for(const b of g.balls){if(b.alive)drawCore(b,t);}
for(const w of g.waves){ctx.strokeStyle='#67e8f9';ctx.beginPath();ctx.arc(w.x,w.y,w.max*Math.min(1,w.age/.35),0,Math.PI*2);ctx.stroke();}
for(const h of g.holes){ctx.strokeStyle='#f472b6';ctx.beginPath();ctx.arc(h.x,h.y,100,0,Math.PI*2);ctx.stroke();}
if(keyboard){ctx.strokeStyle='#fff';ctx.strokeRect(aim.x-6,aim.y-6,12,12);}requestAnimationFrame(frame);}
requestAnimationFrame(frame);