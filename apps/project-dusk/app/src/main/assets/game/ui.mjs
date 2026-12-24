import {createRun,step} from './engine.mjs';
import {createClock,advanceClock,resetClock} from './clock.mjs';
import {createInput,beginMove,movePointer,endMove,queueDodge,clearInput,sampleInput} from './input.mjs';
import {createRenderer} from './render.mjs';

const byId=id=>document.getElementById(id);
const home=byId('home'),play=byId('play'),move=byId('move'),dodge=byId('dodge');
const overlay=byId('overlay'),joystick=byId('joystick'),stick=byId('stick');
const input=createInput(),clock=createClock(),renderer=createRenderer(byId('world'));
const keys=new Set(), motionKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d']);
let mode='HOME',run=null,stress=false,mirrored=false,seed=0;
let lastFrame=0,countdownEnd=0,buttonMessageUntil=0,lastHud=0,lastStats=0,keyboardDodge=false;
const frameTimes=new Float32Array(600);
let frameCount=0,frameWrite=0;

function resetStats(){
  frameCount=frameWrite=0;lastStats=0;
  byId('fps').textContent='FPS —';byId('p95').textContent='p95 —';byId('slow').textContent='지연 —';
}
function sampleFrame(ms,now){
  if(!(ms>0))return;
  frameTimes[frameWrite]=ms;frameWrite=(frameWrite+1)%frameTimes.length;frameCount=Math.min(frameCount+1,frameTimes.length);
  if(now-lastStats<500)return;lastStats=now;
  const samples=Array.from(frameTimes.subarray(0,frameCount)).sort((a,b)=>a-b);
  if(samples.length===0)return;
  const median=(samples[Math.floor((samples.length-1)/2)]+samples[Math.floor(samples.length/2)])/2;
  const p95=samples[Math.max(0,Math.ceil(samples.length*.95)-1)];
  const slow=samples.filter(v=>v>100).length/samples.length*100;
  byId('fps').textContent='FPS '+(1000/median).toFixed(1);
  byId('p95').textContent='p95 '+p95.toFixed(1)+'ms';
  byId('slow').textContent='지연 '+slow.toFixed(1)+'%';
}
function clearControls(){
  const id=input.id;
  clearInput(input);keys.clear();keyboardDodge=false;joystick.hidden=true;
  if(id!==null&&id!==undefined&&move.hasPointerCapture?.(id))move.releasePointerCapture(id);
}
function panel(title,message,{resume=false,retry=false,exit=true}={}){
  overlay.hidden=false;byId('panelTitle').textContent=title;byId('panelText').textContent=message;
  byId('continue').hidden=!resume;byId('retry').hidden=!retry;byId('exit').hidden=!exit;
  for(const e of [byId('pause'),move,dodge])e.inert=true;
  (resume?byId('continue'):retry?byId('retry'):exit?byId('exit'):byId('panelTitle')).focus();
}
function hidePanel(){
  overlay.hidden=true;for(const e of [byId('pause'),move,dodge])e.inert=false;
}
function hud(now,force=false){
  if(!run||(!force&&now-lastHud<80))return;lastHud=now;
  let p=run.player;
  byId('hpText').textContent=p.hp+' / '+p.maxHp;byId('hpBar').max=p.maxHp;byId('hpBar').value=p.hp;
  byId('ember').textContent=String(run.ember);
  byId('enemyCount').textContent='적 '+run.enemies.filter(e=>e.hp>0).length;
  if(now>=buttonMessageUntil)byId('dodgeStatus').textContent=p.cooldown>0?(p.cooldown/60).toFixed(1)+'초':'준비';
  dodge.setAttribute('aria-disabled',String(p.cooldown>0));
}
function start(newStress){
  stress=newStress;seed=(seed+1)>>>0;run=createRun(seed,stress);
  renderer.reset();clearControls();resetStats();resetClock(clock);
  home.hidden=true;play.hidden=false;
  byId('zone').textContent=stress?'최대 부하 · 12마리':'꺼진 초소';
  hud(performance.now(),true);renderer.draw(run);
  countdown();
}
function countdown(){
  mode='COUNTDOWN';clearControls();resetClock(clock);lastFrame=0;
  countdownEnd=performance.now()+800;
  panel('준비','잠시 후 전투가 시작됩니다.',{exit:false});
}
function pause(){
  if(mode!=='PLAY'&&mode!=='COUNTDOWN')return;
  mode='PAUSED';clearControls();resetClock(clock);lastFrame=0;
  panel('일시정지','전투가 멈췄습니다. 재개하거나 홈으로 돌아갈 수 있습니다.',{resume:true});
}
function goHome(){
  mode='HOME';clearControls();resetClock(clock);lastFrame=0;run=null;
  hidePanel();play.hidden=true;home.hidden=false;byId('start').focus();
}
function terminal(){
  const cleared=run.status==='CLEAR';mode=cleared?'CLEAR':'DEAD';clearControls();resetClock(clock);
  hud(performance.now(),true);
  panel(cleared?'초소 해방':'등불이 꺼졌습니다','획득 잔불 '+run.ember+'\n남은 생명력 '+run.player.hp+' / '+run.player.maxHp,{retry:true});
}

function movementPoint(e){
  const bounds=move.getBoundingClientRect();return [e.clientX-bounds.left,e.clientY-bounds.top];
}
function updateJoystick(){
  joystick.style.left=input.startX+'px';joystick.style.top=input.startY+'px';
  // Translate only the visual joystick by the raw displacement, capped to 36 CSS pixels.
  const dx=input.currentX-input.startX,dy=input.currentY-input.startY;
  const length=Math.hypot(dx,dy),scale=length>0?Math.min(1,36/length):0;
  stick.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';
}
move.addEventListener('pointerdown',e=>{
  if(mode!=='PLAY'||e.button!==0)return;
  const [x,y]=movementPoint(e);
  if(!beginMove(input,e.pointerId,x,y))return;
  e.preventDefault();move.setPointerCapture(e.pointerId);joystick.hidden=false;updateJoystick();
});
move.addEventListener('pointermove',e=>{
  if(e.pointerId!==input.id)return;
  const [x,y]=movementPoint(e);movePointer(input,e.pointerId,x,y);updateJoystick();
});
function releasePointer(e){
  if(e.pointerId!==input.id)return;
  endMove(input,e.pointerId);joystick.hidden=true;
  if(move.hasPointerCapture(e.pointerId))move.releasePointerCapture(e.pointerId);
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])move.addEventListener(event,releasePointer);
dodge.addEventListener('pointerdown',e=>{
  if(mode!=='PLAY'||e.button!==0)return;
  e.preventDefault(); // Avoid synthesizing a second click for a touch dodge.
  if(!queueDodge(input,e.pointerId)){byId('dodgeStatus').textContent='이동 해제';buttonMessageUntil=performance.now()+450;}
});
// Accessible button activation by keyboard or assistive technology; physical pointer input handled above.
dodge.addEventListener('click',e=>{
  if(mode==='PLAY'&&e.detail===0&&!queueDodge(input,-1)){byId('dodgeStatus').textContent='이동 해제';buttonMessageUntil=performance.now()+450;}
});
byId('start').addEventListener('click',()=>start(false));
byId('stress').addEventListener('click',()=>start(true));
byId('hand').addEventListener('click',()=>{
  mirrored=!mirrored;byId('deck').classList.toggle('mirror',mirrored);
  byId('hand').textContent='조작 위치 · '+(mirrored?'왼손':'오른손');
  byId('hand').setAttribute('aria-pressed',String(mirrored));
});
byId('pause').addEventListener('click',pause);
byId('continue').addEventListener('click',countdown);
byId('retry').addEventListener('click',()=>start(stress));
byId('exit').addEventListener('click',goHome);
document.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&!overlay.hidden){
    const buttons=[byId('continue'),byId('retry'),byId('exit')].filter(b=>!b.hidden);
    if(buttons.length===0){e.preventDefault();return;}
    const first=buttons[0],last=buttons[buttons.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    return;
  }
  if(mode!=='PLAY')return;
  if(motionKeys.has(e.key)){keys.add(e.key);e.preventDefault();}
  if(e.key===' '&&!e.repeat&&e.target.tagName!=='BUTTON'){keyboardDodge=true;e.preventDefault();}
  if(e.key==='Escape'){pause();e.preventDefault();}
});
document.addEventListener('keyup',e=>keys.delete(e.key));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.addEventListener('blur',pause);
window.addEventListener('pagehide',pause);
window.addEventListener('resize',pause);
window.duskPause=pause;
window.duskBack=()=>{
  if(mode==='HOME')return false;
  if(mode==='PLAY'||mode==='COUNTDOWN')pause();
  else if(mode==='PAUSED')countdown();
  else goHome();
  return true;
};

function tick(){
  if(mode!=='PLAY'||run.status!=='PLAY')return;
  const command=sampleInput(input);
  if(input.id===null||input.id===undefined){
    const x=Number(keys.has('ArrowRight')||keys.has('d'))-Number(keys.has('ArrowLeft')||keys.has('a'));
    const y=Number(keys.has('ArrowDown')||keys.has('s'))-Number(keys.has('ArrowUp')||keys.has('w'));
    if(x||y){const norm=Math.hypot(x,y);command.x=x/norm;command.y=y/norm;}
    command.dodge=command.dodge||keyboardDodge;
  }
  keyboardDodge=false;step(run,command);renderer.consume(run.events,run.tick);
}
function frame(now){
  if(mode==='COUNTDOWN'){
    if(now>=countdownEnd){hidePanel();mode='PLAY';lastFrame=now;byId('pause').focus();}
  }else if(mode==='PLAY'){
    if(lastFrame){const elapsed=now-lastFrame;sampleFrame(elapsed,now);advanceClock(clock,elapsed,tick);}
    lastFrame=now;renderer.draw(run);hud(now);
    if(run.status!=='PLAY')terminal();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
