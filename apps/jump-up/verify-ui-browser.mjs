import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

// Real Chromium CSS/DOM regression, not an Android device or ad-network test.
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>p&&existsSync(p));
assert(chrome,'Chromium/Chrome required; set CHROME_BIN');
const profile=mkdtempSync(join(tmpdir(),'jump-up-ui-'));
const child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
let socket,seq=0;const pending=new Map();
async function until(fn,timeout=20000){const end=Date.now()+timeout;while(Date.now()<end){const result=await fn();if(result)return result;await delay(100)}throw Error('browser wait timed out')}
function cdp(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'))},12000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}))})}
async function evaluate(expression){const out=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(out.exceptionDetails)throw Error(out.exceptionDetails.exception?.description||out.exceptionDetails.text);return out.result.value}
async function verify(ids,label){await delay(180);const out=await evaluate(`(()=>{const failures=[];for(const id of ${JSON.stringify(ids)}){const e=document.getElementById(id);if(!e){failures.push(id+' missing');continue}e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);if(r.width<20||r.height<20||r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1||!t||!(t===e||e.contains(t)))failures.push(id+' inaccessible '+JSON.stringify({x:r.x,y:r.y,w:r.width,h:r.height,hit:t?.id||t?.tagName}));}return failures})()`);assert.deepEqual(out,[],label)}
try{
 const port=await until(()=>{const p=join(profile,'DevToolsActivePort');if(!existsSync(p))return null;return Number(readFileSync(p,'utf8').split('\n')[0])});
 const target=await until(async()=>{try{return (await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page')}catch{return null}});
 socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('DevTools connection timed out')),10000);socket.addEventListener('open',()=>{clearTimeout(timer);resolve()},{once:true});socket.addEventListener('error',()=>{clearTimeout(timer);reject(Error('DevTools connection failed'))},{once:true})});
 socket.addEventListener('message',ev=>{const msg=JSON.parse(ev.data),p=pending.get(msg.id);if(!p)return;pending.delete(msg.id);clearTimeout(p.timer);msg.error?p.reject(Error(msg.error.message)):p.resolve(msg.result)});
 await cdp('Page.enable');
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"window.JumpUpRewardAds={show(){},cancel(){},screen(){},privacy(){}};"});
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:new URL('./app/src/main/assets/index.html',import.meta.url).href});
 await until(async()=>{try{return await evaluate("typeof art!=='undefined'&&art.ready&&document.getElementById('splash').classList.contains('hidden')")}catch{return false}},25000);
 for(const [width,height,top] of [[320,480,24],[390,844,24],[690,800,24],[876,555,28],[720,320,0]]){
  const label=width+'x'+height+' inset='+top;
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await evaluate("document.documentElement.style.setProperty('--native-top','"+top+"px');window.dispatchEvent(new Event('resize'));home()");
  await verify(['play','skinBtn','shopBtn','collectionBtn','challengeBtn'],label+' home');
  assert(await evaluate("document.getElementById('coins').getBoundingClientRect().top>="+top),label+' safe top');
  if(height>340)await verify(['homeTeamBtn','homeDailyBtn'],label+' home shortcuts');
  await evaluate('skins(false)');
  await verify(['selectSlot0','selectSlot1','pick11','selectNext','selectBack'],label+' selection');
  await evaluate("selectBack();$('shopBtn').onclick()");
  await verify(['tab-costume','tab-trail','tab-aura','tab-super','pageBack'],label+' shop tabs');
  await evaluate("$('tab-costume').onclick()");
  await verify(['wardrobeCharacter','wardrobeTier3','pageBack'],label+' wardrobe');
  await evaluate("closeMenuPage();settingsPage()");
  await verify(['music','sound','haptic','pageBack'],label+' settings');
  await evaluate("closeMenuPage();start();gate.ready=100000;measurePlayScene()");
  await verify(['pauseBtn','jump'],label+' HUD');
  assert(await evaluate("document.getElementById('hudHeader').getBoundingClientRect().bottom<=document.getElementById('jump').getBoundingClientRect().top"),label+' HUD/controls overlap');
  await evaluate('g.done=true;g.lives=0;showContinueOffer()');
  await verify(['continueEnd'],label+' continue');
  await evaluate('endContinue()');
  await verify(['retry','toHome'],label+' result');
  const wide=await evaluate("getComputedStyle(document.getElementById('resultPanel')).display==='grid'");
  assert.equal(wide,width>=540&&width/height>=.8,label+' result layout');
  await evaluate('home()');
  console.log('PASS Chromium UI '+label+' home, selection, shop, settings, HUD, continue, result');
 }
 await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await evaluate('home()');
 assert.equal(await evaluate("getComputedStyle(document.getElementById('home')).animationName"),'none');
 console.log('PASS Chromium reduced-motion');
}finally{
 for(const p of pending.values())clearTimeout(p.timer);
 socket?.close();child.kill('SIGTERM');await Promise.race([new Promise(resolve=>child.once('exit',resolve)),delay(1500)]);try{rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{}
}
