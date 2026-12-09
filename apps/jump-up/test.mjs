import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const game=read('./app/src/main/assets/game.js'),ui=read('./app/src/main/assets/ui.js'),html=read('./app/src/main/assets/index.html');
new Function(game+ui);
const a=new Function(game+';return {makeGame,tap,advance,flight,timing,windowFor,worldFor,visual,rewardAmount,sprite,backdrop,SKINS}')();
const g=a.makeGame();
for(let i=0;i<100;i++){const old=g.height,turn=g.turn;while(a.timing(g)<-.035)a.advance(g,.02);assert.equal(a.tap(g),'perfect');assert(g.height>=old);assert.equal(g.turn,1-turn);assert.equal(g.lives,3);assert.equal(g.combo,i+1);assert(g.height<=2500)}
assert.equal(g.best,2500);assert.equal(a.worldFor(g.best),3);assert(g.coins>300);
for(let i=0;i<3;i++)a.tap(g);assert.equal(g.done,true);assert.equal(a.tap(g),'ignored');assert.equal(g.lives,0);
const h=a.makeGame();h.elapsed=a.flight(h.height)-.17;assert.equal(a.tap(h),'good');assert.equal(h.coins,1);
const m=a.makeGame();for(let i=0;i<300;i++)a.advance(m,.05);assert.equal(m.done,true);assert.equal(m.impacts,3);
for(let i=0;i<4;i++){const z=a.makeGame();z.height=[3,25,80,200][i];assert.equal(a.worldFor(z.height),i);z.elapsed=a.flight(z.height)/2;assert.equal(a.visual(z).height,1)}
for(const skin of a.SKINS)for(const pose of ['stand','fly','squash'])a.sprite(new Proxy({}, {get:()=>()=>{},set:()=>true}),50,80,2,skin.c[0],pose,false);
assert.equal(a.rewardAmount({pending:2,claimed:false,amount:15},2,true),15);assert.equal(a.rewardAmount({pending:2,claimed:true,amount:15},2,true),0);assert.equal(a.rewardAmount({pending:2,claimed:false,amount:15},1,true),0);
assert.match(html,/src="game.js"/);assert.match(html,/src="ui.js"/);assert.match(ui,/jump-up-v1/);assert.match(ui,/imageSmoothingEnabled=false/);
assert.doesNotMatch(read('./app/src/main/AndroidManifest.xml'),/android.permission.INTERNET/);
assert.match(read('./gradle.properties'),/android.useAndroidX=true/);
assert.match(read('./app/src/adtest/java/com/factory/jumpup/RewardAds.java'),/JumpUpRewardAds/);
console.log('PASS: 100 perfect jumps, misses, world thresholds, pixel poses, reward isolation');

for(let variant=0;variant<2;variant++){let count=0;const pixels=new Set();const q=new Proxy({}, {get:(t,k)=>k==='fillRect'?((x,y,w,h)=>{assert(Number.isFinite(x)&&Number.isFinite(y)&&w>0&&h>0);count++;pixels.add(t.fillStyle)}):()=>{},set:(t,k,v)=>{t[k]=v;return true}});a.sprite(q,50,80,1,'#efb84e','stand',variant===1,variant);assert(count>=80);assert(pixels.size>=15)}
assert.match(ui,/preview/);assert.match(game,/80x96/);
console.log('PASS: detailed independent pixel art');

assert.match(game,/pixelPoly/);assert.match(game,/duoCache/);assert.match(ui,/ground=base\+17/);
