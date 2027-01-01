import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html=readFileSync(new URL('./app/src/main/assets/index.html',import.meta.url),'utf8');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new Function(js);
const resolve=new Function(js.slice(js.indexOf('function resolvePlacement'),js.indexOf('const $='))+';return resolvePlacement')();
const base={x:-67,z:-67,w:134,d:134,c:0};
for(const axis of ['x','z']){
 const size=axis==='x'?'w':'d';
 for(const delta of [-4,0,4]) {const r=resolve(base,{...base,[axis]:base[axis]+delta},axis);assert(r.perfect);assert.equal(r.placed[size],134);}
 for(const delta of [-100,-25,-5,5,25,100,133]){const r=resolve(base,{...base,[axis]:base[axis]+delta},axis);assert(!r.perfect&&!r.miss);assert.equal(r.placed[size],134-Math.abs(delta));assert.equal(r.cut[size],Math.abs(delta));assert.equal(r.placed[size]+r.cut[size],134);}
 for(const delta of [-200,-134,134,200]) assert(resolve(base,{...base,[axis]:base[axis]+delta},axis).miss);
}
const worldAt=new Function(js.match(/function worldAt\(n\)\{[^}]+\}/)[0]+';return worldAt')();
for(const [floor,world] of [[0,0],[49,0],[50,1],[99,1],[100,2],[199,2],[200,3],[1000,3]]) assert.equal(worldAt(floor),world);
assert.match(html,/<title>Stack Up! Sky World<\/title>/);
assert.equal([...html.matchAll(/data:image\/webp;base64,[A-Za-z0-9+/=]+/g)].length,2);
assert.match(js,/localStorage\.setItem\('perfect-stack-v1'/);
const manifest=readFileSync(new URL('./app/src/main/AndroidManifest.xml',import.meta.url),'utf8');
assert.doesNotMatch(manifest,/android\.permission\.INTERNET/);
assert.match(manifest,/android:allowBackup="false"/);
console.log('PASS: 28 placement cases, 8 world boundaries, syntax, embedded art, storage key and offline manifest.');

// Feedback envelopes, milestones and easing; no canvas or audio device required.
const {feedbackPlan,feedbackFrame,worldBlend}=new Function(js.slice(js.indexOf('function resolvePlacement'),js.indexOf('const $='))+';return {feedbackPlan,feedbackFrame,worldBlend}')();
for(const kind of ['normal','perfect','world','miss']){
 const p=feedbackPlan(kind,1);
 assert(p.duration>0&&p.rings>0);
 for(const [from,to,delay,length,gain] of p.tones){assert(from>0&&to>0&&delay>=0&&length>.012&&gain>0&&gain<=.07);}
}
for(const n of [5,10,15]){assert.equal(feedbackPlan('perfect',n).rings,3);assert(feedbackPlan('perfect',n).tones.length>=5);}
assert.equal(feedbackPlan('perfect',4).rings,1);
assert.equal(feedbackPlan('perfect',0).rings,1);
assert.equal(feedbackFrame(-1,.5).alpha,1);
assert.equal(feedbackFrame(.5,.5).alpha,0);
assert.equal(feedbackFrame(1,.5).radius,1);
assert(feedbackFrame(.25,.5).alpha<feedbackFrame(.1,.5).alpha);
assert.equal(worldBlend(0),0);assert.equal(worldBlend(.45),.5);assert.equal(worldBlend(.9),1);assert.equal(worldBlend(99),1);
assert.match(js,/impact\(worldCelebration\?'world'/);
assert.match(js,/landings\.length>8/);
assert.match(js,/particles\.length>160/);
assert.match(html,/prefers-reduced-motion/);
console.log('PASS: feedback plans, safe audio envelope, milestone effects, bounded particles, reduced motion and eased world transition.');

const scene=new Function(js.slice(js.indexOf('function scenicSvg'),js.indexOf('const upperWorldImages'))+';return scenicSvg')();
for(const i of [2,3]){
 const art=scene(i);assert.match(art,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="720" height="1280"/);
 assert(art.endsWith('</svg>'));assert.equal(art,scene(i));assert.doesNotMatch(art,/<script|<image|href="https?:|url\(https?:/i);
}
assert.notEqual(scene(2),scene(3));assert.match(scene(2),/url\(#aurora\)/);assert.match(scene(3),/url\(#planet\)/);
assert.match(html,/aria-label="Stack Up! Sky World"/);assert.match(js,/a&&a\.complete&&a\.naturalWidth\?a:worldArt\(i\)/);
console.log('PASS: vector world assets, deterministic scenes, no external resources, title and loading fallback.');

const rewardAttempt=new Function(js.match(/function rewardAttempt\([^}]+\}/)[0]+';return rewardAttempt')();
const run={amount:120,pending:7,claimed:false};
assert.equal(rewardAttempt(run,7,true),120);
assert.equal(rewardAttempt(run,7,false),0);
assert.equal(rewardAttempt(run,8,true),0);
assert.equal(rewardAttempt({...run,claimed:true},7,true),0);
assert.equal(rewardAttempt({...run,amount:0},7,true),0);
assert.equal(rewardAttempt({...run,amount:-1},7,true),0);
assert.equal(rewardAttempt({...run,pending:0},0,true),0);
assert.equal(rewardAttempt(null,7,true),0);
assert.match(js,/function start\(\)\{if\(state==='ending'\)return;clearPointer\(\);clearRewardRun\(\)/);
assert.match(js,/function home\(\)\{if\(state==='ending'\)return;clearPointer\(\);clockAt=null;clearRewardRun\(\)/);
assert.match(js,/rewardRun\.pending!==id/);
assert.match(js,/rewardRun\.claimed=true;data\.coins\+=extra;persist\(\)/);
const adsOff=readFileSync(new URL('./app/src/adfree/java/com/perfectstack/game/RewardAds.java',import.meta.url),'utf8');
const adsTest=readFileSync(new URL('./app/src/adtest/java/com/perfectstack/game/RewardAds.java',import.meta.url),'utf8');
assert.doesNotMatch(adsOff,/JavascriptInterface|com\.google\.android\.gms/);
assert.match(adsTest,/ca-app-pub-3940256099942544\/5224354917/);
assert.match(adsTest,/consent\.canRequestAds\(\)/);
assert.match(adsTest,/onAdDismissedFullScreenContent/);
assert.match(adsTest,/if \(current\(id\)\) earned = true/);
console.log('PASS: one-run reward eligibility, stale/duplicate/failure handling and test ad isolation.');

// Native bottom banner must be isolated from the full-screen touch surface.
const activity=readFileSync(new URL('./app/src/main/kotlin/com/perfectstack/game/MainActivity.kt',import.meta.url),'utf8');
assert.match(js,/StackUpRewardAds\?\.screen\(s\)/);
assert.match(adsTest,/ca-app-pub-3940256099942544\/9214589741/);
assert.match(adsTest,/root\.addView\(web, new LinearLayout\.LayoutParams\(-1,0,1\)\)/);
assert.match(adsTest,/root\.addView\(footer,new LinearLayout\.LayoutParams\(-1,-2\)\)/);
assert.match(adsTest,/footer\.setPadding\(0,dp\(24\)/);
assert.match(adsTest,/return "home"\.equals\(screen\) \|\| "result"\.equals\(screen\)/);
assert.match(adsTest,/getCurrentOrientationAnchoredAdaptiveBannerAdSize/);
assert.match(adsTest,/boolean visible = reserve && foreground\(\) && !showing && !privacyOpen && bannerLoaded && allowed\(\)/);
assert.match(adsTest,/consentSettled && granted && consent\.canRequestAds\(\)/);
assert.match(adsTest,/old\.destroy\(\)/);
assert.match(adsTest,/banner\.resume\(\); else banner\.pause\(\)/);
assert.match(adsTest,/retryBannerAt = SystemClock\.elapsedRealtime\(\)\+60000/);
assert.match(adsOff,/View contentView\(\) \{ return root; \}/);
assert.match(adsOff,/root\.addView\(web, new FrameLayout\.LayoutParams\(-1, -1\)\)/);
assert.doesNotMatch(adsOff,/AdView|TEST_BANNER/);
assert.match(activity,/val content = gameAds\.contentView\(\)\s+setContentView\(content\)/);
assert.match(activity,/rewardAds\?\.pause\(\)/);
assert.match(activity,/rewardAds\?\.resume\(\)/);
assert.match(activity,/blockNetworkLoads = true/);
assert.match(activity,/allowFileAccess = false/);
assert.match(activity,/allowContentAccess = false/);
assert.match(activity,/mixedContentMode = WebSettings\.MIXED_CONTENT_NEVER_ALLOW/);
assert.match(activity,/const val GAME_URL = "file:\/\/\/android_asset\/index\.html"/);
assert.match(activity,/shouldOverrideUrlLoading[^\n]+Boolean = true/);
assert.match(manifest,/android:hardwareAccelerated="true"/);
console.log('PASS: isolated adaptive banner footer, menu screen bridge, consent gate, lifecycle, backoff and standard build isolation.');

// Deterministic state-machine regression suite; separate from browser/device QA.
await import('./gameplay-baseline.test.mjs');

// S01: native safe-area ownership is shared; the ad footer remains separate.
assert.doesNotMatch(html, /#app\{[^}]*max-width:480px/);
assert.match(html, /--safe-top:max\(env\(safe-area-inset-top,0px\),var\(--native-top\)\)/);
assert.match(html, /padding-top:calc\(var\(--safe-top\) \+ 12px\)/);
assert.match(html, /<div class="hud-meta"><div id="worldStatus"/);
assert.match(html, /id="comboNow"/);
assert.match(html, /@media\(max-height:500px\) and \(min-width:540px\)/);
assert.match(js, /window\.stackUpSafeTop=px=>/);
assert.match(activity, /setDecorFitsSystemWindows\(false\)/);
assert.match(activity, /v\.setPadding\(safe\.left, 0, safe\.right, safe\.bottom\)/);
assert.match(activity, /WindowInsets\.Type\.displayCutout\(\)/);
assert.match(activity, /window\.stackUpSafeTop&&window\.stackUpSafeTop/);
assert.match(adsTest, /root\.getHeight\(\)-topInset-root\.getPaddingBottom\(\)>=dp\(700\)/);
assert.doesNotMatch(adsTest, /setOnApplyWindowInsetsListener/);
assert.doesNotMatch(manifest, /NoActionBar\.Fullscreen/);
console.log('PASS: S01 shared inset ownership, full-width canvas, adaptive HUD and ad footer contract (static checks).');

assert.match(activity, /window\.stackUpSuspend&&window\.stackUpSuspend\(\)/);
assert.match(activity, /if \(!focused\) suspendGame\(\)/);
assert.match(js, /state==='play'&&syncPlayClock\(t\)/);
assert.doesNotMatch(js, /elapsed\+=dt/);
console.log('PASS: native suspension and independent clock contract.');

assert.match(js, /const ENDING_MS=750/);
assert.match(js, /state==='ending'&&\(t>=endAt\|\|reducedMotion\(\)\)/);
assert.match(html, /id="endNotice"/);
assert.match(html, /class="result-layout"/);
assert.match(html, /id="resultDetails"/);
assert.match(activity, /registerOnBackInvokedCallback/);
assert.match(activity, /window\.stackUpBack\?window\.stackUpBack\(\):false/);
assert.match(manifest, /android:enableOnBackInvokedCallback="true"/);
console.log('PASS: S03 ending/result layout and native back contracts (static checks).');

assert.match(activity, /if \(Build\.VERSION\.SDK_INT >= 33\) \{\s*onBackInvokedDispatcher\.registerOnBackInvokedCallback/);
assert.match(activity, /@SuppressLint\("GestureBackNavigation"\)\s*@Suppress\("DEPRECATION", "OVERRIDE_DEPRECATION"\)\s*override fun onBackPressed\(\) \{\s*if \(Build\.VERSION\.SDK_INT < 33\) handleGameBack\(\)/);

// S05a: visual-only tier selection, recovery display and bounded effect budgets.
const comboVisual=new Function(js.slice(js.indexOf('function comboVisual'),js.indexOf('function feedbackFrame'))+';return comboVisual')();
for(const [streak,tier] of [[1,'aqua'],[4,'aqua'],[5,'gold'],[9,'gold'],[10,'violet'],[19,'violet'],[20,'aurora'],[100,'aurora']]){
 const v=comboVisual(streak);assert.equal(v.tier,tier);assert(v.shards<=45&&v.duration<=.86);
 assert.equal(v.milestone,streak%5===0);assert.equal(v.label.includes('폭 +'),false);
}
assert.equal(comboVisual(5,10).label,'5 CHAIN · 폭 +10');
assert.equal(comboVisual(10,0).label,'10 CHAIN');
assert.equal(comboVisual(4,10).label,'PERFECT');
assert.match(html, /class="combo-strip"/);
assert.match(html, /\.flash\.pop:after\{display:none\}/);
assert.match(js, /impact\(worldCelebration\?'world':r\.perfect\?'perfect':'normal',r\.placed,stack\.length-1,r\.perfect,recovery\)/);
assert.match(js, /e\.visual\?\.duration\?\?e\.plan\.duration/);
console.log('PASS: combo visual tiers, real recovery label and bounded effect contracts.');

// S05b: pure sound plans, bounded peak gain and duration.
const audioCue=new Function(js.slice(js.indexOf('function audioCue'),js.indexOf('function feedbackPlan'))+';return audioCue')();
for(const kind of ['normal','perfect','miss','world','time','comboEnd'])for(const streak of [0,1,4,5,9,10,15,19,20,100]){
 for(const recovery of [0,10]){
  const tones=audioCue(kind,streak,recovery);
  assert(tones.length>=2&&tones.length<=6);
  assert(tones.reduce((sum,t)=>sum+t[4],0)<=.23);
  for(const [from,to,delay,duration,gain,wave] of tones){
   assert(Number.isFinite(from)&&Number.isFinite(to)&&from>0&&to>0&&from<=4000&&to<=4000);
   assert(delay>=0&&duration>=.03&&delay+duration<=.4&&gain>0&&gain<=.07);
   assert(['sine','triangle'].includes(wave));
  }
 }
}
assert.notDeepEqual(audioCue('perfect',1),audioCue('normal'));
assert.notDeepEqual(audioCue('perfect',5),audioCue('perfect',10));
assert.notDeepEqual(audioCue('perfect',10),audioCue('perfect',20));
assert.notDeepEqual(audioCue('perfect',5,0),audioCue('perfect',5,10));
assert.equal(audioCue('perfect',5,10).length,audioCue('perfect',5,0).length+1);
assert.notDeepEqual(audioCue('world'),audioCue('perfect',20));
assert.notDeepEqual(audioCue('miss'),audioCue('time'));
assert.match(js,/MAX_AUDIO_GROUPS=2,MAX_AUDIO_VOICES=12/);
assert.match(js,/if\(!data.sound\|\|document.hidden\)return/);
assert.match(js,/if\(!data.sound\)stopGameAudio\(\)/);
assert.match(js,/audio.state!=='running'/);
console.log('PASS: S05b original sound profiles, bounded tone budget, lifecycle guards.');

// S05: reproduce the analysis and pin representative report values.
const {verifyDifficulty}=await import('./difficulty-analysis.mjs');
const difficulty=verifyDifficulty();
const row=(scenario,profile,mode)=>difficulty.find(x=>x.scenario===scenario&&x.profile===profile&&x.mode===mode);
assert.equal(row('baseline','regular','classic').p50,33);
assert.equal(row('baseline','regular','combo').early,97);
assert.equal(row('baseline','expert','classic').reach200,1);
assert.equal(row('tolerance6','expert','classic').reach200,85);
assert.equal(row('slower','expert','time').p50,54);
console.log('PASS: S05 seeded 3,600-run model, production contracts and report anchors.');

// S06a: all six distinct materials and bounded detail budget.
const {blockMaterial,materialDetail}=new Function(js.slice(js.indexOf('const BLOCK_MATERIALS='),js.indexOf('function materialFace('))+';return {blockMaterial,materialDetail}')();
assert.deepEqual(Array.from({length:6},(_,i)=>blockMaterial(i).kind),['satin','crystal','metal','jelly','marble','neon']);
assert.equal(blockMaterial(-1),blockMaterial(0));assert.equal(blockMaterial(6),blockMaterial(0));
for(let i=0;i<6;i++){
 const m=blockMaterial(i);
 assert.equal(blockMaterial(i),m);
 for(const surface of ['top','front','side'])assert(m[surface].length===3&&m[surface].every(x=>x>0&&x<2));
 assert(m.radius>=2&&m.radius<=6);
}
assert.equal(materialDetail(134,134,196,200,'stack'),true);
assert.equal(materialDetail(134,134,194,200,'stack'),false);
assert.equal(materialDetail(18,18,195,200,'stack'),true);
assert.equal(materialDetail(17,134,200,200,'moving'),false);
assert.equal(materialDetail(134,134,0,200,'moving'),true);
assert.match(js,/ctx\.clip\(\)/);
assert.match(js,/block\(moving,l, -8,'moving'\)/);
assert.match(js,/c\.level,c\.fall,'cut'\)/);
assert.match(js,/Math\.max\(0,stack\.length-23\)/);
console.log('PASS: S06a material profiles, clipped detail budget and unchanged visible floor bound.');

// S06b: pure camera and backdrop geometry (production helper source).
const {sceneScale,cameraGoal,cameraFollow,backdropRect}=new Function(js.slice(js.indexOf('function sceneScale'),js.indexOf('const $='))+';return {sceneScale,cameraGoal,cameraFollow,backdropRect}')();
for(const [w,h] of [[360,640],[390,844],[432,932],[600,700],[720,540],[740,360]]){
 const s=sceneScale(w,h);assert(s>0);
 for(const levels of [1,50,100,200,501]){
  const top={x:-90,z:130,w:40,d:60},goal=cameraGoal(top,levels,w,h);
  assert(Number.isFinite(goal.x)&&Number.isFinite(goal.y)&&goal.y>=0);
  const cx=top.x+top.w/2,cz=top.z+top.d/2;
  const screenX=w/2+((cx-cz)*.75-goal.x)*s;
  const screenY=h*.79+goal.y*s+(cx+cz)*.36*s-(levels+1)*29*s;
  assert(Math.abs(screenX-w/2)<1e-6);
  if(goal.y>0)assert(Math.abs(screenY-h*(h<500?.52:.48))<1e-6);
 }
 for(const [iw,ih] of [[720,1280],[1280,720],[1024,1536]])for(const motion of [false,true])for(const altitude of [0,29,1500,5800,30000])for(const lateral of [-1000,0,1000]){
  const r=backdropRect(iw,ih,w,h,altitude,lateral,motion);
  assert(Object.values(r).every(Number.isFinite));
  assert(r.x<=1e-6&&r.y<=1e-6&&r.x+r.w>=w-1e-6&&r.y+r.h>=h-1e-6);
  assert(Math.abs(r.w/r.h-iw/ih)<1e-6);
  if(!motion)assert.deepEqual(r,backdropRect(iw,ih,w,h,0,0,false));
 }
}
assert.equal(cameraFollow(0,100,0,44),56);
assert.equal(cameraFollow(0,100,.016,44,true),100);
assert(cameraFollow(80,100,.016,44)>80&&cameraFollow(80,100,.016,44)<100);
assert(Math.abs(cameraFollow(cameraFollow(80,100,.016,44),100,.016,44)-cameraFollow(80,100,.032,44))<1e-9);
assert.match(js,/Math\.min\(frameDt,\.05\)/);
assert.match(js,/if\(stack\.length\)updateCamera\(0,true\)/);
assert.match(js,/worldBlendAge=Math\.min\(\.9,worldBlendAge\+Math\.min\(\.25,frameDt\)\)/);
console.log('PASS: S06b camera tracking, viewport math, cover bounds, reduced motion and time-based interpolation.');

// S07: original loop profiles, bounded note budgets and differentiated haptics.
const {worldMusic,audioLevel,hapticCue}=new Function(js.slice(js.indexOf('function worldMusic'),js.indexOf('function feedbackPlan'))+';return {worldMusic,audioLevel,hapticCue}')();
const phrases=[];
for(let w=0;w<4;w++){
 const sequence=Array.from({length:16},(_,i)=>worldMusic(w,i));
 phrases.push(JSON.stringify(sequence));
 assert.deepEqual(worldMusic(w,16),sequence[0]);
 for(const {beat,notes} of sequence){
  assert(beat>=.25&&beat<=.4&&notes.length<=2);
  for(const n of notes){assert(n.midi>=40&&n.midi<=84&&n.gain>0&&n.gain<=.035&&n.length>.018&&n.length<.7);assert(['sine','triangle'].includes(n.wave));}
 }
}
assert.equal(new Set(phrases).size,4);
assert.deepEqual(worldMusic(99,0),worldMusic(0,0));
for(const [v,f,e] of [[-1,.65,0],[2,.65,1],[.5,.65,.5],[null,.65,.65],[NaN,1,1]])assert.equal(audioLevel(v,f),e);
for(const k of ['normal','perfect','world','miss','time','comboEnd'])for(const streak of [0,1,5,10,20,25])for(const recovery of [0,10]){
 const p=hapticCue(k,streak,recovery),arr=Array.isArray(p)?p:[p];
 assert(arr.length<=5&&arr.every(n=>Number.isInteger(n)&&n>=0&&n<=48)&&arr.reduce((a,b)=>a+b,0)<=150);
}
assert.notDeepEqual(hapticCue('perfect',5),hapticCue('perfect',10));
assert.notDeepEqual(hapticCue('perfect',10),hapticCue('perfect',20));
assert.notDeepEqual(hapticCue('perfect',5,10),hapticCue('perfect',5,0));
assert.match(js,/MAX_MUSIC_VOICES=8/);
assert.match(js,/musicNext<now-\.15/);
assert.match(js,/if\(!data.music\)stopMusic\(\)/);
assert.match(js,/if\(!data.haptic\)cancelHaptic\(\)/);
assert.match(js,/saved.sound!==false/);
console.log('PASS: S07 distinct original world motifs, volume migration, haptic limits and music lifecycle.');

// S04 standalone menu, fixed header and one scrollable content region.
for(const id of ['menu','menuTitle','menuBack','menuBody','homeWorld','homeGoal','homeProgress','homeTip','homeTipHide','helpBtn']){
 assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1);
}
assert.match(js,/\['home','hud','result','modal','menu'\]/);
assert.match(js,/if\(state==='menu'\)\{closeMenu\(\);return true\}/);
assert.match(js,/state=target;show\(target\);if\(target==='home'\)refreshHome\(\);else renderRewardAd\(\)/);
assert.match(js,/if\(!Number.isInteger\(i\)\|\|i<0\|\|i>=WORLDS.length\|\|!worldAvailable\(i\)\)return/);
assert.match(html,/\.menu-body\{[^}]*overflow-y:auto/);
assert.match(html,/\.menu-header button\{width:48px;height:48px/);
assert.match(html,/#menu\{[^}]*overflow:hidden/);
console.log('PASS: S04 unique menu nodes, back routing, locked-world guard and scroll structure.');

// S08a: deterministic acquisition model, not production prices.
const {verifyEconomy}=await import('./economy-analysis.mjs');
const economy=verifyEconomy();
const econ=(profile,mode,adRate)=>economy.find(r=>r.profile===profile&&r.mode===mode&&r.adRate===adRate);
assert.equal(econ('beginner','classic',0).first.p50,4);
assert.equal(econ('regular','classic',0).all.p50,59);
assert.equal(econ('expert','classic',0).all.p50,10);
assert.equal(econ('regular','combo',.25).all.p50,726);
console.log('PASS: S08a reproducible 2,400-session cosmetic acquisition model.');

// S08b: exercise the actual transaction implementation with a test-only registered catalog.
const {SKIN_SALES_ENABLED,SKIN_CATALOG,createSkinEngine,skinEngine}=new Function(js.slice(js.indexOf('const SKIN_SALES_ENABLED'),js.indexOf('const $='))+';return {SKIN_SALES_ENABLED,SKIN_CATALOG,createSkinEngine,skinEngine}')();
assert.equal(SKIN_SALES_ENABLED,false);
assert(Object.isFrozen(SKIN_CATALOG)&&SKIN_CATALOG.every(Object.isFrozen));
assert.equal(SKIN_CATALOG.filter(x=>x.registered).length,6);
assert.equal(SKIN_CATALOG.filter(x=>!x.registered).length,4);
const fixture=SKIN_CATALOG.map((item,i)=>({...item,registered:true,renderIndex:i}));
const engine=createSkinEngine(fixture,true);
const writes=[];
const write=next=>{writes.push(JSON.stringify(next));return true};
const initial={coins:3170,skin:2,bests:{classic:50},worldHigh:50,extra:{keep:true},ownedSkinIds:['future-skin']};
const original=JSON.stringify(initial);
assert.equal(skinEngine.transact(initial,'purchase','wood',write).code,'disabled');
assert.equal(skinEngine.transact(initial,'equip','wood',write).code,'unavailable');
assert.equal(skinEngine.effectiveIndex(initial),2);
assert.equal(skinEngine.effectiveIndex({...initial,equippedSkinId:'future-skin'}),0);
assert.equal(skinEngine.effectiveIndex({...initial,skin:99}),0);
assert.equal(skinEngine.effectiveIndex({...initial,skin:'2'}),0);
assert.equal(skinEngine.owns(initial,'future-skin'),false);
assert.equal(skinEngine.owns(initial,'wood'),false);
assert.equal(writes.length,0);
for(const id of ['pastel','crystal','gold','jelly','marble','neon'])assert.equal(engine.owns(initial,id),true);
assert.equal(engine.transact(initial,'purchase','pastel',write).code,'owned');
for(const coins of [0,119])assert.equal(engine.transact({...initial,coins},'purchase','wood',write).code,'insufficient');
for(const coins of [-1,NaN,Infinity,1.5,'120',Number.MAX_SAFE_INTEGER+1])assert.equal(engine.transact({...initial,coins},'purchase','wood',write).code,'invalid_balance');
assert.equal(engine.transact(initial,'purchase','__proto__',write).code,'unknown');
assert.equal(engine.transact(initial,'purchase',{id:'wood',price:1},write).code,'invalid');
assert.equal(engine.transact(initial,'equip','wood',write).code,'not_owned');
assert.equal(engine.transact({...initial,ownedSkinIds:'wood'},'purchase','wood',write).code,'invalid_ownership');
assert.equal(engine.transact({...initial,skinCatalogVersion:99},'purchase','wood',write).code,'unsupported_version');
assert.equal(engine.transact(initial,'purchase','wood',()=>{throw Error('quota')}).code,'storage_failed');
assert.equal(engine.transact(initial,'purchase','wood',()=>false).code,'storage_failed');
assert.equal(engine.transact(initial,'equip','neon',()=>{throw Error('quota')}).code,'storage_failed');
assert.equal(JSON.stringify(initial),original);
assert.equal(writes.length,0);
const exact=engine.transact({...initial,coins:120},'purchase','wood',write);
assert.equal(exact.next.coins,0);assert.equal(exact.next.skin,2);
assert.deepEqual(exact.next.ownedSkinIds,['future-skin','wood']);
assert.equal(engine.transact(exact.next,'purchase','wood',write).code,'owned');
assert.equal(writes.length,1);
const loaded=JSON.parse(writes[0]);assert.equal(engine.owns(loaded,'wood'),true);
const equipped=engine.transact(loaded,'equip','wood',write);
assert.equal(equipped.next.coins,0);assert.equal(equipped.next.equippedSkinId,'wood');assert.equal(engine.effectiveIndex(equipped.next),6);
assert.equal(skinEngine.effectiveIndex(equipped.next),0);
assert.equal(engine.transact(equipped.next,'equip','wood',write).code,'equipped');assert.equal(writes.length,2);
let collected=initial;
for(const id of ['wood','ceramic','hologram','stardust']){const result=engine.transact(collected,'purchase',id,write);assert.equal(result.ok,true);collected=result.next;}
assert.equal(collected.coins,0);assert.equal(collected.skin,2);
assert.deepEqual(collected.ownedSkinIds,['future-skin','wood','ceramic','hologram','stardust']);
assert.deepEqual(collected.bests,initial.bests);assert.deepEqual(collected.extra,initial.extra);
assert.equal(JSON.stringify(initial),original);
assert.match(js,/const SKIN_SALES_ENABLED=false/);
assert.doesNotMatch(js,/applySkinAction\('purchase'/);
assert.match(js,/localStorage\.setItem\('perfect-stack-v1',JSON.stringify\(next\)\);return true/);
console.log('PASS: S08b disabled production catalog, atomic purchase/equip, duplicate/invalid/legacy/future data and save failure.');

// S09a: reproducible daily goal and reward candidate model.
const {verifyMissions}=await import('./mission-analysis.mjs');
const missions=verifyMissions();
const mission=(profile,mode,plays)=>missions.find(r=>r.profile===profile&&r.mode===mode&&r.plays===plays);
assert.equal(mission('beginner','classic',3).allPct,49);
assert.equal(mission('beginner','classic',5).allPct,97);
assert.equal(mission('regular','classic',3).meanBonus,29.8);
assert.equal(mission('expert','combo',5).allPct,84);
console.log('PASS: S09a deterministic 2,400-day daily mission reward model.');

// S05c: prominent PERFECT banner plus tier-scaled geometry, not a tiny HUD chip.
for(const streak of [1,2,4,5,9,10,19,20,25,100]){
 const v=comboVisual(streak);
 assert.equal(v.headline,'PERFECT!');
 assert.equal(v.chain,streak===1?'':'× '+streak+' COMBO');
 assert(v.shards>=18&&v.shards<=45&&v.reach>=23&&v.reach<=66);
 assert(v.bannerDuration>=.85&&v.bannerDuration<=1.1&&v.rings>=1&&v.rings<=3);
 assert.equal(v.recoveryLabel,'');
}
assert.equal(comboVisual(5,10).recoveryLabel,'폭 +10 회복');
assert.equal(comboVisual(4,10).recoveryLabel,'');
assert(comboVisual(20).shards>comboVisual(5).shards);
assert(comboVisual(20).reach>comboVisual(5).reach);
assert(comboVisual(20).particleSize>comboVisual(1).particleSize);
assert.equal(comboVisual(20).rings,3);
assert.match(html,/<\/div><div id="flash" class="flash" aria-hidden="true"><strong id="perfectHeadline">PERFECT!<\/strong>/);
assert.match(html,/#hud \.flash strong\{[^}]*font-size:clamp\(38px,13vw,72px\)/);
assert.match(html,/#hud \.flash\.milestone strong\{font-size:clamp\(45px,15vw,82px\)/);
assert.match(html,/#hud \.flash\.pop\{display:flex;animation:perfectBurst/);
assert.match(html,/#hud \.flash\{[^}]*pointer-events:none/);
assert.match(html,/@media\(prefers-reduced-motion:reduce\)\{#hud \.flash\.pop\{animation:perfectStatic/);
console.log('PASS: S05c big PERFECT typography, tier progression, recovery truth and bounded visuals.');

// S09b: production progress helper, with test-only reward activation.
{
const {MISSION_REWARDS_ENABLED,validDay,localDay,progressView,recordProgress,missionClaim,badgeProgress}=new Function(js.slice(js.indexOf('const MISSION_REWARDS_ENABLED'),js.indexOf('const SKIN_SALES_ENABLED'))+';return {MISSION_REWARDS_ENABLED,validDay,localDay,progressView,recordProgress,missionClaim,badgeProgress}')();
assert.equal(MISSION_REWARDS_ENABLED,false);
for(const day of ['2026-12-31','2027-01-01','2028-02-29','2000-02-29'])assert(validDay(day));
for(const day of ['2027-02-29','1900-02-29','2026-04-31','2026-00-01','0000-01-01','2026-1-01','bad'])assert(!validDay(day));
assert.equal(localDay(new Date(2026,11,31,23,59)), '2026-12-31');
assert.equal(localDay(new Date(2027,0,1,0,1)), '2027-01-01');
const day='2026-12-15',tomorrow='2026-12-16';
let progress=progressView(undefined,day).value;
assert.equal(progress.dayKey,day);
for(let i=0;i<3;i++)progress=recordProgress(progress,day,day,20,5).value;
assert.deepEqual(progress.daily,{qualifiedRuns:3,floors:60,perfects:15,claimedIds:[]});
assert.deepEqual(progress.lifetime,{qualifiedRuns:3,perfects:15});
const cross=recordProgress(progress,day,tomorrow,20,5);
assert.equal(cross.code,'cross_day');assert.equal(cross.value.daily.floors,0);assert.equal(cross.value.lifetime.perfects,20);
const backwards=recordProgress(cross.value,day,day,20,5);
assert.equal(backwards.code,'rollback');assert.equal(backwards.value.dayKey,tomorrow);assert.equal(backwards.value.daily.floors,0);assert.equal(backwards.value.lifetime.perfects,25);
assert.equal(progressView(backwards.value,tomorrow).code,'current');
assert.equal(progressView({...progress,version:2},day).ok,false);
assert.equal(progressView({...progress,daily:{...progress.daily,floors:-1}},day).ok,false);
assert.equal(progressView({...progress,daily:{...progress.daily,claimedIds:['x','x']}},day).ok,false);
assert.equal(recordProgress(progress,day,day,5,6).ok,false);
assert.equal(recordProgress(progress,day,day,-1,0).ok,false);
const capped=recordProgress({...progress,lifetime:{qualifiedRuns:Number.MAX_SAFE_INTEGER,perfects:Number.MAX_SAFE_INTEGER}},day,day,20,5);
assert.equal(capped.value.lifetime.perfects,Number.MAX_SAFE_INTEGER);
let wallet={coins:100,progressV1:progress,skin:2,bests:{time:50,combo:10},worldHigh:200,extra:{keep:true}},writes=0;
const saveMission=()=>{writes++;return true};
assert.equal(missionClaim(wallet,day,'daily_runs',saveMission).code,'disabled');
assert.equal(missionClaim(wallet,day,'unknown',saveMission,true).code,'unknown');
assert.equal(missionClaim(wallet,tomorrow,'daily_runs',saveMission,true).code,'incomplete');
assert.equal(missionClaim(wallet,'2026-12-14','daily_runs',saveMission,true).code,'rollback');
assert.equal(missionClaim({...wallet,coins:Number.MAX_SAFE_INTEGER},day,'daily_runs',saveMission,true).code,'invalid_balance');
assert.equal(missionClaim(wallet,day,'daily_runs',()=>{throw Error('quota')},true).code,'storage_failed');
assert.equal(wallet.coins,100);assert.equal(wallet.progressV1.daily.claimedIds.length,0);assert.equal(writes,0);
for(const id of ['daily_runs','daily_floors','daily_perfect']){
 const res=missionClaim(wallet,day,id,saveMission,true);assert.equal(res.ok,true);wallet=JSON.parse(JSON.stringify(res.next));
 assert.equal(missionClaim(wallet,day,id,saveMission,true).code,'claimed');
}
assert.equal(writes,3);assert.equal(wallet.coins,130);assert.equal(wallet.skin,2);assert.deepEqual(wallet.extra,{keep:true});
assert.equal(badgeProgress(wallet).length,12);assert.equal(badgeProgress(wallet).filter(b=>b.done).length,6);
assert.equal(badgeProgress({...wallet,progressV1:{...progress,lifetime:{qualifiedRuns:100,perfects:1000}}}).filter(b=>b.done).length,12);
assert.match(html,/id="missionBtn"/);assert.match(html,/id="progressNotice"/);
assert.match(js,/const MISSION_REWARDS_ENABLED=false/);
assert.match(js,/data.coins\+=reward;settleProgress\(\)/);
console.log('PASS: S09b local date rollover/rollback, safe counters, achievements, atomic claim and reward gate.');

}

// S10: every catalog entry has en/ja translations and identical format placeholders.
{
 const {UI_TEXT,chooseLanguage,tr,set}=new Function(js.slice(js.indexOf('const UI_TEXT='),js.indexOf('const $='))+';return {UI_TEXT,chooseLanguage,tr,set:l=>uiLanguage=l}')();
 assert(Object.keys(UI_TEXT).length>=138);
 const tokens=s=>[...s.matchAll(/\{(\d+)\}/g)].map(m=>m[1]).sort();
 for(const [key,entry] of Object.entries(UI_TEXT))for(const locale of ['en','ja']){assert(entry[locale]);assert.deepEqual(tokens(entry[locale]),tokens(key));}
 for(const m of js.matchAll(/\btr\(['"]([^'"]+)['"]/g))assert(Object.prototype.hasOwnProperty.call(UI_TEXT,m[1]),'Missing translation: '+m[1]);
 for(const m of html.matchAll(/data-i18n(?:-aria)?="([^"]+)"/g))assert(Object.prototype.hasOwnProperty.call(UI_TEXT,m[1]),'Missing static translation: '+m[1]);
 assert.equal(chooseLanguage('ja','ko-KR'),'ja');assert.equal(chooseLanguage('','ko-KR'),'ko');assert.equal(chooseLanguage('invalid','fr-FR'),'en');assert.equal(chooseLanguage(undefined,'ja-JP'),'ja');
 set('en');assert.equal(tr('{0}까지 {1}층','Space',50),'50 floors to Space');set('ja');assert.equal(tr('{0}까지 {1}층','宇宙空間',50),'宇宙空間まであと50階');set('ko');assert.equal(tr('플레이'),'플레이');
 assert.match(html,/id="languageSelect"/);assert.match(js,/document.documentElement.setAttribute\?\.\('lang',uiLanguage\)/);
 assert.match(js,/menuPage==='missions'/);
}
console.log('PASS: S10 catalog completeness, placeholders, static keys, device fallback and stable route.');

// S11a native contracts: JS emits all five screens, native recognizes menu but never advertises there.
{
 const screenHandler=adsTest.slice(adsTest.indexOf('public void screen(String name)'),adsTest.indexOf('private boolean alive()'));
 for(const name of ['home','result','hud','modal','menu'])assert(screenHandler.includes('"'+name+'".equals(name)'));
 assert.match(screenHandler,/if \(!menu\(\) && active != 0 && !showing\) reset\(\)/);
 assert.match(adsTest,/private boolean menu\(\) \{ return "home"\.equals\(screen\) \|\| "result"\.equals\(screen\); \}/);
 assert.match(adsTest,/boolean reserve = menu\(\) && !keyboard && room\(\)/);
 assert.match(adsTest,/bannerWidth == Math\.min\(availableWidthDp\(\),480\)/);
 assert.match(adsTest,/if \(!foreground\(\) \|\| !menu\(\) \|\| keyboard \|\| !room\(\)/);
 assert.match(adsTest,/if \(!foreground\(\) \|\| !menu\(\) \|\| keyboard \|\| privacyOpen \|\| showing\) return/);
 const begin=adsTest.slice(adsTest.indexOf('private void begin(int id)'),adsTest.indexOf('private void settle(boolean ok)'));
 assert(begin.indexOf('if (active == id) return;')>=0&&begin.indexOf('if (active == id) return;')<begin.indexOf('active != 0'));
 assert.match(adsTest,/if \(!allowed\(\) \|\| !foreground\(\) \|\| keyboard \|\| !"result"\.equals\(screen\)\)/);
 assert.match(adsTest,/void blur\(\) \{ updateBanner\(\); \}/);
 assert.match(activity,/if \(focused\) rewardAds\?\.focus\(\) else rewardAds\?\.blur\(\)/);
}
console.log('PASS: S11a native screen, focus, keyboard, banner sizing and duplicate active request contracts.');

await import('./webgl-renderer.test.mjs');
