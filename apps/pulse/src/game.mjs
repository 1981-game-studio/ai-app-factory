import {createGame,tap,step} from './engine.mjs';
import {setSound,unlockSound,playCore,pauseSound} from './audio.mjs';
let sound=true;try{sound=localStorage.getItem('pulse-sound')!=='off';}catch{}
setSound(sound);
let haptic=true,lastBuzz=-1000;try{haptic=localStorage.getItem('pulse-haptic')!=='off';}catch{}
function buzz(ms){if(!haptic||paused||document.hidden)return;try{navigator.vibrate?.(ms);}catch{}}
function stopBuzz(){try{navigator.vibrate?.(0);}catch{}}
const $=id=>document.getElementById(id),c=$('field'),ctx=c.getContext('2d'),level=$('level');
let unlocked=1;try{const n=Number(localStorage.getItem('pulse-unlocked'));if(Number.isInteger(n)&&n>=1&&n<=10)unlocked=n;}catch{}
let records={};try{const raw=JSON.parse(localStorage.getItem('pulse-records')||'{}');for(let i=1;i<=10;i++){const v=raw?.[i];if(v&&['stars','score','chain'].every(k=>Number.isInteger(v[k])&&v[k]>=0)&&v.stars<=3&&v.score<=1000&&v.chain<=v.score)records[i]=v;}}catch{}
function saveRecord(stars){const old=records[g.level]||{stars:0,score:0,chain:0};records[g.level]={stars:Math.max(old.stars,stars),score:Math.max(old.score,g.score),chain:Math.max(old.chain,maxChain)};try{localStorage.setItem('pulse-records',JSON.stringify(records));}catch{}options();}
let g=createGame(),paused=false,aim={x:180,y:320},keyboard=false;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let sparks=[],visualTime=0,chainBase=0,maxChain=0,finishedAt=null;
const nodes=[[75,350],[110,265],[138,206],[166,194],[194,182],[246,326],[238,100],[160,65],[78,105],[280,48]],edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[4,6],[6,7],[7,8],[8,2],[6,9]];
let selected=1,mapOpen=true,entering=false;
function renderMap(){
 const root=$('star-nodes'),svg=$('star-lines');root.replaceChildren();svg.replaceChildren();
 const ns='http://www.w3.org/2000/svg',cleared=nodes.filter((_,i)=>(records[i+1]?.stars||0)>0).length;
 $('restoration').textContent='복원율 '+cleared*10+'%'+(cleared===10?' · ORION 복원 완료':'');
 for(let i=0;i<65;i++){const dot=document.createElementNS(ns,'circle');dot.setAttribute('cx',String(5+i*73%310));dot.setAttribute('cy',String(5+i*127%410));dot.setAttribute('r',i%9===0?'1.2':'.55');dot.setAttribute('fill','#8195b0');dot.setAttribute('opacity','.4');svg.append(dot);}
 if(cleared===10){const figure=document.createElementNS(ns,'path');figure.setAttribute('d','M160 65 Q145 40 160 28 Q175 40 160 65 L238 100 L194 182 L246 326 L166 220 L75 350 L138 206 L78 105 Z');figure.setAttribute('fill','#65ffe0');figure.setAttribute('fill-opacity','.07');figure.setAttribute('stroke','#65ffe0');figure.setAttribute('stroke-opacity','.35');figure.setAttribute('class','orion-reveal');svg.append(figure);}
 for(const [a,b] of edges){const lit=records[a+1]?.stars>0&&records[b+1]?.stars>0;if(!lit&&(a+1>unlocked||b+1>unlocked))continue;const line=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:nodes[a][0],y1:nodes[a][1],x2:nodes[b][0],y2:nodes[b][1],stroke:lit?'#65ffe0':'#41516c','stroke-width':lit?2:1}))line.setAttribute(k,String(v));svg.append(line);}
 nodes.forEach(([x,y],i)=>{const n=i+1,stars=records[n]?.stars||0,btn=document.createElement('button');btn.className='star-node'+(!stars&&n===unlocked?' available':'');btn.style.left=x/320*100+'%';btn.style.top=y/420*100+'%';btn.dataset.stars=stars;btn.disabled=n>unlocked;btn.setAttribute('aria-pressed',String(n===selected));btn.setAttribute('aria-label','스테이지 '+n+', 별 '+stars+'개'+(btn.disabled?', 잠김':''));const glyph=document.createElement('span');glyph.textContent='✦';btn.append(glyph,document.createTextNode(String(n).padStart(2,'0')));btn.onclick=()=>{selected=n;renderMap();$('star-nodes').children[i]?.focus();};root.append(btn);});
 const best=records[selected];$('map-detail').textContent='STAGE '+selected+(best?' · 최고 '+best.score+' · '+best.chain+' CHAIN':' · 미도전');$('map-play').disabled=selected>unlocked;
}
function showMap(){ if(entering)return;$('codex').hidden=true;$('home').hidden=true;$('settings').hidden=true;$('home-back').hidden=false;mapOpen=true;selected=Math.min(g.level,unlocked);pauseSound();stopBuzz();$('star-map').hidden=false;$('play-area').hidden=true;$('map-open').hidden=true;renderMap();}
$('map-open').onclick=showMap;$('map-play').onclick=()=>{if(entering||selected>unlocked)return;entering=true;const n=selected,finish=()=>{mapOpen=false;entering=false;$('home-back').hidden=true;$('constellation').classList.remove('entering');$('star-map').hidden=true;$('play-area').hidden=false;$('map-open').hidden=false;reset(n);c.focus();};if(reducedMotion.matches){finish();return;}const node=$('star-nodes').children[n-1];if(!node?.animate){finish();return;}$('constellation').classList.add('entering');node.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:'translate(-50%,-50%) scale(3)',opacity:.15}],{duration:280,easing:'ease-in',fill:'none'}).finished.then(finish,finish);};
function options(){level.replaceChildren();for(let i=1;i<=unlocked;i++){const o=document.createElement('option');o.value=i;o.textContent='STAGE '+i+' · '+'★'.repeat(records[i]?.stars||0)+'☆'.repeat(3-(records[i]?.stars||0));level.append(o);}level.value=g.level;const best=records[g.level];$('best').textContent=best?'최고 기록 '+best.score+' · '+best.chain+' CHAIN':'아직 기록 없음';}
function reset(n){stopBuzz();lastBuzz=-1000;g=createGame(n);aim={x:180,y:320};keyboard=false;sparks=[];visualTime=0;chainBase=0;maxChain=0;finishedAt=null;$('summary').hidden=true;$('summary').classList.remove('clear');paused=false;$('pause').textContent='일시정지';options();}
function soundLabel(){$('sound').textContent=sound?'효과음 켜짐':'효과음 꺼짐';$('sound').setAttribute('aria-pressed',String(sound));}
function hapticLabel(){$('haptic').textContent=haptic?'진동 켜짐':'진동 꺼짐';$('haptic').setAttribute('aria-pressed',String(haptic));}
hapticLabel();$('haptic').onclick=()=>{haptic=!haptic;if(!haptic)stopBuzz();try{localStorage.setItem('pulse-haptic',haptic?'on':'off');}catch{}hapticLabel();};
soundLabel();$('sound').onclick=()=>{sound=!sound;setSound(sound);if(sound&&!paused&&!mapOpen&&!document.hidden)unlockSound();try{localStorage.setItem('pulse-sound',sound?'on':'off');}catch{}soundLabel();};
function drawHomeSky(){const sky=$('home-sky'),w=sky.clientWidth,h=sky.clientHeight;if(!w||!h)return;const d=Math.min(window.devicePixelRatio||1,2);sky.width=Math.round(w*d);sky.height=Math.round(h*d);const q=sky.getContext('2d');q.scale(d,d);let seed=71;const rand=()=>((seed=seed*16807%2147483647)/2147483647);const base=q.createLinearGradient(0,0,0,h);base.addColorStop(0,'#050816');base.addColorStop(.65,'#151b35');base.addColorStop(1,'#252b43');q.fillStyle=base;q.fillRect(0,0,w,h);for(let i=0;i<65;i++){const y=rand()*h,x=w*(.85-.7*y/h)+(rand()-.5)*w*.25,r=w*(.08+rand()*.24),g=q.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#7779aa12':'#a68cbd10');g.addColorStop(1,'transparent');q.fillStyle=g;q.fillRect(x-r,y-r,r*2,r*2);}for(let i=0;i<950;i++){const x=rand()*w,y=rand()*h,z=rand();q.fillStyle='rgba(220,228,250,'+(.12+z*.55)+')';q.beginPath();q.arc(x,y,.25+Math.pow(z,9)*.85,0,Math.PI*2);q.fill();}for(const group of [[[.12,.12],[.23,.19],[.19,.28],[.31,.33]],[[.65,.08],[.78,.12],[.85,.21]],[[.78,.42],[.87,.49],[.81,.58],[.71,.61]],[[.12,.58],[.22,.63],[.28,.71]]]){q.strokeStyle='#aab8d355';q.lineWidth=.7;q.beginPath();group.forEach(([x,y],i)=>i?q.lineTo(x*w,y*h):q.moveTo(x*w,y*h));q.stroke();for(const [x,y] of group){const a=x*w,b=y*h,g=q.createRadialGradient(a,b,0,a,b,7);g.addColorStop(0,'#f0f2ff');g.addColorStop(.2,'#b8c8f0aa');g.addColorStop(1,'transparent');q.fillStyle=g;q.fillRect(a-7,b-7,14,14);}}}
window.addEventListener('resize',drawHomeSky);
function showHome(){$('codex').hidden=true;mapOpen=true;pauseSound();stopBuzz();$('home').hidden=false;drawHomeSky();$('settings').hidden=true;$('star-map').hidden=true;$('play-area').hidden=true;$('map-open').hidden=true;$('home-back').hidden=true;const done=nodes.filter((_,i)=>records[i+1]?.stars>0).length;$('home-progress').textContent='ORION · 복원율 '+done*10+'%';}
function settingsLabels(){for(const [id,on,label] of [['settings-sound',sound,'효과음'],['settings-haptic',haptic,'진동']]){$(id).textContent=label+(on?' 켜짐':' 꺼짐');$(id).setAttribute('aria-pressed',String(on));}}
$('home-back').onclick=()=>{if(!entering)showHome();};function showCodex(){if(skyTransition||entering)return;mapOpen=true;pauseSound();stopBuzz();$('home').hidden=true;$('codex').hidden=false;const svg=$('codex-orion'),ns='http://www.w3.org/2000/svg';svg.replaceChildren();const count=nodes.filter((_,i)=>records[i+1]?.stars>0).length,complete=count===nodes.length;function shape(tag,attrs){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));svg.append(el);}
for(let i=0;i<130;i++)shape('circle',{cx:5+i*73%310,cy:5+i*127%410,r:i%13===0?1.1:.45,fill:'#a9b4d3',opacity:.35});
for(const [a,b] of edges){if(!records[a+1]?.stars||!records[b+1]?.stars)continue;shape('line',{x1:nodes[a][0],y1:nodes[a][1],x2:nodes[b][0],y2:nodes[b][1],stroke:'#c3cbe6','stroke-width':1});}
nodes.forEach(([x,y],i)=>{const stars=records[i+1]?.stars||0;if(stars){shape('circle',{cx:x,cy:y,r:4+stars*2,fill:'#a9b4d3',opacity:.12});shape('circle',{cx:x,cy:y,r:2.4,fill:'#f1f3ff'});}else shape('circle',{cx:x,cy:y,r:1.8,fill:'#657089',opacity:.35});});
$('codex-count').textContent='복원한 별자리 '+(complete?1:0)+' / 1';$('codex-name').textContent=complete?'ORION · 오리온자리':'미완성 별자리';$('codex-status').textContent=complete?'복원 완료 · 10개의 별이 깨어났습니다':count+' / 10 별 복원 · '+count*10+'%';svg.setAttribute('aria-label',$('codex-status').textContent);}
$('home-codex').onclick=showCodex;$('codex-back').onclick=showHome;$('codex-map').onclick=showMap;
let skyTransition=false;
function openSkyMap(){if(skyTransition||entering)return;if(reducedMotion.matches){showMap();return;}skyTransition=true;const home=$('home');home.classList.add('sky-depart');const finish=()=>{home.classList.remove('sky-depart');skyTransition=false;showMap();const map=$('star-map');map.classList.remove('sky-arrive');void map.offsetWidth;map.classList.add('sky-arrive');$('map-play').focus();};setTimeout(finish,480);}
$('home-map').onclick=openSkyMap;$('home-continue').onclick=()=>{if(skyTransition)return;showMap();selected=unlocked;renderMap();$('map-play').click();};$('home-settings').onclick=()=>{if(skyTransition)return;$('home').hidden=true;$('settings').hidden=false;settingsLabels();};$('settings-back').onclick=showHome;$('settings-sound').onclick=()=>{$('sound').click();pauseSound();settingsLabels();};$('settings-haptic').onclick=()=>{$('haptic').click();settingsLabels();};
options();renderMap();showHome();level.onchange=()=>reset(Number(level.value));$('restart').onclick=()=>reset(g.level);$('next').onclick=()=>{if(g.state==='CLEARED'&&g.level<10)reset(g.level+1);};
$('pause').onclick=()=>{paused=!paused;if(paused){pauseSound();stopBuzz();}else unlockSound();$('pause').textContent=paused?'계속':'일시정지';};
document.addEventListener('visibilitychange',()=>{if(document.hidden){paused=true;pauseSound();stopBuzz();$('pause').textContent='계속';}});
c.addEventListener('pointerdown',e=>{keyboard=false;if(paused||mapOpen||document.hidden)return;unlockSound();const r=c.getBoundingClientRect();if(tap(g,(e.clientX-r.left-c.clientLeft)*360/c.clientWidth,(e.clientY-r.top-c.clientTop)*640/c.clientHeight))chainBase=g.score;});
c.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;e.preventDefault();keyboard=true;if(e.key==='Enter'||e.key===' '){if(!paused&&!mapOpen&&!document.hidden&&!e.repeat){unlockSound();if(tap(g,aim.x,aim.y))chainBase=g.score;}return;}aim.x=Math.max(0,Math.min(360,aim.x+(e.key==='ArrowRight'?12:e.key==='ArrowLeft'?-12:0)));aim.y=Math.max(0,Math.min(640,aim.y+(e.key==='ArrowDown'?12:e.key==='ArrowUp'?-12:0)));});
const coreColors=['#39ffe1','#ff9b43','#ad79ff','#ff56b1'];
function polygon(n,r,angle=-Math.PI/2){ctx.beginPath();for(let i=0;i<n;i++){const a=angle+i*Math.PI*2/n;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();}
function drawCore(b,t){
 const color=coreColors[b.type],r=5;
 if(reducedMotion.matches)t=0;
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
 if(b.type===2){polygon(3,7);ctx.stroke();}
 }
 ctx.restore();
}

function advanceVisuals(){
 const alive=g.balls.filter(b=>b.alive);
 step(g);visualTime+=1000/60;maxChain=Math.max(maxChain,g.score-chainBase);
 if(finishedAt===null&&['CLEARED','FAILED'].includes(g.state)){finishedAt=visualTime;const clear=g.state==='CLEARED',stars=clear?(g.score===g.balls.length?3:g.taps>0?2:1):0;$('stars').textContent='★'.repeat(stars)+'☆'.repeat(3-stars);$('stats').textContent='파괴 '+g.score+'/'+g.balls.length+' · 최대 '+maxChain+' CHAIN';$('summary').classList.toggle('clear',clear);$('summary').hidden=false;saveRecord(stars);}
 const hits=alive.filter(b=>!b.alive);
 for(const b of hits)playCore(b.type,g.score-chainBase);
 if(hits.length&&visualTime-lastBuzz>=90){const combo=g.score-chainBase;const duration=Math.max(...hits.map(b=>[9,24,14,28][b.type]));buzz(Math.min(35,duration+(combo>=20?7:0)));lastBuzz=visualTime;}
 if(!reducedMotion.matches){
 for(const b of alive){if(b.alive)continue;for(let k=0;k<(g.score-chainBase>=5?24:16);k++){
 const a=k*2.39996+b.x, speed=(b.type===1?55:25)+(k%4)*18;
 if(sparks.length<400)sparks.push({x:b.x,y:b.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:.36,color:coreColors[b.type]});
 }}
 }
 for(const p of sparks){p.x+=p.vx/60;p.y+=p.vy/60;p.life-=1/60;}
 sparks=sparks.filter(p=>p.life>0&&!reducedMotion.matches);
}
function drawWave(w){
 const r=w.max*Math.min(1,w.age/.35),alpha=Math.max(0,1-w.age/.8),type=w.type??0;
 const combo=g.score-chainBase, reduced=reducedMotion.matches;
 ctx.save();ctx.translate(w.x,w.y);ctx.strokeStyle=coreColors[type];ctx.globalAlpha=alpha*.8;ctx.lineWidth=combo>=20?3.6:combo>=10?3:1.8;
 const ring=(radius)=>{ctx.beginPath();ctx.arc(0,0,Math.max(0,radius),0,Math.PI*2);ctx.stroke();};
 ring(r);
 if(!reduced&&r>3){
 const color=coreColors[type],p=Math.min(1,w.age/.35);
 ctx.globalCompositeOperation='lighter';
 const halo=ctx.createRadialGradient(0,0,0,0,0,r);
 halo.addColorStop(0,color+'44');halo.addColorStop(.65,color+'08');halo.addColorStop(1,color+'00');
 ctx.globalAlpha=alpha*.6;ctx.fillStyle=halo;ctx.fillRect(-r,-r,r*2,r*2);
 ctx.shadowColor=color;ctx.shadowBlur=6;ctx.globalAlpha=alpha*.7;ctx.lineWidth=1.2;
 const rr=r*(.75+.25*p);
 if(type===0){
 for(let k=1;k<=3;k++){ctx.globalAlpha=alpha/(k+1);ring(rr*(1-k*.15));}
 ctx.globalAlpha=alpha*.8;ctx.beginPath();for(let j=0;j<=64;j++){const a=j*Math.PI*2/64,d=Math.min(r,rr+Math.sin(a*13+w.age*45)*2*alpha),x=Math.cos(a)*d,y=Math.sin(a)*d;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.stroke();
 }
 if(type===1){for(let j=0;j<16;j++){const a=j*Math.PI/8;ctx.beginPath();ctx.moveTo(Math.cos(a)*rr*.15,Math.sin(a)*rr*.15);ctx.lineTo(Math.cos(a+.04)*rr,Math.sin(a+.04)*rr);ctx.lineTo(Math.cos(a+.1)*rr*.45,Math.sin(a+.1)*rr*.45);ctx.stroke();}}
 if(type===2){polygon(3,rr,w.age*3);ctx.stroke();ctx.globalAlpha=alpha*.45;polygon(3,rr*.65,-w.age*3);ctx.stroke();ring(rr*.5);}
 if(type===3){ctx.save();ctx.rotate(w.age*5);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.ellipse(0,0,rr,rr*.45,0,0,Math.PI*1.5);ctx.stroke();}ctx.restore();}
 }ctx.restore();
}
function drawHole(h){
 ctx.save();ctx.translate(h.x,h.y);ctx.strokeStyle=coreColors[3];ctx.globalAlpha=.65;ctx.beginPath();ctx.arc(0,0,100,0,Math.PI*2);ctx.stroke();
 if(!reducedMotion.matches){const r=100*(1-h.age/.6);for(let i=0;i<6;i++){ctx.beginPath();for(let j=0;j<=32;j++){const q=j/32,a=i*Math.PI/3+q*5+h.age*10,rr=r*(1-q);const x=Math.cos(a)*rr,y=Math.sin(a)*rr;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}}
 ctx.restore();
}
function drawEffects(){
 for(const p of sparks){ctx.save();ctx.globalAlpha=p.life/.36;ctx.strokeStyle=p.color;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.035,p.y-p.vy*.035);ctx.stroke();ctx.restore();}
 const combo=g.score-chainBase;
 if(g.state==='CHAIN'&&combo>=5){ctx.save();ctx.fillStyle='#c9fff9';ctx.font=g.score-chainBase>=30?'bold 26px system-ui':'bold 18px system-ui';ctx.textAlign='center';ctx.fillText(combo+' CHAIN',180,27);ctx.restore();}
}
let last=0,acc=0;
function frame(t){acc+=Math.min(.1,(t-(last||t))/1000);last=t;while(acc>=1/60){if(!paused&&!mapOpen&&!document.hidden)advanceVisuals();acc-=1/60;}
if(!mapOpen&&g.state==='CLEARED'&&g.level<10&&unlocked<=g.level){unlocked=g.level+1;try{localStorage.setItem('pulse-unlocked',String(unlocked));}catch{}options();}
if(mapOpen||document.hidden){requestAnimationFrame(frame);return;}
const hud='목표 '+g.score+'/'+g.target+' · 터치 '+g.taps;if($('hud').textContent!==hud)$('hud').textContent=hud;
const result=paused?'일시정지':g.state==='CLEARED'?'성공!':g.state==='FAILED'?'다시 도전하세요':g.state==='CHAIN'?'연쇄 폭발 중':'터치하여 폭발시키세요';if($('result').textContent!==result)$('result').textContent=result;
$('next').disabled=g.state!=='CLEARED'||g.level===10;
ctx.clearRect(0,0,360,640);
for(const b of g.balls){if(!b.alive)continue;if(!reducedMotion.matches){ctx.strokeStyle=coreColors[b.type]+'40';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*.13,b.y-b.vy*.13);ctx.stroke();}drawCore(b,visualTime);}
for(const w of g.waves)drawWave(w);
for(const h of g.holes)drawHole(h);
drawEffects();
if(g.state==='CLEARED'&&finishedAt!==null&&!reducedMotion.matches){const p=(visualTime-finishedAt)/450;if(p>=0&&p<1){ctx.save();ctx.strokeStyle='#5eead4';ctx.globalAlpha=(1-p)*.65;ctx.lineWidth=3;ctx.beginPath();ctx.arc(180,320,370*p,0,Math.PI*2);ctx.stroke();ctx.restore();}}
if(keyboard){ctx.strokeStyle='#fff';ctx.strokeRect(aim.x-6,aim.y-6,12,12);}requestAnimationFrame(frame);}
requestAnimationFrame(frame);
