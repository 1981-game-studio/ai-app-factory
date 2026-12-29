'use strict';
const $=id=>document.getElementById(id),app=$('app'),c=$('scene'),ctx=c.getContext('2d');let saved={};try{saved=JSON.parse(localStorage.getItem('jump-up-v1')||'{}')||{}}catch{}const num=x=>Number.isFinite(x)&&x>=0?Math.floor(x):0;
const data={clearCount:safeScore(saved.clearCount),bestClearTime:Number.isFinite(saved.bestClearTime)&&saved.bestClearTime>0?saved.bestClearTime:0,bestScore:safeScore(saved.bestScore),best:Number.isFinite(saved.best)?clamp(saved.best,0,MAX_HEIGHT):0,coins:num(saved.coins),owned:Array.from(new Set([0,...(Array.isArray(saved.owned)?saved.owned.filter(i=>Number.isInteger(i)&&i>=0&&i<SKINS.length):[])])),skin:0,team:initialTeam(saved.team),bestCombo:num(saved.bestCombo),actualBest:Number.isFinite(saved.actualBest)?clamp(saved.actualBest,0,MAX_HEIGHT):0,claimedChallenges:Number.isInteger(saved.claimedChallenges)?saved.claimedChallenges&CHALLENGE_MASK:0,skySeen:Number.isInteger(saved.skySeen)?saved.skySeen&SKY_MASK:0,music:typeof saved.music==='boolean'?saved.music:saved.sound!==false,sound:saved.sound!==false,haptic:saved.haptic!==false};if(data.owned.includes(saved.skin))data.skin=saved.skin;data.milestones=Number.isInteger(saved.milestones)?saved.milestones&MILESTONE_MASK:milestoneMask(data.best)&15;
// Old saves store actual crossed milestones, not a verified peak. Use those as the migration floor.
if(!Number.isFinite(saved.actualBest))data.actualBest=Math.max(data.actualBest,...MILESTONES.filter((m,i)=>data.milestones&(1<<i)),0);
Object.assign(data,cosmeticState(saved),assistedState(saved));data.daily=dailyState(saved.daily,dailyKey());data.mastery=masteryState(saved.mastery);Object.assign(data,costumeState(saved));
let continueOffer=false,continueAdId=0;
let runPeak=0;let selectDraft=null,selectStartsGame=false,selectStep=0,selectPulse=-1,previewAt=-1000,judgmentSeq=-1,gaugeJumps=-1,playLayout=null,milestoneAt=-10000,milestonePending='',milestoneId=0,gate={ready:0,go:0},skyRun=makeSkyRun(1),recordRun=makeRecordRun(0),dayTheme='day';const reducedMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;let state='home',previous='home',g=makeGame(),last=0,clock=0,impactAt=-10000,rewardRun=null,seq=0,W=180,H=360;
const audio=new JumpAudio(()=>{const A=window.AudioContext||window.webkitAudioContext;return A?new A():null},typeof Audio==='function'?path=>new Audio(path):null,typeof JUMP_AUDIO_PACK==='undefined'?{}:JUMP_AUDIO_PACK);audio.setPreferences(data.music,data.sound);let audioForeground=true;
function formatHeight(m){return formatAltitude(m)}
function formatClearTime(s){const n=Math.max(0,Math.floor(s));return Math.floor(n/60)+'분 '+String(n%60).padStart(2,'0')+'초'}
const formatScore=n=>safeScore(n).toLocaleString('ko-KR');
function persist(){try{localStorage.setItem('jump-up-v1',JSON.stringify(data));return true}catch{return false}}
const bridge=()=>window.JumpUpRewardAds;
function renderStudentResultPose(){
 const canvas=$('studentResultPose'),side=teamFor(data.team).indexOf(STUDENT_CHARACTER);
 const visible=art.ready&&side>=0&&g.done&&!g.cleared&&g.last==='miss';
 canvas.classList.toggle('hidden',!visible);
 $('resultHeading').classList.toggle('student-result',visible);
 if(!visible)return;
 const q=canvas.getContext('2d'),frame=clipFrame('fail',1,false,STUDENT_CHARACTER);
 q.clearRect(0,0,canvas.width,canvas.height);
 sprite(q,canvas.width/2,canvas.height-4,1.04,undefined,'stand',side===1,STUDENT_CHARACTER,frame,false);
}
// The run is settled by the existing result path; only its presentation is deferred.
const END_SCENE_MOTION_MS=1200;
const END_CONTINUE_MS=10000;
const END_GAGS=Object.freeze(['최애 굿즈가 먼저 착지!','응원봉도 힘이 빠졌다!','기합만큼은 우주급!','앵콜은 다음 판에!','가발만 먼저 퇴근!','오늘 오답 노트에 추가!','요구르트 배달은 내일!','치킨이 날아갈 뻔!','배송 실패, 재배송 예정!','오늘 하체 운동 끝!','재접속이 필요합니다!','훈련은 다음 판에 계속!']);
const RETRY_GAGS=Object.freeze(['굿즈는 무사합니다!','응원봉 충전 중!','케이블은 별매예요!','포카부터 구해!','가발아, 출근해!','이 문제 또 나왔어…','빈 병은 돌려주세요!','치킨만 바삭하게 착지!','반송 주소가 여기네!','한 세트만 더!','남은 시간 1초!','군화 끈부터 다시!']);
const RECORD_GAGS=Object.freeze(['한정판 기록 획득!','응원봉 최고 출력!','최고 사양 인증!','차트 1위 등극!','실적 최고치 달성!','전교 1등 각!','오늘 물량 완판!','신기록 한 마리 추가!','최단 배송 기록!','개인 최고 중량!','서버 최고 기록!','특급 전사 인증!']);
const lastEnding=new Map();
const COSTUME_ENDINGS=Object.freeze({
 'reserve-leave':['펴 보니 오늘 복귀잖아!','오늘이 복귀일이라고?!','휴가 열차 탑승 완료!'],
 'pc-night':['커피는 다 마셨는데…','딱 5분만 잘게요…','한 방울도 안 흘렸다!'],
 'gym-builder':['발바닥에도 오일을 발랐나?','번호표만 1등이네!','오늘의 주인공은 이두근!'],
 'chicken-gold':['타이머가 왜 안 꺼져?!','치킨은 어디 가고 빵가루만…','황금 치킨 한 접시 나왔습니다!'],
 'courier-galaxy':['포털 입구가 바뀌었다!','우리 집에 나를 착불로 보냈네…','별자리로 서명해 주세요!'],
 'gym-god':['무릎이 떨린다…','오늘 포즈는 석상이 대신할게.','내 근육 그대로 조각했지!'],
 'pc-master':['레버가 뽑혔어!','의자만 만렙 찍었네…','네온 왕좌 펼치기 완료!'],
 'reserve-space':['함대가 거꾸로 간다!','전 함대… 낮잠 실시…','이 행성에 깃발 꽂았다!'],
 'pc-chef':['그릇이 미끄러졌어!','라면 가발에 달걀 추가요!','라면, 볶음밥, 핫도그 나왔습니다!'],
 'yogurt-space':['위성이 거꾸로 돈다!','토성아, 내 배달 가방 좀 놔 줘!','달님, 시원할 때 드세요!'],
 'fan-star':['앗, 음이탈!','잠깐! 아직 한 소절 남았는데!','앙코르! 다 같이 불러요!'],
 'student-research':['소수점이 도망갔어!','분명 한 점 차이였는데…','별에 정답 표시 완료!'],
 'red-demon':['어? 연기가 이쪽으로…','왕관만 멀쩡하네…','불꽃 왕관 점화!'],
 'blue-god':['어라, 후광이 기울었는데?','왕좌가 왜 목욕탕 의자야?!','황금 왕좌 소환 완료!'],
 'vendor-emperor':['어? 건전지가 빠졌네!','황제만 절전 모드…','전 가전제품, 전원 켜!'],
 'boss-gold':['금고 잠갔던가?','내 돈! 한 장만이라도 돌아와!','한 장도 안 놓쳤지!'],
 'reserve-trainer':['호각이 왜 딸꾹질을 하지?','거품 수염까지 완성!','전원 경례! 하나 둘!'],
 'gym-hero':['밴드가 돌아온다!','볼 근육까지 운동 완료!','힘 한 번 주니 매듭이 풀렸어!'],
 'courier-ninja':['잠깐, 옆집이잖아?!','반송장이 발목을 잡았다!','우편함에 쏙! 배송 완료!'],
 'courier-express':['손에 송장이 붙었다!','저까지 배송됐어요!','특급 배송 완료!'],
 'chicken-knight':['뚜껑이 흔들리는데?!','앞이 안 보여도 치킨은 안전해!','바삭한 한 접시 대령이오!'],
 'chicken-mascot':['꼬리 지퍼가 풀렸다!','수염에 솜 좀 떼 주세요!','달걀을 지켜냈다!'],
 'vendor-robot':['기계팔이 왜 날 잡지?!','포장 완료! 근데 왜 나야?!','공중 조립 성공!'],
 'vendor-repair':['나사 하나가 도망갔다!','케이블에 내가 묶였네!','수리 기록 경신!'],
 'blue-pro':['마이크가 코에!','화면 대신 헤드셋만 보여!','신기록 인터뷰 갑니다!'],
 'blue-cyber':['내 분신 어디 갔어?!','분신만 먼저 퇴근했다!','분신이랑 하이파이브!'],
 'red-hero':['방패가 왜 이렇게 무겁지?!','최애한테 깔렸다!','최애랑 정상 찍었다!'],
 'red-festival':['부채가 뒤집혔다!','머리띠만 신났네!','신기록 꽃비가 내린다!'],
 'student-wizard':['주문에 오타가 났어!','지우개가 주문까지 지웠어…','정답 별자리 완성!'],
 'student-sports':['가방 지퍼가 열렸어!','교재가 머리에 쏟아졌어!','종 치기 전에 도착!'],
 'fan-manager':['잠깐, 이어폰 줄이…','무전기에서 왜 기상 알람이?!','정시 도착! 바로 무대 갑니다!'],
 'fan-concert':['티켓이 돌돌돌!','포카가 머리 위에!','신기록 기념 포카 찰칵!'],
 'yogurt-market':['대파가 먼저 퇴근!','배추야, 돌아와!','신기록 특가 완판!'],
 'yogurt-agent':['눈썹에 성에가 꼈네!','장갑이 안 떨어져요!','한 병도 안 흔들렸어요!'],
 'boss-hero':['망토야, 앞이 안 보여!','가발은 날고 나는 돌돌…','오늘도 정시 퇴근을 지켰다!'],
 'boss-vacation':['오리 튜브가 푸슈우욱!','오리야, 바람 넣자!','오리 튜브 신기록!']
});
function nextEnding(v,side,costume){
 const key=costume??v,alternate=lastEnding.get(key)===false,lines=COSTUME_ENDINGS[costume];
 lastEnding.set(key,alternate);
 return {age:0,remaining:END_CONTINUE_MS,side,cue:'finish',failCue:costume==='fan-manager'?'radioAlarm':'fail'+v,alternate,
  line:lines?lines[Number(alternate)]:alternate?RETRY_GAGS[v]:END_GAGS[v],
  recordLine:lines?lines[2]:RECORD_GAGS[v]};
}
function endingClip(scene,side){
 if(side===scene.side)return 'fail';
 return scene.record?'success':scene.alternate?'land':'fail';
}
let endScene=null;
function drawEndScene(){
 if(!endScene)return;
 const cv=$('gameOverArt'),q=cv.getContext('2d'),pair=teamFor(data.team),quiet=reducedMotion();
 q.clearRect(0,0,cv.width,cv.height);
 for(let i=0;i<2;i++){
  const v=pair[i],failed=i===endScene.side,progress=quiet?1:clamp((endScene.age-(failed?0:300))/850,0,1),x=cv.width*(i===0?.28:.72),foot=cv.height-12;
  const frame=failed||progress>0?clipFrame(endingClip(endScene,i),progress,false,v):clipFrame('idle',0,false,v);
  const roll=failed&&!quiet&&heroBoss(v)&&frame===47;
  if(roll){
   const t=clamp((endScene.age-710)/(END_SCENE_MOTION_MS-710),0,1);
   const turn=t*t*(3-2*t),dir=i===0?1:-1;
   q.save();
   q.translate(x+dir*32*turn,foot-52-9*Math.sin(Math.PI*t));
   q.rotate(dir*2*Math.PI*turn);
   q.translate(-x,52-foot);
  }
  if(blueCyber(v))drawCyberEcho(q,x,foot,1.35,i===1,frame,progress,quiet);
  sprite(q,x,foot,1.35,SKINS[data.skin].c[v],'stand',i===1,v,frame,true);
  if(roll)q.restore();
 }
 drawEndProps(q,pair[endScene.side],endScene.side,endScene.age,cv.width,cv.height,quiet);
}
function revealEndScene(){
 if(!endScene)return;
 const cue=endScene.cue;endScene=null;
 if(state==='result'){show('result');audio.cue(cue)}
}
function renderEndSummary(){
 if(!endScene)return;
 $('gameOverRecord').classList.toggle('hidden',!endScene.record);
 $('gameOverScore').textContent=formatScore(g.score);
 $('gameOverHeight').textContent=formatHeight(runPeak);
 $('gameOverCombo').textContent=formatScore(g.maxCombo);
 const t=g.lastTiming?.kind;
 $('gameOverHint').textContent=t==='early'?'다음 도전 · 금색 구간까지 조금 더 기다려 보세요.':t==='late'||t==='timeout'?'다음 도전 · 금색 구간에 들어올 때 바로 터치하세요.':'다음 도전 · 금색 구간 중앙을 노려 보세요.';
}
function renderEndChoice(){
 const eligible=!!endScene&&continueOffer;
 $('gameOverContinueChoice').classList.toggle('hidden',!eligible);
 if(!eligible)return;
 const seconds=String(Math.ceil(endScene.remaining/1000));
 const counter=$('gameOverCountdown');
 if(counter.textContent!==seconds)counter.textContent=seconds;
 const bar=$('gameOverTimeBar');bar.value=endScene.remaining;
 $('gameOverContinueTimer').dataset.urgent=String(endScene.remaining<=3000);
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
// Keep the detailed-record panel isolated from result actions and settlement.
function setResultDetails(open,restoreFocus=false){
 const details=$('resultDetails'),toggle=$('resultDetailsToggle');
 const active=!!open&&state==='result'&&!endScene&&!continueOffer&&!details.classList.contains('hidden');
 const wasOpen=details.open;
 if(active)details.open=true;else $('resultDetails').open=false;
 for(const el of $('resultContent').children){if(el!==details)el.inert=active}
 $('resultActions').inert=active;
 toggle.inert=active;
 $('resultContent').tabIndex=active?-1:0;
 toggle.setAttribute('aria-expanded',String(active));
 if(active){$('resultDetailBody').scrollTop=0;$('resultDetailsClose').focus?.()}
 else if(wasOpen&&restoreFocus)toggle.focus?.();
}
let scenePointer=null;
function show(s){if(s!=='result'||endScene)setResultDetails(false);if(s!=='menuPage')closeCostumeCelebration(false);scenePointer=null;for(const n of ['home','hud','result','modal','select','menuPage'])$(n).classList.toggle('hidden',n!==s);if(s!=='result')endScene=null;const cinematic=s==='result'&&!!endScene;$('resultPanel').classList.toggle('hidden',cinematic);$('gameOverScene').classList.toggle('hidden',!cinematic);$('result').classList.toggle('endSceneActive',cinematic);if(cinematic)renderEndChoice();if(s==='result'&&!cinematic)renderStudentResultPose();c.classList.toggle('hidden',!gameSceneVisible(s,previous));$('homeBackdrop').classList.toggle('hidden',!homeBackdropVisible(s,previous));try{bridge()?.screen(cinematic?'hud':s)}catch{}if(state==='modal'||state==='menuPage'||state==='result')audio.stopAll();syncAudio()}
function clearReward(){if(continueAdId){try{bridge()?.cancel(continueAdId)}catch{}continueAdId=0}continueOffer=false;if(rewardRun?.pending)try{bridge()?.cancel(rewardRun.pending)}catch{}rewardRun=null}
function home(){shopOrigin=null;shopSection='';syncCostumeArt(data,teamFor(data.team));if(syncDaily(data,dailyKey()))persist();shopOpen=false;selectDraft=null;selectStartsGame=false;clearReward();state='home';gate={ready:0,go:0};show('home');$('coins').textContent='코인 '+data.coins;$('homeBestScore').textContent=formatScore(data.bestScore);updateCollectionNav();renderHomeQuick()}
function syncAudio(){const active=audioForeground&&!document.hidden;audio.setActive(active);audio.setMode(audioScene(state,gate.ready>0,g.height,active,data.music,!!activeBreakthrough(g)));}
function primeAudio(){
 // Reapplying preferences on every input cancels the current music duck.
 if(audio.bgm!==data.music||audio.effects!==data.sound)audio.setPreferences(data.music,data.sound);
 audio.unlock();
 syncAudio();
}
window.jumpUpAudioActive=active=>{audioForeground=!!active;syncAudio()};
document.addEventListener('pointerdown',primeAudio,{passive:true});
document.addEventListener('keydown',primeAudio);

// Intro is presentation only: the existing READY gate remains the sole input clock.
let lastIntroTeam=null,teamIntro=false;
function beginTeamIntro(team,prior){return team!==prior}
function teamIntroPose(variant,ready,quiet=false){
 if(!teamIntro||quiet||ready<=0)return null;
 const p=clamp(1-ready/READY_SECONDS,0,1);
 if(p>=.72)return null;
 const gag=selectionGag(variant);
 return p<.28?clipFrame(gag[2],p/.28,false,variant):clipFrame(gag[3],(p-.28)/.44,false,variant);
}
function renderTeamIntro(){
 const panel=$('teamIntro'),visible=state==='play'&&teamIntro&&gate.ready>0;
 panel.classList.toggle('hidden',!visible);
 if(!visible)return;
 const team=teamFor(data.team);
 for(let i=0;i<2;i++){
  const gag=selectionGag(team[i]);
  $('teamIntroName'+i).textContent=CHAR_NAMES[team[i]];
  $('teamIntroGag'+i).textContent=gag[0];
 }
}

function start(){
 if(!art.ready)return;
 const next=makeGame(Math.floor(Math.random()*4294967296),true);
 if(!next)return;
 clearReward();g=next;
 teamIntro=beginTeamIntro(data.team,lastIntroTeam);lastIntroTeam=data.team;
 runPeak=0;skyRun=makeSkyRun(Math.floor(Math.random()*4294967296));recordRun=makeRecordRun(data.actualBest);dayTheme=chooseDayTheme(Math.random());last=0;impactAt=-10000;judgmentSeq=-1;gaugeJumps=-1;milestoneAt=-10000;milestonePending='';milestoneId=0;state='play';gate=startGate();show('hud');measurePlayScene();refresh();renderStartCue();primeAudio()}
function renderStartCue(){
 const cue=$('startCue'),phase=gate.ready>0?'ready':gate.go>0?'go':'';
 if(cue.dataset.phase!==phase){cue.dataset.phase=phase;cue.textContent=phase==='ready'?'READY':phase==='go'?'GO!':'';if(phase==='ready')audio.cue('ready')}
 renderTeamIntro();
 $('jump').disabled=gate.ready>0||g.ending;
 if(gate.ready>0)$('prompt').textContent='준비!';
}
function startTone(){audio.cue('go')}
let warningRun=null,warningKey='',warningUntil=0,bossCueRun=null,bossCue=null;
function renderEncounterWarning(){
 const el=$('encounterWarning'),gauge=$('timingGauge'),w=state==='play'&&gate.ready===0?encounterWarning(g):null;
 if(warningRun!==g){warningRun=g;warningKey='';warningUntil=0}
 if(!w){warningKey='';warningUntil=0;el.classList.add('hidden');gauge.classList.remove('encounterShake');return}
 if(w.key!==warningKey){
  warningKey=w.key;warningUntil=clock+1200;
  el.dataset.kind=w.kind;$('warningTag').textContent=w.kind==='danger'?'⚠ WARNING':'⚡ 돌발 미션';
  $('warningTitle').textContent=w.title;$('warningDetail').textContent=w.detail;
  audio.cue('warning');
  if(data.haptic&&audioForeground&&!document.hidden&&navigator.vibrate)navigator.vibrate(w.shake&&!reducedMotion()?[45,55,65]:35);
 }
 const visible=clock<warningUntil;
 el.classList.toggle('hidden',!visible);
 gauge.classList.toggle('encounterShake',visible&&w.shake&&!gaugeHazard(g)&&!reducedMotion());
}
function feedback(q){
 if(data.haptic&&audioForeground&&!document.hidden&&navigator.vibrate)navigator.vibrate(impactHaptic(q,g.combo,g.superJump,reducedMotion()));
 // A successful gate/event owns the landing accent; do not play two fanfares together.
 if(g.gateNotice.includes('성공!'))audio.cue('gate');
 else if(g.eventNotice.includes('성공!'))audio.cue('claim');
 else audio.cue(landingSound(q,g.combo,g.superJump,superVisualState(g)==='charged'));
 if(q==='miss'&&!g.done)audio.cue('fail'+teamFor(data.team)[1-g.turn]);
 else if(g.superJump&&q==='perfect'&&!g.eventNotice.includes('성공!'))audio.cue('voice'+teamFor(data.team)[g.turn])
}
function refresh(dt=0){const f=cameraFrame(g.height,g.elapsed,H,W,false,playLayout,flightFor(g));if(state==='play'&&gate.ready===0){runPeak=Math.max(runPeak,f.meters);if(g.missCount===0)g.flawlessPeak=Math.max(g.flawlessPeak,f.meters);scheduleSkyEncounter(skyRun,g,clock);const fresh=trackSkyEncounter(skyRun,f,W,H,clock,dt,playLayout?.hudSafe??0,data.skySeen);if(fresh){data.skySeen|=fresh;persist();audio.cue('discovery')}}$('height').textContent=formatHeight(runPeak);$('runScore').textContent=formatScore(g.score);$('scoreMultiplier').textContent='×'+scoreMultiplier(g.perfectStreak);$('altitude').textContent=formatHeight(f.meters);renderRoute();$('lives').textContent='♥'.repeat(Math.max(0,g.lives))+'♡'.repeat(3-Math.max(0,g.lives));if(!g.continued&&state==='play'&&gate.ready===0&&trackRecord(recordRun,f.meters,clock))audio.cue('record');const recordFlash=!g.continued&&recordRun.crossed&&clock-recordRun.at<1300;$('world').textContent=g.ending?'블랙홀 · 흡수 중':recordFlash?'NEW RECORD!':WORLDS[f.zone];$('world').classList.toggle('record-crossed',recordFlash);recordMilestones(f.meters);renderGauge();renderJudgment();renderEncounterWarning();$('hud').classList.toggle('blackHoleEnding',g.ending);$('hud').classList.toggle('assistedRun',Boolean(g.continued));$('assistedHUD').classList.toggle('hidden',!g.continued);$('assistedHUD').textContent='이어하기 · 별도 기록';$('endingCue').classList.toggle('hidden',!g.ending)}
function renderRoute(){
 const goal=nextRouteGoal(runPeak),pct=Math.floor(routeProgress(runPeak)*100),charge=superCharge(g);
 $('routeFill').style.width=pct+'%';$('routeProgress').setAttribute('aria-valuenow',String(pct));$('routePercent').textContent=pct+'%';
 const b=activeBreakthrough(g),rhythm=rhythmFor(g);
 if(bossCueRun!==g||gate.ready>0){bossCueRun=g;bossCue=null}
 bossCue=bossProgressCue(g,bossCue);
 const reset=bossCue.reset&&clock-impactAt>=0&&clock-impactAt<850;
 const eventText=b||g.ending?'':altitudeEventText(g),event=altitudeEvent(g);
 const route=$('routeGoal');
 route.textContent=g.gateNotice||(reset?'돌파 기록 초기화 · 다시 도전!':b?b.name+' · '+(gateKeepsGood(g)?'누적':'연속')+' PERFECT '+bossCue.remaining+'회 남음':eventText||(goal.done?'블랙홀 도달!':'다음 · '+goal.name));
 route.classList.toggle('eventActive',Boolean(eventText)&&!g.gateNotice);
 route.dataset.pressure=reset?'reset':g.gateNotice.includes('성공!')||g.eventNotice.includes('성공!')?'success':b&&bossCue.remaining<=2?'final':!b&&event&&g.eventLeft<=2?'final':'normal';
 $('bossBand').dataset.pressure=reset?'reset':b&&bossCue.remaining<=2?'final':'normal';
 $('routeGoal').classList.toggle('gateActive',Boolean(b)||Boolean(g.gateNotice));
 $('difficultyLabel').textContent=b?'착지 '+rhythm.label+(g.gateIndex>=2?' · 변동 목표':' · 정밀 타이밍'):rhythm.name+' · '+rhythm.label+' 리듬';
 $('hud').classList.toggle('bossActive',Boolean(b));$('bossBand').classList.toggle('hidden',!b);$('normalSuperBand').classList.toggle('hidden',Boolean(b));
 if(b){$('bossTitle').textContent='⚠ '+b.boss;$('bossCount').textContent=g.gateProgress+'/'+b.required;for(let i=0;i<15;i++){const cell=$('bossMeter').children[i];cell.classList.toggle('hidden',i>=b.required);cell.classList.toggle('charged',i<g.gateProgress)}}
 $('superCount').textContent=charge+'/'+SUPER_EVERY;
 $('superMeter').dataset.ready=String(charge===SUPER_EVERY);const superState=superVisualState(g);$('normalSuperBand').dataset.superState=superState;$('superLabel').textContent=superState==='charged'?'NEXT SUPER':superState==='launch'?'SUPER!':'SUPER';
 for(let i=0;i<SUPER_EVERY;i++)$('superMeter').children[i].classList.toggle('charged',i<charge);
}
function renderGauge(){
 const model=timingGauge(g),gauge=$('timingGauge'),track=$('timingTrack'),p=$('prompt');
 if(gaugeJumps!==g.impacts){gaugeJumps=g.impacts;for(const [key,value] of [['good-start',model.goodStart],['perfect-start',model.perfectStart],['perfect-end',model.perfectEnd],['good-end',model.goodEnd],['landing',model.landing]])track.style.setProperty('--'+key,(100*value).toFixed(4)+'%')}
 track.style.setProperty('--cursor',(100*model.cursor).toFixed(4)+'%');
 const phase=model.quality!=='miss'?model.quality:model.early?'flight':'late';
 if(gauge.dataset.phase!==phase)gauge.dataset.phase=phase;
 const message=model.quality==='perfect'?'지금 터치!':model.quality==='good'?(activeBreakthrough(g)?(gateKeepsGood(g)?'GOOD · 진행 유지':'PERFECT 필요'):'터치!'):!model.early?'시간 초과':timing(g)<-.45?'점프 중…':'착지 준비!';
 const coach=state==='play'&&gate.ready===0?firstPlayCoach(g,data.bestCombo,model,clock-impactAt):null;
 gauge.dataset.coach=coach?coach.phase:'';
 const hazard=state==='play'&&gate.ready===0?gaugeHazard(g):null;
  if(hazard)$('difficultyLabel').textContent=hazard.name+' · 커서 교란';
  else if(coach)$('difficultyLabel').textContent=coach.label;
 const prompt=coach?coach.prompt:message;
 if(p.textContent!==prompt)p.textContent=prompt;
}
function recordMilestones(m){const fresh=newMilestones(m,data.milestones);if(!fresh)return;data.milestones|=fresh;milestonePending=milestoneLabel(fresh);milestoneAt=-10000;milestoneId++;persist();audio.cue('milestone')}
function renderJudgment(){const flash=$('flash');let j=judgmentFor(g,clock-impactAt),key='hit-'+g.impacts;
 if(!j&&milestonePending){if(milestoneAt===-10000)milestoneAt=clock;if(clock-milestoneAt<1050){j={quality:'milestone',label:milestonePending,combo:'NEW HEIGHT!'};key='milestone-'+milestoneId}else milestonePending=''}
 if(!j){$('teamComedyLine').textContent='';flash.classList.remove('judgment-on');flash.dataset.quality='';flash.dataset.super='false';flash.dataset.comboTier='normal';return}
 if(judgmentSeq===key)return;judgmentSeq=key;flash.classList.remove('judgment-on');flash.dataset.quality=j.quality;flash.dataset.super=String(j.quality==='perfect'&&g.superJump);flash.dataset.comboTier=impactFeedbackTier(j.quality,g.combo,g.superJump);$('judgmentText').textContent=j.label;$('judgmentCombo').textContent=flash.dataset.comboTier.startsWith('combo-')?j.combo.replace('× '+g.combo,g.combo+' COMBO!'):j.combo;const chemistry=state==='play'?teamComedyCue(g,teamFor(data.team),clock-impactAt):null;$('teamComedyLine').textContent=chemistry?chemistry.line:'';$('judgmentPoints').textContent=j.quality==='perfect'||j.quality==='good'?'+'+formatScore(g.lastScore)+(j.quality==='perfect'&&g.superJump?' · SUPER +500 포함':''):'';void flash.offsetWidth;flash.classList.add('judgment-on')
}
// Event and animation timestamps share the WebView monotonic time origin.
// Consume the fraction of a frame before judging, then the next frame consumes only its remainder.
function syncInputTime(event){const t=event?.timeStamp;if(!last||!Number.isFinite(t)||t<=last||t-last>1000)return true;const before=g.impacts,dt=clamp((t-last)/1000,0,.05);last=t;stepPlay(dt);return state==='play'&&!g.done&&!g.ending&&g.impacts===before;}
function action(event){if(state!=='play'||gate.ready>0)return;if(g.ending||!syncInputTime(event))return;const q=tap(g);if(q==='ignored')return;impactAt=clock;feedback(q);refresh();if(g.done)finish()}
function renderCostumeGoal(settled){
 const goal=settled?nextCostumeGoal(data):null;
 $('nextCostumeGoal').textContent=goal?'옷장 목표 · '+goal.name+' · '+(goal.remaining?formatScore(goal.remaining)+' 코인 남음':'구매 가능한 코인 확보'):'';
 return goal;
}
function setResultGoalOpen(open){
 const toggle=$('resultGoalToggle'),body=$('resultGoalBody');
 const active=!!open&&!toggle.classList.contains('hidden');
 body.classList.toggle('hidden',!active);
 toggle.setAttribute('aria-expanded',String(active));
 toggle.textContent=active?'다음 목표 접기 ▲':(toggle.dataset.summary||'다음 목표 보기')+' ›';
}
function renderResultGoals(settled){
 const box=$('resultHighlights'),goal=settled?nextDailyGoal(data.daily,dailyKey(),teamFor(data.team)):null;
 const bonus=settled&&($('dailyResult').textContent||$('masteryResult').textContent||$('eventResult').textContent||$('resultDiscovery').textContent);
 const mastery=settled?nextMasteryGoal(data,teamFor(data.team)):null;
 const costume=renderCostumeGoal(settled);
 const hasGoals=!!(goal||mastery||costume),goalToggle=$('resultGoalToggle');
 box.classList.toggle('hidden',!bonus&&!hasGoals);
 goalToggle.classList.toggle('hidden',!hasGoals);
 goalToggle.dataset.summary=goal?'다음 도전 · '+goal.name:mastery?'다음 칭호 · '+mastery.nextTitle:costume?'옷장 목표 · '+costume.name:'다음 목표 보기';
 setResultGoalOpen(hasGoals&&!$('resultGoalBody').classList.contains('hidden'));
 $('nextMasteryGoal').classList.toggle('hidden',!mastery);
 $('nextMasteryText').textContent=mastery?(mastery.inTeam?'다음 칭호 · ':'새 캐릭터 도전 · ')+mastery.name+' / '+mastery.nextTitle+'까지 '+formatScore(mastery.remaining)+'회':'';
 $('resultChangeTeam').classList.toggle('hidden',!settled);
 $('resultChangeTeam').disabled=!settled;
 $('nextDailyGoal').classList.toggle('hidden',!goal);
 $('nextDailyTitle').textContent=goal?'다음 도전 · '+goal.name:'';
 $('nextDailyDesc').textContent=goal?goal.desc:'';
 const unit=v=>goal&&['height','flawless'].includes(goal.id)?formatHeight(v):formatScore(v);
 $('nextDailyProgress').textContent=goal?unit(goal.progress)+' / '+unit(goal.target)+' · +'+goal.reward+' 코인':'';
 $('nextDailyFill').style.width=goal?Math.floor(100*goal.progress/goal.target)+'%':'0%';
 $('nextDailyBar').setAttribute('aria-valuenow',String(goal?Math.floor(100*goal.progress/goal.target):0));
}
// Only presentation: do not mutate the run, payout or saved state.
function renderResultSummary(){
 setResultGoalOpen(false);
 $('resultPerfectRate').textContent=(g.impacts?Math.round(g.perfectCount/g.impacts*100):0)+'%';
 $('resultMaxCombo').textContent=formatScore(g.maxCombo);
 $('resultContent').scrollTop=0;
 $('resultActions').scrollTop=0;
}
function renderResultTiming(showAdvice){
 $('retryTiming').textContent=showAdvice?timingAdvice(g):'';
 $('retryTiming').classList.toggle('hidden',!showAdvice);
}
function showContinueOffer(note=''){
 renderResultTiming(false);renderResultGoals(false);renderResultSummary();
 continueOffer=true;state='result';show('result');
 setResultDetails(false);$('resultDetails').classList.add('hidden');$('resultMode').textContent='';$('resultTitle').textContent='이어하기';$('resultScore').textContent=formatScore(g.score);$('resultBestScore').textContent=formatScore(data.bestScore);$('resultHeight').textContent=formatHeight(runPeak);$('stats').textContent='PERFECT '+g.perfectCount+' · GOOD '+g.goodCount+' · MISS '+g.missCount;$('accuracy').textContent='PERFECT 정확도 '+(g.impacts?Math.round(g.perfectCount/g.impacts*100):0)+'%';$('timingSummary').textContent=timingSummary(g);$('gateSummary').textContent=gateSummary(g);$('resultCombo').textContent='최고 콤보 '+g.maxCombo;$('spaceBonus').textContent='우주 도달 보너스 +'+formatScore(g.spaceBonus);$('clearStats').classList.add('hidden');$('resultDiscovery').textContent='';$('eventResult').textContent='';$('dailyResult').textContent='';$('masteryResult').textContent='';$('rewardLabel').textContent='획득 예정 코인';$('reward').textContent='+'+formatScore(g.coins);
 $('continuePanel').classList.remove('hidden');$('continueBalance').textContent='보유 코인 '+data.coins+' · 이어하기 기록은 별도 저장';$('continueCoin').disabled=!!continueAdId||data.coins<CONTINUE_COST;$('continueAd').classList.toggle('hidden',!bridge());$('continueAd').disabled=!!continueAdId;$('continueEnd').disabled=!!continueAdId;$('continueNote').textContent=note|| (data.coins<CONTINUE_COST?'코인이 부족합니다.':'');
 for(const id of ['rewardAd','retry','toHome'])$(id).classList.add('hidden');$('rewardNote').textContent='';
}
function resumeContinue(method){if(state!=='result'||!continueOffer||!continueRun(g,data,method))return false;continueOffer=false;continueAdId=0;persist();teamIntro=false;state='play';gate=startGate();last=0;impactAt=-10000;judgmentSeq=-1;gaugeJumps=-1;milestonePending='';$('continuePanel').classList.add('hidden');show('hud');measurePlayScene();refresh();renderStartCue();primeAudio();return true}
function requestContinueAd(){if(!continueOffer||continueAdId||!bridge()||!canContinue(g))return;const id=++seq;continueAdId=id;showContinueOffer('광고 준비 중…');try{bridge().show(id)}catch{window.jumpUpRewardComplete(id,false)}}
function endContinue(){if(!continueOffer||continueAdId)return;continueOffer=false;finalizeRun()}
function finish(){
 if(state!=='play')return;
 if(g.done&&!g.cleared&&g.last==='miss'){
  const side=g.turn,v=teamFor(data.team)[side];endScene=nextEnding(v,side,activeCostumeArt.get(v)?.id);
  endScene.record=!g.continued&&g.practiceGate===null&&(g.score>data.bestScore||runPeak>data.actualBest);
 }
 if(canContinue(g)){showContinueOffer();if(!endScene)audio.cue('finish')}else finalizeRun();
 if(endScene){
  const v=teamFor(data.team)[endScene.side],chemistry=teamComedy(teamFor(data.team));$('gameOverGag').textContent=CHAR_NAMES[v]+' · '+(endScene.record?endScene.recordLine:endScene.line)+(chemistry?' / '+chemistry.end:'');
  renderEndSummary();drawEndScene();audio.cue(endScene.failCue);}
}
function finalizeRun(){const priorBest=g.continued?data.assistedBestScore:data.bestScore,scoreRecord=!g.continued&&g.score>priorBest,record=!g.continued&&runPeak>data.actualBest;if(!settleRun(g,data,runPeak))return;const dailyBonus=dailyRecord(data,g,runPeak,teamFor(data.team),dailyKey(),priorBest);const newTitles=recordMastery(data,g,teamFor(data.team));persist();rewardRun={amount:g.coins,pending:0,claimed:false};state='result';show('result');$('continuePanel').classList.add('hidden');for(const id of ['retry','toHome'])$(id).classList.remove('hidden');const resultCue=g.cleared?'clear':record||scoreRecord?'record':'finish';if(endScene)endScene.cue=resultCue;else audio.cue(resultCue);$('resultTitle').textContent=g.cleared?'GAME CLEAR!':scoreRecord?'NEW BEST SCORE!':record?'NEW RECORD!':'도전 종료';setResultDetails(false);$('resultDetails').classList.remove('hidden');$('resultMode').textContent=g.continued?'이어하기 · 별도 기록':'';$('clearStats').classList.toggle('hidden',!g.cleared);$('clearStats').textContent=g.cleared?'블랙홀 도달! · '+formatClearTime(g.playTime)+' / 최단 '+formatClearTime(g.continued?data.assistedBestClearTime:data.bestClearTime):'';$('spaceBonus').textContent='우주 도달 보너스 +'+formatScore(g.spaceBonus);$('resultScore').textContent=formatScore(g.score);$('resultBestScore').textContent=formatScore(g.continued?data.assistedBestScore:data.bestScore);$('resultHeight').textContent=formatHeight(runPeak);$('stats').textContent='PERFECT '+g.perfectCount+' · GOOD '+g.goodCount+' · MISS '+g.missCount;$('accuracy').textContent='PERFECT 정확도 '+(g.impacts?Math.round(g.perfectCount/g.impacts*100):0)+'%';$('timingSummary').textContent=timingSummary(g);$('gateSummary').textContent=gateSummary(g);$('resultCombo').textContent='최고 콤보 '+g.maxCombo;$('resultDiscovery').textContent=skyRun.newMask?'새 발견: '+SKY_OBJECTS.filter(o=>skyRun.newMask&o.bit).map(o=>o.name).join(', '):'';$('masteryResult').textContent=newTitles.length?'칭호 해금: '+newTitles.map(t=>t.title).join(' · '):'';$('dailyResult').textContent=dailyBonus?'오늘의 도전 보상 +'+formatScore(dailyBonus)+' 코인 (별도 지급)':'';$('eventResult').textContent=g.eventBonus?'돌발 미션 보너스 +'+formatScore(g.eventBonus)+' 코인':'';$('rewardLabel').textContent='획득 코인';$('reward').textContent='+'+formatScore(g.coins);renderResultTiming(true);renderResultGoals(true);renderResultSummary();renderAd()}
function renderAd(note=''){const e=$('rewardAd');e.classList.toggle('hidden',!bridge()||!rewardRun?.amount);e.disabled=!!(rewardRun?.pending||rewardRun?.claimed);e.textContent=rewardRun?.claimed?'2배 보상 완료':rewardRun?.pending?'광고 준비 중…':'광고 보고 코인 × 2';$('rewardNote').textContent=note}
function requestAd(){if(state!=='result'||!bridge()||!rewardRun?.amount||rewardRun.pending||rewardRun.claimed)return;const id=++seq;rewardRun.pending=id;renderAd();try{bridge().show(id)}catch{window.jumpUpRewardComplete(id,false)}}
window.jumpUpRewardComplete=(id,earned)=>{if(continueAdId&&id===continueAdId){continueAdId=0;if(earned===true&&resumeContinue('ad'))return;showContinueOffer('광고를 완료하지 못했습니다.');return}if(!rewardRun||rewardRun.pending!==id)return;const n=rewardAmount(rewardRun,id,earned);rewardRun.pending=0;if(n){rewardRun.claimed=true;data.coins+=n;persist();$('reward').textContent='+'+formatScore(rewardRun.amount+n);renderResultGoals(true);renderAd('추가 보상 지급 완료')}else renderAd('광고를 완료하지 못했습니다. 기존 보상은 유지됩니다.')};
window.jumpUpAdPrivacy=ok=>{const e=$('privacyNote');if(e)e.textContent=ok?'개인정보 설정 확인 완료':'현재 변경할 옵션이 없습니다.'};
function closeModal(){shopOpen=false;state=previous;last=0;show(state==='play'?'hud':state);if(state==='home')home();if(state==='select')renderSelect();if(state==='play'){gate=startGate();measurePlayScene();refresh();renderStartCue();primeAudio()}}
// Dedicated home destinations; only pause uses the overlay.
function menuPage(title,body,kind=''){
 closeCostumeCelebration(false);
 if(state!=='menuPage')previous=state;
 shopOpen=false;state='menuPage';$('panel').innerHTML='';$('pageTitle').textContent=title;$('menuPage').dataset.kind=kind;
 $('pageBody').innerHTML=body;$('pageBody').scrollTop=0;show('menuPage');$('pageBack').onclick=closeMenuPage;
}
function closeMenuPage(){
 if(state!=='menuPage')return;
 if(closeCostumeCelebration())return;
 const origin=shopOrigin;
 if(origin&&['shop','costume'].includes($('menuPage').dataset.kind)){
  rememberShopScroll();shopOrigin=null;shopSection='';
  if(origin.tab==='mastery')masteryCollection();else collection();
  $('pageBody').scrollTop=origin.scroll;return;
 }
 rememberShopScroll();shopOpen=false;$('pageBody').innerHTML='';last=0;home();
}
function modal(title,body){shopOpen=false;if(state!=='modal')previous=state;state='modal';show('modal');$('panel').innerHTML='<h2>'+title+'</h2>'+body+'<button id="close" class="btn">뒤로 / 닫기</button>';$('close').onclick=closeModal}
function renderHomeQuick(){
 const team=teamFor(data.team),key=dailyKey(),d=data.daily,goal=nextDailyGoal(d,key,team);
 $('homeTeamNames').textContent=team.map(i=>CHAR_NAMES[i]).join(' + ');
 $('homeTeamBtn').disabled=!art.ready;
 $('homeDailyBtn').disabled=!art.ready;
 const locked=d.day!==key,missions=dailyMissions(d.day),complete=missions.every((m,i)=>Boolean(d.paid&(1<<i)));
 $('homeDailyLabel').textContent=locked?'날짜 확인 필요':complete?'오늘의 미션 완료':'오늘의 목표';
 const unit=v=>goal&&['height','flawless'].includes(goal.id)?formatHeight(v):formatScore(v);
 $('homeDailyText').textContent=locked?'일일 보상 잠김':goal?goal.name+' · '+unit(goal.progress)+' / '+unit(goal.target):complete?'모든 보상 지급 완료':'남은 도전 확인하기';
 $('homeDailyProgress').value=goal?Math.floor(100*goal.progress/goal.target):complete&&!locked?100:0;
}
function updateCollectionNav(){
 $('collectionBtn').textContent='도감 '+seenCount(data.skySeen)+'/'+SKY_OBJECTS.length;
 const count=claimableCount(data);$('challengeBtn').textContent='도전'+(count?' · '+count:'');
}
let shopOrigin=null,shopSection='';
const SHOP_SECTIONS=['costume','trail','aura','super'],SHOP_LABELS={costume:'코스튬',trail:'점프 궤적',aura:'오라',super:'슈퍼 점프'},shopScroll={},shopPicks={};
function rememberShopScroll(){
 if(state==='menuPage'&&shopSection&&['shop','costume'].includes($('menuPage').dataset.kind))shopScroll[shopSection]=$('pageBody').scrollTop||0;
}
function shopWallet(label){return '<div class="shopWallet"><div><small>보유 코인</small><strong>'+formatScore(data.coins)+'</strong></div><span>'+label+'</span></div>'}
function unifiedShopTabs(active){return '<div class="fxTabs shopTabs unifiedShopTabs" role="group" aria-label="상점 분류">'+SHOP_SECTIONS.map(k=>'<button class="btn secondary" id="tab-'+k+'" aria-pressed="'+(active===k)+'">'+SHOP_LABELS[k]+'</button>').join('')+'</div>'}
function showShopPage(section,body,kind){
 rememberShopScroll();shopSection=section;menuPage('코인 상점',body,kind);$('pageBody').scrollTop=shopScroll[section]||0;
 for(const k of SHOP_SECTIONS)$('tab-'+k).onclick=()=>{if(state!=='menuPage'||shopSection!==section||!['shop','costume'].includes($('menuPage').dataset.kind))return;if(k==='costume')costumeCollection();else effectShop(k,'',shopPicks[k])};
}
function openWardrobeFromCollection(tab){
 shopOrigin={tab,scroll:$('pageBody').scrollTop||0};shopSection='';costumeCollection();
}
function collectionTabs(tab){return '<div class="fxTabs dailyTabs"><button id="skyCollectionTab" class="btn secondary" aria-pressed="'+(tab==='sky')+'">하늘 발견</button><button id="masteryCollectionTab" class="btn secondary" aria-pressed="'+(tab==='mastery')+'">캐릭터 숙련도</button><button id="costumeCollectionTab" class="btn secondary" aria-pressed="'+(tab==='costume')+'">옷장 바로가기 ›</button></div>'}
function wireCollectionTabs(){$('skyCollectionTab').onclick=collection;$('masteryCollectionTab').onclick=masteryCollection;$('costumeCollectionTab').onclick=()=>openWardrobeFromCollection($('pageTitle').textContent==='캐릭터 숙련도'?'mastery':'sky')}
let wardrobeCharacter=4,wardrobeTier=0,wardrobeEpoch=0;
let costumeCelebration=null;
const COSTUME_CELEBRATION_MS=1300;
function costumeFeedback(result,item,image){
 if(result==='bought'&&item.tier&&image)openCostumeCelebration(item,image);
 else if(result==='equipped'){$('wardrobeNote').textContent='장착 완료 · 능력치 변화 없음';audio.cue('claim')}
}
function openCostumeCelebration(item,image){
 if(state!=='menuPage'||shopSection!=='costume'||costumeCelebration||!item?.tier||!image)return;
 costumeCelebration={item,image,age:0};
 const el=$('costumeCelebration');el.dataset.tier=String(item.tier);el.classList.remove('hidden');
 $('costumeCelebrationName').textContent=item.name;
 $('costumeCelebrationRarity').textContent=['기본','RARE · 희귀','HERO · 영웅','LEGEND · 전설'][item.tier];
 $('pageBody').inert=true;$('pageBack').inert=true;
 $('costumeCelebrationClose').focus?.({preventScroll:true});
 drawCostumeCelebration();audio.cue(item.tier===1?'claim':'record');
}
function closeCostumeCelebration(restore=true){
 if(!costumeCelebration)return false;
 costumeCelebration=null;$('costumeCelebration').classList.add('hidden');
 $('pageBody').inert=false;$('pageBack').inert=false;
 if(restore)$('wardrobeTier'+wardrobeTier)?.focus?.({preventScroll:true});
 return true;
}
function drawCostumeCelebration(){
 const scene=costumeCelebration;if(!scene)return;
 const cv=$('costumeCelebrationArt'),q=cv.getContext('2d'),quiet=reducedMotion(),p=quiet?1:clamp(scene.age/COSTUME_CELEBRATION_MS,0,1);
 q.clearRect(0,0,cv.width,cv.height);q.imageSmoothingEnabled=false;
 const id=p<.19?clipFrame('idle',0,false,scene.item.character):p<.72?clipFrame('fail',(p-.19)/.53,false,scene.item.character):clipFrame('success',(p-.72)/.28,false,scene.item.character);
 const sz=quiet?240:Math.round(240*(.83+.17*Math.min(1,p*5)));
 q.drawImage(scene.image,(id%8)*192,Math.floor(id/8)*192,192,192,(cv.width-sz)/2,cv.height-sz,sz,sz);
}
function stepCostumeCelebration(dt){
 if(!costumeCelebration||document.hidden||reducedMotion()||costumeCelebration.age>=COSTUME_CELEBRATION_MS)return;
 costumeCelebration.age=Math.min(COSTUME_CELEBRATION_MS,costumeCelebration.age+Math.max(0,dt)*1000);drawCostumeCelebration();
}

function wardrobeCards(items,tiers){
 return '<div class="wardrobeGrid" role="group" aria-label="의상 선택">'+items.map(c=>{
  const planned=Boolean(c.tier&&!c.asset),equipped=c.tier?data.costumeEquipped?.[c.character]===c.id:!data.costumeEquipped?.[c.character],owned=!c.tier||data.costumeOwned.includes(c.id);
  const locked=!planned&&!owned&&(data.mastery?.[c.character]||0)<(c.required||0);
  const short=!planned&&!owned&&!locked&&Number.isFinite(data.coins)?Math.max(0,c.cost-data.coins):0;
  const state=planned?'planned':equipped?'equipped':owned?'owned':locked?'locked':short?'poor':'available';
  const status=planned?'제작 예정':equipped?'장착 중':owned?'보유 중':formatScore(c.cost)+' 코인';
  const detail=locked?'숙련도 '+formatScore(c.required)+'회 필요':short?formatScore(short)+' 코인 부족':'';
  return '<button class="wardrobeTile" id="wardrobeTier'+c.tier+'" data-tier="'+c.tier+'" data-planned="'+planned+'" data-state="'+state+'" aria-pressed="'+(c.tier===wardrobeTier)+'"><span class="wardrobeRarity">'+tiers[c.tier]+'</span>'+(planned?'<span class="wardrobePlaceholder" aria-hidden="true">?</span>':'<canvas id="wardrobeThumb'+c.tier+'" width="192" height="192" aria-hidden="true"></canvas>')+'<strong>'+c.name+'</strong><small id="wardrobeState'+c.tier+'">'+status+'</small>'+(detail?'<span class="shopTileHint">'+detail+'</span>':'')+'</button>';
 }).join('')+'</div>';
}
function costumeCollection(){
 if(!art.ready)return;
 const oldStrip=$('wardrobeRoster'),oldScroll=oldStrip?.scrollLeft;
 const epoch=++wardrobeEpoch,items=COSTUMES.filter(c=>c.character===wardrobeCharacter),item=items[wardrobeTier],m=masteryEntry(data,wardrobeCharacter),tiers=['기본','희귀','영웅','전설'];
 const labels={planned:'제작 예정',unavailable:'원화 확인 중',locked:'숙련도 부족',poor:'코인 부족',buy:'구매 및 장착',equip:'장착',equipped:'장착 중'};
 const roster='<div class="wardrobeHeading"><strong>캐릭터 선택</strong><small>'+CHAR_NAMES[wardrobeCharacter]+' · '+(wardrobeCharacter+1)+' / '+CHAR_NAMES.length+'</small></div><div class="wardrobeRoster" id="wardrobeRoster" role="group" aria-label="캐릭터 선택">'+CHAR_NAMES.map((name,id)=>'<button class="wardrobeAvatar" id="wardrobeChar'+id+'" aria-pressed="'+(id===wardrobeCharacter)+'"><canvas id="wardrobeFace'+id+'" width="192" height="192" aria-hidden="true"></canvas><span>'+name+'</span></button>').join('')+'</div>';
 showShopPage('costume',shopWallet('추가 의상 '+data.costumeOwned.length+' / 36')+unifiedShopTabs('costume')+roster+'<div class="wardrobeHeading"><strong>코스튬</strong><small>의상을 선택해 미리보기</small></div>'+wardrobeCards(items,tiers)+'<div class="shopFocus wardrobeFocus"><div class="fxLive"><canvas id="wardrobePreview" width="280" height="240" aria-label="의상 미리보기"></canvas><span id="wardrobePlaceholder" class="wardrobePlaceholder hidden" aria-hidden="true">?</span></div><div class="shopDetail"><strong>'+item.name+'</strong><p>'+tiers[item.tier]+' · '+(item.cost?formatScore(item.cost)+' 코인':'무료')+'</p><small>'+(item.required?'숙련도 '+formatScore(m.n)+' / '+formatScore(item.required)+'회':'숙련도 조건 없음')+'</small><button id="wardrobeAction" class="btn" disabled>'+labels[costumeStatus(data,item)]+'</button><div id="wardrobeSavings" class="hidden"><progress id="wardrobeSavingsBar" class="collectBar" max="100" value="0" aria-label="의상 구매 코인 모으기"></progress><small id="wardrobeSavingsText"></small></div><small id="wardrobeNote" role="status">'+(item.tier?'원화 미등록 의상은 구매할 수 없습니다.':'기본 의상 · 능력치 변화 없음')+'</small></div></div><p class="shopHint">무료 미리보기 · 영구 소장 · 능력치 변화 없음</p>','costume');
 const strip=$('wardrobeRoster');
 for(let id=0;id<CHAR_NAMES.length;id++){
  const face=$('wardrobeFace'+id),q=face.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(art.atlas[id],0,0,192,192,0,0,192,192);
  $('wardrobeChar'+id).onclick=e=>{wardrobeCharacter=id;wardrobeTier=0;costumeCollection();if(e?.detail===0)$('wardrobeChar'+id).focus({preventScroll:true})};
 }
 const selected=$('wardrobeChar'+wardrobeCharacter);
 strip.scrollLeft=oldScroll??Math.max(0,selected.offsetLeft-strip.offsetLeft-(strip.clientWidth-selected.offsetWidth)/2);
 for(const c of items)$('wardrobeTier'+c.tier).onclick=e=>{wardrobeTier=c.tier;costumeCollection();if(e?.detail===0)$('wardrobeTier'+c.tier).focus({preventScroll:true})};
 const cv=$('wardrobePreview'),q=cv.getContext('2d'),button=$('wardrobeAction'),note=$('wardrobeNote');
 function paint(im){q.clearRect(0,0,cv.width,cv.height);q.imageSmoothingEnabled=false;q.drawImage(im,0,0,192,192,40,20,200,200)}
 let previewImage=null;
 function refreshAction(ready){
  const status=costumeStatus(data,item,ready),savings=ready?costumeSavings(data,item):null;
  $('wardrobeSavings').classList.toggle('hidden',!savings);
  $('wardrobeSavingsBar').value=savings?savings.percent:0;
  $('wardrobeSavingsText').textContent=savings?formatScore(savings.saved)+' / '+formatScore(savings.cost)+' 코인 · '+(savings.remaining?formatScore(savings.remaining)+' 코인 남음':'구매 가능'):'';
  button.textContent=labels[status]||'사용 불가';
  button.dataset.state=status;
  if(status==='poor'&&savings)note.textContent=formatScore(savings.remaining)+' 코인을 더 모으면 구매할 수 있습니다.';
  else if(status==='locked')note.textContent='숙련도 '+formatScore(Math.max(0,item.required-m.n))+'회 더 필요합니다.';
  else if(status==='equipped')note.textContent='현재 장착 중 · 능력치 변화 없음';
  button.disabled=status!=='buy'&&status!=='equip';
  button.onclick=()=>{
   if(costumeCelebration||button.disabled||state!=='menuPage'||shopSection!=='costume'||epoch!==wardrobeEpoch||$('wardrobePreview')!==cv)return;
   const before={coins:data.coins,...costumeState(data)};
   const result=costumeAction(data,item.id,ready);
   if(result!=='bought'&&result!=='equipped')return;
   if(!persist()){
    Object.assign(data,before);
    note.textContent='저장 실패 · 코인과 장착 상태를 유지했습니다.';
    return;
   }
   button.disabled=true;
   syncCostumeArt(data,teamFor(data.team));
   costumeCollection();
   costumeFeedback(result,item,previewImage);
  };
 }
 function thumb(c,im){const tile=$('wardrobeThumb'+c.tier);if(!tile||!im)return;const tq=tile.getContext('2d');tq.imageSmoothingEnabled=false;tq.drawImage(im,0,0,192,192,0,0,192,192)}
 function unavailable(){cv.classList.add('hidden');$('wardrobePlaceholder').classList.remove('hidden')}
 if(!item.tier){paint(art.atlas[item.character]);refreshAction(true)}
 else if(!item.asset){unavailable();refreshAction(false)}
 else note.textContent='의상 원화 불러오는 중…';
 for(const c of items){
  if(!c.tier){thumb(c,art.atlas[c.character]);continue}
  if(!c.asset)continue;
  loadCostumeImage(c).then(im=>{
   if(epoch!==wardrobeEpoch||state!=='menuPage'||shopSection!=='costume'||$('wardrobePreview')!==cv)return;
   if(im)thumb(c,im);else $('wardrobeState'+c.tier).textContent='로딩 실패';
   if(c.id!==item.id)return;
   if(im){previewImage=im;paint(im);note.textContent='실제 의상 미리보기 · 능력치 변화 없음';refreshAction(true)}
   else{unavailable();note.textContent='원화 로딩 실패 · 구매 불가';refreshAction(false)}
  });
 }
}
// U03d: read-only progress presentation; do not change discovery or reward rules.
function progressOverview(label,value,max,detail,extra=''){
 return '<section class="progressOverview"><div class="progressOverviewHead"><strong>'+label+'</strong><b>'+formatScore(value)+' / '+formatScore(max)+'</b></div><progress class="collectBar" aria-label="'+label+' 진행률" max="'+max+'" value="'+value+'"></progress><p>'+detail+'</p>'+extra+'</section>';
}
function skyProgressView(mask){
 const count=seenCount(mask),next=SKY_OBJECTS.filter(o=>!(mask&o.bit)).sort((a,b)=>a.min-b.min||a.cell-b.cell)[0];
 const tiers=['normal','special','rare'].map(tier=>{const objects=SKY_OBJECTS.filter(o=>o.tier===tier);return {tier,known:objects.filter(o=>mask&o.bit).length,total:objects.length}});
 return {count,total:SKY_OBJECTS.length,next,tiers};
}
function masteryProgressView(d,team){
 const entries=CHAR_NAMES.map((_,id)=>masteryEntry(d,id)).sort((a,b)=>Number(team.includes(b.id))-Number(team.includes(a.id))||a.id-b.id);
 return {entries,unlocked:entries.reduce((n,e)=>n+e.rank,0),total:CHAR_NAMES.length*(MASTERY_TIERS.length-1),goal:nextMasteryGoal(d,team)};
}
function masteryCollection(){
 if(!art.ready)return;
 const team=teamFor(data.team),view=masteryProgressView(data,team),goal=view.goal;
 const detail=goal?'다음 칭호 · '+goal.name+' '+goal.nextTitle+' · 성공 착지 '+formatScore(goal.remaining)+'회 남음'+(goal.inTeam?'':' (팀 변경 필요)'):'모든 캐릭터 칭호 수집 완료!';
 menuPage('캐릭터 숙련도',collectionTabs('mastery')+progressOverview('칭호 수집',view.unlocked,view.total,detail)+'<p class="fxHint">이어하기 없이 종료한 판의 성공 착지를 팀 두 캐릭터에게 각각 기록 · 능력치 변화 없음</p><div class="collectionGrid goalCollectionGrid masteryCollectionGrid">'+view.entries.map(e=>{const complete=e.rank===MASTERY_TIERS.length-1;return '<div class="collectCard" data-known="true" data-team="'+team.includes(e.id)+'"><span class="collectState">'+(team.includes(e.id)?'현재 팀':complete?'칭호 완성':'숙련도 '+e.rank+'/'+(MASTERY_TIERS.length-1))+'</span><canvas id="mastery'+e.id+'" width="192" height="144" aria-hidden="true"></canvas><strong>'+e.name+'</strong><small>'+e.title+'</small><progress class="collectBar" aria-label="'+e.name+' 숙련도 진행률" max="'+e.next+'" value="'+e.n+'"></progress><small>'+formatScore(e.n)+' / '+formatScore(e.next)+'회</small><small>'+(complete?'모든 칭호 획득':MASTERY_TITLES[e.id][e.rank+1]+' · '+formatScore(e.next-e.n)+'회 남음')+'</small></div>'}).join('')+'</div>','progress');
 wireCollectionTabs();for(const e of view.entries){const cv=$('mastery'+e.id),q=cv.getContext('2d');sprite(q,cv.width/2,cv.height-4,cv.height/104*.98,undefined,'stand',false,e.id,0,false)}
}
function collection(){
 if(!art.ready)return;
 const view=skyProgressView(data.skySeen),detail=view.next?'미발견 후보 · 점프 최고 높이 '+formatHeight(view.next.min)+' ~ '+formatHeight(view.next.max)+' · 확률 등장':'하늘 발견 도감 수집 완료!';
 const tiers='<div class="collectionTiers">'+view.tiers.map(t=>'<span data-tier="'+t.tier+'">'+({normal:'일반',special:'특별',rare:'희귀'}[t.tier])+' <b>'+t.known+'/'+t.total+'</b></span>').join('')+'</div>';
 menuPage('하늘 발견 도감',collectionTabs('sky')+progressOverview('발견 수집',view.count,view.total,detail,tiers)+'<div class="collectionGrid goalCollectionGrid">'+SKY_OBJECTS.map(o=>{const e=collectionEntry(data.skySeen,o);return '<div class="collectCard" data-known="'+e.known+'" data-tier="'+o.tier+'"><span class="collectState">'+(e.known?'발견 완료':'미발견')+'</span><canvas id="collect'+o.cell+'" width="192" height="144" aria-hidden="true"></canvas><strong>'+e.name+'</strong><small>'+({normal:'일반',special:'특별',rare:'희귀'}[o.tier])+'</small><small>'+formatHeight(o.min)+' ~ '+formatHeight(o.max)+'</small></div>'}).join('')+'</div>','progress');
 wireCollectionTabs();for(const o of SKY_OBJECTS){const cv=$('collect'+o.cell),q=cv.getContext('2d'),scale=Math.min(168/o.sw,124/o.sh),w=o.sw*scale,h=o.sh*scale;q.imageSmoothingEnabled=false;
 q.drawImage(art.objects,(o.cell%3)*192+Math.floor((192-o.sw)/2),Math.floor(o.cell/3)*192+Math.floor((192-o.sh)/2),o.sw,o.sh,(192-w)/2,(144-h)/2,w,h);
 if(!(data.skySeen&o.bit)){q.globalCompositeOperation='source-in';q.fillStyle='#141b32';q.fillRect(0,0,192,144);q.globalCompositeOperation='source-over'}
 }
}
function dailyTabs(tab){return '<div class="fxTabs dailyTabs"><button id="dailyTab" class="btn secondary" aria-pressed="'+(tab==='daily')+'">오늘의 도전</button><button id="lifetimeTab" class="btn secondary" aria-pressed="'+(tab==='lifetime')+'">누적 도전</button></div>'}
function wireDailyTabs(){$('dailyTab').onclick=dailyChallenges;$('lifetimeTab').onclick=challenges}
function dailyProgressView(d,key,team){
 const missions=dailyMissions(d.day),locked=d.day!==key,rows=missions.map((m,i)=>({m,i,paid:Boolean(d.paid&(1<<i)),pairReady:!m.pair||m.pair.every(id=>team.includes(id)),n:Math.min(m.target,safeScore(d.progress[i]))}));
 const baseDone=rows.slice(0,3).filter(r=>r.paid).length,paidCount=rows.filter(r=>r.paid).length;
 const earned=rows.reduce((n,r)=>n+(r.paid?r.m.reward:0),d.allPaid?DAILY_CLEAR_BONUS:0),total=missions.reduce((n,m)=>n+m.reward,DAILY_CLEAR_BONUS);
 return {rows,locked,baseDone,paidCount,earned,total,goal:nextDailyGoal(d,key,team)};
}
function dailyChallenges(){
 const key=dailyKey();if(syncDaily(data,key))persist();const d=data.daily,view=dailyProgressView(d,key,teamFor(data.team)),rows=view.rows,goal=view.goal;
 const lock=view.locked?'<p class="fxHint">기기 날짜를 확인해 주세요. 기록된 날짜까지 일일 보상이 잠깁니다.</p>':'';
 const card=({m,paid,n,pairReady})=>{const unit=v=>['height','flawless'].includes(m.id)?formatHeight(v):formatScore(v),status=paid?'✓ 보상 지급 완료':view.locked?'날짜 확인 필요':!pairReady?'팀 변경 필요':'진행 중';return '<div class="challengeCard" data-paid="'+paid+'" data-mission-state="'+(paid?'paid':view.locked?'locked':!pairReady?'pair':'active')+'"><div class="challengeHead"><strong>'+m.name+'</strong><small>+'+m.reward+' 코인</small></div><p class="dailyDesc">'+m.desc+'</p><progress class="collectBar" aria-label="'+m.name+' 진행률" max="'+m.target+'" value="'+n+'"></progress><div class="challengeFoot"><span>'+unit(n)+' / '+unit(m.target)+'</span><span class="dailyPaid">'+status+'</span></div></div>'};
 const group=(title,list,extra='')=>'<h3 class="dailyGroupTitle">'+title+'</h3><div class="challengeList">'+list.map(card).join('')+extra+'</div>';
 const all='<div class="challengeCard" data-paid="'+d.allPaid+'"><div class="challengeHead"><strong>오늘의 기본 미션 올클리어</strong><small>+'+DAILY_CLEAR_BONUS+' 코인</small></div><progress class="collectBar" aria-label="기본 미션 올클리어 진행률" max="3" value="'+view.baseDone+'"></progress><p class="dailyDesc">'+view.baseDone+' / 3 · '+(d.allPaid?'✓ 보상 지급 완료':view.locked?'날짜 확인 필요':'자동 지급 예정')+'</p></div>';
 const unit=v=>goal&&['height','flawless'].includes(goal.id)?formatHeight(v):formatScore(v);
 const detail=view.locked?'기록된 날짜의 지급 현황':goal?'추천 미션 · '+goal.name+' '+unit(goal.progress)+' / '+unit(goal.target)+' · +'+goal.reward+' 코인':view.paidCount===rows.length&&d.allPaid?'오늘의 모든 미션 보상 지급 완료!':rows.some(r=>!r.paid&&!r.pairReady)?'남은 조합 미션은 팀 변경 후 도전':'남은 미션 조건을 확인하세요.';
 const reward='<div class="progressReward"><span>지급 코인 / 전체 보상</span><strong>'+formatScore(view.earned)+' / '+formatScore(view.total)+'</strong></div>';
 menuPage('도전 과제',dailyTabs('daily')+'<div class="collectionProgress">'+d.day+' · 현지 자정 갱신 · 코인 '+formatScore(data.coins)+'</div>'+lock+progressOverview('미션 완료',view.paidCount,rows.length,detail,reward)+group('입문 미션',rows.filter(({m})=>m.starter))+group('기본 미션',rows.filter(({i})=>i<3),all)+group('추가 도전',rows.filter(({m,i})=>i>=3&&!m.starter))+'<p class="fxHint">판 종료 시 자동 집계 및 지급 · 광고 2배 보상 제외</p>','progress');wireDailyTabs();
}
function challenges(){
 const units=(c,v)=>c.kind==='height'?formatHeight(v):formatScore(Math.floor(v))+(c.kind==='seen'?'종':c.kind==='score'?'점':c.kind==='combo'?'콤보':'회');
 const achieved=CHALLENGES.filter(c=>challengeProgress(data,c)>=c.target).length,claimed=CHALLENGES.filter(c=>data.claimedChallenges&c.bit).length;
 const ordered=CHALLENGES.slice().sort((a,b)=>rankChallenge(a)-rankChallenge(b));function rankChallenge(c){return data.claimedChallenges&c.bit?2:challengeProgress(data,c)>=c.target?0:1}
 menuPage('도전 과제',dailyTabs('lifetime')+'<div class="collectionProgress">업적 달성 '+achieved+'/'+CHALLENGES.length+' · 수령 '+claimed+'/'+CHALLENGES.length+'</div><progress class="collectBar" max="'+CHALLENGES.length+'" value="'+achieved+'"></progress><div class="collectionProgress">받을 수 있는 보상 '+claimableCount(data)+'개 · 코인 '+formatScore(data.coins)+'</div><div class="challengeList">'+ordered.map(c=>{const n=challengeProgress(data,c),done=Boolean(data.claimedChallenges&c.bit);return '<div class="challengeCard"><div class="challengeHead"><strong>'+c.name+'</strong><small>+'+c.reward+' 코인</small></div><progress class="collectBar" max="'+c.target+'" value="'+n+'"></progress><div class="challengeFoot"><span>'+units(c,n)+' / '+units(c,c.target)+'</span><button id="claim-'+c.id+'" class="btn secondary" '+(done||n<c.target?'disabled':'')+'>'+(done?'받음':n>=c.target?'받기':'진행 중')+'</button></div></div>'}).join('')+'</div>');
 wireDailyTabs();for(const c of CHALLENGES)$('claim-'+c.id).onclick=()=>{if(claimChallenge(data,c.id)){persist();challenges();audio.cue('claim')}};
}
// Character-specific selection performances, in the stable CHAR_NAMES order.
const SELECT_GAGS=Object.freeze([
 ['만렙 점프','필살기 발동! 현실에서도 통하겠지?','prep','success','✦','#ff8487'],
 ['안경 파워','안경만 고쳐 쓰면 PERFECT!','prep','success','⚡','#8edbff'],
 ['옥상 고수','동네 널뛰기 경력 30년이야!','land','success','★','#ffc78b'],
 ['응원 폭발','최애야! 이 점프를 받아줘!','success','air','♥','#ff9cdd'],
 ['대머리 광채','부장님 머리가 눈부십니다!','prep','success','✧','#ffe881'],
 ['수능 탈출','이건 모의고사에 안 나오잖아!','fail','success','!?','#b6c9ff'],
 ['요구르트 특급','하늘까지 배달 갑니다~','prep','air','♪','#ffcf82'],
 ['치킨 날개','오늘은 닭 대신 제가 날아요!','rise','air','♨','#ffae75'],
 ['초고속 배송','배송 완료! 수령지는 구름 위!','rise','success','➜','#9ee5c9'],
 ['근손실 방지','하체 운동은 널뛰기로!','prep','land','✦','#c4f29c'],
 ['PC방 버프','사장님, 1시간 추가요!','fail','success','＋','#a8c1ff'],
 ['예비군 점프','훈련 끝! 집에 보내주세요!','land','success','!','#d7e5a2']
].map(Object.freeze));
const VACATION_GAG=Object.freeze(['오리 튜브 로켓','바람 빠지기 전에 출발!','prep','success','✧','#ffe881']);
const MARKET_GAG=Object.freeze(['장바구니 묘기','대파 한 단 더요!','prep','success','✦','#97ee91']);
const CONCERT_GAG=Object.freeze(['포카 캐치','응원봉 위에 최애가!','prep','success','♥','#ff93ce']);
const SPORTS_GAG=Object.freeze(['지각 위기','식빵 물고 전력 질주!','air','fail','★','#8de2bb']);
const FESTIVAL_GAG=Object.freeze(['꽃부채 축제','종이꽃을 받아라!','prep','success','✿','#ff9eb9']);
const PRO_GAG=Object.freeze(['헤드셋 부스터','마이크 테스트, 하나 둘!','prep','success','⚡','#5ceaff']);
const REPAIR_GAG=Object.freeze(['드라이버 프로펠러','나사 하나만 더 조이면 돼요!','prep','success','⚙','#ffb062']);
const MASCOT_GAG=Object.freeze(['달걀 품기','날개는 짧아도 달걀은 지켜요!','air','success','★','#ffce65']);
const EXPRESS_GAG=Object.freeze(['특급 배송','공중에서도 배송 완료!','air','success','➤','#ff9b44']);
const BUILDER_GAG=Object.freeze(['심사 포즈','조명은 필요 없어, 근육이 빛나니까!','idle','success','★','#ffce54']);
const NIGHT_GAG=Object.freeze(['야간 근무','커피 젓다가 아침이 됐네…','idle','success','☾','#80e7ec']);
const LEAVE_GAG=Object.freeze(['휴가 열차','표도 챙겼고, 가방도 준비 끝!','idle','success','★','#ffc34e']);
const HERO_GAG=Object.freeze(['망토 활공','퇴근길은 내가 지킨다!','rise','air','★','#59ead7']);
const AGENT_GAG=Object.freeze(['냉기 분사','최적 온도 확인! 배송 출발!','air','success','❄','#82efff']);
const MANAGER_GAG=Object.freeze(['일정표 계단','다음 무대까지 한 칸씩!','idle','success','★','#ff84b7']);
const WIZARD_GAG=Object.freeze(['암기 주문','단어야, 머릿속에 쏙!','idle','success','★','#ce96ff']);
const RED_HERO_GAG=Object.freeze(['응원검 돌진','응원봉 대검으로 길을 연다!','air','success','♥','#ff75b7']);
const CYBER_GAG=Object.freeze(['분신 추월','잠깐, 본체는 나야!','air','success','+','#36efff']);
const ROBOT_GAG=Object.freeze(['공중 조립','기계팔로 하늘을 저어라!','air','success','⚙','#ff9f32']);
const KNIGHT_GAG=Object.freeze(['쟁반 활공','은쟁반 타고 바삭하게!','air','success','✦','#ff9f32']);
const NINJA_GAG=Object.freeze(['상자 분신술','어느 쪽이 진짜 택배일까?','air','success','✦','#49eadc']);
const GYM_HERO_GAG=Object.freeze(['밴드 새총','당겼다가 하늘까지!','prep','air','✦','#ff58aa']);
const CHEF_GAG=Object.freeze(['면발 등반','한 가닥 잡고 정상까지!','air','wok','✦','#ffac39']);
const SPACE_YOGURT_GAG=Object.freeze(['무중력 배달','잠깐! 요구르트가 먼저 출발했어!','air','meteor','★','#81f2ff']);
const WORLD_STAR_GAG=Object.freeze(['공중 콘서트','맨 뒷줄도 들리죠?','air','spotlight','★','#ff8adb']);
const RESEARCH_GAG=Object.freeze(['행성 추격','계산대로라면 여기서 한 바퀴!','air','rocket','★','#78eeff']);
const RED_DEMON_GAG=Object.freeze(['불꽃 용 소환','응원봉에 불 좀 붙여 볼까?','air','dragon','★','#ff8844']);
const BLUE_GOD_GAG=Object.freeze(['픽셀 행성 공전','후광이 왜 허리까지 내려오지?','air','orbit','★','#63eaff']);
const EMPEROR_GAG=Object.freeze(['가전 행렬','리모컨 하나면 전부 내 명령을 듣지!','air','parade','★','#ffd047']);
const GOLD_GAG=Object.freeze(['금고 로데오','왕관은 붙잡고 돈은 꽉 잠가!','air','fountain','₩','#ffd24a']);
const TRAINER_GAG=Object.freeze(['음표 행진','왼발! 왼발! 박자 맞춰!','air','whistle','♫','#ffac39']);
const LEGEND_GAGS=Object.freeze({
 'chicken-gold':['날아간 닭다리','잠깐, 주문은 포장이었는데!','air','super','★','#ffb431'],
 'courier-galaxy':['포털 특송','반송 버튼은 누르지 마세요!','air','super','✦','#ae91ff'],
 'gym-god':['하늘 들기','오늘은 하늘로 한 세트!','air','super','◆','#ffda68'],
 'pc-master':['은하 회전','높이만 조절하려고 했는데!','air','super','✧','#75efff'],
 'reserve-space':['별빛 편대','전 함대, 내 뒤로 집합!','air','super','★','#9ecaff']
});
function selectionGag(id){const gag=LEGEND_GAGS[legendOutfit(id)];if(gag)return gag;return spaceYogurt(id)?SPACE_YOGURT_GAG:worldStar(id)?WORLD_STAR_GAG:researchStudent(id)?RESEARCH_GAG:redDemon(id)?RED_DEMON_GAG:blueGod(id)?BLUE_GOD_GAG:vendorEmperor(id)?EMPEROR_GAG:goldBoss(id)?GOLD_GAG:drillTrainer(id)?TRAINER_GAG:pcChef(id)?CHEF_GAG:gymHero(id)?GYM_HERO_GAG:ninjaCourier(id)?NINJA_GAG:chickenKnight(id)?KNIGHT_GAG:robotVendor(id)?ROBOT_GAG:blueCyber(id)?CYBER_GAG:redHero(id)?RED_HERO_GAG:studyWizard(id)?WIZARD_GAG:fanManager(id)?MANAGER_GAG:yogurtAgent(id)?AGENT_GAG:heroBoss(id)?HERO_GAG:onLeave(id)?LEAVE_GAG:nightShift(id)?NIGHT_GAG:gymBuilder(id)?BUILDER_GAG:expressCourier(id)?EXPRESS_GAG:chickenMascot(id)?MASCOT_GAG:repairVendor(id)?REPAIR_GAG:proGamer(id)?PRO_GAG:festivalRed(id)?FESTIVAL_GAG:sportsStudent(id)?SPORTS_GAG:concertFan(id)?CONCERT_GAG:marketVendor(id)?MARKET_GAG:vacationBoss(id)?VACATION_GAG:SELECT_GAGS[id]}
const SELECT_REACTION_MS=1100;
function selectionFrame(variant,t,age,quiet=false){
 const gag=selectionGag(variant),reacting=age>=0&&age<SELECT_REACTION_MS;
 if(quiet)return clipFrame(reacting?gag[3]:'idle',reacting?1:0,false,variant);
 if(!reacting)return clipFrame('idle',t/idleDuration(variant),true,variant);
 const p=age/SELECT_REACTION_MS;
 return p<.4?clipFrame(gag[2],p/.4,false,variant):clipFrame(gag[3],(p-.4)/.6,false,variant);
}
async function syncSelectionArt(draft){
 await syncCostumeArt(data,draft);
 if(state==='select'&&selectDraft===draft)renderSelect();
}
function skins(startAfterSelection=false){if(!art.ready)return;selectStartsGame=startAfterSelection===true;selectDraft=teamFor(data.team).slice();syncSelectionArt(selectDraft);selectStep=0;selectPulse=-1;previewAt=-1000;state='select';show('select');renderSelect()}
function renderSelect(){if(!selectDraft)return;$('selectStage').textContent=(selectStep===0?'1P':'2P')+' 편집 중 · '+CHAR_NAMES[selectDraft[selectStep]];const e=masteryEntry(data,selectDraft[selectStep]);const chemistry=teamComedy(selectDraft);$('selectChemistry').textContent=chemistry?'특별 조합 · '+chemistry.name:'';$('selectMastery').textContent=e.title+' · '+(e.rank===3?'칭호 완성':MASTERY_TITLES[e.id][e.rank+1]+'까지 '+formatScore(e.next-e.n)+'회');$('selectNext').textContent=selectStartsGame?'게임 시작':'팀 선택 완료';for(let i=0;i<2;i++)$('selectSlot'+i).setAttribute('aria-pressed',String(selectStep===i));for(let i=0;i<2;i++){$('player'+i).classList.toggle('active',selectStep===i);const v=selectDraft[i],gag=selectionGag(v);$('playerName'+i).textContent=CHAR_NAMES[v];$('heroGag'+i).textContent=gag[0];$('heroQuote'+i).textContent=gag[1];$('heroBurst'+i).textContent=gag[4];const b=$('player'+i);b.style.setProperty('--hero-accent',gag[5]);b.setAttribute('aria-current',selectStep===i?'step':'false')}
for(let i=0;i<CHAR_NAMES.length;i++){const b=$('pick'+i);b.disabled=selectStep===1&&i===selectDraft[0];b.dataset.teamSlot=i===selectDraft[0]?'1P':i===selectDraft[1]?'2P':'';const m=masteryEntry(data,i);b.dataset.masteryRank=String(m.rank);b.setAttribute('aria-label',m.name+' · '+m.title);b.classList.toggle('picked',i===selectDraft[selectStep]);b.setAttribute('aria-pressed',i===selectDraft[selectStep]?'true':'false');const cv=$('face'+i),q=cv.getContext('2d');q.clearRect(0,0,cv.width,cv.height);sprite(q,cv.width/2,cv.height-4,cv.height/104*.98,SKINS[data.skin].c[i],'stand',false,i,0,false)}drawSelection(performance.now(),true)}
function drawSelection(t,force=false){if(!selectDraft||!force&&t-previewAt<75)return;previewAt=t;for(let i=0;i<2;i++){const cv=$('hero'+i),q=cv.getContext('2d'),v=selectDraft[i],age=t-selectPulse,celebrate=i===selectStep&&selectPulse>=0&&age>=0&&age<SELECT_REACTION_MS,quiet=reducedMotion();$('player'+i).dataset.reacting=String(celebrate);const id=selectionFrame(v,t,celebrate?age:-1,quiet);q.clearRect(0,0,cv.width,cv.height);sprite(q,cv.width/2,cv.height-12,cv.width/104*.98,SKINS[data.skin].c[v],'stand',i===1,v,id,false,v>=4?neighborhoodMotion({variant:v,flying:false,u:0,age:celebrate?480+Math.min(age,459):-1,clock:t,last:celebrate?'perfect':'',combo:celebrate?5:0,quiet}):null)}}
function selectPick(id){if(state!=='select'||!selectDraft)return;const next=chooseCharacter(selectDraft,selectStep,id);if(next===selectDraft)return;selectDraft=next;syncSelectionArt(selectDraft);selectPulse=performance.now();$('player'+selectStep).dataset.reacting='false';renderSelect();audio.cue('voice'+id)}
function selectSlot(slot){if(state!=='select'||!selectDraft||![0,1].includes(slot)||selectStep===slot)return;selectStep=slot;selectPulse=-1;renderSelect()}
function selectNext(){if(state!=='select'||!selectDraft)return;const index=teamIndex(selectDraft);if(index<0)return;data.team=index;syncCostumeArt(data,teamFor(index));persist();const playNow=selectStartsGame;selectDraft=null;selectStartsGame=false;if(playNow)start();else home()}
function selectBack(){if(state!=='select')return;home()}
let shopKind='trail',shopOpen=false,shopItem='',shopCombined=true,shopPreviewAt=-1,shopPreviewStart=-1;
function drawShopPreview(t,force=false){
 if(state!=='menuPage'||!shopOpen||document.hidden||!art.ready)return;
 const cv=$('fxLivePreview');if(!cv)return;
 const quiet=reducedMotion();
 if(shopPreviewStart<0)shopPreviewStart=t;
 if(!force&&(quiet||t-shopPreviewAt<50))return;shopPreviewAt=t;
 const q=cv.getContext('2d'),f=cosmeticPreviewFrame(t-shopPreviewStart,quiet,shopKind==='super');
 const v=teamFor(data.team)[0],equip=cosmeticPreviewEquip(data,shopItem,shopCombined);
 q.fillStyle='#131d38';q.fillRect(0,0,280,240);
 for(let j=0;j<18;j++)pixel(q,(j*71+11)%280,(j*43+15)%240,j%5===0?2:1,j%5===0?2:1,'#465675');
 pixel(q,26,224,228,3,'#63789a');
 cosmeticDraw(q,equip,140,f.foot,.96,f.clock,f.u,f.age,f.superJump,0,quiet);
 sprite(q,140,f.foot,.96,SKINS[data.skin].c[v],'stand',false,v,clipFrame(f.u<.5?'rise':'fall',quiet?.5:f.u,false,v),true);
}
function shopItemState(i){
 const own=data.cosmeticOwned.includes(i.id),on=data.cosmeticEquip[i.kind]===i.id,short=own?0:Math.max(0,i.cost-data.coins);
 return {own,on,short,state:on?'equipped':own?'owned':short?'poor':'available',percent:own?100:Math.min(100,Math.max(0,Math.floor(data.coins/Math.max(1,i.cost)*100))),label:on?'장착 중':own?'보유 중':formatScore(i.cost)+' 코인',action:on?'장착 해제':own?'장착하기':formatScore(i.cost)+' 코인 구매'};
}
function commitCosmeticPurchase(id){
 const before={coins:data.coins,cosmeticOwned:[...data.cosmeticOwned],cosmeticEquip:{...data.cosmeticEquip}};
 const result=cosmeticAction(data,id);
 if(result==='poor'||result==='invalid')return result;
 if(!persist()){Object.assign(data,before);return 'save-failed'}
 return result;
}
function effectShop(kind=shopKind,note='',selected=shopPicks[kind]||''){
 if(!art.ready)return;shopKind=COSMETIC_KINDS.includes(kind)?kind:'trail';
 const list=COSMETICS.filter(i=>i.kind===shopKind);
 shopItem=list.some(i=>i.id===selected)?selected:(data.cosmeticEquip[shopKind]||list[0].id);
 shopPicks[shopKind]=shopItem;const i=list.find(x=>x.id===shopItem),status=shopItemState(i);
 showShopPage(shopKind,shopWallet('수집 '+data.cosmeticOwned.length+'/'+COSMETICS.length+'종')+unifiedShopTabs(shopKind)+'<div class="shopFocus"><div class="fxLive"><canvas id="fxLivePreview" width="280" height="240" aria-label="장착 효과 미리보기"></canvas><button class="btn secondary" id="fxCompare" aria-pressed="'+shopCombined+'">'+(shopCombined?'장착 조합':'단독 효과')+'</button></div><div class="shopDetail"><strong id="fxPreviewName">'+i.name+'</strong><p>'+i.desc+'</p><small>'+ (status.on?'장착 중':status.own?'영구 보유':'가격 '+formatScore(i.cost)+' 코인')+'</small><button id="fx-buy-'+i.id+'" class="btn" '+(status.short?'disabled':'')+'>'+status.action+'</button><small id="shopShort">'+(status.short?formatScore(status.short)+' 코인 부족':'능력치 변화 없음')+'</small>'+(!status.own?'<progress class="shopSavings" max="100" value="'+status.percent+'" aria-label="구매 코인 모으기"></progress>':'')+'</div></div><div class="fxStatus" role="status">'+note+'</div><div class="shopList">'+list.map(item=>{const st=shopItemState(item);return '<button class="shopTile" id="fx-pick-'+item.id+'" aria-label="'+item.name+' 선택" aria-pressed="'+(shopItem===item.id)+'" data-equipped="'+st.on+'" data-state="'+st.state+'"><canvas id="fx-preview-'+item.id+'" width="240" height="176" aria-hidden="true"></canvas><strong>'+item.name+'</strong><small>'+st.label+'</small>'+(st.short?'<span class="shopTileHint">'+formatScore(st.short)+' 코인 부족</span>':'')+'</button>'}).join('')+'</div><p class="shopHint">무료 미리보기 · 영구 소장 · 능력치 변화 없음</p>','shop');
 shopOpen=true;shopPreviewStart=-1;shopPreviewAt=-1;
 $('fxCompare').onclick=()=>{if(state!=='menuPage'||!shopOpen)return;shopCombined=!shopCombined;$('fxCompare').textContent=shopCombined?'장착 조합':'단독 효과';$('fxCompare').setAttribute('aria-pressed',String(shopCombined));shopPreviewStart=-1;drawShopPreview(performance.now(),true)};
 for(const item of list){
  const cv=$('fx-preview-'+item.id),q=cv.getContext('2d'),eq={};eq[item.kind]=item.id;q.fillStyle='#111a36';q.fillRect(0,0,240,176);cosmeticDraw(q,eq,120,112,.85,1800,.25,220,true,0,true);const v=teamFor(data.team)[0];sprite(q,120,112,.85,SKINS[data.skin].c[v],'stand',false,v,clipFrame('rise',.4,false,v),true);
  $('fx-pick-'+item.id).onclick=()=>{if(state==='menuPage'&&shopOpen)effectShop(shopKind,'',item.id)};
 }
 const buy=$('fx-buy-'+i.id);buy.onclick=()=>{if(buy.disabled||$('fx-buy-'+i.id)!==buy||state!=='menuPage'||!shopOpen||shopKind!==i.kind||shopItem!==i.id)return;const result=commitCosmeticPurchase(i.id);if(result==='poor'||result==='invalid')return;if(result==='save-failed'){effectShop(shopKind,'저장 실패 · 코인과 장착 상태를 유지했습니다.',i.id);return}audio.cue('claim');effectShop(shopKind,i.name+' · '+({bought:'구매 및 장착 완료',on:'장착 완료',off:'해제 완료'}[result]),i.id)};
 drawShopPreview(performance.now(),true);
}

for(let i=0;i<CHAR_NAMES.length;i++)$('pick'+i).onclick=()=>selectPick(i);
$('selectNext').onclick=selectNext;$('selectBack').onclick=selectBack;$('selectClose').onclick=selectBack;for(let i=0;i<2;i++)$('selectSlot'+i).onclick=()=>selectSlot(i);
$('costumeCelebrationClose').onclick=()=>closeCostumeCelebration();$('costumeCelebrationPlay').onclick=()=>{if(closeCostumeCelebration(false))skins(true)};
window.jumpUpBack=()=>{if(state==='select'){selectBack();return true}if(state==='menuPage'){closeMenuPage();return true}if(state==='modal'){closeModal();return true}if(state==='play'){$('pauseBtn').click();return true}if(state==='result'){if(endScene)return true;if($('resultDetails').open){setResultDetails(false,true);return true}if(continueOffer){endContinue();return true}home();return true}return false};
function homeRecords(){menuPage('최고 기록','<div class="homeRecordDetail">'+[
 ['최고 점수',formatScore(data.bestScore)],['실제 최고 높이',formatHeight(data.actualBest)],['최고 콤보',String(data.bestCombo)],['선택 팀',teamFor(data.team).map(i=>CHAR_NAMES[i]).join(' + ')],['이어하기 최고 점수',formatScore(data.assistedBestScore)]
 ].map(([label,value])=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>')}
$('recordBtn').onclick=homeRecords;
$('coins').onclick=$('shopBtn').onclick=()=>{shopOrigin=null;shopSection='';effectShop('trail')};
$('homeTeamBtn').onclick=()=>{if(state==='home'&&art.ready)skins(false)};
$('homeDailyBtn').onclick=()=>{if(state==='home'&&art.ready)dailyChallenges()};
function settingsPage(){
 const setting=(key,label,desc)=>'<label class="setting"><span>'+label+'<small>'+desc+'</small></span><input id="'+key+'" type="checkbox" '+(data[key]?'checked':'')+'></label>';
 menuPage('설정','<section class="settingsGroup"><h3>사운드</h3>'+setting('music','배경 음악','게임 분위기에 맞춰 재생')+setting('sound','효과음','착지 판정과 캐릭터 개그 효과')+'</section><section class="settingsGroup"><h3>조작 피드백</h3>'+setting('haptic','진동','착지 및 경고 시 진동')+'<p class="fxHint">화면 모션 감소는 기기의 접근성 설정을 따릅니다.</p></section>'+(bridge()?'<section class="settingsGroup"><h3>개인정보</h3><button id="privacy" class="btn secondary">광고 개인정보 설정</button><p id="privacyNote" role="status"></p></section>':''));
 for(const k of ['music','sound','haptic'])$(k).onchange=e=>{data[k]=e.target.checked;persist();primeAudio()};
 if(bridge())$('privacy').onclick=()=>{try{bridge().privacy()}catch{window.jumpUpAdPrivacy(false)}};
}
$('settingsBtn').onclick=settingsPage;
function gameGuide(){
 const gateRows=BREAKTHROUGHS.map((b,i)=>'<div class="guideGate"><span class="guideGateNo">'+(i+1)+'</span><strong>'+b.name+'</strong><span class="guideGateRule">'+(gateKeepsGood({gateIndex:i})?'누적':'연속')+' '+b.required+'회</span></div>').join('');
 menuPage('게임 방법','<div class="guide"><section class="guideHero"><small>JUMP UP! · QUICK GUIDE</small><h3>착지 순간, 딱 한 번!</h3><p>금색 구간에 커서가 들어오면 화면을 터치하세요.</p><p class="guideNote">착지 게이지 예시</p><div class="guideGauge" role="img" aria-label="회색 MISS, 초록색 GOOD, 금색 PERFECT 구간과 금색 구간에 위치한 흰색 커서"><div class="timingTrack" ><span class="timingCursor"></span></div><div class="guideGaugeLabels" aria-hidden="true"><span>MISS</span><span>GOOD</span><span>PERFECT</span><span>GOOD</span><span>MISS</span></div></div><div class="guideJudgments"><div data-quality="perfect"><strong>PERFECT</strong><span>정확한 착지 · 더 높이!</span></div><div data-quality="good"><strong>GOOD</strong><span>착지 성공 · 상승</span></div><div data-quality="miss"><strong>MISS</strong><span>생명 1개 감소</span></div></div><p class="guideNote">반대편 친구가 다음 점프를 합니다. 너무 빠르거나 늦으면 MISS!</p></section><div class="guideCards"><section class="guideCard"><h3><span class="guideIcon" aria-hidden="true">⚡</span> 슈퍼 점프</h3><div class="guideSeven" aria-label="연속 PERFECT 7회">'+Array.from({length:SUPER_EVERY},()=>'<i>P</i>').join('')+'</div><p>연속 PERFECT '+SUPER_EVERY+'회마다 슈퍼 점프! GOOD이나 MISS는 연속 PERFECT를 끊습니다. 높이 올라갈수록 판정 범위가 좁아지고 리듬이 달라집니다.</p></section><section class="guideCard"><h3><span class="guideIcon guideLife" aria-hidden="true">♥</span> 생명과 보상</h3><div class="guideLives" aria-label="생명 3개">♥ ♥ ♥</div><p>실수 3회면 도전 종료. 관문을 통과하면 '+GATE_REWARD+'코인!</p></section><section class="guideCard guideWide"><h3><span class="guideIcon" aria-hidden="true">★</span> 돌파 미션</h3><div class="guideGates">'+gateRows+'</div><p>초반 두 관문은 GOOD에서 진행도 초기화. 달 이후 관문은 PERFECT를 누적하며 GOOD은 진행도를 유지합니다. 모든 관문에서 MISS는 진행도 초기화.</p><p class="guideNote">달 이후에는 점프마다 금색 목표와 리듬이 달라집니다. 한 번의 점프 도중에는 목표가 움직이지 않아요.</p></section><section class="guideCard guideWide"><h3><span class="guideIcon" aria-hidden="true">!</span> 돌발 미션</h3><div class="guideEvents"><div><strong>누적 P</strong><span>PERFECT 횟수 누적</span></div><div><strong>연속 P</strong><span>GOOD에서 연속 기록 초기화</span></div><div><strong>안정 착지</strong><span>PERFECT 또는 GOOD으로 성공</span></div></div><p>매 판 고도별로 달라지는 미션! MISS는 미션을 종료하며 별도 벌점은 없습니다.</p></section></div><p class="guideFooter">게이지는 실제 착지 시간과 일치합니다.</p></div>','guide');
}
$('helpBtn').onclick=gameGuide;$('skinBtn').onclick=skins;$('collectionBtn').onclick=collection;$('challengeBtn').onclick=dailyChallenges;
$('resultGoalToggle').onclick=()=>setResultGoalOpen($('resultGoalBody').classList.contains('hidden'));$('resultDetailsToggle').onclick=e=>{e.preventDefault();setResultDetails(true)};$('resultDetailsClose').onclick=()=>setResultDetails(false,true);$('resultDetailOverlay').onclick=e=>{if(e.target===$('resultDetailOverlay'))setResultDetails(false,true)};$('gameOverSkip').onclick=finishEndScene;$('gameOverContinue').onclick=chooseEndContinue;$('pauseBtn').onclick=()=>{if(state==='play'){modal('일시정지','<button id="quit" class="btn secondary">홈으로</button>');$('quit').onclick=home}};$('play').onclick=()=>skins(true);$('retry').onclick=()=>start();$('resultChangeTeam').onclick=()=>{if(state==='result'&&!continueOffer&&!endScene&&!rewardRun?.pending){clearReward();skins(true)}};$('toHome').onclick=home;$('rewardAd').onclick=requestAd;$('continueCoin').onclick=()=>{if(!continueAdId)resumeContinue('coin')};$('continueAd').onclick=requestContinueAd;$('continueEnd').onclick=endContinue;
// Keep the button's native click timing and keyboard/assistive activation.
const jumpButton=$('jump');
jumpButton.onclick=e=>{
 if(e.detail===0||!window.PointerEvent){action(e);return}
 const press=scenePointer;
 if(press?.target!==jumpButton||!press.released)return;
 // Older WebViews dispatch a MouseEvent without a pointer ID.
 if(e.pointerId!=null&&e.pointerId!==press.id)return;
 scenePointer=null;
 action(e);
};
window.addEventListener('pointerdown',e=>{
 if(!e.isPrimary)return;
 if(e.pointerId===scenePointer?.id)scenePointer=null;
 if((e.target===c||e.target===jumpButton)&&e.button===0&&state==='play'&&gate.ready===0)
  scenePointer={id:e.pointerId,target:e.target,released:false};
},true);
window.addEventListener('pointercancel',e=>{
 if(e.pointerId===scenePointer?.id)scenePointer=null;
},true);
window.addEventListener('pointerup',e=>{
 if(e.pointerId!==scenePointer?.id)return;
 const press=scenePointer;
 scenePointer=null;
 if(e.target!==press.target||!e.isPrimary||e.button!==0||state!=='play')return;
 if(press.target===jumpButton){
  press.released=true;
  scenePointer=press;
 }else{
  e.preventDefault();
  action(e);
 }
},true);
window.addEventListener('blur',()=>{scenePointer=null});
document.addEventListener('keydown',e=>{if(e.code==='Escape'&&window.jumpUpBack()){e.preventDefault();return}if(e.code==='Space'&&!e.repeat&&state==='play'){e.preventDefault();action(e)}});document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden&&state==='play')$('pauseBtn').click();syncAudio()});
function measurePlayScene(){if(state!=='play')return;const a=app.getBoundingClientRect(),header=$('hudHeader').getBoundingClientRect(),jump=$('jump').getBoundingClientRect();if(a.height<=0||header.height<=0)return;const ratio=H/a.height;playLayout=playSceneLayout(H,W,(header.bottom-a.top)*ratio,(jump.top-a.top)*ratio)}
function resize(){scenePointer=null;const r=app.getBoundingClientRect();W=Math.max(120,Math.round(r.width));H=Math.max(180,Math.round(r.height));c.width=W;c.height=H;ctx.imageSmoothingEnabled=false;
 // The hidden HUD cannot be measured while a pause or result overlay is open.
 if(state!=='play'&&gameSceneVisible(state,previous))playLayout=playSceneLayout(H,W,0,H);
 else measurePlayScene();
}
window.addEventListener('resize',resize);resize();
if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(measurePlayScene);observer.observe($('hudHeader'));observer.observe($('jump'))}
function draw(){if(state==='home')return;if(!gameSceneVisible(state==='play'?'hud':state,previous))return;if(g.ending){drawBlackHoleEnding(ctx,W,H,g,teamFor(data.team),SKINS[data.skin].c,reducedMotion());return}const demo=false,colors=SKINS[data.skin].c,layout=demo?null:playLayout,frame=cameraFrame(g.height,g.elapsed,H,W,demo,layout,flightFor(g)),base=frame.boardY,cx=Math.round(W/2),half=boardHalf(W),sc=layout?layout.scale:Math.min(1.23,Math.max(.54,(W-12)/220),Math.max(.54,H/420)),turn=demo?0:g.turn,age=clock-impactAt,motion=boardMotion(frame.u,age,g.last,turn,half,demo,g.superJump,reducedMotion());
atmosphere(ctx,W,H,clock,frame,skyRun.node,layout?.hudSafe??0,dayTheme);
if(activeBreakthrough(g)){ctx.save();const storm=ctx.createLinearGradient(0,0,W,0);storm.addColorStop(0,'rgba(190,44,70,.19)');storm.addColorStop(.24,'rgba(190,44,70,0)');storm.addColorStop(.76,'rgba(190,44,70,0)');storm.addColorStop(1,'rgba(190,44,70,.19)');ctx.fillStyle=storm;ctx.fillRect(0,0,W,H);ctx.restore()}
const quiet=reducedMotion();if(state==='play'&&gate.ready===0)drawGatePassFX(ctx,g,W,H,age,layout?.hudSafe??0,quiet);if(state==='play'&&gate.ready===0)drawEncounterPressureFX(ctx,g,W,H,clock,layout?.hudSafe??0,quiet);if(state==='play'&&gate.ready===0)drawBonusEventFX(ctx,g,W,H,clock,layout?.hudSafe??0,quiet);drawRecordFlag(ctx,recordRun,frame,W,H,layout?.hudSafe??0,formatHeight(recordRun.target));
if(!demo&&!quiet)comboWind(ctx,W,H,clock,frame,g.combo,g.superJump,layout?.hudSafe??0);
if(state==='play'&&gate.ready===0)drawTeamComedy(ctx,g,teamFor(data.team),age,W,H,layout?.hudSafe??0,quiet);
if(state==='play'&&g.superJump&&g.last==='perfect')superLaunchFX(ctx,W,H,cx,base-7,age,layout?.hudSafe??0,quiet);
if(base<H+40)paintBoard(ctx,cx,base,half,motion);
const gag=state==='play'?flightComedy(g,frame.u,quiet,gate.ready):null;
const skit=bodyGagFrame(teamFor(data.team)[turn],gag);
for(let i=0;i<2;i++){const sign=i===0?-1:1,dx=sign*Math.min(half-12,W/2-52*sc-3),x=cx+dx+motion.shake,y=base-7+deckY(motion,dx,half),f=i===turn,variant=teamFor(data.team)[i];
const studentGameOver=variant===STUDENT_CHARACTER&&g.done&&!g.cleared&&g.last==='miss'&&y>=0&&y<=H+8;
const foot=y-(f&&!studentGameOver?frame.lift:0);
if(foot>H+8||foot<-10)continue;
const studentCue=variant===STUDENT_CHARACTER?studentFlightCue(g,quiet):'',anim={flying:f,demo,u:frame.u,age,clock,last:g.last,combo:g.combo,variant,duration:flightFor(g),ready:gate.ready,quiet,studentCue,studentGameOver,superJump:g.superJump&&!activeBreakthrough(g)},introFrame=state==='play'?teamIntroPose(variant,gate.ready,quiet):null,id=introFrame??(gate.ready>0&&g.elapsed===0&&variant<4?clipFrame('prep',0,false,variant):animationFrame(anim)),body=introFrame===null&&variant>=4&&!studentGameOver?neighborhoodMotion(anim):null;const cheer=cheerLift(anim);
if(blueCyber(variant)&&gate.ready===0&&!(f&&skit))drawCyberEcho(ctx,x,foot-cheer,sc,i===1,id,f?frame.u:clamp(age/430,0,1),quiet,layout?.hudSafe??0);
const stance=!f||gate.ready>0?stanceOffset(variant,id,sc):0;
if(!demo&&f&&g.superJump&&!activeBreakthrough(g)){if(!quiet){if(state==='play'&&gate.ready===0)drawSuperBoost(ctx,W,H,x,foot-cheer,sc,frame.u,age,layout?.hudSafe??0,quiet);superAura(ctx,x,foot-cheer,sc,frame.u,clock,layout?.hudSafe??0);}drawFlightTrail(ctx,g,frame,x,foot-cheer,sc,variant,i===1,colors[variant],clock,layout?.hudSafe??0,quiet)}if(f&&!demo&&gate.ready===0)cosmeticDraw(ctx,data.cosmeticEquip,x,foot-cheer,sc,clock,frame.u,age,g.superJump&&!activeBreakthrough(g),layout?.hudSafe??0,quiet);
if(f&&skit){
 drawBodyGag(ctx,x,foot,sc,i===1,skit);
}else{
const act=f&&gag?flightAct(variant,gag):null;
const dodge=!skit&&!f&&gag&&gag.duck>0&&g.last!=='miss'&&!cheer;
const flinch=!f&&gag&&gag.take!==1&&gag.hit>.25&&age>480&&g.last!=='miss'&&!cheer;
const toss=!skit&&!f&&gag?.take===1&&gag.t<.28&&g.last!=='miss'&&!cheer;
if(act&&act.behind)drawFlightProp(ctx,x,foot,sc,i===1,variant,gag,act,layout?.hudSafe??0,cx-dx+motion.shake,base-7+deckY(motion,-dx,half));
const angle=act?act.tilt:dodge?-.42*gag.duck:flinch?-.16*gag.hit:toss ? .19*Math.sin(Math.PI*gag.t/.28):0;
if(angle){
 ctx.save();ctx.translate(x,foot-48*sc);ctx.rotate(-sign*angle);ctx.translate(-x,48*sc-foot);
}
const pose=dodge?clipFrame('prep',gag.duck,false,variant):flinch?clipFrame('prep',gag.hit,false,variant):
 act&&gag.take===2&&gag.hit>.75?clipFrame('fall',.45*gag.hit,false,variant):id;
sprite(ctx,x,foot-cheer+stance,sc,colors[variant],'stand',i===1,variant,pose,true,body);
if(angle)ctx.restore();
if(act&&!act.behind)drawFlightProp(ctx,x,foot,sc,i===1,variant,gag,act,layout?.hudSafe??0,cx-dx+motion.shake,base-7+deckY(motion,-dx,half));

if(f&&!quiet&&gate.ready===0&&ninjaCourier(variant))drawParcelClones(ctx,x,foot-cheer,sc,frame.u,i===1,layout?.hudSafe??0);
if(f&&!quiet&&gate.ready===0&&chickenKnight(variant))drawTrayGlint(ctx,x,foot-cheer,sc,frame.u,i===1,layout?.hudSafe??0);
if(f&&!quiet&&anim.superJump&&gate.ready===0&&redHero(variant))drawCapeWake(ctx,x,foot-cheer,sc,frame.u,i===1,layout?.hudSafe??0);
if(f&&!quiet&&anim.superJump&&gate.ready===0&&fanManager(variant))drawScheduleSteps(ctx,x,foot-cheer,sc,frame.u,i===1,layout?.hudSafe??0);
if(f&&yogurtAgent(variant))drawAgentBottle(ctx,x,foot-cheer,sc,id,frame.u,i===1,layout?.hudSafe??0,quiet);
if(f||g.last==='miss'||studentCue==='super'||g.last==='perfect'&&g.combo%5===0)drawComicReaction(ctx,x,foot-cheer,sc,g,age,frame,variant,layout?.hudSafe??0,quiet,studentCue,f,i===1);
if(state==='play'&&f&&gate.ready===0)drawBonusComic(ctx,g,frame,x,foot-cheer,sc,variant,i===1,layout?.hudSafe??0,quiet);
}
if(!demo&&f&&Math.abs(timing(g))<=windowFor(g).good&&base<H){pixel(ctx,x-19,y+2,38,2,'#fff07a');pixel(ctx,x-21,y,2,5,'#fff07a');pixel(ctx,x+19,y,2,5,'#fff07a')}}
if(!demo&&base<H+30)impactFX(ctx,cx+(g.turn===0?1:-1)*Math.min(half-12,W/2-52*sc-3)+motion.shake,base-7+deckY(motion,(g.turn===0?1:-1)*Math.min(half-12,W/2-52*sc-3),half),age,g.last,g.impacts,g.combo,g.superJump,quiet,W,H,layout?.hudSafe??0)}
function stepPlay(dt){if(state==='play'){gate=stepGate(gate,dt);if(gate.started)startTone();if(gate.playDt>0){clock+=gate.playDt*1000;const before=g.impacts,wasEnding=g.ending;advance(g,gate.playDt);if(!wasEnding&&g.ending){audio.cue('milestone');if(data.haptic&&audioForeground&&!document.hidden&&navigator.vibrate&&!reducedMotion())navigator.vibrate([30,60,40])}if(g.impacts!==before){impactAt=clock;feedback(g.last)}}refresh(gate.playDt);renderStartCue();if(g.done)finish()}}
function tick(t){const dt=last?clamp((t-last)/1000,0,.05):0;last=Math.max(last,t);if(state==='home')clock+=dt*1000;stepPlay(dt);stepEndScene(dt);stepCostumeCelebration(dt);syncAudio();audio.pump();if(state==='select')drawSelection(t);else if(state==='menuPage'&&shopOpen)drawShopPreview(t);else draw();requestAnimationFrame(tick)}home();$('splashRetry').onclick=bootSplash;bootSplash();requestAnimationFrame(tick);
function bootSplash(){
 const splash=$('splash'),retry=$('splashRetry'),started=performance.now();
 let finished=false,timeout=null;
 splash.classList.remove('hidden');splash.dataset.error='false';splash.setAttribute('aria-busy','true');
 retry.classList.add('hidden');$('splashStatus').textContent='LOADING…';
 for(const id of ['play','skinBtn','shopBtn','coins','homeTeamBtn','homeDailyBtn'])$(id).disabled=true;
 $('play').textContent='그래픽 로딩…';
 function finish(ok){
  if(finished)return;finished=true;
  if(timeout!==null&&typeof clearTimeout==='function')clearTimeout(timeout);
  const reveal=()=>{
   splash.setAttribute('aria-busy','false');
   if(ok){for(const id of ['play','skinBtn','shopBtn','coins','homeTeamBtn','homeDailyBtn'])$(id).disabled=false;$('play').textContent='GAME START!';splash.classList.add('hidden')}
   else{splash.dataset.error='true';$('splashStatus').textContent='그래픽을 불러오지 못했어요.';retry.classList.remove('hidden');$('play').textContent='그래픽 로딩 실패'}
  };
  const delay=ok?Math.max(0,600-(performance.now()-started)):0;
  if(delay>0&&typeof setTimeout==='function')setTimeout(reveal,delay);else reveal();
 }
 if(typeof setTimeout==='function')timeout=setTimeout(()=>finish(false),12000);
 loadArt().then(finish,()=>finish(false));
}

