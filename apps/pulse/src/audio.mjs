let audio,master,enabled=true,voices=0;
export function setSound(value){enabled=Boolean(value);if(master)master.gain.value=enabled?.16:0;}
export function unlockSound(){if(!enabled)return;try{if(!audio){const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return;audio=new A();master=audio.createGain();master.gain.value=.16;master.connect(audio.destination);}if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
export function playCore(type=0,combo=0){if(!enabled||!audio||audio.state!=='running'||voices>=12)return;
const spec=[[440,180,.14,'sine'],[170,45,.24,'triangle'],[680,340,.16,'triangle'],[110,35,.3,'sine']][type]||[440,180,.14,'sine'];
const t=audio.currentTime,shift=1+Math.min(combo,30)*.018;
const osc=audio.createOscillator(),gain=audio.createGain();osc.type=spec[3];osc.frequency.setValueAtTime(spec[0]*shift,t);osc.frequency.exponentialRampToValueAtTime(spec[1]*shift,t+spec[2]);gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.22,t+.012);gain.gain.exponentialRampToValueAtTime(.001,t+spec[2]);osc.connect(gain);gain.connect(master);voices++;osc.onended=()=>{voices--;osc.disconnect();gain.disconnect();};osc.start(t);osc.stop(t+spec[2]+.01);}
export function pauseSound(){if(audio&&audio.state==='running')audio.suspend().catch(()=>{});}
