import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const game=read('./app/src/main/assets/game.js'),ui=read('./app/src/main/assets/ui.js'),html=read('./app/src/main/assets/index.html');
const effects=read('./app/src/main/assets/effects.js');
new Function(game+effects+ui);
const a=new Function(game+';return {makeGame,tap,advance,flight,timing,windowFor,worldFor,visual,rewardAmount,cameraFrame,skyColor,CLIPS,clipFrame,animationFrame,MAX_HEIGHT,worldHeight,worldAltitude,ZONE_HEIGHTS}')();
const g=a.makeGame();
for(let i=0;i<100;i++){const old=g.height,turn=g.turn;while(a.timing(g)<-1e-8)a.advance(g,Math.min(.02,-a.timing(g)));assert.equal(a.tap(g),'perfect');assert(g.height>=old);assert.equal(g.turn,1-turn);assert.equal(g.lives,3);assert.equal(g.combo,i+1);assert(g.height<=a.MAX_HEIGHT)}
assert(g.best>150000&&g.best<a.MAX_HEIGHT);assert.equal(g.lives,3);for(let i=0;i<3;i++)a.tap(g);assert.equal(g.done,true);assert.equal(a.tap(g),'ignored');
const h=a.makeGame();h.elapsed=a.flight(h.height)-.17;assert.equal(a.tap(h),'good');const m=a.makeGame();for(let i=0;i<300;i++)a.advance(m,.05);assert.equal(m.done,true);assert.equal(m.impacts,3);
for(const H of [240,360,640,780,1080])for(const W of [180,320,390,480]){let last=-1;for(const height of [3,80,250,400,800,6000,12000,50000,100000,150000]){const f=a.flight(height),start=a.cameraFrame(height,0,H,W),peak=a.cameraFrame(height,f/2,H,W),end=a.cameraFrame(height,f,H,W);assert.equal(start.meters,0);assert.equal(end.meters,0);assert.equal(start.offset,0);assert.equal(end.offset,0);assert.equal(start.boardY,end.boardY);assert(peak.lift>last);assert(peak.offset>0);assert(peak.boardY-peak.lift>=H*.33-1);assert.equal(peak.zone,a.worldFor(height));assert(Math.abs(peak.meters-height)<1e-8);assert(Math.abs(a.cameraFrame(height,f*.25,H,W).offset-a.cameraFrame(height,f*.75,H,W).offset)<1e-7);last=peak.lift}}
assert.equal(a.CLIPS.fall[0],24);assert.equal(a.CLIPS.land[0],30);assert.match(a.skyColor(2500),/^#[0-9a-f]{6}$/);assert.equal(a.rewardAmount({pending:2,claimed:false,amount:15},2,true),15);assert.equal(a.rewardAmount({pending:2,claimed:true,amount:15},2,true),0);
assert.match(html,/id="altitude"/);assert.match(ui,/loadArt\(\)/);assert.match(ui,/frame\.boardY/);assert.match(ui,/jump-up-v1/);assert.doesNotMatch(game,/paintDuo/);assert.match(game,/anim-red-renewal.png/);assert.match(game,/anim-blue-renewal.png/);assert.match(game,/rooftop-v040.png/);assert.doesNotMatch(read('./app/src/main/AndroidManifest.xml'),/android.permission.INTERNET/);
for(const [name,w,h] of [['anim-red-renewal.png',1536,1152],['anim-blue-renewal.png',1536,1152],['rooftop-v040.png',480,854]]){const b=readFileSync(new URL('./app/src/main/assets/'+name,import.meta.url));assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h)}
console.log('PASS: gameplay, current-altitude camera, board return, asset dimensions, offline');

const ids=[];for(const [name,[first,count]] of Object.entries(a.CLIPS)){for(let i=0;i<count;i++){const frame=a.clipFrame(name,(i+.5)/count);assert.equal(frame,first+i);ids.push(frame)}assert.equal(a.clipFrame(name,1),first+count-1)}assert.equal(new Set(ids).size,48);assert.equal(Math.min(...ids),0);assert.equal(Math.max(...ids),47);
for(let i=0;i<=1000;i++){const u=i/1000;const f=a.animationFrame({flying:true,demo:false,u,age:500,clock:0,last:'perfect',combo:5});assert(f>=10&&f<=29);const s=a.animationFrame({flying:false,demo:false,u,age:i,clock:i,last:'perfect',combo:5});assert(s>=0&&s<=47)}
assert.equal(a.animationFrame({flying:false,demo:false,u:.1,age:20,clock:20,last:'miss',combo:0}),44);assert.equal(a.animationFrame({flying:false,demo:false,u:.4,age:600,clock:600,last:'perfect',combo:5}),39);assert.match(ui,/animationFrame\(/);console.log('PASS: 96 PNG cells, eight clips, flight phases and landing response');

const fx=new Function(game+effects+';return {skyBlend,boardMotion,deckY,layerY,CLOUD_NODES}')();

const impactPolishQA=new Function(game+effects+';return {impactFX,comicPropPose}')();
function measureImpactPolish(quality,age,combo,superJump,reduced){
 let depth=0,ops=0,ellipses=0,polygons=0;
 const q=new Proxy({},{get(o,k){return (...args)=>{if(k==='save')depth++;if(k==='restore')depth--;if(k==='ellipse')ellipses++;if(k==='closePath')polygons++;assert(args.every(x=>typeof x!=='number'||Number.isFinite(x)));ops++}},set(o,k,v){if(k==='globalAlpha')assert(v>=0&&v<=1);o[k]=v;return true}});
 impactPolishQA.impactFX(q,195,430,age,quality,17,combo,superJump,reduced);assert.equal(depth,0);assert(ops<=400);return {ops,ellipses,polygons};
}
for(const quality of ['good','perfect','miss',''])for(const age of [-1,0,60,180,259,360,520,680,900])for(const boosted of [false,true])for(const quiet of [false,true])measureImpactPolish(quality,age,20,boosted,quiet);
const standardHit=measureImpactPolish('perfect',60,5,false,false);
assert.equal(standardHit.polygons,0);assert.equal(measureImpactPolish('perfect',60,15,false,false).polygons,2);assert.equal(measureImpactPolish('perfect',60,5,true,false).polygons,2);
const quietHit=measureImpactPolish('perfect',60,15,true,true);assert.equal(quietHit.polygons,0);assert(quietHit.ops<standardHit.ops);
assert.equal(impactPolishQA.comicPropPose({canvas:{width:390,height:844}},195,430,1,180,false,210,{u:.5},'miss').k,3);
console.log('PASS impact polish tiers, finite bounded drawing, reduced motion and readable prop size');
// U02c: milestone-specific presentation, unchanged scoring and bounded rendering.
{
 const qa=new Function(game+effects+';return {impactFeedbackTier,impactHaptic,impactFX}')();
 for(const quality of ['perfect','good','miss','milestone'])for(const combo of [0,4,5,6,10,15,20,21,35])for(const boosted of [false,true]){
  const tier=quality==='perfect'&&boosted?'super':(quality==='perfect'||quality==='good')&&combo>=5&&combo%5===0?'combo-'+Math.min(combo,15):'normal';
  assert.equal(qa.impactFeedbackTier(quality,combo,boosted),tier);
  assert.equal(typeof qa.impactHaptic(quality,combo,boosted,true),'number');
 }
 assert.deepEqual(qa.impactHaptic('perfect',5),[14,14,18]);
 assert.deepEqual(qa.impactHaptic('good',10),[18,16,24]);
 assert.deepEqual(qa.impactHaptic('perfect',15),[22,18,28]);
 assert.deepEqual(qa.impactHaptic('perfect',35,true),[32,25,45]);
 for(const quiet of [false,true])for(const quality of ['perfect','good','miss'])for(const combo of [5,10,15,35])for(const age of [-1,0,60,180,260,520,680,900]){
  let depth=0,ops=0,clips=0;
  const ctx=new Proxy({},{get(o,k){return (...args)=>{if(k==='save')depth++;if(k==='restore')depth--;if(k==='clip')clips++;if(k==='rect')assert.deepEqual(args,[0,180,390,620]);assert(args.every(x=>typeof x!=='number'||Number.isFinite(x)));ops++}},set(o,k,x){if(k==='globalAlpha')assert(x>=0&&x<=1);o[k]=x;return true}});
  qa.impactFX(ctx,195,430,age,quality,17,combo,combo===35,quiet,390,800,180);
  assert.equal(depth,0);assert(ops<=400);if(ops)assert.equal(clips,1);
 }
 assert.match(ui,/navigator\.vibrate\(impactHaptic\(q,g\.combo,g\.superJump,reducedMotion\(\)\)\)/);
 assert.match(ui,/flash\.dataset\.comboTier=impactFeedbackTier/);
 assert.match(ui,/g\.superJump,quiet,W,H,layout\?\.hudSafe\?\?0\)/);
}
console.log('PASS U02c combo tiers, bounded impact clipping, super priority and reduced motion haptics');


for(const H of [300,640,844])for(const height of [3,25,80,200,500,2500])for(let i=0;i<=100;i++){const u=i/100,f=a.cameraFrame(height,a.flight(height)*u,H,390),b=fx.skyBlend(f.meters),m=fx.boardMotion(u,1000*u,'perfect',0,140);assert(f.meters>=0&&f.offset>=0);assert(b.cloud>=0&&b.cloud<=1&&b.space>=0&&b.space<=1);assert(Number.isFinite(fx.deckY(m,-140,140)));assert(Math.abs(m.shake)<=3.01);if(i===0||i===100)assert(f.offset===0&&f.meters===0)}
assert.match(html,/src="effects.js"/);assert.match(ui,/paintBoard\(/);assert.match(ui,/impactFX\(/);
const sky=readFileSync(new URL('./app/src/main/assets/sky-v060.png',import.meta.url));assert.equal(sky.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(sky.readUInt32BE(16),960);assert.equal(sky.readUInt32BE(20),854);
console.log('PASS: sky atlas, altitude blends, board motion and impact');

assert.equal(a.worldFor(400),2);assert.equal(a.worldFor(12000),5);assert.equal(a.worldFor(100000),7);assert.equal(a.worldFor(11999),4);assert.equal(a.worldFor(99999),6);assert.equal(a.MAX_HEIGHT,9.4607304725808e15);
for(const H of [240,360,640,844,1080])for(const W of [180,320,390,480])for(const m of [3,80,250,400,800,6000,12000,50000,100000,150000]){const f=a.flight(m);let prev=-1;for(let i=0;i<=100;i++){const x=a.cameraFrame(m,f*i/100,H,W),y=a.cameraFrame(m,f*(100-i)/100,H,W);assert(Math.abs(x.offset-y.offset)<1e-7);assert(Math.abs(x.meters-y.meters)<1e-7);assert(Math.abs(a.worldAltitude(x.lift,H)-x.meters)<1e-6);assert(x.boardY-x.lift>=H*.38-1e-7);if(i<=50){assert(x.offset>=prev-1e-8);prev=x.offset}for(const node of fx.CLOUD_NODES)assert(Math.abs(fx.layerY(node.alt,x,H,node.depth)-fx.layerY(node.alt,y,H,node.depth))<1e-7)}assert.equal(a.cameraFrame(m,0,H,W).offset,0);assert.equal(a.cameraFrame(m,f,H,W).offset,0)}
const clouds=readFileSync(new URL('./app/src/main/assets/clouds-v070.png',import.meta.url));assert.equal(clouds.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(clouds.readUInt32BE(16),768);assert.equal(clouds.readUInt32BE(20),512);assert.equal(clouds[25],6);assert.equal(createHash('sha256').update(clouds).digest('hex'),'70df356c3656f410c6560d1bd1a8c0b68eb33a002d5c8c0ccf38a00f52106d97');assert.match(ui,/WORLDS\[f.zone\]/);assert.doesNotMatch(effects,/function skyPanel/);console.log('PASS: continuous world, 400m cloud layer, 12km stratosphere, 100km space, mirrored ascent and descent');

const guest=new Function(game+';return {GUEST_CLIPS,TEAMS,teamFor,clipFrame,animationFrame}')();
assert.deepEqual(guest.teamFor(0),[0,1]);assert.deepEqual(guest.teamFor(1),[2,1]);assert.deepEqual(guest.teamFor(2),[0,2]);assert.deepEqual(guest.teamFor(guest.TEAMS.length),[0,1]);
const guestIds=[];for(const [name,[first,count]] of Object.entries(guest.GUEST_CLIPS)){for(let i=0;i<count;i++){const id=guest.clipFrame(name,(i+.5)/count,false,2);assert.equal(id,first+i);guestIds.push(id)}}assert.equal(new Set(guestIds).size,48);assert.equal(guest.animationFrame({flying:false,demo:false,u:.1,age:20,clock:20,last:'miss',combo:0,variant:2}),40);assert.equal(guest.animationFrame({flying:false,demo:false,u:.4,age:600,clock:600,last:'perfect',combo:5,variant:2}),37);
const guestPng=readFileSync(new URL('./app/src/main/assets/anim-guest-v071.png',import.meta.url));assert.equal(guestPng.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(guestPng.readUInt32BE(16),1536);assert.equal(guestPng.readUInt32BE(20),1152);assert.match(ui,/teamFor\(data.team\)/);console.log('PASS: selectable guest and original teams, 48 guest slots');

const hud=html.slice(html.indexOf('id="hud"'),html.indexOf('id="result"'));assert(hud.indexOf('id="world"')<hud.indexOf('id="altitude"'));assert(hud.indexOf('id="altitude"')<hud.indexOf('id="height"'));assert(hud.indexOf('id="height"')<hud.indexOf('id="routeProgress"'));assert(hud.indexOf('id="altitude"')<hud.indexOf('id="flash"'));assert.match(html,/\.hud \.flash\{position:absolute/);assert.match(html,/\.hud \.judgmentAnchor\{position:absolute;top:100%/);assert.match(html,/\.hud \.bottom\{margin-top:auto\}/);assert.match(ui,/flash\.dataset\.quality/);console.log('PASS: independent judgment overlay, v0.14.1 compact HUD order, bottom controls anchored');

const sel=new Function(game+';return {teamFor,teamIndex,TEAMS,CHAR_NAMES,chooseCharacter,judgmentFor}')();
assert.equal(sel.TEAMS.length,132);assert.equal(sel.CHAR_NAMES.length,12);
for(let i=0;i<sel.TEAMS.length;i++){const pair=sel.teamFor(i);assert.equal(sel.teamIndex(pair),i);for(let step=0;step<2;step++)for(let id=0;id<sel.CHAR_NAMES.length;id++){const next=sel.chooseCharacter(pair,step,id);assert(next[0]!==next[1]);assert(sel.teamIndex(next)>=0);if(step===1&&id===pair[0])assert.equal(next,pair);else assert.equal(next[step],id)}}
assert.deepEqual(sel.chooseCharacter([0,1],0,1),[1,0]);assert.equal(sel.teamIndex([2,2]),-1);
for(const [last,duration] of [['perfect',780],['good',520],['miss',540]]){assert.equal(sel.judgmentFor({last,combo:12},0).quality,last);assert(sel.judgmentFor({last,combo:12},duration-1));assert.equal(sel.judgmentFor({last,combo:12},duration),null);assert.equal(sel.judgmentFor({last,combo:12},-1),null)}
assert.match(html,/id="selectClose"/);assert.match(html,/id="selectBack"/);assert.match(html,/id="selectNext"/);assert.match(html,/@keyframes perfectPop/);assert.match(ui,/window\.jumpUpBack/);assert.match(ui,/selectDraft=teamFor\(data.team\)\.slice\(\)/);assert.match(ui,/judgmentSeq===key/);assert.match(read('./app/src/main/java/com/factory/jumpup/MainActivity.java'),/registerOnBackInvokedCallback/);
console.log('PASS: 6 ordered pairs, 3 existing characters, independent judgment timing and native back hook');

assert.match(ui,/\$\('play'\)\.onclick=\(\)=>skins\(true\)/);
assert.match(ui,/\$\('retry'\)\.onclick=\(\)=>start\(\)/);
assert.match(ui,/\$\('skinBtn'\)\.onclick=skins/);
assert.match(ui,/selectDraft=null;selectStartsGame=false;clearReward\(\)/);
assert.match(ui,/selectStartsGame\?'게임 시작':'팀 선택 완료'/);
const selectionFlow=new Function('teamFor','teamIndex',[
 "let state='home',selectDraft=null,selectStartsGame=false,selectStep=0,selectPulse=-1,previewAt=0;const art={ready:true},data={team:0},calls=[];",
 "function syncSelectionArt(){}function syncCostumeArt(){}function show(s){calls.push(s)}function renderSelect(){}function persist(){calls.push('persist')}function home(){state='home';selectDraft=null;selectStartsGame=false;calls.push('home')}function start(){state='play';calls.push('play')}",
 ...ui.split('\n').filter(line=>/^function (skins|selectSlot|selectNext|selectBack)\(/.test(line)),
 "return {skins,selectSlot,selectNext,selectBack,snapshot:()=>({state,selectDraft,selectStartsGame,selectStep,calls:[...calls]})}"
].join('\n'))(sel.teamFor,sel.teamIndex);
selectionFlow.skins(true);assert.equal(selectionFlow.snapshot().state,'select');
selectionFlow.selectSlot(1);assert.equal(selectionFlow.snapshot().selectStep,1);assert.equal(selectionFlow.snapshot().state,'select');
selectionFlow.selectSlot(0);assert.equal(selectionFlow.snapshot().selectStep,0);
selectionFlow.selectNext();assert.equal(selectionFlow.snapshot().state,'play');assert.deepEqual(selectionFlow.snapshot().calls,['select','persist','play']);assert.equal(selectionFlow.snapshot().selectDraft,null);
selectionFlow.skins({type:'click'});selectionFlow.selectNext();assert.equal(selectionFlow.snapshot().state,'home');assert.deepEqual(selectionFlow.snapshot().calls.slice(-3),['select','persist','home']);
selectionFlow.skins(true);selectionFlow.selectBack();assert.equal(selectionFlow.snapshot().state,'home');assert.equal(selectionFlow.snapshot().selectStartsGame,false);
console.log('PASS: play opens team selection, confirm starts, collection selection returns home, back cancels, retry stays direct');

const selectGagSource=ui.slice(ui.indexOf('const SELECT_GAGS='),ui.indexOf('function skins('));
const gagPreview=new Function(game+selectGagSource+';return {SELECT_GAGS,SELECT_REACTION_MS,selectionFrame,clipFrame,CHAR_NAMES}')();
assert.equal(gagPreview.SELECT_GAGS.length,gagPreview.CHAR_NAMES.length);
assert.equal(new Set(gagPreview.SELECT_GAGS.map(g=>g[0])).size,12);
assert.equal(new Set(gagPreview.SELECT_GAGS.map(g=>g[1])).size,12);
for(let v=0;v<gagPreview.CHAR_NAMES.length;v++){
 const gag=gagPreview.SELECT_GAGS[v];
 assert.equal(gagPreview.selectionFrame(v,0,0),gagPreview.clipFrame(gag[2],0,false,v));
 assert.equal(gagPreview.selectionFrame(v,0,600),gagPreview.clipFrame(gag[3],.24,false,v));
 assert.equal(gagPreview.selectionFrame(v,0,0,true),gagPreview.clipFrame(gag[3],1,false,v));
 assert.equal(gagPreview.selectionFrame(v,0,gagPreview.SELECT_REACTION_MS),gagPreview.clipFrame('idle',0,true,v));
 for(let t=-1;t<=1200;t+=17){const frame=gagPreview.selectionFrame(v,t,t);assert(Number.isInteger(frame)&&frame>=0&&frame<48)}
}
for(let i=0;i<2;i++)for(const name of ['heroGag','heroQuote','heroBurst'])assert(html.includes('id="'+name+i+'"'));
console.log('PASS: 12 unique selection gags, bounded two-stage atlas animation, reduced-motion pose and UI fields');



const nativeBack=read('./app/src/main/java/com/factory/jumpup/MainActivity.java');assert.match(nativeBack,/Build.VERSION.SDK_INT < 33 && keyCode == KeyEvent.KEYCODE_BACK/);assert.match(nativeBack,/event.isTracking\(\) && !event.isCanceled\(\)/);assert.doesNotMatch(nativeBack,/void onBackPressed\(/);assert.match(read('./app/src/main/AndroidManifest.xml'),/android:enableOnBackInvokedCallback="true"/);console.log('PASS: native API 33+ callback and legacy tracked back key');

const tg=new Function(game+';return {makeGame,flight,flightFor,windowFor,timingQuality,timingGauge,tap,advance,gaugeHazard}')();
for(const height of [3,80,400,12000,100000,150000])for(const jumps of [0,10,40,80,120]){
 const g=tg.makeGame();g.height=height;g.jumps=jumps;const f=tg.flightFor(g),w=tg.windowFor(g),v=tg.timingGauge(g);
 assert.equal(v.cursor,0);assert(v.goodStart<v.perfectStart&&v.perfectStart<v.landing&&v.landing<v.perfectEnd&&v.perfectEnd<v.goodEnd&&v.goodEnd<1);
 let prev=-1;for(let j=0;j<=400;j++){g.elapsed=(f+.36)*j/400;const x=tg.timingGauge(g);if(!tg.gaugeHazard(g))assert(x.cursor>=prev);else assert(x.cursor>=0&&x.cursor<=1);prev=x.cursor;assert.equal(x.quality,tg.timingQuality(g));assert.equal(tg.tap({...g}),x.quality);const z=x.cursor>=x.perfectStart&&x.cursor<=x.perfectEnd?'perfect':x.cursor>=x.goodStart&&x.cursor<=x.goodEnd?'good':'miss';assert.equal(x.quality,z)}
 for(const [e,q,key] of [[-w.good-.001,'miss',null],[-w.good,'good','goodStart'],[-w.perfect,'perfect','perfectStart'],[0,'perfect','landing'],[w.perfect,'perfect','perfectEnd'],[w.good,'good','goodEnd'],[w.good+.001,'miss',null]]){g.elapsed=f+e;const x=tg.timingGauge(g);assert.equal(x.quality,q);assert.equal(tg.tap({...g}),q);if(key)assert(Math.abs(x.cursor-x[key])<1e-8)}
 g.elapsed=f+w.good-.005;const before=g.impacts;tg.advance(g,.01);assert.equal(g.last,'miss');assert.equal(g.impacts,before+1);assert.equal(g.elapsed,0);assert.equal(tg.timingGauge(g).cursor,0);
}
assert(hud.indexOf('id="altitude"')<hud.indexOf('id="timingGauge"'));assert(hud.indexOf('id="timingGauge"')<hud.indexOf('id="flash"'));assert(hud.indexOf('id="prompt"')<hud.indexOf('class="bottom"'));assert.equal((html.match(/id="prompt"/g)||[]).length,1);assert.match(ui,/renderGauge\(\);renderJudgment\(\)/);assert.match(html,/\.timingGauge\{[^}]*pointer-events:none!important/);console.log('PASS: upper gauge, 30 flight/difficulty combinations, exact tap classification, automatic late miss and reset');


// G12: environmental cursor gimmicks preserve timing regions and all physical landing edges.
{
 const q=new Function(game+';return {makeGame,makePracticeGame,gaugeHazard,gaugeElapsed,flightFor,windowFor,timingGauge,timingQuality,tap,advance,GAUGE_HAZARDS,MAX_HEIGHT}')();
 const seen=new Set();
 for(const [height,gateIndex] of [[250,1],[12000,1],[100000,2],[384400000,3],[1e12,4],[1e13,4]]){
  for(let impacts=0;impacts<20;impacts++){
   const g=Object.assign(q.makeGame(42,true),{height,gateIndex,impacts});
   const h=q.gaugeHazard(g);if(!h)continue;seen.add(h.name);
   const f=q.flightFor(g),w=q.windowFor(g),snapshot=JSON.stringify(g);
   const first=q.timingGauge(g);let prev=-1,reverse=false,hold=false,changed=false;
   for(let k=0;k<=600;k++){
    g.elapsed=(f+.36)*k/600;
    const m=q.timingGauge(g),effective=q.gaugeElapsed(g);
    assert(Number.isFinite(m.cursor)&&m.cursor>=0&&m.cursor<=1);
    assert.equal(q.gaugeHazard(g),h);
    assert.equal(q.flightFor(g),f);
    assert.deepEqual(q.windowFor(g),w);
    assert.equal(m.goodStart,first.goodStart);assert.equal(m.perfectStart,first.perfectStart);
    assert.equal(m.perfectEnd,first.perfectEnd);assert.equal(m.goodEnd,first.goodEnd);
    assert.equal(m.quality,q.timingQuality(g));assert.equal(q.tap({...g}),m.quality);
    assert.equal(m.quality,m.cursor>=m.perfectStart&&m.cursor<=m.perfectEnd?'perfect':m.cursor>=m.goodStart&&m.cursor<=m.goodEnd?'good':'miss');
    if(m.cursor<prev-1e-7)reverse=true;
    if(Math.abs(m.cursor-prev)<1e-9&&m.cursor>0&&m.cursor<1&&g.elapsed<f-w.good-.02)hold=true;
    if(Math.abs(effective-g.elapsed)>1e-5)changed=true;
    prev=m.cursor;
   }
   assert(changed);
   if(['돌풍','난기류','저중력','중력 왜곡'].includes(h.name))assert(reverse);
   if(h.name==='무중력')assert(hold);
   for(const [delta,expected] of [[-w.good,'good'],[-w.perfect,'perfect'],[0,'perfect'],[w.perfect,'perfect'],[w.good,'good']]){
    g.elapsed=f+delta;assert.equal(q.timingGauge(g).quality,expected);assert.equal(q.tap({...g}),expected);
   }
   g.elapsed=0;assert.equal(JSON.stringify(g),snapshot);
  }
 }
 assert.equal(seen.size,6);
 for(let index=0;index<5;index++){
  const g=q.makePracticeGame(index),regular=Object.assign(q.makeGame(),{height:g.height,gateIndex:index});
  assert(q.gaugeHazard(g));assert.equal(q.gaugeHazard(g),q.gaugeHazard(regular));
  g.gateAttempt=regular.gateAttempt=1;assert.equal(q.gaugeHazard(g),null);assert.equal(q.gaugeHazard(regular),null);
 }
 const novice=q.makeGame(42,true);assert.equal(q.gaugeHazard(novice),null);
 novice.height=q.MAX_HEIGHT;novice.gateIndex=5;assert.equal(q.gaugeHazard(novice),null);
 assert(ui.includes("hazard.name+' · 커서 교란'"));
 console.log('PASS G12 six cursor hazard patterns, stable physical flight and visible timing boundaries, practice parity and onboarding');
}

const scene=new Function(game+effects+';return {playSceneLayout,cameraFrame,flight,boardMotion,deckY}')();
let sceneSamples=0;
for(const [W,H,header,button] of [[320,568,174,510],[360,640,190,572],[390,844,200,772],[480,960,205,888],[320,480,162,430],[300,420,145,371],[360,720,200,650],[480,1080,210,1008]]){
 const layout=scene.playSceneLayout(H,W,header,button),half=Math.round(W*.4),dx=Math.min(half-12,W/2-52*layout.scale-3);
 assert(layout.scale>0);assert(layout.boardBase+28<button);assert(layout.headRoom<=layout.boardBase);assert(layout.safeTop>=header+8);
 for(const altitude of [3,80,400,12000,100000,150000])for(let j=0;j<=100;j++){
  const t=scene.flight(altitude)*j/100,frame=scene.cameraFrame(altitude,t,H,W,false,layout);
  assert(frame.boardY-frame.lift>=layout.headRoom-1e-7);
  assert(Math.abs(frame.offset-scene.cameraFrame(altitude,scene.flight(altitude)-t,H,W,false,layout).offset)<1e-7);
  for(const turn of [0,1])for(const quality of ['perfect','good','miss'])for(const age of [0,20,65,130,230,500,700]){
   const motion=scene.boardMotion(frame.u,age,quality,turn,half);
   for(const side of [0,1]){
    const foot=frame.boardY-7+scene.deckY(motion,side===0?-dx:dx,half)-(side===turn?frame.lift:0);
    const spriteTop=foot-104*layout.scale-(side===turn?0:8);
    assert(spriteTop>=layout.safeTop-1e-7);
    sceneSamples++;
   }
  }
 }
 assert.equal(scene.cameraFrame(3,0,H,W,false,layout).offset,0);
 assert.equal(scene.cameraFrame(150000,scene.flight(150000),H,W,false,layout).offset,0);
}
assert.match(ui,/measurePlayScene\(\)/);assert.match(ui,/header\.bottom-a\.top/);assert.match(ui,/cameraFrame\(g\.height,g\.elapsed,H,W,demo,layout,flightFor\(g\)\)/);assert.match(html,/id="hudHeader"/);console.log('PASS: HUD-safe complete character bounds across '+sceneSamples+' camera/board poses; unchanged flight and gauge');

const v8=new Function(game+';return {makeGame,flight,flightFor,timingGauge,timingQuality,tap,advance,impact,visual,cameraFrame,windowFor,judgmentFor,milestoneMask,newMilestones,milestoneLabel,MAX_HEIGHT}')();
const boost=v8.makeGame();
for(let i=1;i<=15;i++){const before=boost.height;boost.elapsed=v8.flightFor(boost);assert.equal(v8.tap(boost),'perfect');assert.equal(boost.perfectStreak,i);assert.equal(boost.superJump,i%7===0);assert.equal(boost.height,Math.min(v8.MAX_HEIGHT,(before*1.17+1.8)*(i%7===0?1.35:1)));if(boost.superJump)assert.match(v8.judgmentFor(boost,100).label,/SUPER JUMP/)}
boost.elapsed=v8.flightFor(boost)-.17;assert.equal(v8.tap(boost),'good');assert.equal(boost.perfectStreak,0);assert.equal(boost.superJump,false);
for(let i=0;i<4;i++){boost.elapsed=v8.flightFor(boost);v8.tap(boost);assert.equal(boost.superJump,false)}boost.elapsed=0;assert.equal(v8.tap(boost),'miss');assert.equal(boost.perfectStreak,0);assert.equal(boost.combo,0);assert.equal(boost.superJump,false);
for(const height of [3,100,1000,10000,100000,150000])for(const combo of [0,5,15,30,80])for(const superJump of [false,true]){
 const g={...v8.makeGame(),height,combo,jumps:combo,superJump};const f=v8.flightFor(g),w=v8.windowFor(g);assert(f<=v8.flight(height));assert(f>=.96);
 for(const e of [-w.good-.001,-w.good,-w.perfect,0,w.perfect,w.good,w.good+.001]){g.elapsed=f+e;const x=v8.timingGauge(g);assert.equal(x.quality,v8.timingQuality(g));assert.equal(x.quality,v8.tap({...g}));}
 g.elapsed=f/2;assert.equal(v8.visual(g).u,.5);assert.equal(v8.cameraFrame(height,g.elapsed,844,390,false,null,f).meters,height);
}
let mask=0;for(const [m,expected,label] of [[99,0,''],[100,1,'100m 돌파!'],[999,0,''],[1000,2,'1km 돌파!'],[10000,4,'10km 돌파!'],[100000,8,'100km 돌파!'],[150000,0,''],[0,0,'']]){const fresh=v8.newMilestones(m,mask);assert.equal(fresh,expected);assert.equal(v8.milestoneLabel(fresh),label);mask|=fresh}
assert.equal(mask,15);assert.equal(v8.newMilestones(100000,0),15);
assert.doesNotMatch(html.slice(html.indexOf('/* v0.7.3'),html.indexOf('</style>')) ,/#9e425d|#ffbed0/);
assert.match(html,/\.timingTrack\{[^}]*#42445e/);assert.match(ui,/recordMilestones\(f\.meters\)/);assert.match(ui,/superAura\(ctx/);assert.match(ui,/comboWind\(ctx/);
console.log('PASS: every seventh consecutive PERFECT, GOOD/MISS reset, actual flight/gauge sync, first altitude milestones, neutral MISS gauge');

const homeV81=new Function(game+';return {initialTeam,teamFor,MAIN_CHARACTER,homeSceneLayout,gameSceneVisible,homeBackdropVisible,CHAR_NAMES}')();
assert.equal(homeV81.MAIN_CHARACTER,2);assert.equal(homeV81.CHAR_NAMES[2],'용팔이 아저씨');assert.deepEqual(homeV81.teamFor(homeV81.initialTeam(undefined)),[2,1]);
const teamCount=homeV81.CHAR_NAMES.length*(homeV81.CHAR_NAMES.length-1);
for(let i=0;i<teamCount;i++)assert.equal(homeV81.initialTeam(i),i);for(const n of [-1,teamCount,teamCount+1,1.5,null,'1',NaN,Infinity])assert.equal(homeV81.initialTeam(n),1);
for(const [w,h] of [[300,70],[320,120],[360,220],[390,350],[480,500]]){const p=homeV81.homeSceneLayout(w,h);assert(p.x>=0&&p.x<=w);assert(p.foot<=h);assert(p.scale>=0&&p.scale*104<=h);assert(p.scale*104<=w)}
for(const [s,p,g,b] of [['home','home',false,true],['hud','home',true,false],['result','home',true,false],['select','home',false,false],['modal','home',false,true],['modal','select',false,true],['modal','play',true,false]]){assert.equal(homeV81.gameSceneVisible(s,p),g);assert.equal(homeV81.homeBackdropVisible(s,p),b)}
assert.match(html,/class="homePoster"/);assert.match(html,/home-ensemble-v190\.png/);assert.doesNotMatch(html,/id="homeScene"|class="homeName"|class="subtitle">옥탑방/);assert.doesNotMatch(ui,/drawHome\(|homeHero|homeCanvas/);assert.doesNotMatch(game,/load\('home-yongpal/);assert.match(html,/id="homeBackdrop"/);assert.match(ui,/if\(state==='home'\)return;/);assert.match(ui,/team:initialTeam\(saved.team\)/);assert.match(ui,/\$\('coins'\)\.onclick=\$\('shopBtn'\)\.onclick/);assert.match(game,/data.bestCombo=Math.max\(data.bestCombo,g.maxCombo\)/);
const room=readFileSync(new URL('./app/src/main/assets/home-room-v081.png',import.meta.url));assert.equal(room.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(room.readUInt32BE(16),941);assert.equal(room.readUInt32BE(20),1672);
console.log('PASS: separate room/flight scenes, Dave protagonist, default migration, preserved selected teams, high-resolution room asset');


{
 const source=ui.slice(ui.indexOf('let lastIntroTeam=null'),ui.indexOf('function start(){'));
 const qa=new Function(game+selectGagSource+source+';return {beginTeamIntro,teamIntroPose,setIntro:v=>{teamIntro=v},teamFor,READY_SECONDS}')();
 assert(qa.beginTeamIntro(0,null));assert(!qa.beginTeamIntro(0,0));assert(qa.beginTeamIntro(1,0));
 qa.setIntro(true);
 for(let i=0;i<132;i++)for(const v of qa.teamFor(i)){
  for(const ready of [.8,.7,.55,.4,.25]){const frame=qa.teamIntroPose(v,ready);assert(Number.isInteger(frame)&&frame>=0&&frame<48)}
  assert.equal(qa.teamIntroPose(v,.1),null);assert.equal(qa.teamIntroPose(v,0),null);assert.equal(qa.teamIntroPose(v,.8,true),null);
 }
 qa.setIntro(false);assert.equal(qa.teamIntroPose(0,.8),null);
 assert.match(ui,/teamIntro=false;state='play';gate=startGate/);
 assert.match(ui,/teamIntro=beginTeamIntro\(data.team,lastIntroTeam\)/);
 assert.match(html,/id="teamIntro" class="hidden"/);
}

const v82=new Function(game+';return {startGate,stepGate,boardHalf,homeArtLayout,makeGame,advance}')();
for(const dt of [.01,.016,.033,.05,.2,.8,1.2]){
 let gate=v82.startGate(),g=v82.makeGame(),sum=0,starts=0;
 for(let i=0;i<Math.ceil(1.3/dt);i++){gate=v82.stepGate(gate,dt);sum+=dt;if(gate.started)starts++;if(gate.ready>0){assert.equal(gate.playDt,0);assert.equal(g.elapsed,0)}v82.advance(g,gate.playDt);}
 assert.equal(starts,1);assert(gate.ready===0);assert(gate.go>=0&&gate.go<=.4);
}
let gate82=v82.startGate();gate82=v82.stepGate(gate82,.3);assert.equal(gate82.playDt,0);gate82=v82.stepGate(gate82,.5);assert.equal(gate82.started,true);assert.equal(gate82.go,.4);assert.equal(gate82.playDt,0);gate82=v82.stepGate(gate82,.1);assert.equal(gate82.playDt,.1);
for(const [w,h] of [[320,640],[390,844],[480,800],[600,700],[720,840],[876,555],[1024,768],[280,400]]){const p=v82.homeArtLayout(w,h,h*.69);assert(p.x<=1e-6&&p.y<=1e-6);assert(p.x+p.w>=w-1e-6);assert(p.y+p.h>=h-1e-6);assert(p.heroX>=-p.w*.2);assert(p.heroY<=h);assert(p.heroW>0&&p.heroH>0);assert(v82.boardHalf(w)<=192)}
assert.match(ui,/gate.ready>0\)return/);assert.match(ui,/advance\(g,gate.playDt\)/);assert.match(html,/#app\{position:relative;width:100%/);assert.match(html,/id="startCue"/);assert.match(ui,/gate=startGate\(\);measurePlayScene\(\);refresh\(\);renderStartCue/);assert.match(read('./app/src/main/AndroidManifest.xml'),/android:resizeableActivity="true"/);

for(const [name,w,h] of [['home-rooftop-retro-v082.png',360,640],['home-yongpal-v082.png',256,129]]){const image=readFileSync(new URL('./app/src/main/assets/'+name,import.meta.url));assert.equal(image.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(image.readUInt32BE(16),w);assert.equal(image.readUInt32BE(20),h)}
console.log('PASS: start/resume gate, no early input, full-width layout, capped board, retro home assets');

const v83=new Function(game+';'+effects+';return {SKY_OBJECTS,SKY_MASK,skyTier,chooseSkyObject,makeSkyRun,skyRandom,scheduleSkyEncounter,skyObjectPose,skyObjectVisible,trackSkyEncounter,cameraFrame,flightFor,makeGame,playSceneLayout,drawSkyEncounter}')();
assert.equal(v83.SKY_OBJECTS.length,9);assert.equal(v83.SKY_MASK,511);
for(const [r,t] of [[0,'rare'],[.019,'rare'],[.02,'special'],[.119,'special'],[.12,'normal'],[.469,'normal'],[.47,null],[1,null]])assert.equal(v83.skyTier(r),t);
for(const [peak,roll,id] of [[79,.2,null],[80,.2,'helicopter'],[249,.2,'helicopter'],[250,.2,'balloon'],[800,.2,'airliner'],[2500,.01,'fisher'],[3500,.05,'weather'],[12000,.2,'rocket'],[99999,.2,'rocket'],[100000,.2,'satellite'],[100000,.05,'astronaut'],[150000,.01,'ufo'],[150001,.2,null],[500,.01,null]])assert.equal(v83.chooseSkyObject(peak,roll,.5)?.id??null,id);
let encountered=0,rare=0,special=0,normal=0;
for(let seed=1;seed<=400;seed++){
 const run=v83.makeSkyRun(seed*2654435761),g={...v83.makeGame(),height:120000},before=JSON.stringify(g);
 const node=v83.scheduleSkyEncounter(run,g,1000);assert.equal(JSON.stringify(g),before);const rng=run.rng;
 assert.equal(v83.scheduleSkyEncounter(run,g,1000),node);assert.equal(run.rng,rng);
 if(!node)continue;encountered++;const spec=v83.SKY_OBJECTS[node.cell];if(spec.tier==='rare')rare++;if(spec.tier==='special')special++;if(spec.tier==='normal')normal++;
 assert(node.alt>=spec.min&&node.alt<=g.height&&node.alt<=spec.max);assert(run.nextAt>=6000&&run.nextAt<=9500);
 for(const [w,h] of [[320,640],[390,844],[720,840],[876,555]]){
  const layout=v83.playSceneLayout(h,w,140,h-60),f=v83.cameraFrame(g.height,v83.flightFor(g)/2,h,w,false,layout,v83.flightFor(g)),pose=v83.skyObjectPose(node,f,w,h,1200);
  assert(pose.w<=w*.28);assert(pose.sw>0&&pose.sh>0);assert(pose.sx>=0&&pose.sy>=0&&pose.sx+pose.sw<=576&&pose.sy+pose.sh<=576);
  const f1=v83.cameraFrame(g.height,v83.flightFor(g)*.25,h,w,false,layout,v83.flightFor(g)),f2=v83.cameraFrame(g.height,v83.flightFor(g)*.75,h,w,false,layout,v83.flightFor(g));assert.equal(v83.skyObjectPose(node,f1,w,h,1200).y,v83.skyObjectPose(node,f2,w,h,1200).y);
 }
 g.impacts++;assert.equal(v83.scheduleSkyEncounter(run,g,2000),null);assert.equal(run.rng,rng);
}
assert(encountered>100&&encountered<250);assert(rare>0&&special>0&&normal>0);
for(const s of v83.SKY_OBJECTS){const run=v83.makeSkyRun(42);run.node={cell:s.cell,alt:s.min,born:0,x:.5,vx:0,phase:0,flip:false};const w=390,h=844,frame={boardBase:420,offset:h*.8*Math.log2(1+s.min/18)};assert(v83.skyObjectVisible(v83.skyObjectPose(run.node,frame,w,h,200),w,h,100));for(let i=0;i<3;i++)assert.equal(v83.trackSkyEncounter(run,frame,w,h,200+i*50,.05,100,0),0);assert.equal(v83.trackSkyEncounter(run,frame,w,h,350,.05,100,0),s.bit);assert.equal(v83.trackSkyEncounter(run,frame,w,h,400,.05,100,0),0);assert.equal(run.newMask,s.bit);const known=v83.makeSkyRun(1);known.node={...run.node};for(let i=0;i<4;i++)assert.equal(v83.trackSkyEncounter(known,frame,w,h,200+i*50,.05,100,s.bit),0);assert.equal(known.newMask,0);assert.equal(known.seenMask,s.bit)}
assert.match(ui,/scheduleSkyEncounter\(skyRun,g,clock\)/);assert.match(ui,/trackSkyEncounter\(skyRun,f,W,H,clock,dt/);assert.match(ui,/refresh\(gate.playDt\)/);assert.match(ui,/data.skySeen\|=fresh;persist\(\)/);assert.match(effects,/drawSkyEncounter\(q,node,frame,w,h,t,top\)/);assert.doesNotMatch(effects,/layerY\(9800/);assert.match(effects,/q.drawImage\(art.objects/);

const skyObjects=readFileSync(new URL('./app/src/main/assets/sky-objects-v083.png',import.meta.url));assert.equal(skyObjects.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(skyObjects.readUInt32BE(16),576);assert.equal(skyObjects.readUInt32BE(20),576);assert.equal(skyObjects[25],6);
console.log('PASS: seeded per-flight sky encounters, altitude tiers, cooldown, stable projection, visible-only persistent discovery and transparent atlas');

const v85=new Function(game+';'+effects+';return {chooseDayTheme,themeTint,makeRecordRun,trackRecord,recordFlagPose,flightGhosts,makeGame,cameraFrame,flightFor,playSceneLayout,worldHeight,MAX_HEIGHT}')();
for(const [r,t] of [[0,'day'],[.599,'day'],[.6,'sunset'],[.849,'sunset'],[.85,'night'],[1,'night']])assert.equal(v85.chooseDayTheme(r),t);
for(const theme of ['day','sunset','night']){let previous=1;for(const alt of [0,100,12000,25000,50000,70000,100000,150000]){const a=v85.themeTint(theme,alt).alpha;assert(a>=0&&a<=.4);assert(a<=previous);previous=a;}assert.equal(v85.themeTint(theme,70000).alpha,0)}
for(const best of [0,100,1000,100000,150000]){const r=v85.makeRecordRun(best);assert.equal(v85.trackRecord(r,best,100),false);assert.equal(v85.trackRecord(r,best+1,200),best>0&&best<v85.MAX_HEIGHT);assert.equal(v85.trackRecord(r,best+10,300),false);if(r.crossed)assert.equal(r.at,200)}
for(const [w,h] of [[320,640],[390,844],[720,840],[876,555]]){const layout=v85.playSceneLayout(h,w,140,h-60);for(const height of [3,100,1000,10000,100000,150000]){
 const g={...v85.makeGame(),height,superJump:true,combo:5};const duration=v85.flightFor(g);
 for(let i=0;i<=100;i++){g.elapsed=duration*i/100;const frame=v85.cameraFrame(height,g.elapsed,h,w,false,layout,duration),before=JSON.stringify(g),p=v85.flightGhosts(g,frame,h,layout.scale,false);
 assert.equal(JSON.stringify(g),before);assert(p.length<=3);assert.equal(v85.flightGhosts(g,frame,h,layout.scale,true).length,0);
 for(const ghost of p){assert(Math.abs(ghost.dy)<=104*layout.scale*1.6+1e-8);assert(ghost.alpha>0&&ghost.alpha<=.31);assert(ghost.u<=frame.u)}
 const record=v85.makeRecordRun(height*.7),flag=v85.recordFlagPose(record,frame,w,h,layout.hudSafe);if(flag){assert(flag.y>=layout.hudSafe+26);assert(flag.y<=h-16);assert(flag.width<=126)}record.crossed=true;assert.equal(v85.recordFlagPose(record,frame,w,h,layout.hudSafe),null)
 }
 g.superJump=false;assert.equal(v85.flightGhosts(g,v85.cameraFrame(height,duration/2,h,w,false,layout,duration),h,layout.scale).length,0)
}}
assert.match(ui,/dayTheme=chooseDayTheme\(Math.random\(\)\)/);assert.match(ui,/trackRecord\(recordRun,f.meters,clock\)/);assert.match(ui,/WORLDS\[f.zone\]/);assert.match(ui,/drawFlightTrail\(ctx/);assert.match(ui,/drawComicReaction\(ctx/);assert.match(ui,/drawRecordFlag\(ctx/);assert.match(effects,/themeTint\(theme,frame.meters\)/);assert.match(html,/worldBadge.record-crossed/);
console.log('PASS: stable run theme, actual altitude record crossing, HUD-safe flag, bounded visual ghosts, reduced-motion support');

const v90=new Function(game+';return {CHALLENGES,CHALLENGE_MASK,SKY_OBJECTS,seenCount,challengeProgress,claimChallenge,claimableCount,collectionEntry}')();
assert.equal(v90.CHALLENGES.length,20);assert.equal(v90.CHALLENGE_MASK,1048575);assert.equal(new Set(v90.CHALLENGES.map(c=>c.id)).size,20);assert.equal(v90.CHALLENGE_MASK&1023,1023);
for(let mask=0;mask<512;mask++){assert.equal(v90.seenCount(mask),mask.toString(2).replace(/0/g,'').length);for(const o of v90.SKY_OBJECTS){const e=v90.collectionEntry(mask,o);assert.equal(e.known,Boolean(mask&o.bit));assert.equal(e.name,e.known?o.name:'미발견')}}
for(const c of v90.CHALLENGES){const data={actualBest:0,bestCombo:0,skySeen:0,claimedChallenges:0,coins:7};assert.equal(v90.claimChallenge(data,c.id),0);assert.equal(data.coins,7);
 if(c.kind==='height')data.actualBest=c.target;else if(c.kind==='combo')data.bestCombo=c.target;else if(c.kind==='score')data.bestScore=c.target;else if(c.kind==='clear')data.clearCount=c.target;else data.skySeen=(1<<c.target)-1;
 assert.equal(v90.challengeProgress(data,c),c.target);assert.equal(v90.claimChallenge(data,c.id),c.reward);assert.equal(data.coins,7+c.reward);assert.equal(data.claimedChallenges,c.bit);assert.equal(v90.claimChallenge(data,c.id),0);assert.equal(v90.claimChallenge(data,'bad'),0);assert.equal(data.coins,7+c.reward);}
const all90={actualBest:150000,bestCombo:30,skySeen:511,coins:0,claimedChallenges:0};assert.equal(v90.claimableCount(all90),10);for(const c of v90.CHALLENGES)v90.claimChallenge(all90,c.id);assert.equal(v90.claimableCount(all90),0);assert.equal(all90.claimedChallenges,1023);
assert.match(game,/data.actualBest=Math.max\(data.actualBest,peak\)/);assert.match(ui,/claimChallenge\(data,c.id\)\)\{persist\(\);challenges\(\)/);assert.match(ui,/q.globalCompositeOperation='source-in'/);assert.match(html,/id="collectionBtn"/);assert.match(html,/id="challengeBtn"/);assert.doesNotMatch(html,/id="actualPeak"/);
const legacyClaims={actualBest:9.4607304725808e15,bestCombo:100,bestScore:100000,clearCount:5,skySeen:511,coins:0,claimedChallenges:1023};
assert.equal(v90.claimableCount(legacyClaims),10);for(const c of v90.CHALLENGES.slice(0,10))assert.equal(v90.claimChallenge(legacyClaims,c.id),0);
for(const c of v90.CHALLENGES.slice(10)){assert.equal(v90.claimChallenge(legacyClaims,c.id),c.reward);assert.equal(v90.claimChallenge(legacyClaims,c.id),0)}
assert.equal(legacyClaims.claimedChallenges,1048575);assert.equal(legacyClaims.coins,1560);assert.equal(v90.claimableCount(legacyClaims),0);
const assistedOnly={actualBest:0,bestCombo:0,bestScore:0,clearCount:0,skySeen:0,claimedChallenges:0,coins:0,assistedBestHeight:9.4607304725808e15,assistedBestScore:100000,assistedBestCombo:100,assistedClearCount:5};
assert.equal(v90.claimableCount(assistedOnly),0);
console.log('PASS: twenty lifetime achievements, preserved legacy claim bits, one-time rewards and unassisted records');

const masteryQA=new Function(game+';return {makeGame,masteryState,masteryEntry,masteryRank,recordMastery,MASTERY_TITLES,CHAR_NAMES,TEAMS}')();
assert.equal(new Set(masteryQA.MASTERY_TITLES.flatMap(x=>x.slice(1))).size,36);
assert.deepEqual(masteryQA.masteryState(null),Array(12).fill(0));
assert.deepEqual(masteryQA.masteryState([100,-1,NaN,99999,4.5]),[100,0,0,1500,0,0,0,0,0,0,0,0]);
for(const [n,r] of [[0,0],[99,0],[100,1],[499,1],[500,2],[1499,2],[1500,3]])assert.equal(masteryQA.masteryRank(n),r);
for(const pair of masteryQA.TEAMS){const d={mastery:masteryQA.masteryState(null),coins:5},g=Object.assign(masteryQA.makeGame(),{done:true,settled:true,jumps:1600});
 assert.equal(masteryQA.recordMastery(d,g,pair).length,6);assert.equal(masteryQA.recordMastery(d,g,pair).length,0);assert.equal(d.coins,5);
 assert(d.mastery.every((v,i)=>v===(pair.includes(i)?1500:0)));assert.equal(masteryQA.masteryEntry(d,pair[0]).rank,3);
}
for(const patch of [{done:false},{settled:false},{continued:true},{practiceGate:0}]){const d={mastery:Array(12).fill(0)},g=Object.assign(masteryQA.makeGame(),{done:true,settled:true,jumps:100},patch);assert.equal(masteryQA.recordMastery(d,g,[0,1]).length,0);assert(d.mastery.every(v=>v===0))}
assert.equal(masteryQA.recordMastery({},Object.assign(masteryQA.makeGame(),{done:true,settled:true,jumps:100}),[0,0]).length,0);
assert.match(html,/id="masteryResult"/);assert.match(ui,/recordMastery\(data,g,teamFor\(data.team\)\)/);
console.log('PASS character mastery: 132 teams, 36 titles, thresholds, legacy saves, no double count or practice/assisted progress');

const wardrobeQA=new Function(game+';return {COSTUMES,costumeState,costumeAction,costumeStatus,loadCostumeImage}')();
assert.equal(wardrobeQA.COSTUMES.length,48);assert.equal(new Set(wardrobeQA.COSTUMES.map(c=>c.id)).size,48);
assert.equal(wardrobeQA.COSTUMES.reduce((n,c)=>n+c.cost,0),111600);
for(const c of wardrobeQA.COSTUMES){const d={...wardrobeQA.costumeState({}),mastery:Array(12).fill(1500),coins:10000},before=JSON.stringify(d);
 if(['boss-gold','yogurt-space','fan-star','student-research','red-demon','blue-god','vendor-emperor','chicken-gold','courier-galaxy','gym-god','pc-master','reserve-space'].includes(c.id)){
  assert.equal(c.character,{'boss-gold':4,'yogurt-space':6,'fan-star':3,'student-research':5,'red-demon':0,'blue-god':1,'vendor-emperor':2,'chicken-gold':7,'courier-galaxy':8,'gym-god':9,'pc-master':10,'reserve-space':11}[c.id]);assert.equal(c.asset,'costume-'+c.id+'.png');
  assert.equal(c.required,1500);assert.equal(c.cost,6000);
  d.mastery[c.character]=1499;
  assert.equal(wardrobeQA.costumeAction(d,c.id,true),'locked');
  d.mastery[c.character]=1500;d.coins=5999;
  assert.equal(wardrobeQA.costumeAction(d,c.id,true),'poor');
  assert.equal(d.coins,5999);assert.deepEqual(d.costumeOwned,[]);
  d.coins=6000;assert.equal(wardrobeQA.costumeAction(d,c.id,true),'bought');assert.equal(d.coins,0);
  assert.deepEqual(wardrobeQA.costumeState(JSON.parse(JSON.stringify(d))),{costumeOwned:[c.id],costumeEquipped:{[c.character]:c.id}});
  assert.equal(wardrobeQA.costumeAction(d,c.id,true),'equipped');assert.equal(d.coins,0);
  continue;
 }
 if(['boss-hero','yogurt-agent','fan-manager','student-wizard','red-hero','blue-cyber','vendor-robot','chicken-knight','courier-ninja','gym-hero','pc-chef','reserve-trainer'].includes(c.id)){
  assert.equal(c.asset,'costume-'+c.id+'.png');assert.equal(c.character,{'boss-hero':4,'yogurt-agent':6,'fan-manager':3,'student-wizard':5,'red-hero':0,'blue-cyber':1,'vendor-robot':2,'chicken-knight':7,'courier-ninja':8,'gym-hero':9,'pc-chef':10,'reserve-trainer':11}[c.id]);
  assert.equal(c.required,100);assert.equal(c.cost,2500);
  d.mastery[c.character]=99;
  assert.equal(wardrobeQA.costumeAction(d,c.id,true),'locked');
  d.mastery[c.character]=100;d.coins=2499;
  assert.equal(wardrobeQA.costumeAction(d,c.id,true),'poor');
  assert.equal(d.coins,2499);assert.deepEqual(d.costumeOwned,[]);
  d.coins=2500;assert.equal(wardrobeQA.costumeAction(d,c.id,true),'bought');assert.equal(d.coins,0);
  assert.deepEqual(wardrobeQA.costumeState(JSON.parse(JSON.stringify(d))),{costumeOwned:[c.id],costumeEquipped:{[c.character]:c.id}});
  assert.equal(wardrobeQA.costumeAction(d,c.id,true),'equipped');assert.equal(d.coins,0);
  continue;
 }
 if(['boss-vacation','yogurt-market','fan-concert','student-sports','red-festival','blue-pro','vendor-repair','chicken-mascot','courier-express','gym-builder','pc-night','reserve-leave'].includes(c.id)){
  assert.equal(c.asset,'costume-'+c.id+'.png');
  assert.equal(c.character,{'boss-vacation':4,'yogurt-market':6,'fan-concert':3,'student-sports':5,'red-festival':0,'blue-pro':1,'vendor-repair':2,'chicken-mascot':7,'courier-express':8,'gym-builder':9,'pc-night':10,'reserve-leave':11}[c.id]);assert.equal(c.cost,800);
  assert.equal(wardrobeQA.costumeAction(d,c.id,false),'unavailable');
  assert.equal(JSON.stringify(d),before);
  d.coins=799;assert.equal(wardrobeQA.costumeAction(d,c.id,true),'poor');
  assert.equal(d.coins,799);
  d.coins=800;assert.equal(wardrobeQA.costumeAction(d,c.id,true),'bought');
  assert.equal(d.coins,0);
  assert.deepEqual(wardrobeQA.costumeState(JSON.parse(JSON.stringify(d))),{costumeOwned:[c.id],costumeEquipped:{[c.character]:c.id}});
  for(const id of [c.id.split('-')[0]+'-default',c.id,c.id])assert.equal(wardrobeQA.costumeAction(d,id,true),'equipped');
  assert.equal(d.coins,0);assert.deepEqual(d.costumeOwned,[c.id]);
  continue;
 }
 assert.equal(wardrobeQA.costumeAction(d,c.id,true),c.tier?'planned':'equipped');assert.equal(JSON.stringify(d),before);
 if(c.tier)assert.equal(await wardrobeQA.loadCostumeImage(c),null);
}
assert.equal(wardrobeQA.COSTUMES.filter(c=>c.tier&&c.asset).length,36);
const published=wardrobeQA.COSTUMES;
const w={...wardrobeQA.costumeState({},published),mastery:Array(12).fill(0),coins:3000};
assert.equal(wardrobeQA.costumeAction(w,'boss-hero',true,published),'locked');w.mastery[4]=100;
assert.equal(wardrobeQA.costumeAction(w,'boss-hero',false,published),'unavailable');assert.equal(w.coins,3000);
assert.equal(wardrobeQA.costumeAction(w,'boss-hero',true,published),'bought');assert.equal(w.coins,500);
assert.deepEqual(wardrobeQA.costumeState(w,published),{costumeOwned:['boss-hero'],costumeEquipped:{4:'boss-hero'}});
assert.equal(wardrobeQA.costumeAction(w,'boss-default',true,published),'equipped');assert.equal(wardrobeQA.costumeAction(w,'boss-hero',true,published),'equipped');assert.equal(w.coins,500);
assert.deepEqual(wardrobeQA.costumeState({costumeOwned:['boss-hero','bad','boss-hero'],costumeEquipped:{3:'boss-hero',4:'bad'}},published),{costumeOwned:['boss-hero'],costumeEquipped:{}});
class CostumeTestImage{set src(v){this.naturalWidth=v.includes('bad')?192:1536;this.naturalHeight=1152;if(v.includes('missing'))this.onerror();else this.onload()}}
const loaderQA=new Function('Image',game+';return {loadCostumeImage}')(CostumeTestImage);
for(const [asset,ok] of [['costume-yogurt-agent.png',true],['costume-boss-hero.png',true],['costume-bad.png',false],['costume-missing.png',false],['../costume-boss-hero.png',false]])assert.equal(Boolean(await loaderQA.loadCostumeImage({asset})),ok);
assert.match(ui,/id="costumeCollectionTab"/);assert.match(ui,/costumeAction\(data,item.id,ready\)/);
console.log('PASS wardrobe: 48 stable IDs, planned assets blocked, mastery and wallet guards, save migration, dimensions and path checks');

const sound=read('./app/src/main/assets/sound.js');

const audio95=new Function(sound+';return {JumpAudio,audioScene,MUSIC_PATTERNS,EFFECT_PATTERNS,midiHz}')();
assert.equal(audio95.midiHz(69),440);
for(const [state,ready,alt,visible,enabled,mode] of [['home',false,0,true,true,'home'],['select',false,0,true,true,'home'],['play',true,0,true,true,null],['play',false,3,true,true,'play'],['play',false,100000,true,true,'space'],['modal',false,3,true,true,null],['result',false,3,true,true,null],['home',false,0,false,true,null],['home',false,0,true,false,null]])assert.equal(audio95.audioScene(state,ready,alt,visible,enabled),mode);
const fakeParam=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
let started95=0,stopped95=0;const fake95={state:'running',currentTime:0,destination:{},createGain(){return {gain:fakeParam(),connect(){},disconnect(){}}},createOscillator(){return {frequency:fakeParam(),connect(){},disconnect(){},start(){started95++},stop(){stopped95++}}}};
const audioTest95=new audio95.JumpAudio(()=>fake95);
audioTest95.setMode('home');audioTest95.pump();assert.equal(started95,0);
audioTest95.unlock();audioTest95.setMode('home');audioTest95.pump();assert(started95>0);assert(audioTest95.voices.size<=48);
const initial95=started95;for(let i=0;i<100;i++)audioTest95.pump();assert.equal(started95,initial95);
fake95.currentTime=50;audioTest95.pump();assert(started95-initial95<=12);
audioTest95.setPreferences(false,true);assert.equal(audioTest95.mode,null);assert.equal(audioTest95.voices.size,0);
audioTest95.cue('super');assert.equal(audioTest95.voices.size,9);audioTest95.setPreferences(false,false);assert.equal(audioTest95.voices.size,0);const muted95=started95;audioTest95.cue('go');assert.equal(started95,muted95);
audioTest95.setPreferences(true,true);audioTest95.setMode('play');audioTest95.pump();audioTest95.setActive(false);assert.equal(audioTest95.voices.size,0);assert.equal(audioTest95.mode,null);const hidden95=started95;audioTest95.cue('record');audioTest95.setMode('home');audioTest95.pump();assert.equal(started95,hidden95);
audioTest95.setActive(true);audioTest95.setMode('space');audioTest95.pump();assert(started95>hidden95);assert(stopped95>0);
assert.match(html,/src="sound.js"/);assert.match(ui,/audio\.cue\('discovery'\)/);assert.match(ui,/audio\.cue\('milestone'\)/);assert.match(ui,/audio\.cue\('record'\)/);assert.match(ui,/syncAudio\(\);audio\.pump\(\)/);assert.match(ui,/setting\('music','배경 음악'/);assert.match(sound,/voices.size>=48/);
console.log('PASS: original offline audio patterns, scene transitions, separate mute controls, scheduler bound and background cleanup');

const v96=new Function(game+';return {TEAMS,teamFor,teamIndex,initialTeam,CHAR_NAMES,clipFrame,CLIPS,FANGIRL_FRAMES,idleDuration,animationFrame,art,sprite}')();
assert.equal(v96.CHAR_NAMES[3],'아이돌 덕후');
assert.deepEqual(v96.TEAMS.slice(0,6),[[0,1],[2,1],[0,2],[1,0],[1,2],[2,0]]);
assert.equal(new Set(v96.TEAMS.map(t=>t.join(','))).size,132);
for(let i=0;i<12;i++){assert.equal(v96.initialTeam(i),i);assert.equal(v96.teamIndex(v96.teamFor(i)),i)}
// The idol atlas deliberately omits visually inconsistent poses; all other characters retain their original maps.
const frames96=[];for(const [name,[first,count]] of Object.entries(v96.CLIPS))for(let i=0;i<count;i++){const frame=v96.clipFrame(name,(i+.5)/count,false,3);assert.equal(frame,v96.FANGIRL_FRAMES[name][i]);assert(frame>=0&&frame<48);frames96.push(frame);for(const other of [0,1,5])assert.equal(v96.clipFrame(name,(i+.5)/count,false,other),first+i)}assert.equal(frames96.length,48);
assert.deepEqual(v96.FANGIRL_FRAMES.idle,[0,5,0,1,0,5]);assert.equal(v96.idleDuration(3),1600);assert.equal(v96.idleDuration(0),650);
assert(!v96.FANGIRL_FRAMES.air.includes(22));assert(v96.FANGIRL_FRAMES.success.every(id=>id>=37&&id<=40));assert.match(ui,/t\/idleDuration\(variant\)/);
for(let i=0;i<=1000;i++){const u=i/1000;const id=v96.animationFrame({flying:true,demo:false,u,age:600,clock:0,last:'perfect',combo:5,variant:3});assert(id>=10&&id<=29&&id!==22)}
console.log('PASS: idol-specific continuous prop poses, slower idle, and unchanged other character clips');
assert.equal(v96.animationFrame({flying:false,demo:false,u:.1,age:20,clock:20,last:'miss',combo:0,variant:3}),44);
assert.equal(v96.animationFrame({flying:true,demo:false,u:.4,age:200,clock:200,last:'perfect',combo:5,variant:3}),17);
let atlas96=null;v96.art.ready=true;v96.art.atlas=[0,1,2,3];const q96={save(){},restore(){},translate(){},scale(){},drawImage(a){atlas96=a}};v96.sprite(q96,50,100,1,undefined,'stand',true,3,20);assert.equal(atlas96,3);v96.art.ready=false;
assert.match(html,/id="pick3"/);assert.match(html,/id="face3"/);assert.match(ui,/i<CHAR_NAMES.length/);assert.match(game,/anim-fangirl-renewal.png/);assert.match(sound,/voice3:/);
const fan96=readFileSync(new URL('./app/src/main/assets/anim-fangirl-renewal.png',import.meta.url));assert.equal(fan96.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(fan96.readUInt32BE(16),1536);assert.equal(fan96.readUInt32BE(20),1152);console.log('PASS: fourth character, twelve ordered teams, legacy indices preserved, 48 animation slots, fourth character audio');

assert.equal(createHash('sha256').update(fan96).digest('hex'),'bf3698087f52054567557908fe10bea8e881913726bdcf530114ed44b44b246e','Approved renewed idol fan PNG must be present and unmodified');

// v0.9.8: two independently generated atlases, append-only save indices.
assert.deepEqual(v96.TEAMS.slice(0,12),[[0,1],[2,1],[0,2],[1,0],[1,2],[2,0],[0,3],[3,0],[1,3],[3,1],[2,3],[3,2]]);
for(let i=0;i<30;i++){assert.equal(v96.initialTeam(i),i);assert.equal(v96.teamIndex(v96.teamFor(i)),i)}
for(const [id,name,file,digest] of [[4,'김부장','anim-boss-renewal.png','4571fa0903534f5772f1a0ff790e217ccebd65d511bb648f9cba9f09132cd17e'],[5,'수능 여고생','anim-student-renewal.png','038f8b9295cd3352bc548f3d48c0fb12b5eab855258307042e2fa8f6fdac9234']]){
 assert.equal(v96.CHAR_NAMES[id],name);assert(html.includes('id="pick'+id+'"'));assert(html.includes('id="face'+id+'"'));assert(sound.includes('voice'+id+':'));assert(game.includes(file));const png=readFileSync(new URL('./app/src/main/assets/'+file,import.meta.url));assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),1536);assert.equal(png.readUInt32BE(20),1152);if(digest)assert.equal(createHash('sha256').update(png).digest('hex'),digest);v96.art.ready=true;v96.art.atlas=[0,1,2,3,4,5];v96.sprite(q96,50,100,1,undefined,'stand',false,id,20);assert.equal(atlas96,id);v96.art.ready=false;}
console.log('PASS: six characters, 30 ordered teams, previous 12 team IDs, two approved 48-cell atlases and reaction cues');

// v0.9.9: character-specific motion, long flight clips and stable foot bounds.
const v99=new Function(game+';return {animationFrame,neighborhoodMotion,neighborhoodAir,art,sprite}')();
for(const variant of [4,5]){
 for(const duration of [1.32,2.4,4,5.6]){const ids=new Set();for(let j=0;j<=1000;j++){const u=j/1000,anim={variant,flying:true,u,age:600,clock:u*duration*1000,last:'perfect',combo:5,duration};const id=v99.animationFrame(anim),body=v99.neighborhoodMotion(anim);assert(variant===4?id>=9&&id<=22:id>=10&&id<=29);ids.add(id);assert(body.sx>=.76&&body.sx<=1&&body.sy>=.76&&body.sy<=1);assert.deepEqual(v99.neighborhoodMotion({...anim,quiet:true}),{sx:1,sy:1});}assert.equal(ids.size,variant===4?14:12);}
 assert.equal(v99.neighborhoodAir(0,5.6,variant),0);assert.equal(v99.neighborhoodAir(1,5.6,variant),1);assert(v99.neighborhoodAir(.35,5.6,variant)!==.35);
 const idle={variant,flying:false,u:0,age:-1,clock:0,last:'',combo:0};assert.equal(v99.animationFrame({...idle,ready:.8}),variant===4?4:6);assert.equal(v99.animationFrame({...idle,ready:.001}),variant===4?8:9);assert(v99.neighborhoodMotion({...idle,ready:.01}).sy<.9);assert(v99.neighborhoodMotion({...idle,last:'miss',age:0}).sy<.8);assert(v99.neighborhoodMotion({...idle,clock:200}).sy!==v99.neighborhoodMotion(idle).sy);
 for(const last of ['good','perfect','miss'])for(let age=0;age<=1000;age+=5){const body=v99.neighborhoodMotion({...idle,last,age,combo:5,u:.95,clock:age});assert(body.sx>=.76&&body.sx<=1&&body.sy>=.76&&body.sy<=1);}
}
for(const variant of [0,1,2,3])assert.deepEqual(v99.neighborhoodMotion({variant,flying:true,u:.5,age:0,clock:300}),{sx:1,sy:1});
assert.match(ui,/neighborhoodMotion\(anim\)/);assert.match(ui,/duration:flightFor\(g\)/);
console.log('PASS: neighborhood motion phases, long-air pose replay, grounded squash, original characters and reduced-motion path');

// Student presentation is isolated to the existing character ID.
const studentArt = new Function(game+effects+';return {STUDENT_CHARACTER,studentFlightCue,studentAbsorptionFrame,animationFrame,drawComicReaction,makeGame}')();
assert.equal(studentArt.STUDENT_CHARACTER,5);
const studentRun=studentArt.makeGame(42),cue=studentArt.studentFlightCue;
assert.equal(cue({...studentRun,height:249.999}),'');
assert.equal(cue({...studentRun,height:250}),'cloud');
assert.equal(cue({...studentRun,height:11999}),'cloud');
assert.equal(cue({...studentRun,height:12000}),'stratosphere');
assert.equal(cue({...studentRun,height:100000,gateIndex:2,superJump:true}),'super');
assert.equal(cue({...studentRun,height:100000,gateIndex:2,superJump:true},true),'');
assert.notEqual(cue({...studentRun,height:100000,gateIndex:1,superJump:true}),'super');
for(const seed of [0,1,42,0xffffffff]){
 const launches=[];
 for(let impacts=0;impacts<100;impacts++){
  const g=Object.freeze({...studentRun,height:100000,impacts,rhythmSeed:seed});
  assert.equal(cue(g),cue(g));
  if(cue(g)==='paper')launches.push(impacts);
  assert.equal(cue(g,true),'');
 }
 assert.equal(launches.length,20);
 for(let i=1;i<launches.length;i++)assert(launches[i]-launches[i-1]>=4);
}
const studentAnim={variant:5,flying:true,u:.5,age:0,clock:0,last:'',combo:0};
const studentFrame=(studentCue,extra={})=>studentArt.animationFrame({...studentAnim,studentCue,...extra});
for(let i=0;i<100;i++){
 const u=.31+i*.0037;
 for(const frame of [studentFrame('',{u}),studentFrame('paper',{u,quiet:true})])assert([14,15,24,25].includes(frame));
}

for(const [motif,frames] of [
 ['cloud',[16,17,18]],['stratosphere',[18,19,20]],['study',[16,17,18,19,20]],
 ['paper',[20,21,22,23]],['super',[38,39,40,41,42,43]]
]){
 const found=new Set();
 for(let i=0;i<100;i++)found.add(studentFrame(motif,{u:.31+i*.0037}));
 assert.deepEqual([...found].sort((a,b)=>a-b),frames);
 assert.equal(studentFrame(motif,{quiet:true}),studentFrame(''));
}
for(const [age,frame] of [[0,44],[191,45],[381,46],[571,47]])assert.equal(studentFrame('',{flying:false,last:'miss',age}),frame);
assert.equal(studentFrame('',{flying:false,last:'miss',age:0,quiet:true}),47);
assert.equal(studentFrame('',{u:.15,last:'miss',studentGameOver:true}),47);
assert.equal(studentFrame('super',{flying:false,age:640}),41);
assert.equal(studentArt.studentAbsorptionFrame(0,false),20);
assert.equal(studentArt.studentAbsorptionFrame(.82,false),28);
assert.equal(studentArt.studentAbsorptionFrame(.82,true),24);
const draws=[],comicCanvas={canvas:{width:360},save(){},restore(){},fillRect(...rect){draws.push(rect)}};
const drawStudentCue=(name,u,hudTop=0,quiet=false)=>studentArt.drawComicReaction(comicCanvas,150,275,1,0,0,{u},5,hudTop,quiet,name,true);
drawStudentCue('cloud',.8);
drawStudentCue('paper',.5);
drawStudentCue('stratosphere',.8,220);
drawStudentCue('super',.5,0,true);
assert.equal(draws.length,0);
drawStudentCue('stratosphere',.8);
drawStudentCue('super',.5);
assert.equal(draws.length,6);
console.log('PASS: student story poses, seeded paper spacing, MISS and game-over frames, SUPER/black-hole reactions and reduced motion');

// v0.10.0: independent score accounting, streak boundaries, migration and final miss.
const v100=new Function(game+';return {makeGame,impact,scoreMultiplier,scoreAward,safeScore,tap,advance,flightFor}')();
for(const [s,m] of [[0,1],[1,1],[4,1],[5,2],[9,2],[10,3],[19,3],[20,4],[29,4],[30,5],[100,5]])assert.equal(v100.scoreMultiplier(s),m);
const scored=v100.makeGame();let total=0;for(let n=1;n<=35;n++){scored.height=3;scored.elapsed=v100.flightFor(scored);assert.equal(v100.tap(scored),'perfect');const m=n>=30?5:n>=20?4:n>=10?3:n>=5?2:1;const earned=100*m+(n%7===0?500:0);total+=earned;assert.equal(scored.lastScore,earned);assert.equal(scored.score,total);assert.equal(scored.perfectCount,n);}
v100.impact(scored,'good');total+=50;assert.equal(scored.score,total);assert.equal(scored.goodCount,1);assert.equal(scored.perfectStreak,0);v100.impact(scored,'perfect');total+=100;assert.equal(scored.score,total);assert.equal(scored.lastScore,100);for(let n=1;n<=3;n++){v100.impact(scored,'miss');assert.equal(scored.score,total);assert.equal(scored.lastScore,0);assert.equal(scored.missCount,n)}assert(scored.done);v100.impact(scored,'perfect');assert.equal(scored.score,total);assert.equal(scored.perfectCount,36);
const auto=v100.makeGame();auto.elapsed=v100.flightFor(auto)+1;v100.advance(auto,.01);assert.equal(auto.missCount,1);assert.equal(auto.score,0);assert.equal(v100.makeGame().score,0);
for(const n of [undefined,null,-1,1.1,NaN,Infinity,'200',Number.MAX_SAFE_INTEGER+1])assert.equal(v100.safeScore(n),0);assert.equal(v100.safeScore(100),100);
for(const id of ['homeBestScore','runScore','scoreMultiplier','judgmentPoints','resultBestScore','resultHeight','resultCombo']){assert.equal(html.split('id="'+id+'"').length,2);assert(ui.includes("$('"+id+"')"))}
assert.match(ui,/bestScore:safeScore\(saved.bestScore\)/);assert.match(game,/data.bestScore=Math.max\(data.bestScore,g.score\)/);
console.log('PASS: scoring, 5x streak thresholds, super bonuses, misses, migration, UI and reset');

// v0.11.0: real ascent crosses former cap; black-hole ending is a clear, not a miss.
const v110=new Function(game+';return {makeGame,advance,tap,flightFor,MAX_HEIGHT,BLACK_HOLE_SECONDS,MILESTONE_MASK,formatAltitude,awardSpaceMilestones,cameraFrame,worldAltitude,worldFor,WORLDS}')();
const space=v110.makeGame();space.gateIndex=2;space.height=150000;space.best=150000;space.elapsed=v110.flightFor(space);assert.equal(v110.tap(space),'perfect');assert(space.height>150000);assert.equal(space.done,false);
const endpoint=v110.makeGame();endpoint.gateIndex=5;endpoint.height=v110.MAX_HEIGHT;endpoint.best=endpoint.height;const duration=v110.flightFor(endpoint);assert(duration<=3.5);for(let i=0;i<100&&!endpoint.ending;i++)v110.advance(endpoint,.05);assert(endpoint.ending&&!endpoint.done);assert.equal(endpoint.elapsed,duration/2);assert.equal(endpoint.lives,3);assert.equal(v110.tap(endpoint),'ignored');assert.equal(endpoint.spaceMilestones,v110.MILESTONE_MASK&~15);const finalScore=endpoint.score;assert(finalScore>=10000);for(let i=0;i<100&&!endpoint.done;i++)v110.advance(endpoint,.05);assert(endpoint.done&&endpoint.cleared);assert.equal(endpoint.score,finalScore);assert.equal(endpoint.missCount,0);assert.equal(endpoint.endingTime,v110.BLACK_HOLE_SECONDS);assert.equal(v110.tap(endpoint),'ignored');
assert.equal(v110.formatAltitude(v110.MAX_HEIGHT),'1.00 광년');assert.equal(v110.formatAltitude(149597870700),'1.00 AU');assert.equal(v110.WORLDS[v110.worldFor(v110.MAX_HEIGHT)],'블랙홀');assert.equal(v110.awardSpaceMilestones(endpoint,v110.MAX_HEIGHT),0);
for(const h of [320,555,844,1080])for(const m of [150000,400000,1e6,384400000,1e11,1e12,v110.MAX_HEIGHT]){const f=v110.cameraFrame(m,2.8,h,390,false,null,5.6);assert(Number.isFinite(f.offset)&&Number.isFinite(f.lift));assert(Math.abs(v110.worldAltitude(f.lift,h)-m)/m<1e-12);assert.equal(v110.cameraFrame(m,5.6,h,390,false,null,5.6).offset,0);}
assert.match(ui,/drawBlackHoleEnding\(ctx/);assert.match(ui,/g.cleared\?'GAME CLEAR!'/);assert.match(html,/id="endingCue"/);console.log('PASS: extended altitude, unit conversion, one-time space bonuses, black-hole clear, timing and finite camera');

// v0.12.0: new 6-character neighborhood roster, source atlas generation and stable old saves.
const v120=new Function(game+';return {TEAMS,CHAR_NAMES,teamFor,teamIndex,initialTeam,chooseCharacter,clipFrame,CLIPS,YOGURT_CLIPS,CHICKEN_QA_CLIPS,COURIER_QA_CLIPS,animationFrame,neighborhoodMotion,art,sprite}')();
const newCharacters=[[6,"요구르트 아줌마","anim-yogurt-v120.png"],[7,"치킨집 사장님","anim-chicken-v120.png"],[8,"택배 기사","anim-courier-v120.png"],[9,"헬스장 형","anim-gym-renewal.png"],[10,"PC방 알바","anim-pc-renewal.png"],[11,"예비군 아저씨","anim-reserve-renewal.png"]];
const legacy=[[0,1],[2,1],[0,2],[1,0],[1,2],[2,0],[0,3],[3,0],[1,3],[3,1],[2,3],[3,2]];for(let n=4;n<6;n++)for(let i=0;i<n;i++)legacy.push([i,n],[n,i]);assert.deepEqual(v120.TEAMS.slice(0,30),legacy);
for(let i=0;i<132;i++){const team=v120.teamFor(i);assert.notEqual(team[0],team[1]);assert.equal(v120.teamIndex(team),i);assert.equal(v120.initialTeam(i),i);for(let s=0;s<2;s++)for(let id=0;id<12;id++)assert(v120.teamIndex(v120.chooseCharacter(team,s,id))>=0)}
const gen120=await import('./tools/neighborhood-v120.mjs');
for(const [id,name,file] of newCharacters){assert.equal(v120.CHAR_NAMES[id],name);assert(html.includes('id="pick'+id+'"'));assert(html.includes('id="face'+id+'"'));assert(sound.includes('voice'+id+':'));assert(game.includes(file));const png=readFileSync(new URL('./app/src/main/assets/'+file,import.meta.url));assert.equal(png.readUInt32BE(16),1536);assert.equal(png.readUInt32BE(20),1152);const character=gen120.characters[id-6];assert.equal(character.name,name);const poses=Array.from({length:48},(_,f)=>Buffer.from(gen120.pose(character,f)));assert.equal(new Set(poses.map(p=>p.toString('base64'))).size,48);assert(poses.every(p=>p.some(x=>x!==0)));const clips=({6:v120.YOGURT_CLIPS,7:v120.CHICKEN_QA_CLIPS,8:v120.COURIER_QA_CLIPS})[id]||v120.CLIPS;for(const [clip,[first,count]] of Object.entries(clips))for(let f=0;f<count;f++)assert.equal(v120.clipFrame(clip,(f+.5)/count,false,id),first+f);for(let j=0;j<=100;j++){const u=j/100,anim={variant:id,flying:true,u,age:200,clock:1000,last:'perfect',combo:5,duration:5.6};const frame=v120.animationFrame(anim),body=v120.neighborhoodMotion(anim);assert(frame>=clips.rise[0]&&frame<clips.fall[0]+clips.fall[1]);assert(body.sx>=.76&&body.sx<=1&&body.sy>=.76&&body.sy<=1);}v120.art.ready=true;v120.art.atlas=Array.from({length:12},(_,i)=>i);v120.sprite(q96,50,100,1,undefined,'stand',false,id,20);assert.equal(atlas96,id);v120.art.ready=false;}
assert.match(html,/overflow-y:auto;overscroll-behavior:contain/);console.log('PASS: 12 characters, 132 teams, 288 distinct new sprite frames, voices and legacy indices');

// Check actual packaged pixels; supports approved RGBA replacements without relaxing frame validation.
const {inspectAtlas,selfTest:atlasQASelfTest}=await import('./tools/atlas-qa.mjs');
atlasQASelfTest();
for(const [,name,file] of newCharacters.filter(([id])=>id>=9)){
 const png=readFileSync(new URL('./app/src/main/assets/'+file,import.meta.url));
 const report=inspectAtlas(png,name);
 assert.equal(report.frames.length,48);
 console.log('Atlas QA: '+name+' '+report.format+'; 3x nearest-neighbor='+report.nearest3x);
}
console.log('PASS: three packaged PNG atlases decoded, all 144 visible frames distinct, indexed/RGBA fixture checks');

// v0.14.1: independent QA regression suites.
const {execFileSync:runQa}=await import('node:child_process');
const {fileURLToPath:qaPath}=await import('node:url');
runQa(process.execPath,[qaPath(new URL('./tools/atlas-qa.mjs',import.meta.url)),'--require-detail',qaPath(new URL('./app/src/main/assets/anim-boss-renewal.png',import.meta.url))],{stdio:'pipe'});
console.log('PASS: renewed Kim boss atlas detail gate');
runQa(process.execPath,[qaPath(new URL('./tools/atlas-qa.mjs',import.meta.url)),'--require-detail',qaPath(new URL('./app/src/main/assets/anim-fangirl-renewal.png',import.meta.url))],{stdio:'pipe'});
console.log('PASS: renewed idol fan atlas detail gate');
runQa(process.execPath,[qaPath(new URL('./tools/atlas-qa.mjs',import.meta.url)),'--require-detail',qaPath(new URL('./app/src/main/assets/anim-student-renewal.png',import.meta.url))],{stdio:'pipe'});
console.log('PASS: renewed student atlas detail gate');
for(const [file,digest] of [['costume-chicken-gold.png','ad64ed05d4958a323a5da4c24cc7ee94821e1ae71c92e2a6ec284b05904109da'],['costume-courier-galaxy.png','e798cc0e0d74bdacd6fb8ca0cbc8d3e2af308ecdfb04930aa4ac0b2c820c4bf3'],['costume-gym-god.png','5cd7e3e2260dd81c2636597283a960e9cfa1d70637321253ab4cd4f1f72a38c8'],['costume-pc-master.png','bcc9e08346f88c9c9df30b77fec002c33bac73996ad9df2a31209e51b7efe3ef'],['costume-reserve-space.png','10a3993d28208479429ef006c1a8539fd3556eef6b1839f94b181d8cd9244f89'],['costume-yogurt-space.png','3fcda7a5c4494359d2ae35344591741bbe6bd7ba2af582c0ead70e30e1e0b417'],['costume-fan-star.png','1d01de9066104b6d23c6d0017079c660bee20fe28d61fa61db96a4dd0deed25e'],['costume-student-research.png','63ad980a1b7a0058aed6b105edefaa9dd8b1bb4e8b3b86702bae0e2a8ba7cfdd'],['costume-red-demon.png','f59c1e38d50e9069d708271d52bd05d8825b13c9bf0dce454d31bcfec78aad70'],['costume-blue-god.png','97f59bad81b2c7ac02939512cd58183afbb32c754b743ee0b427da1e273bd4e8'],['costume-vendor-emperor.png','5f5936b94eb460d1fbfee8a8cd2ee67e0c35eca45fcbe65e631d4bcaf3005cba'],['costume-boss-gold.png','32383f78c237d5e1a7bbed8c91aacca694aecb1b3bfca3178da3b938d952e11b'],['costume-reserve-trainer.png','3301fc17618cc3d473477bb1a2c34e25f731065afa3e80983fba364273d49a67'],['costume-pc-chef.png','67a59b008123fb52317e5dbd6f0a6fac906b2242e75c243e9709a3a2e4cbdd6a'],['costume-gym-hero.png','b2e5d2f89695752be4a6d1e58df85be8195aef2a48d48dacfccd7b10cbb62631'],['costume-courier-ninja.png','d89413ae7c283e96d17e80882f679dc03f4734a32897073eb99d36bc0eda3d97'],['costume-chicken-knight.png','3768135e2de93c43d4a27fc0416929a41c6104d01c5359a36154b76b8284bcd7'],['costume-vendor-robot.png','06a6700a4de97bf30d19186b9d5fd8a1c6740435aa742fd05f0ed55696758523'],['costume-blue-cyber.png','46b515c28cacbdda8febdf48c24ab7f553a2dcfdf43eb4520cbd5b206d5f5b2b'],['costume-red-hero.png','8b8ec74353d0459a1948ed20fedcdb763ddc27a90873f9e516d58e963658ce83'],['costume-student-wizard.png','0f426ff665775dac8954895cc3f4b1318b0b1562781c922be1ae76f1a4215226'],['costume-fan-manager.png','a67c89ef7d0cd60dddfc3dd7a49bd48a0809f0623b0c2ebeb500278d0dff8354'],['costume-yogurt-agent.png','4a8adaf629039980a58ccea4283af45b0a4f92589b3dd91fbe99583afed0660e'],['costume-boss-hero.png','e5eade6a4f2f9fe5c22bb64db6967d1b868c22a36984adf8d76143b23b84822f'],['costume-reserve-leave.png','319920273a4cc9e2974fb60798983dc468f8c5c1698724b8cc83f54aa8377815'],['costume-pc-night.png','e76f650854e2bf7ff298584c0de37ec2ee5a5c2e58ba067b8e2f746e118f2810'],['costume-gym-builder.png','54fb13589d1904bed6d4d7e88f9b4e3b84a18b238215d04afb2a933d15b0b1e9'],['costume-courier-express.png','475a7c78011dc24cb70b117dafddd34f15a7832cbd605359ac310be8060b1e1b'],['costume-chicken-mascot.png','d44d0d2e89a028ac9c864f5dbcdd1fef8e7a97416a316bec33ad3b6612d9903f'],['costume-vendor-repair.png','f635ad879820396656a309d82f8e2edb6d0fa642320799df39b062fa5ea89b1e'],['costume-blue-pro.png','d3d667cf03b1d1b12d1047ce216bd128204f56f2d1ef10703839672b2367bb01'],['costume-red-festival.png','bb744ffed711c1828713e15db530999fbb55763098124a68031452731d0895f3'],['costume-student-sports.png','375f8625c985bcc8115da4e8e39458f0d9bf3a8399469f5a48627324fb3337a9'],['costume-fan-concert.png','10eb5921ab2cfdafc6a1ed55630171daf4d723f90d1444ee245ffdedebf1294a'],['costume-yogurt-market.png','7927d6c41ad211f851eb889e469a39532d05612432f710c76afeabe59e448c41'],['costume-boss-vacation.png','5d2978d026aba4b025eb6b72696326766617169b14798b6c23bfd016d7b2506a'],['anim-blue-renewal.png','4dbfea928b63c68928de96cd799d8ead9c840644930f932deeba8239054bb109'],['anim-red-renewal.png','879eaed4d5fd918f8dcca8250fb068076da4fd29122e0fdfc4221e0c8ea7c4c2'],['anim-gym-renewal.png','4bdd0df0b582ecf5828c01c4fb58fe8b2b74aa6bb9ad25d6831dac12f316f248'],['anim-pc-renewal.png','3795c35e7c71f3763e4a342b6a4ffd64b3c0a0053906d98af196fc00373e4fbf'],['anim-reserve-renewal.png','49dbbdf2d7edc9566e77bdd56a04949fbbaf8379f98cabc6da116d0d1ffa2e7a']]){
 const url=new URL('./app/src/main/assets/'+file,import.meta.url);
 assert.equal(createHash('sha256').update(readFileSync(url)).digest('hex'),digest,'Renewed atlas must match uploaded original: '+file);
 runQa(process.execPath,[qaPath(new URL('./tools/atlas-qa.mjs',import.meta.url)),'--require-detail',qaPath(url)],{stdio:'pipe'});
}
console.log('PASS: renewed neighborhood atlases digest and detail gates');
for(const name of ['verify-v0131.mjs','verify-continue.mjs','verify-boss.mjs','verify-pacing.mjs'])runQa(process.execPath,[qaPath(new URL('./'+name,import.meta.url)),qaPath(new URL('./app/src/main/assets/',import.meta.url))],{stdio:'inherit'});

// v0.17.1: legacy shop removal is a UI contract; retain save compatibility.
assert.doesNotMatch(ui,/function costumes\(|fxCostumes|costumesBtn/);
assert.doesNotMatch(html,/fxCostumes|costumesBtn|shopBalance/);
assert.match(ui,/saved\.owned/);assert.match(ui,/data\.owned\.includes\(saved\.skin\)/);
assert.match(ui,/commitCosmeticPurchase\(i\.id\)/);
assert.match(ui,/function commitCosmeticPurchase\(id\)\{[\s\S]*?cosmeticAction\(data,id\)[\s\S]*?if\(!persist\(\)\)/);
console.log('PASS: retired legacy shop, retained palette save compatibility and effect shop');

assert.doesNotMatch(ui+html,/runBestScore/);assert.match(html,/class="hudScoreRow compactStats"/);assert.match(html,/<details id="resultDetails">/);assert.match(ui,/\$\('resultDetails'\)\.open=false/);

// v0.18.1: minimal result default and non-scrolling action area.
const compactResult=html.slice(html.indexOf('id="result"'),html.indexOf('</section>',html.indexOf('id="result"')));
const details=compactResult.slice(compactResult.indexOf('<details id="resultDetails">'),compactResult.indexOf('</details>'));
for(const id of ['stats','accuracy','timingSummary','retryTiming','gateSummary','resultCombo','spaceBonus','clearStats'])assert(details.includes('id="'+id+'"'));
const highlights=compactResult.slice(compactResult.indexOf('id="resultHighlights"'),compactResult.indexOf('<details id="resultDetails">'));
for(const id of ['resultDiscovery','eventResult','dailyResult','masteryResult','nextDailyGoal','nextDailyBar'])assert(highlights.includes('id="'+id+'"'));
assert.doesNotMatch(compactResult,/id="retryGoal"|일반 랭킹|이론상 최고/);
assert(compactResult.indexOf('id="retry"')<compactResult.indexOf('id="rewardAd"'));
assert(compactResult.includes('광고 보고 코인 × 2'));
assert.match(html,/#result \.resultContent\{[^}]*overflow-y:auto/);
assert.match(html,/#result \.resultActions\{flex:0 0 auto/);
console.log('PASS compact result summary, expandable stats, primary retry before optional ad, anchored actions');

// v0.18.3 super presentation: no gameplay changes, clear/reset and bounded FX.
const superQA=new Function(game+effects+';return {makeGame,impact,superVisualState,superLaunchFX,gateCeiling,BREAKTHROUGHS}')();
const superRun=superQA.makeGame();for(let i=1;i<=7;i++){superQA.impact(superRun,'perfect');assert.equal(superQA.superVisualState(superRun),i===6?'charged':i===7?'launch':'idle')}
assert.equal(superRun.lastScore,700);superQA.impact(superRun,'good');assert.equal(superQA.superVisualState(superRun),'idle');
for(const [i,b] of superQA.BREAKTHROUGHS.entries()){const g=Object.assign(superQA.makeGame(),{gateIndex:i,height:superQA.gateCeiling(b),perfectStreak:6});assert.equal(superQA.superVisualState(g),'idle');superQA.impact(g,'perfect');assert(!g.superJump)}
const fxCalls=[];const superCtx=new Proxy({},{get(o,k){return (...args)=>fxCalls.push([k,...args])},set(){return true}});for(const age of [-1,480,1000])superQA.superLaunchFX(superCtx,390,800,195,300,age,180,false);superQA.superLaunchFX(superCtx,390,800,195,300,100,180,true);assert.equal(fxCalls.length,0);superQA.superLaunchFX(superCtx,390,800,195,300,100,180,false);assert(fxCalls.some(x=>x[0]==='rect'&&x[2]===180));assert.equal(fxCalls.filter(x=>x[0]==='ellipse').length,2);assert.equal(fxCalls.filter(x=>x[0]==='save').length,fxCalls.filter(x=>x[0]==='restore').length);
assert.match(html,/id="superLabel"/);assert.match(ui,/SUPER \+500 포함/);assert.equal(audio95.EFFECT_PATTERNS.charge.length,3);
console.log('PASS super anticipation, bonus unchanged, boss suppression, clipped bounded shockwave, reduced motion');

// v0.18.4: seeded altitude events opt in for actual runs, preserve classic QA baseline.
const eventQA=new Function(game+';return {makeGame,makePracticeGame,impact,tap,advance,flightFor,altitudeEventThreshold,ALTITUDE_EVENTS,altitudeEventFor,altitudeEvent,altitudeEventText,gateCeiling,BREAKTHROUGHS,continueRun}')();
const eventNames=new Set();
for(const [i,base] of eventQA.ALTITUDE_EVENTS.entries()){
 for(const mode of [undefined,i%2===0?'stable':'streak']){
  const seed=Array.from({length:64},(_,j)=>j).find(j=>eventQA.altitudeEventFor(eventQA.makeGame(j),i).mode===mode);assert.notEqual(seed,undefined);
  const init=()=>{const q=eventQA.makeGame(seed,true);q.eventMask=(1<<i)-1;q.gateIndex=i+1;q.height=eventQA.altitudeEventThreshold(q,i);eventQA.impact(q,'perfect');assert.equal(q.eventIndex,i);assert.equal(q.eventHits,0);return q};
  const success=init(),event=eventQA.altitudeEvent(success);eventNames.add(event.name);assert.equal(event.coins,base.coins);assert.equal(eventQA.altitudeEventFor(eventQA.makeGame(seed),i).name,event.name);
  assert(eventQA.altitudeEventText(success).includes(mode==='stable'?'안정 착지':mode==='streak'?'연속 P':'누적 P'));
  if(mode==='streak'){eventQA.impact(success,'perfect');eventQA.impact(success,'good');assert.equal(success.eventHits,0)}
  else if(!mode){eventQA.impact(success,'good');assert.equal(success.eventHits,0)}
  for(let j=0;j<event.required;j++)eventQA.impact(success,mode==='stable'?'good':'perfect');
  assert.equal(success.eventBonus,event.coins);assert.equal(success.eventIndex,-1);for(let j=0;j<3;j++)eventQA.impact(success,'perfect');assert.equal(success.eventBonus,event.coins);
  if(mode!=='stable'){const fail=init();for(let j=0;j<event.attempts;j++)eventQA.impact(fail,'good');assert.equal(fail.eventBonus,0);assert.equal(fail.eventIndex,-1);assert.equal(fail.lives,3)}
  const death=init();death.lives=1;eventQA.impact(death,'miss');assert(death.done);assert.equal(death.eventIndex,-1);assert(eventQA.continueRun(death,{coins:100},'coin'));assert(death.eventMask&(1<<i));assert.equal(death.eventBonus,0);
  const gate=init();gate.height=eventQA.gateCeiling(eventQA.BREAKTHROUGHS[i+1]);eventQA.impact(gate,'perfect');assert.equal(gate.eventIndex,-1);assert.equal(gate.eventBonus,0);
  const practice=eventQA.makePracticeGame(i);practice.eventsEnabled=true;eventQA.impact(practice,'perfect');assert.equal(practice.eventMask,0);
 }
}
assert.equal(eventNames.size,8);
for(const seed of [0,1,42,1592639710,4294967295]){
 const q=eventQA.makeGame(seed,true);let guard=0;while(!q.done&&guard++<50000){if(q.ending){eventQA.advance(q,.025);continue}const dt=Math.min(.025,eventQA.flightFor(q)-q.elapsed);if(dt>1e-9)eventQA.advance(q,dt);if(!q.ending&&q.elapsed>=eventQA.flightFor(q)-1e-8)eventQA.tap(q)}assert(q.cleared);assert.equal(q.eventMask,15);assert.equal(q.eventBonus,87);assert.equal(q.coins,1206);assert.equal(q.score,139400);
}
assert.match(ui,/makeGame\(Math.floor\(Math.random\(\)\*4294967296\),true\)/);assert.match(html,/id="eventResult"/);console.log('PASS altitude events: 8 seeded variants, no overlap or duplicate rewards, five full clears with unchanged score');

 // v0.18.5: deterministic world-anchored scenery.
const sceneryQA=new Function(game+effects+';return {SPACE_LANDMARKS,DEEP_STARS,spaceLandmarkPose,spaceStarPose,drawDeepSpace,cameraFrame,flight}')();
assert.equal(sceneryQA.SPACE_LANDMARKS.length,13);assert.equal(sceneryQA.DEEP_STARS.length,360);
const visibleScenery=new Set();
for(const [w,h] of [[320,480],[390,844],[673,841],[876,555]])for(const o of sceneryQA.SPACE_LANDMARKS){
 const f=sceneryQA.cameraFrame(o.alt,sceneryQA.flight(o.alt)/2,h,w),p=sceneryQA.spaceLandmarkPose(o,f,w,h);assert(Number.isFinite(p.y)&&p.r>0&&p.x>=0&&p.x<=w);
 if(p.y+p.r*1.5>=h*.22&&p.y-p.r*1.5<=h)visibleScenery.add(o.kind);
 const a=sceneryQA.cameraFrame(o.alt*1.1,sceneryQA.flight(o.alt*1.1)*.3,h,w),b=sceneryQA.cameraFrame(o.alt*1.1,sceneryQA.flight(o.alt*1.1)*.7,h,w);assert(Math.abs(sceneryQA.spaceLandmarkPose(o,a,w,h).y-sceneryQA.spaceLandmarkPose(o,b,w,h).y)<1e-6);
 let saves=0,restores=0,ops=0;const q=new Proxy({},{get(o,k){if(k==='createLinearGradient')return ()=>({addColorStop(){}});return (...args)=>{if(k==='save')saves++;if(k==='restore')restores++;for(const x of args)if(typeof x==='number')assert(Number.isFinite(x));ops++}},set(){return true}});sceneryQA.drawDeepSpace(q,w,h,f,h*.22);assert.equal(saves,restores);assert(ops<2000);
 for(const s of sceneryQA.DEEP_STARS.slice(0,3))assert(Math.abs(sceneryQA.spaceStarPose(s,a,w,h).y-sceneryQA.spaceStarPose(s,b,w,h).y)<1e-6);
}
assert.equal(visibleScenery.size,11);
console.log('PASS world-anchored scenery, 13 landmarks, 360 fixed stars, four viewports, finite and bounded canvas operations');

// v0.18.6: shop inventory and preview isolation.
const shopQA=new Function(game+effects+';return {COSMETICS,cosmeticState,cosmeticAction,cosmeticPreviewEquip,cosmeticPreviewFrame,cosmeticDraw}')();
assert.equal(shopQA.COSMETICS.length,16);
const shopWallet={coins:10000,...shopQA.cosmeticState({cosmeticOwned:['fire','gold'],cosmeticEquip:{trail:'fire',aura:'gold'}})};
const shopBefore=JSON.stringify(shopWallet);
for(const item of shopQA.COSMETICS){const equip=shopQA.cosmeticPreviewEquip(shopWallet,item.id,true);assert.equal(equip[item.kind],item.id)}
for(const trail of shopQA.COSMETICS.filter(x=>x.kind==='trail'))for(const aura of shopQA.COSMETICS.filter(x=>x.kind==='aura'))for(const superItem of shopQA.COSMETICS.filter(x=>x.kind==='super'))for(const quiet of [false,true])for(const time of [0,250,600,1000,2399]){
 const f=shopQA.cosmeticPreviewFrame(time,quiet),equip={trail:trail.id,aura:aura.id,super:superItem.id};
 let saves=0,restores=0,ops=0;const q=new Proxy({canvas:{width:280,height:240}},{get(o,k){if(k==='canvas')return o.canvas;return (...args)=>{ops++;if(k==='save')saves++;if(k==='restore')restores++;for(const a of args)if(typeof a==='number')assert(Number.isFinite(a))}},set(){return true}});shopQA.cosmeticDraw(q,equip,140,f.foot,.96,f.clock,f.u,f.age,f.superJump,0,quiet);assert.equal(saves,restores);assert(ops<1200);
}
assert.equal(JSON.stringify(shopWallet),shopBefore);assert.deepEqual(shopQA.cosmeticPreviewEquip(shopWallet,'confetti',false),{trail:'confetti'});assert.equal(shopQA.cosmeticPreviewEquip(shopWallet,'confetti',true).aura,'gold');assert.equal(shopQA.cosmeticState({cosmeticOwned:['fire','gold'],cosmeticEquip:{trail:'fire',aura:'gold'}}).cosmeticEquip.trail,'fire');
console.log('PASS sixteen shop items, 1440 combined preview frames, no wallet mutation and legacy saves');

 // v0.18.7: distinct character prop reactions; student retains existing specialized effects.
const comicQA=new Function(game+effects+';return {COMIC_PROPS,COMIC_STORIES,COMIC_EXTRAS,CHAR_NAMES,comicReactionState,drawComicReaction,makeGame}')();
assert.equal(comicQA.COMIC_PROPS.length,comicQA.CHAR_NAMES.length);assert.equal(comicQA.COMIC_PROPS[5],null);
const propSignatures=new Set();
for(const [id,p] of comicQA.COMIC_PROPS.entries()){
 if(!p)continue;assert.equal(p.rows.length,8);assert(p.rows.every(r=>/^[.123]{8}$/.test(r)));propSignatures.add(p.rows.join(''));
 for(const flip of [false,true])for(const mode of ['miss','super','cheer','fall']){
  const g=Object.assign(comicQA.makeGame(),{height:500,impacts:(3-id%3)%3,last:mode==='miss'?'miss':'perfect',combo:5,superJump:mode==='super'});
  const age=mode==='miss'?210:mode==='cheer'?700:250,u=mode==='super'?.3:mode==='fall'?.8:.5,flying=mode==='super'||mode==='fall',frame={u};assert.equal(comicQA.comicReactionState(g,age,frame,id,flying),mode);
  let calls=[],saved=0,restored=0;const q={canvas:{width:390,height:844},save(){saved++},restore(){restored++},fillRect(...args){calls.push(args)}};const before=JSON.stringify(g);
  comicQA.drawComicReaction(q,195,430,1,g,age,frame,id,180,false,'',flying,flip);assert(calls.length>0&&calls.length<=128);assert.equal(saved,restored);assert(calls.every(([x,y,w,h])=>x>=0&&x+w<=390&&y>=180&&y+h<=844));assert.equal(JSON.stringify(g),before);
  calls=[];comicQA.drawComicReaction(q,195,430,1,g,age,frame,id,180,true,'',flying,flip);assert.equal(calls.length,0);comicQA.drawComicReaction(q,195,205,1,g,age,frame,id,180,false,'',flying,flip);assert.equal(calls.length,0);
 }
}
assert.equal(propSignatures.size,11);console.log('PASS 11 distinct character prop stories, 88 reaction frames, HUD safety, no state mutation, reduced motion');

 // v0.18.8: daily missions and automatic settlement.
const dailyQA=new Function(game+';return {dailyOrdinal,dailyMissions,dailyState,syncDaily,dailyRecord,makeGame}')();
const dailyCombos=new Set();
for(let i=0;i<365;i++){
 const key=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10),tasks=dailyQA.dailyMissions(key);assert(tasks.length===5||tasks.length===6);dailyCombos.add(tasks.slice(0,3).map(m=>m.id).join(','));
 const d={coins:0,daily:dailyQA.dailyState(null,key)},run=Object.assign(dailyQA.makeGame(),{settled:true,perfectCount:100,superCount:10,coins:300,eventWins:4,gateIndex:5,maxCombo:40,maxPerfectStreak:40,flawlessPeak:100000});
 const pair=tasks[3]?.pair||[0,1];assert.equal(dailyQA.dailyRecord(d,run,100000,pair,key),tasks.some(m=>m.id==='pair')?390:240);assert.equal(dailyQA.dailyRecord(d,run,100000,pair,key),0);
 assert.equal(dailyQA.dailyRecord(d,{...run,dailyRecorded:false},100000,pair,key),0);const before=JSON.stringify(d.daily);dailyQA.syncDaily(d,'2020-01-01');assert.equal(JSON.stringify(d.daily),before);assert.equal(dailyQA.dailyRecord(d,{...run,dailyRecorded:false},100000,pair,'2020-01-01'),0);
 const next=new Date(Date.UTC(2027,0,2+i)).toISOString().slice(0,10);dailyQA.syncDaily(d,next);assert.equal(d.daily.day,next);assert(d.daily.progress.every(n=>n===0));assert.equal(d.daily.paid,0);assert.equal(d.daily.allPaid,false);
 const pending=dailyQA.makeGame();assert.equal(dailyQA.dailyRecord(d,pending,100000,pair,next),0);
}
assert.equal(dailyCombos.size,27);assert.equal(dailyQA.dailyOrdinal('2027-02-30'),null);
console.log('PASS 365 daily rotations, all 27 combinations, reward caps, date rollover, rollback and duplicate settlement');

// Required final home art: deliberately fail until the approved PNG is packaged.
const ensembleArt=readFileSync(new URL('./app/src/main/assets/home-ensemble-v190.png',import.meta.url));assert.equal(ensembleArt.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(ensembleArt.readUInt32BE(16),1024);assert.equal(ensembleArt.readUInt32BE(20),1536);

 // v0.19.1: artwork is the backdrop, not a contained poster in the shrinking home stage.
assert.match(html,/id="homeBackdrop" aria-hidden="true"><div class="homePoster"><\/div>/);
assert.match(html,/\.homePoster\{position:absolute;inset:0;[^}]*background-size:cover,cover/);
assert.doesNotMatch(html,/<div id="homeStage"><div class="homePoster"/);
assert.match(html,/id="recordBtn"[^>]*>BEST SCORE <strong id="homeBestScore"/);
assert.match(ui,/\$\('recordBtn'\)\.onclick=homeRecords/);
assert.match(ui,/function homeRecords\(\)/);
assert.doesNotMatch(html,/id="homeTeam"|id="assistedHome"|id="bestCombo"/);
console.log('PASS full-bleed home artwork and minimal controls, detailed records remain available');

// Each roster entry must own a distinct joke; students retain their atlas-only study story.
assert.equal(comicQA.COMIC_STORIES.length,comicQA.CHAR_NAMES.length);
assert.equal(new Set(comicQA.COMIC_STORIES.map(p=>p.name)).size,12);
assert.equal(comicQA.COMIC_STORIES[5].atlas,true);
for(const [id,story] of comicQA.COMIC_STORIES.entries())if(id!==5)for(const mode of ['miss','super','cheer','fall']){const spec=story[mode];assert(spec.length>=2);for(const key of [spec[0],spec[2]].filter(Boolean))assert(key==='prop'||comicQA.COMIC_EXTRAS[key]);}
for(const prop of Object.values(comicQA.COMIC_EXTRAS))assert(prop.rows.length===8&&prop.rows.every(r=>/^[.123]{8}$/.test(r)));
assert.match(game,/Boss-only frames retain the wig-loss, retrieval and recovery sequence/);
console.log('PASS distinct comedy stories for all 12 characters; boss wig and student atlas retained');


assert.match(html,/id="splash"/);
assert.match(html,/id="splashRetry"/);
assert.match(html,/src="jump-up-splash\.webp"/);
assert.doesNotMatch(html,/studioIntro|studio-logo\.webp|data-stage="studio"/);
assert.doesNotMatch(ui,/introTimer|dataset\.stage='studio'/);
const splashArt=readFileSync(new URL("./app/src/main/assets/jump-up-splash.webp",import.meta.url));assert.equal(splashArt.toString("ascii",0,4),"RIFF");assert.equal(splashArt.toString("ascii",8,12),"WEBP");
assert.match(html,/class="splashTrack"/);
assert.match(read('./app/src/main/AndroidManifest.xml'),/@style\/JumpUpTheme/);
assert.match(read('./app/src/main/res/values-v31/styles.xml'),/windowSplashScreenAnimatedIcon/);
assert.match(read('./app/src/main/res/values/styles.xml'),/#101333/);
const splashHarness=new Function(ui.slice(ui.indexOf('function bootSplash(){'))+ `
 const nodes=new Map(),timers=new Map(),attempts=[];let now=0,seq=0;
 function $(id){if(!nodes.has(id)){const classes=new Set();nodes.set(id,{dataset:{},attrs:{},disabled:false,textContent:'',classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},setAttribute(k,v){this.attrs[k]=v}})}return nodes.get(id)}
 const performance={now:()=>now};
 function setTimeout(fn,ms){const id=++seq;timers.set(id,{fn,at:now+ms});return id}
 function clearTimeout(id){timers.delete(id)}
 function loadArt(){return {then(resolve,reject){attempts.push({resolve,reject})}}}
 function advance(ms){const end=now+ms;while(true){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);now=next[1].at;next[1].fn()}now=end}
 return {bootSplash,$,attempts,advance}
`)();
const sh=splashHarness;
sh.bootSplash();assert(sh.$('homeTeamBtn').disabled&&sh.$('homeDailyBtn').disabled);assert(sh.$('play').disabled);assert(!sh.$('splash').classList.contains('hidden'));
sh.attempts[0].resolve(true);sh.advance(599);assert(!sh.$('splash').classList.contains('hidden'));sh.advance(1);assert(!sh.$('homeTeamBtn').disabled&&!sh.$('homeDailyBtn').disabled);assert(sh.$('splash').classList.contains('hidden'));assert(!sh.$('play').disabled);
sh.bootSplash();sh.attempts[1].resolve(false);assert.equal(sh.$('splash').dataset.error,'true');assert(!sh.$('splashRetry').classList.contains('hidden'));
sh.bootSplash();sh.advance(12000);assert.equal(sh.$('splash').dataset.error,'true');sh.attempts[2].resolve(true);assert(sh.$('play').disabled);
sh.bootSplash();sh.attempts[3].resolve(true);sh.advance(600);assert(sh.$('splash').classList.contains('hidden'));assert(!sh.$('play').disabled);
console.log('PASS: branded splash, load gating, minimum display, asset failure, timeout and retry');

assert.doesNotMatch(html,/\.homePoster\{right:39%/);
assert.match(html,/@media\(min-aspect-ratio:4\/5\)/);
assert.match(html,/\.homePoster\{background-image:url\('jump-up-wide\.webp'\);background-size:cover;background-position:center center\}/);
assert.doesNotMatch(html,/#homeBackdrop::before\{|\.homePoster\{[^}]*mask-image/);
// Home CSS, splash CSS and picture must switch together, including portrait unfolded Fold.
// Result-page media queries are independent of the three artwork switches.
const artworkHtml=html.replace(/\/\* U01: full-page result,[\s\S]*?(?=<\/style>)/,'');
const wideQueries=[...artworkHtml.matchAll(/min-aspect-ratio:(\d+)\/(\d+)/g)];
assert.equal(wideQueries.length,3);
for(const [,w,h] of wideQueries){
 for(const [vw,vh,wide] of [[360,800,false],[412,915,false],[690,800,true],[800,800,true],[1024,768,true],[400,500,true],[399,500,false]]){
  assert.equal(vw*Number(h)>=vh*Number(w),wide,`wide artwork at ${vw}x${vh}`);
 }
}
assert.match(html,/#home \.homeBottom\{align-self:center;margin:0 auto/);
assert.match(html,/\.splashArtwork img\{[^}]*object-fit:cover/);
assert.match(html,/<picture class="splashArtwork"[^>]*><source media="\(min-aspect-ratio:4\/5\)" srcset="jump-up-wide\.webp"><img src="jump-up-splash\.webp"/);
assert.doesNotMatch(html,/\.splashArtwork\{[^}]*grid-column|\.splashArtwork img\{[^}]*object-fit:contain/);
const wideArt=readFileSync(new URL('./app/src/main/assets/jump-up-wide.webp',import.meta.url));
assert.equal(wideArt.toString('ascii',0,4),'RIFF');assert.equal(wideArt.toString('ascii',8,12),'WEBP');
assert.equal(wideArt.toString('ascii',12,16),'VP8 ');
assert.equal(wideArt.toString('hex',23,26),'9d012a');
const wideW=wideArt.readUInt16LE(26)&0x3fff,wideH=wideArt.readUInt16LE(28)&0x3fff;
assert(wideW>=1200&&wideH>=900&&wideW*3===wideH*4,'wide art must be an original high-resolution 4:3 asset');
assert.match(read('./app/src/main/res/values-v31/styles.xml'),/@drawable\/splash_blank/);
assert.match(read('./app/src/main/res/drawable/splash_blank.xml'),/@android:color\/transparent/);
assert.match(read('./app/src/main/java/com/factory/jumpup/MainActivity.java'),/0xFF101333/);
console.log('PASS: wide home and splash use original 4:3 artwork with centered controls and portrait fallback');

// Late gates: GOOD preserves earned progress, but not the PERFECT streak.
const lateGateQA=new Function(game+';return {makeGame,makePracticeGame,impact,tap,flightFor,windowFor,gateCeiling,BREAKTHROUGHS,gateKeepsGood}')();
for(const [i,b] of lateGateQA.BREAKTHROUGHS.entries()){
 const start=()=>Object.assign(lateGateQA.makeGame(42),{gateIndex:i,height:lateGateQA.gateCeiling(b)});
 const hit=(g,q)=>{const w=lateGateQA.windowFor(g);g.elapsed=lateGateQA.flightFor(g)+(q==='perfect'?0:q==='good'?(w.good+w.perfect)/2:-w.good-.01);assert.equal(lateGateQA.tap(g),q)};
 const g=start();hit(g,'perfect');hit(g,'perfect');const coins=g.coins;hit(g,'good');assert.equal(g.gateProgress,i>=2?2:0);assert.equal(g.perfectStreak,0);assert.equal(g.gateBest[i],2);assert.equal(g.coins,coins+1);assert.equal(g.gateIndex,i);assert.equal(g.gateAttempt,3);
 while(g.gateIndex===i)hit(g,'perfect');assert.equal(g.gateIndex,i+1);assert.equal(g.gateProgress,0);assert.equal(g.gateBest[i],b.required);assert(g.coins>=50);assert.equal(g.lives,3);
 const miss=start();hit(miss,'perfect');hit(miss,'miss');assert.equal(miss.gateProgress,0);assert.equal(miss.gateAttempt,0);assert.equal(miss.lives,2);
 const p=lateGateQA.makePracticeGame(i);hit(p,'perfect');hit(p,'good');assert.equal(p.gateProgress,i>=2?1:0);while(!p.done)hit(p,'perfect');assert.equal(p.coins,0);assert.equal(p.score,0);
}
assert.match(ui,/GOOD · 진행 유지/);assert.match(ui,/달 이후 관문은 PERFECT를 누적/);console.log('PASS late gate progress, early reset, MISS reset, rewards, streaks and practice');

 // Bonus mission visuals: all eight motifs, all twelve props, bounded pixels and no state mutation.
const bonusFXQA=new Function(game+effects+';return {boardHalf,makeGame,makePracticeGame,altitudeEventFor,bonusEventVisual,drawBonusEventFX,drawBonusComic,BONUS_MOTIFS,gateCeiling,BREAKTHROUGHS}')();
assert.equal(new Set(bonusFXQA.BONUS_MOTIFS.map(x=>x.join(''))).size,8);
for(let band=0;band<4;band++)for(const variant of [0,1]){
 const seed=Array.from({length:64},(_,i)=>i).find(i=>Number(Boolean(bonusFXQA.altitudeEventFor(bonusFXQA.makeGame(i),band).mode))===variant);
 const g=Object.assign(bonusFXQA.makeGame(seed,true),{eventIndex:band,gateIndex:band+1,height:[1000,1e6,1e9,1e13][band]});
 assert.equal(bonusFXQA.bonusEventVisual(g),band*2+variant);
 const before=JSON.stringify(g);
 for(const [w,h] of [[320,480],[390,844],[673,841],[876,555]]){
  const top=180;let calls=[],save=0,restore=0;
  const q={canvas:{width:w,height:h},save(){save++},restore(){restore++},fillRect(...a){calls.push(a)}};
  for(const clock of [0,450,1700]){calls=[];bonusFXQA.drawBonusEventFX(q,g,w,h,clock,top,false);assert(calls.length>0&&calls.length<=256);assert(calls.every(([x,y,ww,hh])=>x>=3&&y>=top+4&&x+ww<=w-3&&y+hh<=h-3))}
  for(let id=0;id<12;id++)for(const flip of [false,true]){calls=[];bonusFXQA.drawBonusComic(q,g,{u:.49},w/2,Math.min(h-20,400),1,id,flip,top,false);assert(calls.length>0&&calls.length<=64);assert(calls.every(([x,y,ww,hh])=>x>=3&&y>=top+4&&x+ww<=w-3&&y+hh<=h-3))}
  // Match the two deck positions used by draw(), including the full prop arc.
  for(const scale of [.9,1.23])for(const flip of [false,true]){
   const dx=Math.min(bonusFXQA.boardHalf(w)-12,w/2-52*scale-3);
   const center=Math.round(w/2)+(flip?dx:-dx);
   for(let id=0;id<12;id++)for(const u of [.34,.49,.64]){
    calls=[];
    bonusFXQA.drawBonusComic(q,g,{u},center,400,scale,id,flip,top,false);
    assert(calls.length>0&&calls.length<=64,'missing bonus prop '+[w,scale,flip,id,u]);
    assert(calls.every(([x,y,ww,hh])=>x>=3&&x+ww<=w-3&&y>=top+4&&y+hh<=h-3));
    const outward=(calls[0][0]>center)===flip;
    assert.equal(outward,w>=673);
   }
  }
  calls=[];bonusFXQA.drawBonusEventFX(q,g,w,h,500,top,true);bonusFXQA.drawBonusComic(q,g,{u:.49},w/2,400,1,0,false,top,true);bonusFXQA.drawBonusComic(q,g,{u:.49},w/2,top+10,1,0,false,top,false);bonusFXQA.drawBonusEventFX(q,g,w,top+50,500,top,false);assert.equal(calls.length,0);assert.equal(save,restore);
 }
 assert.equal(JSON.stringify(g),before);
 for(const patch of [{done:true},{ending:true},{eventIndex:-1},{eventsEnabled:false},{practiceGate:band},{height:bonusFXQA.gateCeiling(bonusFXQA.BREAKTHROUGHS[band+1])}])assert.equal(bonusFXQA.bonusEventVisual({...g,...patch}),-1);
}
assert.match(ui,/state==='play'&&gate.ready===0\)drawBonusEventFX/);assert.match(ui,/state==='play'&&f&&gate.ready===0\)drawBonusComic/);console.log('PASS bonus visuals: eight distinct motifs, twelve character props, four layouts, HUD bounds and reduced motion');

// Premium comic collection: earned coins only, permanent ownership and preview isolation.
assert.equal(shopQA.COSMETICS.reduce((n,i)=>n+i.cost,0),18100);
assert.equal(new Set(shopQA.COSMETICS.map(i=>i.id)).size,16);
for(const [id,cost,kind] of [['paperstorm',1800,'trail'],['duckfleet',2400,'aura'],['potburst',3200,'super'],['bubble',150,'trail'],['orbit',650,'aura'],['popcorn',2200,'super']]){
 const wallet={coins:cost-1,...shopQA.cosmeticState({cosmeticOwned:['fire'],cosmeticEquip:{trail:'fire'}})};
 const original=JSON.stringify(wallet);assert.equal(shopQA.cosmeticAction(wallet,id),'poor');assert.equal(JSON.stringify(wallet),original);
 assert.equal(shopQA.cosmeticPreviewEquip(wallet,id,false)[kind],id);assert.equal(JSON.stringify(wallet),original);
 wallet.coins=cost;assert.equal(shopQA.cosmeticAction(wallet,id),'bought');assert.equal(wallet.coins,0);assert.equal(wallet.cosmeticEquip[kind],id);
 const restored=shopQA.cosmeticState(wallet);assert(restored.cosmeticOwned.includes('fire'));assert(restored.cosmeticOwned.includes(id));assert.equal(restored.cosmeticEquip[kind],id);
 assert.equal(shopQA.cosmeticAction(wallet,id),'off');assert.equal(shopQA.cosmeticAction(wallet,id),'on');assert.equal(wallet.coins,0);
 let pixels=0,saves=0,restores=0;const q=new Proxy({canvas:{width:280,height:240}},{get(o,k){if(k==='canvas')return o.canvas;return (...a)=>{if(k==='fillRect')pixels++;if(k==='save')saves++;if(k==='restore')restores++;for(const x of a)if(typeof x==='number')assert(Number.isFinite(x))}},set(){return true}});
 shopQA.cosmeticDraw(q,{[kind]:id},140,150,1,1000,.3,220,true,0,false);assert(pixels>0);assert.equal(saves,restores);
}
assert.match(ui,/수집 '\+data\.cosmeticOwned\.length/);console.log('PASS premium comic collection: prices, no duplicate charge, legacy ownership, three rendered effects');

// Daily bonus tasks append after legacy base and pair slots, preserving same-day saves.
const dailyBonusNames=new Set();
for(let i=0;i<365;i++){
 const key=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10),tasks=dailyQA.dailyMissions(key),bonus=tasks.at(-2),index=tasks.length-2;
 assert(bonus.bonus);dailyBonusNames.add(bonus.id);
 const old={day:key,progress:tasks.slice(0,index).map(m=>m.target),paid:(1<<index)-1,allPaid:true};
 const d={coins:0,daily:dailyQA.dailyState(old,key)};
 assert.deepEqual(d.daily.progress.slice(0,index),old.progress);assert.equal(d.daily.progress[index],0);assert.equal(d.daily.paid,old.paid);assert(d.daily.allPaid);
 // Isolate the legacy bonus test from the independently verified starter reward.
 d.daily.progress[index+1]=tasks[index+1].target;d.daily.paid|=1<<(index+1);
 const run=patch=>Object.assign(dailyQA.makeGame(),{settled:true,...patch});
 const award=(patch,best=0)=>dailyQA.dailyRecord(d,run(patch),0,[0,1],key,best);
 if(bonus.id==='landings'){assert.equal(award({jumps:60}),0);assert.equal(d.daily.progress[index],60);assert.equal(award({jumps:40}),bonus.reward)}
 else if(bonus.id==='record'){assert.equal(award({score:200},0),0);assert.equal(award({score:100},100),0);assert.equal(award({score:200,continued:true},100),0);assert.equal(award({score:200},100),bonus.reward)}
 else {assert.equal(award({cleared:true,continued:true}),0);assert.equal(award({cleared:true}),bonus.reward)}
 assert.equal(award({jumps:100,score:1000,cleared:true},100),0);assert.equal(d.coins,bonus.reward);assert.equal(d.daily.paid,(1<<tasks.length)-1);
}
assert.equal(dailyBonusNames.size,3);assert.match(ui,/group\('추가 도전'/);console.log('PASS daily bonus tasks: 365 days, legacy slots, three objectives, no duplicate rewards or assisted record claims');

// Full-screen menu CSS and native test-only banner allowlist.
assert.match(html,/id="menuPage" aria-labelledby="pageTitle"/);assert.match(html,/#pageBody\{[^}]*overflow-y:auto/);assert.match(html,/#pageBack\{[^}]*min-height:44px/);assert.match(html,/\.shopList\{display:grid/);
assert.match(ui,/function menuPage\(/);assert.match(ui,/shopItem!==i\.id/);assert.equal((ui.match(/modal\('/g)||[]).length,1);
const previewSuper=new Function(game+effects+';return cosmeticPreviewFrame')();assert(previewSuper(1150,false,true).superJump);assert(!previewSuper(1150,false,false).superJump);assert(previewSuper(0,true,true).superJump);
const adSource=read('./app/src/adtest/java/com/factory/jumpup/RewardAds.java');const menuAllow=adSource.match(/private boolean menu\(\) \{[^\n]+/)[0];for(const name of ['home','result','menuPage','select'])assert(menuAllow.includes('"'+name+'".equals(screen)'));for(const name of ['hud','modal'])assert(!menuAllow.includes('"'+name+'".equals(screen)'));assert.match(adSource,/footer.setPadding\(0,dp\(24\)/);assert.match(adSource,/menu\(\) && !keyboard && room\(\)/);assert.match(adSource,/"result".equals\(screen\)/);assert.doesNotMatch(read('./app/src/adfree/java/com/factory/jumpup/RewardAds.java'),/MobileAds|AdView|addJavascriptInterface/);console.log('PASS menu structure, selected shop action, frequent super preview and test-only native ad placement');

assert.match(ui,/function gameGuide\(/);assert.match(ui,/BREAKTHROUGHS\.map\(\(b,i\)/);assert.match(ui,/gateKeepsGood\(\{gateIndex:i\}\)/);assert.match(html,/\.guideJudgments\{display:grid/);assert.match(html,/\.guideGauge \.timingTrack\{[^}]*--cursor:50%/);console.log('PASS illustrated guide uses engine gate rules and accessible judgment labels');

// Layered arcade sound: real scheduler logic with bounded fake Web Audio sources.
const arcadeAudio=new Function(sound+';return {JumpAudio,MUSIC_PATTERNS,EFFECT_PATTERNS,EFFECT_NOISE}')();
for(const song of Object.values(arcadeAudio.MUSIC_PATTERNS)){assert.equal(song.lead.length,128);assert.equal(song.bass.length,32);assert.equal(song.minor.length,32)}
for(const name of ['good','perfect','super','miss','gate','clear',...Array.from({length:12},(_,i)=>'voice'+i)])assert(arcadeAudio.EFFECT_PATTERNS[name].length>=1);
let noiseStarts=0,bufferCount=0,filters=0,stops=0;const mkSource=()=>({connect(){},disconnect(){},start(){noiseStarts++},stop(){stops++}});
const layeredCtx={...fake95,currentTime:0,sampleRate:8000,createBuffer(ch,n,rate){bufferCount++;return {getChannelData(){return new Float32Array(n)}}},createBufferSource:mkSource,createBiquadFilter(){filters++;return {frequency:{value:0},Q:{value:0},connect(){},disconnect(){}}}};
const layer=new arcadeAudio.JumpAudio(()=>layeredCtx);layer.unlock();layer.setMode('home');layer.pump();assert(layer.voices.size>=5);
layer.setMode(null);layer.cue('super');assert.equal(layer.voices.size,12);assert.equal(bufferCount,1);assert.equal(noiseStarts,3);assert.equal(filters,3);
for(let i=0;i<100;i++)layer.cue('perfect');assert(layer.voices.size<=48);assert.equal(bufferCount,1);
layer.setPreferences(true,false);assert.equal(layer.voices.size,0);const mutedNoise=noiseStarts;layer.cue('super');assert.equal(noiseStarts,mutedNoise);
layer.setPreferences(true,true);layer.setMode('play');layer.pump();layer.setActive(false);assert.equal(layer.voices.size,0);assert(stops>0);assert.equal(layer.mode,null);
assert.match(ui,/audio\.cue\('gate'\)/);assert.match(ui,/g\.cleared\?'clear'/);console.log('PASS layered arcade audio: 128 steps, noise reuse, 48-voice cap, mute and lifecycle cleanup');

// Instrument wave cache and cartoon Foley coverage. Fallback remains compatible with older/mocked audio contexts.
const instrumentsQA=new Function(sound+';return {JumpAudio,INSTRUMENTS,EFFECT_PATTERNS,EFFECT_NOISE}')();
let waveCount=0,waveApplied=0;const waveCtx={...layeredCtx,currentTime:0,createPeriodicWave(real,imag){waveCount++;assert.equal(real.length,imag.length);assert.equal(imag[0],0);assert([...imag].every(Number.isFinite));return {id:waveCount}},createOscillator(){return {...fake95.createOscillator(),setPeriodicWave(){waveApplied++}}}};
const musical=new instrumentsQA.JumpAudio(()=>waveCtx);musical.unlock();
for(const name of Object.keys(instrumentsQA.INSTRUMENTS)){musical.tone('music',440,0,.2,name,.12);musical.tone('music',440,.3,.2,name,.12)}
assert.equal(waveCount,7);assert.equal(waveApplied,14);assert.equal(musical.waves.size,7);
musical.stopAll();assert.equal(musical.voices.size,0);
for(let i=0;i<12;i++){const name='voice'+i;assert(instrumentsQA.EFFECT_PATTERNS[name].length>=2);assert(instrumentsQA.EFFECT_NOISE[name].length>=1);musical.cue(name);assert(musical.voices.size>=3);assert(musical.voices.size<=48);musical.stopAll()}
assert.equal(new Set(Array.from({length:12},(_,i)=>JSON.stringify(instrumentsQA.EFFECT_PATTERNS['voice'+i]))).size,12);
assert.equal(waveCount,7);musical.setActive(false);assert.equal(musical.voices.size,0);
console.log('PASS instrument profiles, cached periodic waves, 12 unique cartoon Foley cues and voice cleanup');

// Long-form music, separate reactions, and foreground voice reserve.
const scoreQA=new Function(sound+';return {JumpAudio,audioScene,MUSIC_PATTERNS,EFFECT_PATTERNS,EFFECT_NOISE}')();
assert.equal(scoreQA.audioScene('play',false,250,true,true,true),'boss');assert.equal(scoreQA.audioScene('play',true,250,true,true,true),null);assert.equal(Object.keys(scoreQA.MUSIC_PATTERNS).length,4);
for(const song of Object.values(scoreQA.MUSIC_PATTERNS)){assert.equal(new Set(Array.from({length:4},(_,i)=>JSON.stringify(song.lead.slice(i*32,(i+1)*32)))).size,4);assert(song.lead.every(n=>Number.isInteger(n)&&n>=0&&n<=96))}
const foley=new scoreQA.JumpAudio(()=>waveCtx);foley.unlock();
for(let i=0;i<12;i++){const a='voice'+i,b='fail'+i;assert.notEqual(JSON.stringify(scoreQA.EFFECT_PATTERNS[a]),JSON.stringify(scoreQA.EFFECT_PATTERNS[b]));foley.cue(a);assert(foley.voices.size>0);foley.cue(b);assert.equal(foley.voices.size,scoreQA.EFFECT_PATTERNS[b].length+scoreQA.EFFECT_NOISE[b].length);assert([...foley.voices].every(v=>v.kind==='comic'))}
foley.setPreferences(true,false);assert.equal(foley.voices.size,0);foley.setPreferences(true,true);
for(let i=0;i<100;i++)foley.tone('music',440,0,.5,'pluck',.12);assert.equal(foley.voices.size,32);foley.cue('super');assert.equal(foley.voices.size,44);foley.cue('voice4');assert(foley.voices.size<=48);foley.setActive(false);assert.equal(foley.voices.size,0);
assert.match(ui,/audio\.cue\('fail'\+teamFor/);assert.match(ui,/renderSelect\(\);audio\.cue\('voice'\+id\)/);console.log('PASS four themes, boss scene, 24 character cues and foreground voice reserve');

// Ducking must restore the music bus and cancel old automation on stop/mute.
let canceled=0;const ramps=[];const duckParam=()=>({value:0,cancelScheduledValues(t){canceled++;ramps.push(['cancel',t])},setValueAtTime(v,t){ramps.push(['set',v,t])},linearRampToValueAtTime(v,t){ramps.push(['ramp',v,t])},exponentialRampToValueAtTime(){}});
const duckCtx={...waveCtx,currentTime:2,createGain(){return {gain:duckParam(),connect(){},disconnect(){}}}};const duckAudio=new scoreQA.JumpAudio(()=>duckCtx);duckAudio.unlock();duckAudio.cue('super');assert(duckAudio.duckUntil>2);assert(ramps.some(x=>x[0]==='ramp'&&x[1]===.065));assert(ramps.some(x=>x[0]==='ramp'&&x[1]===.13));const duckEnd=duckAudio.duckUntil;duckAudio.cue('voice4');assert(duckAudio.duckUntil>=duckEnd);duckAudio.setPreferences(false,true);assert.equal(duckAudio.musicBus.gain.value,0);assert.equal(duckAudio.duckUntil,0);duckAudio.setActive(false);assert(canceled>0);assert.equal(duckAudio.voices.size,0);
console.log('PASS audio ducking restores volume and honors mute/lifecycle');
// U02g: distinct combo accents, single cue priority, duplicate guard and OGG fallback.
{
 const qa=new Function(sound+';return {JumpAudio,landingSound,effectMix,EFFECT_PATTERNS}')();
 for(const q of ['perfect','good','miss'])for(const c of [0,4,5,6,10,15,20,21,35])for(const boosted of [false,true])for(const charged of [false,true]){
  const expected=q==='perfect'&&boosted?'super':q==='perfect'&&charged?'charge':q!=='miss'&&c>=5&&c%5===0?'combo'+Math.min(15,c)+q:q;
  const name=qa.landingSound(q,c,boosted,charged);assert.equal(name,expected);assert(qa.EFFECT_PATTERNS[name].length>0);
  const mix=qa.effectMix(name);assert(mix.level>0&&mix.level<=1&&mix.file>0&&mix.file<=.65);
 }
 let starts=0;
 const ctx={...fake95,currentTime:0,createOscillator(){return {...fake95.createOscillator(),start(){starts++}}}};
 const a=new qa.JumpAudio(()=>ctx);a.unlock();a.cue('combo5perfect');assert.equal(starts,4);
 a.cue('combo5perfect');ctx.currentTime=.05;a.cue('combo5perfect');assert.equal(starts,4);
 ctx.currentTime=.1;a.cue('combo5perfect');assert.equal(starts,8);
 a.cue('combo5perfect',true);assert.equal(starts,12);
 a.setPreferences(true,false);assert.equal(a.voices.size,0);assert.equal(a.lastCue.size,0);
 a.setPreferences(true,true);a.cue('combo5perfect');assert.equal(starts,16);a.stopAll();assert.equal(a.lastCue.size,0);
 const src=ui.slice(ui.indexOf('function feedback(q)'),ui.indexOf('function refresh('));
 const cues=new Function('landingSound','const g={gateNotice:"",eventNotice:"",superJump:false,combo:5,done:false,turn:0},data={haptic:false,team:0},audioForeground=true,document={hidden:false},navigator={},audio={cue:n=>calls.push(n)},calls=[],teamFor=()=>[0,1],superVisualState=()=>"",reducedMotion=()=>false;'+src+';return (patch,q)=>{Object.assign(g,{gateNotice:"",eventNotice:"",superJump:false},patch);calls.length=0;feedback(q);return calls.slice()}')(qa.landingSound);
 for(const [patch,q,expected] of [[{},'perfect',['combo5perfect']],[{gateNotice:'성공!'},'perfect',['gate']],[{eventNotice:'성공!',superJump:true},'perfect',['claim']],[{superJump:true},'perfect',['super','voice0']],[{},'miss',['miss','fail1']]])assert.deepEqual(cues(patch,q),expected);
}
console.log('PASS U02g combo accents, cue priority, duplicate guard, fallback and mute lifecycle');


// Packaged OGG playback: explicit manifest, offline-only paths, bounded voices, fallback and lifecycle.
const packQA=new Function(sound+';return {JumpAudio}')();
const mediaLog=[];const mediaFactory=path=>{const el={path,played:0,paused:0,removed:0,play(){this.played++;return Promise.resolve()},pause(){this.paused++},removeAttribute(name){if(name==='src')this.removed++},load(){}};mediaLog.push(el);return el};
const packCtx={...waveCtx,currentTime:0};const packed=new packQA.JumpAudio(()=>packCtx,mediaFactory,{music:['home','space','https://bad'],effects:['perfect','voice4','fail4']});
packed.unlock();packed.setMode('home');packed.pump();assert.equal(mediaLog.length,1);assert.equal(mediaLog[0].path,'audio/music/home.ogg');assert.equal(mediaLog[0].loop,true);assert.equal(packed.voices.size,0);
packed.pump();assert.equal(mediaLog.length,1);packed.setMode('space');assert.equal(mediaLog[0].paused,1);packed.pump();assert.equal(mediaLog[1].path,'audio/music/space.ogg');
const staleError=mediaLog[1].onerror;packed.setMode('home');packed.pump();staleError();assert.equal(packed.fileMusic.path,'audio/music/home.ogg');
mediaLog.at(-1).onerror();assert.equal(packed.fileMusic,null);packed.pump();assert(packed.voices.size>0);
packed.cue('perfect');assert.equal(mediaLog.at(-1).path,'audio/effects/perfect.ogg');const count=packed.voices.size;mediaLog.at(-1).onerror();assert(packed.voices.size>count);
packed.cue('voice4');const oldComic=mediaLog.at(-1);packed.cue('fail4');assert.equal(oldComic.paused,1);assert.equal(packed.fileEffects.size,1);
packed.setPreferences(true,false);assert.equal(packed.fileEffects.size,0);assert.equal(packed.filePath('music','https://bad'),null);
packed.setActive(false);assert.equal(packed.fileMusic,null);assert.equal(packed.voices.size,0);
console.log('PASS packaged local music/effects, stale error protection, fallback, mute and lifecycle');


 // Neighborhood artwork must be present in the release tree; keep rooftop fallback for runtime decode errors.
const lot=readFileSync(new URL('./app/src/main/assets/neighborhood-lot-v200.webp',import.meta.url));
assert.equal(lot.toString('ascii',0,4),'RIFF');assert.equal(lot.toString('ascii',8,12),'WEBP');
assert.equal(createHash('sha256').update(lot).digest('hex'),'92c81f5a2b008acb71eec346ac63e4b23b56e54e15d7b63f526e80208e485389');
for(const mode of ['valid','missing','wrong-size']){
 class FakeImage {
  set src(name){
   const lot=name==='neighborhood-lot-v200.webp';
   const dims=lot?(mode==='wrong-size'?[480,640]:[960,1280]):name==='sky-v060.png'?[960,854]:name==='clouds-v070.png'?[768,512]:name==='sky-objects-v083.png'?[576,576]:name==='rooftop-v040.png'?[480,854]:[1536,1152];
   [this.naturalWidth,this.naturalHeight]=dims;
   queueMicrotask(()=>lot&&mode==='missing'?this.onerror():this.onload());
  }
 }
 const scene=new Function('Image',game+';return {loadArt,art}') (FakeImage);
 assert.equal(await scene.loadArt(),true);assert.equal(scene.art.atlas.length,12);
 assert.equal(Boolean(scene.art.ground),mode==='valid');assert(scene.art.roof);
}
assert.match(effects,/art\.ground\|\|art\.roof/);
console.log('PASS neighborhood lot identity, optional runtime decode, twelve-character atlas and rooftop fallback');


 // The three optional far-field backdrops are mandatory reviewed assets for release.
const sceneryHashes={
 'stratosphere-v200.webp':'e1da1b3d6bb2b0a27739de30f0992670bd93884722f71396f60ff42fdbdc2e22',
 'earth-orbit-v200.webp':'aa72539f38812b39fa038c16f10bc6573159ed52f4b8320b2056b3f3c8ec8372',
 'deep-nebula-v200.webp':'3f7c4633c412a00df10d800d3476502b8affebee77ae41f29b4ba67c57783344'
};
for(const [name,hash] of Object.entries(sceneryHashes)){
 const b=readFileSync(new URL('./app/src/main/assets/'+name,import.meta.url));
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(b).digest('hex'),hash);
}
const farQA=new Function(game+effects+';return {sceneryWeights,drawFarScenery,cameraFrame,flight,art,worldHeight}')();
for(const h of [360,844,1080])for(const w of [180,390,700]){
 for(const m of [0,3000,12000,50000,150000,1e6,4e6,1e12,1e15]){
  const duration=farQA.flight(m||3),up=farQA.cameraFrame(m||3,duration*.25,h,w),down=farQA.cameraFrame(m||3,duration*.75,h,w);
  const a=farQA.sceneryWeights(up,h),b=farQA.sceneryWeights(down,h);
  for(const k of ['strato','orbit','nebula']){assert(a[k]>=0&&a[k]<=1);assert(Math.abs(a[k]-b[k])<1e-9);}
  for(const present of [false,true]){
   farQA.art.scenery=present?Object.fromEntries(['strato','orbit','nebula'].map(k=>[k,{naturalWidth:512,naturalHeight:1024}])):{};
   let depth=0,calls=0;const q={save(){depth++},restore(){depth--},drawImage(img,...args){calls++;assert(args.every(Number.isFinite));assert(args[2]>0&&args[3]>0&&args[6]>0&&args[7]>0);}};
   farQA.drawFarScenery(q,w,h,up);assert.equal(depth,0);assert(calls<=3);if(!present)assert.equal(calls,0);
  }
 }
}
for(const [alt,key] of [[10000,'strato'],[100000,'orbit'],[1e8,'nebula']]){
 const h=844,frame={boardBase:h*.5,offset:farQA.worldHeight(alt,h)};assert(farQA.sceneryWeights(frame,h)[key]>.7);
}
console.log('PASS far-field backdrop hashes, deterministic ascent/descent, altitude coverage, draw budget and missing-art fallback');
// U02d: panorama edge continuity and gate feedback remain cosmetic and bounded.
{
 const qa=new Function(game+effects+';return {panoramaVisibility,gatePassPose,drawGatePassFX,BREAKTHROUGHS,makeGame}')();
 for(const h of [300,640,844]){
  const height=2.15*h;
  assert.equal(qa.panoramaVisibility(-height,height,h),0);
  assert.equal(qa.panoramaVisibility(h,height,h),0);
  let last=0;
  for(let i=0;i<=500;i++){const y=-height+(height+h)*i/500,v=qa.panoramaVisibility(y,height,h);assert(v>=0&&v<=1&&Math.abs(v-last)<.04);last=v}
 }
 const colors=new Set();
 for(let i=0;i<qa.BREAKTHROUGHS.length;i++){
  const g=qa.makeGame();g.gateIndex=i+1;g.last='perfect';g.gateNotice=qa.BREAKTHROUGHS[i].name+' 성공! +50 코인';
  colors.add(qa.gatePassPose(g,0).color);
  const before=JSON.stringify(g);
  for(const [w,h] of [[180,360],[390,844],[720,840],[876,555]])for(const age of [-1,0,100,425,849,850])for(const quiet of [false,true]){
   let ops=0,depth=0;
   const q=new Proxy({},{get(o,k){return (...args)=>{ops++;if(k==='save')depth++;if(k==='restore')depth--;if(k==='rect')assert.deepEqual(args,[0,100,w,h-100]);assert(args.every(x=>typeof x!=='number'||Number.isFinite(x)))}},set(o,k,v){if(k==='globalAlpha')assert(v>=0&&v<=1);o[k]=v;return true}});
   qa.drawGatePassFX(q,g,w,h,age,100,quiet);
   assert.equal(depth,0);assert(ops<=30);if(quiet||age<0||age>=850)assert.equal(ops,0);
  }
  assert.equal(JSON.stringify(g),before);
  g.practiceGate=i;assert.equal(qa.gatePassPose(g,100),null);
  g.practiceGate=null;g.gateNotice='WARNING';assert.equal(qa.gatePassPose(g,100),null);
 }
 assert.equal(colors.size,5);
 assert.match(ui,/state==='play'&&gate.ready===0\)drawGatePassFX/);
}
console.log('PASS U02d panorama edge continuity, five gate accents, clipping, reduced motion and no mutation');
// U02e: boss remaining/reset status and bounded decorative hazard streaks.
{
 const qa=new Function(game+effects+';return {bossProgressCue,drawEncounterPressureFX,makeGame,gateCeiling,BREAKTHROUGHS}')();
 for(let i=0;i<5;i++){
  const b=qa.BREAKTHROUGHS[i],g=qa.makeGame();g.gateIndex=i;g.height=qa.gateCeiling(b);g.gateProgress=b.required-1;
  const p=qa.bossProgressCue(g);assert.equal(p.remaining,1);assert(p.active&&!p.reset);
  g.impacts++;g.gateProgress=0;g.last='miss';
  const next=qa.bossProgressCue(g,p);assert(next.reset);assert.equal(next.remaining,b.required);
  assert(qa.bossProgressCue(g,next).reset);g.impacts++;assert(!qa.bossProgressCue(g,next).reset);
  g.gateIndex++;g.gateNotice=b.name+' 성공!';assert(!qa.bossProgressCue(g,p).reset);
 }
 for(const kind of ['wind','meteor','normal'])for(const [w,h] of [[180,360],[390,844],[720,840],[876,555]])for(const clock of [0,100,780,1600])for(const quiet of [false,true]){
  const g=qa.makeGame(1,true);
  if(kind==='wind')g.height=qa.gateCeiling(qa.BREAKTHROUGHS[0]);
  if(kind==='meteor'){g.gateIndex=3;g.height=1.5e9;g.eventIndex=2}
  const snapshot=JSON.stringify(g);let ops=0,depth=0;
  const q=new Proxy({},{get(o,k){return (...a)=>{ops++;if(k==='save')depth++;if(k==='restore')depth--;if(k==='rect')assert.deepEqual(a,[0,100,w,h-100]);assert(a.every(x=>typeof x!=='number'||Number.isFinite(x)))}},set(o,k,v){if(k==='globalAlpha')assert(v>=0&&v<=1);return true}});
  qa.drawEncounterPressureFX(q,g,w,h,clock,100,quiet);
  assert.equal(depth,0);assert(ops<=30);assert.equal(ops>0,!quiet&&kind!=='normal');assert.equal(JSON.stringify(g),snapshot);
 }
 assert.match(ui,/state==='play'&&gate.ready===0\)drawEncounterPressureFX/);
 assert.match(ui,/bossCue\.remaining\+'회 남음'/);
}
console.log('PASS U02e encounter pressure, remaining hits, reset, clipping and reduced motion');



// Audio pack must be complete and match its provenance ledger before enabling any file.
const manifestQA=new Function(read('./app/src/main/assets/audio-pack.js')+';return JUMP_AUDIO_PACK')();
const audioFiles=[];for(const kind of ['music','effects']){assert(Array.isArray(manifestQA[kind]));assert.equal(new Set(manifestQA[kind]).size,manifestQA[kind].length);for(const name of manifestQA[kind]){assert.match(name,/^[a-z0-9]+$/);audioFiles.push('audio/'+kind+'/'+name+'.ogg')}}
if(audioFiles.length){const ledger=JSON.parse(read('./app/src/main/assets/AUDIO-ASSET-LEDGER.json'));assert(ledger.source);assert.deepEqual(Object.keys(ledger.files).sort(),audioFiles.slice().sort());for(const p of audioFiles){const b=readFileSync(new URL('./app/src/main/assets/'+p,import.meta.url));assert.equal(b.toString('ascii',0,4),'OggS');assert(b.length>512);assert.equal(createHash('sha256').update(b).digest('hex'),ledger.files[p])}}
console.log('PASS enabled audio pack file signatures and provenance hashes');

 // Ground-to-sky continuity after cover crop, including Fold landscape.
const groundQA=new Function(game+effects+';return {groundLayerLayout,drawGroundLayer,art}')();
for(const [w,h] of [[360,800],[390,844],[800,600],[1100,800],[1200,900],[844,390]]){
 const p=groundQA.groundLayerLayout(h,0);
 assert.equal(p.y+p.height,h);assert(p.y+p.feather<0);
 for(const offset of [0,.49,.5,1,h*.02,h*.07,h*.2,h*.5,h,h*1.3]){
  const q=groundQA.groundLayerLayout(h,offset);
  assert(Math.abs(q.y+q.height-(h+offset))<1e-8);
  assert.equal(q.visible,q.y<h&&q.y+q.height>0);
  if(offset<=h*.07)assert(q.y+q.feather<=0);
 }
}
{
 let builds=0,draws=[],masks=[];
 const mockDoc={createElement(){builds++;return {getContext(){return {drawImage(...args){draws.push(args)},createLinearGradient(...args){masks.push(args);return {addColorStop(){}}},fillRect(){}}}}}};
 const cachedGround=new Function('document',game+effects+';return {drawGroundLayer,art}')(mockDoc);
 const target={drawImage(...args){draws.push(args)}},img={width:960,height:1280};
 cachedGround.art.ground=img;
 cachedGround.drawGroundLayer(target,img,1100,800,0);cachedGround.drawGroundLayer(target,img,1100,800,20);
 assert.equal(builds,1);assert.deepEqual(masks[0],[0,0,0,96]);assert.equal(draws[1][2],-160);assert.equal(draws[2][2],-140);
 cachedGround.drawGroundLayer(target,img,390,844,0);assert.equal(builds,2);
 cachedGround.drawGroundLayer(target,{width:480,height:854},390,844,0);assert.equal(builds,3);
}
console.log('PASS seamless ground overscan, viewport-space mask, stable world anchor and cache invalidation');

{
 const cityQA=new Function(game+effects+';return {CITY_BANDS,cityLayerPose,drawCityHorizon}')();
 for(const h of [390,600,844,1100])for(const b of cityQA.CITY_BANDS){
  assert.equal(cityQA.cityLayerPose(b,{offset:0},h).alpha,0);
  assert(cityQA.cityLayerPose(b,{offset:h*.3},h).alpha>0);
  assert.equal(cityQA.cityLayerPose(b,{offset:h*2},h).alpha,0);
  let previous=-1;for(let i=0;i<=200;i++){
   const p=cityQA.cityLayerPose(b,{offset:h*i/100},h);
   assert(p.base>=previous&&p.alpha>=0&&p.alpha<=1);previous=p.base;
  }
 }
 let depth=0,ops=0;const q={save(){depth++},restore(){depth--},fillRect(...v){assert(v.every(Number.isFinite));ops++}};
 cityQA.drawCityHorizon(q,1100,800,{offset:240});assert.equal(depth,0);assert(ops>0&&ops<1500);
 const old=ops;cityQA.drawCityHorizon(q,1100,800,{offset:1600});assert.equal(ops,old);
}
console.log('PASS world-anchored city parallax, smooth opacity and bounded drawing');

{
 const endPropsQA=new Function(game+effects+';return {END_PROP_STORIES,endPropPoses,drawEndProps}')();
 assert.equal(endPropsQA.END_PROP_STORIES.length,12);
 assert.equal(new Set(endPropsQA.END_PROP_STORIES.map(x=>x.join(','))).size,12);
 for(let v=0;v<12;v++)for(const side of [0,1])for(const quiet of [false,true])for(const [w,h] of [[360,160],[180,80],[720,320]])for(const age of [0,105,240,600,900,1200,1499]){
  const poses=endPropsQA.endPropPoses(v,side,age,w,h,quiet);
  assert(poses.length>=1&&poses.length<=3);
  for(const p of poses){assert(p.x>=0&&p.y>=0&&p.x+8*p.k<=w&&p.y+8*p.k<=h&&p.alpha>=0&&p.alpha<=1);assert.equal(p.prop.rows.length,8)}
 }
 assert.deepEqual(endPropsQA.endPropPoses(4,0,0,360,160,true),endPropsQA.endPropPoses(4,0,1499,360,160,true));
 let depth=0,ops=0;const q={save(){depth++},restore(){depth--},fillRect(...args){assert(args.every(Number.isFinite));ops++}};
 endPropsQA.drawEndProps(q,5,1,600,360,160);assert.equal(depth,0);assert(ops>0&&ops<=192);
 assert.match(ui,/drawEndProps\(q,pair\[endScene.side\]/);
}
console.log('PASS all 12 final-miss prop stories, bounds, reduced motion and draw budget');

{
 const boostQA=new Function(game+effects+';return {superBoostPose,drawSuperBoost}')();
 for(const u of [-1,.55,.8,1,NaN])assert.equal(boostQA.superBoostPose(u,100),null);
 for(let i=0;i<55;i++)for(let age=0;age<1200;age+=25){
  const p=boostQA.superBoostPose(i/100,age);assert(p.launch>=0&&p.launch<=1&&p.rise>=0&&p.rise<=1&&p.length>=22&&p.length<=94);
 }
 let calls=[];const q=new Proxy({},{get(o,k){return (...args)=>calls.push([k,...args])},set(){return true}});
 boostQA.drawSuperBoost(q,390,800,195,350,1,.1,100,180,true);assert.equal(calls.length,0);
 boostQA.drawSuperBoost(q,390,800,195,350,1,.6,100,180,false);assert.equal(calls.length,0);
 boostQA.drawSuperBoost(q,390,800,195,350,1,.1,100,180,false);
 assert(calls.some(x=>x[0]==='rect'&&x[2]===180));assert(calls.length>20&&calls.length<100);
 assert.equal(calls.filter(x=>x[0]==='save').length,calls.filter(x=>x[0]==='restore').length);
 assert.match(ui,/drawSuperBoost\(ctx,W,H,x,foot-cheer/);
}
console.log('PASS super launch wake, bounded particles, clipping and reduced motion');

{
 const api=new Function(game+effects+';return {TEAM_COMEDY,teamComedy,teamComedyCue,teamComedyPoses,drawTeamComedy,makeGame,teamFor}')();
 assert.equal(api.TEAM_COMEDY.length,6);
 let count=0;for(let i=0;i<132;i++)if(api.teamComedy(api.teamFor(i)))count++;assert.equal(count,12);
 for(const s of api.TEAM_COMEDY)for(const pair of [s.pair,s.pair.slice().reverse()]){
  assert.equal(api.teamComedy(pair),s);
  const g=Object.assign(api.makeGame(),{last:'perfect',combo:10}),before=JSON.stringify(g);
  assert.equal(api.teamComedyCue(g,pair,200),s);
  for(const age of [0,100,400,779])for(const [w,h,top] of [[360,700,200],[720,500,170],[180,360,100]]){
   const poses=api.teamComedyPoses(g,pair,age,w,h,top);assert.equal(poses.length,2);
   for(const p of poses)assert(p.x>=3&&p.x+8*p.k<=w-3&&p.y>=top+4&&p.y+8*p.k<=h-3&&p.alpha>=0&&p.alpha<=1);
  }
  assert.equal(JSON.stringify(g),before);
  for(const combo of [0,5,9,11,19]){g.combo=combo;assert.equal(api.teamComedyCue(g,pair,200),null)}
  g.combo=20;g.superJump=true;assert.equal(api.teamComedyCue(g,pair,200),null);g.superJump=false;
  g.last='miss';assert.equal(api.teamComedyCue(g,pair,200),null);
 }
 assert.equal(api.teamComedy([0,1]),null);assert.equal(api.teamComedy([4,4]),null);
 assert.match(ui,/drawTeamComedy\(ctx,g,teamFor\(data.team\)/);
}
console.log('PASS six team-specific comedy stories, mirrored poses, timing and unchanged game state');

const reviewFrame = new Function(game + read('./tools/review-frame.js') + ';return reviewFrame')();
for (let variant=0; variant<12; variant++) {
 for (const quiet of [false,true]) {
  for (const age of [0,299,300,429,430,479,480,759,760,939,940,2000]) {
   for (const miss of [true,false]) {
    const expected=a.animationFrame({variant,flying:false,u:0,age,clock:age,quiet,
     last:miss?'miss':'perfect',combo:miss?0:5,studentCue:variant===5&&!miss?'super':''});
    assert.equal(reviewFrame(variant,miss?'missReturn':'comboReturn',age/2000,quiet,'super'),expected);
   }
  }
 }
}
console.log('PASS: 12 character review timelines and reduced motion');

{
 const {stanceOffset,cheerLift,activeCostumeArt}=new Function(game+';return {stanceOffset,cheerLift,activeCostumeArt}')();
 for(const scale of [.54,1,1.23]){
  for(const [variant,bottom] of [[0,182],[1,182],[5,184]]){
   for(let frame=0;frame<6;frame++)assert.equal(stanceOffset(variant,frame,scale),(186-bottom)*104*scale/192);
   for(let frame=10;frame<48;frame++)assert.equal(stanceOffset(variant,frame,scale),0);
  }
  assert.equal(stanceOffset(4,0,scale),0);
  assert.equal(stanceOffset(1,7,scale),5*104*scale/192);
 }
 activeCostumeArt.set(1,{});
 assert.equal(stanceOffset(1,0,1),0);
 const peak={last:'perfect',combo:5,age:710};
 assert.equal(cheerLift(peak),8);
 for(const patch of [{quiet:true},{demo:true},{flying:true},{combo:4},{age:479},{age:940},{last:'miss'}])
  assert.equal(cheerLift({...peak,...patch}),0);
}
console.log('PASS: board stance anchors and reduced-motion combo lift');

{
 const inputAudio=new scoreQA.JumpAudio(()=>duckCtx);
 const settings={music:true,sound:true};
 let syncs=0;
 const prime=new Function('audio','data','syncAudio',
  ui.slice(ui.indexOf('function primeAudio()'),ui.indexOf('window.jumpUpAudioActive='))+';return primeAudio'
 )(inputAudio,settings,()=>syncs++);
 prime();
 assert.equal(inputAudio.musicBus.gain.value,.13);
 inputAudio.cue('super');
 const until=inputAudio.duckUntil,scheduled=ramps.length;
 assert(until>duckCtx.currentTime);
 prime();prime();
 assert.equal(inputAudio.duckUntil,until);
 assert.equal(ramps.length,scheduled);
 assert.equal(syncs,3);
 settings.music=false;prime();
 assert.equal(inputAudio.duckUntil,0);
 assert.equal(inputAudio.musicBus.gain.value,0);
 settings.sound=false;prime();
 assert.equal(inputAudio.voices.size,0);
 settings.music=settings.sound=true;prime();
 inputAudio.cue('warning');
 assert(inputAudio.duckUntil>duckCtx.currentTime);
}
console.log('PASS: repeated input preserves music ducking and preference changes still apply');

{
 let created=0,attempts=0,finish;
 const context={...fake95,state:'running',resume(){
  attempts++;
  if(attempts===1)throw Error('resume unavailable');
  if(attempts===2)return Promise.reject(Error('gesture required'));
  return new Promise(resolve=>{finish=resolve});
 }};
 const player=new audio95.JumpAudio(()=>{created++;return context});
 const foreground=()=>{player.setActive(false);player.setActive(true)};
 foreground();
 assert.equal(created,0);
 player.unlock();foreground();
 assert.equal(created,1);
 assert.equal(attempts,0);
 context.state='suspended';
 player.setPreferences(false,false);foreground();
 assert.equal(attempts,0);
 player.setPreferences(true,false);foreground();
 assert.equal(attempts,1);
 assert(!player.pending);
 for(let i=0;i<60;i++)player.setActive(true);
 assert.equal(attempts,1);
 player.unlock();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(attempts,2);
 assert(!player.pending);
 player.unlock();foreground();player.unlock();
 assert.equal(attempts,3);
 assert(player.pending);
 player.setActive(false);
 context.state='running';finish();
 await new Promise(resolve=>setImmediate(resolve));
 player.setMode('home');player.pump();
 assert(!player.pending&&!player.mode&&!player.voices.size);
 player.setActive(true);player.setMode('home');player.pump();
 assert(player.voices.size>0);
 assert.equal(created,1);
 assert.equal(attempts,3);
 player.stopAll();
}
console.log('PASS: foreground audio recovery, mute, retry and pending resume');

{
 const api=new Function('Image',game+effects+selectGagSource+';return {selectionGag,syncCostumeArt,vacationBoss,animationFrame,teamComedy,endPropPoses,COMIC_EXTRAS}')(CostumeTestImage);
 const saved={costumeEquipped:{4:'boss-vacation'}};
 const anim={variant:4,flying:true,u:.5,superJump:true};
 const original=api.animationFrame(anim);
 assert(original>=16&&original<=20);
 for(const pair of [[4,5],[5,4]]){
  await api.syncCostumeArt(saved,pair);
  assert(api.vacationBoss(4));
  assert.match(api.selectionGag(4)[0],/오리 튜브/);
  assert.equal(api.animationFrame(anim),39);
  assert.equal(api.animationFrame({...anim,quiet:true}),original);
  assert.equal(api.animationFrame({...anim,superJump:false}),original);
  assert.equal(api.teamComedy(pair).props[0],'duck');
  const props=api.endPropPoses(4,pair.indexOf(4),600,360,160);
  assert.deepEqual(props.map(p=>p.prop),[api.COMIC_EXTRAS.drops,api.COMIC_EXTRAS.duck,api.COMIC_EXTRAS.drops]);
  await api.syncCostumeArt({},pair);
  assert.equal(api.teamComedy(pair).props[0],'wig');
  assert.match(api.selectionGag(4)[0],/대머리/);
  assert.equal(api.animationFrame(anim),original);
 }
 await Promise.all([api.syncCostumeArt(saved,[4,5]),api.syncCostumeArt(saved,[0,1])]);
 assert(!api.vacationBoss(4));
}
console.log('PASS vacation rocket, end props, both team orders, stale loads and default wig');

 // Early warm-up: same timing model for gauge, input and timeout; no gate assistance.
 {
 const warm=new Function(game+';return {makeGame,makePracticeGame,windowFor,flightFor,timingGauge,tap,advance}')();
 const close=(a,b)=>assert(Math.abs(a-b)<1e-9);
 const g=warm.makeGame();close(warm.windowFor(g).perfect,.165);close(warm.windowFor(g).good,.315);
 let previous=warm.windowFor(g).good;
 for(let i=1;i<=12;i++){g.impacts=i;const w=warm.windowFor(g);assert(w.good<previous);previous=w.good}
 close(previous,.24);g.height=80;g.impacts=0;close(warm.windowFor(g).perfect,.12);
 close(warm.windowFor(warm.makePracticeGame(0)).perfect,.066);
 g.height=3;g.elapsed=warm.flightFor(g)+.16;assert.equal(warm.timingGauge(g).quality,'perfect');assert.equal(warm.tap(g),'perfect');
 const m=warm.makeGame();m.elapsed=warm.flightFor(m)+.31;warm.advance(m,.01);assert.equal(m.last,'miss');assert.equal(m.impacts,1);
 }
 console.log('PASS early warm-up boundaries, taper, practice, gauge and timeout');

// Starter mission is appended, not inserted: legacy save bits never move.
{
 const qa=new Function(game+';return {dailyMissions,dailyState,dailyRecord,nextDailyGoal,makeGame,syncDaily}')();
 for(let i=0;i<365;i++){
  const key=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10),tasks=qa.dailyMissions(key),idx=tasks.length-1;
  assert.equal(tasks[idx].id,'starter');assert(tasks[idx-1].bonus);
  const old={day:key,progress:tasks.slice(0,idx).map(m=>m.target),paid:(1<<idx)-1,allPaid:true};
  const data={coins:0,daily:qa.dailyState(old,key)};
  assert.deepEqual(data.daily.progress.slice(0,idx),old.progress);assert.equal(data.daily.paid,old.paid);assert.equal(data.daily.progress[idx],0);
  assert.equal(qa.nextDailyGoal(data.daily,key,[0,1]).id,'starter');
  const run=(jumps,patch={})=>Object.assign(qa.makeGame(),{settled:true,jumps,...patch});
  assert.equal(qa.dailyRecord(data,run(15,{practiceGate:0}),0,[0,1],key),0);
  const first=run(7);assert.equal(qa.dailyRecord(data,first,0,[0,1],key),0);assert.equal(qa.dailyRecord(data,first,0,[0,1],key),0);
  assert.equal(data.daily.progress[idx],7);assert.equal(qa.nextDailyGoal(data.daily,key,[0,1]).progress,7);
  assert.equal(qa.dailyRecord(data,run(8),0,[0,1],key),20);assert.equal(data.daily.progress[idx],15);assert.equal(data.coins,20);assert.equal(qa.nextDailyGoal(data.daily,key,[0,1]),null);
  assert.equal(qa.dailyRecord(data,run(100),0,[0,1],key),0);
  const next=new Date(Date.UTC(2027,0,i+2)).toISOString().slice(0,10);qa.syncDaily(data,next);assert(data.daily.progress.every(n=>n===0));assert.equal(data.daily.paid,0);
 }
 assert.match(ui,/group\('입문 미션'/);
}
console.log('PASS daily starter: 365-day migration, cumulative landings, no duplicate/practice awards, rollover, result recommendation');

// Shared edge-to-edge policy for both APK flavors and all screen controls.
const insetSource=read('./app/src/main/java/com/factory/jumpup/ScreenInsets.java');
const freeInsets=read('./app/src/adfree/java/com/factory/jumpup/RewardAds.java');
const hostInsets=read('./app/src/main/java/com/factory/jumpup/MainActivity.java');
for(const source of [adSource,freeInsets]){assert.match(source,/new ScreenInsets\(activity,root,web/);assert.match(source,/void refreshInsets\(\)/)}
assert.match(hostInsets,/onPageFinished[\s\S]*rewardAds\.refreshInsets\(\)/);
assert.match(insetSource,/LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS/);
assert.match(insetSource,/setStatusBarColor\(Color\.TRANSPARENT\)/);
assert.match(insetSource,/WindowInsets\.Type\.captionBar\(\)/);
assert.match(insetSource,/root\.setPadding\(safe.left,caption,safe.right,safe.bottom\)/);
assert.match(insetSource,/window.dispatchEvent\(new Event\('resize'\)\)/);
assert.match(adSource,/root\.getHeight\(\)-safeTop-root\.getPaddingBottom\(\)>=dp\(620\)/);
for(const selector of ['#home','#hud,#modal','#select','#result','#menuPage .pageHeader','#splash'])assert(html.includes(selector+'{padding-top:'));
assert.match(html,/#hud\{padding-top:calc\(6px \+ var\(--safe-top\)\)\}/);
console.log('PASS shared top edge, all screen safe controls, page reload and unchanged ad threshold');

// Savings targets are read-only; no price, mastery, ownership or purchase rules change.
{
 const qa=new Function(game+';return {COSTUMES,costumeSavings,nextCostumeGoal,costumeAction}')();
 const d={coins:300,mastery:Array(12).fill(0),costumeOwned:[],costumeEquipped:{}};
 const before=JSON.stringify(d),goal=qa.nextCostumeGoal(d);
 assert.equal(goal.id,'blue-pro');assert.equal(goal.remaining,500);assert.equal(goal.percent,37);assert.equal(JSON.stringify(d),before);
 assert.equal(qa.costumeSavings(d,qa.COSTUMES.find(c=>c.id==='boss-hero')),null);
 d.coins=800;assert.equal(qa.nextCostumeGoal(d).remaining,0);assert.equal(qa.nextCostumeGoal(d).percent,100);
 assert.equal(qa.costumeAction(d,'blue-pro',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'boss-vacation');
 d.coins=800;
 assert.equal(qa.costumeAction(d,'boss-vacation',false),'unavailable');assert.equal(d.coins,800);
 assert.equal(qa.costumeAction(d,'boss-vacation',true),'bought');assert.equal(d.coins,0);assert.equal(qa.nextCostumeGoal(d).id,'chicken-mascot');
 d.coins=800;assert.equal(qa.costumeAction(d,'chicken-mascot',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'courier-express');
 d.coins=800;assert.equal(qa.costumeAction(d,'courier-express',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'fan-concert');
 d.coins=800;assert.equal(qa.costumeAction(d,'fan-concert',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'gym-builder');
 d.coins=800;assert.equal(qa.costumeAction(d,'gym-builder',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'pc-night');
 d.coins=800;assert.equal(qa.costumeAction(d,'pc-night',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'red-festival');
 d.coins=800;assert.equal(qa.costumeAction(d,'red-festival',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'reserve-leave');
 d.coins=800;assert.equal(qa.costumeAction(d,'reserve-leave',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'student-sports');
 d.coins=800;assert.equal(qa.costumeAction(d,'student-sports',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'vendor-repair');
 d.coins=800;assert.equal(qa.costumeAction(d,'vendor-repair',true),'bought');assert.equal(qa.nextCostumeGoal(d).id,'yogurt-market');
 d.coins=800;assert.equal(qa.costumeAction(d,'yogurt-market',true),'bought');assert.equal(qa.nextCostumeGoal(d),null);
 const custom=[{id:'test-hero',character:4,tier:2,asset:'approved.png',name:'test',cost:2500,required:100}];
 assert.equal(qa.nextCostumeGoal(d,custom),null);d.mastery[4]=100;d.coins=2600;assert.equal(qa.nextCostumeGoal(d,custom).saved,2500);
 d.coins=-1;assert.equal(qa.nextCostumeGoal(d,custom).saved,0);
 assert.match(html,/id="nextCostumeGoal"/);assert.match(ui,/id="wardrobeSavingsBar"/);
}
console.log('PASS costume savings goal, registered assets, mastery, balance, ownership and purchase protections');

// U01 full-page results: no hidden stats or changed reward semantics.
{
 const section=html.slice(html.indexOf('id="result"'),html.indexOf('</section>',html.indexOf('id="result"')));
 for(const id of ['resultPerfectRate','resultMaxCombo','resultContent','resultActions'])assert.equal(section.split('id="'+id+'"').length,2);
 assert.match(html,/#result:not\(\.endSceneActive\) \.compactResult\{[^}]*height:100%[^}]*max-width:960px/);
 assert.match(html,/@media\(min-width:540px\) and \(min-aspect-ratio:4\/5\)/);
 assert.match(html,/#result:not\(\.endSceneActive\) \.resultActions\{[^}]*overflow-y:auto/);
 assert(section.indexOf('id="retry"')<section.indexOf('id="rewardAd"'));
 assert(section.indexOf('id="rewardAd"')<section.indexOf('id="resultChangeTeam"'));
 assert.match(ui,/\$\('resultContent'\)\.scrollTop=0/);
 assert.match(ui,/\$\('resultActions'\)\.scrollTop=0/);
}
console.log('PASS U01 full-page result, responsive action area and summary wiring');

// U02: compact grid preserves all live values, conditional meters and measured HUD bounds.
{
 const hud=html.slice(html.indexOf('id="hud"'),html.indexOf('</section>',html.indexOf('id="hud"')));
 for(const id of ['hudHeader','pauseBtn','world','lives','runScore','scoreMultiplier','altitude','height','routeGoal','routePercent','normalSuperBand','bossBand','timingGauge','timingTrack','jump'])assert.equal(hud.split('id="'+id+'"').length,2);
 assert.match(html,/grid-template-areas:"top top" "stats stats" "route meter" "timing timing"/);
 assert.match(html,/\.hud\.bossActive \.hudHeader\{grid-template-areas:"top top" "stats stats" "route route" "meter meter" "timing timing"/);
 assert.match(html,/grid-template-areas:"assisted assisted" "top stats" "timing route" "timing meter"/);
 assert.match(html,/\.hud \.compactStats #scoreMultiplier\{position:static/);
 assert.match(ui,/classList\.toggle\('assistedRun',Boolean\(g\.continued\)\)/);
 assert.match(ui,/observer\.observe\(\$\('hudHeader'\)\)/);
}
console.log('PASS U02 HUD compact layout, boss/assisted states and measured scene contract');
// U02b: presentation changes must preserve the exact engine-driven timing boundaries.
assert.match(html,/\.hud \.timingTrack\{[^}]*height:23px[^}]*var\(--good-start\)[^}]*var\(--perfect-start\)[^}]*var\(--perfect-end\)[^}]*var\(--good-end\)/);
assert.match(html,/\.hud \.timingTrack:before\{[^}]*left:var\(--landing\)[^}]*dashed/);
assert.match(html,/\.hud \.timingCursor\{[^}]*width:4px/);
assert.match(html,/\.hud \.timingGauge\[data-phase=perfect\] \.prompt\{[^}]*background:#ffe071[^}]*color:#33240d/);
assert.match(html,/\.hud \.timingGauge\[data-phase=good\] \.prompt\{/);
assert.match(html,/\.hud \.timingGauge\[data-phase=late\] \.prompt\{/);
assert.match(html,/\.hud \.timingTrack\{height:14px;min-height:14px\}/);
assert.match(ui,/track\.style\.setProperty\('--cursor',\(100\*model\.cursor\)\.toFixed\(4\)\+'%'\)/);
console.log('PASS U02b HUD target/cursor/phase contrast and responsive gauge presentation contract');


// U03 shared storefront: stable category links and existing guarded purchase APIs.
assert.match(ui,/SHOP_SECTIONS=\['costume','trail','aura','super'\]/);
assert.match(ui,/function showShopPage\(section,body,kind\)/);
assert.match(ui,/showShopPage\('costume',shopWallet\(/);
assert.match(ui,/showShopPage\(shopKind,shopWallet\(/);
assert.match(ui,/shopScroll\[section\]/);
assert.match(ui,/openWardrobeFromCollection/);
assert.match(html,/\.unifiedShopTabs\{display:grid/);
console.log('PASS U03 unified storefront, scroll and collection return wiring');

{
 const source=ui.slice(ui.indexOf('let costumeCelebration=null;'),ui.indexOf('function wardrobeCards('));
 // Use initialized bindings before returning the API from the extracted production code.
 const setup='let state="menuPage",shopSection="costume",wardrobeTier=1,elems={},cues=0,draws=0;const audio={cue(){cues++}},$=id=>elems[id]??=( {dataset:{},classList:{add(){},remove(){}},getContext(){return {clearRect(){},drawImage(){draws++}}},width:300,height:240} ),reducedMotion=()=>false,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),clipFrame=()=>0;';
 const d={hidden:false},api=new Function('document',setup+source+';return {costumeFeedback,openCostumeCelebration,closeCostumeCelebration,stepCostumeCelebration,inspect:()=>({open:!!costumeCelebration,age:costumeCelebration?.age,cues,draws,locked:$("pageBody").inert})}')(d);
 const item={tier:1,character:4,name:'휴가'},im={};
 api.costumeFeedback('poor',item,im);assert.equal(api.inspect().open,false);
 api.costumeFeedback('bought',item,im);assert.equal(api.inspect().open,true);assert.equal(api.inspect().locked,true);assert.equal(api.inspect().cues,1);
 api.costumeFeedback('bought',item,im);assert.equal(api.inspect().cues,1);
 api.stepCostumeCelebration(.5);d.hidden=true;api.stepCostumeCelebration(50);assert.equal(api.inspect().age,500);d.hidden=false;
 api.stepCostumeCelebration(1);const held=api.inspect();api.stepCostumeCelebration(60);assert.deepEqual(api.inspect(),held);
 assert.equal(api.closeCostumeCelebration(),true);assert.equal(api.closeCostumeCelebration(),false);assert.equal(api.inspect().locked,false);
 api.costumeFeedback('equipped',item,im);assert.equal(api.inspect().open,false);
 assert.match(ui,/if\(!persist\(\)\)\{[\s\S]*?costumeFeedback\(result,item,previewImage\)/);
 assert.match(html,/id="costumeCelebration" class="hidden" role="dialog"/);
}


// Wardrobe uses the same approved atlas art, not native platform dropdowns.
assert.doesNotMatch(ui,/<select id="wardrobeCharacter"/);
assert.match(ui,/class="wardrobeRoster"/);
assert.match(ui,/id="wardrobeChar'\+id/);
assert.match(ui,/epoch!==wardrobeEpoch/);
assert.match(html,/\.wardrobeGrid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
assert.match(html,/\.wardrobeRoster\{display:flex;[^}]*overflow-x:auto/);
{
 const cards=new Function('data','wardrobeTier','formatScore',ui.slice(ui.indexOf('function wardrobeCards('),ui.indexOf('function costumeCollection()'))+';return wardrobeCards')({costumeOwned:[],costumeEquipped:{}},0,String);
 const rendered=cards([{id:'a',tier:0,character:4,name:'기본복',cost:0},{id:'b',tier:1,character:4,name:'휴가',cost:800,asset:'costume-boss-vacation.png'},{id:'c',tier:2,character:4,name:'영웅',cost:2000}],['기본','희귀','영웅','전설']);
 assert.match(rendered,/id="wardrobeThumb0"/);assert.match(rendered,/id="wardrobeThumb1"/);
 assert.doesNotMatch(rendered,/id="wardrobeThumb2"/);assert.match(rendered,/제작 예정/);
 assert.match(rendered,/장착 중/);assert.match(rendered,/800 코인/);
}


// U03c: product status, savings and storage failure rollback.
{
 const source=ui.slice(ui.indexOf('function shopItemState('),ui.indexOf('function effectShop('));
 const make=new Function('data','formatScore','cosmeticAction','persist',source+';return {shopItemState,commitCosmeticPurchase}');
 for(const coins of [0,249,450,1000])for(const owned of [false,true])for(const equipped of [false,true]){
  if(equipped&&!owned)continue;
  const d={coins,cosmeticOwned:owned?['x']:[],cosmeticEquip:{trail:equipped?'x':''}};
  const st=make(d,String,()=>{},()=>true).shopItemState({id:'x',kind:'trail',cost:450});
  assert.equal(st.short,owned?0:Math.max(0,450-coins));
  assert.equal(st.state,equipped?'equipped':owned?'owned':coins<450?'poor':'available');
  assert(st.percent>=0&&st.percent<=100);
 }
 for(const saved of [false,true]){
  const d={coins:800,cosmeticOwned:[],cosmeticEquip:{trail:''}},before=JSON.stringify(d);
  const qa=make(d,String,(d,id)=>{d.coins-=450;d.cosmeticOwned.push(id);d.cosmeticEquip.trail=id;return 'bought'},()=>saved);
  assert.equal(qa.commitCosmeticPurchase('x'),saved?'bought':'save-failed');
  if(saved){assert.equal(d.coins,350);assert.equal(d.cosmeticEquip.trail,'x')}else assert.equal(JSON.stringify(d),before);
 }
 // Exercise the real effect-shop purchase API, including rollback of equip/unequip.
 const real=new Function(game+effects+';return {COSMETICS,cosmeticAction,cosmeticState}')();
 for(const item of real.COSMETICS)for(const saved of [false,true]){
  const d={coins:item.cost,...real.cosmeticState(null)};let writes=0;
  const qa=make(d,String,real.cosmeticAction,()=>{writes++;return saved});
  const before=JSON.stringify(d);
  assert.equal(qa.commitCosmeticPurchase('nonexistent'),'invalid');assert.equal(writes,0);assert.equal(JSON.stringify(d),before);
  d.coins=item.cost-1;const poor=JSON.stringify(d);
  assert.equal(qa.commitCosmeticPurchase(item.id),'poor');assert.equal(writes,0);assert.equal(JSON.stringify(d),poor);
  d.coins=item.cost;assert.equal(qa.commitCosmeticPurchase(item.id),saved?'bought':'save-failed');assert.equal(writes,1);
  if(!saved)assert.equal(JSON.stringify(d),before);
  else {assert.equal(d.coins,0);assert.equal(d.cosmeticEquip[item.kind],item.id);assert(d.cosmeticOwned.includes(item.id))}
  const owned={coins:0,...real.cosmeticState({cosmeticOwned:[item.id],cosmeticEquip:{[item.kind]:item.id}})};
  let ownWrites=0;const ownedQa=make(owned,String,real.cosmeticAction,()=>{ownWrites++;return saved});
  const equipped=JSON.stringify(owned);
  assert.equal(ownedQa.commitCosmeticPurchase(item.id),saved?'off':'save-failed');assert.equal(ownWrites,1);
  if(saved)assert.equal(owned.cosmeticEquip[item.kind],'');else assert.equal(JSON.stringify(owned),equipped);
  owned.cosmeticEquip[item.kind]='';const off=JSON.stringify(owned);
  assert.equal(ownedQa.commitCosmeticPurchase(item.id),saved?'on':'save-failed');assert.equal(ownWrites,2);
  if(saved)assert.equal(owned.cosmeticEquip[item.kind],item.id);else assert.equal(JSON.stringify(owned),off);
  assert.equal(owned.coins,0);
 }
 // Detached same-item controls must not re-toggle an item after a purchase rerender.
 const bindBuy=new Function('$','i','state','shopOpen','shopKind','shopItem','commitCosmeticPurchase','effectShop','audio',ui.split('\n').find(line=>line.includes("const buy=$('fx-buy-'+i.id)")));
 const original={disabled:false};let current=original,calls=0,cues=0;
 const attach=()=>bindBuy(()=>current,{id:'x',kind:'trail',name:'test'},'menuPage',true,'trail','x',()=>{calls++;return 'bought'},()=>{current={disabled:false}}, {cue(){cues++}});
 attach();original.onclick();assert.equal(calls,1);assert.equal(cues,1);
 original.onclick();assert.equal(calls,1);assert.equal(cues,1);
 attach();current.disabled=true;current.onclick();assert.equal(calls,1);assert.equal(cues,1);
 current.disabled=false;current.onclick();assert.equal(calls,2);assert.equal(cues,2);
 const cards=new Function('data','wardrobeTier','formatScore',ui.slice(ui.indexOf('function wardrobeCards('),ui.indexOf('function costumeCollection()'))+';return wardrobeCards')({coins:100,mastery:{4:0},costumeOwned:[],costumeEquipped:{}},0,String);
 const rendered=cards([{id:'a',tier:0,character:4,name:'기본복',cost:0},{id:'b',tier:1,character:4,name:'휴가',cost:800,asset:'a.png'},{id:'c',tier:2,character:4,name:'영웅',cost:2500,required:100,asset:'b.png'},{id:'d',tier:3,character:4,name:'전설',cost:6000}],['기본','희귀','영웅','전설']);
 for(const token of ['data-state="equipped"','data-state="poor"','700 코인 부족','data-state="locked"','숙련도 100회 필요','data-state="planned"'])assert(rendered.includes(token));
}
console.log('PASS U03c shop ownership, affordability, planned outfits and storage rollback');

// U04 slot selection is independent of committing the ordered team.
for(const id of ['selectSlot0','selectSlot1','selectNext','selectBack'])assert.equal(html.split('id="'+id+'"').length,2);
assert.match(html,/\.selectSlots\{display:grid/);assert.match(html,/#select \.selectActions\{position:sticky/);
assert.match(ui,/function selectSlot\(slot\)/);assert.match(ui,/selectStartsGame\?'게임 시작':'팀 선택 완료'/);
console.log('PASS U04 direct slot editing and single team confirmation');

// U05 cosmetic-only entry feedback. No gameplay transform, JS delay or animation lock.
{
 const start=html.indexOf('/* U05: cosmetic-only'),end=html.indexOf('/* U06:',start);
 assert(start>=0&&end>start,'U05 CSS section must have explicit boundaries');
 const css=html.slice(start,end);
 assert.match(css,/@keyframes menuScreenEnter\{from\{opacity:\.78\}to\{opacity:1\}\}/);
 assert.match(css,/#result:not\(\.hidden\):not\(\.endSceneActive\)\{animation:menuScreenEnter 150ms ease-out\}/);
 assert.match(css,/:not\(:disabled\):active\{filter:brightness\(\.86\)\}/);
 assert.match(css,/:focus-visible\{outline:2px solid/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)[\s\S]*animation:none[\s\S]*transition:none/);
 assert.doesNotMatch(css,/#hud|#jump|pointer-events|animation-delay|transition:all|translate/);
}
console.log('PASS U05 lightweight screen entry, pressed/focus feedback and reduced motion');

// U06 read-only home shortcuts, mission groups and existing settings contract.
for(const id of ['homeTeamBtn','homeTeamNames','homeDailyBtn','homeDailyLabel','homeDailyText','homeDailyProgress'])assert.equal(html.split('id="'+id+'"').length,2);
assert.match(ui,/function renderHomeQuick\(\)/);assert.match(ui,/nextDailyGoal\(d,key,team\)/);
assert.match(ui,/group\('입문 미션'/);assert.match(ui,/group\('기본 미션'/);assert.match(ui,/group\('추가 도전'/);
assert.match(ui,/function settingsPage\(\)/);assert.match(ui,/\['music','sound','haptic'\]/);
console.log('PASS U06 home team/goal, grouped daily missions and settings wiring');

{
 const qa=new Function(ui.slice(ui.indexOf('const END_SCENE_MOTION_MS'),ui.indexOf('let endScene=null'))+';return {nextEnding,endingClip,END_SCENE_MOTION_MS}')();
 assert.equal(qa.END_SCENE_MOTION_MS,1200);
 const lines=new Set();
 for(const side of [0,1])for(let v=0;v<12;v++){
  const a=qa.nextEnding(v,side),b=qa.nextEnding(v,side);
  assert.equal(qa.endingClip(a,1-side),'fail');
  assert.equal(qa.endingClip(b,1-side),'land');
  for(const scene of [a,b]){
   scene.record=true;
   assert.equal(qa.endingClip(scene,side),'fail');
   assert.equal(qa.endingClip(scene,1-side),'success');
   lines.add(scene.line);lines.add(scene.recordLine);
  }
 }
 assert.equal(lines.size,36);
 assert.equal(qa.nextEnding(3,0,'fan-manager').failCue,'radioAlarm');
 assert.equal(audio95.EFFECT_PATTERNS.radioAlarm.length,4);
 assert.match(qa.nextEnding(11,0,'reserve-leave').line,/복귀/);
 assert.match(qa.nextEnding(11,1,'reserve-leave').line,/복귀/);
 assert.match(qa.nextEnding(2,0,'vendor-repair').line,/나사/);
 assert.match(qa.nextEnding(2,1,'vendor-repair').line,/케이블/);
 assert.match(qa.nextEnding(1,0,'blue-pro').line,/마이크/);
 assert.match(qa.nextEnding(1,1,'blue-pro').line,/헤드셋/);
 assert.match(qa.nextEnding(0,0,'red-festival').line,/부채/);
 assert.match(qa.nextEnding(0,1,'red-festival').line,/머리띠/);
 assert.match(qa.nextEnding(5,0,'student-sports').line,/가방/);
 assert.match(qa.nextEnding(5,1,'student-sports').line,/교재/);
 const concertEnding=qa.nextEnding(3,0,'fan-concert');assert.equal(concertEnding.failCue,'fail3');assert.match(concertEnding.line,/티켓/);
 assert.match(qa.nextEnding(3,0).line,/앵콜/);
 assert.match(qa.nextEnding(3,1,'fan-concert').line,/포카/);
 assert.match(qa.nextEnding(4,0).line,/가발/);
 assert.match(qa.nextEnding(4,0,'boss-vacation').line,/푸슈/);
 assert.match(qa.nextEnding(4,1).line,/출근/);
 assert.match(qa.nextEnding(4,1,'boss-vacation').line,/바람/);
}
{
 const lifecycle=new Function(
 `
 let endScene={age:0,remaining:10000,cue:'finish'},state='result',draws=0,reveals=0,cues=0,settles=0,continueOffer=false;
 const document={hidden:false},drawEndScene=()=>{draws++},show=()=>{reveals++},audio={cue(){cues++}};
 const endContinue=()=>{continueOffer=false;settles++};
 const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{textContent:'',classList:{toggle(){}}});return elements.get(id)};
 const END_SCENE_MOTION_MS=1200;
const END_CONTINUE_MS=10000;

 function revealEndScene(){
 if(!endScene)return;
 const cue=endScene.cue;endScene=null;
 if(state==='result'){show('result');audio.cue(cue)}
}
function renderEndChoice(){
 const eligible=!!endScene&&continueOffer;
 $('gameOverContinueChoice').classList.toggle('hidden',!eligible);
 if(!eligible)return;
 const seconds=String(Math.ceil(endScene.remaining/1000));
 const counter=$('gameOverCountdown');
 if(counter.textContent!==seconds)counter.textContent=seconds;
}
function finishEndScene(){
 if(!endScene)return;
 if(continueOffer)endContinue();
 revealEndScene();
}
function chooseEndContinue(){
 if(!endScene||!continueOffer)return;
 revealEndScene();
}
function stepEndScene(dt){
 if(!endScene||state!=='result'||document.hidden)return;
 const elapsed=Math.max(0,dt)*1000;
 const motion=Math.min(elapsed,Math.max(0,END_SCENE_MOTION_MS-endScene.age));
 if(motion>0){endScene.age+=motion;drawEndScene()}
 if(!continueOffer||endScene.age<END_SCENE_MOTION_MS)return;
 // Only the free decision is timed; the existing coin/ad selection is not.
 endScene.remaining=Math.max(0,endScene.remaining-(elapsed-motion));
 renderEndChoice();
 if(endScene.remaining===0)finishEndScene();
}

 return {stepEndScene,finishEndScene,chooseEndContinue,document,reset:(offer=false)=>{endScene={age:0,remaining:END_CONTINUE_MS,cue:'finish'};continueOffer=offer},inspect:()=>({age:endScene?.age,remaining:endScene?.remaining,reveals,cues,draws,settles,continueOffer}),counter:()=>$('gameOverCountdown').textContent};
 `)();
 lifecycle.stepEndScene(.5);
 assert.equal(lifecycle.inspect().age,500);
 lifecycle.document.hidden=true;lifecycle.stepEndScene(5);
 assert.equal(lifecycle.inspect().age,500);
 lifecycle.document.hidden=false;lifecycle.stepEndScene(1);
 assert.equal(lifecycle.inspect().age,1200);
 const held=lifecycle.inspect();lifecycle.stepEndScene(60);assert.deepEqual(lifecycle.inspect(),held);
 lifecycle.finishEndScene();lifecycle.finishEndScene();
 assert.equal(lifecycle.inspect().reveals,1);assert.equal(lifecycle.inspect().settles,0);
 lifecycle.reset(true);lifecycle.stepEndScene(1.2);
 assert.equal(lifecycle.inspect().remaining,10000);assert.equal(lifecycle.counter(),'10');
 lifecycle.stepEndScene(1);assert.equal(lifecycle.counter(),'9');
 lifecycle.document.hidden=true;lifecycle.stepEndScene(60);assert.equal(lifecycle.inspect().remaining,9000);
 lifecycle.document.hidden=false;lifecycle.stepEndScene(8.999);
 assert.equal(lifecycle.inspect().remaining,1);assert.equal(lifecycle.counter(),'1');
 lifecycle.stepEndScene(.001);lifecycle.stepEndScene(60);
 assert.equal(lifecycle.inspect().age,undefined);assert.equal(lifecycle.inspect().settles,1);assert.equal(lifecycle.inspect().reveals,2);
 lifecycle.reset(true);lifecycle.chooseEndContinue();lifecycle.stepEndScene(60);
 assert.equal(lifecycle.inspect().continueOffer,true);assert.equal(lifecycle.inspect().settles,1);assert.equal(lifecycle.inspect().reveals,3);
 lifecycle.reset(true);lifecycle.finishEndScene();lifecycle.finishEndScene();
 assert.equal(lifecycle.inspect().settles,2);assert.equal(lifecycle.inspect().reveals,4);assert.equal(lifecycle.inspect().cues,4);
 assert.match(ui,/\$\('gameOverSkip'\)\.onclick=finishEndScene/);
 assert.match(ui,/\$\('gameOverContinue'\)\.onclick=chooseEndContinue/);
 assert.match(html,/id="gameOverCountdown" role="timer"/);
 const backSource=ui.split('\n').find(line=>line.startsWith('window.jumpUpBack='));
 const backQA=new Function('let state="result",endScene={age:0},window={},reveals=0;const revealEndScene=()=>{reveals++};'+backSource+';return [window.jumpUpBack(),reveals]')();
 assert.deepEqual(backQA,[true,0]);
}
{
 const finishQA=new Function('g','runPeak',`
 const data={bestScore:50,actualBest:20},state='play',CHAR_NAMES=['A','B'],audio={cue(){}};
 const teamFor=()=>[0,1],activeCostumeArt=new Map(),teamComedy=()=>null,drawEndScene=()=>{},renderEndSummary=()=>{},$=()=>({});
 let offered=false;
 const canContinue=()=>!g.continued,showContinueOffer=()=>{offered=true},finalizeRun=()=>{};
 ${ui.slice(ui.indexOf('const END_SCENE_MOTION_MS'),ui.indexOf('function drawEndScene'))}
 ${ui.slice(ui.indexOf('function finish()'),ui.indexOf('function finalizeRun()'))}
 finish();return [offered,endingClip(endScene,1),endScene.cue];`);
 for(const [score,peak,continued,clip] of [[51,20,false,'success'],[50,21,false,'success'],[50,20,false,'fail'],[51,21,true,'fail']]){
  assert.deepEqual(finishQA({score,continued,turn:0,done:true,last:'miss',practiceGate:null},peak),[!continued,clip,'finish']);
 }
}

{
 const story=new Function(game+effects+';return comicStorySprites')();
 const q={canvas:{width:360,height:640}};
 const edge=story(q,{x:160,y:112,k:3,alpha:1},{u:.195},0,'super',0,false,100);
 assert.equal(edge[0].k,3);
 assert.equal(edge[0].y,104);
 for(const flip of [true,false])for(const k of [1,2,3])for(const id of [0,1,3,6,7,8,9,10,11]){
  for(const t of [.05,.25,.5,.75,.95]){
   const parts=story(q,{x:160,y:300,k,alpha:1},{u:.1+.38*t},0,'super',id,flip,100);
   assert.equal(parts.length,t<.12?1:2);
   if(parts.length===2){
    const [left,right]=flip?parts.reverse():parts;
    assert(left.x+8*left.k+3<=right.x);
   }
  }
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,marketVendor,vacationBoss,animationFrame,selectionGag,teamComedy,endPropPoses,COMIC_EXTRAS,drawComicReaction}')(CostumeTestImage);
 const saved={costumeEquipped:{6:'yogurt-market',4:'boss-vacation'}};
 const anim={variant:6,flying:true,u:.5,superJump:true},base=qa.animationFrame(anim);
 for(const pair of [[6,11],[11,6],[6,4],[4,6]]){
  await qa.syncCostumeArt(saved,pair);
  assert(qa.marketVendor(6));assert.equal(qa.vacationBoss(4),pair.includes(4));
  assert.match(qa.selectionGag(6)[0],/장바구니/);
  assert.equal(qa.animationFrame(anim),42);
  assert.equal(qa.animationFrame({...anim,quiet:true}),base);
  if(pair.includes(11))assert.equal(qa.teamComedy(pair).props[0],'cabbage');
  const {cabbage,leek}=qa.COMIC_EXTRAS;
  assert.deepEqual(qa.endPropPoses(6,pair.indexOf(6),600,360,160).map(p=>p.prop),[cabbage,leek,cabbage]);
  const angles=[],q={canvas:{width:360,height:760},save(){},restore(){},translate(){},rotate(a){angles.push(a)},fillRect(){}};
  for(const quiet of [true,false]){
   qa.drawComicReaction(q,180,420,1,{superJump:true,last:'perfect'},200,{u:.3},6,120,quiet,'',true,pair[1]===6);
   assert.equal(angles.length,quiet?0:2);
  }
  assert(angles.every(a=>pair[1]===6?a<0:a>0));
  await qa.syncCostumeArt({},pair);
  assert(!qa.marketVendor(6));assert.equal(qa.animationFrame(anim),base);
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,concertFan,marketVendor,selectionGag,teamComedy,endPropPoses,COMIC_EXTRAS,drawComicReaction}')(CostumeTestImage);
 const saved={costumeEquipped:{3:'fan-concert',6:'yogurt-market'}};
 for(const pair of [[3,1],[1,3],[3,6],[6,3]]){
  await qa.syncCostumeArt(saved,pair);
  assert(qa.concertFan(3));assert.equal(qa.marketVendor(6),pair.includes(6));
  assert.match(qa.selectionGag(3)[0],/포카/);
  if(pair.includes(1))assert.equal(qa.teamComedy(pair).props[0],'photocard');
  const {ticket,photocard,heart}=qa.COMIC_EXTRAS;
  assert.deepEqual(qa.endPropPoses(3,pair.indexOf(3),600,360,160).map(p=>p.prop),[ticket,photocard,heart]);
  const angles=[],q={canvas:{width:360,height:760},save(){},restore(){},translate(){},rotate(a){angles.push(a)},fillRect(){}};
  for(const quiet of [true,false]){
   qa.drawComicReaction(q,180,420,1,{superJump:true,last:'perfect'},200,{u:.3},3,120,quiet,'',true,pair[1]===3);
   assert.equal(angles.length,quiet?0:2);
  }
  assert(angles.every(a=>pair[1]===3?a<0:a>0));
  await qa.syncCostumeArt({},pair);
  assert(!qa.concertFan(3));assert.doesNotMatch(qa.selectionGag(3)[0],/포카/);
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,sportsStudent,stanceOffset,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS}')(CostumeTestImage);
 for(const pair of [[5,4],[4,5]])for(const vacation of [false,true]){
  const saved={costumeEquipped:{5:'student-sports',4:vacation?'boss-vacation':undefined}};
  await qa.syncCostumeArt(saved,pair);
  assert(qa.sportsStudent(5));
  for(const scale of [.75,1,1.5])for(let f=0;f<48;f++)assert.equal(qa.stanceOffset(5,f,scale),f<10?2*104*scale/192:0);
  assert.match(qa.selectionGag(5)[0],/지각/);
  assert.deepEqual(qa.teamComedy(pair).props,[vacation?'duck':'wig','toast']);
  for(const studentCue of ['normal','cloud','stratosphere','study','paper','super']){
   const run=Array.from({length:8},(_,i)=>qa.animationFrame({variant:5,flying:true,u:.31+.37*(i+.5)/8,studentCue}));
   assert.deepEqual(run,[16,17,18,19,20,21,22,23]);
  }
  const spill=Array.from({length:8},(_,i)=>qa.animationFrame({variant:5,last:'miss',age:95*i,studentCue:'super'}));
  assert.deepEqual(spill,[40,41,42,43,44,45,46,47]);
  const props=qa.endPropPoses(5,pair.indexOf(5),750,360,160);
  assert.equal(props[0].prop,qa.COMIC_EXTRAS.toast);
  assert.equal(props[1].prop,qa.COMIC_EXTRAS.hurdle);
  await qa.syncCostumeArt({},pair);
  assert(!qa.sportsStudent(5));assert.equal(qa.teamComedy(pair).props[1],'paper');
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,festivalRed,stanceOffset,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS,comicStorySprites}')(CostumeTestImage);
 const saved={costumeEquipped:{0:'red-festival'}};
 const flight=()=>Array.from({length:101},(_,i)=>qa.animationFrame({variant:0,flying:true,u:.31+.369*i/100,duration:4,superJump:true}));
 const base=flight(),stance=Array.from({length:48},(_,i)=>qa.stanceOffset(0,i,1));
 assert.equal(new Set(base).size,8);
 assert.deepEqual([...new Set(base)],[16,17,18,19,20,21,22,23]);
 assert(base.every((v,i)=>!i||v>=base[i-1]));
 for(const pair of [[0,10],[10,0]]){
  await qa.syncCostumeArt(saved,pair);
  assert(qa.festivalRed(0));assert.deepEqual(flight(),base);
  assert.deepEqual(stance.map((_,i)=>qa.stanceOffset(0,i,1)),stance);
  assert.match(qa.selectionGag(0)[0],/축제/);
  assert.deepEqual(qa.teamComedy(pair).props,['fan','ramen']);
  const {fan,blossom}=qa.COMIC_EXTRAS;
  const parts=qa.comicStorySprites({canvas:{width:360,height:640}},{x:160,y:300,k:2,alpha:1},{u:.3},200,'super',0,pair[1]===0,100);
  assert.deepEqual(parts.map(p=>p.prop),[fan,blossom]);
  assert.deepEqual(qa.endPropPoses(0,pair.indexOf(0),750,360,160).map(p=>p.prop),[blossom,fan,blossom]);
  await qa.syncCostumeArt({},pair);
  assert(!qa.festivalRed(0));assert.equal(qa.teamComedy(pair).props[0],'prop');
 }
}

{
 const qa=new Function('Image',game+';return {art,sprite,SKINS,syncCostumeArt}')(CostumeTestImage);
 qa.art.ready=true;qa.art.atlas[0]={};
 const render=()=>{
  const q={save(){},restore(){},translate(){},drawImage(im){this.image=im}};
  qa.sprite(q,80,120,1,qa.SKINS[1].c[0]);
  return [q.filter,q.image===qa.art.atlas[0]];
 };
 const original=render();
 assert.deepEqual(original,['hue-rotate(45deg)',true]);
 await qa.syncCostumeArt({costumeEquipped:{0:'red-festival'}},[0,1]);
 assert.deepEqual(render(),[undefined,false]);
 await qa.syncCostumeArt({},[0,1]);
 assert.deepEqual(render(),original);
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,proGamer,stanceOffset,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS,comicStorySprites,drawComicReaction,art,sprite,SKINS}')(CostumeTestImage);
 qa.art.ready=true;qa.art.atlas[1]={};
 const render=()=>{
  const q={save(){},restore(){},translate(){},scale(){},drawImage(im){this.image=im}};
  qa.sprite(q,80,120,1,qa.SKINS[1].c[1],'stand',true,1);
  return [q.filter,q.image===qa.art.atlas[1]];
 };
 const stance=Array.from({length:48},(_,i)=>qa.stanceOffset(1,i,1));
 for(const pair of [[1,3],[3,1]])for(const concert of [false,true]){
  await qa.syncCostumeArt({costumeEquipped:{1:'blue-pro',3:concert?'fan-concert':undefined}},pair);
  assert(qa.proGamer(1));assert.deepEqual(render(),[undefined,false]);
  assert.deepEqual(stance.map((_,i)=>qa.stanceOffset(1,i,1)),stance);
  assert.match(qa.selectionGag(1)[0],/헤드셋/);
  assert.deepEqual(qa.teamComedy(pair).props,[concert?'photocard':'heart','headset']);
  const {headset,button,thruster}=qa.COMIC_EXTRAS;
  const q={canvas:{width:360,height:640}},flip=pair[1]===1;
  const pose=age=>qa.comicStorySprites(q,{x:160,y:300,k:2,alpha:1},{u:.35},age,'super',1,flip,100);
  assert.deepEqual(pose(100).map(p=>p.prop),[thruster,thruster]);
  assert.notDeepEqual(pose(100),pose(200));
  for(let age=0;age<5600;age+=100){
   const [a,b]=pose(age);assert(Math.abs(a.x-b.x)>=19);
   assert(a.alpha<=1&&b.alpha<=1);
  }
  qa.drawComicReaction(q,180,400,1,{superJump:true,last:'perfect'},200,{u:.35},1,100,true,'',true,flip);
  const ids=Array.from({length:100},(_,i)=>qa.animationFrame({variant:1,flying:true,u:.31+.00369*i,duration:5.6,superJump:true}));
  assert.deepEqual([...new Set(ids)],[16,17,18,19,20,21,22,23]);
  assert.deepEqual(qa.endPropPoses(1,pair.indexOf(1),750,360,160).map(p=>p.prop),[button,headset,button]);
  await qa.syncCostumeArt({},pair);
  assert(!qa.proGamer(1));assert.deepEqual(render(),['hue-rotate(45deg)',true]);
 }
}


// U03d: collection/mission summaries, preserved data and DOM presentation.
{
 const source=ui.slice(ui.indexOf('function progressOverview('),ui.indexOf('function challenges(){'));
 const qa=new Function(game+effects+source+';return {skyProgressView,masteryProgressView,dailyProgressView,SKY_OBJECTS,CHAR_NAMES,MASTERY_TIERS,TEAMS,teamFor,dailyMissions,dailyState,DAILY_CLEAR_BONUS}')();
 for(let mask=0;mask<(1<<qa.SKY_OBJECTS.length);mask++){
  const view=qa.skyProgressView(mask),known=qa.SKY_OBJECTS.filter(o=>mask&o.bit),unknown=qa.SKY_OBJECTS.filter(o=>!(mask&o.bit)).sort((a,b)=>a.min-b.min||a.cell-b.cell);
  assert.equal(view.count,known.length);assert.equal(view.total,qa.SKY_OBJECTS.length);assert.equal(view.next,unknown[0]);
  for(const tier of view.tiers){assert.equal(tier.known,known.filter(o=>o.tier===tier.tier).length);assert.equal(tier.total,qa.SKY_OBJECTS.filter(o=>o.tier===tier.tier).length)}
 }
 for(let i=0;i<qa.TEAMS.length;i++)for(const fill of [0,99,500,1500]){
  const team=qa.teamFor(i),d={mastery:qa.CHAR_NAMES.map((_,id)=>team.includes(id)?1500:fill)},before=JSON.stringify(d),view=qa.masteryProgressView(d,team);
  assert.equal(view.entries.length,qa.CHAR_NAMES.length);
  assert(view.entries.slice(0,2).every(e=>team.includes(e.id)));
  assert.equal(view.total,qa.CHAR_NAMES.length*(qa.MASTERY_TIERS.length-1));
  assert.equal(view.unlocked,view.entries.reduce((a,b)=>a+b.rank,0));
  if(fill===1500)assert.equal(view.goal,null);else {assert(!view.goal.inTeam);assert(view.goal.remaining>0)}
  assert.equal(JSON.stringify(d),before);
 }
 const initial=qa.masteryProgressView({mastery:[]},qa.teamFor(0));assert(initial.goal.inTeam);assert.equal(initial.goal.remaining,100);
 for(let i=0;i<365;i++){
  const key=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10),missions=qa.dailyMissions(key),pair=missions.find(m=>m.pair)?.pair||qa.teamFor(0),unmatched=qa.TEAMS.find(team=>!pair.every(id=>team.includes(id)));
  for(const paid of [0,1,7,(1<<missions.length)-1])for(const team of [pair,unmatched])for(const locked of [false,true]){
   const d={...qa.dailyState(null,key),paid,allPaid:(paid&7)===7,progress:missions.map((m,j)=>paid&(1<<j)?m.target:Math.floor(m.target/2))},before=JSON.stringify(d);
   const v=qa.dailyProgressView(d,locked?'2020-01-01':key,team);
   assert.equal(v.locked,locked);assert.equal(v.paidCount,missions.filter((m,j)=>paid&(1<<j)).length);
   assert.equal(v.baseDone,[0,1,2].filter(j=>paid&(1<<j)).length);
   assert.equal(v.total,missions.reduce((n,m)=>n+m.reward,qa.DAILY_CLEAR_BONUS));
   assert.equal(v.earned,missions.reduce((n,m,j)=>n+(paid&(1<<j)?m.reward:0),d.allPaid?qa.DAILY_CLEAR_BONUS:0));
   for(const r of v.rows){assert.equal(r.pairReady,!r.m.pair||r.m.pair.every(id=>team.includes(id)));assert.equal(r.paid,Boolean(paid&(1<<r.i)))}
   if(locked||paid===(1<<missions.length)-1)assert.equal(v.goal,null);
   assert.equal(JSON.stringify(d),before);
  }
 }
 const render=new Function('data','key',game+effects+
  ";let page='';const formatScore=n=>String(n),formatHeight=formatAltitude;const menuPage=(title,body,kind)=>{page=body;assertKind(kind)};const assertKind=k=>{if(k!=='progress')throw Error(k)};const collectionTabs=()=>'';const wireCollectionTabs=()=>{};const challenges=()=>{};const $=()=>({width:192,height:144,getContext:()=>({fillRect(){},drawImage(){}})});const persist=()=>true;dailyKey=()=>key;sprite=()=>{};art.ready=true;"+
  source+';return {collection:()=>{collection();return page},mastery:()=>{masteryCollection();return page},daily:()=>{dailyChallenges();return page}}');
 const key='2027-01-03',d={skySeen:0,mastery:[],team:0,coins:25,daily:qa.dailyState(null,key)},view=render(d,key),before=JSON.stringify(d);
 const sky=view.collection();assert.match(sky,/확률 등장/);assert.match(sky,/일반 <b>0\/5/);assert.match(sky,/aria-label="발견 수집 진행률"/);assert.equal((sky.match(/id="collect\d+"/g)||[]).length,9);assert.doesNotMatch(sky,/헬리콥터/);
 const mastery=view.mastery();assert.match(mastery,/다음 칭호/);assert.equal((mastery.match(/data-team="true"/g)||[]).length,2);assert.equal((mastery.match(/id="mastery\d+"/g)||[]).length,12);
 const daily=view.daily();assert.match(daily,/지급 코인 \/ 전체 보상/);assert.match(daily,/aria-label="기본 미션 올클리어 진행률"/);assert.match(daily,/추천 미션/);assert.equal(JSON.stringify(d),before);
 const old=render(d,'2020-01-01').daily();assert.match(old,/날짜 확인 필요/);assert.doesNotMatch(old,/추천 미션/);assert.equal(JSON.stringify(d),before);
 d.skySeen=(1<<qa.SKY_OBJECTS.length)-1;d.mastery=qa.CHAR_NAMES.map(()=>1500);assert.match(view.collection(),/도감 수집 완료/);assert.match(view.mastery(),/모든 캐릭터 칭호 수집 완료/);
 assert.match(html,/@media\(max-width:359px\)\{#pageBody \.goalCollectionGrid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(html,/@media\(min-width:600px\)\{#pageBody \.goalCollectionGrid\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
}
console.log('PASS U03d collection masks, team mastery, 365 daily schedules, responsive progress and read-only rendering');

// U07: run opt-in browser QA on CI with the installed Chromium executable.
// Missing browser is an explicit skip, not a successful layout test.
if(process.env.CI==='true'||process.env.JUMP_UP_BROWSER_QA==='1'){
 runQa(process.execPath,[qaPath(new URL('./tools/browser-layout-qa.mjs',import.meta.url))],{stdio:'inherit',timeout:240000});
}
{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,repairVendor,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS,drawComicReaction}')(CostumeTestImage);
 for(const pair of [[2,8],[8,2]]){
  await qa.syncCostumeArt({costumeEquipped:{2:'vendor-repair'}},pair);
  assert(qa.repairVendor(2));assert.match(qa.selectionGag(2)[0],/드라이버/);
  assert.deepEqual(qa.teamComedy(pair).props,['screw','prop']);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>qa.animationFrame({variant:2,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',4,480,460),[36,37,38,39]);
  assert.deepEqual(poses('miss',8,0,430),[40,41,42,43,44,45,46,47]);
  const {cable,screw}=qa.COMIC_EXTRAS;
  assert.deepEqual(qa.endPropPoses(2,pair.indexOf(2),750,360,160).map(p=>p.prop),[screw,cable,screw]);
  const angles=[],q={canvas:{width:360,height:760},save(){},restore(){},translate(){},rotate(a){angles.push(a)},fillRect(){}};
  for(const quiet of [true,false]){
   qa.drawComicReaction(q,180,420,1,{superJump:true,last:'perfect'},200,{u:.3},2,120,quiet,'',true,pair[1]===2);
   assert.equal(angles.length,quiet?0:2);
  }
  assert(angles.every(a=>pair[1]===2?a<0:a>0));
  await qa.syncCostumeArt({},pair);
  assert(!qa.repairVendor(2));assert.equal(qa.teamComedy(pair).props[0],'prop');
 }
}
{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,chickenMascot,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS,drawComicReaction}')(CostumeTestImage);
 for(const pair of [[7,9],[9,7]]){
  await qa.syncCostumeArt({costumeEquipped:{7:'chicken-mascot'}},pair);
  assert(qa.chickenMascot(7));assert.match(qa.selectionGag(7)[0],/달걀/);
  assert.deepEqual(qa.teamComedy(pair).props,['egg','muscle']);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>qa.animationFrame({variant:7,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',5,480,460),[39,40,41,42,43]);
  assert.deepEqual(poses('miss',4,0,430),[44,45,46,47]);
  const {feather,fluff}=qa.COMIC_EXTRAS;
  assert.deepEqual(qa.endPropPoses(7,pair.indexOf(7),750,360,160).map(p=>p.prop),[fluff,feather,fluff]);
  const angles=[],q={canvas:{width:360,height:760},save(){},restore(){},translate(){},rotate(a){angles.push(a)},fillRect(){}};
  for(const quiet of [true,false]){
   qa.drawComicReaction(q,180,420,1,{superJump:true,last:'perfect'},200,{u:.3},7,120,quiet,'',true,pair[1]===7);
   assert.equal(angles.length,quiet?0:2);
  }
  assert(angles.every(a=>pair[1]===7?a<0:a>0));
  await qa.syncCostumeArt({},pair);
  assert(!qa.chickenMascot(7));assert.equal(qa.teamComedy(pair).props[0],'prop');
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,expressCourier,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS,drawComicReaction}')(CostumeTestImage);
 for(const pair of [[8,2],[2,8]]){
  await qa.syncCostumeArt({costumeEquipped:{8:'courier-express'}},pair);
  assert(qa.expressCourier(8));assert.match(qa.selectionGag(8)[0],/특급/);
  assert.deepEqual(qa.teamComedy(pair).props,['prop','waybill']);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>qa.animationFrame({variant:8,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',6,480,460),[38,39,40,41,42,43]);
  assert.deepEqual(poses('miss',4,0,430),[44,45,46,47]);
  const {waybill,stamp}=qa.COMIC_EXTRAS;
  assert.deepEqual(qa.endPropPoses(8,pair.indexOf(8),750,360,160).map(p=>p.prop),[waybill,stamp,waybill]);
  let pixels=0;
  const q={canvas:{width:360,height:760},save(){},restore(){},fillRect(){pixels++}};
  for(const quiet of [true,false]){
   qa.drawComicReaction(q,180,420,1,{superJump:true,last:'perfect'},200,{u:.3},8,120,quiet,'',true,pair[1]===8);
   assert.equal(pixels>0,!quiet);
  }
  await qa.syncCostumeArt({costumeEquipped:{2:'vendor-repair',8:'courier-express'}},pair);
  assert.deepEqual(qa.teamComedy(pair).props,['screw','waybill']);
  await qa.syncCostumeArt({},pair);
  assert(!qa.expressCourier(8));assert.deepEqual(qa.teamComedy(pair).props,['prop','prop']);
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,gymBuilder,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS,drawComicReaction}')(CostumeTestImage);
 for(const pair of [[9,7],[7,9]]){
  await qa.syncCostumeArt({costumeEquipped:{9:'gym-builder'}},pair);
  assert(qa.gymBuilder(9));assert.match(qa.selectionGag(9)[0],/심사/);
  assert.deepEqual(qa.teamComedy(pair).props,['prop','contestant']);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>qa.animationFrame({variant:9,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',6,480,460),[38,39,40,41,42,43]);
  assert.deepEqual(poses('miss',4,0,430),[44,45,46,47]);
  const {podium,contestant}=qa.COMIC_EXTRAS;
  assert.deepEqual(qa.endPropPoses(9,pair.indexOf(9),424,360,160),[]);
  assert.equal(qa.endPropPoses(9,pair.indexOf(9),425,360,160).length,2);
  assert.deepEqual(qa.endPropPoses(9,pair.indexOf(9),750,360,160).map(p=>p.prop),[podium,contestant]);
  for(const quiet of [true,false]){
   const [base,bib]=qa.endPropPoses(9,pair.indexOf(9),quiet?0:900,360,160,quiet);
   assert.equal(base.x,bib.x);assert.equal(base.y+2*base.k,bib.y+8*bib.k);
  }
  let pixels=0;
  const q={canvas:{width:360,height:760},save(){},restore(){},fillRect(){pixels++}};
  for(const quiet of [true,false]){
   qa.drawComicReaction(q,180,420,1,{superJump:true,last:'perfect'},200,{u:.3},9,120,quiet,'',true,pair[1]===9);
   assert.equal(pixels>0,!quiet);
  }
  await qa.syncCostumeArt({costumeEquipped:{7:'chicken-mascot',9:'gym-builder'}},pair);
  assert.deepEqual(qa.teamComedy(pair).props,['egg','contestant']);
  await qa.syncCostumeArt({},pair);
  assert(!qa.gymBuilder(9));assert.deepEqual(qa.teamComedy(pair).props,['prop','muscle']);
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,nightShift,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS,drawComicReaction}')(CostumeTestImage);
 for(const pair of [[10,0],[0,10]]){
  await qa.syncCostumeArt({costumeEquipped:{10:'pc-night'}},pair);
  assert(qa.nightShift(10));assert.match(qa.selectionGag(10)[0],/야간/);
  assert.deepEqual(qa.teamComedy(pair).props,['prop','nightClock']);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>qa.animationFrame({variant:10,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',6,480,460),[38,39,40,41,42,43]);
  assert.deepEqual(poses('miss',4,0,430),[44,45,46,47]);
  const {sleepZ,nightClock}=qa.COMIC_EXTRAS;
  assert.deepEqual(qa.endPropPoses(10,pair.indexOf(10),750,360,160).map(p=>p.prop),[sleepZ,nightClock,sleepZ]);
  const angles=[],q={canvas:{width:360,height:760},save(){},restore(){},translate(){},rotate(a){angles.push(a)},fillRect(){}};
  for(const quiet of [true,false]){
   qa.drawComicReaction(q,180,420,1,{superJump:true,last:'perfect'},200,{u:.3},10,120,quiet,'',true,pair[1]===10);
   assert.equal(angles.length,quiet?0:2);
  }
  assert(angles.every(a=>pair[1]===10?a<0:a>0));
  await qa.syncCostumeArt({costumeEquipped:{0:'red-festival',10:'pc-night'}},pair);
  assert.deepEqual(qa.teamComedy(pair).props,['fan','nightClock']);
  await qa.syncCostumeArt({},pair);
  assert(!qa.nightShift(10));assert.deepEqual(qa.teamComedy(pair).props,['prop','ramen']);
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,onLeave,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS,drawComicReaction}')(CostumeTestImage);
 for(const pair of [[11,6],[6,11]]){
  await qa.syncCostumeArt({costumeEquipped:{11:'reserve-leave'}},pair);
  assert(qa.onLeave(11));assert.match(qa.selectionGag(11)[0],/휴가/);
  assert.deepEqual(qa.teamComedy(pair).props,['prop','railPass']);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>qa.animationFrame({variant:11,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',6,480,460),[38,39,40,41,42,43]);
  assert.deepEqual(poses('miss',4,0,430),[44,45,46,47]);
  const {railPass,returnDate}=qa.COMIC_EXTRAS;
  assert.deepEqual(qa.endPropPoses(11,pair.indexOf(11),750,360,160).map(p=>p.prop),[railPass,returnDate,railPass]);
  const angles=[],q={canvas:{width:360,height:760},save(){},restore(){},translate(){},rotate(a){angles.push(a)},fillRect(){}};
  for(const quiet of [true,false]){
   qa.drawComicReaction(q,180,420,1,{superJump:true,last:'perfect'},200,{u:.3},11,120,quiet,'',true,pair[1]===11);
   assert.equal(angles.length,quiet?0:2);
  }
  assert(angles.every(a=>pair[1]===11?a<0:a>0));
  await qa.syncCostumeArt({costumeEquipped:{6:'yogurt-market',11:'reserve-leave'}},pair);
  assert.deepEqual(qa.teamComedy(pair).props,['cabbage','railPass']);
  await qa.syncCostumeArt({},pair);
  assert(!qa.onLeave(11));assert.deepEqual(qa.teamComedy(pair).props,['prop','whistle']);
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,heroBoss,vacationBoss,selectionGag,teamComedy,animationFrame,endPropPoses,END_PROP_EXTRA}')(CostumeTestImage);
 for(const pair of [[4,5],[5,4]]){
  await qa.syncCostumeArt({costumeEquipped:{4:'boss-hero',5:'student-sports'}},pair);
  assert(qa.heroBoss(4));assert.match(qa.selectionGag(4)[0],/망토/);
  assert.deepEqual(qa.teamComedy(pair).props,['heroPin','toast']);
  const poses=(last,start,duration)=>Array.from({length:6},(_,i)=>qa.animationFrame({variant:4,last,combo:5,age:start+(i+.5)*duration/6}));
  assert.deepEqual(poses('perfect',480,460),[36,37,38,39,40,41]);
  assert.deepEqual(poses('miss',0,430),[42,43,44,45,46,47]);
  const wig=(age,quiet=false)=>qa.endPropPoses(4,pair.indexOf(4),age,360,160,quiet).filter(p=>p.prop===qa.END_PROP_EXTRA.wig).length;
  assert.equal(wig(283),0);assert.equal(wig(284),1);assert.equal(wig(0,true),1);
  await qa.syncCostumeArt({costumeEquipped:{4:'boss-vacation'}},pair);
  assert(qa.vacationBoss(4)&&!qa.heroBoss(4));
  await qa.syncCostumeArt({},pair);
  assert(!qa.heroBoss(4));assert.deepEqual(qa.teamComedy(pair).props,['wig','paper']);
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,drawAgentBottle,yogurtAgent,marketVendor,selectionGag,teamComedy,animationFrame,endPropPoses,COMIC_EXTRAS,drawComicReaction}')(CostumeTestImage);
 for(const pair of [[6,11],[11,6]]){
  await qa.syncCostumeArt({costumeEquipped:{6:'yogurt-agent',11:'reserve-leave'}},pair);
  assert(qa.yogurtAgent(6));assert.match(qa.selectionGag(6)[0],/냉기/);
  assert.deepEqual(qa.teamComedy(pair).props,['coldPod','railPass']);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>qa.animationFrame({variant:6,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',5,480,460),[40,41,42,43,44]);
  assert.deepEqual(poses('miss',3,0,430),[45,46,47]);
  const {frostStar,coldPod}=qa.COMIC_EXTRAS;
  assert.deepEqual(qa.endPropPoses(6,pair.indexOf(6),750,360,160).map(p=>p.prop),[frostStar,coldPod,frostStar]);
  let pixels=0;
  const q={canvas:{width:360,height:760},save(){},restore(){},fillRect(){pixels++}};
  for(const quiet of [true,false]){
   qa.drawComicReaction(q,180,420,1,{superJump:true,last:'perfect'},200,{u:.3},6,120,quiet,'',true,pair[1]===6);
   assert.equal(pixels>0,!quiet);
  }
  const flip=pair[1]===6;
  for(const id of [17,18,22,26,27]){
   const points=[];
   const canvas={canvas:q.canvas,fillRect(x,y){points.push([x,y])}};
   qa.drawAgentBottle(canvas,180,420,1,id,.5,flip,120,false);
   assert.equal(points.length>0,id>=18&&id<27);
   assert(points.every(([x,y])=>(flip?x<150:x>210)&&y>120));
   const count=points.length;
   qa.drawAgentBottle(canvas,180,180,1,id,.5,flip,120,false);
   assert.equal(points.length,count);
  }
  await qa.syncCostumeArt({costumeEquipped:{6:'yogurt-market'}},pair);
  assert(qa.marketVendor(6)&&!qa.yogurtAgent(6));
  await qa.syncCostumeArt({},pair);
  assert(!qa.yogurtAgent(6));assert.deepEqual(qa.teamComedy(pair).props,['prop','whistle']);
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,fanManager,concertFan,selectionGag,teamComedy,animationFrame,drawScheduleSteps}')(CostumeTestImage);
 for(const pair of [[3,1],[1,3]]){
  await qa.syncCostumeArt({costumeEquipped:{3:'fan-manager',1:'blue-pro'}},pair);
  assert(qa.fanManager(3));assert.match(qa.selectionGag(3)[0],/일정표/);
  assert.deepEqual(qa.teamComedy(pair).props,['walkie','headset']);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>qa.animationFrame({variant:3,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',6,480,460),[38,39,40,39,38,37]);
  assert.deepEqual(poses('miss',4,0,430),[44,45,46,47]);
  const flip=pair[1]===3,points=[];
  const q={canvas:{width:360,height:760},save(){},restore(){},fillRect(x,y){points.push([x,y])}};
  qa.drawScheduleSteps(q,180,420,1,.45,flip,120);
  assert.equal(points.length,12);
  assert(points.every(([x,y])=>y>420&&(flip?x>180:x<180)));
  for(const [foot,u] of [[420,.7],[755,.45],[10,.45]])qa.drawScheduleSteps(q,180,foot,1,u,flip,120);
  assert.equal(points.length,12);
  await qa.syncCostumeArt({costumeEquipped:{3:'fan-concert'}},pair);
  assert(qa.concertFan(3)&&!qa.fanManager(3));
  await qa.syncCostumeArt({},pair);
  assert(!qa.fanManager(3));assert.deepEqual(qa.teamComedy(pair).props,['heart','prop']);
 }
}

{
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,studyWizard,sportsStudent,selectionGag,teamComedy,animationFrame,drawComicReaction}')(CostumeTestImage);
 for(const pair of [[5,4],[4,5]]){
  await qa.syncCostumeArt({costumeEquipped:{5:'student-wizard',4:'boss-hero'}},pair);
  assert(qa.studyWizard(5));assert.match(qa.selectionGag(5)[0],/암기/);
  assert.deepEqual(qa.teamComedy(pair).props,['heroPin','spellbook']);
  const pose=(age,flying=false,last='perfect')=>qa.animationFrame({variant:5,last,studentCue:'super',age,u:.5,flying});
  assert.equal(pose(0,true),20);assert.equal(pose(640),41);
  assert.deepEqual([0,200,400,600].map(t=>pose(t,false,'miss')),[44,45,46,47]);
  const flip=pair[1]===5,points=[];
  const q={canvas:{width:360,height:760},save(){},restore(){},fillRect(x,y){points.push([x,y])}};
  const draw=(quiet,flying,foot=420)=>qa.drawComicReaction(q,180,foot,1,{last:'perfect'},720,{u:.5},5,120,quiet,'super',flying,flip);
  draw(true,true);draw(false,true,90);assert.equal(points.length,0);
  draw(false,true);assert(points.length>20&&points.some(([x])=>flip?x>220:x<140));
  const ink=[];
  q.fillRect=function(x,y){if(this.fillStyle==='#fff29e')ink.push([x,y])};
  draw(false,true);
  const left=Math.min(...ink.map(([x])=>x));
  const firstRow=ink.filter(([,y])=>y===410).map(([x])=>(x-left)/2).sort((a,b)=>a-b);
  assert.deepEqual(firstRow,[1,5,6,10,11,12]);
  q.fillRect=(x,y)=>points.push([x,y]);
  points.length=0;draw(false,false);assert(points.length>20&&points.every(([,y])=>y<330));
  await qa.syncCostumeArt({costumeEquipped:{5:'student-sports'}},pair);
  assert(qa.sportsStudent(5)&&!qa.studyWizard(5));assert.equal(pose(0,true),20);
  await qa.syncCostumeArt({},pair);
  assert(!qa.studyWizard(5));assert.deepEqual(qa.teamComedy(pair).props,['wig','paper']);
 }
}

{
 const chef=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,pcChef,nightShift,selectionGag,teamComedy,clipFrame,animationFrame,comicStorySprites}')(CostumeTestImage);
 for(const pair of [[0,10],[10,0]]){
  for(const [outfit,prop] of [['red-default','prop'],['red-festival','fan'],['red-hero','glowSword'],['red-demon','ember']]){
   await chef.syncCostumeArt({costumeEquipped:{0:outfit,10:'pc-chef'}},pair);
   assert(chef.pcChef(10)&&!chef.nightShift(10));
   assert.match(chef.selectionGag(10)[0],/면발/);
   assert.deepEqual(chef.teamComedy(pair).props,[prop,'wok']);
  }
  const fly=(superJump,quiet=false)=>chef.animationFrame({variant:10,flying:true,u:.5,superJump,quiet});
  assert.equal(fly(true),35);assert.equal(fly(false),20);assert.equal(fly(true,true),20);
  const burst=chef.comicStorySprites({canvas:{width:360,height:640}},{x:180,y:210,k:2,alpha:1},{u:.38},320,"super",10,pair[1]===10,100);
  assert.equal(burst.length,3);assert(burst.every(p=>p.y>=104&&p.x>=3&&p.x+8*p.k<=357));
  for(const [name,start,n] of [['land',29,4],['wok',33,5],['success',38,6],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(chef.clipFrame(name,(i+.5)/n,false,10),start+i);
  await chef.syncCostumeArt({costumeEquipped:{10:'pc-night'}},pair);
  assert(chef.nightShift(10)&&!chef.pcChef(10));
  assert.equal(chef.clipFrame('land',1,false,10),37);
  await chef.syncCostumeArt({},pair);assert(!chef.pcChef(10));
 }
 const space=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,spaceYogurt,yogurtAgent,selectionGag,teamComedy,clipFrame,animationFrame,comicStorySprites}')(CostumeTestImage);
 for(const pair of [[0,6],[6,0]]){
  await space.syncCostumeArt({costumeEquipped:{6:'yogurt-space'}},pair);
  assert(space.spaceYogurt(6)&&!space.yogurtAgent(6));
  assert.match(space.selectionGag(6)[0],/무중력/);
  const fly=(superJump,quiet=false)=>space.animationFrame({variant:6,flying:true,u:.5,superJump,quiet});
  assert.equal(fly(true),35);assert.equal(fly(false),20);assert.equal(fly(true,true),20);
  for(const [name,start,n] of [['land',29,4],['meteor',33,5],['success',38,6],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(space.clipFrame(name,(i+.5)/n,false,6),start+i);
  await space.syncCostumeArt({costumeEquipped:{6:'yogurt-agent'}},pair);
  assert(space.yogurtAgent(6)&&!space.spaceYogurt(6));
  assert.equal(space.clipFrame('land',1,false,6),39);
  await space.syncCostumeArt({},pair);assert(!space.spaceYogurt(6));
 }
 const star=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,worldStar,fanManager,selectionGag,teamComedy,clipFrame,animationFrame,comicStorySprites}')(CostumeTestImage);
 for(const pair of [[0,3],[3,0]]){
  await star.syncCostumeArt({costumeEquipped:{3:'fan-star'}},pair);
  assert(star.worldStar(3)&&!star.fanManager(3));
  assert.match(star.selectionGag(3)[0],/공중/);
  const fly=(superJump,quiet=false)=>star.animationFrame({variant:3,flying:true,u:.5,superJump,quiet});
  assert.equal(fly(true),35);assert.equal(fly(false),20);assert.equal(fly(true,true),20);
  for(const [name,start,n] of [['land',29,4],['spotlight',33,5],['success',38,6],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(star.clipFrame(name,(i+.5)/n,false,3),start+i);
  await star.syncCostumeArt({costumeEquipped:{3:'fan-manager'}},pair);
  assert(star.fanManager(3)&&!star.worldStar(3));
  assert.equal(star.clipFrame('land',1,false,3),37);
  await star.syncCostumeArt({},pair);assert(!star.worldStar(3));
 }
 const research=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,researchStudent,studyWizard,selectionGag,teamComedy,clipFrame,animationFrame,comicStorySprites}')(CostumeTestImage);
 for(const pair of [[0,5],[5,0]]){
  await research.syncCostumeArt({costumeEquipped:{5:'student-research'}},pair);
  assert(research.researchStudent(5)&&!research.studyWizard(5));
  assert.match(research.selectionGag(5)[0],/행성/);
  const fly=(superJump,quiet=false)=>research.animationFrame({variant:5,flying:true,u:.5,superJump,quiet});
  assert.equal(fly(true),35);assert.equal(fly(false),20);assert.equal(fly(true,true),20);
  assert.equal(research.animationFrame({variant:5,studentGameOver:true}),47);
  assert.equal(research.animationFrame({variant:5,flying:true,u:.5,superJump:true,studentCue:'super'}),35);
  for(const [name,start,n] of [['land',29,4],['rocket',33,5],['success',38,6],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(research.clipFrame(name,(i+.5)/n,false,5),start+i);
  await research.syncCostumeArt({costumeEquipped:{5:'student-wizard'}},pair);
  assert(research.studyWizard(5)&&!research.researchStudent(5));
  assert.equal(research.clipFrame('land',1,false,5),37);
  await research.syncCostumeArt({},pair);assert(!research.researchStudent(5));
 }
 const demon=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,redDemon,redHero,selectionGag,teamComedy,clipFrame,animationFrame,comicStorySprites}')(CostumeTestImage);
 for(const pair of [[0,10],[10,0]]){
  await demon.syncCostumeArt({costumeEquipped:{0:'red-demon'}},pair);
  assert(demon.redDemon(0)&&!demon.redHero(0));
  assert.match(demon.selectionGag(0)[0],/불꽃/);
  assert.equal(demon.teamComedy(pair).props[0],'ember');
  const fly=(superJump,quiet=false)=>demon.animationFrame({variant:0,flying:true,u:.5,superJump,quiet});
  assert.equal(fly(true),35);assert.equal(fly(false),20);assert.equal(fly(true,true),20);
  for(const [name,start,n] of [['land',29,4],['dragon',33,5],['success',38,6],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(demon.clipFrame(name,(i+.5)/n,false,0),start+i);
  await demon.syncCostumeArt({costumeEquipped:{0:'red-hero'}},pair);
  assert(demon.redHero(0)&&!demon.redDemon(0));
  assert.equal(demon.clipFrame('land',1,false,0),37);
  await demon.syncCostumeArt({},pair);assert(!demon.redDemon(0));
 }
 const deity=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,blueGod,blueCyber,selectionGag,teamComedy,clipFrame,animationFrame,comicStorySprites}')(CostumeTestImage);
 for(const pair of [[3,1],[1,3]]){
  await deity.syncCostumeArt({costumeEquipped:{1:'blue-god'}},pair);
  assert(deity.blueGod(1)&&!deity.blueCyber(1));
  assert.match(deity.selectionGag(1)[0],/픽셀/);
  assert.equal(deity.teamComedy(pair).props[1],'pixelHalo');
  const fly=(superJump,quiet=false)=>deity.animationFrame({variant:1,flying:true,u:.5,superJump,quiet});
  assert.equal(fly(true),35);assert.equal(fly(false),20);assert.equal(fly(true,true),20);
  for(const [name,start,n] of [['land',29,4],['orbit',33,5],['success',38,6],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(deity.clipFrame(name,(i+.5)/n,false,1),start+i);
  await deity.syncCostumeArt({costumeEquipped:{1:'blue-cyber'}},pair);
  assert(deity.blueCyber(1)&&!deity.blueGod(1));
  assert.equal(deity.clipFrame('land',1,false,1),37);
  await deity.syncCostumeArt({},pair);assert(!deity.blueGod(1));
 }
 const emperor=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,vendorEmperor,robotVendor,selectionGag,teamComedy,clipFrame,animationFrame,comicStorySprites}')(CostumeTestImage);
 for(const pair of [[2,8],[8,2]]){
  await emperor.syncCostumeArt({costumeEquipped:{2:'vendor-emperor'}},pair);
  assert(emperor.vendorEmperor(2)&&!emperor.robotVendor(2));
  assert.match(emperor.selectionGag(2)[0],/가전/);
  assert.equal(emperor.teamComedy(pair).props[0],'goldRemote');
  const fly=(superJump,quiet=false)=>emperor.animationFrame({variant:2,flying:true,u:.5,superJump,quiet});
  assert.equal(fly(true),35);assert.equal(fly(false),20);assert.equal(fly(true,true),20);
  for(const [name,start,n] of [['land',29,4],['parade',33,5],['success',38,6],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(emperor.clipFrame(name,(i+.5)/n,false,2),start+i);
  await emperor.syncCostumeArt({costumeEquipped:{2:'vendor-robot'}},pair);
  assert(emperor.robotVendor(2)&&!emperor.vendorEmperor(2));
  assert.equal(emperor.clipFrame('land',1,false,2),35);
  await emperor.syncCostumeArt({},pair);assert(!emperor.vendorEmperor(2));
 }
 const legends=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,legendOutfit,selectionGag,animationFrame,clipFrame,LEGEND_PROPS,COMIC_EXTRAS}')(CostumeTestImage);
 for(const c of published.filter(c=>c.tier===3&&c.character>=7)){
  const v=c.character;
  for(const pair of [[0,v],[v,0]]){
   await legends.syncCostumeArt({costumeEquipped:{[v]:c.id}},pair);
   assert.equal(legends.legendOutfit(v),c.id);
   assert.equal(legends.selectionGag(v)[3],'super');
   for(const prop of legends.LEGEND_PROPS[c.id])assert(legends.COMIC_EXTRAS[prop],prop);
   for(const [superJump,quiet,expected] of [[true,false,35],[false,false,20],[true,true,20]])
    assert.equal(legends.animationFrame({variant:v,flying:true,u:.5,superJump,quiet}),expected);
   for(const [name,start,n] of [['land',29,4],['super',33,5],['success',38,6],['fail',44,4]])
    for(let i=0;i<n;i++)assert.equal(legends.clipFrame(name,(i+.5)/n,false,v),start+i);
   await legends.syncCostumeArt({},pair);assert.equal(legends.legendOutfit(v),null);
  }
 }
 const gold=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,goldBoss,heroBoss,selectionGag,teamComedy,clipFrame,animationFrame,comicStorySprites}')(CostumeTestImage);
 for(const pair of [[0,4],[4,0]]){
  await gold.syncCostumeArt({costumeEquipped:{4:'boss-gold'}},pair);
  assert(gold.goldBoss(4)&&!gold.heroBoss(4));
  assert.match(gold.selectionGag(4)[0],/금고/);
  const fly=(superJump,quiet=false)=>gold.animationFrame({variant:4,flying:true,u:.5,superJump,quiet});
  assert.equal(fly(true),35);assert.equal(fly(false),20);assert.equal(fly(true,true),20);
  for(const [name,start,n] of [['land',29,4],['fountain',33,5],['success',38,6],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(gold.clipFrame(name,(i+.5)/n,false,4),start+i);
  await gold.syncCostumeArt({costumeEquipped:{4:'boss-hero'}},pair);
  assert(gold.heroBoss(4)&&!gold.goldBoss(4));
  assert.equal(gold.clipFrame('land',1,false,4),35);
  await gold.syncCostumeArt({},pair);assert(!gold.goldBoss(4));
 }
 const trainer=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,drillTrainer,onLeave,selectionGag,teamComedy,clipFrame,animationFrame,comicStorySprites}')(CostumeTestImage);
 for(const pair of [[0,11],[11,0]]){
  await trainer.syncCostumeArt({costumeEquipped:{11:'reserve-trainer'}},pair);
  assert(trainer.drillTrainer(11)&&!trainer.onLeave(11));
  assert.match(trainer.selectionGag(11)[0],/음표/);
  const fly=(superJump,quiet=false)=>trainer.animationFrame({variant:11,flying:true,u:.5,superJump,quiet});
  assert.equal(fly(true),35);assert.equal(fly(false),20);assert.equal(fly(true,true),20);
  for(const [name,start,n] of [['land',29,4],['whistle',33,5],['success',38,6],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(trainer.clipFrame(name,(i+.5)/n,false,11),start+i);
  await trainer.syncCostumeArt({costumeEquipped:{11:'reserve-leave'}},pair);
  assert(trainer.onLeave(11)&&!trainer.drillTrainer(11));
  assert.equal(trainer.clipFrame('land',1,false,11),37);
  await trainer.syncCostumeArt({},pair);assert(!trainer.drillTrainer(11));
 }
 const gym=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,gymHero,gymBuilder,selectionGag,teamComedy,clipFrame,animationFrame}')(CostumeTestImage);
 for(const pair of [[7,9],[9,7]]){
  for(const [outfit,prop] of [['chicken-default','prop'],['chicken-mascot','egg'],['chicken-knight','cloche']]){
   await gym.syncCostumeArt({costumeEquipped:{7:outfit,9:'gym-hero'}},pair);
   assert(gym.gymHero(9)&&!gym.gymBuilder(9));
   assert.match(gym.selectionGag(9)[0],/새총/);
   assert.deepEqual(gym.teamComedy(pair).props,[prop,'powerBand']);
  }
  assert.equal(gym.clipFrame('land',1,false,9),34);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>gym.animationFrame({variant:9,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',9,480,460),[35,36,37,38,39,40,41,42,43]);
  assert.deepEqual(poses('miss',4,0,430),[44,45,46,47]);
  await gym.syncCostumeArt({costumeEquipped:{9:'gym-builder'}},pair);
  assert(gym.gymBuilder(9)&&!gym.gymHero(9));
  assert.equal(gym.clipFrame('land',1,false,9),37);
  await gym.syncCostumeArt({},pair);assert(!gym.gymHero(9));
 }
 const ninja=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,ninjaCourier,expressCourier,selectionGag,teamComedy,clipFrame,drawParcelClones}')(CostumeTestImage);
 for(const pair of [[2,8],[8,2]]){
  for(const [outfit,prop] of [['vendor-default','prop'],['vendor-repair','screw'],['vendor-robot','miniBot']]){
   await ninja.syncCostumeArt({costumeEquipped:{2:outfit,8:'courier-ninja'}},pair);
   assert(ninja.ninjaCourier(8)&&!ninja.expressCourier(8));
   assert.match(ninja.selectionGag(8)[0],/분신/);
   assert.deepEqual(ninja.teamComedy(pair).props,[prop,'shadowBox']);
  }
  const flip=pair[1]===8,points=[],q={canvas:{width:360,height:640},save(){},restore(){},fillRect(x,y){points.push([x,y])}};
  ninja.drawParcelClones(q,180,300,1,.5,flip,100);
  assert.equal(points.length,128);
  assert(points.every(([x])=>flip?x>180:x<180));
  ninja.drawParcelClones(q,180,300,1,.8,flip,100);
  ninja.drawParcelClones(q,180,110,1,.5,flip,100);
  assert.equal(points.length,128);
  assert.equal(ninja.clipFrame('land',1,false,8),36);
  for(const [name,start,n] of [['success',37,7],['fail',44,4]])for(let i=0;i<n;i++)assert.equal(ninja.clipFrame(name,(i+.5)/n,false,8),start+i);
  await ninja.syncCostumeArt({costumeEquipped:{8:'courier-express'}},pair);
  assert(ninja.expressCourier(8)&&!ninja.ninjaCourier(8));
  assert.equal(ninja.clipFrame('land',1,false,8),37);
  await ninja.syncCostumeArt({},pair);assert(!ninja.ninjaCourier(8));
 }
 const knight=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,chickenKnight,chickenMascot,selectionGag,teamComedy,animationFrame,drawTrayGlint}')(CostumeTestImage);
 for(const pair of [[7,9],[9,7]]){
  for(const builder of [false,true]){
   await knight.syncCostumeArt({costumeEquipped:{7:'chicken-knight',9:builder?'gym-builder':'gym-default'}},pair);
   assert(knight.chickenKnight(7)&&!knight.chickenMascot(7));
   assert.match(knight.selectionGag(7)[0],/활공/);
   assert.deepEqual(knight.teamComedy(pair).props,['cloche',builder?'contestant':'muscle']);
  }
  const points=[],q={canvas:{width:360,height:640},save(){},restore(){},fillRect(x,y){points.push([x,y])}};
  for(const u of [.1,.34,.52,.8])knight.drawTrayGlint(q,180,300,1,u,pair[1]===7,100);
  knight.drawTrayGlint(q,180,120,1,.45,false,100);
  assert.equal(points.length,4);
  assert(points.every(([x,y])=>x>125&&x<235&&y>=100));
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>knight.animationFrame({variant:7,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',5,480,460),[39,40,41,42,43]);
  assert.deepEqual(poses('miss',4,0,430),[44,45,46,47]);
  await knight.syncCostumeArt({costumeEquipped:{7:'chicken-mascot'}},pair);
  assert(knight.chickenMascot(7)&&!knight.chickenKnight(7));
  await knight.syncCostumeArt({},pair);assert(!knight.chickenKnight(7));
 }
 const robot=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,robotVendor,repairVendor,selectionGag,teamComedy,animationFrame}')(CostumeTestImage);
 for(const pair of [[2,8],[8,2]]){
  for(const express of [false,true]){
   await robot.syncCostumeArt({costumeEquipped:{2:'vendor-robot',8:express?'courier-express':'courier-default'}},pair);
   assert(robot.robotVendor(2)&&!robot.repairVendor(2));
   assert.match(robot.selectionGag(2)[0],/조립/);
   assert.deepEqual(robot.teamComedy(pair).props,['miniBot',express?'waybill':'prop']);
  }
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>robot.animationFrame({variant:2,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',4,480,460),[36,37,38,39]);
  assert.deepEqual(poses('miss',8,0,430),[40,41,42,43,44,45,46,47]);
  await robot.syncCostumeArt({costumeEquipped:{2:'vendor-repair'}},pair);
  assert(robot.repairVendor(2)&&!robot.robotVendor(2));
  await robot.syncCostumeArt({},pair);assert(!robot.robotVendor(2));
 }
 const cyber=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,blueCyber,proGamer,selectionGag,teamComedy,drawCyberEcho,setSprite(fn){sprite=fn}}')(CostumeTestImage);
 for(const pair of [[1,3],[3,1]]){
  await cyber.syncCostumeArt({costumeEquipped:{1:'blue-cyber'}},pair);
  assert(cyber.blueCyber(1));assert.match(cyber.selectionGag(1)[0],/분신/);
  assert.deepEqual(cyber.teamComedy(pair).props,['prop','cyberPad']);
  for(const [outfit,prop] of [['fan-concert','photocard'],['fan-manager','walkie']]){
   await cyber.syncCostumeArt({costumeEquipped:{1:'blue-cyber',3:outfit}},pair);
   assert.deepEqual(cyber.teamComedy(pair).props,[prop,'cyberPad']);
  }
  const calls=[],flip=pair[1]===1,q={canvas:{width:360},globalAlpha:1,save(){},restore(){this.globalAlpha=1}};
  cyber.setSprite((...args)=>calls.push(args));
  for(const u of [.3,.7])cyber.drawCyberEcho(q,180,400,1,flip,20,u,false);
  assert.equal(calls[0][1]>calls[1][1],flip);
  cyber.drawCyberEcho(q,180,400,1,flip,42,1,false);
  assert.equal(calls[2][6],!flip);
  cyber.drawCyberEcho(q,180,400,1,flip,47,1,false);
  cyber.drawCyberEcho(q,180,400,1,flip,20,.5,true);
  assert.equal(calls.length,3);
  await cyber.syncCostumeArt({costumeEquipped:{1:'blue-pro'}},pair);
  assert(cyber.proGamer(1)&&!cyber.blueCyber(1));
  await cyber.syncCostumeArt({},pair);assert(!cyber.blueCyber(1));
 }
 const qa=new Function('Image',game+effects+selectGagSource+';return {syncCostumeArt,redHero,festivalRed,selectionGag,teamComedy,animationFrame,drawCapeWake,stanceOffset}')(CostumeTestImage);
 for(const pair of [[0,10],[10,0]]){
  await qa.syncCostumeArt({costumeEquipped:{0:'red-hero',10:'pc-night'}},pair);
  assert(qa.redHero(0));assert.match(qa.selectionGag(0)[0],/돌진/);
  assert.deepEqual(qa.teamComedy(pair).props,['glowSword','nightClock']);
  assert.equal(qa.stanceOffset(0,0,1),0);
  const poses=(last,n,start,duration)=>Array.from({length:n},(_,i)=>qa.animationFrame({variant:0,last,combo:5,age:start+(i+.5)*duration/n}));
  assert.deepEqual(poses('perfect',6,480,460),[38,39,40,41,42,43]);
  assert.deepEqual(poses('miss',4,0,430),[44,45,46,47]);
  const flip=pair[1]===0,points=[];
  const q={canvas:{width:360,height:760},save(){},restore(){},fillRect(x,y){points.push([x,y])}};
  qa.drawCapeWake(q,180,420,1,.5,flip,120);
  assert.equal(points.length,18);assert(points.every(([x])=>flip?x>200:x<160));
  for(const [foot,u] of [[420,.85],[780,.45],[10,.45]])qa.drawCapeWake(q,180,foot,1,u,flip,120);
  assert.equal(points.length,18);
  await qa.syncCostumeArt({costumeEquipped:{0:'red-festival'}},pair);
  assert(qa.festivalRed(0)&&!qa.redHero(0));
  await qa.syncCostumeArt({},pair);
  assert(!qa.redHero(0));assert.deepEqual(qa.teamComedy(pair).props,['prop','ramen']);
 }
}

// Ordinary-flight comedy reads the same clock as the player and never changes a run.
{
 const qa=new Function(game+effects+';return {art,makeGame,flightComedy,flightAct,drawFlightProp}')();
 const g=qa.makeGame(0),cue=(u=.5,quiet=false,ready=0)=>qa.flightComedy(g,u,quiet,ready);
 assert.equal(cue(),null);
 qa.art.jumpProps={};
 for(const off of [cue(.15),cue(.79),cue(.5,true),cue(.5,false,1)])assert.equal(off,null);
 for(const key of ['done','ending','superJump','practiceGate']){
  const old=g[key];g[key]=true;assert.equal(cue(),null);g[key]=old;
 }
 for(let turn=0;turn<2;turn++){
  const takes=new Set();
  for(let n=0;n<3;n++){
   g.impacts=2*n+turn;
   const before=JSON.stringify(g);
   takes.add(cue().take);
   for(const u of [.16,.32,.51,.63,.78]){
    const beat=cue(u);
    if(beat.take===1){
     assert.equal(cue(.47).back,0);
     assert.equal(cue(.69).back,1);
     assert(cue(.69).duck>.99);
    }else assert.equal(beat.duck,0);
    for(let v=0;v<12;v++){
     const act=qa.flightAct(v,beat);
     let count=0;
     const q={canvas:{width:320,height:520},globalAlpha:1,save(){},restore(){},scale(){},
      rotate(a){assert(Number.isFinite(a))},
      translate(x,y){const r=act.size*(beat.take===2 ? .76+.55*beat.hit : beat.take===1 ? .65+.35*(Math.min(1,beat.t/.5)-beat.back) : 1)*Math.SQRT1_2;
       assert(x>=r&&x<=320-r&&y>=184+r&&y<=520-r)},
      drawImage(img,x,y,w,h){assert.equal(img,qa.art.jumpProps);assert.deepEqual([x,y,w,h],[v%4*128,(v>>2)*128,128,128]);count++}};
     qa.drawFlightProp(q,turn?260:60,312,1,!!turn,v,beat,act,184,turn?60:260,455);
     assert.equal(count,1);
    }
   }
   assert.equal(JSON.stringify(g),before);
  }
  assert.equal(takes.size,3);
 }
 console.log('PASS ordinary flight comedy: 12 props, 3 takes, both slots, quiet/ready guards and immutable play state');
}

{
 const qa=new Function(game+effects+';return {art,activeCostumeArt,bodyGagFrame,drawBodyGag}')();
 const frame=(v,t)=>qa.bodyGagFrame(v,{t});
 assert.equal(frame(5,.2),null);
 const sheet=readFileSync(new URL('./app/src/main/assets/body-gags.png',import.meta.url));
 assert.deepEqual([sheet.readUInt32BE(16),sheet.readUInt32BE(20)],[4*192,13*192]);
 qa.art.bodyGags={};
 assert.equal(qa.bodyGagFrame(5,null),null);
 assert.equal(frame(12,.2),null);
 for(const [row,v] of [5,1,10,4,9,11,0,2,3,6,7,8].entries()){
  for(const [col,t] of [.05,.33,.6,.9].entries()){
   assert.deepEqual(frame(v,t),{row,col});
   for(const flip of [false,true]){
    let mirrored=false,drawn=false;
    qa.drawBodyGag({save(){},restore(){},translate(){},scale(x){mirrored=x===-1},
     drawImage(img,x,y,w,h){drawn=true;assert.equal(img,qa.art.bodyGags);
      assert.deepEqual([x,y,w,h],[col*192,row*192,192,192])}},60,240,1,flip,frame(v,t));
    assert.equal(mirrored,flip);
    assert(drawn);
   }
  }
  qa.activeCostumeArt.set(v,{});
  assert.equal(frame(v,.5),null);
 }
 qa.activeCostumeArt.set(10,{id:'pc-chef'});
 assert.deepEqual(frame(10,.9),{row:12,col:3});
 console.log('PASS 12 body gags, 48 base poses, mirrored sides and costume fallback');
}

{
 const qa=new Function(game+effects+';return {art,COSTUMES,activeCostumeArt,bodyGagFrame,drawBodyGag}')();
 const sheet=readFileSync(new URL('./app/src/main/assets/outfit-gags.png',import.meta.url));
 assert.deepEqual([sheet.readUInt32BE(16),sheet.readUInt32BE(20)],[640,2080]);
 const extraSheet=readFileSync(new URL('./app/src/main/assets/jump-costumes.png',import.meta.url));
 assert.deepEqual([extraSheet.readUInt32BE(16),extraSheet.readUInt32BE(20)],[512,2816]);
 const extraIds=qa.COSTUMES.filter(c=>[1,2].includes(c.tier)&&!['pc-chef','student-wizard'].includes(c.id))
  .sort((a,b)=>a.tier-b.tier||a.character-b.character).map(c=>c.id);
 assert.equal(extraIds.length,22);
 const rows=new Set();
 for(const {character:v,id,tier} of qa.COSTUMES.filter(c=>c.tier&&c.id!=='pc-chef')){
  qa.activeCostumeArt.set(v,{id});
  const extra=extraIds.includes(id),cell=extra?128:160;
  const key=extra?'jumpCostumes':'outfitGags';
  qa.art[key]=null;
  assert.equal(qa.bodyGagFrame(v,{t:.5}),null);
  qa.art[key]={};
  for(const [col,t] of [.05,.33,.6,.9].entries()){
   const pose=qa.bodyGagFrame(v,{t});
   const row=extra?extraIds.indexOf(id):id==='student-research'?12:v;
   rows.add(key+row);
   assert.deepEqual(pose,extra?{row,col,extra:true}:{row,col,outfit:true});
   for(const flip of [false,true]){
    let drawn=false,mirror=false;
    qa.drawBodyGag({save(){},translate(){},restore(){},scale(x){mirror=x===-1},
     drawImage(img,...args){drawn=true;assert.equal(img,qa.art[key]);
      assert.deepEqual(args.slice(0,4),[col*cell,row*cell,cell,cell])}},80,250,1,flip,pose);
    assert(drawn&&mirror===flip);
   }
  }
 }
 assert.equal(rows.size,35);
 console.log('PASS 35 non-chef outfit gags, both sides, optional image fallback');
}

{
 const qa=new Function(game+effects+';return {art,makeGame,flightComedy,bodyGagFrame,drawBodyGag,activeCostumeArt,COSTUMES}')();
 const g=qa.makeGame(0);
 Object.assign(qa.art,{jumpProps:{},bodyGags:{},outfitGags:{},jumpCostumes:{}});
 const sheet=readFileSync(new URL('./app/src/main/assets/alternate-gags.png',import.meta.url));
 assert.deepEqual([sheet.readUInt32BE(16),sheet.readUInt32BE(20)],[640,3840]);
 const second=readFileSync(new URL('./app/src/main/assets/alternate-gags-2.png',import.meta.url));
 assert.deepEqual([second.readUInt32BE(16),second.readUInt32BE(20)],[640,640]);
 for(const {id,tier,character:v} of qa.COSTUMES.filter(c=>[4,5,1,0,10,2,3].includes(c.character))){
  const key=v===3?'alternateGags2':'alternateGags';
  const row=v===3?tier:[4,5,1,0,10,2].indexOf(v)*4+tier;
  qa.art.alternateGags={};qa.art.alternateGags2={};
  if(tier)qa.activeCostumeArt.set(v,{id});else qa.activeCostumeArt.delete(v);
  qa.art[key]=null;
  const original=qa.bodyGagFrame(v,{alternate:true,t:.5});
  assert(original&&!original.alternate);
  qa.art[key]={};
  if(v!==4){
   const sequence=Array.from({length:100},(_,i)=>qa.bodyGagFrame(v,{alternate:true,t:i/100}).col);
   assert.deepEqual(sequence.filter((c,i)=>c!==sequence[i-1]),tier!==1||v===10?[0,1,2,3]:v===1?[0,1,0,1,2,3]:[0,1,2,1,2,3]);
  }
  if(v===10)assert.equal(qa.bodyGagFrame(v,{alternate:true,t:.66}).col,[3,2,2,3][tier]);
  for(let i=0;i<8;i++){
   g.impacts=i;
   const cue=qa.flightComedy(g,.47,false,0);
   assert.deepEqual(qa.bodyGagFrame(v,cue),i%4<2?{row,col:v===5&&tier===1?1:2,alternate:key}:original);
   assert(!qa.bodyGagFrame(6,cue).alternate);
   for(const [col,t] of [.05,.25,.55,.9].entries()){
    const pose=qa.bodyGagFrame(v,{alternate:true,t});
    let drawn=false,mirrored=false;
    qa.drawBodyGag({save(){},restore(){},translate(){},scale(x){mirrored=x===-1},
     drawImage(img,...args){drawn=true;assert.equal(img,qa.art[key]);
      assert.deepEqual(args.slice(0,4),[col*160,row*160,160,160])}},70,240,1,!!(i%2),pose);
    assert(drawn&&mirrored===!!(i%2));
   }
  }
 }
 console.log('PASS seven characters with alternate jumps, twenty-eight costumes, both slots and image fallback');
}
