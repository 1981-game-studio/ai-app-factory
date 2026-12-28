#!/usr/bin/env node
// Real Chromium layout/input checks for packaged assets. No web dependencies or
// external navigation; the debug endpoint and static server bind only to loopback.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {existsSync,mkdtempSync,readFileSync,rmSync,statSync,createReadStream} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

const assets=resolve(process.argv[2]||fileURLToPath(new URL('../app/src/main/assets/',import.meta.url)));
const cases=[
 ['narrow',320,568,0,24],['phone',360,640,0,24],
 ['phone-banner',390,844,146,24],['fold-open-banner',673,841,146,24],
 ['fold-split',360,555,0,24],['wide-short',876,555,0,0],
 ['landscape-short',640,320,0,0]
];
function findChrome(){
 for(const bin of [process.env.CHROMIUM,process.env.CHROME_BIN,'google-chrome','google-chrome-stable','chromium','chromium-browser'].filter(Boolean)){
  const r=spawnSync(bin,['--version'],{encoding:'utf8',timeout:5000});
  if(r.status===0&&/Chrom(e|ium)/i.test(r.stdout+r.stderr))return bin;
 }
 return null;
}
const bin=findChrome();
if(!bin){
 console.log('SKIP U07 real Chromium QA: no working Chrome/Chromium executable');
 process.exit(process.env.JUMP_UP_REQUIRE_BROWSER==='1'?1:0);
}
assert(existsSync(join(assets,'index.html')),'Packaged app assets missing');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.ogg':'audio/ogg','.json':'application/json'};
const server=createServer((req,res)=>{
 try{
  const path=resolve(assets,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!path.startsWith(assets+sep)||!statSync(path).isFile()){res.writeHead(404).end();return}
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});
  createReadStream(path).pipe(res);
 }catch{res.writeHead(404).end()}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const origin='http://127.0.0.1:'+server.address().port;
const profile=mkdtempSync(join(tmpdir(),'jump-up-browser-qa-'));
const chrome=spawn(bin,['--headless','--disable-background-networking','--disable-component-update','--no-first-run','--no-default-browser-check','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let stderr='',spawnError,ws,sequence=0;
chrome.stderr.on('data',b=>{stderr=(stderr+b.toString()).slice(-8000)});
chrome.on('error',e=>{spawnError=e});
const pending=new Map(),errors=[];
function cdp(method,params={}){
 return new Promise((ok,fail)=>{
  const id=++sequence;
  const timeout=setTimeout(()=>{pending.delete(id);fail(Error('CDP timeout: '+method))},15000);
  pending.set(id,{resolve:v=>{clearTimeout(timeout);ok(v)},reject:e=>{clearTimeout(timeout);fail(e)}});
  try{ws.send(JSON.stringify({id,method,params}))}catch(e){clearTimeout(timeout);pending.delete(id);fail(e)}
 });
}
async function poll(fn,label,ms=20000){
 const end=Date.now()+ms;
 while(Date.now()<end){const value=await fn();if(value)return value;await delay(40)}
 throw Error('Timeout: '+label);
}
async function evaluate(expression){
 const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(r.exceptionDetails)throw Error('Page evaluation failed: '+(r.exceptionDetails.exception?.description||r.exceptionDetails.text));
 return r.result.value;
}
const truth=async(expr,label)=>assert(await evaluate(expr),label);
const wait=async(expr,label)=>poll(()=>evaluate(expr),label);
const frame=()=>evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
async function bounds(id,{scroll=true,hit=true}={}){
 const r=await evaluate(`(()=>{
  const e=document.getElementById(${JSON.stringify(id)});
  if(!e||!e.getClientRects().length)return null;
  if(${scroll})e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
  const t=document.elementFromPoint(x,y);
  return {x,y,left:b.left,top:b.top,right:b.right,bottom:b.bottom,w:b.width,h:b.height,
    sw:innerWidth,sh:innerHeight,hit:!!t&&(t===e||e.contains(t)),disabled:!!e.disabled};
 })()`);
 assert(r, 'Not rendered: '+id);
 assert(r.w>0&&r.h>0&&r.left>=-1&&r.top>=-1&&r.right<=r.sw+1&&r.bottom<=r.sh+1,
  'Clipped: '+id+' '+JSON.stringify(r));
 if(hit)assert(r.hit,'Obscured: '+id+' '+JSON.stringify(r));
 return r;
}
async function click(id){
 const r=await bounds(id);
 assert(!r.disabled,'Disabled: '+id);
 await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});
 await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1});
 await frame();
}
async function overflow(id){
 await truth(`(()=>{const e=document.getElementById(${JSON.stringify(id)});return !!e&&e.scrollWidth<=e.clientWidth+1})()`,'Horizontal overflow: '+id);
}
const back=async()=>{await click('pageBack');await truth("state==='home'",'Back did not restore home')};
async function pageTitle(title){
 await truth(`state==='menuPage'&&document.getElementById('pageTitle').textContent===${JSON.stringify(title)}&&!document.getElementById('homeBackdrop').getClientRects().length`,'Wrong menu: '+title);
 await overflow('pageBody');
 await bounds('pageBack',{scroll:false});
}
async function runCase([name,w,h,footer,inset]){
 const height=h-footer;
 errors.length=0;
 await cdp('Emulation.setDeviceMetricsOverride',{width:w,height,deviceScaleFactor:1,mobile:false,screenWidth:w,screenHeight:height});
 await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const nav=await cdp('Page.navigate',{url:origin+'/index.html?case='+name});
 assert(!nav.errorText,nav.errorText);
 await wait("location.search==='?case="+name+"'&&typeof art!=='undefined'&&art.ready&&typeof state!=='undefined'&&state==='home'&&document.getElementById('splash').classList.contains('hidden')",'splash and assets');
 await evaluate(`document.documentElement.style.setProperty('--native-top','${inset}px')`);
 await frame();
 const done=[];
 async function section(label,work){await work();done.push(label)}
 await section('home',async()=>{
  await overflow('app');
  for(const id of ['play','skinBtn','shopBtn','collectionBtn','challengeBtn','recordBtn','settingsBtn','helpBtn'])await bounds(id,{scroll:false});
 });
 await section('shop',async()=>{
  await click('shopBtn');await pageTitle('코인 상점');
  for(const kind of ['trail','aura','super']){await click('tab-'+kind);await pageTitle('코인 상점');await truth(`shopKind===${JSON.stringify(kind)}`,'Wrong effect tab')}
  await click('fx-pick-potburst');
  await truth("document.getElementById('fx-buy-potburst').disabled&&data.coins===249&&document.getElementById('shopShort').textContent.includes('2,951')",'Poor balance protection');
  await bounds('fx-buy-potburst',{hit:false});
  await click('tab-costume');await pageTitle('코인 상점');
  await truth("document.querySelectorAll('.wardrobeAvatar').length===12",'Costume roster');
  await click('wardrobeChar4');await click('wardrobeTier1');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='poor'",'Vacation costume loads');
  await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Hero mastery gate');
  await click('wardrobeChar6');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Agent mastery gate');
  await click('wardrobeChar3');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Manager mastery gate');
  await click('wardrobeChar5');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Wizard mastery gate');
  await click('wardrobeChar0');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Red hero mastery gate');
  await click('wardrobeChar1');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Cyber warrior mastery gate');
  await click('wardrobeChar2');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Robot engineer mastery gate');
  await click('wardrobeChar7');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Chicken knight mastery gate');
  await click('wardrobeChar10');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Cafe chef mastery gate');
  await click('wardrobeChar6');await click('wardrobeTier3');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Space yogurt mastery gate');
  await click('wardrobeChar3');await click('wardrobeTier3');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'World star mastery gate');
  await click('wardrobeChar5');await click('wardrobeTier3');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Space researcher mastery gate');
  await click('wardrobeChar0');await click('wardrobeTier3');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Flame king mastery gate');
  await click('wardrobeChar1');await click('wardrobeTier3');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Gaming deity mastery gate');
  await click('wardrobeChar2');await click('wardrobeTier3');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Electronics emperor mastery gate');
  await click('wardrobeChar4');await click('wardrobeTier3');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Gold chairman mastery gate');
  await click('wardrobeChar11');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Drill instructor mastery gate');
  await click('wardrobeChar9');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Muscle hero mastery gate');
  await click('wardrobeChar8');await click('wardrobeTier2');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='locked'",'Ninja courier mastery gate');
  await click('wardrobeChar7');await click('wardrobeTier1');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='poor'",'Mascot costume loads');
  await click('wardrobeChar8');await click('wardrobeTier1');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='poor'",'Express costume loads');
  await click('wardrobeChar9');await click('wardrobeTier1');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='poor'",'Builder costume loads');
  await click('wardrobeChar10');await click('wardrobeTier1');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='poor'",'Night costume loads');
  await click('wardrobeChar11');await click('wardrobeTier1');
  await wait("document.getElementById('wardrobeAction')?.dataset.state==='poor'",'Published costume loads');
  await truth("document.getElementById('wardrobeAction').disabled&&data.coins===249",'Costume balance protection');
  for(let id=7;id<12;id++){
   await click('wardrobeChar'+id);await click('wardrobeTier3');
   await wait("document.getElementById('wardrobeAction').disabled&&document.getElementById('wardrobeAction').dataset.state==='locked'&&data.coins===249",'Legend mastery gate '+id);
  }
  await bounds('wardrobeAction',{hit:false});
  await back();
 });
 await section('collection',async()=>{
  await click('collectionBtn');await pageTitle('하늘 발견 도감');
  await truth("document.querySelectorAll('[id^=collect]').length>=9&&document.querySelectorAll('.collectionTiers span').length===3",'Sky collection');
  const y=(await bounds('pageBack',{scroll:false})).top;
  await evaluate("document.getElementById('pageBody').scrollTop=100000");
  assert(Math.abs(y-(await bounds('pageBack',{scroll:false})).top)<=1,'Menu header scrolled');
  await click('masteryCollectionTab');await pageTitle('캐릭터 숙련도');
  await truth("document.querySelectorAll('.masteryCollectionGrid .collectCard').length===12&&document.querySelectorAll('.collectCard[data-team=true]').length===2",'Mastery roster');
  await click('costumeCollectionTab');await pageTitle('코인 상점');
  await click('pageBack');await pageTitle('캐릭터 숙련도');await back();
 });
 await section('daily/settings',async()=>{
  await click('challengeBtn');await pageTitle('도전 과제');
  await truth("document.querySelectorAll('.challengeCard').length>=5&&!!document.querySelector('.progressReward')",'Daily reward overview');
  await click('lifetimeTab');await truth("document.querySelectorAll('.challengeCard').length>0",'Lifetime tasks');
  await click('dailyTab');await back();
  await click('settingsBtn');await pageTitle('설정');
  await click('haptic');await truth("data.haptic===true&&JSON.parse(localStorage.getItem('jump-up-v1')).haptic===true",'Settings persistence');
  await click('haptic');await back();
  await click('settingsBtn');await truth("!document.getElementById('haptic').checked",'Settings reopen');await back();
  for(const [id,title] of [['recordBtn','최고 기록'],['helpBtn','게임 방법']]){await click(id);await pageTitle(title);await back()}
 });
 await section('select/HUD',async()=>{
  await click('skinBtn');await truth("state==='select'",'Selection route');
  await bounds('selectClose');await bounds('selectNext');await click('selectSlot1');
  await truth("selectStep===1",'2P slot');await click('selectClose');
  await truth("state==='home'",'Selection cancel');
  await evaluate('start();gate.ready=0;renderStartCue()');await frame();
  await truth("state==='play'&&qaScreens.at(-1)==='hud'",'Gameplay ad route');
  await bounds('hudHeader',{scroll:false,hit:false});await bounds('jump',{scroll:false});
  await click('pauseBtn');await truth("state==='modal'",'Pause route');
  await evaluate('window.jumpUpBack()');await truth("state==='play'",'Pause resume');
 });
 const finish=()=>evaluate("start();gate.ready=999;Object.assign(g,{done:true,last:'miss',lives:0,score:12345,coins:15,maxCombo:9});runPeak=1234;finish()");
 await section('game over/result',async()=>{
  await finish();await wait("state==='result'&&!!endScene",'Cinematic');
  await bounds('gameOverSkip');await bounds('gameOverContinue');
  await click('gameOverSkip');await truth("state==='result'&&!endScene&&g.settled",'Final settlement');
  await overflow('resultContent');await bounds('retry');await bounds('toHome');
  if(await evaluate("!!document.getElementById('resultGoalToggle').getClientRects().length")){
   await click('resultGoalToggle');await truth("document.getElementById('resultGoalToggle').getAttribute('aria-expanded')==='true'",'Result goal opens');
   await click('resultGoalToggle');await truth("document.getElementById('resultGoalToggle').getAttribute('aria-expanded')==='false'",'Result goal closes');
  }
  await click('resultDetailsToggle');await truth("document.getElementById('resultDetails').open&&document.getElementById('resultActions').inert",'Result detail isolation');
  await bounds('resultDetailsClose');
  await truth(`(()=>{
   const title=document.getElementById('resultDetailTitle'),range=document.createRange();
   range.selectNodeContents(title);
   const b=document.getElementById('resultDetailsClose').getBoundingClientRect();
   return range.getClientRects().length===1&&title.getBoundingClientRect().right+8<=b.left&&b.width>=44&&b.width<=100&&b.height>=44;
  })()`,'Result detail single-line title and compact close button');
  await click('resultDetailsClose');await truth("!document.getElementById('resultDetails').open&&!document.getElementById('resultActions').inert&&document.activeElement.id==='resultDetailsToggle'",'Result detail close/focus');
  await click('toHome');await truth("state==='home'",'Result home');
 });
 if(name==='phone'||name==='fold-open-banner')await section('continue',async()=>{
  await finish();await click('gameOverContinue');await truth("continueOffer&&!endScene",'Continue offer');
  const before=await evaluate('data.coins');
  await click('continueCoin');await truth("state==='play'&&g.continued&&data.coins==="+(before-100),'Coin continue settlement');
  await evaluate('home()');
 });
 assert.equal(errors.length,0,'Uncaught page errors: '+errors.join('; '));
 return {viewport:[w,height],simulatedFooter:footer,simulatedTop:inset,sections:done};
}

const results=[];
try{
 const port=await poll(()=>{
  if(spawnError||chrome.exitCode!==null)throw Error('Chromium launch failed: '+(spawnError||stderr));
  const file=join(profile,'DevToolsActivePort');return existsSync(file)&&readFileSync(file,'utf8').split('\n')[0];
 },'Chromium debug port',15000);
 const target=await poll(async()=>{const list=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json());return list.find(x=>x.type==='page'&&x.webSocketDebuggerUrl)},'Browser page');
 ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',fail,{once:true})});
 ws.addEventListener('message',event=>{
  const m=JSON.parse(event.data);
  if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result)}
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('jump-up-v1',JSON.stringify({coins:249,sound:false,music:false,haptic:false}));window.qaScreens=[];window.JumpUpRewardAds={screen:n=>qaScreens.push(n),show:()=>{},cancel:()=>{},privacy:()=>{}};`});
 for(const c of cases){
  try{const result=await runCase(c);results.push({case:c[0],pass:true,...result})}
  catch(e){results.push({case:c[0],pass:false,error:String(e.message)})}
  console.log('U07 browser '+JSON.stringify(results.at(-1)));
 }
 if(results.some(x=>!x.pass))process.exitCode=1;
 else console.log('PASS U07 real Chromium layout: '+results.length+' viewports; simulated insets/ads only, native Android untested');
}catch(e){console.error('FAIL U07 browser harness: '+e.message);process.exitCode=1}
finally{
 if(ws){for(const p of pending.values())p.reject(Error('Browser closed'));ws.close()}
 if(chrome.exitCode===null)chrome.kill('SIGTERM');
 await new Promise(ok=>server.close(ok));
 await delay(200);
 rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
