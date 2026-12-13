import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const {createHighlightBuffer,capturePortraitFrame,createHighlightCapture}=runInNewContext(readFileSync(new URL('../app/src/main/assets/highlight-core.js',import.meta.url),'utf8')+'\nJumpHighlight');
const b=createHighlightBuffer();
assert.equal(b.clip(),null);
for(let t=0;t<=60000;t+=50)b.push(t,t);
assert.equal(b.size,151);assert.equal(b.clip().durationMs,15000);assert.equal(b.clip().frames[0].time,45000);
b.mark(59900,'super');b.mark(60000,'miss');assert.equal(b.clip().event.type,'super');b.mark(60000,'gag');assert.equal(b.clip().event.type,'gag');
assert.equal(b.push(NaN,1),false);assert.equal(b.mark(60000,'constructor'),false);assert.equal(b.push(60050,1),false);
b.reset();assert.equal(b.clip(),null);assert.equal(b.due(0),true);assert.equal(b.push(0,null),false);b.push(0,0);b.push(100,1);assert.equal(b.clip().durationMs,100);
let args;const ctx={fillRect(){},drawImage(...a){args=a},getImageData(){return 'pixels'}};
assert.equal(capturePortraitFrame({width:720,height:360},{width:180,height:320,getContext:()=>ctx}),'pixels');assert.deepEqual(args.slice(1),[0,115,180,90]);
const cap=createHighlightCapture({makeCanvas:()=>({}),readFrame:(source,target)=>{assert.equal(target.width,144);assert.equal(target.height,256);return source}});
for(let i=0;i<100;i++){if(i===20)cap.note('gag');cap.sample('early',.05)}
for(let i=0;i<400;i++){if(i===20)cap.note('super');cap.sample('late',.05)}
assert.equal(cap.clip().event.type,'gag');assert.equal(cap.clip().frames[0].frame,'early');
cap.reset();assert.equal(cap.clip(),null);cap.note('miss');cap.sample('new',.05);assert.equal(cap.clip().event.type,'miss');
const broken=createHighlightCapture({makeCanvas:()=>({}),readFrame:()=>{throw Error('read failed')}});broken.sample('x',.05);assert.equal(broken.disabled,true);assert.equal(broken.clip(),null);broken.reset();assert.equal(broken.disabled,false);
console.log('highlight core and capture checks passed');
