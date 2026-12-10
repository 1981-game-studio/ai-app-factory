'use strict';
const $=id=>document.getElementById(id),app=$('app'),c=$('scene'),ctx=c.getContext('2d'),homeCanvas=$('homeScene'),homeCtx=homeCanvas.getContext('2d');let saved={};try{saved=JSON.parse(localStorage.getItem('jump-up-v1')||'{}')||{}}catch{}const num=x=>Number.isFinite(x)&&x>=0?Math.floor(x):0;
const data={best:Number.isFinite(saved.best)?clamp(saved.best,0,MAX_HEIGHT):0,coins:num(saved.coins),owned:Array.from(new Set([0,...(Array.isArray(saved.owned)?saved.owned.filter(i=>Number.isInteger(i)&&i>=0&&i<SKINS.length):[])])),skin:0,team:initialTeam(saved.team),bestCombo:num(saved.bestCombo),actualBest:Number.isFinite(saved.actualBest)?clamp(saved.actualBest,0,MAX_HEIGHT):0,claimedChallenges:Number.isInteger(saved.claimedChallenges)?saved.claimedChallenges&CHALLENGE_MASK:0,skySeen:Number.isInteger(saved.skySeen)?saved.skySeen&SKY_MASK:0,music:typeof saved.music==='boolean'?saved.music:saved.sound!==false,sound:saved.sound!==false,haptic:saved.haptic!==false};if(data.owned.includes(saved.skin))data.skin=saved.skin;data.milestones=Number.isInteger(saved.milestones)?saved.milestones&15:milestoneMask(data.best);
// Old saves store actual crossed milestones, not a verified peak. Use those as the migration floor.
data.actualBest=Math.max(data.actualBest,...MILESTONES.filter((m,i)=>data.milestones&(1<<i)),0);
let runPeak=0;let selectDraft=null,selectStep=0,selectPulse=-1,previewAt=-1000,judgmentSeq=-1,gaugeJumps=-1,playLayout=null,milestoneAt=-10000,milestonePending='',milestoneId=0,lastHomePaint=-10000,gate={ready:0,go:0},skyRun=makeSkyRun(1),recordRun=makeRecordRun(0),dayTheme='day';const reducedMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;let state='home',previous='home',g=makeGame(),last=0,clock=0,impactAt=-10000,rewardRun=null,seq=0,W=180,H=360;
const audio=new JumpAudio(()=>{const A=window.AudioContext||window.webkitAudioContext;return A?new A():null});audio.setPreferences(data.music,data.sound);let audioForeground=true;
function formatHeight(m){return m>=1000?(m/1000).toFixed(2)+' km':m.toFixed(1)+' m'}
function persist(){try{localStorage.setItem('jump-up-v1',JSON.stringify(data))}catch{}}
const bridge=()=>window.JumpUpRewardAds;
function show(s){for(const n of ['home','hud','result','modal','select'])$(n).classList.toggle('hidden',n!==s);c.classList.toggle('hidden',!gameSceneVisible(s,previous));$('homeBackdrop').classList.toggle('hidden',!homeBackdropVisible(s,previous));try{bridge()?.screen(s==='select'?'modal':s)}catch{}if(state==='modal'||state==='result')audio.stopAll();syncAudio()}
function clearReward(){if(rewardRun?.pending)try{bridge()?.cancel(rewardRun.pending)}catch{}rewardRun=null}
function home(){selectDraft=null;clearReward();state='home';gate={ready:0,go:0};lastHomePaint=-10000;show('home');$('coins').textContent='코인 '+data.coins;$('best').textContent=formatHeight(data.best);$('bestCombo').textContent=String(data.bestCombo);$('homeTeam').textContent=teamFor(data.team).map(i=>CHAR_NAMES[i]).join(' + ');updateCollectionNav();drawHome(true)}
function syncAudio(){const active=audioForeground&&!document.hidden;audio.setActive(active);audio.setMode(audioScene(state,gate.ready>0,g.height,active,data.music));}
function primeAudio(){audio.setPreferences(data.music,data.sound);audio.unlock();syncAudio()}
window.jumpUpAudioActive=active=>{audioForeground=!!active;syncAudio()};
document.addEventListener('pointerdown',primeAudio,{passive:true});
document.addEventListener('keydown',primeAudio);

function start(){if(!art.ready)return;clearReward();g=makeGame();runPeak=0;skyRun=makeSkyRun(Math.floor(Math.random()*4294967296));recordRun=makeRecordRun(data.best);dayTheme=chooseDayTheme(Math.random());last=0;impactAt=-10000;judgmentSeq=-1;gaugeJumps=-1;milestoneAt=-10000;milestonePending='';milestoneId=0;state='play';gate=startGate();show('hud');measurePlayScene();refresh();renderStartCue();primeAudio()}
function renderStartCue(){
 const cue=$('startCue'),phase=gate.ready>0?'ready':gate.go>0?'go':'';
 if(cue.dataset.phase!==phase){cue.dataset.phase=phase;cue.textContent=phase==='ready'?'READY':phase==='go'?'GO!':'';if(phase==='ready')audio.cue('ready')}
 $('jump').disabled=gate.ready>0;
 if(gate.ready>0)$('prompt').textContent='준비!';
}
function startTone(){audio.cue('go')}
function feedback(q){if(data.haptic&&navigator.vibrate)navigator.vibrate(q==='perfect'?(g.superJump?[24,30,32]:24):q==='good'?9:35);audio.cue(q==='perfect'&&g.superJump?'super':q);if(g.superJump&&q==='perfect'||q==='miss')audio.cue('voice'+teamFor(data.team)[g.turn])}
function refresh(dt=0){const f=cameraFrame(g.height,g.elapsed,H,W,false,playLayout,flightFor(g));if(state==='play'&&gate.ready===0){runPeak=Math.max(runPeak,f.meters);scheduleSkyEncounter(skyRun,g,clock);const fresh=trackSkyEncounter(skyRun,f,W,H,clock,dt,playLayout?.hudSafe??0,data.skySeen);if(fresh){data.skySeen|=fresh;persist();audio.cue('discovery')}}$('height').textContent=formatHeight(g.best);$('altitude').textContent='현재 '+formatHeight(f.meters);$('lives').textContent='♥'.repeat(Math.max(0,g.lives))+'♡'.repeat(3-Math.max(0,g.lives));if(state==='play'&&gate.ready===0&&trackRecord(recordRun,f.meters,clock))audio.cue('record');const recordFlash=recordRun.crossed&&clock-recordRun.at<1300;$('world').textContent=recordFlash?'NEW RECORD!':WORLDS[f.zone];$('world').classList.toggle('record-crossed',recordFlash);recordMilestones(f.meters);renderGauge();renderJudgment()}
function renderGauge(){
 const model=timingGauge(g),gauge=$('timingGauge'),track=$('timingTrack'),p=$('prompt');
 if(gaugeJumps!==g.jumps){gaugeJumps=g.jumps;for(const [key,value] of [['good-start',model.goodStart],['perfect-start',model.perfectStart],['perfect-end',model.perfectEnd],['good-end',model.goodEnd],['landing',model.landing]])track.style.setProperty('--'+key,(100*value).toFixed(4)+'%')}
 track.style.setProperty('--cursor',(100*model.cursor).toFixed(4)+'%');
 const phase=model.quality!=='miss'?model.quality:model.early?'flight':'late';
 if(gauge.dataset.phase!==phase)gauge.dataset.phase=phase;
 const message=model.quality==='perfect'?'지금 터치!':model.quality==='good'?'터치!':!model.early?'시간 초과':timing(g)<-.45?'점프 중…':'착지 준비!';
 if(p.textContent!==message)p.textContent=message;
}
function recordMilestones(m){const fresh=newMilestones(m,data.milestones);if(!fresh)return;data.milestones|=fresh;milestonePending=milestoneLabel(fresh);milestoneAt=-10000;milestoneId++;persist();audio.cue('milestone')}
function renderJudgment(){const flash=$('flash');let j=judgmentFor(g,clock-impactAt),key='hit-'+g.impacts;
 if(!j&&milestonePending){if(milestoneAt===-10000)milestoneAt=clock;if(clock-milestoneAt<1050){j={quality:'milestone',label:milestonePending,combo:'NEW HEIGHT!'};key='milestone-'+milestoneId}else milestonePending=''}
 if(!j){flash.classList.remove('judgment-on');flash.dataset.quality='';flash.dataset.super='false';return}
 if(judgmentSeq===key)return;judgmentSeq=key;flash.classList.remove('judgment-on');flash.dataset.quality=j.quality;flash.dataset.super=String(j.quality==='perfect'&&g.superJump);$('judgmentText').textContent=j.label;$('judgmentCombo').textContent=j.combo;void flash.offsetWidth;flash.classList.add('judgment-on')
}
function action(){if(state!=='play'||gate.ready>0)return;const q=tap(g);if(q==='ignored')return;impactAt=clock;feedback(q);refresh();if(g.done)finish()}
function finish(){if(state!=='play')return;const record=g.best>data.best;data.best=Math.max(data.best,g.best);data.bestCombo=Math.max(data.bestCombo,g.maxCombo);data.actualBest=Math.max(data.actualBest,runPeak);data.coins+=g.coins;persist();rewardRun={amount:g.coins,pending:0,claimed:false};state='result';show('result');audio.cue(record?'record':'finish');$('resultTitle').textContent=record?'NEW RECORD!':'도전 종료';$('resultScore').textContent=formatHeight(g.best);$('stats').textContent='성공 '+g.jumps+'회 · 최고 콤보 '+g.maxCombo;$('actualPeak').textContent='실제 도달 '+formatHeight(runPeak);$('resultDiscovery').textContent=skyRun.newMask?'새 발견: '+SKY_OBJECTS.filter(o=>skyRun.newMask&o.bit).map(o=>o.name).join(', '):'도감 '+seenCount(data.skySeen)+' / '+SKY_OBJECTS.length;$('resultChallenge').textContent=claimableCount(data)?'받을 도전 보상 '+claimableCount(data)+'개':'도전 기록 확인';$('reward').textContent='코인 +'+g.coins;renderAd()}
function renderAd(note=''){const e=$('rewardAd');e.classList.toggle('hidden',!bridge()||!rewardRun?.amount);e.disabled=!!(rewardRun?.pending||rewardRun?.claimed);e.textContent=rewardRun?.claimed?'2배 보상 완료':rewardRun?.pending?'광고 준비 중…':'테스트 광고로 코인 2배';$('rewardNote').textContent=note}
function requestAd(){if(state!=='result'||!bridge()||!rewardRun?.amount||rewardRun.pending||rewardRun.claimed)return;const id=++seq;rewardRun.pending=id;renderAd();try{bridge().show(id)}catch{window.jumpUpRewardComplete(id,false)}}
window.jumpUpRewardComplete=(id,earned)=>{if(!rewardRun||rewardRun.pending!==id)return;const n=rewardAmount(rewardRun,id,earned);rewardRun.pending=0;if(n){rewardRun.claimed=true;data.coins+=n;persist();$('reward').textContent='코인 +'+(rewardRun.amount+n);renderAd('추가 보상 지급 완료')}else renderAd('광고를 완료하지 못했습니다. 기존 보상은 유지됩니다.')};
window.jumpUpAdPrivacy=ok=>{const e=$('privacyNote');if(e)e.textContent=ok?'개인정보 설정 확인 완료':'현재 변경할 옵션이 없습니다.'};
function closeModal(){state=previous;last=0;show(state==='play'?'hud':state);if(state==='home')home();if(state==='select')renderSelect();if(state==='play'){gate=startGate();measurePlayScene();refresh();renderStartCue();primeAudio()}}
function modal(title,body){if(state!=='modal')previous=state;state='modal';show('modal');$('panel').innerHTML='<h2>'+title+'</h2>'+body+'<button id="close" class="btn">뒤로 / 닫기</button>';$('close').onclick=closeModal}
function updateCollectionNav(){
 $('collectionBtn').textContent='도감 '+seenCount(data.skySeen)+'/'+SKY_OBJECTS.length;
 const count=claimableCount(data);$('challengeBtn').textContent='도전'+(count?' · '+count:'');
}
function collection(){
 if(!art.ready)return;
 modal('하늘 발견 도감','<div class="collectionProgress">'+seenCount(data.skySeen)+' / '+SKY_OBJECTS.length+' 발견</div><progress class="collectBar" max="'+SKY_OBJECTS.length+'" value="'+seenCount(data.skySeen)+'"></progress><div class="collectionGrid">'+SKY_OBJECTS.map(o=>{const e=collectionEntry(data.skySeen,o);return '<div class="collectCard" data-known="'+e.known+'" data-tier="'+o.tier+'"><canvas id="collect'+o.cell+'" width="192" height="144" aria-hidden="true"></canvas><strong>'+e.name+'</strong><small>'+({normal:'일반',special:'특별',rare:'희귀'}[o.tier])+'</small><small>'+formatHeight(o.min)+' ~ '+formatHeight(o.max)+'</small></div>'}).join('')+'</div>');
 for(const o of SKY_OBJECTS){const cv=$('collect'+o.cell),q=cv.getContext('2d'),scale=Math.min(168/o.sw,124/o.sh),w=o.sw*scale,h=o.sh*scale;q.imageSmoothingEnabled=false;
 q.drawImage(art.objects,(o.cell%3)*192+Math.floor((192-o.sw)/2),Math.floor(o.cell/3)*192+Math.floor((192-o.sh)/2),o.sw,o.sh,(192-w)/2,(144-h)/2,w,h);
 if(!(data.skySeen&o.bit)){q.globalCompositeOperation='source-in';q.fillStyle='#141b32';q.fillRect(0,0,192,144);q.globalCompositeOperation='source-over'}
 }
}
function challenges(){
 const units=(c,v)=>c.kind==='height'?formatHeight(v):Math.floor(v)+(c.kind==='seen'?'종':'회');
 modal('도전 과제','<div class="collectionProgress">받을 수 있는 보상 '+claimableCount(data)+'개 · 코인 '+data.coins+'</div><div class="challengeList">'+CHALLENGES.map(c=>{const n=challengeProgress(data,c),done=Boolean(data.claimedChallenges&c.bit);return '<div class="challengeCard"><div class="challengeHead"><strong>'+c.name+'</strong><small>+'+c.reward+' 코인</small></div><progress class="collectBar" max="'+c.target+'" value="'+n+'"></progress><div class="challengeFoot"><span>'+units(c,n)+' / '+units(c,c.target)+'</span><button id="claim-'+c.id+'" class="btn secondary" '+(done||n<c.target?'disabled':'')+'>'+(done?'받음':n>=c.target?'받기':'진행 중')+'</button></div></div>'}).join('')+'</div>');
 for(const c of CHALLENGES)$('claim-'+c.id).onclick=()=>{if(claimChallenge(data,c.id)){persist();challenges();audio.cue('claim')}};
}
function skins(){if(!art.ready)return;selectDraft=teamFor(data.team).slice();selectStep=0;selectPulse=-1;previewAt=-1000;state='select';show('select');renderSelect()}
function renderSelect(){if(!selectDraft)return;$('selectStage').textContent=selectStep===0?'1P · 왼쪽 캐릭터 선택':'2P · 오른쪽 캐릭터 선택';$('selectNext').textContent=selectStep===0?'1P 확정 · 다음':'팀 선택 완료';for(let i=0;i<2;i++){$('player'+i).classList.toggle('active',selectStep===i);$('playerName'+i).textContent=CHAR_NAMES[selectDraft[i]];const b=$('player'+i);b.setAttribute('aria-current',selectStep===i?'step':'false')}
for(let i=0;i<CHAR_NAMES.length;i++){const b=$('pick'+i);b.disabled=selectStep===1&&i===selectDraft[0];b.classList.toggle('picked',i===selectDraft[selectStep]);b.setAttribute('aria-pressed',i===selectDraft[selectStep]?'true':'false');const cv=$('face'+i),q=cv.getContext('2d');q.clearRect(0,0,cv.width,cv.height);sprite(q,cv.width/2,cv.height-4,cv.height/104*.98,SKINS[data.skin].c[i],'stand',false,i,0,false)}drawSelection(performance.now(),true)}
function drawSelection(t,force=false){if(!selectDraft||!force&&t-previewAt<75)return;previewAt=t;for(let i=0;i<2;i++){const cv=$('hero'+i),q=cv.getContext('2d'),v=selectDraft[i],age=t-selectPulse,celebrate=i===selectStep&&selectPulse>=0&&age<550;const id=celebrate?clipFrame('success',age/550,false,v):clipFrame('idle',t/idleDuration(v),true,v);q.clearRect(0,0,cv.width,cv.height);sprite(q,cv.width/2,cv.height-12,cv.width/104*.98,SKINS[data.skin].c[v],'stand',i===1,v,id,false)}}
function selectPick(id){if(state!=='select'||!selectDraft)return;const next=chooseCharacter(selectDraft,selectStep,id);if(next===selectDraft)return;selectDraft=next;selectPulse=performance.now();renderSelect()}
function selectNext(){if(state!=='select'||!selectDraft)return;if(selectStep===0){selectStep=1;selectPulse=-1;renderSelect();return}const index=teamIndex(selectDraft);if(index<0)return;data.team=index;persist();home()}
function selectBack(){if(state!=='select')return;if(selectStep===1){selectStep=0;selectPulse=-1;renderSelect()}else home()}
function costumes(){modal('기존 캐릭터 의상','<p>코인 '+data.coins+'</p>'+SKINS.map((s,i)=>'<div class="skin"><span><canvas id="preview'+i+'" width="224" height="112" style="position:static;width:132px;height:auto;display:block;image-rendering:pixelated"></canvas>'+s.name+'</span><button id="skin'+i+'" class="btn secondary" '+(data.skin===i||!data.owned.includes(i)&&data.coins<s.cost?'disabled':'')+'>'+(data.skin===i?'사용 중':data.owned.includes(i)?'선택':s.cost+' 코인')+'</button></div>').join(''));for(let i=0;i<SKINS.length;i++){const q=$('preview'+i).getContext('2d');sprite(q,56,108,1,SKINS[i].c[0],'stand',false,0);sprite(q,168,108,1,SKINS[i].c[1],'stand',true,1);$('skin'+i).onclick=()=>{if(!data.owned.includes(i)){if(data.coins<SKINS[i].cost)return;data.coins-=SKINS[i].cost;data.owned.push(i)}data.skin=i;persist();costumes()}}}
for(let i=0;i<CHAR_NAMES.length;i++)$('pick'+i).onclick=()=>selectPick(i);
$('selectNext').onclick=selectNext;$('selectBack').onclick=selectBack;$('selectClose').onclick=home;$('costumesBtn').onclick=costumes;
window.jumpUpBack=()=>{if(state==='select'){selectBack();return true}if(state==='modal'){closeModal();return true}if(state==='play'){$('pauseBtn').click();return true}if(state==='result'){home();return true}return false};
$('settingsBtn').onclick=()=>{modal('설정','<label class="setting">배경 음악<input id="music" type="checkbox" '+(data.music?'checked':'')+'></label><label class="setting">효과음<input id="sound" type="checkbox" '+(data.sound?'checked':'')+'></label><label class="setting">진동<input id="haptic" type="checkbox" '+(data.haptic?'checked':'')+'></label>'+(bridge()?'<button id="privacy" class="btn secondary">광고 개인정보 설정</button><p id="privacyNote"></p>':''));for(const k of ['music','sound','haptic'])$(k).onchange=e=>{data[k]=e.target.checked;persist();primeAudio()};if(bridge())$('privacy').onclick=()=>{try{bridge().privacy()}catch{window.jumpUpAdPrivacy(false)}}};
$('helpBtn').onclick=()=>modal('게임 방법','<p>상단 게이지의 커서가 황금색 PERFECT 구간에 들어오면 터치하세요.<br>초록색은 GOOD, 너무 빠르거나 늦으면 MISS입니다.<br>반대편 친구가 더 높이 날아갑니다.<br>연속 PERFECT 5회마다 슈퍼 점프!<br>콤보가 높아질수록 비행이 빨라집니다.<br>실수 3회면 종료됩니다.</p>');$('skinBtn').onclick=skins;$('collectionBtn').onclick=$('resultCollection').onclick=collection;$('challengeBtn').onclick=$('resultChallenge').onclick=challenges;
$('pauseBtn').onclick=()=>{if(state==='play'){modal('일시정지','<button id="quit" class="btn secondary">홈으로</button>');$('quit').onclick=home}};$('play').onclick=$('retry').onclick=start;$('toHome').onclick=home;$('jump').onclick=action;$('rewardAd').onclick=requestAd;
c.addEventListener('pointerup',e=>{if(state==='play'){e.preventDefault();action()}});document.addEventListener('keydown',e=>{if(e.code==='Escape'&&window.jumpUpBack()){e.preventDefault();return}if(e.code==='Space'&&!e.repeat&&state==='play'){e.preventDefault();action()}});document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden&&state==='play')$('pauseBtn').click();syncAudio()});
function measurePlayScene(){if(state!=='play')return;const a=app.getBoundingClientRect(),header=$('hudHeader').getBoundingClientRect(),jump=$('jump').getBoundingClientRect();if(a.height<=0||header.height<=0)return;const ratio=H/a.height;playLayout=playSceneLayout(H,W,(header.bottom-a.top)*ratio,(jump.top-a.top)*ratio)}
function resize(){const r=app.getBoundingClientRect();W=Math.max(120,Math.round(r.width));H=Math.max(180,Math.round(r.height));c.width=W;c.height=H;ctx.imageSmoothingEnabled=false;measurePlayScene();drawHome(true)}window.addEventListener('resize',resize);resize();
if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(measurePlayScene);observer.observe($('hudHeader'));observer.observe($('jump'));const homeObserver=new ResizeObserver(()=>drawHome(true));homeObserver.observe($('homeStage'))}
function drawHome(force=false){
 if(state!=='home'||!art.ready||!force&&clock-lastHomePaint<80)return;
 const r=$('homeBackdrop').getBoundingClientRect(),w=r.width,h=r.height;if(w<1||h<1)return;lastHomePaint=clock;
 const dpr=clamp(window.devicePixelRatio||1,1,2),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
 if(homeCanvas.width!==pw||homeCanvas.height!==ph){homeCanvas.width=pw;homeCanvas.height=ph}
 const stage=$('homeStage').getBoundingClientRect(),target=Math.min(h*.732,stage.bottom-r.top-32);
 const p=homeArtLayout(w,h,target);homeCtx.setTransform(dpr,0,0,dpr,0,0);homeCtx.clearRect(0,0,w,h);
 homeCtx.imageSmoothingEnabled=false;homeCtx.drawImage(art.homeRoof,p.x,p.y,p.w,p.h);
 homeCtx.save();homeCtx.globalAlpha=.18;homeCtx.fillStyle='#422d36';homeCtx.beginPath();homeCtx.ellipse(p.heroX+p.heroW*.49,p.heroY-3,p.heroW*.46,Math.max(2,p.heroH*.065),0,0,Math.PI*2);homeCtx.fill();homeCtx.restore();
 const breathe=1+Math.sin(clock/950)*.009;homeCtx.drawImage(art.homeHero,p.heroX,p.heroY-p.heroH*breathe,p.heroW,p.heroH*breathe);
}
function draw(){if(state==='home'){drawHome();return}if(!gameSceneVisible(state==='play'?'hud':state,previous))return;const demo=false,colors=SKINS[data.skin].c,layout=demo?null:playLayout,frame=cameraFrame(g.height,g.elapsed,H,W,demo,layout,flightFor(g)),base=frame.boardY,cx=Math.round(W/2),half=boardHalf(W),sc=layout?layout.scale:Math.min(1.23,Math.max(.54,(W-12)/220),Math.max(.54,H/420)),turn=demo?0:g.turn,age=clock-impactAt,motion=boardMotion(frame.u,age,g.last,turn,half,demo);
atmosphere(ctx,W,H,clock,frame,skyRun.node,layout?.hudSafe??0,dayTheme);
const quiet=reducedMotion();drawRecordFlag(ctx,recordRun,frame,W,H,layout?.hudSafe??0,formatHeight(recordRun.target));
if(!demo)comboWind(ctx,W,H,clock,frame,g.combo,g.superJump,layout?.hudSafe??0);
if(base<H+40)paintBoard(ctx,cx,base,half,motion);
for(let i=0;i<2;i++){const sign=i===0?-1:1,dx=sign*Math.min(half-12,W/2-52*sc-3),x=cx+dx+motion.shake,y=base-7+deckY(motion,dx,half),f=i===turn,foot=y-(f?frame.lift:0);
if(foot>H+8||foot<-10)continue;
const variant=teamFor(data.team)[i],id=gate.ready>0&&g.elapsed===0?clipFrame('prep',0,false,variant):animationFrame({flying:f,demo,u:frame.u,age,clock,last:g.last,combo:g.combo,variant});const [first,count]=(variant===2?GUEST_CLIPS:CLIPS).success;const cheer=!f&&!demo&&id>=first&&id<first+count?Math.sin((id-first)/(count-1)*Math.PI)*8:0;if(!demo&&f&&g.superJump){if(!quiet)superAura(ctx,x,foot-cheer,sc,frame.u,clock,layout?.hudSafe??0);drawFlightTrail(ctx,g,frame,x,foot-cheer,sc,variant,i===1,colors[variant],clock,layout?.hudSafe??0,quiet)}sprite(ctx,x,foot-cheer,sc,colors[variant],'stand',i===1,variant,id);
if(f||g.last==='miss')drawComicReaction(ctx,x,foot-cheer,sc,g,age,frame,variant,layout?.hudSafe??0,quiet);
if(!demo&&f&&Math.abs(timing(g))<=windowFor(g).good&&base<H){pixel(ctx,x-19,y+2,38,2,'#fff07a');pixel(ctx,x-21,y,2,5,'#fff07a');pixel(ctx,x+19,y,2,5,'#fff07a')}}
if(!demo&&base<H+30)impactFX(ctx,cx+(g.turn===0?1:-1)*Math.min(half-12,W/2-52*sc-3)+motion.shake,base-7+deckY(motion,(g.turn===0?1:-1)*Math.min(half-12,W/2-52*sc-3),half),age,g.last,g.impacts,g.combo,g.superJump)}
function tick(t){const dt=last?clamp((t-last)/1000,0,.05):0;last=t;if(state==='home')clock+=dt*1000;if(state==='play'){gate=stepGate(gate,dt);if(gate.started)startTone();if(gate.playDt>0){clock+=gate.playDt*1000;const before=g.impacts;advance(g,gate.playDt);if(g.impacts!==before){impactAt=clock;feedback(g.last)}}refresh(gate.playDt);renderStartCue();if(g.done)finish()}syncAudio();audio.pump();if(state==='select')drawSelection(t);else draw();requestAnimationFrame(tick)}home();$('play').disabled=true;$('skinBtn').disabled=true;$('play').textContent='그래픽 로딩…';loadArt().then(ok=>{$('play').disabled=!ok;$('skinBtn').disabled=!ok;$('play').textContent=ok?'GAME START!':'그래픽 로딩 실패 · 다시 실행';if(ok)drawHome(true);});requestAnimationFrame(tick);
