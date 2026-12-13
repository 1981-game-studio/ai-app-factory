'use strict';
// Original 16-bit-inspired arcade arrangements, procedural instruments and comedy cues. Offline; no samples or speech.
// Two contrasting 32-step phrases per scene. Bass and harmony follow each four-step group.
const MUSIC_PATTERNS=Object.freeze({
 home:{beat:.24,lead:[67,71,74,71,69,67,64,0,65,69,72,76,74,72,69,0,67,71,74,79,76,74,71,0,69,65,67,71,72,67,64,0,72,76,79,76,74,72,69,0,71,74,79,81,79,74,71,0,69,72,76,79,77,76,72,0,74,71,67,71,72,0,67,0],bass:[48,48,53,53,55,55,53,55,48,48,55,55,53,53,55,48],minor:[false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false]},
 play:{beat:.17,lead:[72,0,76,79,74,77,76,0,69,72,76,81,79,76,72,0,74,77,81,77,76,79,83,79,77,74,72,76,71,74,67,0,79,76,72,76,81,77,74,77,84,81,77,81,79,76,72,76,81,79,76,79,83,79,74,79,84,79,76,72,74,71,67,0],bass:[48,48,45,45,50,50,55,55,48,50,53,48,45,55,48,55],minor:[false,false,true,true,true,true,false,false,false,true,false,false,true,false,false,false]},
 space:{beat:.25,lead:[76,0,83,0,81,0,79,0,74,0,81,0,79,0,76,0,72,0,79,0,77,0,76,0,74,0,78,0,83,0,79,0,81,0,84,0,83,0,79,0,77,0,84,0,81,0,76,0,79,0,83,0,81,0,77,0,76,0,79,0,74,0,71,0],bass:[45,45,47,47,48,48,43,43,45,45,50,50,48,48,43,43],minor:[true,true,true,true,false,false,false,false,true,true,true,true,false,false,false,false]}
});
const EFFECT_PATTERNS=Object.freeze({
 ready:[[330,.09,0,'triangle']],
 go:[[523,.07,0,'square'],[784,.13,.075,'triangle']],
 good:[[150,.075,0,'sine',75],[392,.09,.01,'triangle'],[523,.08,.055,'sine']],
 perfect:[[180,.10,0,'sine',65],[523,.07,0,'triangle'],[659,.09,.04,'triangle'],[1047,.16,.085,'sine'],[1568,.09,.09,'sine']],
 charge:[[523,.08,0,'triangle'],[784,.10,.065,'triangle'],[1047,.11,.14,'triangle']],
 super:[[105,.22,0,'sine',45],[260,.19,.015,'triangle',1040],[392,.14,.045,'triangle',784],[784,.18,.12,'triangle',1568],[1047,.24,.18,'sine'],[1568,.28,.23,'triangle']],
 miss:[[120,.13,0,'sine',46],[330,.13,.015,'triangle',155],[175,.19,.10,'triangle',80]],
 discovery:[[784,.075,0,'triangle'],[988,.08,.075,'triangle'],[1175,.17,.155,'triangle']],
 milestone:[[523,.10,0,'triangle'],[659,.10,.10,'triangle'],[784,.10,.20,'triangle'],[1047,.22,.30,'triangle']],
 record:[[659,.09,0,'square'],[784,.09,.09,'triangle'],[988,.09,.18,'triangle'],[1319,.20,.27,'triangle']],
 claim:[[523,.07,0,'triangle'],[1047,.13,.08,'triangle']],
 finish:[[392,.12,0,'triangle'],[330,.12,.12,'triangle'],[262,.20,.24,'triangle']],
 gate:[[196,.14,0,'sine',98],[523,.12,.04,'triangle'],[659,.13,.14,'triangle'],[784,.14,.25,'triangle'],[1047,.28,.36,'sine']],
 clear:[[262,.35,0,'triangle'],[392,.35,0,'sine'],[523,.15,.03,'triangle'],[659,.15,.18,'triangle'],[784,.15,.33,'triangle'],[1047,.42,.48,'triangle'],[1319,.42,.48,'sine'],[1568,.42,.48,'sine']],
 voice0:[[260,.09,0,'triangle',390]],voice1:[[310,.10,0,'triangle',180]],voice2:[[160,.085,0,'triangle',230],[245,.10,.07,'triangle',145]],voice3:[[520,.075,0,'triangle',780],[784,.09,.07,'triangle',1047]],voice4:[[145,.12,0,'triangle',100],[410,.10,.05,'sine',880],[120,.13,.15,'triangle',75]],voice5:[[410,.08,0,'triangle',325],[660,.07,.09,'triangle',530],[920,.08,.16,'sine',460]],voice6:[[330,.10,0,'triangle',460],[520,.11,.10,'triangle',360],[160,.09,.20,'sine',90]],voice7:[[185,.11,0,'triangle',255],[290,.08,.11,'triangle',170],[610,.07,.18,'triangle',330]],voice8:[[380,.055,0,'triangle',550],[480,.055,.06,'triangle',640],[720,.065,.12,'sine']],voice9:[[105,.14,0,'triangle',190],[155,.11,.12,'triangle',80],[85,.12,.22,'sine',42]],voice10:[[295,.075,0,'sine',420],[440,.065,.075,'triangle',350]],voice11:[[140,.14,0,'triangle',95],[175,.10,.13,'triangle',120]]
});
// Optional filtered noise accents. All sources count toward the same voice limit.
const EFFECT_NOISE=Object.freeze({good:[[0,.055,.08,'lowpass',500]],perfect:[[0,.07,.15,'bandpass',1300]],super:[[0,.12,.18,'lowpass',650],[.15,.18,.10,'highpass',1800]],miss:[[0,.12,.14,'lowpass',420]],voice4:[[.05,.10,.12,'highpass',1200]],voice5:[[.06,.10,.09,'highpass',2500]],voice7:[[.04,.09,.09,'bandpass',2000]],gate:[[0,.10,.12,'bandpass',900]],clear:[[0,.10,.10,'bandpass',900],[.48,.22,.08,'highpass',2200]]});
const midiHz=n=>440*2**((n-69)/12);
function audioScene(state,ready,alt,visible,enabled){
 if(!visible||!enabled)return null;
 if(state==='home'||state==='select')return 'home';
 if(state==='play'&&!ready)return alt>=100000?'space':'play';
 return null;
}
class JumpAudio{
 constructor(factory){this.factory=factory;this.ctx=null;this.musicBus=null;this.fxBus=null;this.mode=null;this.next=0;this.step=0;this.voices=new Set();this.active=true;this.bgm=true;this.effects=true;this.pending=false;this.noiseBuffer=null;}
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
 tone(kind,freq,at,duration,type,volume,end,attack=.012){
  if(!this.active||this.ctx?.state!=='running'||this.voices.size>=48)return;
  if(kind==='music'&&!this.bgm||kind==='fx'&&!this.effects)return;
  try{const ctx=this.ctx,o=ctx.createOscillator(),g=ctx.createGain(),t=Math.max(ctx.currentTime+.003,at),v={o,g,kind};
   o.type=type;o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration*.83);
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+Math.min(attack,duration*.35));g.gain.exponentialRampToValueAtTime(.0001,t+duration);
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
   if(lead){this.tone('music',midiHz(lead),t,beat*(space?1.45:.78),space?'sine':'triangle',.16,undefined,space?.04:.012);
    if(n%4===0)this.tone('music',midiHz(lead+12),t+.012,beat*.64,'sine',.045)}
   if(n%4===0){this.tone('music',midiHz(root),t,beat*2.8,'triangle',.16);
    this.tone('music',midiHz(root+12+third),t,beat*3.4,'sine',.075,undefined,.04);
    this.tone('music',midiHz(root+19),t,beat*3.4,'sine',.065,undefined,.04);
    if(!space)this.tone('music',105,t,.13,'sine',.14,48)}
   if(n%4===2){this.tone('music',midiHz(root+12),t,beat*.63,'triangle',.09);
    if(!space)this.noise('music',t,.09,.10,'bandpass',1600)}
   if(!space&&n%2===1)this.noise('music',t,.045,.05,'highpass',5000);
   this.step=(this.step+1)%song.lead.length;this.next+=song.beat;
  }
 }
}
