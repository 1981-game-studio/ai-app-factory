// Jump Up: offline, bounded highlight capture primitives. No DOM hooks or permissions.
// Integration and Android encoding are separate; do not load this module into gameplay yet.
export function createHighlightBuffer({durationMs=15000,fps=10}={}) {
  if(!Number.isFinite(durationMs)||durationMs<1000||durationMs>15000||!Number.isInteger(fps)||fps<1||fps>15) throw new RangeError('Invalid highlight limits');
  const interval=1000/fps, capacity=Math.ceil(durationMs/interval)+1;
  const frames=[], events=[]; let last=-Infinity;
  const valid=t=>Number.isFinite(t)&&t>=0;
  function prune(t) {
    while(frames.length&&(frames[0].time<t-durationMs||frames.length>capacity)) frames.shift();
    while(events.length&&(events[0].time<t-durationMs||events.length>128)) events.shift();
  }
  return {
    reset(){frames.length=0;events.length=0;last=-Infinity},
    due(t){return valid(t)&&t>=last+interval-0.001},
    push(t,frame){
      if(!valid(t)||frame==null||t<last+interval-0.001)return false;
      frames.push({time:t,frame});last=t;prune(t);return true;
    },
    mark(t,type){
      const priority={gag:4,super:3,record:2,miss:1};
      if(!valid(t)||!Object.hasOwn(priority,type)||t<last-durationMs||t<(events.at(-1)?.time??0))return false;
      events.push({time:t,type,priority:priority[type]});prune(Math.max(t,last));return true;
    },
    clip(){
      if(!frames.length)return null;
      const end=frames.at(-1).time,start=frames[0].time;
      const event=events.filter(e=>e.time>=start&&e.time<=end).sort((a,b)=>b.priority-a.priority||b.time-a.time)[0]??null;
      return {frames:frames.slice(),event:event&&{...event},durationMs:end-start,fps};
    },
    get size(){return frames.length}
  };
}

// A 180x320 target at 10 fps uses at most ~35 MB of RGBA frame storage.
// Capture only the game canvas, not the screen, advertisements or other apps.
export function capturePortraitFrame(source,target) {
  const ctx=target.getContext('2d',{willReadFrequently:true});
  if(!ctx||!source.width||!source.height)return null;
  const scale=Math.min(target.width/source.width,target.height/source.height);
  const w=Math.round(source.width*scale),h=Math.round(source.height*scale);
  ctx.fillStyle='#17243e';ctx.fillRect(0,0,target.width,target.height);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(source,Math.floor((target.width-w)/2),Math.floor((target.height-h)/2),w,h);
  return ctx.getImageData(0,0,target.width,target.height);
}
