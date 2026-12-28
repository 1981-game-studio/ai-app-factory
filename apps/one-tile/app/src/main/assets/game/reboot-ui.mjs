import { createRebootState, previewRebootMove } from './reboot.mjs';
import { scenarios, outcome, step } from './reboot-levels.mjs';
import { localeFor } from './locale.mjs';

const get = id => document.getElementById(id);
const ko = localeFor(navigator.language).lang === 'ko';
const copy = ko ? {
  intro:'길을 연결해 구조 차량을 보내세요.', names:['쉬움','보통','어려움'], modes:['개별 이동','동시 이동','연쇄 이동'],
  tips:['타일 하나를 빈칸으로 옮기세요.','G 그룹 타일이 함께 이동합니다.','붙어 있는 타일을 밀면 함께 이동합니다.'],
  legacy:'기존 도시 모드 (C01~C10)', back:'난이도', retry:'재시작', cancel:'선택 취소', select:'타일을 탭하거나 쓸어 이동하세요.',
  selected:'방향 버튼 또는 스와이프로 이동', won:'구조 성공!', lost:'이동 횟수 소진 · 다시 도전하세요.',
  blocked:'막힌 길입니다.', boundary:'보드 밖으로 이동할 수 없습니다.', moves:'남은 이동', min:'최소 해법',
  target:'목표 칸', empty:'빈칸', fixed:'고정 장애물', tile:'도로 타일', board:'도로 퍼즐', dir:['왼쪽','위','아래','오른쪽']
} : {
  intro:'Connect the road to rescue the vehicle.', names:['Easy','Normal','Hard'], modes:['Single move','Group move','Chain push'],
  tips:['Move one road tile into an empty cell.','Tiles marked G move together.','Push touching tiles together in one direction.'],
  legacy:'Classic city mode (C01–C10)', back:'Levels', retry:'Retry', cancel:'Cancel selection', select:'Tap or swipe a road tile.',
  selected:'Swipe or use a direction button', won:'Rescue complete!', lost:'No moves left · try again.',
  blocked:'The way is blocked.', boundary:'Cannot move outside the board.', moves:'Moves left', min:'Minimum',
  target:'Target cell', empty:'Empty cell', fixed:'Fixed obstacle', tile:'Road tile', board:'Road puzzle', dir:['Left','Up','Down','Right']
};
document.documentElement.lang = ko ? 'ko' : 'en';
let index=0, scenario, state, selected=null, gesture=null, legacyLoaded=false, loading=false;
const activePointers=new Set();
const cells=[];
const dirs=[...get('r-directions').children];
function message(value){get('r-status').textContent=value;}
function screen(menu) {
  gesture=null; selected=null; activePointers.clear();
  document.body.dataset.screen='reboot';
  document.documentElement.lang=ko?'ko':'en';
  document.body.dataset.phase=menu?'HOME':'REBOOT';
  get('game').hidden=true; get('panel').hidden=true; get('reboot').hidden=false;
  get('r-menu').hidden=!menu; get('r-play').hidden=menu;
}
function clearPreview(){
  for(const node of cells) node.classList.remove('r-moving','r-destination');
}
function preview(direction){
  clearPreview();
  if(!selected || outcome(scenario,state)!=='playing') return;
  const result=previewRebootMove(state,{tileId:selected,direction,mode:scenario.level.modes[0],turn:state.turn});
  if(result.ok) for(const m of result.moves){
    cells[m.fromY*scenario.level.width+m.fromX].classList.add('r-moving');
    cells[m.y*scenario.level.width+m.x].classList.add('r-destination');
  }
}
function paint(){
  clearPreview();
  const status=outcome(scenario,state);
  get('r-moves').textContent=copy.moves+' '+state.movesLeft+'/'+scenario.level.maxMoves;
  get('r-route').classList.toggle('r-won',status==='won');
  for(let i=0;i<cells.length;i++){
    const node=cells[i], x=i%scenario.level.width, y=Math.floor(i/scenario.level.width);
    const t=state.tiles.find(t=>t.x===x&&t.y===y);
    const target=scenario.targets.some(p=>p.x===x&&p.y===y);
    node.className='r-cell'+(target?' r-target':'')+(t?(t.fixed?' r-fixed':' r-road'):'')+(t&&t.id===selected?' r-selected':'');
    node.textContent=t?(t.fixed?'▧':t.group?'═ G':'═ '+t.id):target?'···':'';
    node.dataset.tile=t&&!t.fixed?t.id:'';
    node.setAttribute('aria-label',(t?(t.fixed?copy.fixed:copy.tile+' '+t.id+(t.group?' G':'')):target?copy.target:copy.empty)+(target&&t?' · '+copy.target:'')+' '+(y+1)+', '+(x+1));
    node.setAttribute('aria-pressed',String(!!t&&t.id===selected));
    node.disabled=status!=='playing'||!t||t.fixed;
  }
  for(const b of dirs) b.disabled=!selected||status!=='playing';
  get('r-cancel').disabled=!selected;
  message(status==='won'?copy.won:status==='lost'?copy.lost:selected?copy.selected:copy.select);
}
function start(i){
  index=i; scenario=scenarios[i]; state=createRebootState(scenario.level);
  screen(false);
  get('r-title').textContent=scenario.level.levelId+' · '+copy.names[i];
  get('r-mode').textContent=copy.modes[i]; get('r-tip').textContent=copy.tips[i];
  const board=get('r-board'); board.dataset.cols=String(scenario.level.width);
  board.replaceChildren(); cells.length=0;
  for(let n=0;n<scenario.level.width*scenario.level.height;n++){
    const b=document.createElement('button'); b.type='button'; cells.push(b); board.append(b);
    b.onclick=()=>{if(!b.dataset.tile||gesture)return; if(selected!==b.dataset.tile){selected=b.dataset.tile;paint();}};
  }
  paint();
}
function move(direction){
  if(!selected)return;
  const r=step(scenario,state,selected,direction);
  state=r.state; paint();
  if(!r.ok) message(copy[r.reason]||copy.select);
}
function direction(dx,dy){
  if(Math.max(Math.abs(dx),Math.abs(dy))<18)return null;
  return Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';
}
const board=get('r-board');
const playing=()=>document.body.dataset.screen==='reboot'&&!get('r-play').hidden;
document.addEventListener('pointerdown',e=>{
  if(!playing())return;
  activePointers.add(e.pointerId);
  if(activePointers.size>1||!e.isPrimary){gesture=null;selected=null;paint();}
},true);
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,e=>activePointers.delete(e.pointerId),true);
board.addEventListener('pointerdown',e=>{
  if(!e.isPrimary){if(gesture){gesture=null;clearPreview();}return;}
  if(activePointers.size!==1||e.button!==0||!e.target.dataset.tile||outcome(scenario,state)!=='playing')return;
  selected=e.target.dataset.tile; paint();
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,state}; board.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const d=direction(e.clientX-gesture.x,e.clientY-gesture.y);
  if(d)preview(d);else clearPreview();
});
board.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const g=gesture;gesture=null;clearPreview();
  const d=direction(e.clientX-g.x,e.clientY-g.y);
  if(d&&g.state===state)move(d);
});
for(const event of ['pointercancel','lostpointercapture'])board.addEventListener(event,e=>{
  if(gesture?.id===e.pointerId){gesture=null;clearPreview();}
});
dirs.forEach((b,i)=>{
  b.setAttribute('aria-label',copy.dir[i]);
  b.onpointerdown=()=>preview(b.dataset.dir); b.onpointerleave=clearPreview;
  b.onpointercancel=clearPreview; b.onclick=()=>{if(!gesture&&!activePointers.size)move(b.dataset.dir);};
});
function cancel(){gesture=null; selected=null;activePointers.clear();paint();}
get('r-home').onclick=()=>screen(true); get('r-retry').onclick=()=>start(index);get('r-cancel').onclick=cancel;
get('r-intro').textContent=copy.intro;get('r-home').textContent=copy.back;get('r-retry').textContent=copy.retry;
get('r-cancel').textContent=copy.cancel;get('r-legacy').textContent=copy.legacy;get('r-return').textContent=copy.back;
board.setAttribute('aria-label',copy.board);
scenarios.forEach((s,i)=>{
  const b=document.createElement('button'); b.className='r-level'; b.id='r-level-'+i;
  b.textContent=s.level.levelId+' · '+copy.names[i]+' / '+copy.modes[i]+' · '+copy.min+' '+s.minimum;
  b.onclick=()=>start(i);get('r-levels').append(b);
});
get('r-legacy').onclick=async()=>{
  if(loading)return;loading=true;
  document.body.dataset.screen='legacy';get('reboot').hidden=true;get('game').hidden=false;
  try{
    if(!legacyLoaded){await import('./ui.mjs');legacyLoaded=true;}
    else {get('panel').hidden=false;document.body.dataset.phase='HOME';}
  }catch{screen(true);}finally{loading=false;}
};
get('r-return').onclick=()=>screen(true);
window.addEventListener('gameback',()=>{if(document.body.dataset.screen==='reboot')screen(true);});
for(const event of ['gamepause','resize','blur','pagehide'])window.addEventListener(event,()=>{if(playing())cancel();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing())cancel();});
window.addEventListener('keydown',e=>{
  if(document.body.dataset.screen!=='reboot'||get('r-play').hidden)return;
  const d={ArrowLeft:'left',ArrowUp:'up',ArrowDown:'down',ArrowRight:'right'}[e.key];
  if(d){e.preventDefault();if(!e.repeat&&!gesture&&!activePointers.size)move(d);}else if(e.key==='Escape')cancel();
});
screen(true);
