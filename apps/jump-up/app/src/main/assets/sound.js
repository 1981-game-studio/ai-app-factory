'use strict';
// Original compositions and synthesized arcade cues. No samples, remote assets or speech.
const MUSIC_PATTERNS=Object.freeze({
 home:{beat:.24,lead:[67,71,74,71,69,67,64,0,65,69,72,76,74,72,69,0,67,71,74,79,76,74,71,0,69,65,67,71,72,67,64,0],bass:[48,48,55,55,53,53,55,55]},
 play:{beat:.17,lead:[72,0,76,79,74,77,76,0,69,72,76,81,79,76,72,0,74,77,81,77,76,79,83,79,77,74,72,76,71,74,67,0],bass:[48,48,45,45,50,50,55,55]},
 space:{beat:.25,lead:[76,0,83,0,81,0,79,0,74,0,81,0,79,0,76,0,72,0,79,0,77,0,76,0,74,0,78,0,83,0,79,0],bass:[45,45,47,47,48,48,43,43]}
});
const EFFECT_PATTERNS=Object.freeze({
 ready:[[330,.09,0,'triangle']],
 go:[[523,.07,0,'square'],[784,.13,.075,'triangle']],
 good:[[392,.09,0,'triangle'],[523,.08,.055,'triangle']],
 perfect:[[523,.07,0,'square'],[659,.07,.045,'triangle'],[1047,.12,.09,'triangle']],
 charge:[[523,.08,0,'triangle'],[784,.10,.065,'triangle'],[1047,.11,.14,'triangle']],
 super:[[130,.13,0,'triangle',65],[330,.12,.025,'sawtooth',880],[784,.17,.10,'square',1568],[1319,.23,.20,'triangle']],
 miss:[[330,.10,0,'triangle',155],[175,.13,.09,'triangle',80]],
 discovery:[[784,.075,0,'triangle'],[988,.08,.075,'triangle'],[1175,.17,.155,'triangle']],
 milestone:[[523,.10,0,'triangle'],[659,.10,.10,'triangle'],[784,.10,.20,'triangle'],[1047,.22,.30,'triangle']],
 record:[[659,.09,0,'square'],[784,.09,.09,'triangle'],[988,.09,.18,'triangle'],[1319,.20,.27,'triangle']],
 claim:[[523,.07,0,'triangle'],[1047,.13,.08,'triangle']],
 finish:[[392,.12,0,'triangle'],[330,.12,.12,'triangle'],[262,.20,.24,'triangle']],
 voice0:[[260,.09,0,'triangle',390]],voice1:[[310,.10,0,'triangle',180]],voice2:[[160,.085,0,'triangle',230],[245,.10,.07,'triangle',145]],voice3:[[520,.075,0,'triangle',780],[784,.09,.07,'triangle',1047]],voice4:[[145,.11,0,'triangle',100],[210,.08,.08,'triangle',135]],voice5:[[410,.08,0,'triangle',325],[660,.07,.09,'triangle',530]],voice6:[[330,.09,0,'triangle',460],[520,.11,.1,'triangle',360]],voice7:[[185,.11,0,'triangle',255],[290,.08,.11,'triangle',170]],voice8:[[380,.055,0,'triangle',550],[480,.055,.06,'triangle',640]],voice9:[[105,.14,0,'triangle',190],[155,.11,.12,'triangle',80]],voice10:[[295,.075,0,'sine',420],[440,.065,.075,'triangle',350]],voice11:[[140,.14,0,'triangle',95],[175,.10,.13,'triangle',120]]
});
const midiHz=n=>440*2**((n-69)/12);
function audioScene(state,ready,alt,visible,enabled){
 if(!visible||!enabled)return null;
 if(state==='home'||state==='select')return 'home';
 if(state==='play'&&!ready)return alt>=100000?'space':'play';
 return null;
}
class JumpAudio{
 constructor(factory){this.factory=factory;this.ctx=null;this.musicBus=null;this.fxBus=null;this.mode=null;this.next=0;this.step=0;this.voices=new Set();this.active=true;this.bgm=true;this.effects=true;this.pending=false;}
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
 stopKind(kind){for(const v of this.voices){if(kind&&v.kind!==kind)continue;try{v.o.stop();v.o.disconnect();v.g.disconnect()}catch{}this.voices.delete(v)}}
 stopAll(){this.stopKind();this.mode=null;this.step=0;this.next=0}
 setActive(active){this.active=!!active;if(!this.active)this.stopAll()}
 setMode(mode){
  if(!this.active||!this.bgm||!MUSIC_PATTERNS[mode])mode=null;
  if(this.mode===mode)return;
  this.stopKind('music');this.mode=mode;this.step=0;this.next=(this.ctx?.currentTime??0)+.025;
 }
 tone(kind,freq,at,duration,type,volume,end){
  if(!this.active||this.ctx?.state!=='running'||this.voices.size>=48)return;
  if(kind==='music'&&!this.bgm||kind==='fx'&&!this.effects)return;
  try{const ctx=this.ctx,o=ctx.createOscillator(),g=ctx.createGain(),t=Math.max(ctx.currentTime+.003,at),v={o,g,kind};
   o.type=type;o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration*.83);
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+Math.min(.012,duration*.2));g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   o.connect(g);g.connect(kind==='music'?this.musicBus:this.fxBus);this.voices.add(v);
   o.onended=()=>{this.voices.delete(v);try{o.disconnect();g.disconnect()}catch{}};
   o.start(t);o.stop(t+duration+.012);
  }catch{}
 }
 cue(name){if(!this.active||!this.effects||this.ctx?.state!=='running')return;const notes=EFFECT_PATTERNS[name];if(!notes)return;
  const t=this.ctx.currentTime;for(const [f,d,offset,type,end] of notes)this.tone('fx',f,t+offset,d,type,type==='square'?.10:.19,end);
 }
 pump(){
  if(!this.active||!this.bgm||!this.mode||this.ctx?.state!=='running')return;
  const song=MUSIC_PATTERNS[this.mode],now=this.ctx.currentTime;
  if(this.next<now-.12)this.next=now+.025; // Never replay a backlog after stalls.
  for(let i=0;i<4&&this.next<now+.085;i++){
   const n=this.step%song.lead.length,lead=song.lead[n],t=this.next;
   if(lead)this.tone('music',midiHz(lead),t,song.beat*.72,this.mode==='space'?'sine':'triangle',.20);
   if(n%4===0)this.tone('music',midiHz(song.bass[Math.floor(n/4)%song.bass.length]),t,song.beat*2.6,'triangle',.19);
   if(n%4===2&&this.mode!=='space')this.tone('music',midiHz(song.bass[Math.floor(n/4)%song.bass.length]+12),t,song.beat*.55,'square',.05);
   this.step=(this.step+1)%song.lead.length;this.next+=song.beat;
  }
 }
}
