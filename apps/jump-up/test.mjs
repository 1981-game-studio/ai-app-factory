import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const game=read('./app/src/main/assets/game.js'),ui=read('./app/src/main/assets/ui.js'),html=read('./app/src/main/assets/index.html');
const effects=read('./app/src/main/assets/effects.js');
new Function(game+effects+ui);
const a=new Function(game+';return {makeGame,tap,advance,flight,timing,windowFor,worldFor,visual,rewardAmount,cameraFrame,skyColor,CLIPS,clipFrame,animationFrame}')();
const g=a.makeGame();
for(let i=0;i<100;i++){const old=g.height,turn=g.turn;while(a.timing(g)<-.035)a.advance(g,.02);assert.equal(a.tap(g),'perfect');assert(g.height>=old);assert.equal(g.turn,1-turn);assert.equal(g.lives,3);assert.equal(g.combo,i+1);assert(g.height<=2500)}
assert.equal(g.best,2500);assert.equal(g.lives,3);for(let i=0;i<3;i++)a.tap(g);assert.equal(g.done,true);assert.equal(a.tap(g),'ignored');
const h=a.makeGame();h.elapsed=a.flight(h.height)-.17;assert.equal(a.tap(h),'good');const m=a.makeGame();for(let i=0;i<300;i++)a.advance(m,.05);assert.equal(m.done,true);assert.equal(m.impacts,3);
for(const H of [240,360,640,780,1080])for(const W of [180,320,390,480]){let last=-1;for(const height of [3,10,25,80,200,500,2500]){const f=a.flight(height),start=a.cameraFrame(height,0,H,W),peak=a.cameraFrame(height,f/2,H,W),end=a.cameraFrame(height,f,H,W);assert.equal(start.meters,0);assert.equal(end.meters,0);assert.equal(start.offset,0);assert.equal(end.offset,0);assert.equal(start.boardY,end.boardY);assert(peak.lift>last);assert(peak.offset>0);assert(peak.boardY-peak.lift>=H*.33-1);assert.equal(peak.zone,a.worldFor(height));assert(Math.abs(peak.meters-height)<1e-8);assert.equal(a.cameraFrame(height,f*.25,H,W).offset,a.cameraFrame(height,f*.75,H,W).offset);last=peak.lift}}
assert.equal(a.CLIPS.fall[0],24);assert.equal(a.CLIPS.land[0],30);assert.match(a.skyColor(2500),/^#[0-9a-f]{6}$/);assert.equal(a.rewardAmount({pending:2,claimed:false,amount:15},2,true),15);assert.equal(a.rewardAmount({pending:2,claimed:true,amount:15},2,true),0);
assert.match(html,/id="altitude"/);assert.match(ui,/loadArt\(\)/);assert.match(ui,/frame\.boardY/);assert.match(ui,/jump-up-v1/);assert.doesNotMatch(game,/paintDuo/);assert.match(game,/anim-red-v050.png/);assert.match(game,/anim-blue-v050.png/);assert.match(game,/rooftop-v040.png/);assert.doesNotMatch(read('./app/src/main/AndroidManifest.xml'),/android.permission.INTERNET/);
for(const [name,w,h] of [['anim-red-v050.png',1536,1152],['anim-blue-v050.png',1536,1152],['rooftop-v040.png',480,854]]){const b=readFileSync(new URL('./app/src/main/assets/'+name,import.meta.url));assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h)}
console.log('PASS: gameplay, current-altitude camera, board return, asset dimensions, offline');

const ids=[];for(const [name,[first,count]] of Object.entries(a.CLIPS)){for(let i=0;i<count;i++){const frame=a.clipFrame(name,(i+.5)/count);assert.equal(frame,first+i);ids.push(frame)}assert.equal(a.clipFrame(name,1),first+count-1)}assert.equal(new Set(ids).size,48);assert.equal(Math.min(...ids),0);assert.equal(Math.max(...ids),47);
for(let i=0;i<=1000;i++){const u=i/1000;const f=a.animationFrame({flying:true,demo:false,u,age:500,clock:0,last:'perfect',combo:5});assert(f>=10&&f<=29);const s=a.animationFrame({flying:false,demo:false,u,age:i,clock:i,last:'perfect',combo:5});assert(s>=0&&s<=47)}
assert.equal(a.animationFrame({flying:false,demo:false,u:.1,age:20,clock:20,last:'miss',combo:0}),44);assert.equal(a.animationFrame({flying:false,demo:false,u:.4,age:600,clock:600,last:'perfect',combo:5}),39);assert.match(ui,/animationFrame\(/);console.log('PASS: 96 PNG cells, eight clips, flight phases and landing response');

const fx=new Function(game+effects+';return {skyBlend,boardMotion,deckY}')();
for(const H of [300,640,844])for(const height of [3,25,80,200,500,2500])for(let i=0;i<=100;i++){const u=i/100,f=a.cameraFrame(height,a.flight(height)*u,H,390),b=fx.skyBlend(f.meters),m=fx.boardMotion(u,1000*u,'perfect',0,140);assert(f.meters>=0&&f.offset>=0);assert(b.cloud>=0&&b.cloud<=1&&b.space>=0&&b.space<=1);assert(Number.isFinite(fx.deckY(m,-140,140)));assert(Math.abs(m.shake)<=3.01);if(i===0||i===100)assert(f.offset===0&&f.meters===0)}
assert.match(html,/src="effects.js"/);assert.match(ui,/paintBoard\(/);assert.match(ui,/impactFX\(/);
const sky=readFileSync(new URL('./app/src/main/assets/sky-v060.png',import.meta.url));assert.equal(sky.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(sky.readUInt32BE(16),960);assert.equal(sky.readUInt32BE(20),854);
console.log('PASS: sky atlas, altitude blends, board motion and impact');
