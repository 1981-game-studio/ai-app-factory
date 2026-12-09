import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const game=read('./app/src/main/assets/game.js'),ui=read('./app/src/main/assets/ui.js'),html=read('./app/src/main/assets/index.html');
new Function(game+ui);
const a=new Function(game+';return {makeGame,tap,advance,flight,timing,windowFor,worldFor,visual,rewardAmount,cameraFrame,skyColor,poseCol}')();
const g=a.makeGame();
for(let i=0;i<100;i++){const old=g.height,turn=g.turn;while(a.timing(g)<-.035)a.advance(g,.02);assert.equal(a.tap(g),'perfect');assert(g.height>=old);assert.equal(g.turn,1-turn);assert.equal(g.lives,3);assert.equal(g.combo,i+1);assert(g.height<=2500)}
assert.equal(g.best,2500);assert.equal(g.lives,3);for(let i=0;i<3;i++)a.tap(g);assert.equal(g.done,true);assert.equal(a.tap(g),'ignored');
const h=a.makeGame();h.elapsed=a.flight(h.height)-.17;assert.equal(a.tap(h),'good');const m=a.makeGame();for(let i=0;i<300;i++)a.advance(m,.05);assert.equal(m.done,true);assert.equal(m.impacts,3);
for(const H of [240,360,640,780,1080])for(const W of [180,320,390,480]){let last=-1;for(const height of [3,10,25,80,200,500,2500]){const f=a.flight(height),start=a.cameraFrame(height,0,H,W),peak=a.cameraFrame(height,f/2,H,W),end=a.cameraFrame(height,f,H,W);assert.equal(start.meters,0);assert.equal(end.meters,0);assert.equal(start.offset,0);assert.equal(end.offset,0);assert.equal(start.boardY,end.boardY);assert(peak.lift>last);assert(peak.offset>0);assert(peak.boardY-peak.lift>=H*.33-1);assert.equal(peak.zone,a.worldFor(height));assert(Math.abs(peak.meters-height)<1e-8);assert.equal(a.cameraFrame(height,f*.25,H,W).offset,a.cameraFrame(height,f*.75,H,W).offset);last=peak.lift}}
assert.equal(a.poseCol.fall,2);assert.equal(a.poseCol.squash,3);assert.match(a.skyColor(2500),/^#[0-9a-f]{6}$/);assert.equal(a.rewardAmount({pending:2,claimed:false,amount:15},2,true),15);assert.equal(a.rewardAmount({pending:2,claimed:true,amount:15},2,true),0);
assert.match(html,/id="altitude"/);assert.match(ui,/loadArt\(\)/);assert.match(ui,/frame\.boardY/);assert.match(ui,/jump-up-v1/);assert.doesNotMatch(game,/paintDuo/);assert.match(game,/sprites-v040.png/);assert.match(game,/rooftop-v040.png/);assert.doesNotMatch(read('./app/src/main/AndroidManifest.xml'),/android.permission.INTERNET/);
for(const [name,w,h] of [['sprites-v040.png',1024,512],['rooftop-v040.png',480,854]]){const b=readFileSync(new URL('./app/src/main/assets/'+name,import.meta.url));assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h)}
console.log('PASS: gameplay, current-altitude camera, board return, asset dimensions, offline');
