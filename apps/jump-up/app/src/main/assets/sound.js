'use strict';
// Original instrument-inspired arcade arrangements and cartoon Foley synthesis. Offline; no recorded samples or speech.
// Two contrasting 32-step phrases per scene. Bass and harmony follow each four-step group.
const MUSIC_PATTERNS=Object.freeze({
 home:{beat:.24,lead:[67,71,74,71,69,67,64,0,65,69,72,76,74,72,69,0,67,71,74,79,76,74,71,0,69,65,67,71,72,67,64,0,72,76,79,76,74,72,69,0,71,74,79,81,79,74,71,0,69,72,76,79,77,76,72,0,74,71,67,71,72,0,67,0],bass:[48,48,53,53,55,55,53,55,48,48,55,55,53,53,55,48],minor:[false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false]},
 play:{beat:.17,lead:[72,0,76,79,74,77,76,0,69,72,76,81,79,76,72,0,74,77,81,77,76,79,83,79,77,74,72,76,71,74,67,0,79,76,72,76,81,77,74,77,84,81,77,81,79,76,72,76,81,79,76,79,83,79,74,79,84,79,76,72,74,71,67,0],bass:[48,48,45,45,50,50,55,55,48,50,53,48,45,55,48,55],minor:[false,false,true,true,true,true,false,false,false,true,false,false,true,false,false,false]},
 space:{beat:.25,lead:[76,0,83,0,81,0,79,0,74,0,81,0,79,0,76,0,72,0,79,0,77,0,76,0,74,0,78,0,83,0,79,0,81,0,84,0,83,0,79,0,77,0,84,0,81,0,76,0,79,0,83,0,81,0,77,0,76,0,79,0,74,0,71,0],bass:[45,45,47,47,48,48,43,43,45,45,50,50,48,48,43,43],minor:[true,true,true,true,false,false,false,false,true,true,true,true,false,false,false,false]}
});
const EFFECT_PATTERNS=Object.freeze({
 ready:[[330,0.09,0,"marimba"]],
 go:[[523,0.09,0,"brass"],[784,0.18,0.07,"bell"]],
 good:[[155,0.09,0,"sine",65],[392,0.1,0.015,"marimba"],[523,0.1,0.055,"pluck"]],
 perfect:[[185,0.12,0,"sine",55],[523,0.09,0,"marimba"],[659,0.12,0.045,"bell"],[1047,0.19,0.085,"bell"],[1568,0.13,0.095,"sine"]],
 charge:[[523,0.1,0,"pluck"],[784,0.13,0.065,"bell"],[1047,0.14,0.14,"bell"]],
 super:[[115,0.23,0,"sine",44],[240,0.2,0.015,"reed",1050],[392,0.14,0.045,"brass",784],[784,0.18,0.12,"brass",1568],[1047,0.27,0.18,"bell"],[1568,0.29,0.23,"bell"]],
 miss:[[140,0.16,0,"sine",43],[360,0.14,0.015,"reed",140],[175,0.22,0.1,"bass",65]],
 discovery:[[784,.075,0,'triangle'],[988,.08,.075,'triangle'],[1175,.17,.155,'triangle']],
 milestone:[[523,.10,0,'triangle'],[659,.10,.10,'triangle'],[784,.10,.20,'triangle'],[1047,.22,.30,'triangle']],
 record:[[659,.09,0,'square'],[784,.09,.09,'triangle'],[988,.09,.18,'triangle'],[1319,.20,.27,'triangle']],
 claim:[[523,.07,0,'triangle'],[1047,.13,.08,'triangle']],
 finish:[[392,.12,0,'triangle'],[330,.12,.12,'triangle'],[262,.20,.24,'triangle']],
 gate:[[196,0.14,0,"sine",98],[523,0.13,0.04,"brass"],[659,0.14,0.14,"brass"],[784,0.16,0.25,"brass"],[1047,0.31,0.36,"bell"]],
 clear:[[262,0.35,0,"brass"],[392,0.35,0,"pluck"],[523,0.17,0.03,"brass"],[659,0.17,0.18,"brass"],[784,0.17,0.33,"brass"],[1047,0.46,0.48,"brass"],[1319,0.46,0.48,"bell"],[1568,0.46,0.48,"bell"]],
 voice0:[[240,0.1,0,"reed",480],[640,0.09,0.08,"pluck",300]],voice1:[[400,0.09,0,"reed",205],[300,0.12,0.08,"marimba",145]],voice2:[[135,0.13,0,"brass",210],[180,0.12,0.1,"reed",110],[350,0.08,0.18,"pluck",180]],voice3:[[660,0.09,0,"bell",980],[784,0.09,0.08,"brass",1175],[1047,0.12,0.16,"bell"]],voice4:[[145,0.12,0,"reed",95],[380,0.13,0.05,"reed",1200],[120,0.16,0.16,"bass",65]],voice5:[[450,0.09,0,"marimba",300],[690,0.07,0.09,"pluck",510],[920,0.1,0.16,"bell",460]],voice6:[[430,0.11,0,"bell"],[660,0.1,0.055,"bell"],[430,0.09,0.14,"bell",400]],voice7:[[190,0.11,0,"reed",285],[320,0.09,0.1,"marimba",150],[610,0.09,0.18,"pluck",330]],voice8:[[360,0.07,0,"brass"],[520,0.08,0.07,"brass"],[240,0.1,0.15,"marimba",110]],voice9:[[105,0.15,0,"brass",220],[155,0.12,0.12,"reed",82],[85,0.13,0.22,"bass",42]],voice10:[[360,0.06,0,"marimba"],[500,0.05,0.055,"pluck"],[750,0.08,0.11,"bell"]],voice11:[[196,0.12,0,"brass"],[262,0.12,0.12,"brass"],[392,0.16,0.24,"brass"]]
});
// Optional filtered noise accents. All sources count toward the same voice limit.
const EFFECT_NOISE=Object.freeze({"good":[[0,0.055,0.12,"lowpass",700]],"perfect":[[0,0.07,0.18,"bandpass",1500]],"super":[[0,0.12,0.21,"lowpass",650],[0.15,0.18,0.13,"highpass",1800]],"miss":[[0,0.12,0.19,"lowpass",420]],"voice4":[[0.05,0.14,0.17,"highpass",1200]],"voice5":[[0.04,0.07,0.11,"highpass",2500],[0.14,0.1,0.1,"bandpass",3200]],"voice7":[[0.04,0.09,0.14,"bandpass",2000]],"gate":[[0,0.1,0.12,"bandpass",900]],"clear":[[0,0.1,0.1,"bandpass",900],[0.48,0.22,0.08,"highpass",2200]],"voice0":[[0.02,0.07,0.08,"bandpass",1200]],"voice1":[[0.02,0.06,0.07,"bandpass",900]],"voice2":[[0.1,0.11,0.11,"lowpass",700]],"voice3":[[0.1,0.1,0.09,"highpass",3500]],"voice6":[[0.04,0.035,0.07,"highpass",4500]],"voice8":[[0.12,0.08,0.1,"lowpass",900]],"voice9":[[0,0.11,0.12,"lowpass",450]],"voice10":[[0.04,0.035,0.07,"highpass",4000],[0.1,0.035,0.06,"highpass",4000]],"voice11":[[0.2,0.11,0.08,"bandpass",1400]]});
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
function audioScene(state,ready,alt,visible,enabled){
 if(!visible||!enabled)return null;
 if(state==='home'||state==='select')return 'home';
 if(state==='play'&&!ready)return alt>=100000?'space':'play';
 return null;
}
class JumpAudio{
 constructor(factory){this.factory=factory;this.ctx=null;this.musicBus=null;this.fxBus=null;this.mode=null;this.next=0;this.step=0;this.voices=new Set();this.active=true;this.bgm=true;this.effects=true;this.pending=false;this.noiseBuffer=null;this.waves=new Map();}
 unlock(){
  if(!this.active||(!this.bgm&&!this.effects))return;
  try{
   if(!this.ctx){this.ctx=this.factory();if(!this.ctx)return;this.musicBus=this.ctx.createGain();this.fxBus=this.ctx.createGain();this.musicBus.connect(this.ctx.destination);this.fxBus.connect(this.ctx.destination);this.setPreferences(this.bgm,this.effects);}
   if(this.ctx.state==='suspended'&&!this.pending){this.pending=true;Promise.resolve(this.ctx.resume()).catch(()=>{}).finally(()=>{this.pending=false;if(!this.active)this.stopAll()});}
  }catch{}
 }
 setPreferences(bgm,effects){
  this.bgm=!!bgm;this.effects=!!effects;
  if(!this.bgm)this.setMode(null);
  if(!this.effects)this.stopKind('fx');
  if(this.musicBus)this.musicBus.gain.value=this.bgm?.12:0;
  if(this.fxBus)this.fxBus.gain.value=this.effects?.22:0;
 }
 stopKind(kind){for(const v of this.voices){if(kind&&v.kind!==kind)continue;try{v.o.stop();v.o.disconnect();v.g.disconnect();v.filter?.disconnect()}catch{}this.voices.delete(v)}}
 stopAll(){this.stopKind();this.mode=null;this.step=0;this.next=0}
 setActive(active){this.active=!!active;if(!this.active)this.stopAll()}
 setMode(mode){
  if(!this.active||!this.bgm||!MUSIC_PATTERNS[mode])mode=null;
  if(this.mode===mode)return;
  this.stopKind('music');this.mode=mode;this.step=0;this.next=(this.ctx?.currentTime??0)+.025;
 }
 wave(type){
  const profile=INSTRUMENTS[type],ctx=this.ctx;if(!profile||!ctx?.createPeriodicWave)return null;
  if(this.waves.has(type))return this.waves.get(type);
  try{const imag=new Float32Array([0,...profile.wave]),real=new Float32Array(imag.length);
   const wave=ctx.createPeriodicWave(real,imag);this.waves.set(type,wave);return wave;
  }catch{return null}
 }
 tone(kind,freq,at,duration,type,volume,end,attack=.012){
  if(!this.active||this.ctx?.state!=='running'||this.voices.size>=48)return;
  if(kind==='music'&&!this.bgm||kind==='fx'&&!this.effects)return;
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
  if(!this.active||this.ctx?.state!=='running'||this.voices.size>=48||kind==='music'&&!this.bgm||kind==='fx'&&!this.effects)return;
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
 cue(name){if(!this.active||!this.effects||this.ctx?.state!=='running')return;const notes=EFFECT_PATTERNS[name];if(!notes)return;
  const t=this.ctx.currentTime;for(const [f,d,offset,type,end] of notes)this.tone('fx',f,t+offset,d,type,type==='square'?.07:.15,end);for(const [offset,d,vol,type,cutoff] of EFFECT_NOISE[name]||[])this.noise('fx',t+offset,d,vol,type,cutoff);
 }
 pump(){
  if(!this.active||!this.bgm||!this.mode||this.ctx?.state!=='running')return;
  const song=MUSIC_PATTERNS[this.mode],now=this.ctx.currentTime;
  if(this.next<now-.12)this.next=now+.025; // Never replay a backlog after stalls.
  for(let i=0;i<4&&this.next<now+.085;i++){
   const n=this.step%song.lead.length,lead=song.lead[n],t=this.next,space=this.mode==='space',group=Math.floor(n/4)%song.bass.length,root=song.bass[group],beat=song.beat,third=song.minor[group]?3:4;
   if(lead){this.tone('music',midiHz(lead),t,beat*(space?1.8:.92),space?'bell':this.mode==='home'?'marimba':'pluck',.19);
    if(n%4===0)this.tone('music',midiHz(lead+12),t+.018,beat*.85,space?'bell':'pluck',.038)}
   if(n%4===0){this.tone('music',midiHz(root),t,beat*2.8,'bass',.21);
    this.tone('music',midiHz(root+12+third),t,beat*3.5,space?'pad':'pluck',.083);
    this.tone('music',midiHz(root+19),t,beat*3.5,space?'pad':'pluck',.068);
    if(!space)this.tone('music',115,t,.14,'sine',.19,48)}
   if(n%4===2){this.tone('music',midiHz(root+12),t,beat*.72,'bass',.12);
    if(!space){this.noise('music',t,.095,.13,'bandpass',1800);this.tone('music',180,t,.07,'sine',.055,105)}}
   if(!space&&n%2===1)this.noise('music',t,.04,n%4===3?.065:.036,'highpass',5600);
   this.step=(this.step+1)%song.lead.length;this.next+=song.beat;
  }
 }
}
