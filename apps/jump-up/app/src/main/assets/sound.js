'use strict';
// Original instrument-inspired arcade arrangements and cartoon Foley synthesis. Offline; no recorded samples or speech.
// Four contrasting 32-step phrases per theme, with evolving harmony and instrumentation.
const MUSIC_PATTERNS=Object.freeze({
 home:{"beat":0.24,"lead":[67,71,74,71,69,67,64,0,65,69,72,76,74,72,69,0,67,71,74,79,76,74,71,0,69,65,67,71,72,67,64,0,72,76,79,76,74,72,69,0,71,74,79,81,79,74,71,0,69,72,76,79,77,76,72,0,74,71,67,71,72,0,67,0,76,74,72,69,72,74,76,0,77,76,72,69,65,69,72,0,74,76,79,76,74,71,67,0,69,71,72,74,76,0,72,0,79,76,72,76,81,79,76,0,77,74,71,74,79,77,74,0,76,72,69,72,77,76,74,0,71,74,67,71,72,0,0,0],"bass":[48,48,53,53,55,55,53,55,48,48,55,55,53,53,55,48,48,45,53,53,55,55,50,55,48,45,50,55,45,53,55,48],"minor":[false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,true,false,false,false,false,true,false,false,true,true,false,true,false,false,false]},
 play:{"beat":0.17,"lead":[72,0,76,79,74,77,76,0,69,72,76,81,79,76,72,0,74,77,81,77,76,79,83,79,77,74,72,76,71,74,67,0,79,76,72,76,81,77,74,77,84,81,77,81,79,76,72,76,81,79,76,79,83,79,74,79,84,79,76,72,74,71,67,0,76,79,84,79,81,77,74,77,79,83,86,83,84,79,76,79,81,84,88,84,83,79,76,79,77,81,74,77,79,76,74,0,72,76,79,84,81,79,76,72,74,77,81,86,84,81,77,74,76,79,83,86,84,83,79,76,77,74,72,74,76,79,72,0],"bass":[48,48,45,45,50,50,55,55,48,50,53,48,45,55,48,55,48,50,55,48,45,52,50,55,48,45,50,50,52,48,53,55],"minor":[false,false,true,true,true,true,false,false,false,true,false,false,true,false,false,false,false,true,false,false,true,true,true,false,false,true,true,true,true,false,false,false]},
 space:{"beat":0.25,"lead":[76,0,83,0,81,0,79,0,74,0,81,0,79,0,76,0,72,0,79,0,77,0,76,0,74,0,78,0,83,0,79,0,81,0,84,0,83,0,79,0,77,0,84,0,81,0,76,0,79,0,83,0,81,0,77,0,76,0,79,0,74,0,71,0,81,0,84,0,88,0,84,0,79,0,83,0,86,0,83,0,76,0,79,0,84,0,79,0,74,0,77,0,81,0,77,0,83,0,86,0,88,0,86,0,81,0,84,0,88,0,84,0,79,0,84,0,81,0,79,0,74,0,77,0,76,0,72,0],"bass":[45,45,47,47,48,48,43,43,45,45,50,50,48,48,43,43,45,45,47,47,48,48,50,50,43,43,45,45,48,48,43,43],"minor":[true,true,true,true,false,false,false,false,true,true,true,true,false,false,false,false,true,true,true,true,false,false,true,true,false,false,true,true,false,false,false,false]},
 boss:{"beat":0.2,"lead":[57,57,64,69,60,60,67,72,62,62,69,74,64,64,71,76,69,76,81,76,72,79,84,79,74,81,86,81,71,76,80,76,69,0,69,72,76,72,69,0,67,0,67,71,74,71,67,0,65,0,65,69,72,69,65,0,64,67,71,76,74,71,64,0,81,76,72,69,84,79,76,72,86,81,77,74,88,83,80,76,81,84,88,84,86,81,77,74,84,79,76,72,83,80,76,0,69,72,76,81,79,76,72,69,67,71,74,79,77,74,71,67,65,69,72,77,76,72,69,65,64,67,71,76,80,76,69,0],"bass":[45,48,50,52,45,48,50,52,45,45,43,43,41,41,52,52,45,48,50,52,45,50,48,52,45,45,43,43,41,41,52,52],"minor":[true,false,true,true,true,false,true,true,true,true,false,false,false,false,true,true,true,false,true,true,true,true,false,true,true,true,false,false,false,false,true,true]}
});
const EFFECT_PATTERNS=Object.freeze({
 ready:[[330,0.09,0,"marimba"]],
 go:[[523,0.09,0,"brass"],[784,0.18,0.07,"bell"]],
 good:[[155,0.09,0,"sine",65],[392,0.1,0.015,"marimba"],[523,0.1,0.055,"pluck"],[245,0.065,0.01,"marimba",180]],
 perfect:[[185,0.12,0,"sine",55],[523,0.09,0,"marimba"],[659,0.12,0.045,"bell"],[1047,0.19,0.085,"bell"],[1568,0.13,0.095,"sine"],[310,0.095,0.015,"marimba",160],[2093,0.17,0.145,"bell"]],
 combo5good:[[155,.08,0,"sine",65],[523,.10,.025,"marimba"],[784,.13,.10,"bell"]],
 combo5perfect:[[185,.10,0,"sine",55],[659,.09,.02,"marimba"],[1047,.16,.09,"bell"],[1319,.12,.15,"bell"]],
 combo10good:[[155,.08,0,"sine",65],[523,.10,.025,"marimba"],[784,.10,.10,"pluck"],[1047,.14,.17,"bell"]],
 combo10perfect:[[185,.10,0,"sine",55],[659,.09,.02,"marimba"],[988,.10,.09,"bell"],[1319,.14,.16,"bell"],[1568,.12,.23,"bell"]],
 combo15good:[[155,.08,0,"sine",65],[523,.10,.025,"marimba"],[784,.10,.10,"brass"],[1047,.13,.17,"bell"],[1319,.15,.24,"bell"]],
 combo15perfect:[[185,.10,0,"sine",55],[659,.09,.02,"marimba"],[988,.10,.09,"brass"],[1319,.14,.16,"bell"],[1568,.12,.23,"bell"],[2093,.16,.29,"bell"]],
 charge:[[523,0.1,0,"pluck"],[784,0.13,0.065,"bell"],[1047,0.14,0.14,"bell"]],
 super:[[115,0.23,0,"sine",44],[240,0.2,0.015,"reed",1050],[392,0.14,0.045,"brass",784],[784,0.18,0.12,"brass",1568],[1047,0.27,0.18,"bell"],[1568,0.29,0.23,"bell"],[75,0.28,0.035,"bass",42],[1760,0.15,0.3,"bell",2349],[2093,0.2,0.38,"bell"]],
 miss:[[140,0.16,0,"sine",43],[360,0.14,0.015,"reed",140],[175,0.22,0.1,"bass",65],[95,0.19,0.14,"bass",42],[260,0.11,0.19,"reed",125]],
 discovery:[[784,0.075,0,"triangle"],[988,0.08,0.075,"triangle"],[1175,0.17,0.155,"triangle"]],
 warning:[[740,.13,0,"triangle",520],[740,.13,.18,"triangle",520],[494,.22,.36,"triangle",330]],
 milestone:[[523,0.1,0,"triangle"],[659,0.1,0.1,"triangle"],[784,0.1,0.2,"triangle"],[1047,0.22,0.3,"triangle"]],
 record:[[659,0.09,0,"square"],[784,0.09,0.09,"triangle"],[988,0.09,0.18,"triangle"],[1319,0.2,0.27,"triangle"]],
 claim:[[523,0.07,0,"triangle"],[1047,0.13,0.08,"triangle"]],
 radioAlarm:[[880,.08,0,'square'],[1175,.09,.1,'square'],[880,.08,.32,'square'],[1175,.12,.42,'square']],
 finish:[[392,0.12,0,"triangle"],[330,0.12,0.12,"triangle"],[262,0.2,0.24,"triangle"]],
 gate:[[196,0.14,0,"sine",98],[523,0.13,0.04,"brass"],[659,0.14,0.14,"brass"],[784,0.16,0.25,"brass"],[1047,0.31,0.36,"bell"],[392,0.22,0.15,"brass"],[659,0.26,0.33,"brass"],[1319,0.25,0.43,"bell"]],
 clear:[[262,0.35,0,"brass"],[392,0.35,0,"pluck"],[523,0.17,0.03,"brass"],[659,0.17,0.18,"brass"],[784,0.17,0.33,"brass"],[1047,0.46,0.48,"brass"],[1319,0.46,0.48,"bell"],[1568,0.46,0.48,"bell"],[523,0.48,0.48,"brass"],[784,0.46,0.48,"brass"]],
 voice0:[[240,0.1,0,"reed",480],[640,0.09,0.08,"pluck",300],[740,0.14,0.19,"reed",1180],[520,0.13,0.34,"pluck",265]],
 voice1:[[400,0.09,0,"reed",205],[300,0.12,0.08,"marimba",145],[440,0.13,0.17,"reed",700],[210,0.17,0.32,"marimba",110]],
 voice2:[[135,0.13,0,"brass",210],[180,0.12,0.1,"reed",110],[350,0.08,0.18,"pluck",180],[110,0.18,0.28,"reed",190],[380,0.15,0.42,"brass",140]],
 voice3:[[660,0.09,0,"bell",980],[784,0.09,0.08,"brass",1175],[1047,0.12,0.16,"bell"],[1047,0.16,0.26,"bell"],[1319,0.16,0.36,"brass",1568]],
 voice4:[[145,0.12,0,"reed",95],[380,0.13,0.05,"reed",1200],[120,0.16,0.16,"bass",65],[820,0.15,0.22,"reed",1400],[165,0.18,0.38,"bass",68]],
 voice5:[[450,0.09,0,"marimba",300],[690,0.07,0.09,"pluck",510],[920,0.1,0.16,"bell",460],[1100,0.11,0.23,"pluck",480],[620,0.13,0.34,"marimba",260]],
 voice6:[[430,0.11,0,"bell"],[660,0.1,0.055,"bell"],[430,0.09,0.14,"bell",400],[860,0.1,0.22,"bell"],[1120,0.1,0.29,"bell"],[430,0.13,0.38,"bell"]],
 voice7:[[190,0.11,0,"reed",285],[320,0.09,0.1,"marimba",150],[610,0.09,0.18,"pluck",330],[720,0.12,0.24,"reed",1050],[390,0.14,0.38,"reed",165]],
 voice8:[[360,0.07,0,"brass"],[520,0.08,0.07,"brass"],[240,0.1,0.15,"marimba",110],[290,0.12,0.24,"brass"],[190,0.16,0.38,"bass",85]],
 voice9:[[105,0.15,0,"brass",220],[155,0.12,0.12,"reed",82],[85,0.13,0.22,"bass",42],[210,0.15,0.28,"brass",320],[105,0.18,0.42,"reed",65]],
 voice10:[[360,0.06,0,"marimba"],[500,0.05,0.055,"pluck"],[750,0.08,0.11,"bell"],[950,0.05,0.2,"bell"],[520,0.06,0.28,"marimba"],[1100,0.1,0.36,"bell"]],
 voice11:[[196,0.12,0,"brass"],[262,0.12,0.12,"brass"],[392,0.16,0.24,"brass"],[523,0.12,0.35,"brass"],[392,0.17,0.48,"brass"]],
 fail0:[[390,0.13,0,"reed",180],[240,0.15,0.15,"marimba",90],[90,0.18,0.3,"bass",42]],
 fail1:[[520,0.1,0,"reed",300],[310,0.12,0.11,"reed",120],[110,0.18,0.26,"bass",60]],
 fail2:[[160,0.17,0,"brass",90],[290,0.12,0.17,"reed",115],[85,0.15,0.3,"bass",45]],
 fail3:[[880,0.13,0,"bell",520],[660,0.13,0.1,"reed",330],[330,0.18,0.28,"marimba",165]],
 fail4:[[620,0.15,0,"reed",1400],[125,0.19,0.16,"bass",52],[180,0.13,0.35,"reed",80]],
 fail5:[[850,0.08,0,"pluck",400],[650,0.08,0.11,"marimba",220],[420,0.12,0.24,"reed",180]],
 fail6:[[610,0.12,0,"bell",580],[815,0.1,0.09,"bell",800],[340,0.14,0.2,"bell",250],[140,0.17,0.35,"bass",60]],
 fail7:[[810,0.1,0,"reed",350],[680,0.12,0.13,"reed",220],[190,0.18,0.28,"marimba",85]],
 fail8:[[420,0.13,0,"brass",220],[220,0.13,0.15,"brass",130],[90,0.18,0.28,"bass",45]],
 fail9:[[155,0.14,0,"reed",100],[100,0.2,0.13,"bass",45],[210,0.12,0.33,"reed",85]],
 fail10:[[780,0.07,0,"bell",520],[480,0.07,0.1,"marimba",270],[250,0.12,0.22,"pluck",130]],
 fail11:[[392,0.11,0,"brass",330],[262,0.13,0.13,"brass",220],[196,0.22,0.28,"brass",98]]
});
// Optional filtered noise accents. All sources count toward the same voice limit.
const EFFECT_NOISE=Object.freeze({
 good:[[0,0.055,0.12,"lowpass",700]],
 perfect:[[0,0.07,0.18,"bandpass",1500],[0.025,0.055,0.1,"highpass",3600]],
 super:[[0,0.12,0.21,"lowpass",650],[0.15,0.18,0.13,"highpass",1800],[0.26,0.2,0.14,"bandpass",1050]],
 miss:[[0,0.12,0.19,"lowpass",420],[0.11,0.14,0.12,"bandpass",700]],
 voice4:[[0.05,0.14,0.17,"highpass",1200],[0.23,0.1,0.08,"highpass",1800]],
 voice5:[[0.04,0.07,0.11,"highpass",2500],[0.14,0.1,0.1,"bandpass",3200],[0.23,0.1,0.08,"highpass",3200]],
 voice7:[[0.04,0.09,0.14,"bandpass",2000],[0.23,0.1,0.08,"bandpass",1100]],
 gate:[[0,0.1,0.12,"bandpass",900]],
 clear:[[0,0.1,0.1,"bandpass",900],[0.48,0.22,0.08,"highpass",2200]],
 voice0:[[0.02,0.07,0.08,"bandpass",1200],[0.23,0.1,0.08,"bandpass",1100]],
 voice1:[[0.02,0.06,0.07,"bandpass",900],[0.23,0.1,0.08,"bandpass",1100]],
 voice2:[[0.1,0.11,0.11,"lowpass",700],[0.23,0.1,0.08,"bandpass",1100]],
 voice3:[[0.1,0.1,0.09,"highpass",3500],[0.23,0.1,0.08,"bandpass",1100]],
 voice6:[[0.04,0.035,0.07,"highpass",4500],[0.23,0.1,0.08,"bandpass",1100]],
 voice8:[[0.12,0.08,0.1,"lowpass",900],[0.23,0.1,0.08,"bandpass",1100]],
 voice9:[[0,0.11,0.12,"lowpass",450],[0.23,0.1,0.08,"bandpass",1100]],
 voice10:[[0.04,0.035,0.07,"highpass",4000],[0.1,0.035,0.06,"highpass",4000],[0.23,0.1,0.08,"bandpass",1100]],
 voice11:[[0.2,0.11,0.08,"bandpass",1400],[0.23,0.1,0.08,"bandpass",1100]],
 fail0:[[0.02,0.07,0.068,"bandpass",1200]],
 fail1:[[0.02,0.06,0.059500000000000004,"bandpass",900]],
 fail2:[[0.1,0.11,0.0935,"lowpass",700]],
 fail3:[[0.1,0.1,0.0765,"highpass",3500]],
 fail4:[[0.05,0.14,0.14450000000000002,"highpass",1200]],
 fail5:[[0.04,0.07,0.0935,"highpass",2500],[0.14,0.1,0.085,"bandpass",3200]],
 fail6:[[0.04,0.035,0.059500000000000004,"highpass",4500]],
 fail7:[[0.04,0.09,0.11900000000000001,"bandpass",2000]],
 fail8:[[0.12,0.08,0.085,"lowpass",900]],
 fail9:[[0,0.11,0.102,"lowpass",450]],
 fail10:[[0.04,0.035,0.059500000000000004,"highpass",4000],[0.1,0.035,0.051,"highpass",4000]],
 fail11:[[0.2,0.11,0.068,"bandpass",1400]]
});
// Harmonic profiles cached once per AudioContext. Distinct attack/decay shapes emulate
// struck wood, plucked strings, bells, brass, reeds and soft pads without audio files.
const INSTRUMENTS=Object.freeze({
 marimba:{wave:[1,.12,.27,.03,.08],attack:.004,hold:.14,sustain:.24,fallback:'triangle'},
 pluck:{wave:[1,.43,.21,.11,.05,.035],attack:.004,hold:.12,sustain:.32,fallback:'triangle'},
 bass:{wave:[1,.28,.16,.07,.025],attack:.009,hold:.22,sustain:.55,fallback:'triangle'},
 bell:{wave:[1,.09,.36,.04,.19,.02,.08],attack:.003,hold:.12,sustain:.28,fallback:'sine'},
 brass:{wave:[1,.50,.29,.18,.10,.05],attack:.018,hold:.27,sustain:.70,fallback:'triangle'},
 reed:{wave:[1,.06,.42,.04,.15,.02,.06],attack:.012,hold:.30,sustain:.65,fallback:'triangle'},
 pad:{wave:[1,.15,.07,.025],attack:.065,hold:.44,sustain:.72,fallback:'sine'}
});
const midiHz=n=>440*2**((n-69)/12);
function audioScene(state,ready,alt,visible,enabled,boss=false){
 if(!visible||!enabled)return null;
 if(state==='home'||state==='select')return 'home';
 if(state==='play'&&!ready)return boss?'boss':alt>=100000?'space':'play';
 return null;
}
// Presentation routing: milestone accents replace, rather than stack on, a landing cue.
function landingSound(quality,combo,superJump=false,charged=false){
 if(quality==='perfect'&&superJump)return 'super';
 if(quality==='perfect'&&charged)return 'charge';
 if((quality==='perfect'||quality==='good')&&Number.isInteger(combo)&&combo>=5&&combo%5===0)return 'combo'+Math.min(15,combo)+quality;
 return quality;
}
function effectMix(name){
 const comic=/^(voice|fail)\d+$/.test(name),combo=/^combo/.test(name);
 return {level:comic?.70:name==='good'?.76:name==='perfect'?.84:name==='super'||name==='gate'?.88:combo?.90:.82,
  file:comic?.48:name==='good'?.50:name==='perfect'?.54:name==='super'||name==='gate'?.62:.55,
  duck:comic||combo||/^(super|miss|gate|clear|warning)$/.test(name)};
}
class JumpAudio{
 constructor(factory,mediaFactory=null,pack={}){this.factory=factory;this.ctx=null;this.musicBus=null;this.fxBus=null;this.mode=null;this.next=0;this.step=0;this.voices=new Set();this.active=true;this.bgm=true;this.effects=true;this.pending=false;this.noiseBuffer=null;this.waves=new Map();this.duckUntil=0;this.mediaFactory=mediaFactory;this.pack=pack||{};this.fileMusic=null;this.fileEffects=new Set();this.failedFiles=new Set();this.lastCue=new Map();}
 unlock(){
  if(!this.active||(!this.bgm&&!this.effects))return;
  try{
   if(!this.ctx){this.ctx=this.factory();if(!this.ctx)return;this.musicBus=this.ctx.createGain();this.fxBus=this.ctx.createGain();this.musicBus.connect(this.ctx.destination);this.fxBus.connect(this.ctx.destination);this.setPreferences(this.bgm,this.effects);}
   if(this.ctx.state==='suspended'&&!this.pending){
    // A synchronous resume failure must not lock out the next user gesture.
    const resumed=this.ctx.resume();
    this.pending=true;
    Promise.resolve(resumed).catch(()=>{}).finally(()=>{
     this.pending=false;
     if(!this.active)this.stopAll();
    });
   }
  }catch{}
 }
 setPreferences(bgm,effects){
  this.bgm=!!bgm;this.effects=!!effects;
  if(!this.bgm)this.setMode(null);
  if(!this.effects){this.stopKind('fx');this.stopKind('comic');this.stopFileEffects();this.lastCue.clear();}
  if(this.musicBus){const p=this.musicBus.gain;p.cancelScheduledValues?.(this.ctx.currentTime);p.value=this.bgm?.13:0;this.duckUntil=0;}
  if(this.fxBus)this.fxBus.gain.value=this.effects?.22:0;
 }
 stopKind(kind){for(const v of this.voices){if(kind&&v.kind!==kind)continue;try{v.o.stop();v.o.disconnect();v.g.disconnect();v.filter?.disconnect()}catch{}this.voices.delete(v)}}
 stopAll(){this.stopKind();this.stopFileMusic();this.stopFileEffects();this.lastCue.clear();this.mode=null;this.step=0;this.next=0;this.duckUntil=0;if(this.musicBus){this.musicBus.gain.cancelScheduledValues?.(this.ctx.currentTime);this.musicBus.gain.value=this.bgm?.13:0}}
 setActive(active){
  const returning=!this.active&&active;
  this.active=!!active;
  if(!this.active)this.stopAll();
  // syncAudio runs every frame. Only retry on return, after the first unlock.
  else if(returning&&this.ctx)this.unlock();
 }
 setMode(mode){
  if(!this.active||!this.bgm||!MUSIC_PATTERNS[mode])mode=null;
  if(this.mode===mode)return;
  this.stopKind('music');this.stopFileMusic();this.mode=mode;this.step=0;this.next=(this.ctx?.currentTime??0)+.025;
 }
 // Optional local OGG pack. No speculative requests or remote URLs.
 filePath(category,name){
  if(!this.mediaFactory||!Array.isArray(this.pack[category])||!this.pack[category].includes(name)||!/^[a-z0-9]+$/.test(name))return null;
  const path='audio/'+category+'/'+name+'.ogg';return this.failedFiles.has(path)?null:path;
 }
 releaseMedia(entry){
  entry.closed=true;const el=entry.el;try{el.onended=null;el.onerror=null;el.pause();el.removeAttribute('src');el.load()}catch{}
 }
 stopFileMusic(){if(this.fileMusic){const entry=this.fileMusic;this.fileMusic=null;this.releaseMedia(entry)}}
 stopFileEffects(comicOnly=false){for(const e of this.fileEffects){if(comicOnly&&!e.comic)continue;this.fileEffects.delete(e);this.releaseMedia(e)}}
 fileVolume(){return this.ctx&&this.ctx.currentTime<this.duckUntil?.22:.44}
 startFileMusic(){
  if(this.fileMusic)return true;const path=this.filePath('music',this.mode);if(!path)return false;
  let entry;try{
   const el=this.mediaFactory(path);if(!el)return false;
   entry={el,path,closed:false};this.fileMusic=entry;el.loop=true;el.preload='auto';el.volume=this.fileVolume();
   const fail=()=>{if(entry.closed||this.fileMusic!==entry)return;this.failedFiles.add(path);this.stopFileMusic();this.next=(this.ctx?.currentTime??0)+.025};
   el.onerror=fail;const play=el.play();if(play?.catch)play.catch(fail);return this.fileMusic===entry;
  }catch{if(entry&&this.fileMusic===entry){this.failedFiles.add(path);this.stopFileMusic()}else this.failedFiles.add(path);return false}
 }
 startFileEffect(name,comic){
  const path=this.filePath('effects',name);if(!path||this.fileEffects.size>=6)return false;let entry;
  try{
   const el=this.mediaFactory(path);if(!el)return false;entry={el,path,comic,closed:false};this.fileEffects.add(entry);el.volume=effectMix(name).file;el.preload='auto';
   const done=()=>{if(entry.closed)return;this.fileEffects.delete(entry);this.releaseMedia(entry)};
   const fail=()=>{if(entry.closed)return;this.failedFiles.add(path);done();if(this.active&&this.effects)this.cue(name,true)};
   el.onended=done;el.onerror=fail;const play=el.play();if(play?.catch)play.catch(fail);return true;
  }catch{this.failedFiles.add(path);if(entry&&!entry.closed){this.fileEffects.delete(entry);this.releaseMedia(entry)}return false}
 }
 wave(type){
  const profile=INSTRUMENTS[type],ctx=this.ctx;if(!profile||!ctx?.createPeriodicWave)return null;
  if(this.waves.has(type))return this.waves.get(type);
  try{const imag=new Float32Array([0,...profile.wave]),real=new Float32Array(imag.length);
   const wave=ctx.createPeriodicWave(real,imag);this.waves.set(type,wave);return wave;
  }catch{return null}
 }
 tone(kind,freq,at,duration,type,volume,end,attack=.012){
  if(!this.active||this.ctx?.state!=='running'||this.voices.size>=48||kind==='music'&&this.voices.size>=32)return;
  if(kind==='music'&&!this.bgm||kind!=='music'&&!this.effects)return;
  try{const ctx=this.ctx,o=ctx.createOscillator(),g=ctx.createGain(),t=Math.max(ctx.currentTime+.003,at),v={o,g,kind};
   const profile=INSTRUMENTS[type],wave=profile&&o.setPeriodicWave?this.wave(type):null;
   if(wave)o.setPeriodicWave(wave);else o.type=profile?.fallback||type;
   o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration*.83);
   const rise=Math.min(profile?.attack??attack,duration*.22);
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+rise);
   if(profile){const decay=Math.max(rise+duration*.04,duration*profile.hold);g.gain.exponentialRampToValueAtTime(Math.max(.0001,volume*profile.sustain),t+decay)}
   g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   o.connect(g);g.connect(kind==='music'?this.musicBus:this.fxBus);this.voices.add(v);
   o.onended=()=>{this.voices.delete(v);try{o.disconnect();g.disconnect()}catch{}};
   o.start(t);o.stop(t+duration+.012);
  }catch{}
 }
 noise(kind,at,duration,volume,type,cutoff){
  if(!this.active||this.ctx?.state!=='running'||this.voices.size>=48||kind==='music'&&this.voices.size>=32||kind==='music'&&!this.bgm||kind!=='music'&&!this.effects)return;
  const ctx=this.ctx;if(!ctx.createBuffer||!ctx.createBufferSource||!ctx.createBiquadFilter)return;
  try{
   if(!this.noiseBuffer){const rate=ctx.sampleRate||44100;this.noiseBuffer=ctx.createBuffer(1,Math.ceil(rate*.3),rate);const data=this.noiseBuffer.getChannelData(0);let seed=0x7a13b9;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1}}
   const o=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter(),t=Math.max(ctx.currentTime+.003,at),v={o,g,filter,kind};
   o.buffer=this.noiseBuffer;filter.type=type;filter.frequency.value=cutoff;filter.Q.value=.7;
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+Math.min(.008,duration*.2));g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   o.connect(filter);filter.connect(g);g.connect(kind==='music'?this.musicBus:this.fxBus);this.voices.add(v);
   o.onended=()=>{this.voices.delete(v);try{o.disconnect();filter.disconnect();g.disconnect()}catch{}};
   o.start(t);o.stop(t+duration);
  }catch{}
 }
 duck(now,duration){
  const p=this.musicBus?.gain;if(!this.bgm||!p?.cancelScheduledValues)return;
  const until=Math.max(this.duckUntil,now+duration);this.duckUntil=until;
  try{p.cancelScheduledValues(now);p.setValueAtTime(Math.max(.065,Math.min(.13,p.value)),now);p.linearRampToValueAtTime(.065,now+.025);p.setValueAtTime(.065,until);p.linearRampToValueAtTime(.13,until+.18)}catch{}
 }
 cue(name,synthOnly=false){if(!this.active||!this.effects||this.ctx?.state!=='running')return;const notes=EFFECT_PATTERNS[name];if(!notes)return;
  const t=this.ctx.currentTime,comic=/^(voice|fail)\d+$/.test(name),mix=effectMix(name);
  // Ignore duplicate dispatch in a single input burst, but never suppress OGG error fallback.
  if(!synthOnly){const previous=this.lastCue.get(name);if(previous!==undefined&&t>=previous&&t-previous<.09)return;this.lastCue.set(name,t)}
  if(mix.duck)this.duck(t,Math.max(...notes.map(n=>n[1]+n[2])));
  if(comic){this.stopKind('comic');this.stopFileEffects(true)}
  if(!synthOnly&&this.startFileEffect(name,comic))return;
  const kind=comic?'comic':'fx';
  for(const [f,d,offset,type,end] of notes)this.tone(kind,f,t+offset,d,type,(type==='square'?.06:mix.duck?.12:.14)*mix.level,end);
  for(const [offset,d,vol,type,cutoff] of EFFECT_NOISE[name]||[])this.noise(kind,t+offset,d,vol*.85*mix.level,type,cutoff);
 }
 pump(){
  if(!this.active||!this.bgm||!this.mode||this.ctx?.state!=='running')return;
  if(this.startFileMusic()){this.fileMusic.el.volume=this.fileVolume();return}
  const song=MUSIC_PATTERNS[this.mode],now=this.ctx.currentTime;
  if(this.next<now-.12)this.next=now+.025; // Never replay a backlog after stalls.
  for(let i=0;i<4&&this.next<now+.085;i++){
   const n=this.step%song.lead.length,lead=song.lead[n],t=this.next,space=this.mode==='space',boss=this.mode==='boss',phrase=Math.floor(n/32),group=Math.floor(n/4)%song.bass.length,root=song.bass[group],beat=song.beat,third=song.minor[group]?3:4;
   const instrument=space?'bell':boss?'brass':this.mode==='home'?(phrase%2?'pluck':'marimba'):(phrase>=2?'reed':'pluck');
   if(lead){this.tone('music',midiHz(lead),t,beat*(space?1.8:.92),instrument,.18);
    if(n%4===0)this.tone('music',midiHz(lead+12),t+.018,beat*.85,space?'bell':'pluck',.032);
    if(phrase>=2&&n%4===2)this.tone('music',midiHz(root+19),t+.025,beat*.9,space?'bell':'marimba',.055)}
   if(n%4===0){this.tone('music',midiHz(root),t,beat*2.8,'bass',.19);
    this.tone('music',midiHz(root+12+third),t,beat*3.5,space||boss?'pad':'pluck',.076);
    this.tone('music',midiHz(root+19),t,beat*3.5,space||boss?'pad':'pluck',.064);
    if(phrase%2||boss)this.tone('music',midiHz(root+24),t+.03,beat*2.7,space?'pad':'pluck',.045);
    if(!space)this.tone('music',115,t,.14,'sine',.17,48)}
   if(n%4===2){this.tone('music',midiHz(root+12),t,beat*.72,'bass',.11);
    if(!space){this.noise('music',t,.095,.11,'bandpass',1800);this.tone('music',180,t,.07,'sine',.05,105)}}
   if((n%4===1||n%4===3)&&(space||phrase%2||boss)){const note=root+12+(n%4===1?third:7);this.tone('music',midiHz(note+12),t,beat*.75,space?'bell':'pluck',.045)}
   if(!space&&n%2===1)this.noise('music',t,.04,n%4===3?.065:.036,'highpass',5600);
   if(!space&&n%32===31)this.noise('music',t,.14,.09,'highpass',3000);
   this.step=(this.step+1)%song.lead.length;this.next+=song.beat;
  }
 }
}
