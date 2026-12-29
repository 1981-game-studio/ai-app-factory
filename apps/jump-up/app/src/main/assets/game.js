// Fictional arcade destination, not a real black-hole location.
const AU_METERS=149597870700, LY_METERS=9.4607304725808e15, MAX_HEIGHT=LY_METERS, BLACK_HOLE_SECONDS=2.4, WORLDS=['도시 옥상','도시 상공','구름층','구름 위','고고도 하늘','성층권','상층 대기','우주','저궤도','지구 궤도','정지궤도','달','심우주','태양계','태양계 외곽','블랙홀'], ZONE_HEIGHTS=[0,80,250,800,6000,12000,50000,100000,400000,1e6,35786000,384400000,1e9,1e11,1e12,MAX_HEIGHT],SKINS=[{name:'레트로 듀오',cost:0,c:['#b94b55','#657aa9']},{name:'숲속 듀오',cost:80,c:['#64b481','#a380d0']},{name:'별빛 듀오',cost:180,c:['#69b6e1','#e99a4d']},{name:'우주 듀오',cost:350,c:['#a5c5dc','#78d6c2']}];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function worldFor(h){for(let i=ZONE_HEIGHTS.length-1;i>0;i--)if(h>=ZONE_HEIGHTS[i])return i;return 0}
function flight(h){return clamp(1.15+Math.log1p(h)*.12+Math.log1p(h/80)*.36,1.32,3.5)}
const MILESTONES=Object.freeze([100,1000,10000,100000,400000,1e6,35786000,384400000,1e9,1e11,1e12,MAX_HEIGHT]);
const MILESTONE_MASK=(1<<MILESTONES.length)-1;
function formatAltitude(m){m=Math.max(0,Number.isFinite(m)?m:0);return m>=LY_METERS?(m/LY_METERS).toFixed(2)+' 광년':m>=AU_METERS?(m/AU_METERS).toFixed(2)+' AU':m>=1000?(m/1000).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' km':m.toFixed(1)+' m'}
const SUPER_EVERY=7,SUPER_HEIGHT_MULTIPLIER=1.35;
// Ordinary flights shorten in the upper tiers while keeping their absolute timing windows.
const DIFFICULTY=Object.freeze([
 {height:0,name:'도시',perfect:.12,good:.24,variation:0,pace:1},
 {height:250,name:'구름',perfect:.095,good:.19,variation:.07,pace:1},
 {height:12000,name:'성층권',perfect:.075,good:.15,variation:.14,pace:.96},
 {height:100000,name:'우주',perfect:.060,good:.12,variation:.20,pace:.93},
 {height:384400000,name:'달',perfect:.055,good:.12,variation:.23,pace:.90},
 {height:1e9,name:'심우주',perfect:.050,good:.11,variation:.26,pace:.87},
 {height:1e12,name:'태양계 외곽',perfect:.045,good:.105,variation:.28,pace:.85}
]);
const BREAKTHROUGHS=Object.freeze([
 {height:250,name:'구름층 돌파',boss:'강풍 돌파',required:5,perfect:.066,good:.19,pattern:[1,.78,1.08,.83,.96],warp:.85},
 {height:100000,name:'대기권 돌파',boss:'대기권 가속',required:7,perfect:.045,good:.145,pattern:[1,.96,.91,.86,.81,.76,.71],warp:.92},
 {height:384400000,name:'달 도달',boss:'저중력 돌파',required:10,perfect:.033,good:.12,pattern:[1.17,.75,1.10,.82,.96,1.14,.72,.89],warp:1.08},
 {height:1e12,name:'태양계 탈출',boss:'중력 폭풍',required:12,perfect:.028,good:.105,pattern:[1.12,.70,.98,.76,1.18,.82],warp:1.12},
 {height:MAX_HEIGHT,name:'블랙홀 진입',boss:'최종 중력장',required:15,perfect:.021,good:.09,pattern:[1,.88,.77,.68,.94,.74,.85],warp:1.15}
]);
const GATE_REWARD=50;
// Late gates require accumulated PERFECTs without a MISS, not an unbroken streak.
function gateKeepsGood(g){return g.gateIndex>=2}
function nextBreakthrough(g){return BREAKTHROUGHS[g.gateIndex||0]||null}
function gateCeiling(b){return b.height*.999}
function activeBreakthrough(g){const b=nextBreakthrough(g);return b&&g.height>=gateCeiling(b)?b:null}
function difficultyFor(g){const b=activeBreakthrough(g);if(b)return {name:b.boss,perfect:b.perfect,good:b.good,variation:0};let d=DIFFICULTY[0];for(const row of DIFFICULTY)if(g.height>=row.height)d=row;return d}
// Late gates shuffle a bounded rhythm deck per run, entry and cycle.
// Both timing and the visible target are immutable for a single flight.
function gateMix(x){x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return (x^(x>>>15))>>>0}
function gateDeck(g,b){
 const attempt=g.gateAttempt||0,index=g.gateIndex||0,n=b.pattern.length;
 const cycle=Math.floor(attempt/n),entry=Math.max(0,(g.impacts||0)-attempt);
 let seed=gateMix((g.rhythmSeed>>>0)^Math.imul(index+1,0x9e3779b9)^Math.imul(entry+1,0x85ebca6b)^Math.imul(cycle+1,0xc2b2ae35));
 const deck=b.pattern.slice();
 for(let i=n-1;i>0;i--){seed=gateMix((seed+0x9e3779b9)>>>0);const j=seed%(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 return deck;
}
const GATE_TARGETS=Object.freeze([null,null,[.67,.73,.80,.70,.77],[.63,.78,.70,.83,.74,.67],[.60,.81,.68,.85,.72,.77,.64]]);
function gateLanding(g){
 const targets=GATE_TARGETS[g.gateIndex||0];if(!targets)return .75;
 const attempt=g.gateAttempt||0,entry=Math.max(0,(g.impacts||0)-attempt);
 const offset=gateMix((g.rhythmSeed>>>0)^Math.imul(entry+1,0x85ebca6b)^Math.imul(g.gateIndex+1,0x9e3779b9))%targets.length;
 return targets[(attempt+offset)%targets.length];
}
function rhythmFor(g){
 const b=activeBreakthrough(g);
 if(b){
  const pattern=g.gateIndex>=2?gateDeck(g,b):b.pattern,factor=pattern[(g.gateAttempt||0)%pattern.length];
  return {factor,pace:1,label:factor<.85?'빠른':factor>1.03?'느린':'보통',name:b.boss,boss:true};
 }
 const d=difficultyFor(g);
 let x=((g.rhythmSeed||1)^Math.imul((g.impacts||0)+1,0x9e3779b9))>>>0;
 x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);x=(x^(x>>>15))>>>0;
 const v=d.variation*x/4294967295;
 // Preserve the final ascent into the existing black-hole cinematic.
 const pace=g.height>=MAX_HEIGHT?1:d.pace;
 return {factor:1-v,pace,label:d.variation===0?'기본':v>d.variation*.66?'빠름':v>d.variation*.33?'보통':'느림',name:d.name};
}
function breakthroughGrowth(g,quality,proposed){const b=nextBreakthrough(g);if(!b)return Math.min(MAX_HEIGHT,proposed);if(activeBreakthrough(g)){g.gateAttempt++;g.gateProgress=quality==='perfect'?g.gateProgress+1:quality==='good'&&gateKeepsGood(g)?g.gateProgress:0;g.gateBest=[...g.gateBest];g.gateBest[g.gateIndex]=Math.max(g.gateBest[g.gateIndex],g.gateProgress);if(g.gateProgress>=b.required){
 if(g.practiceGate!==null){g.gateNotice=b.name+' 성공!';g.done=true;return gateCeiling(b)}
 g.gateIndex++;g.gateProgress=0;g.gateAttempt=0;g.gateNotice=b.name+' 성공! +'+GATE_REWARD+' 코인';g.coins+=GATE_REWARD;return Math.min(MAX_HEIGHT,proposed)}}else if(proposed>=gateCeiling(b)){g.gateProgress=0;g.gateAttempt=0;g.gateNotice='WARNING · '+b.boss}return Math.min(gateCeiling(b),proposed)}
// Progress is logarithmic, based on actual reached altitude, not projected height.
function routeProgress(m){const n=Number.isFinite(m)?clamp(m,3,MAX_HEIGHT):3;return clamp(Math.log(n/3)/Math.log(MAX_HEIGHT/3),0,1)}
function nextRouteGoal(m){const n=Number.isFinite(m)?m:0;const i=ZONE_HEIGHTS.findIndex(h=>h>n);return i<0?{name:'블랙홀 도달',height:MAX_HEIGHT,done:true}:{name:WORLDS[i],height:ZONE_HEIGHTS[i],done:false}}
function superCharge(g){if(activeBreakthrough(g))return 0;return g.superJump?SUPER_EVERY:Math.max(0,g.perfectStreak%SUPER_EVERY)}
function superVisualState(g){if(g.done||g.ending||activeBreakthrough(g))return 'idle';if(g.superJump)return 'launch';return superCharge(g)===SUPER_EVERY-1?'charged':'idle'}
function milestoneMask(m){return MILESTONES.reduce((mask,v,i)=>m>=v?mask|(1<<i):mask,0)}
function newMilestones(m,mask){return milestoneMask(m)&~mask&MILESTONE_MASK}
function milestoneLabel(mask){for(let i=MILESTONES.length-1;i>=0;i--)if(mask&(1<<i))return (i===MILESTONES.length-1?'블랙홀':i<4?(MILESTONES[i]<1000?MILESTONES[i]+'m':MILESTONES[i]/1000+'km'):formatAltitude(MILESTONES[i]))+' 돌파!';return ''}
function scoreMultiplier(streak){return streak>=30?5:streak>=20?4:streak>=10?3:streak>=5?2:1}
function scoreAward(quality,streak,superJump){return quality==='perfect'?100*scoreMultiplier(streak)+(superJump?500:0):quality==='good'?50:0}
function safeScore(n){return Number.isSafeInteger(n)&&n>=0?n:0}
// Optional arcade bonus encounters. No extra input, penalties, saved fields or score changes.
const ALTITUDE_EVENTS=Object.freeze([
 {height:1000,name:'구름 질주',required:3,attempts:4,coins:12},
 {height:1e6,name:'위성 추월',required:3,attempts:4,coins:20},
 {height:1e9,name:'유성우 통과',required:4,attempts:5,coins:25},
 {height:1e13,name:'별빛 질주',required:5,attempts:6,coins:30}
]);
// Choose one of two missions per altitude band, fixed for the entire run.
const ALTITUDE_EVENT_VARIANTS=Object.freeze([
 {name:'난기류 버티기',mode:'stable',required:4,attempts:4},
 {name:'위성 리듬 맞추기',mode:'streak',required:2,attempts:4},
 {name:'유성우 생존',mode:'stable',required:5,attempts:5},
 {name:'별빛 연속 점프',mode:'streak',required:3,attempts:6}
].map((v,i)=>Object.freeze({...ALTITUDE_EVENTS[i],...v})));
function altitudeEventFor(g,i){
 if(!ALTITUDE_EVENTS[i])return null;
 return (gateMix((g.rhythmSeed>>>0)^Math.imul(i+1,0x27d4eb2d))&1)?ALTITUDE_EVENT_VARIANTS[i]:ALTITUDE_EVENTS[i];
}
function altitudeEvent(g){return altitudeEventFor(g,g.eventIndex)}
function altitudeEventThreshold(g,i){return ALTITUDE_EVENTS[i].height*(1+.5*gateMix((g.rhythmSeed>>>0)^Math.imul(i+1,0x85ebca6b))/4294967295)}
function clearAltitudeEvent(g){g.eventIndex=-1;g.eventHits=0;g.eventLeft=0}
function updateAltitudeEvent(g,quality){
 if(!g.eventsEnabled||g.practiceGate!==null)return;
 g.eventNotice='';
 const event=altitudeEvent(g);
 if(event){
  if(quality==='miss'||g.done||g.ending||activeBreakthrough(g)){clearAltitudeEvent(g);return}
  g.eventLeft--;if(event.mode==='stable'||quality==='perfect')g.eventHits++;else if(event.mode==='streak')g.eventHits=0;
  if(g.eventHits>=event.required){g.coins+=event.coins;g.eventBonus+=event.coins;g.eventWins++;g.eventNotice=event.name+' 성공! +'+event.coins+' 코인';clearAltitudeEvent(g)}
  else if(g.eventHits+g.eventLeft<event.required||g.eventLeft<=0){g.eventNotice='보너스 미션 종료';clearAltitudeEvent(g)}
  return;
 }
 if(quality==='miss'||g.done||g.ending||activeBreakthrough(g)||g.gateNotice)return;
 const next=nextBreakthrough(g);
 for(let i=0;i<ALTITUDE_EVENTS.length;i++){
  const event=altitudeEventFor(g,i),bit=1<<i;
  if((g.eventMask&bit)||g.height<altitudeEventThreshold(g,i))continue;
  // Leave room for the entire event, even with a super jump. Never overlap gates.
  const end=ALTITUDE_EVENTS[i+1]?.height||MAX_HEIGHT;
  if(g.height>=end||(next&&g.height*4>=gateCeiling(next))){g.eventMask|=bit;continue}
  g.eventMask|=bit;g.eventIndex=i;g.eventHits=0;g.eventLeft=event.attempts;break;
 }
}
// Presentation only: does not modify the flight, timing windows or event rules.
function encounterWarning(g){
 if(g.done||g.ending)return null;
 const b=activeBreakthrough(g);
 if(b)return {key:'gate-'+g.gateIndex,kind:'danger',title:g.gateIndex===0?'돌발 강풍!':b.boss+'!',detail:(gateKeepsGood(g)?'누적':'연속')+' PERFECT '+b.required+'회',shake:true};
 const e=altitudeEvent(g);
 if(!e){const hazard=gaugeHazard(g);return hazard?{key:'hazard-'+g.impacts,kind:'danger',title:hazard.name+'!',detail:'흰색 커서 움직임에 주의',shake:false}:null}
 return {key:'event-'+g.eventIndex,kind:'event',title:e.name+'!',detail:(e.mode==='stable'?'안정 착지':e.mode==='streak'?'연속 PERFECT':'누적 PERFECT')+' '+e.required+'회 · '+e.attempts+'번 기회',shake:e.name==='난기류 버티기'||g.eventIndex===2};
}
function altitudeEventText(g){
 const event=altitudeEvent(g);
 return event?'⚡ '+event.name+' · '+(event.mode==='stable'?'안정 착지':event.mode==='streak'?'연속 P':'누적 P')+' '+g.eventHits+'/'+event.required+' · '+g.eventLeft+'회 남음':g.eventNotice||'';
}
function makeGame(seed=1,eventsEnabled=false){return {eventsEnabled,eventIndex:-1,eventMask:0,eventHits:0,eventLeft:0,eventBonus:0,eventWins:0,eventNotice:'',superCount:0,maxPerfectStreak:0,flawlessPeak:0,dailyRecorded:false,practiceGate:null,rhythmSeed:seed>>>0,gateIndex:0,gateProgress:0,gateAttempt:0,gateNotice:"",gateBest:Array(BREAKTHROUGHS.length).fill(0),timingStats:{early:0,late:0,timeout:0,offsetTotal:0,taps:0},lastTiming:null,continued:false,settled:false,ending:false,cleared:false,endingTime:0,playTime:0,spaceMilestones:0,spaceBonus:0,score:0,lastScore:0,perfectCount:0,goodCount:0,missCount:0,height:3,best:3,elapsed:0,turn:0,lives:3,combo:0,maxCombo:0,jumps:0,coins:0,done:false,flash:'',last:'',impacts:0,perfectStreak:0,superJump:false}}
function makePracticeGame(index){
 const gate=Number.isInteger(index)?BREAKTHROUGHS[index]:null;
 if(!gate)return null;
 const g=makeGame();
 g.practiceGate=g.gateIndex=index;
 g.height=g.best=gateCeiling(gate);
 return g;
}
const CONTINUE_COST=100;
function canContinue(g){return g.practiceGate===null&&g.done&&!g.cleared&&!g.ending&&g.lives===0&&!g.continued&&!g.settled}
function continueRun(g,data,method){
 if(!canContinue(g)||!['coin','ad'].includes(method))return false;
 if(method==='coin'){if(!Number.isSafeInteger(data.coins)||data.coins<CONTINUE_COST)return false;data.coins-=CONTINUE_COST}
 clearAltitudeEvent(g);g.eventNotice='';g.gateProgress=0;g.gateAttempt=0;g.gateNotice="";g.continued=true;g.done=false;g.lives=1;g.elapsed=0;g.turn=1-g.turn;g.combo=0;g.perfectStreak=0;g.superJump=false;g.last='';g.flash='';g.lastScore=0;g.lastTiming=null;return true;
}
function assistedState(saved){return {assistedBestScore:safeScore(saved.assistedBestScore),assistedBestHeight:Number.isFinite(saved.assistedBestHeight)?clamp(saved.assistedBestHeight,0,MAX_HEIGHT):0,assistedBestCombo:safeScore(saved.assistedBestCombo),assistedClearCount:safeScore(saved.assistedClearCount),assistedBestClearTime:Number.isFinite(saved.assistedBestClearTime)&&saved.assistedBestClearTime>0?saved.assistedBestClearTime:0}}
function settleRun(g,data,peak){
 if(g.practiceGate!==null||!g.done||g.settled)return false;g.settled=true;
 if(g.continued){data.assistedBestScore=Math.max(data.assistedBestScore,g.score);data.assistedBestHeight=Math.max(data.assistedBestHeight,peak);data.assistedBestCombo=Math.max(data.assistedBestCombo,g.maxCombo);if(g.cleared){data.assistedClearCount++;data.assistedBestClearTime=data.assistedBestClearTime?Math.min(data.assistedBestClearTime,g.playTime):g.playTime}}
 else{data.bestScore=Math.max(data.bestScore,g.score);if(g.cleared){data.clearCount++;data.bestClearTime=data.bestClearTime?Math.min(data.bestClearTime,g.playTime):g.playTime;}data.best=Math.max(data.best,g.best);data.bestCombo=Math.max(data.bestCombo,g.maxCombo);data.actualBest=Math.max(data.actualBest,peak)}
 data.coins+=g.coins;return true;
}
function flightFor(g){
 const rhythm=rhythmFor(g),combo=1-Math.min(.18,g.combo*.006);
 const boost=g.superJump&&!rhythm.boss?.09:0;
 return Math.max(.96,flight(g.height)*(combo-boost)*rhythm.factor*rhythm.pace);
}
// G12: deterministic cursor-only environmental hazards. The physical flight,
// scoring windows and late timeout stay fixed; the approach to GOOD is warped.
const GAUGE_HAZARDS=Object.freeze([
 {name:'돌풍',span:.75,knots:[0,.28,.49,.34,.55,.79,1]},
 {name:'난기류',span:.85,knots:[0,.24,.43,.33,.67,.60,1]},
 {name:'무중력',span:.85,knots:[0,.30,.42,.42,.42,.78,1]},
 {name:'저중력',span:.88,knots:[0,.30,.56,.38,.48,.82,1]},
 {name:'중력 폭풍',span:.90,knots:[0,.10,.22,.60,.68,.72,1]},
 {name:'중력 왜곡',span:.95,knots:[0,.36,.36,.22,.68,.57,1]}
].map(x=>Object.freeze({...x,knots:Object.freeze(x.knots)})));
function gaugeHazard(g){
 if(g.done||g.ending||g.height>=MAX_HEIGHT&&!activeBreakthrough(g))return null;
 const b=activeBreakthrough(g);
 if(b)return g.gateAttempt%2===0?GAUGE_HAZARDS[[0,1,3,4,5][g.gateIndex]]:null;
 if(!g.eventsEnabled||g.practiceGate!==null||g.height<250)return null;
 const band=g.height<12000?0:g.height<100000?1:g.height<384400000?2:g.height<1e12?3:g.height<1e13?4:5;
 const event=altitudeEvent(g);
 if(event&&event.name==='난기류 버티기')return GAUGE_HAZARDS[1];
 // Seeded two consecutive flights, increasingly frequent at high altitude.
 const period=[8,7,6,5,4,4][band],offset=gateMix((g.rhythmSeed>>>0)^Math.imul(band+1,0x85ebca6b))%period;
 return (g.impacts+offset)%period<2?GAUGE_HAZARDS[band]:null;
}
function gaugeElapsed(g,f=flightFor(g),w=windowFor(g)){
 const h=gaugeHazard(g),t=g.elapsed;
 if(!h)return t;
 // Finish the disturbance before the first GOOD edge. Keep every landing
 // boundary, late timeout and physical animation identical to the base rule.
 const end=f-w.good-.02,start=Math.max(0,end-h.span);
 if(end<=start||t<=start||t>=end)return t;
 const n=h.knots.length-1,u=clamp((t-start)/(end-start),0,1)*n,i=Math.min(n-1,Math.floor(u)),mix=u-i;
 return start+(end-start)*(h.knots[i]+(h.knots[i+1]-h.knots[i])*mix);
}
function timing(g){return gaugeElapsed(g)-flightFor(g)}
// A short, deterministic warm-up helps players reach the first super jump.
// Count every impact (including misses); never renew the bonus on height loss.
function windowFor(g){
 const d=difficultyFor(g);
 if(g.practiceGate===null&&g.height<80&&g.impacts<12&&!activeBreakthrough(g)){
  const factor=1-g.impacts/12;
  return {perfect:d.perfect+.045*factor,good:d.good+.075*factor};
 }
 return {perfect:d.perfect,good:d.good};
}
function impact(g,quality){
 if(g.done||g.ending)return;const boss=activeBreakthrough(g),practice=g.practiceGate!==null;g.impacts++;g.last=quality;g.gateNotice="";g.perfectStreak=quality==='perfect'?(g.perfectStreak||0)+1:0;g.superJump=!boss&&quality==='perfect'&&g.perfectStreak%SUPER_EVERY===0;
 g.maxPerfectStreak=Math.max(g.maxPerfectStreak,g.perfectStreak);if(g.superJump)g.superCount++;
 g.lastScore=practice?0:scoreAward(quality,g.perfectStreak,g.superJump);g.score=Math.min(Number.MAX_SAFE_INTEGER,safeScore(g.score)+g.lastScore);if(quality==='perfect')g.perfectCount++;else if(quality==='good')g.goodCount++;else if(quality==='miss')g.missCount++;
 if(quality==='miss'){g.lives--;g.combo=0;g.gateProgress=0;g.gateAttempt=0;if(!practice)g.height=Math.max(3,g.height*.60);g.flash='MISS';if(g.lives===0){g.done=true;updateAltitudeEvent(g,quality);return}}
 else{g.jumps++;g.combo++;g.maxCombo=Math.max(g.maxCombo,g.combo);const normal=g.height*(quality==='perfect'?1.17:1.03)+(quality==='perfect'?1.8:.65);g.height=breakthroughGrowth(g,quality,normal*(g.superJump?SUPER_HEIGHT_MULTIPLIER:1));if(!practice){g.coins+=quality==='perfect'?3:1;if(g.combo%5===0)g.coins+=5}g.flash=(quality==='perfect'?'PERFECT':'GOOD')+' × '+g.combo}
 updateAltitudeEvent(g,quality);g.best=Math.max(g.best,g.height);g.turn=1-g.turn;g.elapsed=0
}
const TIMING_EPSILON=1e-8;
// Allow for floating-point error at inclusive timing boundaries.
function timingQuality(g){const e=Math.abs(timing(g)),w=windowFor(g);return e<=w.perfect+TIMING_EPSILON?'perfect':e<=w.good+TIMING_EPSILON?'good':'miss'}
const GAUGE_FOCUS=.36;
function timingGauge(g){
 const f=flightFor(g),w=windowFor(g),span=GAUGE_FOCUS;
 // The first half tracks ascent/flight. The second half magnifies the final
 // 720ms symmetrically around landing, without changing input or physics.
 const boss=activeBreakthrough(g);
 const position=t=>{if(!boss)return clamp(t<=f-span?.5*t/(f-span):.5+.5*(t-f+span)/(2*span),0,1);if(t<=f-span)return clamp(.5*Math.pow(Math.max(0,t)/(f-span),boss.warp),0,.5);const z=clamp((t-f)/span,-1,1);const landing=gateLanding(g);return landing+(z<0?landing-.5:1-landing)*Math.sign(z)*Math.pow(Math.abs(z),boss.warp);};
 return {cursor:position(gaugeElapsed(g,f,w)),goodStart:position(f-w.good),perfectStart:position(f-w.perfect),perfectEnd:position(f+w.perfect),goodEnd:position(f+w.good),landing:position(f),quality:timingQuality(g),early:timing(g)<0};
}
// Record the actual pre-impact timing, not the newly started flight.
function noteTiming(g,quality,offset){
 const stats={...g.timingStats};
 if(offset===null){stats.timeout++;g.lastTiming={kind:'timeout',ms:null}}
 else{const ms=Math.round(offset*1000);stats.taps++;stats.offsetTotal+=Math.abs(offset*1000);if(quality!=='perfect'){if(offset<0)stats.early++;else stats.late++}g.lastTiming={kind:quality==='perfect'?'perfect':offset<0?'early':'late',ms:Math.abs(ms)}}
 g.timingStats=stats;
}
function timingFeedback(g){const t=g.lastTiming;if(!t||t.kind==='perfect')return '';return t.kind==='timeout'?'시간 초과':(t.kind==='early'?'빠름 ':'늦음 ')+t.ms+'ms'}
function timingSummary(g){const s=g.timingStats;return '평균 착지 오차 '+(s.taps?Math.round(s.offsetTotal/s.taps)+'ms':'—')+' · 빠름 '+s.early+' / 늦음 '+s.late+' / 미입력 '+s.timeout}
// First-play coaching is presentation-only; experienced saves need no tutorial.
function firstPlayCoach(g,bestCombo,model,age){
 if(!g||!model||safeScore(bestCombo)>=7||g.jumps>=7||g.continued||g.done||g.ending||activeBreakthrough(g)||altitudeEvent(g))return null;
 if(model.quality==='perfect')return {label:'금색 중앙에 터치',prompt:'지금 터치!',phase:'now'};
 if(model.quality==='good')return {label:'초록도 성공 · 금색은 최고',prompt:'터치!',phase:'window'};
 if(age>=0&&age<680&&g.last==='miss'&&g.lastTiming){
  const kind=g.lastTiming.kind;
  return {label:'금색 중앙에 터치',prompt:kind==='early'?'조금 더 기다려!':kind==='late'||kind==='timeout'?'조금 더 일찍!':'착지 준비!',phase:'retry'};
 }
 if(age>=0&&age<680&&g.last==='perfect')return {label:'좋아요! 같은 리듬으로',prompt:'착지 준비!',phase:'wait'};
 return {label:'금색 중앙에 터치',prompt:model.early?'커서가 올 때까지 기다려!':'다음 착지를 노려요',phase:'wait'};
}
function timingAdvice(g){
 const {early,late,timeout}=g.timingStats;
 const center='게이지 커서가 금색 구간 가운데에 올 때 터치해 보세요.';
 if(timeout>early&&timeout>late)return '미입력이 가장 많았어요. 금색 구간에 들어오면 바로 터치해 보세요.';
 if(early>late&&early>timeout)return '빠른 터치가 가장 많았어요. 커서가 금색 구간에 들어올 때까지 기다려 보세요.';
 if(late>early&&late>timeout)return '늦은 터치가 가장 많았어요. 커서가 금색 구간에 닿는 순간을 노려 보세요.';
 if(g.perfectCount>0&&early+late+timeout===0)return '모든 터치가 PERFECT였어요. 같은 착지 리듬을 유지해 보세요.';
 return center;
}
function nextScoreTarget(score,priorBest){
 const best=Math.max(safeScore(score),safeScore(priorBest));
 if(best===Number.MAX_SAFE_INTEGER)return null;
 const next=Math.floor(best/50)*50+50;
 return Math.min(Number.MAX_SAFE_INTEGER,Math.max(priorBest>0?50:100,next));
}
function gateSummary(g){const b=nextBreakthrough(g);return '관문 '+g.gateIndex+'/'+BREAKTHROUGHS.length+(b&&g.gateBest[g.gateIndex]>0?' · '+b.name+' 최고 '+g.gateBest[g.gateIndex]+'/'+b.required:'')}
function tap(g){if(g.done||g.ending)return 'ignored';const q=timingQuality(g);noteTiming(g,q,timing(g));impact(g,q);return q}
function awardSpaceMilestones(g,m){if(g.practiceGate!==null)return 0;const fresh=newMilestones(m,g.spaceMilestones)&~15;if(!fresh)return 0;g.spaceMilestones|=fresh;let bonus=0;for(let i=4;i<MILESTONES.length;i++)if(fresh&(1<<i))bonus+=i===MILESTONES.length-1?10000:(i-3)*500;g.spaceBonus+=bonus;g.score=Math.min(Number.MAX_SAFE_INTEGER,g.score+bonus);return bonus}
function advance(g,dt){if(g.done)return;const step=clamp(dt,0,.08);if(g.ending){g.endingTime=Math.min(BLACK_HOLE_SECONDS,g.endingTime+step);if(g.endingTime>=BLACK_HOLE_SECONDS){g.cleared=true;g.done=true}return}const duration=flightFor(g),before=g.elapsed;g.elapsed+=step;const final=g.height>=MAX_HEIGHT&&g.elapsed>=duration/2;if(final)g.elapsed=duration/2;g.playTime+=final?Math.max(0,g.elapsed-before):step;const u=clamp(g.elapsed/duration,0,1);awardSpaceMilestones(g,final?MAX_HEIGHT:g.height*(4*u*(1-u)));if(final){g.ending=true;return}if(timing(g)>windowFor(g).good+TIMING_EPSILON){noteTiming(g,'miss',null);impact(g,'miss')}}
function visual(g){const u=clamp(g.elapsed/flightFor(g),0,1);return {u,height:4*u*(1-u),falling:u>=.5}}
function rewardAmount(run,id,earned){return run&&run.pending===id&&id>0&&earned===true&&!run.claimed?run.amount:0}

// Original duo and one guest animation sheet. Transparent 192px cells, offline PNG.
function pixel(q,x,y,w,h,c){q.fillStyle=c;q.fillRect(Math.round(x),Math.round(y),w,h)}
const art={atlas:[],roof:null,ground:null,scenery:{},sky:null,clouds:null,objects:null,ready:false};
const CLIPS=Object.freeze({idle:[0,6],prep:[6,4],rise:[10,6],air:[16,8],fall:[24,6],land:[30,8],success:[38,6],fail:[44,4]});
// Idol fan uses curated frame order: no cheering in idle, no disappearing lightstick in flight.
const FANGIRL_FRAMES=Object.freeze(Object.fromEntries(Object.entries({
 idle:[0,5,0,1,0,5],prep:[6,7,8,9],rise:[10,11,12,13,14,15],
 air:[16,17,19,20,21,23,21,19],fall:[24,25,26,27,28,29],
 land:[30,31,32,33,34,35,36,37],success:[38,39,40,39,38,37],fail:[44,45,46,47]
}).map(([name,frames])=>[name,Object.freeze(frames)])));
function idleDuration(variant){return [650,650,650,1600,1050,780,1200,1000,740,900,1350,1450][variant]||650}
const GUEST_CLIPS=Object.freeze({idle:[0,6],prep:[6,4],rise:[10,6],air:[16,8],fall:[24,6],land:[30,6],success:[36,4],fail:[40,8]});
// Preserve indices from every released roster; append only new pairings.
const LEGACY_TEAMS=[[0,1],[2,1],[0,2],[1,0],[1,2],[2,0],[0,3],[3,0],[1,3],[3,1],[2,3],[3,2]];
const CHAR_NAMES=Object.freeze(['빨간 오타쿠','파란 오타쿠','용팔이 아저씨','아이돌 덕후','김부장','수능 여고생','요구르트 아줌마','치킨집 사장님','택배 기사','헬스장 형','PC방 알바','예비군 아저씨']);
const TEAMS=Object.freeze([...LEGACY_TEAMS,...CHAR_NAMES.flatMap((_,n)=>n<4?[]:Array.from({length:n},(_,i)=>[[i,n],[n,i]]).flat())].map(Object.freeze));
function teamFor(n){return TEAMS[Number.isInteger(n)&&n>=0&&n<TEAMS.length?n:0]}
const MAIN_CHARACTER=2,STUDENT_CHARACTER=5,DEFAULT_TEAM=1;
const READY_SECONDS=.8,GO_SECONDS=.4;
function startGate(){return {ready:READY_SECONDS,go:0}}
function stepGate(gate,dt){
 const elapsed=Math.max(0,Number.isFinite(dt)?dt:0),before=gate.ready;
 const ready=Math.max(0,before-elapsed),playDt=Math.max(0,elapsed-before),started=before>0&&ready===0;
 const go=Math.max(0,(started?GO_SECONDS:gate.go)-playDt);
 return {ready,go,playDt,started};
}
function boardHalf(w){return Math.round(Math.min(w,480)*.4)}
function homeArtLayout(w,h,target){
 const bed=.732,scale=Math.max(w/360,h/640);
 const preferred=clamp(target,0,h),s=Math.max(scale,preferred/(640*bed), (h-preferred)/(640*(1-bed)));
 const iw=360*s,ih=640*s,x=(w-iw)/2,y=clamp(preferred-bed*ih,h-ih,0);
 return {x,y,w:iw,h:ih,heroX:x+.15*iw,heroY:y+bed*ih,heroW:.66*iw,heroH:.66*iw*129/256};
}
function initialTeam(n){return Number.isInteger(n)&&n>=0&&n<TEAMS.length?n:DEFAULT_TEAM}
function homeSceneLayout(w,h){const size=Math.min(w*.72,h*.98,250);return {x:w*.52,foot:Math.max(0,h-4),scale:Math.max(0,size)/104}}
function gameSceneVisible(screen,previous){return screen==='hud'||screen==='result'||screen==='modal'&&previous==='play'}
function homeBackdropVisible(screen,previous){return screen==='home'||screen==='modal'&&previous!=='play'}
function teamIndex(pair){return Array.isArray(pair)?TEAMS.findIndex(t=>t[0]===pair[0]&&t[1]===pair[1]):-1}
function chooseCharacter(pair,step,id){if(!Array.isArray(pair)||teamIndex(pair)<0||![0,1].includes(step)||!Number.isInteger(id)||id<0||id>=CHAR_NAMES.length)return pair;const next=pair.slice();if(id===next[1-step]){if(step===1)return pair;next[1]=next[0]}next[step]=id;return next}
// Order-independent chemistry; team indexes and gameplay remain unchanged.
const TEAM_COMEDY=Object.freeze([
 {pair:[7,9],name:'치킨은 단백질',line:'치킨 한 마리 더! 근육이 자란다!',end:'단백질 보충부터 하자!',props:['prop','muscle']},
 {pair:[0,10],name:'밤샘 게임단',line:'한 판만 더! 벌써 아침이야?',end:'PC방 시간 종료!',props:['prop','ramen']},
 {pair:[2,8],name:'초고속 배송',line:'공중 배송도 당일 도착!',end:'배송지가 우주였네!',props:['prop','prop']},
 {pair:[4,5],name:'결재와 시험',line:'부장님, 결재는 시험 끝나고!',end:'가발도 오답 처리!',props:['wig','paper']},
 {pair:[3,1],name:'최애 응원단',line:'최애야! 이 콤보 보고 있니?',end:'앵콜은 다음 공연에!',props:['heart','prop']},
 {pair:[6,11],name:'요구르트 보급대',line:'요구르트 보급 완료! 전원 점프!',end:'보급품부터 챙겨!',props:['prop','whistle']}
].map(x=>Object.freeze({...x,pair:Object.freeze(x.pair),props:Object.freeze(x.props)})));
function teamComedy(pair){
 if(teamIndex(pair)<0)return null;
 if(pair.includes(7)&&pair.includes(9)&&gymHero(9)){
  return {pair:[7,9],name:'탄력 배송단',line:'밴드로 쏘면 식기 전에 도착!',end:'치킨은 갔는데 볼이 끼었어!',props:[chickenKnight(7)?'cloche':chickenMascot(7)?'egg':'prop','powerBand']};
 }
 if(pair.includes(7)&&pair.includes(9)&&chickenKnight(7)){
  return {pair:[7,9],name:'단백질 기사단',line:'스쿼트 한 번에 닭다리 하나!',end:'뚜껑은 덤벨이 아니에요!',props:['cloche',gymBuilder(9)?'contestant':'muscle']};
 }
 if(pair.includes(7)&&pair.includes(9)&&gymBuilder(9)){
  return {pair:[7,9],name:'단백질 챔피언',line:'오늘은 닭가슴살도 금메달!',end:'번호표만 시상대에 올랐네!',props:[chickenMascot(7)?'egg':'prop','contestant']};
 }
 if(pair.includes(7)&&pair.includes(9)&&chickenMascot(7)){
  return {pair:[7,9],name:'달걀 지킴이',line:'이 달걀은 먹는 거 아니에요!',end:'단백질 대신 솜이 한가득!',props:['egg','muscle']};
 }
 if(pair.includes(2)&&pair.includes(8)&&vendorEmperor(2)){
  return {pair:[2,8],name:'황실 배송단',line:'전원 켜면 바로 출발합니다!',end:'건전지만 따로 배송됐어요!',props:['goldRemote',ninjaCourier(8)?'shadowBox':expressCourier(8)?'waybill':'prop']};
 }
 if(pair.includes(2)&&pair.includes(8)&&ninjaCourier(8)){
  return {pair:[2,8],name:'은밀 배송단',line:'연막 속에서도 주소는 정확히!',end:'분신까지 전부 반송됐어요!',props:[robotVendor(2)?'miniBot':repairVendor(2)?'screw':'prop','shadowBox']};
 }
 if(pair.includes(2)&&pair.includes(8)&&robotVendor(2)){
  return {pair:[2,8],name:'자동 포장반',line:'조립은 제가, 배송은 기사님이!',end:'잠깐, 저도 배송하신다고요?!',props:['miniBot',expressCourier(8)?'waybill':'prop']};
 }
 if(pair.includes(2)&&pair.includes(8)&&expressCourier(8)){
  return {pair:[2,8],name:'특급 출장 배송',line:'송장 붙이면 수리도 특급!',end:'기사님까지 배송 완료!',props:[repairVendor(2)?'screw':'prop','waybill']};
 }
 if(pair.includes(2)&&pair.includes(8)&&repairVendor(2)){
  return {pair:[2,8],name:'출장 수리반',line:'나사 한 개도 당일 배송!',end:'케이블은 착불이요!',props:['screw','prop']};
 }
 if(pair.includes(0)&&pair.includes(10)&&redDemon(0)){
  return {pair:[0,10],name:'불맛 원정대',line:'야식에 불맛 좀 내 볼까?',end:'볶음밥은 멀쩡한데 왜 나만 탔지?!',props:['ember',pcChef(10)?'wok':nightShift(10)?'nightClock':'ramen']};
 }
 if(pair.includes(0)&&pair.includes(10)&&pcChef(10)){
  return {pair:[0,10],name:'심야 식당',line:'최애 보면서 볶음밥 한 판!',end:'라면은 왜 머리에 서빙해요?!',props:[redHero(0)?'glowSword':festivalRed(0)?'fan':'prop','wok']};
 }
 if(pair.includes(0)&&pair.includes(10)&&redHero(0)){
  return {pair:[0,10],name:'심야 원정대',line:'최애 보고 야식 먹으러!',end:'방패 좀 들어 줘, 나 깔렸어!',props:['glowSword',nightShift(10)?'nightClock':'ramen']};
 }
 if(pair.includes(0)&&pair.includes(10)&&nightShift(10)){
  return {pair:[0,10],name:'새벽 교대조',line:'커피 한 잔에 한 시간 추가!',end:'알바가 먼저 로그아웃했네!',props:[festivalRed(0)?'fan':'prop','nightClock']};
 }
 if(pair.includes(0)&&pair.includes(10)&&festivalRed(0)){
  return {pair:[0,10],name:'축제 야식단',line:'부채로 라면 식히기!',end:'면발까지 날아갔다!',props:['fan','ramen']};
 }
 if(pair.includes(3)&&pair.includes(1)&&blueGod(1)){
  return {pair:[3,1],name:'신의 앞자리',line:'오늘은 왕좌에서 직관한다!',end:'그 의자에선 무대가 안 보여!',props:[worldStar(3)?'starMic':fanManager(3)?'walkie':concertFan(3)?'photocard':'prop','pixelHalo']};
 }
 if(pair.includes(3)&&pair.includes(1)&&blueCyber(1)){
  return {pair:[3,1],name:'홀로그램 듀오',line:'분신까지 맨 앞줄!',end:'분신만 앙코르 갔어!',props:[fanManager(3)?'walkie':concertFan(3)?'photocard':'prop','cyberPad']};
 }
 if(pair.includes(3)&&pair.includes(1)&&fanManager(3)){
  return {pair:[3,1],name:'생방송 진행팀',line:'큐 사인까지 3초!',end:'기상 알람도 생중계됐어요!',props:['walkie',proGamer(1)?'headset':'prop']};
 }
 if(pair.includes(3)&&pair.includes(1)&&proGamer(1)){
  const concert=concertFan(3);
  return {pair:[3,1],name:'응원 중계석',line:concert?'포카 교환 생중계!':'응원 소리 최대로!',end:'마이크 켜져 있었어!',props:[concert?'photocard':'heart','headset']};
 }
 if(pair.includes(3)&&pair.includes(1)&&concertFan(3)){
  return {pair:[3,1],name:'포카 교환회',line:'같은 카드 두 장! 교환할래?',end:'내 것도 중복이야!',props:['photocard','prop']};
 }
 if(pair.includes(6)&&pair.includes(11)&&yogurtAgent(6)){
  return {pair:[6,11],name:'냉장 보급 특급',line:'도착할 때까지 시원하게!',end:'장갑도 같이 얼었어요!',props:['coldPod',onLeave(11)?'railPass':'whistle']};
 }
 if(pair.includes(6)&&pair.includes(11)&&onLeave(11)){
  return {pair:[6,11],name:'휴가길 간식차',line:'기차 떠나기 전에 한 병 더!',end:'돌아가는 표였어요?',props:[marketVendor(6)?'cabbage':'prop','railPass']};
 }
 if(pair.includes(6)&&pair.includes(11)&&marketVendor(6)){
  return {pair:[6,11],name:'시장 보급대',line:'배추 보급 완료!',end:'대파도 챙겨!',props:['cabbage','whistle']};
 }
 if(pair.includes(5)&&pair.includes(4)&&studyWizard(5)){
  return {pair:[4,5],name:'마법 결재단',line:'암기 주문도 결재해 주세요!',end:'오타까지 승인됐어!',props:[heroBoss(4)?'heroPin':vacationBoss(4)?'duck':'wig','spellbook']};
 }
 if(pair.includes(5)&&pair.includes(4)&&heroBoss(4)){
  return {pair:[4,5],name:'등교 구조대',line:'지각할 땐 망토 특급!',end:'가발만 먼저 등교했네!',props:['heroPin',sportsStudent(5)?'toast':'paper']};
 }
 if(pair.includes(5)&&pair.includes(4)&&sportsStudent(5)){
  const vacation=vacationBoss(4);
  return {pair:[4,5],name:'지각 위기',line:vacation?'방학은 내일부터야!':'등교와 출근은 속도전!',end:'교재가 먼저 등교했네!',props:[vacation?'duck':'wig','toast']};
 }
 if(pair.includes(5)&&pair.includes(4)&&vacationBoss(4)){
  return {pair:[4,5],name:'방학과 휴가',line:'튜브 타고 방학으로!',end:'튜브도 방학 끝!',props:['duck','paper']};
 }
 return TEAM_COMEDY.find(s=>s.pair.every(id=>pair.includes(id)))||null;
}
function teamComedyCue(g,pair,age){
 if(!g||g.done||g.ending||g.practiceGate!==null||g.last!=='perfect'||g.superJump||g.combo<10||g.combo%10!==0||age<0||age>=780||!Number.isFinite(age)||activeBreakthrough(g))return null;
 return teamComedy(pair);
}
function judgmentFor(g,age){const quality=g.last,duration=quality==='perfect'?(g.superJump?1050:780):quality==='good'?520:quality==='miss'?540:0;return age>=0&&age<duration?{quality,label:g.superJump&&quality==='perfect'?'SUPER JUMP!':quality.toUpperCase()+'!',combo:quality==='miss'?timingFeedback(g):g.superJump?'PERFECT · × '+g.combo:'× '+g.combo+(quality==='good'&&timingFeedback(g)?' · '+timingFeedback(g):'')}:null}
// Yogurt-only clip boundaries follow the generated pose sequence; no other character changes.
const YOGURT_CLIPS=Object.freeze({idle:[0,8],prep:[8,4],rise:[12,8],air:[20,5],fall:[25,4],land:[29,11],success:[40,5],fail:[45,3]});
// Boss-only frames retain the wig-loss, retrieval and recovery sequence.
const BOSS_QA_CLIPS=Object.freeze({idle:[0,4],prep:[4,5],rise:[9,7],air:[16,5],fall:[21,2],land:[23,13],success:[36,6],fail:[42,6]});
// Chicken-specific poses: airborne drumstick catch and separate missed catch.
const CHICKEN_QA_CLIPS=Object.freeze({idle:[0,6],prep:[6,3],rise:[9,7],air:[16,12],fall:[28,5],land:[33,6],success:[39,5],fail:[44,4]});
const COURIER_QA_CLIPS=Object.freeze({idle:[0,6],prep:[6,5],rise:[11,6],air:[17,8],fall:[25,7],land:[32,6],success:[38,6],fail:[44,4]});
// The student poses preserve the roster's standard 48-cell clip boundaries.
const STUDENT_AIR_POSES=Object.freeze({
 normal:Object.freeze([14,15,24,25]),
 cloud:Object.freeze([16,17,18,17,16]),
 stratosphere:Object.freeze([18,19,18,19,20]),
 study:Object.freeze([16,17,18,19,18,20]),
 paper:Object.freeze([20,21,22,23])
});
function studentFlightCue(g,quiet=false){
 if(quiet)return '';
 const {height,impacts,rhythmSeed,superJump}=g;
 if(superJump&&!activeBreakthrough(g))return 'super';
 if(height<250)return '';
 if(height<12000)return 'cloud';
 if(height<100000)return 'stratosphere';
 // One paper gag per block of five launches. Slots 1–2 leave at least three
 // intervening launches even across blocks, so neither side sees it twice in a row.
 const block=Math.floor(impacts/5);
 const slot=1+((Math.imul(block+1,0x9e3779b9)^(rhythmSeed>>>0))>>>31);
 return impacts%5===slot?'paper':'study';
}
function studentAbsorptionFrame(progress,quiet){
 // Study becomes a paper grab, followed by bracing for the pull.
 const poses=STUDENT_AIR_POSES.paper;
 if(quiet)return CLIPS.fall[0];
 return progress<.45?poses[Math.min(poses.length-1,Math.floor(progress/.45*poses.length))]:clipFrame('fall',(progress-.45)/.55,false,STUDENT_CHARACTER);
}
// These five costumes share frame boundaries, including the five-frame super jump.
const LEGEND_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],super:[33,5],success:[38,6],fail:[44,4]});
const LEGEND_IDS=Object.freeze({7:'chicken-gold',8:'courier-galaxy',9:'gym-god',10:'pc-master',11:'reserve-space'});
function legendOutfit(variant){
 const id=LEGEND_IDS[variant];
 return id&&activeCostumeArt.get(variant)?.id===id?id:null;
}
const CHEF_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],wok:[33,5],success:[38,6],fail:[44,4]});
const SPACE_YOGURT_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],meteor:[33,5],success:[38,6],fail:[44,4]});
const WORLD_STAR_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],spotlight:[33,5],success:[38,6],fail:[44,4]});
const RESEARCH_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],rocket:[33,5],success:[38,6],fail:[44,4]});
const RED_DEMON_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],dragon:[33,5],success:[38,6],fail:[44,4]});
const BLUE_GOD_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],orbit:[33,5],success:[38,6],fail:[44,4]});
const EMPEROR_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],parade:[33,5],success:[38,6],fail:[44,4]});
const GOLD_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],fountain:[33,5],success:[38,6],fail:[44,4]});
const TRAINER_CLIPS=Object.freeze({idle:[0,8],prep:[8,3],rise:[11,5],air:[16,8],fall:[24,5],land:[29,4],whistle:[33,5],success:[38,6],fail:[44,4]});
const GYM_HERO_CLIPS=Object.freeze({...CLIPS,land:[30,5],success:[35,9]});
const LATE_CLIPS=Object.freeze({idle:[0,6],prep:[6,4],rise:[10,6],air:[16,8],fall:[24,6],land:[30,5],success:[35,5],fail:[40,8]});
const NINJA_CLIPS=Object.freeze({...COURIER_QA_CLIPS,land:[32,5],success:[37,7]});
function clipFrame(name,progress,loop=false,variant=0){const clips=legendOutfit(variant)?LEGEND_CLIPS:spaceYogurt(variant)?SPACE_YOGURT_CLIPS:worldStar(variant)?WORLD_STAR_CLIPS:researchStudent(variant)?RESEARCH_CLIPS:redDemon(variant)?RED_DEMON_CLIPS:blueGod(variant)?BLUE_GOD_CLIPS:vendorEmperor(variant)?EMPEROR_CLIPS:goldBoss(variant)?GOLD_CLIPS:drillTrainer(variant)?TRAINER_CLIPS:pcChef(variant)?CHEF_CLIPS:gymHero(variant)?GYM_HERO_CLIPS:sportsStudent(variant)?LATE_CLIPS:ninjaCourier(variant)?NINJA_CLIPS:variant===8?COURIER_QA_CLIPS:variant===7?CHICKEN_QA_CLIPS:variant===4?BOSS_QA_CLIPS:variant===6?YOGURT_CLIPS:variant===2?GUEST_CLIPS:CLIPS;const [first,count]=clips[name]||clips.idle;const t=Number.isFinite(progress)?progress:0;const p=loop?((t%1)+1)%1:clamp(t,0,1);const offset=Math.min(count-1,Math.floor(p*count));return variant===3&&clips===CLIPS?(FANGIRL_FRAMES[name]||FANGIRL_FRAMES.idle)[offset]:first+offset}
// v0.9.9: replay midair poses on long flights; keep the takeoff/fall endpoints.
function neighborhoodAir(p,duration,variant){
 const legs=1+2*Math.min(3,Math.floor(Math.max(0,duration-.9)/(variant===4?1.25:.9)));
 const t=clamp(p,0,1)*legs,i=Math.min(legs-1,Math.floor(t)),local=t-i;
 return i%2?1-local:local;
}
function animationFrame({flying,demo,u,age,clock,last,combo,variant=0,duration=1.32,ready=0,quiet=false,studentCue='',studentGameOver=false,superJump=false}){
 const frame=(name,p,loop=false)=>clipFrame(name,p,loop,variant),local=variant>=4,student=variant===STUDENT_CHARACTER;
 if(student&&studentGameOver)return frame('fail',1);
 if(ready>0&&local)return frame('prep',1-clamp(ready/READY_SECONDS,0,1));
 if(demo&&!flying)return frame('idle',clock/(local||variant===3?idleDuration(variant):600),true);
 if(flying){if(u<.31)return frame('rise',u/.31);if(u<.68){
  const p=(u-.31)/.37;
  if(superJump&&!quiet&&(vacationBoss(variant)||marketVendor(variant)))return frame('success',p);
  if(superJump&&!quiet&&legendOutfit(variant))return frame('super',p);
  if(superJump&&!quiet&&pcChef(variant))return frame('wok',p);
  if(superJump&&!quiet&&spaceYogurt(variant))return frame('meteor',p);
  if(superJump&&!quiet&&worldStar(variant))return frame('spotlight',p);
  if(superJump&&!quiet&&researchStudent(variant))return frame('rocket',p);
  if(superJump&&!quiet&&redDemon(variant))return frame('dragon',p);
  if(superJump&&!quiet&&blueGod(variant))return frame('orbit',p);
  if(superJump&&!quiet&&vendorEmperor(variant))return frame('parade',p);
  if(superJump&&!quiet&&goldBoss(variant))return frame('fountain',p);
  if(superJump&&!quiet&&drillTrainer(variant))return frame('whistle',p);
  if(researchStudent(variant)||sportsStudent(variant))return frame('air',p);
  if(student&&!quiet&&studentCue==='super')return frame(studyWizard(variant)?'air':'success',p);
  if(student){
   const poses=(!quiet&&STUDENT_AIR_POSES[studentCue])||STUDENT_AIR_POSES.normal;
   return poses[Math.min(poses.length-1,Math.floor(p*poses.length))];
  }
  return frame('air',local?neighborhoodAir(p,duration,variant):p);
 }return frame('fall',(u-.68)/.32)}
 if(student&&last==='miss'&&age>=0&&age<760)return frame('fail',quiet?1:age/760);
 if(student&&last!=='miss'&&!quiet&&studentCue==='super'&&age>=300&&age<940)return frame('success',(age-300)/640);
 if(age>=0&&last==='miss'&&age<430)return frame('fail',age/430);
 if(age>=0&&age<480)return frame('land',age/480);
 if(last==='perfect'&&combo>0&&combo%5===0&&age>=480&&age<940)return frame('success',(age-480)/460);
 if(u>.78)return frame('prep',(u-.78)/.22);
 return frame('idle',clock/idleDuration(variant),true);
}
// Foot-anchored deformation stays inside the existing sprite rectangle, without changing physics.
function neighborhoodMotion({variant,flying,u,age,clock,last,combo,ready=0,quiet=false}){
 if(quiet||variant<4)return {sx:1,sy:1};
 const boss=[4,6,7,9,11].includes(variant),p=clamp(u,0,1),wave=x=>Math.sin(Math.PI*clamp(x,0,1));
 const pulse=(clock/idleDuration(variant))*Math.PI*2;
 let sx=1,sy=1;
 if(ready>0){const k=1-clamp(ready/READY_SECONDS,0,1);sy=1-(boss?.20:.15)*k}
 else if(flying){if(p<.31){const k=wave(p/.31);sx=1-(boss?.10:.15)*k;sy=1-.04*k}
 else if(p<.68){const k=wave((p-.31)/.37),beat=(1+Math.sin(pulse))/2;sx=1-(boss?.06:.12)*k*beat;sy=1-(boss?.08:.13)*k*(1-beat)}
 else {const k=wave((p-.68)/.32);sx=1-(boss?.06:.10)*k;sy=1-.07*k}}
 else if(age>=0&&age<(last==='miss'?430:480)){const k=1-clamp(age/(last==='miss'?430:480),0,1);sy=1-(last==='miss'?.24:boss?.22:.17)*k*k;sx=1-.06*wave(1-k)}
 else if(last==='perfect'&&combo>0&&combo%5===0&&age>=480&&age<940){const k=wave((age-480)/460);sx=1-.10*k;sy=1-.08*k}
 else if(p>.78){sy=1-(boss?.20:.15)*((p-.78)/.22)}
 else {sy=1-(boss?.045:.065)*(1+Math.sin(pulse))/2;sx=1-.025*(1+Math.cos(pulse))/2}
 return {sx,sy};
}
// v0.8.3: optional, non-interactive, world-anchored background encounters.
const SKY_OBJECTS=Object.freeze([
 {id:'helicopter',name:'헬리콥터',min:80,max:250,tier:'normal',sw:153,sh:88,width:92,depth:.86},
 {id:'balloon',name:'열기구',min:250,max:800,tier:'normal',sw:98,sh:125,width:66,depth:.94},
 {id:'airliner',name:'여객기',min:800,max:12000,tier:'normal',sw:175,sh:77,width:106,depth:.82},
 {id:'weather',name:'기상관측 풍선',min:3500,max:12000,tier:'special',sw:66,sh:89,width:49,depth:.90},
 {id:'fisher',name:'구름 낚시꾼',min:2500,max:12000,tier:'rare',sw:169,sh:104,width:102,depth:.95},
 {id:'rocket',name:'로켓',min:12000,max:100000,tier:'normal',sw:80,sh:97,width:62,depth:.88},
 {id:'astronaut',name:'우주인',min:100000,max:150000,tier:'special',sw:70,sh:80,width:60,depth:.94},
 {id:'ufo',name:'UFO',min:100000,max:150000,tier:'rare',sw:125,sh:81,width:88,depth:.92},
 {id:'satellite',name:'인공위성',min:100000,max:150000,tier:'normal',sw:120,sh:72,width:80,depth:.86}
].map((o,i)=>Object.freeze({...o,cell:i,bit:1<<i})));
const SKY_MASK=(1<<SKY_OBJECTS.length)-1;
function skyTier(roll){return roll<.02?'rare':roll<.12?'special':roll<.47?'normal':null}
function chooseSkyObject(peak,roll,pick){
 const tier=skyTier(roll);if(!tier)return null;
 const list=SKY_OBJECTS.filter(o=>o.tier===tier&&peak>=o.min&&(peak<o.max||o.max===150000&&peak<=o.max));
 return list.length?list[Math.min(list.length-1,Math.floor(clamp(pick,0,1)*list.length))]:null;
}
function makeSkyRun(seed){return {rng:(seed>>>0)||0x6d2b79f5,impact:-1,nextAt:0,node:null,seenMs:0,seenMask:0,newMask:0}}
function skyRandom(run){let n=run.rng;n^=n<<13;n^=n>>>17;n^=n<<5;run.rng=n>>>0;return run.rng/4294967296}
function scheduleSkyEncounter(run,g,now){
 // Only the first update of a flight rolls for an encounter. Never roll per frame.
 if(run.impact===g.impacts)return run.node;
 run.impact=g.impacts;run.node=null;run.seenMs=0;
 if(g.done||g.height<80||now<run.nextAt)return null;
 const spec=chooseSkyObject(g.height,skyRandom(run),skyRandom(run));if(!spec)return null;
 const hi=Math.min(spec.max,g.height),lo=Math.min(hi,Math.max(spec.min,g.height*.55));
 const alt=lo+(hi-lo)*(.35+skyRandom(run)*.50),side=skyRandom(run)<.5?-1:1;
 run.node={cell:spec.cell,alt,born:now,x:side<0?.19:.81,vx:-side*(.026+.029*skyRandom(run)),phase:skyRandom(run)*Math.PI*2,flip:side>0&&[0,2].includes(spec.cell)};
 run.nextAt=now+5000+3500*skyRandom(run);
 return run.node;
}
function skyObjectPose(node,frame,w,h,now){
 if(!node)return null;const spec=SKY_OBJECTS[node.cell];if(!spec)return null;
 const age=Math.max(0,(now-node.born)/1000),scale=clamp(Math.min(w,480)/390,.72,1.12);
 const width=Math.min(w*.28,spec.width*scale),height=width*spec.sh/spec.sw;
 const x=w*(node.x+node.vx*age),y=frame.boardBase+(frame.offset-worldHeight(node.alt,h))*spec.depth+Math.sin(age*1.8+node.phase)*Math.min(4,h*.006);
 return {x:x-width/2,y:y-height/2,w:width,h:height,sx:(spec.cell%3)*192+Math.floor((192-spec.sw)/2),sy:Math.floor(spec.cell/3)*192+Math.floor((192-spec.sh)/2),sw:spec.sw,sh:spec.sh,flip:node.flip,bit:spec.bit,alpha:spec.depth<.90?.88:1};
}
function skyObjectVisible(p,w,h,top=0){
 if(!p||p.w<=0||p.h<=0)return false;
 const ix=Math.max(0,Math.min(w,p.x+p.w)-Math.max(0,p.x)),iy=Math.max(0,Math.min(h,p.y+p.h)-Math.max(top,p.y));
 return ix*iy>=p.w*p.h*.65;
}
function trackSkyEncounter(run,frame,w,h,now,dt,top=0,known=0){
 const node=run.node;if(!node)return 0;const p=skyObjectPose(node,frame,w,h,now);
 if(!p||run.seenMask&p.bit)return 0;
 if(!skyObjectVisible(p,w,h,top)){run.seenMs=0;return 0}
 run.seenMs+=Math.max(0,Math.min(50,dt*1000));if(run.seenMs<160)return 0;
 run.seenMask|=p.bit;const fresh=p.bit&~known;run.newMask|=fresh;return fresh;
}
// v0.8.5: visual-only run theme and actual altitude crossing.
const DAY_THEMES=Object.freeze(['day','sunset','night']);
function chooseDayTheme(roll){return roll<.60?'day':roll<.85?'sunset':'night'}
function themeTint(theme,alt){const fade=1-clamp((Math.max(0,alt)-12000)/58000,0,1);
 return {color:theme==='sunset'?'#ed9868':theme==='night'?'#192d68':'#000000',alpha:(theme==='sunset'?.22:theme==='night'?.40:0)*fade};
}
function makeRecordRun(best){return {target:Number.isFinite(best)?clamp(best,0,MAX_HEIGHT):0,crossed:false,at:-10000}}
function trackRecord(run,meters,now){
 if(run.crossed||run.target<=0||run.target>=MAX_HEIGHT||meters<=run.target)return false;
 run.crossed=true;run.at=now;return true;
}
function recordFlagPose(run,frame,w,h,top=0){
 if(!run||run.crossed||run.target<=0||run.target>=MAX_HEIGHT)return null;
 const y=frame.boardBase+frame.offset-worldHeight(run.target,h);
 if(y<top+26||y>h-16)return null;
 return {x:w*.5,y,width:Math.min(w*.34,126)};
}
function flightGhosts(g,frame,h,scale,reduced=false){
 if(reduced||!g.superJump||frame.u<=.035||frame.u>=.94||scale<=0)return [];
 const duration=flightFor(g),poses=[];
 for(let i=3;i>=1;i--){const elapsed=g.elapsed-i*.038;if(elapsed<0)continue;
 const u=clamp(elapsed/duration,0,1),lift=worldHeight(g.height*4*u*(1-u),h),dy=frame.lift-lift;
 if(Math.abs(dy)<2)continue;
 poses.push({u,dy:clamp(dy,-104*scale*1.6,104*scale*1.6),alpha:(4-i)*.10});
 }
 return poses;
}
// v0.9.0: persistent discovery collection and lifetime challenges.
const CHALLENGES=Object.freeze([
 ['height100','첫 구름을 향해', 'height',100,20],['height1000','하늘 여행자','height',1000,50],['height10000','구름 너머','height',10000,100],['height100000','우주 정복','height',100000,250],
 ['combo5','리듬을 타자','combo',5,20],['combo15','콤보 장인','combo',15,60],['combo30','널뛰기 달인','combo',30,150],
 ['seen1','첫 만남','seen',1,15],['seen5','하늘 탐험가','seen',5,80],['seen9','하늘 도감 완성','seen',9,200],
 // Append only: the first ten persisted claim bits are immutable.
 ['height1m','지구 궤도 여행자','height',1e6,100],['height1b','달 너머 탐험가','height',1e9,150],['height1t','태양계 탐험가','height',1e12,200],['heightmax','별의 끝에 서다','height',MAX_HEIGHT,250],
 ['combo50','리듬의 전설','combo',50,80],['combo100','멈출 수 없는 점프','combo',100,150],
 ['score10k','점수 사냥꾼','score',10000,60],['score50k','아케이드 챔피언','score',50000,120],
 ['clear1','블랙홀 정복자','clear',1,150],['clear5','우주 베테랑','clear',5,300]
].map(([id,name,kind,target,reward],i)=>Object.freeze({id,name,kind,target,reward,bit:1<<i})));
const CHALLENGE_MASK=(1<<CHALLENGES.length)-1;
function seenCount(mask){return SKY_OBJECTS.reduce((n,o)=>n+Number(Boolean(mask&o.bit)),0)}
function challengeProgress(data,c){
 const value=c.kind==='height'?Math.max(0,Number(data.actualBest)||0):c.kind==='combo'?safeScore(data.bestCombo):c.kind==='score'?safeScore(data.bestScore):c.kind==='clear'?safeScore(data.clearCount):seenCount(data.skySeen);
 return Math.min(c.target,value);
}
function claimChallenge(data,id){
 const c=CHALLENGES.find(x=>x.id===id);if(!c||data.claimedChallenges&c.bit||challengeProgress(data,c)<c.target)return 0;
 data.claimedChallenges=(data.claimedChallenges|c.bit)&CHALLENGE_MASK;
 data.coins+=c.reward;return c.reward;
}
function claimableCount(data){return CHALLENGES.filter(c=>!(data.claimedChallenges&c.bit)&&challengeProgress(data,c)>=c.target).length}
// Character mastery: each selected teammate earns the team's completed successful landings.
const MASTERY_TIERS=Object.freeze([0,100,500,1500]);
const MASTERY_TITLES=Object.freeze([
 ['새내기','응원봉 입문','불꽃 덕질왕','전설의 빨간 오타쿠'],
 ['새내기','패드 입문','리듬 고수','전설의 파란 오타쿠'],
 ['새내기','동네 고수','전자상가 달인','전설의 용팔이'],
 ['새내기','팬클럽 신입','응원 장인','최애의 전설'],
 ['새내기','결재 담당','부장님 포스','전설의 김부장'],
 ['새내기','열공 학생','공중 수석','널뛰기 만점왕'],
 ['새내기','배달 신입','요구르트 달인','전설의 배달왕'],
 ['새내기','치킨 견습','바삭한 장인','우주 치킨왕'],
 ['새내기','배송 신입','특급 배송','은하 배송왕'],
 ['새내기','헬스 입문','근육 장인','우주 근육왕'],
 ['새내기','PC방 신입','게임 장인','전설의 알바왕'],
 ['새내기','훈련병','널뛰기 교관','전설의 예비군']
].map(Object.freeze));
function masteryState(saved){return CHAR_NAMES.map((_,i)=>Math.min(MASTERY_TIERS.at(-1),safeScore(Array.isArray(saved)?saved[i]:0)))}
function masteryRank(n){let r=0;for(let i=1;i<MASTERY_TIERS.length;i++)if(safeScore(n)>=MASTERY_TIERS[i])r=i;return r}
function masteryEntry(data,id){
 const valid=Number.isInteger(id)&&id>=0&&id<CHAR_NAMES.length;if(!valid)return null;
 const n=masteryState(data.mastery)[id],rank=masteryRank(n);
 return {id,name:CHAR_NAMES[id],n,rank,title:MASTERY_TITLES[id][rank],next:MASTERY_TIERS[rank+1]||MASTERY_TIERS.at(-1)};
}
// Prefer a nearby title on the selected team; once both are complete,
// suggest another unfinished character. No mutation, rewards or stat effects.
function nextMasteryGoal(data,team){
 if(teamIndex(team)<0)return null;
 const entries=CHAR_NAMES.map((_,id)=>masteryEntry(data,id)).filter(e=>e.rank<MASTERY_TIERS.length-1);
 const ordered=entries.sort((a,b)=>Number(!team.includes(a.id))-Number(!team.includes(b.id))||(a.next-a.n)-(b.next-b.n)||a.id-b.id);
 const e=ordered[0];return e?{...e,remaining:e.next-e.n,nextTitle:MASTERY_TITLES[e.id][e.rank+1],inTeam:team.includes(e.id)}:null;
}
function recordMastery(data,g,team){
 if(!g.done||!g.settled||g.masteryRecorded||g.practiceGate!==null||g.continued||teamIndex(team)<0)return [];
 g.masteryRecorded=true;data.mastery=masteryState(data.mastery);const unlocked=[];
 for(const id of team){const before=masteryRank(data.mastery[id]);data.mastery[id]=Math.min(MASTERY_TIERS.at(-1),data.mastery[id]+safeScore(g.jumps));const after=masteryRank(data.mastery[id]);for(let r=before+1;r<=after;r++)unlocked.push({id,rank:r,title:MASTERY_TITLES[id][r]})}
 return unlocked;
}
// Stable catalog IDs are independent of character/team IDs. Publish only reviewed 48-frame atlases.
const COSTUME_ASSETS=Object.freeze({'chicken-gold':'costume-chicken-gold.png','courier-galaxy':'costume-courier-galaxy.png','gym-god':'costume-gym-god.png','pc-master':'costume-pc-master.png','reserve-space':'costume-reserve-space.png','pc-chef':'costume-pc-chef.png','yogurt-space':'costume-yogurt-space.png','fan-star':'costume-fan-star.png','student-research':'costume-student-research.png','red-demon':'costume-red-demon.png','blue-god':'costume-blue-god.png','vendor-emperor':'costume-vendor-emperor.png','boss-gold':'costume-boss-gold.png','reserve-trainer':'costume-reserve-trainer.png','gym-hero':'costume-gym-hero.png','courier-ninja':'costume-courier-ninja.png','chicken-knight':'costume-chicken-knight.png','vendor-robot':'costume-vendor-robot.png','blue-cyber':'costume-blue-cyber.png','red-hero':'costume-red-hero.png','student-wizard':'costume-student-wizard.png','fan-manager':'costume-fan-manager.png','yogurt-agent':'costume-yogurt-agent.png','boss-hero':'costume-boss-hero.png','boss-vacation':'costume-boss-vacation.png','yogurt-market':'costume-yogurt-market.png','fan-concert':'costume-fan-concert.png','student-sports':'costume-student-sports.png','red-festival':'costume-red-festival.png','blue-pro':'costume-blue-pro.png','reserve-leave':'costume-reserve-leave.png','pc-night':'costume-pc-night.png','gym-builder':'costume-gym-builder.png','courier-express':'costume-courier-express.png','chicken-mascot':'costume-chicken-mascot.png','vendor-repair':'costume-vendor-repair.png'});
function drillTrainer(variant){
 return variant===11&&activeCostumeArt.get(11)?.id==='reserve-trainer';
}
function onLeave(variant){
 return variant===11&&activeCostumeArt.get(11)?.id==='reserve-leave';
}
function pcChef(variant){
 return variant===10&&activeCostumeArt.get(10)?.id==='pc-chef';
}
function nightShift(variant){
 return variant===10&&activeCostumeArt.get(10)?.id==='pc-night';
}
function gymHero(variant){
 return variant===9&&activeCostumeArt.get(9)?.id==='gym-hero';
}
function gymBuilder(variant){
 return variant===9&&activeCostumeArt.get(9)?.id==='gym-builder';
}
function ninjaCourier(variant){
 return variant===8&&activeCostumeArt.get(8)?.id==='courier-ninja';
}
function expressCourier(variant){
 return variant===8&&activeCostumeArt.get(8)?.id==='courier-express';
}
function chickenKnight(variant){
 return variant===7&&activeCostumeArt.get(7)?.id==='chicken-knight';
}
function chickenMascot(variant){
 return variant===7&&activeCostumeArt.get(7)?.id==='chicken-mascot';
}
function robotVendor(variant){
 return variant===2&&activeCostumeArt.get(2)?.id==='vendor-robot';
}
function repairVendor(variant){
 return variant===2&&activeCostumeArt.get(2)?.id==='vendor-repair';
}
function blueCyber(variant){
 return variant===1&&activeCostumeArt.get(1)?.id==='blue-cyber';
}
function proGamer(variant){
 return variant===1&&activeCostumeArt.get(1)?.id==='blue-pro';
}
function redHero(variant){
 return variant===0&&activeCostumeArt.get(0)?.id==='red-hero';
}
function festivalRed(variant){
 return variant===0&&activeCostumeArt.get(0)?.id==='red-festival';
}
function studyWizard(variant){
 return variant===5&&activeCostumeArt.get(5)?.id==='student-wizard';
}
function sportsStudent(variant){
 return variant===5&&activeCostumeArt.get(5)?.id==='student-sports';
}
function fanManager(variant){
 return variant===3&&activeCostumeArt.get(3)?.id==='fan-manager';
}
function concertFan(variant){
 return variant===3&&activeCostumeArt.get(3)?.id==='fan-concert';
}
function yogurtAgent(variant){
 return variant===6&&activeCostumeArt.get(6)?.id==='yogurt-agent';
}
function marketVendor(variant){
 return variant===6&&activeCostumeArt.get(6)?.id==='yogurt-market';
}
function spaceYogurt(variant){
 return variant===6&&activeCostumeArt.get(6)?.id==='yogurt-space';
}
function worldStar(variant){
 return variant===3&&activeCostumeArt.get(3)?.id==='fan-star';
}
function researchStudent(variant){
 return variant===5&&activeCostumeArt.get(5)?.id==='student-research';
}
function redDemon(variant){
 return variant===0&&activeCostumeArt.get(0)?.id==='red-demon';
}
function blueGod(variant){
 return variant===1&&activeCostumeArt.get(1)?.id==='blue-god';
}
function vendorEmperor(variant){
 return variant===2&&activeCostumeArt.get(2)?.id==='vendor-emperor';
}
function goldBoss(variant){
 return variant===4&&activeCostumeArt.get(4)?.id==='boss-gold';
}
function heroBoss(variant){
 return variant===4&&activeCostumeArt.get(4)?.id==='boss-hero';
}
function vacationBoss(variant){
 return variant===4&&activeCostumeArt.get(4)?.id==='boss-vacation';
}
const COSTUME_ROWS=Object.freeze([
 ['red','festival','축제 덕후','hero','열혈 용사','demon','불꽃 마왕'],
 ['blue','pro','프로게이머','cyber','사이버 전사','god','게임의 신'],
 ['vendor','repair','수리 기사','robot','로봇 엔지니어','emperor','전자상가 황제'],
 ['fan','concert','콘서트 패션','manager','아이돌 매니저','star','월드스타'],
 ['boss','vacation','휴가 나온 김부장','hero','슈퍼 김부장','gold','황금 회장님'],
 ['student','sports','체육복','wizard','공부 마법사','research','우주 수석 연구원'],
 ['yogurt','market','전통시장 상인','agent','특급 배달 요원','space','우주 요구르트 배달왕'],
 ['chicken','mascot','치킨 인형탈','knight','치킨 기사단장','gold','황금 치킨왕'],
 ['courier','express','특급 배송복','ninja','닌자 택배 기사','galaxy','은하 배송왕'],
 ['gym','builder','보디빌더','hero','근육 히어로','god','근육의 신'],
 ['pc','night','야간 근무복','chef','PC방 셰프','master','게임 마스터'],
 ['reserve','leave','휴가 복장','trainer','특급 교관','space','우주 사령관']
].map(Object.freeze));
const COSTUMES=Object.freeze(COSTUME_ROWS.flatMap((row,character)=>[0,1,2,3].map(tier=>{
 const id=row[0]+'-'+(tier?row[tier*2-1]:'default');
 return Object.freeze({id,character,tier,name:tier?row[tier*2]:CHAR_NAMES[character]+' 기본복',cost:[0,800,2500,6000][tier],required:[0,0,100,1500][tier],asset:tier?COSTUME_ASSETS[id]||'':''});
})));
function costumeState(saved,catalog=COSTUMES){
 const owned=[...new Set(Array.isArray(saved?.costumeOwned)?saved.costumeOwned.filter(id=>catalog.some(c=>c.tier&&c.id===id)):[])],equip={};
 for(const c of catalog)if(c.tier&&c.asset&&owned.includes(c.id)&&saved?.costumeEquipped?.[c.character]===c.id)equip[c.character]=c.id;
 return {costumeOwned:owned,costumeEquipped:equip};
}
function costumeStatus(d,c,ready=false){
 if(!c)return 'invalid';
 if(!c.tier)return d.costumeEquipped?.[c.character]?'equip':'equipped';
 if(!c.asset)return 'planned';if(!ready)return 'unavailable';
 if(d.costumeOwned?.includes(c.id))return d.costumeEquipped?.[c.character]===c.id?'equipped':'equip';
 if(safeScore(d.mastery?.[c.character])<c.required)return 'locked';
 return Number.isSafeInteger(d.coins)&&d.coins>=c.cost?'buy':'poor';
}
// Read-only savings goals: exclude default, unpublished, owned and mastery-locked outfits.
function costumeSavings(d,c){
 if(!c?.tier||!c.asset||!Number.isSafeInteger(c.cost)||c.cost<=0||d.costumeOwned?.includes(c.id)||safeScore(d.mastery?.[c.character])<c.required)return null;
 const saved=Math.min(safeScore(d.coins),c.cost);
 return {id:c.id,name:c.name,cost:c.cost,saved,remaining:c.cost-saved,percent:Math.floor(saved/c.cost*100)};
}
function nextCostumeGoal(d,catalog=COSTUMES){
 return catalog.map(c=>costumeSavings(d,c)).filter(Boolean).sort((a,b)=>a.remaining-b.remaining||a.cost-b.cost||a.id.localeCompare(b.id))[0]||null;
}
function costumeAction(d,id,ready=false,catalog=COSTUMES){
 const c=catalog.find(x=>x.id===id),status=costumeStatus(d,c,ready);
 if(status!=='buy'&&status!=='equip')return status;
 if(status==='buy'){d.coins-=c.cost;d.costumeOwned.push(id)}
 if(c.tier)d.costumeEquipped[c.character]=id;else delete d.costumeEquipped[c.character];
 return status==='buy'?'bought':'equipped';
}
function loadCostumeImage(c){
 if(!c?.asset||!/^costume-[a-z0-9-]+\.png$/.test(c.asset)||typeof Image==='undefined')return Promise.resolve(null);
 return new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im.naturalWidth===1536&&im.naturalHeight===1152?im:null);im.onerror=()=>resolve(null);im.src=c.asset});
}
// At most the selected team's two optional atlases are retained. Old async loads cannot overwrite a newer team.
let costumeEpoch=0;
const activeCostumeArt=new Map();
async function syncCostumeArt(d,team){
 const epoch=++costumeEpoch,items=team.map(id=>COSTUMES.find(c=>c.id===d.costumeEquipped?.[id]&&c.character===id&&c.asset)).filter(Boolean);
 for(const id of activeCostumeArt.keys())if(!items.some(c=>c.character===id&&c.id===activeCostumeArt.get(id).id))activeCostumeArt.delete(id);
 const pending=items.filter(c=>!activeCostumeArt.has(c.character));const loaded=await Promise.all(pending.map(loadCostumeImage));
 if(epoch!==costumeEpoch)return;
 for(let i=0;i<pending.length;i++)if(loaded[i])activeCostumeArt.set(pending[i].character,{id:pending[i].id,image:loaded[i]});
}
function collectionEntry(mask,o){return {known:Boolean(mask&o.bit),name:mask&o.bit?o.name:'미발견',tier:o.tier,min:o.min,max:o.max,cell:o.cell}}
function loadArt(){if(typeof Image==='undefined')return Promise.resolve(false);const load=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error(src));im.src=src});return Promise.all([load('anim-red-renewal.png'),load('anim-blue-renewal.png'),load('anim-guest-v071.png'),load('rooftop-v040.png'),load('sky-v060.png'),load('clouds-v070.png'),load('sky-objects-v083.png'),load('anim-fangirl-renewal.png'),load('anim-boss-renewal.png'),load('anim-student-renewal.png'),load('anim-yogurt-v120.png'),load('anim-chicken-v120.png'),load('anim-courier-v120.png'),load('anim-gym-renewal.png'),load('anim-pc-renewal.png'),load('anim-reserve-renewal.png'),load('alternate-gags-2.png').catch(()=>null),load('alternate-gags.png').catch(()=>null),load('jump-costumes.png').catch(()=>null),load('outfit-gags.png').catch(()=>null),load('body-gags.png').catch(()=>null),load('jump-props.png').catch(()=>null),load('neighborhood-lot-v200.webp').catch(()=>null),Promise.all(['stratosphere-v200.webp','earth-orbit-v200.webp','deep-nebula-v200.webp'].map(src=>load(src).catch(()=>null)))]).then(([red,blue,guest,roof,sky,clouds,objects,fangirl,boss,student,...neighborhood])=>{const scenes=neighborhood.pop();art.scenery=Object.fromEntries(['strato','orbit','nebula'].map((key,i)=>[key,scenes[i]&&scenes[i].naturalWidth===512&&scenes[i].naturalHeight===1024?scenes[i]:null]));const ground=neighborhood.pop(),props=neighborhood.pop(),gags=neighborhood.pop(),outfits=neighborhood.pop(),extras=neighborhood.pop(),alternateGags=neighborhood.pop(),second=neighborhood.pop();art.alternateGags2=second?.naturalWidth===640&&second.naturalHeight===640?second:null;art.alternateGags=alternateGags?.naturalWidth===640&&alternateGags.naturalHeight===3840?alternateGags:null;art.jumpCostumes=extras?.naturalWidth===512&&extras.naturalHeight===2816?extras:null;art.outfitGags=outfits?.naturalWidth===640&&outfits.naturalHeight===2080?outfits:null;art.bodyGags=gags?.naturalWidth===768&&gags.naturalHeight===2496?gags:null;art.jumpProps=props?.naturalWidth===512&&props.naturalHeight===384?props:null;art.ground=ground&&ground.naturalWidth===960&&ground.naturalHeight===1280?ground:null;for(const a of [red,blue,guest,fangirl,boss,student,...neighborhood])if(a.naturalWidth!==1536||a.naturalHeight!==1152)throw Error('atlas size');art.atlas=[red,blue,guest,fangirl,boss,student,...neighborhood];art.roof=roof;if(sky.naturalWidth!==960||sky.naturalHeight!==854||clouds.naturalWidth!==768||clouds.naturalHeight!==512)throw Error('world atlas size');if(objects.naturalWidth!==576||objects.naturalHeight!==576)throw Error('sky object atlas size');art.objects=objects;art.sky=sky;art.clouds=clouds;art.ready=true;return true}).catch(()=>false)}
// Bottom edges of the shipped idle/prep cells in 192px source coordinates.
// Only the board scene uses these anchors. Other poses keep their authored lift.
const STANCE_BOTTOM={
 0:[182,182,182,182,182,182,183,182,184,184],
 1:[182,182,182,182,182,182,181,181,181,182],
 5:[184,184,184,184,184,184,184,184,184,184]
};
function stanceOffset(variant,frame,scale){
 const bottom=STANCE_BOTTOM[variant]?.[frame];
 return bottom&&(!activeCostumeArt.has(variant)||sportsStudent(variant)||festivalRed(variant)||proGamer(variant))?(186-bottom)*104*scale/192:0;
}
function cheerLift(anim){
 const {flying,demo,quiet,last,combo,age}=anim;
 if(flying||demo||quiet||last!=='perfect'||combo<=0||combo%5!==0||age<480||age>=940)return 0;
 return Math.sin((age-480)/460*Math.PI)*8;
}
// Chalk marks in cell coordinates. Keep them readable when the actor faces left.
const RESEARCH_CHALK=[
 [[103,55,17,27],[136,56,19,28],[117,86,18,25]],
 [[75,56,18,26],[103,52,24,38],[141,61,17,26],[124,79,17,24],[116,105,14,21],[141,103,17,24]],
 [[34,46,21,33],[57,55,15,22],[74,45,20,32],[101,46,22,30],[138,46,19,27],
  [31,81,16,24],[123,65,15,25],[106,77,16,21],[142,78,21,26],[30,108,14,21],[122,102,18,25],[144,108,18,25]]
];
function sprite(q,x,y,scale,color,pose='stand',flip=false,variant=flip?1:0,frame=null,smooth=true,body=null){if(!art.ready)return;const id=Number.isInteger(frame)?clamp(frame,0,47):clipFrame(({stand:'idle',fly:'rise',fall:'fall',squash:'land'})[pose]||'idle',0,false,variant),side=Number.isInteger(variant)&&variant>=0&&variant<CHAR_NAMES.length?variant:0,w=104*scale,h=104*scale;q.save();q.translate(Math.round(x),Math.round(y));if(flip)q.scale(-1,1);if(body)q.scale(body.sx,body.sy);q.imageSmoothingEnabled=smooth;const costume=activeCostumeArt.get(side)?.image,skin=costume||side>=2?0:SKINS.findIndex(s=>s.c[side]===color);if(skin>0)q.filter='hue-rotate('+[0,45,115,200][skin]+'deg)';
// Restore the toque silhouette behind the noodle-climbing frames.
if(costume&&pcChef(side)&&id>=20&&id<=25){
 const [left,top,width]=[[62,27,20],[61,28,26],[52,25,38],[49,25,48],[49,26,48],[54,26,39]][id-20];
 q.save();
 q.scale(w/192,h/192);
 q.translate(left-96,top-186);
 q.beginPath();
 q.moveTo(0,1);
 q.bezierCurveTo(width*.12,-width*.23,width*.31,-width*.22,width*.43,-width*.17);
 q.bezierCurveTo(width*.62,-width*.35,width*.94,-width*.25,width,1);
 q.lineTo(width-3,5);
 q.lineTo(3,5);
 q.fillStyle='#fff9fa';
 q.fill();
 q.strokeStyle='#332735';
 q.lineWidth=1.8;
 q.stroke();
 q.restore();
}
q.drawImage(costume||art.atlas[side],(id%8)*192,Math.floor(id/8)*192,192,192,-w/2,-h+6/192*h,w,h);
if(flip&&id>=45&&researchStudent(side)){
 q.scale(-w/192,h/192);
 for(const [cx,cy,cw,ch] of RESEARCH_CHALK[id-45]){
  q.drawImage(costume,(id%8)*192+cx,5*192+cy,cw,ch,96-cx-cw,cy-186,cw,ch);
 }
}
q.restore()}
// Continuous arcade world coordinates: one vertical axis for all scenery and both jump directions.
function worldHeight(m,h){return h*.8*Math.log2(1+Math.max(0,m)/18)}
function worldAltitude(y,h){return 18*Math.expm1(Math.max(0,y)/Math.max(1,h)*Math.LN2/.8)}
// Stable camera target accounts for the measured HUD, entire sprite and board motion.
function playSceneLayout(h,w,hudBottom,controlsTop=h){
 const originalScale=Math.min(1.23,Math.max(.54,(w-12)/220),Math.max(.54,h/420));
 const boardBase=Math.min(h*.79,controlsTop-32),hudSafe=hudBottom+8,deckMargin=44;
 const available=Math.max(0,boardBase-hudSafe-deckMargin),travel=Math.min(48,h*.07,available*.22);
 const scale=Math.min(originalScale,Math.max(0,(available-travel)/104));
 // Leave room for the PERFECT overlay when possible without squeezing the player.
 const judgmentReserve=clamp(available-104*scale-Math.max(48,h*.12),0,86);
 const safeTop=hudSafe+judgmentReserve,headRoom=Math.min(boardBase,Math.max(h*.38,safeTop+104*scale+deckMargin));
 return {scale,boardBase,headRoom,safeTop,hudSafe,judgmentReserve};
}
function cameraFrame(height,elapsed,h,w,demo=false,layout=null,duration=flight(height)){
 const u=demo?.5:clamp(elapsed/duration,0,1),arc=4*u*(1-u),meters=demo?0:height*arc;
 const lift=demo?h*.075:worldHeight(meters,h),boardBase=!demo&&layout?layout.boardBase:h*.79,headRoom=!demo&&layout?layout.headRoom:h*.38;
 const offset=demo?0:Math.max(lift*.18,lift-(boardBase-headRoom));
 return {u,arc,meters,lift,offset,boardY:boardBase+offset,boardBase,zone:worldFor(meters),width:w};
}
function mixColor(a,b,t){return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')}
function skyColor(m){const stops=[[0,'#3379df'],[80,'#4298ed'],[400,'#439cee'],[2000,'#398de6'],[6000,'#2476cc'],[12000,'#2458a4'],[25000,'#233873'],[50000,'#18234d'],[100000,'#101439'],[150000,'#080e29'],[400000,'#080d22'],[384400000,'#100f2a'],[1e11,'#20102d'],[1e12,'#0d0c23'],[MAX_HEIGHT,'#07040e']];for(let i=1;i<stops.length;i++)if(m<=stops[i][0])return mixColor(stops[i-1][1],stops[i][1],clamp((m-stops[i-1][0])/(stops[i][0]-stops[i-1][0]),0,1));return stops.at(-1)[1]}

// Daily missions: local calendar, monotonic saved day, no new server or trusted clock.
// Only finalized runs can count, and daily wallet bonuses are separate from ad-doubleable run coins.
const DAILY_POOLS=Object.freeze([
 [{id:'perfect',name:'가볍게 몸풀기',desc:'PERFECT 누적 20회',target:20,reward:30},{id:'super',name:'슈퍼 점프!',desc:'슈퍼 점프 누적 3회',target:3,reward:30},{id:'coins',name:'동전 모으기',desc:'게임 보상 코인 누적 100개',target:100,reward:30}],
 [{id:'combo',name:'오늘은 내가 에이스',desc:'한 판에서 15콤보 달성',target:15,reward:60},{id:'events',name:'돌발 미션 해결사',desc:'돌발 미션 누적 2회 성공',target:2,reward:60},{id:'gates',name:'관문 돌파',desc:'돌파 미션 누적 2회 통과',target:2,reward:60}],
 [{id:'height',name:'우주를 향해서',desc:'한 판에서 10km 도달',target:10000,reward:100},{id:'streak',name:'완벽한 리듬',desc:'한 판에서 20연속 PERFECT',target:20,reward:100},{id:'flawless',name:'무결점 비행',desc:'생명 손실 없이 우주 진입',target:100000,reward:100}]
].map(pool=>Object.freeze(pool.map(Object.freeze))));
const DAILY_PAIRS=Object.freeze([[7,9,'치킨은 단백질이다!'],[0,10,'게임은 밤새는 거야!'],[2,8,'오늘도 배송 완료!'],[4,5,'결재보다 시험이 먼저!'],[3,1,'최애와 함께!'],[6,11,'요구르트 보급 작전!']].map(Object.freeze));
// Append only: preserve historical base/pair indices and their paid bits.
const DAILY_BONUS_POOL=Object.freeze([
 {id:'landings',name:'끈기의 널뛰기',desc:'성공 착지 누적 100회',target:100,reward:80,bonus:true},
 {id:'record',name:'기록 갱신왕',desc:'이어하기 없이 기존 최고 점수 갱신',target:1,reward:120,bonus:true},
 {id:'clear',name:'블랙홀 정복',desc:'이어하기 없이 최종 클리어',target:1,reward:150,bonus:true}
].map(Object.freeze));
// Append a daily starter goal after all legacy slots. No streak or record required.
const DAILY_STARTER=Object.freeze({id:'starter',name:'오늘도 한 걸음',desc:'성공 착지 누적 15회 (GOOD 포함)',target:15,reward:20,starter:true});
const DAILY_CLEAR_BONUS=50;
function dailyKey(date=new Date()){
 const y=date.getFullYear(),m=date.getMonth()+1,d=date.getDate();
 return Number.isFinite(y)&&y>=1970&&y<=9999?String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'):'';
}
function dailyOrdinal(key){
 if(typeof key!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(key))return null;
 const date=new Date(key+'T00:00:00.000Z');const n=date.getTime();
 return Number.isFinite(n)&&date.toISOString().slice(0,10)===key&&key>='1970-01-01'?Math.floor(n/86400000):null;
}
function dailyMissions(key){
 const day=dailyOrdinal(key);if(day===null)return [];
 const tasks=DAILY_POOLS.map((pool,i)=>pool[gateMix((day+Math.imul(i+1,0x9e3779b9))>>>0)%pool.length]);
 if(day%3===0){const pair=DAILY_PAIRS[gateMix(Math.floor(day/3))%DAILY_PAIRS.length];tasks.push({id:'pair',name:pair[2],desc:CHAR_NAMES[pair[0]]+' + '+CHAR_NAMES[pair[1]]+' · 15콤보',target:15,reward:150,pair:pair.slice(0,2)})}
 tasks.push(DAILY_BONUS_POOL[gateMix((day^0x4b1d3a77)>>>0)%DAILY_BONUS_POOL.length]);
 tasks.push(DAILY_STARTER);
 return tasks;
}
function dailyState(saved,key){
 const requested=dailyOrdinal(key)!==null?key:'1970-01-01',old=saved&&dailyOrdinal(saved.day)!==null?saved.day:'';
 const day=old>requested?old:requested,keep=old===day,tasks=dailyMissions(day);
 return {day,progress:tasks.map((m,i)=>keep?Math.min(m.target,safeScore(saved.progress?.[i])):0),paid:keep&&Number.isInteger(saved.paid)?saved.paid&((1<<tasks.length)-1):0,allPaid:keep&&saved.allPaid===true};
}
function syncDaily(data,key){
 const next=dailyState(data.daily,key);const changed=JSON.stringify(next)!==JSON.stringify(data.daily);if(changed)data.daily=next;
 return changed;
}
// Read-only recommendation: never credit progress or change the daily schedule.
function nextDailyGoal(day,key,team){
 if(!day||day.day!==key||dailyOrdinal(key)===null)return null;
 const pair=Array.isArray(team)?team:[],tasks=dailyMissions(day.day);
 const candidates=tasks.map((m,i)=>({m,i,n:Math.min(m.target,safeScore(day.progress?.[i]))}))
  .filter(({m,i,n})=>!(day.paid&(1<<i))&&n<m.target&&(!m.pair||m.pair.every(id=>pair.includes(id))));
 candidates.sort((a,b)=>Number(!!b.m.starter)-Number(!!a.m.starter)||(1-a.n/a.m.target)-(1-b.n/b.m.target)||Number(!!a.m.bonus)-Number(!!b.m.bonus)||a.i-b.i);
 const c=candidates[0];return c?{name:c.m.name,desc:c.m.desc,id:c.m.id,progress:c.n,target:c.m.target,reward:c.m.reward}:null;
}
function dailyRecord(data,g,peak,team,key,priorBest=0){
 syncDaily(data,key);
 const day=data.daily;if(!g.settled||g.dailyRecorded||g.practiceGate!==null||key!==day.day)return 0;
 g.dailyRecorded=true;
 const tasks=dailyMissions(day.day);let reward=0;
 const pair=Array.isArray(team)?team:[];
 for(const [i,m] of tasks.entries()){
  let value=0,cumulative=true;
  switch(m.id){
   case 'perfect':value=g.perfectCount;break;case 'super':value=g.superCount;break;case 'coins':value=g.coins;break;case 'events':value=g.eventWins;break;case 'gates':value=g.gateIndex;break;
   case 'combo':value=g.maxCombo;cumulative=false;break;case 'height':value=g.continued?0:Math.floor(peak);cumulative=false;break;
   case 'streak':value=g.continued?0:g.maxPerfectStreak;cumulative=false;break;case 'flawless':value=g.continued?0:Math.floor(g.flawlessPeak);cumulative=false;break;
   case 'pair':value=m.pair.every(id=>pair.includes(id))?g.maxCombo:0;cumulative=false;break;
   case 'starter':case 'landings':value=g.jumps;break;
   case 'record':value=!g.continued&&safeScore(priorBest)>0&&g.score>priorBest?1:0;cumulative=false;break;
   case 'clear':value=!g.continued&&g.cleared?1:0;cumulative=false;break;
  }
  const n=safeScore(value);day.progress[i]=Math.min(m.target,cumulative?day.progress[i]+n:Math.max(day.progress[i],n));
  const bit=1<<i;if(day.progress[i]>=m.target&&!(day.paid&bit)){day.paid|=bit;reward+=m.reward}
 }
 if(!day.allPaid&&(day.paid&7)===7){day.allPaid=true;reward+=DAILY_CLEAR_BONUS}
 data.coins+=reward;return reward;
}
