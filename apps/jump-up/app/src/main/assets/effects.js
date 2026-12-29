'use strict';
// v0.6.0: independent scrolling artwork and damped seesaw feedback.
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function boardMotion(u,age,quality,turn,half,demo=false,superJump=false,quiet=false){
 const p=clamp(u,0,1),t=Math.max(0,age)/1000,sign=turn===0?1:-1;
 const hit=demo?0:quality==='perfect'?(superJump&&!quiet?1.45:1):quality==='good'?.72:quality==='miss'?.45:0;
 const swing=demo?6:Math.sin(Math.PI*p)*7+hit*20*Math.exp(-5.4*t)*Math.sin(t*23);
 const bend=demo?0:hit*5*Math.exp(-9*t)*Math.sin(t*34);
 const shake=demo||quiet?0:hit*Math.exp(-16*t)*Math.sin(t*73)*3;
 return {slope:sign*clamp(swing,-23,23)/Math.max(1,half),bend,shake};
}
function deckY(m,x,half){return m.slope*x+m.bend*(x/Math.max(1,half))**2}
// Each cloud has a stable altitude, horizontal position, depth, scale and source cell.
// They can be revisited on descent; nothing wraps or replaces the full screen.
const CLOUD_NODES=Object.freeze(Array.from({length:34},(_,i)=>{
 const a=[85,130,190,250,320,400,490,610,760,950,1200,1600,2200,3000,4300,6200,8800][Math.floor(i/2)];
 return {alt:a*(i%2?1.10:1),x:i%2?.98:.02,depth:i%3===0?.62:1,scale:.57+(i%5)*.07,cell:(i*5+1)%6,flip:([1,2,4].includes((i*5+1)%6))!==(i%2===1)};
}));
function skyBlend(m){return {cloud:ease(120,350,m)*(1-ease(8500,12000,m)),space:ease(70000,100000,m)}}
function layerY(alt,frame,h,depth=1){return frame.boardBase+(frame.offset-worldHeight(alt,h))*depth}
function visibleBand(y,height,h){return y<h&&y+height>0}
let worldCache=null;
function worldTextures(){if(worldCache)return worldCache;
 if(!art.ready||typeof document==='undefined')return null;
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 // The sky panorama has a fixed lower-edge mask.
 const stars=make(480,854),s=stars.getContext('2d');s.drawImage(art.sky,480,0,480,854,0,0,480,854);
 s.globalCompositeOperation='destination-in';const mask=s.createLinearGradient(0,0,0,854);mask.addColorStop(0,'#000');mask.addColorStop(.77,'#000');mask.addColorStop(1,'#0000');s.fillStyle=mask;s.fillRect(0,0,480,854);
 worldCache={stars};return worldCache;
}
function drawCloudNode(q,node,w,h,frame){
 const size=Math.min(w,h*.85,600)*node.scale*(node.depth<1?.86:1),y=layerY(node.alt,frame,h,node.depth)-size*.5;
 if(!visibleBand(y,size,h))return;
 const x=w*node.x-size*.5;
 q.save();q.globalAlpha=node.depth<1?.58:.94;q.imageSmoothingEnabled=false;
 if(node.flip){q.translate(x+size,y);q.scale(-1,1);q.drawImage(art.clouds,(node.cell%3)*256,Math.floor(node.cell/3)*256,256,256,0,0,size,size)}
 else q.drawImage(art.clouds,(node.cell%3)*256,Math.floor(node.cell/3)*256,256,256,x,y,size,size);
 q.restore();
}
function worldCover(q,img,w,h,y){
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale;
 q.drawImage(img,(iw-sw)/2,ih-sh,sw,sh,0,y,w,h);
}
// Ground is bottom-anchored to the same world plane. Overscan prevents tiny
// jumps exposing a strip of sky. Feather AFTER cover cropping so wide screens
// cannot crop away the soft edge. Cache only the current viewport and source.
function groundLayerLayout(h,offset){
 const overscan=Math.ceil(h*.20),feather=Math.max(1,Math.round(h*.12)),height=h+overscan,y=offset-overscan;
 return {overscan,feather,height,y,visible:y<h&&y+height>0};
}
let groundLayerCache=null;
function drawGroundLayer(q,img,w,h,offset){
 const p=groundLayerLayout(h,offset);
 if(w<=0||h<=0||!p.visible)return;
 if(typeof document==='undefined'){worldCover(q,img,w,p.height,p.y);return}
 if(!groundLayerCache||groundLayerCache.img!==img||groundLayerCache.w!==w||groundLayerCache.h!==h){
  const c=document.createElement('canvas');c.width=w;c.height=p.height;
  const g=c.getContext('2d');g.imageSmoothingEnabled=Boolean(art.ground);
  worldCover(g,img,w,p.height,0);
  const mask=g.createLinearGradient(0,0,0,p.feather);
  mask.addColorStop(0,'rgba(0,0,0,0)');mask.addColorStop(1,'rgba(0,0,0,1)');
  g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,w,p.height);
  groundLayerCache={img,w,h,c};
 }
 q.drawImage(groundLayerCache.c,0,p.y,w,p.height);
}
// Far-field scenery fades and moves only with world position; never follows elapsed time.
function sceneryWeights(frame,h){
 const alt=worldAltitude(frame.boardBase+frame.offset-h*.5,h);
 return {strato:ease(1800,6000,alt)*(1-ease(18000,70000,alt)),
         orbit:ease(25000,85000,alt)*(1-ease(230000,1800000,alt)),
         nebula:ease(300000,4000000,alt)*.82,alt};
}
function drawFarScenery(q,w,h,frame){
 const weights=sceneryWeights(frame,h);
 const layers=[['strato',1800,70000],['orbit',25000,1800000],['nebula',300000,MAX_HEIGHT]];
 for(const [key,lo,hi] of layers){
  const img=art.scenery?.[key],alpha=weights[key];if(!img||alpha<=0||w<=0||h<=0)continue;
  const progress=clamp(Math.log(Math.max(lo,weights.alt)/lo)/Math.log(hi/lo),0,1);
  q.save();q.globalAlpha=alpha;q.imageSmoothingEnabled=true;
  worldCover(q,img,w,h*1.22,-h*.22*(1-progress));q.restore();
 }
}
function drawSkyEncounter(q,node,frame,w,h,t,top=0){
 const p=skyObjectPose(node,frame,w,h,t);
 if(!art.objects||!p||p.x+p.w<=0||p.x>=w||p.y+p.h<=top||p.y>=h)return;
 q.save();q.beginPath();q.rect(0,top,w,Math.max(0,h-top));q.clip();q.globalAlpha=p.alpha;q.imageSmoothingEnabled=false;
 if(p.flip){q.translate(p.x+p.w,p.y);q.scale(-1,1);q.drawImage(art.objects,p.sx,p.sy,p.sw,p.sh,0,0,p.w,p.h)}
 else q.drawImage(art.objects,p.sx,p.sy,p.sw,p.sh,p.x,p.y,p.w,p.h);
 q.restore();
}
// A lightweight, deterministic city layer fills the transition above the
// illustrated lot. Fixed world positions, two parallax depths; no tile swaps.
const CITY_BANDS=Object.freeze([
 {depth:.48,count:17,color:'#91b0c6',roof:'#b7cbd5',min:.09,max:.25,base:.15},
 {depth:.78,count:12,color:'#7799b5',roof:'#a2b8cb',min:.12,max:.32,base:.25}
]);
function cityLayerPose(b,frame,h){
 const offset=Math.max(0,frame.offset),base=h*b.base+offset*b.depth;
 return {base,alpha:ease(h*.035,h*.20,offset)*(1-ease(h*.85,h*1.65,offset))*.78};
}
function drawCityHorizon(q,w,h,frame){
 if(w<=0||h<=0)return;
 for(let j=0;j<CITY_BANDS.length;j++){
  const b=CITY_BANDS[j],p=cityLayerPose(b,frame,h);
  if(p.alpha<=0||p.base-h*b.max>=h)continue;
  q.save();q.globalAlpha=p.alpha;
  const cell=w/b.count;
  for(let i=0;i<b.count;i++){
   const seed=((i*37+j*19+11)%23)/22,x=Math.floor(i*cell),bw=Math.ceil(cell*(.82+seed*.15));
   const bh=Math.round(h*(b.min+(b.max-b.min)*seed)),y=Math.round(p.base-bh);
   q.fillStyle=b.color;q.fillRect(x,y,bw,bh);
   q.fillStyle=b.roof;q.fillRect(x,y,bw,Math.max(1,Math.round(h*.004)));
   if(j===1&&bw>=16&&bh>=20){
    q.fillStyle='#aebfcc';const step=Math.max(7,Math.round(h*.025));
    for(let yy=y+step;yy<p.base-step*.5;yy+=step)for(let xx=x+4;xx<x+bw-4;xx+=Math.max(7,Math.round(bw/3)))q.fillRect(xx,yy,3,3);
   }
  }
  q.restore();
 }
}
// Ease the entire panorama at both viewport boundaries, including its formerly hard top edge.
function panoramaVisibility(y,height,h){
 if(!Number.isFinite(y)||height<=0||h<=0)return 0;
 return ease(0,h*.32,y+height)*(1-ease(-h*.22,h,y));
}
function atmosphere(q,w,h,t,frame,node=null,top=0,theme='day'){
 // Sample the sky at its world position: the same colors and objects return on descent.
 const gradient=q.createLinearGradient(0,0,0,h);
 for(let i=0;i<=6;i++){const p=i/6,alt=worldAltitude(frame.boardBase+frame.offset-p*h,h);gradient.addColorStop(p,skyColor(alt))}
 q.fillStyle=gradient;q.fillRect(0,0,w,h);
 if(!art.ready)return;
 const tex=worldTextures(),off=frame.offset;
 // A single world-anchored space panorama. Its lower edge is around the upper atmosphere.
 const cosmicTop=layerY(150000,frame,h)-h*.67,cosmicH=h*2.15;
 if(tex&&visibleBand(cosmicTop,cosmicH,h)){
  const alpha=panoramaVisibility(cosmicTop,cosmicH,h);
  if(alpha>0){q.save();q.globalAlpha=alpha;q.imageSmoothingEnabled=false;worldCover(q,tex.stars,w,cosmicH,cosmicTop);q.restore()}
 }
 drawFarScenery(q,w,h,frame);
 drawCityHorizon(q,w,h,frame);
 // Distant fixed stars, not a repeating viewport pattern.
 q.save();for(let i=0;i<64;i++){const altitude=30000*Math.pow(5.3,i/63),y=layerY(altitude,frame,h,.85);if(y<0||y>h)continue;q.globalAlpha=ease(25000,80000,altitude)*.68;const x=(i*137+31)%Math.max(1,w),s=i%9===0?2:1;pixel(q,x,y,s,s,i%3?'#dbe8ff':'#ffe6a2')}q.restore();
 for(const node of CLOUD_NODES)if(node.depth<1)drawCloudNode(q,node,w,h,frame);
 // Neighborhood lot belongs to the same ground plane as the seesaw.
 if(groundLayerLayout(h,off).visible){const ground=art.ground||art.roof;q.imageSmoothingEnabled=Boolean(art.ground);drawGroundLayer(q,ground,w,h,off)}
 for(const node of CLOUD_NODES)if(node.depth===1)drawCloudNode(q,node,w,h,frame);
 // Generated transparent pixel art replaces the fixed aircraft and drawn bird icons.
 // Background layer only; no collision, scoring, camera, or timing side effects.
 const tint=themeTint(theme,frame.meters);
 if(tint.alpha>0){q.save();q.globalAlpha=tint.alpha;q.fillStyle=tint.color;q.fillRect(0,0,w,h);q.restore()}
 drawDeepSpace(q,w,h,frame,top);
 drawSkyEncounter(q,node,frame,w,h,t,top);
 if(off<h*.32){q.save();q.globalAlpha=(1-ease(0,h*.32,off))*.7;for(let i=0;i<13;i++){const x=((i*71+t*.017)%(w+25))-12,y=((i*119+t*.011+off)%(h+30))-15;pixel(q,x,y,3,2,'#ffc2de');pixel(q,x+2,y-1,2,1,'#ffedf4')}q.restore()}
}
function paintBoard(q,cx,base,half,m){
 if(half<1)return;const dy=x=>deckY(m,x,half);q.save();q.translate(cx+m.shake,base);
 q.fillStyle='#28213a55';q.beginPath();q.ellipse(0,23,33,5,0,0,Math.PI*2);q.fill();
 // Wooden fulcrum and metal pivot, under the real deck.
 q.fillStyle='#473043';q.beginPath();q.moveTo(-15,21);q.lineTo(-8,1);q.lineTo(8,1);q.lineTo(15,21);q.closePath();q.fill();
 pixel(q,-12,18,24,4,'#a87551');pixel(q,-9,13,18,3,'#704755');pixel(q,-5,4,10,5,'#e5c494');
 for(let x=-half;x<half;x+=2){const y=Math.round(dy(x));pixel(q,x,y-6,2,12,'#523143');pixel(q,x,y-7,2,8,'#cb8652');pixel(q,x,y-7,2,2,'#ffe0a0');pixel(q,x,y-1,2,2,'#a65f46');pixel(q,x,y+3,2,2,'#754456');if((x+half)%18===0){pixel(q,x,y-5,5,1,'#9b5b43')}}
 for(const x of [-half+9,half-11]){const y=dy(x);pixel(q,x-2,y-5,4,3,'#e9d8bb');pixel(q,x-1,y-4,2,1,'#775a57')}
 q.restore();
}
function comboWind(q,w,h,t,frame,combo,superJump,hudSafe){
 if(frame.arc<.06||frame.offset<1)return;const power=Math.min(1,combo/25),n=10+Math.round(power*17)+(superJump?9:0),dir=frame.u<.5?1:-1,span=Math.max(1,h-hudSafe);
 q.save();q.beginPath();q.rect(0,hudSafe,w,span);q.clip();q.globalAlpha=Math.min(.68,.18+frame.offset/h*.2+power*.25);
 for(let i=0;i<n;i++){const x=(i*67+13)%w,y=hudSafe+((i*43+t*(.18+power*.32+(superJump?.24:0))*dir)%span+span)%span;pixel(q,x,y,i%5===0?2:1,8+(i%4)*4+power*22,superJump&&i%3===0?'#ffd56e':'#f8f6ff')}
 q.restore();
}
function superAura(q,x,foot,scale,u,t,hudSafe){
 if(u<0||u>.82||scale<=0)return;const power=(1-ease(.65,.82,u))*(.8+.2*Math.sin(t*.018)),r=31*scale;
 q.save();q.beginPath();q.rect(0,hudSafe,q.canvas.width,Math.max(0,q.canvas.height-hudSafe));q.clip();q.globalAlpha=.65*power;
 // Pixel embers and flame tongues, behind the original unchanged character sprite.
 for(let i=0;i<26;i++){const a=i*2.39996+t*.002,yy=((i*17+t*.055)%70)*scale,xx=x+Math.cos(a)*r*(.6+.4*Math.sin(i*2.1));const size=(2+i%3)*scale;pixel(q,xx,foot-yy,size,size,i%3===0?'#fff7c0':i%3===1?'#ffd047':'#f99a39')}
 for(let i=0;i<12;i++){const xx=x+(i-5.5)*4.5*scale,hh=(9+Math.sin(t*.023+i*2)*5+(i%3)*4)*scale;pixel(q,xx,foot+3,4*scale,hh,'#e88a30');pixel(q,xx+scale,foot,2*scale,hh*.7,'#ffe17a')}
 q.restore();
}
// A bounded, directional rocket wake follows the actual rising character.
function superBoostPose(u,age){
 if(!Number.isFinite(u)||!Number.isFinite(age)||u<0||u>=.55||age<0)return null;
 const launch=1-ease(80,540,age),rise=(1-ease(.28,.55,u))*.85;
 return {launch,rise,length:22+rise*52+launch*20};
}
function drawSuperBoost(q,w,h,x,foot,scale,u,age,hudSafe=0,quiet=false){
 const p=superBoostPose(u,age);
 if(quiet||!p||!Number.isFinite(scale)||scale<=0||h<=hudSafe||w<=0||foot<hudSafe-80*scale||foot>h+80*scale)return;
 q.save();q.beginPath();q.rect(0,hudSafe,w,h-hudSafe);q.clip();
 // Gold core and two tapered exhaust ribbons, behind the atlas.
 q.globalAlpha=.65*p.rise;
 for(let j=0;j<3;j++){
  const half=(12-j*3)*scale,length=p.length*scale*(1-j*.19);
  q.fillStyle=['#ef8d40','#ffd46e','#fff5bf'][j];
  q.beginPath();q.moveTo(x-half,foot-4*scale);q.lineTo(x+half,foot-4*scale);q.lineTo(x,foot+length);q.closePath();q.fill();
 }
 // Deterministic speed streaks recede downward without shifting the camera.
 for(let i=0;i<18;i++){
  const dir=i%2?1:-1,spread=(19+(i*13%41))*scale;
  const phase=(i*23+age*.19)%90/90,yy=foot+(phase*92-18)*scale,xx=x+dir*spread;
  const length=(8+phase*20)*scale*p.rise;
  q.globalAlpha=(1-phase)*p.rise*.7;
  pixel(q,xx,yy,Math.max(1,scale*(i%4===0?2:1)),Math.max(1,length),i%3?'#fff3bc':'#ffb44f');
 }
 // Short local launch star, not a screen flash.
 if(p.launch>0){
  q.globalAlpha=p.launch*.65;q.strokeStyle='#fff5c2';q.lineWidth=Math.max(1,scale*2);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,d=(12+(1-p.launch)*36)*scale;
   q.beginPath();q.moveTo(x+Math.cos(a)*d,foot+Math.sin(a)*d*.6);
   q.lineTo(x+Math.cos(a)*(d+9*scale),foot+Math.sin(a)*(d+9*scale)*.6);q.stroke();
  }
 }
 q.restore();
}
// A short world-space launch shockwave. It never covers HUD or changes camera/input.
function superLaunchFX(q,w,h,x,y,age,hudSafe=0,reduced=false){
 if(reduced||!Number.isFinite(age)||age<0||age>=480||h<=hudSafe||y<hudSafe-30||y>h+40)return;
 const p=age/480,k=1-p,r=12+Math.min(w*.43,150)*p;
 q.save();q.beginPath();q.rect(0,hudSafe,w,h-hudSafe);q.clip();
 for(let i=0;i<2;i++){
  q.globalAlpha=k*(i===0?.7:.35);q.strokeStyle=i===0?'#fff3ab':'#ffb647';q.lineWidth=i===0?3:2;
  q.beginPath();q.ellipse(x,y,r*(1-i*.22),Math.max(3,r*.24*(1-i*.22)),0,0,Math.PI*2);q.stroke();
 }
 q.globalAlpha=k*.7;
 for(let i=0;i<12;i++){const a=i*Math.PI/6,dx=Math.cos(a)*r,dy=Math.sin(a)*r*.32;pixel(q,x+dx,y+dy,3,3,i%2?'#ffe17a':'#fff3ab')}
 q.restore();
}
// Presentation-only tiers: every fifth successful landing, with SUPER taking priority.
function impactFeedbackTier(quality,combo,superJump=false){
 if(quality!=='perfect'&&quality!=='good')return 'normal';
 if(quality==='perfect'&&superJump)return 'super';
 if(!Number.isInteger(combo)||combo<5||combo%5!==0)return 'normal';
 return combo>=15?'combo-15':combo>=10?'combo-10':'combo-5';
}
function impactHaptic(quality,combo,superJump=false,reduced=false){
 const tier=impactFeedbackTier(quality,combo,superJump);
 if(!reduced){
  if(tier==='super')return [32,25,45];
  if(tier==='combo-15')return [22,18,28];
  if(tier==='combo-10')return [18,16,24];
  if(tier==='combo-5')return [14,14,18];
 }
 return quality==='perfect'?24:quality==='good'?9:35;
}
function impactFX(q,x,y,age,quality,seed,combo=0,superJump=false,reduced=false,w=0,h=0,hudSafe=0){
 const perfect=quality==='perfect',bad=quality==='miss',duration=perfect?(superJump?680:520):360;if(age<0||age>duration||!quality)return;const p=age/duration,k=1-p,color=bad?'#ff7893':perfect?'#fff6ab':'#c6ffdd',strength=perfect?1+Math.min(.45,combo*.016)+(superJump?.65:0):.72;
 const tier=impactFeedbackTier(quality,combo,superJump),celebrate=tier.startsWith('combo-'),accentColor=tier==='combo-15'?'#ffb65c':tier==='combo-10'?'#b8edff':'#ffe5a0';
 const bounded=w>0&&h>0;
 if(!Number.isFinite(age)||!Number.isFinite(x)||!Number.isFinite(y)||(bounded&&(hudSafe>=h||y<hudSafe-30||y>h+30)))return;
 q.save();if(bounded){q.beginPath();q.rect(0,Math.max(0,hudSafe),w,h-Math.max(0,hudSafe));q.clip()}
 q.globalAlpha=k*k;q.strokeStyle=color;q.lineWidth=perfect?2.5:1.5;q.beginPath();q.ellipse(x,y,10+p*58*strength,3+p*15*strength,0,0,Math.PI*2);q.stroke();if(perfect&&!reduced){q.globalAlpha=k*.42;q.beginPath();q.ellipse(x,y,7+p*37*strength,2+p*10*strength,0,0,Math.PI*2);q.stroke();q.globalAlpha=k*k}
 for(let i=0;i<(reduced?0:perfect?(superJump?36:celebrate?24:18):bad?6:10);i++){const a=(i*2.39996+seed*.37),speed=(20+(i*17%33))*strength,px=x+Math.cos(a)*speed*p,py=y+Math.sin(a)*speed*p*.6-18*p+26*p*p,s=2+(i%3);pixel(q,px,py,s,s,color);if(perfect&&i%4===0){pixel(q,px-s,py+1,s*3,1,'#fff');pixel(q,px+1,py-s,1,s*3,'#fff')}}
 // Local impact accent: a bright contact core, expanding gold arcs and a distinct super tier.
 if(perfect&&!reduced){
  const boosted=superJump||combo>=15,accent=superJump?'#ffb34f':'#ffe29a';
  q.globalAlpha=k*.65;q.strokeStyle=accent;q.lineWidth=superJump?3:2;
  const rx=14+p*64*strength,ry=4+p*18*strength;
  for(const a of [0,Math.PI]){q.beginPath();q.ellipse(x,y,rx,ry,0,a-.58,a+.58);q.stroke()}
  if(boosted&&age<260){
   q.globalAlpha=(1-age/260)*.78;q.fillStyle='#fff7d6';
   const r=9+age*.15;
   for(const dir of [-1,1]){q.beginPath();q.moveTo(x+dir*r,y-5);q.lineTo(x+dir*(r+12),y-14);q.lineTo(x+dir*(r+7),y-3);q.lineTo(x+dir*(r+16),y+1);q.lineTo(x+dir*r,y+5);q.closePath();q.fill()}
  }
  if(age<95){q.globalAlpha=(1-age/95)*.7;q.fillStyle='#fff9df';q.beginPath();q.ellipse(x,y,12+age*.035,3,0,0,Math.PI*2);q.fill()}
 }
 if(!reduced&&perfect&&age<150){q.globalAlpha=(1-age/150)*.9;for(let i=0;i<8;i++){const a=i*Math.PI/4,r=8+age*.16;pixel(q,x+Math.cos(a)*r,y+Math.sin(a)*r*.45,3,3,i%2?'#fff':'#ffcf56')}}
 if(celebrate&&!reduced&&age<260){
  // Short paired side streaks, not a full-screen flash.
  const n=tier==='combo-15'?3:tier==='combo-10'?2:1;
  q.globalAlpha=(1-age/260)*.75;q.fillStyle=accentColor;
  for(let i=0;i<n;i++)for(const dir of [-1,1]){
   const d=18+age*.12+i*9;
   q.fillRect(x+dir*d-(dir<0?8:0),y-9-i*4,8,2);
  }
 }
 if(!reduced&&age<180){q.globalAlpha=(1-age/180)*.6;for(let i=0;i<6;i++){const dir=i%2?1:-1,d=4+age*.11+(i%3)*5;pixel(q,x+dir*d,y-3-i%3*3,5,3,'#f2d8d6')}}q.restore();
}

function drawRecordFlag(q,record,frame,w,h,top,caption){
 const p=recordFlagPose(record,frame,w,h,top);if(!p)return;
 q.save();q.beginPath();q.rect(0,top,w,Math.max(0,h-top));q.clip();
 const x=Math.round(p.x),y=Math.round(p.y),fw=p.width;
 q.globalAlpha=.72;q.strokeStyle='#ffe7a0';q.lineWidth=1;q.setLineDash([5,6]);q.beginPath();q.moveTo(Math.max(8,x-fw),y);q.lineTo(Math.min(w-8,x+fw),y);q.stroke();q.setLineDash([]);q.globalAlpha=1;
 pixel(q,x-1,y-25,3,26,'#573c43');pixel(q,x,y-25,1,25,'#ffe6b0');
 pixel(q,x+2,y-24,24,15,'#60404b');pixel(q,x+3,y-23,22,12,'#ffc34f');pixel(q,x+5,y-22,18,2,'#fff0a2');pixel(q,x+3,y-14,22,3,'#cc762e');
 q.font='bold 11px system-ui';q.textAlign='right';q.textBaseline='bottom';q.lineWidth=3;q.strokeStyle='#29243d';q.strokeText(caption,x-7,y-5);q.fillStyle='#fff1b6';q.fillText(caption,x-7,y-5);q.restore();
}
function drawFlightTrail(q,g,frame,x,foot,scale,variant,flip,color,clock,hudSafe,reduced){
 const ghosts=flightGhosts(g,frame,q.canvas.height,scale,reduced);if(!ghosts.length)return;
 q.save();q.beginPath();q.rect(0,hudSafe,q.canvas.width,Math.max(0,q.canvas.height-hudSafe));q.clip();
 const studentCue=variant===STUDENT_CHARACTER?studentFlightCue(g,reduced):'';
 for(const p of ghosts){q.globalAlpha=p.alpha;const id=animationFrame({flying:true,demo:false,u:p.u,age:0,clock,last:g.last,combo:g.combo,variant,studentCue,superJump:g.superJump});sprite(q,x,foot+p.dy,scale,color,'stand',flip,variant,id,false)}
 q.restore();
}
function drawStudentStudyEffect(q,x,foot,scale,age,frame,hudSafe,cue,flying,flip){
 const sweat=cue==='stratosphere'&&flying&&frame.u>.68&&frame.u<.88;
 const spark=cue==='super'&&(flying?frame.u>.31&&frame.u<.68:age>=360&&age<760);
 if(!sweat&&!spark)return;
 const direction=flip?-1:1,k=Math.max(1,Math.round(scale*2));
 const px=Math.round(x+direction*25*scale),py=Math.round(foot-(spark?94:86)*scale);
 if(px-3*k<0||px+4*k>q.canvas.width||py-3*k<hudSafe)return;
 q.save();
 if(sweat){
  q.globalAlpha=.76;
  pixel(q,px,py,k,2*k,'#e0f9ff');
  pixel(q,px-k,py+2*k,3*k,3*k,'#88d9ff');
  pixel(q,px,py+2*k,k,k,'#fff');
 }else{
  q.globalAlpha=.86;
  pixel(q,px-k,py,3*k,k,'#ffde8e');
  pixel(q,px,py-k,k,3*k,'#ffde8e');
  pixel(q,px,py,k,k,'#fff6d6');
 }
 q.restore();
}
// Original small pixel props: stable IDs match CHAR_NAMES; student keeps her existing animation.
const COMIC_PROPS=Object.freeze([
 {name:'불꽃 응원봉',colors:['#6b3545','#ff7d69','#fff0ad'],rows:['...22...','..2332..','..2332..','...22...','...11...','...11...','...11...','...11...']},
 {name:'파란 게임패드',colors:['#344b83','#84ccff','#f0f7ff'],rows:['........','..2222..','.211112.','21311312','21111112','21222212','.2....2.','........']},
 {name:'용팔이 안경',colors:['#432d42','#e8c3a2','#b9ecff'],rows:['........','111..111','13311331','13311331','111..111','........','........','........']},
 {name:'아이돌 응원봉',colors:['#9c417d','#ffa9e2','#fff3bd'],rows:['.22..22.','23322332','23333332','.233332.','..2332..','...22...','...11...','...11...']},
 {name:'김부장 결재 서류',colors:['#536a94','#f7eee0','#e97571'],rows:['.222222.','.211112.','.222222.','.211112.','.222222.','.233322.','.233322.','.222222.']},
 null,
 {name:'요구르트병',colors:['#bc7b52','#f9deaf','#fff4df'],rows:['..1111..','..3333..','...33...','..2222..','.233332.','.232232.','.233332.','..2222..']},
 {name:'치킨 다리',colors:['#9d503b','#efad5b','#fff0cb'],rows:['...222..','..22222.','.222222.','.22222..','..222...','..11....','.333....','.33.....']},
 {name:'택배 상자',colors:['#855739','#dca36d','#f9dca6'],rows:['..3333..','.332233.','33322333','22211222','22211222','22211222','22211222','11111111']},
 {name:'덤벨',colors:['#546083','#bcc9db','#edf3ff'],rows:['.1....1.','121..121','12211221','12233221','12233221','12211221','121..121','.1....1.']},
 {name:'키보드',colors:['#59628a','#9d88f4','#f5e7ff'],rows:['........','11111111','12323231','13232321','12323231','13233321','11111111','........']},
 {name:'예비군 전투모',colors:['#465b48','#95a66e','#cfcb8c'],rows:['..2222..','.223322.','22211222','22332222','22112222','11111111','..111111','........']}
].map(p=>p?Object.freeze({...p,rows:Object.freeze(p.rows),colors:Object.freeze(p.colors)}):null));

// Each character has a distinct visual joke, not a shared floating-prop animation.
// Small pixel panels remain optional, visual-only and bounded away from HUD.
const COMIC_EXTRAS=Object.freeze({
 miniBot:{colors:['#14283b','#ff9426','#62faff'],rows:['...33...','...11...','.222222.','21111112','21311312','21111112','.222222.','..1..1..']},
 wok:{colors:['#302037','#ff9d22','#fff1b2'],rows:['...2..3.','.3..2...','..2322..','.232332.','11111111','.11111..','..111...','........']},
 powerBand:{colors:['#66163b','#ff2386','#ffb5d8'],rows:['........','..1111..','.133221.','132..121','122..121','.122221.','..1111..','........']},
 shadowBox:{colors:['#412653','#e79543','#fff1bd'],rows:['11111111','12233221','12233221','11111111','12233221','12222221','12223321','11111111']},
 smokePuff:{colors:['#9776be','#d2bbef','#faf4ff'],rows:['...22...','..3322..','.233222.','23322221','23222221','.222211.','..1111..','........']},
 cloche:{colors:['#4b3540','#9aa6c1','#fff4c5'],rows:['...33...','...11...','..1221..','.132221.','13222221','12222221','33333333','.111111.']},
 cyberPad:{colors:['#092558','#1877fa','#6fffff'],rows:['.111111.','12233221','12233221','13333331','13333331','12233221','12233221','.111111.']},
 glowSword:{colors:['#602047','#ff76ba','#fff6fc'],rows:['......22','.....232','....232.','...232..','.1232...','..12....','.1.1....','1.......']},
 crest:{colors:['#622133','#ec4597','#ffeafa'],rows:['.111111.','13233231','12233221','13333331','12233221','.122221.','..1331..','...11...']},
 spellbook:{colors:['#42214a','#c63c60','#fff3b3'],rows:['.111111.','.123221.','.133321.','.123221.','.122221.','.111111.','.133331.','.111111.']},
 eraser:{colors:['#673852','#f596bb','#fffafa'],rows:['........','....111.','...12221','..122221','.133221.','133331..','13331...','.111....']},
 typo:{colors:['#7c2446','#ff5b65','#fff1a4'],rows:['11....11','121..121','.121121.','..1221..','..1221..','.121121.','121..121','11....11']},
 walkie:{colors:['#252035','#63567c','#ffcb51'],rows:['.1......','.1..11..','.111111.','.123321.','.111111.','.122221.','.131221.','.111111.']},
 schedule:{colors:['#532243','#ff609b','#fff7df'],rows:['11111111','12222221','13333331','13231131','13333331','13231131','13333331','11111111']},
 agentBottle:{colors:['#125050','#fff1ce','#ff7458'],rows:['..1111..','..1111..','.122221.','.122221.','.133331.','.132331.','.122221.','..1111..']},
 coldPod:{colors:['#173750','#32c5dc','#f3ffff'],rows:['.111111.','13333331','11222211','12323221','12232221','12323221','11222211','.111111.']},
 frostStar:{colors:['#17528e','#79e4ff','#ffffff'],rows:['...12...','.1.23.1.','..2332..','12333321','12333321','..2332..','.1.32.1.','...21...']},
 heroPin:{colors:['#154451','#ffbd39','#fff6b1'],rows:['..1111..','.133221.','13233221','12333321','12233221','.122221.','..1221..','...11...']},
 cape:{colors:['#163452','#008f93','#72fce1'],rows:['.....11.','...11321','11133221','13322221','1222121.','.121.1..','..1.....','........']},
 railPass:{colors:['#593948','#fff5d7','#ee6344'],rows:['........','11111111','12222131','.211213.','.222213.','12112131','11111111','........']},
 luggageWheel:{colors:['#30273e','#ff962f','#fff6bd'],rows:['..1111..','.122231.','12211321','12133121','13133121','12311221','.132221.','..1111..']},
 returnDate:{colors:['#542741','#ff5446','#fff8de'],rows:['.1....1.','11111111','12222221','13333331','13233231','13322331','13233231','11111111']},
 nightClock:{colors:['#422d66','#8afff9','#652064'],rows:['..1111..','.122221.','12232221','12232221','12223321','12222221','.122221.','..1111..']},
 sleepZ:{colors:['#44225e','#ffe267','#fffcde'],rows:['11111111','13333221','11113211','..1321..','.1321...','11321111','13333221','11111111']},
 contestant:{colors:['#362738','#fffdf0','#f84930'],rows:['11111111','13333331','12211221','12111221','12211221','12211221','12111121','11111111']},
 podium:{colors:['#793617','#ffaf21','#fff1a6'],rows:['........','........','..1111..','..1331..','11122111','13322331','12222221','11111111']},
 waybill:{colors:['#26334f','#fff8e7','#ff922d'],rows:['11111111','13333331','12222221','12112121','12112121','12112121','12222221','11111111']},
 feather:{colors:['#814124','#ffbc39','#fff9db'],rows:['....1111','...13321','..133231','.133211.','.13231..','..211...','.21.....','11......']},
 egg:{colors:['#8d492b','#ffcc83','#fff9db'],rows:['...11...','..1331..','.133321.','.133321.','13333321','13333221','.122221.','..1111..']},
 fluff:{colors:['#765c75','#cdc3df','#ffffff'],rows:['..11....','.133111.','13333331','12333321','.133331.','.122321.','..1111..','........']},
 screw:{colors:['#394056','#a4b6d4','#fff3bf'],rows:['.111111.','13311321','12211221','.111111.','..1331..','..1221..','..1331..','...11...']},
 cable:{colors:['#722932','#ff653d','#ffda8a'],rows:['.11111..','1233321.','121.121.','121.121.','1222221.','.111121.','.....121','......13']},
 headset:{colors:['#142442','#33dcff','#fff8cf'],rows:['..1111..','.122221.','11....11','1......1','121..121','121..121','.1.3311.','........']},
 thruster:{colors:['#2084cf','#4cf1ff','#ffffff'],rows:['..1221..','.123321.','.123321.','..2332..','..1221..','...22...','...1....','........']},
 fan:{colors:['#912738','#ffedc4','#ff7190'],rows:['..1111..','.123321.','12322321','12233221','.123321.','..1111..','...11...','...11...']},
 blossom:{colors:['#e53562','#ffa5c6','#ffec82'],rows:['...11...','..1221..','11222211','12233221','.123321.','.122221.','.121121.','..1..1..']},
 toast:{colors:['#743919','#ffad38','#fff0bd'],rows:['.111111.','12222221','12333321','12333321','.133331.','.133331.','.122221.','.111111.']},
 hurdle:{colors:['#6c3744','#fff4db','#fa97a9'],rows:['........','........','111..111','12211221','12311321','12211221','11111111','...11...']},
 photocard:{colors:['#652471','#ff93ce','#fff9dd'],rows:['.111111.','.133331.','.132231.','.132231.','.123321.','.122221.','.133331.','.111111.']},
 ticket:{colors:['#573981','#be93ff','#fff7da'],rows:['........','11111111','13333121','.122312.','.133312.','12233121','11111111','........']},
 cabbage:{colors:['#205831','#8ed14c','#fff5be'],rows:['..1111..','.122221.','12232221','12132211','12333221','.123321.','..1331..','...11...']},
 leek:{colors:['#256637','#77c63c','#fff8d7'],rows:['.1..1.1.','.12.121.','..1212..','..1221..','...13...','...13...','...13...','...11...']},
 spark:{colors:['#9b4a35','#ffb951','#fff5be'],rows:['...3....','...3....','..232...','3333333.','..232...','...3....','...3....','........']},
 button:{colors:['#26345a','#75c9f2','#fff7ac'],rows:['..1111..','.122221.','12322321','12233221','12222221','12322321','.122221.','..1111..']},
 sleep:{colors:['#54466d','#8bc9f2','#eaf9ff'],rows:['.11111..','1112221.','12233321','12333321','12333221','.122221.','..1111..','....11..']},
 heart:{colors:['#a93569','#ee5ca2','#fff0c9'],rows:['.11..11.','12211221','12322221','12222221','.122221.','..1221..','...11...','........']},
 stamp:{colors:['#73394a','#d76859','#ffedbc'],rows:['..1111..','..1221..','..1221..','.111111.','12222221','11111111','..3333..','........']},
 drops:{colors:['#7393ae','#a7e4f5','#faffff'],rows:['..2.....','.232....','.232..2.','..2..232','.....232','......2.','........','........']},
 crumb:{colors:['#a8623b','#efac4d','#fff1a6'],rows:['.2......','232..2..','.2..232.','.....2..','...2....','..232...','...2....','........']},
 duck:{colors:['#a76236','#ffd151','#fff1a5'],rows:['..111...','.12321..','.122211.','..22221.','1222221.','1222221.','.11111..','........']},
 muscle:{colors:['#923f36','#eaa36e','#ffddb0'],rows:['..111...','.13321..','.13221..','.132111.','..12221.','.1233221','12322221','.111111.']},
 ramen:{colors:['#6a3043','#e66349','#fff0b5'],rows:['..3..3..','.3.3.3..','11111111','13333331','.122221.','.123321.','..1221..','..1111..']},
 boot:{colors:['#392d35','#725b46','#b6a27c'],rows:['..111...','..1321..','..1321..','..1321..','..12211.','..122221','.1111111','........']},
 ringPlanet:{colors:['#5b3479','#ffb744','#ffed99'],rows:['........','...11...','..1331.1','.1322113','.1211331','113311..','..111...','........']},
 starMic:{colors:['#51204f','#ff4da7','#fff198'],rows:['....111.','...12321','...13331','...12321','..12111.','.121....','121.....','.1......']},
 ember:{colors:['#b32918','#ff7926','#fff690'],rows:['....1...','...12...','.1.121..','.212221.','12223221','12233221','.123321.','..1111..']},
 pixelHalo:{colors:['#2854ad','#4beaff','#fff495'],rows:['........','..1111..','.133331.','12....21','12....21','.122221.','..1111..','........']},
 goldRemote:{colors:['#673213','#ffb627','#fff392'],rows:['..1111..','..1331..','..1221..','..1311..','..1131..','..1221..','..1331..','..1111..']},
 banknote:{colors:['#184637','#65bc65','#e1ff91'],rows:['........','11111111','13222231','12233221','12233221','13222231','11111111','........']},
 vault:{colors:['#824216','#efa72a','#fff395'],rows:['11111111','13333321','13111121','13123121','13132121','13111121','12222221','11....11']},
 marchNote:{colors:['#734025','#ffbd28','#ffffab'],rows:['......11','...11121','...12231','...12111','...121..','.11221..','132221..','.1111...']},
 whistle:{colors:['#4b465e','#b9cfdd','#f8f2d9'],rows:['........','..11111.','.133321.','1232111.','1221....','.11.....','........','........']}
});
// The four modes map to a readable joke specific to each individual.
// ID 5 has its own atlas-driven study sequence and finishing pose.
const COMIC_STORIES=Object.freeze([
 {name:'열혈 덕질',miss:['prop','drop'],super:['prop','burst','spark'],cheer:['spark','wave'],fall:['prop','swing']},
 {name:'게임 패드 연타',miss:['button','drop'],super:['button','orbit','prop'],cheer:['prop','pulse','button'],fall:['prop','shake']},
 {name:'용팔이 꿀잠',miss:['prop','drop'],super:['prop','orbit'],cheer:['sleep','float'],fall:['sleep','float']},
 {name:'팬심 폭발',miss:['prop','drop'],super:['heart','burst','prop'],cheer:['heart','orbit'],fall:['heart','wave']},
 {name:'김부장 결재 대소동',miss:['prop','scatter'],super:['stamp','pulse'],cheer:['stamp','drop'],fall:['prop','scatter']},
 {name:'공중 자습',atlas:true},
 {name:'요구르트 저글링',miss:['prop','scatter','drops'],super:['prop','orbit','prop'],cheer:['drops','wave'],fall:['prop','juggle','prop']},
 {name:'치킨 공중 먹방',miss:['prop','drop','crumb'],super:['prop','juggle','crumb'],cheer:['crumb','burst'],fall:['prop','swing']},
 {name:'택배 개봉 사고',miss:['duck','scatter','prop'],super:['prop','pulse','duck'],cheer:['prop','wave'],fall:['duck','juggle']},
 {name:'덤벨 근육 자랑',miss:['prop','drop'],super:['muscle','pulse','prop'],cheer:['muscle','pulse'],fall:['prop','juggle','prop']},
 {name:'키보드와 컵라면',miss:['prop','shake','button'],super:['prop','pulse','button'],cheer:['ramen','float'],fall:['ramen','swing']},
 {name:'예비군 퇴소 소동',miss:['prop','drop','boot'],super:['whistle','burst','prop'],cheer:['prop','wave'],fall:['boot','swing']}
].map(Object.freeze));
const MANAGER_STORY=Object.freeze({
 miss:['walkie','shake','spark'],super:['schedule','float','spark'],
 cheer:['walkie','pulse','spark'],fall:['schedule','wave']
});
const AGENT_STORY=Object.freeze({
 miss:['frostStar','scatter','frostStar'],super:['frostStar','pulse','frostStar'],
 cheer:['coldPod','float','spark'],fall:['frostStar','wave']
});
const HERO_STORY=Object.freeze({
 miss:['cape','swing','spark'],super:['heroPin','pulse','spark'],
 cheer:['heroPin','float','spark'],fall:['cape','wave']
});
const VACATION_STORY=Object.freeze({
 miss:['drops','scatter'],super:['duck','burst','drops'],
 cheer:['duck','wave'],fall:['drops','drop']
});
const LEAVE_STORY=Object.freeze({
 miss:['railPass','scatter','returnDate'],super:['luggageWheel','wave','luggageWheel'],
 cheer:['railPass','pulse','spark'],fall:['railPass','swing']
});
const NIGHT_STORY=Object.freeze({
 miss:['sleepZ','float','sleepZ'],super:['nightClock','orbit','nightClock'],
 cheer:['spark','burst','spark'],fall:['nightClock','swing']
});
const BUILDER_STORY=Object.freeze({
 miss:['contestant','scatter','spark'],super:['spark','burst','spark'],
 cheer:['muscle','pulse','spark'],fall:['contestant','swing']
});
const EXPRESS_STORY=Object.freeze({
 miss:['waybill','scatter','waybill'],super:['waybill','wave','waybill'],
 cheer:['stamp','drop','spark'],fall:['waybill','swing']
});
const MASCOT_STORY=Object.freeze({
 miss:['fluff','scatter','fluff'],super:['feather','orbit','feather'],
 cheer:['egg','juggle','spark'],fall:['feather','float']
});
const REPAIR_STORY=Object.freeze({
 miss:['screw','drop','cable'],super:['screw','orbit','screw'],
 cheer:['screw','juggle','spark'],fall:['cable','swing']
});
const PRO_STORY=Object.freeze({
 miss:['headset','drop','button'],super:['thruster','pulse','thruster'],
 cheer:['headset','burst','spark'],fall:['button','swing']
});
const ROBOT_STORY=Object.freeze({
 miss:['miniBot','shake','spark'],super:['miniBot','pulse','spark'],
 cheer:['miniBot','wave','spark'],fall:['screw','float']
});
const CHEF_STORY=Object.freeze({
 miss:['ramen','drop','egg'],super:['wok','burst','egg'],
 cheer:['ramen','wave','spark'],fall:['egg','float']
});
const SPACE_YOGURT_STORY=Object.freeze({
 miss:['coldPod','drop','ringPlanet'],super:['spark','burst','coldPod'],
 cheer:['coldPod','wave','spark'],fall:['ringPlanet','float']
});
const WORLD_STAR_STORY=Object.freeze({
 miss:['marchNote','drop','starMic'],super:['spark','burst','marchNote'],
 cheer:['marchNote','wave','spark'],fall:['starMic','float']
});
const RESEARCH_STORY=Object.freeze({
 miss:['spark','drop','ringPlanet'],super:['ringPlanet','burst','spark'],
 cheer:['spark','wave','spark'],fall:['ringPlanet','float']
});
const RED_DEMON_STORY=Object.freeze({
 miss:['smokePuff','drop','ember'],super:['ember','burst','spark'],
 cheer:['ember','wave','spark'],fall:['ember','float']
});
const BLUE_GOD_STORY=Object.freeze({
 miss:['ringPlanet','drop','pixelHalo'],super:['pixelHalo','burst','spark'],
 cheer:['pixelHalo','wave','spark'],fall:['pixelHalo','float']
});
const EMPEROR_STORY=Object.freeze({
 miss:['miniBot','drop','goldRemote'],super:['goldRemote','burst','spark'],
 cheer:['goldRemote','wave','spark'],fall:['goldRemote','float']
});
const GOLD_STORY=Object.freeze({
 miss:['vault','drop','banknote'],super:['banknote','burst','spark'],
 cheer:['vault','wave','spark'],fall:['banknote','float']
});
const TRAINER_STORY=Object.freeze({
 miss:['spark','drop','whistle'],super:['whistle','burst','marchNote'],
 cheer:['spark','wave','spark'],fall:['whistle','float']
});
const GYM_HERO_STORY=Object.freeze({
 miss:['powerBand','shake','spark'],super:['powerBand','swing','spark'],
 cheer:['powerBand','burst','spark'],fall:['powerBand','float']
});
const NINJA_STORY=Object.freeze({
 miss:['waybill','shake','spark'],super:['shadowBox','orbit','smokePuff'],
 cheer:['shadowBox','wave','spark'],fall:['waybill','float']
});
const KNIGHT_STORY=Object.freeze({
 miss:['cloche','shake','spark'],super:['cloche','pulse','spark'],
 cheer:['cloche','wave','spark'],fall:['feather','float']
});
const CYBER_STORY=Object.freeze({
 miss:['cyberPad','shake','spark'],super:['cyberPad','pulse','spark'],
 cheer:['cyberPad','wave','spark'],fall:['spark','float']
});
const RED_HERO_STORY=Object.freeze({
 miss:['crest','shake','spark'],super:['crest','pulse','spark'],
 cheer:['glowSword','wave','spark'],fall:['spark','float']
});
const FESTIVAL_STORY=Object.freeze({
 miss:['fan','shake','blossom'],super:['fan','swing','blossom'],
 cheer:['blossom','juggle','fan'],fall:['fan','float']
});
const CONCERT_STORY=Object.freeze({
 miss:['ticket','swing'],super:['photocard','orbit','photocard'],
 cheer:['heart','burst','photocard'],fall:['ticket','float']
});
const MARKET_STORY=Object.freeze({
 miss:['cabbage','drop','leek'],super:['leek','orbit','cabbage'],
 cheer:['cabbage','juggle'],fall:['leek','swing']
});
const LEGEND_PROPS=Object.freeze({
 'chicken-gold':['cloche','crumb','spark'],
 'courier-galaxy':['waybill','ringPlanet','stamp'],
 'gym-god':['powerBand','podium','spark'],
 'pc-master':['cyberPad','pixelHalo','nightClock'],
 'reserve-space':['ringPlanet','sleepZ','thruster']
});
const LEGEND_STORIES=Object.fromEntries(Object.entries(LEGEND_PROPS).map(([id,[main,extra,accent]])=>[id,{
 miss:[main,'drop',extra],super:[main,'orbit',accent],cheer:[accent,'burst',main],fall:[extra,'float']
}]));
function comicStorySprites(q,p,frame,age,mode,id,flip,hudSafe){
 const story=LEGEND_STORIES[legendOutfit(id)]??(spaceYogurt(id)?SPACE_YOGURT_STORY:worldStar(id)?WORLD_STAR_STORY:researchStudent(id)?RESEARCH_STORY:redDemon(id)?RED_DEMON_STORY:blueGod(id)?BLUE_GOD_STORY:vendorEmperor(id)?EMPEROR_STORY:goldBoss(id)?GOLD_STORY:drillTrainer(id)?TRAINER_STORY:pcChef(id)?CHEF_STORY:gymHero(id)?GYM_HERO_STORY:ninjaCourier(id)?NINJA_STORY:chickenKnight(id)?KNIGHT_STORY:robotVendor(id)?ROBOT_STORY:blueCyber(id)?CYBER_STORY:redHero(id)?RED_HERO_STORY:fanManager(id)?MANAGER_STORY:yogurtAgent(id)?AGENT_STORY:heroBoss(id)?HERO_STORY:onLeave(id)?LEAVE_STORY:nightShift(id)?NIGHT_STORY:gymBuilder(id)?BUILDER_STORY:expressCourier(id)?EXPRESS_STORY:chickenMascot(id)?MASCOT_STORY:repairVendor(id)?REPAIR_STORY:proGamer(id)?PRO_STORY:festivalRed(id)?FESTIVAL_STORY:concertFan(id)?CONCERT_STORY:marketVendor(id)?MARKET_STORY:vacationBoss(id)?VACATION_STORY:COMIC_STORIES[id]),spec=story&&story[mode];if(!spec)return [];
 const t=mode==='miss'?clamp(age/420,0,1):mode==='cheer'?clamp((age-480)/460,0,1):mode==='super'?clamp((frame.u-.10)/.38,0,1):clamp((frame.u-.72)/.16,0,1);
 const dir=flip?-1:1, k=p.k, size=8*k,w=q.canvas.width,h=q.canvas.height;
 const wave=Math.sin(t*Math.PI),beat=Math.sin(t*4*Math.PI),curve=Math.sin(t*2*Math.PI);
 const plans={
  drop:[dir*8*t,18*t*t],burst:[dir*12*wave,-8*wave],wave:[dir*6*curve,-5*wave],
  orbit:[dir*12*curve,-10*wave],swing:[dir*9*curve,5*curve],float:[dir*4*curve,-14*t],
  scatter:[dir*15*t,9*t-10*wave],pulse:[dir*4*beat,-5*wave],
  shake:[dir*5*beat,3*curve],juggle:[dir*7*curve,-13*wave]
 };
 const [dx,dy]=plans[spec[1]]||[0,0];
 const out=[];
 function add(key,x,y,alpha,unit){
  const prop=key==='prop'?COMIC_PROPS[id]:COMIC_EXTRAS[key];if(!prop)return;
  const n=8*unit;
  x=Math.round(x);y=Math.round(y);
  if(x<3||x+n>w-3||y<hudSafe+4||y+n>h)return;
  out.push({prop,x,y,k:unit,alpha});
 }
 // Never move a boss prop across the face: the original wig-loss atlas remains the gag.
 const lift=mode==='super'?wave*k*2:0;
 if(mode==='super'&&pcChef(id)){
  const unit=Math.max(1,k-1);
  for(const [i,key] of ['ramen','egg','wok'].entries()){
   add(key,p.x+dir*(i-1)*(size+wave*12),p.y+size-(10+i*4)*wave,p.alpha,unit);
  }
  return out;
 }
 if(mode==='super'&&goldBoss(id)){
  const unit=Math.max(1,k-1);
  for(let i=-2;i<=2;i++){
   add('banknote',p.x+dir*i*(size*.6+wave*10),p.y+size-(32-i*i*6)*wave,p.alpha,unit);
  }
  return out;
 }
 if(mode==='super'&&drillTrainer(id)){
  const unit=Math.max(1,k-1);
  for(const [i,key] of ['marchNote','whistle','marchNote'].entries()){
   add(key,p.x+dir*(i-1)*(size+wave*12),p.y+size-(11+i*4)*wave,p.alpha,unit);
  }
  return out;
 }
 if(mode==='super'&&(proGamer(id)||yogurtAgent(id))){
  // Two staggered exhaust pulses, independent of flight length and physics.
  const pulse=Math.sin(age*.024);
  add(spec[0],p.x+dx,p.y+size+3*k*pulse,p.alpha*(.8+.2*pulse),k);
  add(spec[2],p.x+dx+dir*(size+3),p.y+size-3*k*pulse,p.alpha*(.8-.2*pulse),k);
  return out;
 }
 add(spec[0],p.x+dx,mode==='super'?Math.max(hudSafe+4,p.y+dy-lift):p.y+dy,p.alpha,k);
 if(spec[2]){
  const unit=Math.max(1,k-1),n=8*unit,otherX=p.x+dir*(size+3+5*wave),otherY=p.y-5-8*wave+6*curve;
  if(mode==='super'){
   // Let the smaller prop follow the launch, outside the lead sprite on either side.
   const follow=clamp((t-.12)/.88,0,1),arc=Math.sin(follow*Math.PI);
   const gap=3+arc*2*k;
   const trailX=p.x+dx+(flip?-n-gap:size+gap);
   if(follow>0)add(spec[2],trailX,p.y+4-arc*5*k,p.alpha*.86*Math.min(1,follow*6),unit);
  }else add(spec[2],otherX+(dir<0?size-n:0),otherY,p.alpha*.86,unit);
 }
 return out;
}

function comicReactionState(g,age,frame,variant,flying=false){
 if((!COMIC_PROPS[variant]&&!researchStudent(variant))||!Number.isFinite(age)||!Number.isFinite(frame.u)||g.ending)return '';
 // Miss is shown on the landed character, never duplicated on both.
 if(g.last==='miss'&&age>=0&&age<420&&!flying)return 'miss';
 if(flying&&g.superJump&&g.last==='perfect'&&frame.u>.10&&frame.u<.48)return 'super';
 if(!flying&&g.last==='perfect'&&g.combo>0&&g.combo%5===0&&age>=480&&age<940)return 'cheer';
 if(flying&&g.height>=250&&frame.u>.72&&frame.u<.88&&(g.impacts+variant)%3===0)return 'fall';
 return '';
}
function comicPropPose(q,x,foot,scale,hudSafe,flip,age,frame,mode){
 const k=Math.max(1,Math.min(3,Math.round(scale*2.7))),size=8*k,dir=flip?-1:1;
 const t=mode==='miss'?clamp(age/420,0,1):mode==='cheer'?clamp((age-480)/460,0,1):mode==='super'?clamp((frame.u-.10)/.38,0,1):clamp((frame.u-.72)/.16,0,1);
 const bounce=mode==='fall'?0:Math.sin(t*Math.PI)*10*scale;
 let px=Math.round(x+dir*36*scale-size/2),py=Math.round(foot-94*scale-size/2-bounce);
 const w=q.canvas.width,h=q.canvas.height;
 if(px<3||px+size>w-3)px=Math.round(x-dir*36*scale-size/2);
 if(px<3||px+size>w-3||py<hudSafe+4||py+size>h)return null;
 return {x:px,y:py,k,alpha:Math.min(1,t*5,(1-t)*5)*.9};
}
// The bottle leaves the glove on rise frame 18 and returns on fall frame 27.
function drawAgentBottle(q,x,foot,scale,id,u,flip,hudSafe,quiet){
 if(id<18||id>=27)return;
 const start=.31*6/8,end=.68+.32*2/4;
 const t=clamp((u-start)/(end-start),0,1),arc=quiet?0:4*t*(1-t);
 const k=Math.max(1,Math.round(2*scale)),size=8*k;
 const bx=Math.round(x+(flip?-1:1)*(38+13*arc)*scale-size/2);
 const by=Math.round(foot-(52-12*t+33*arc)*scale-size/2);
 if(bx<2||bx+size>q.canvas.width-2||by<hudSafe+4||by+size>q.canvas.height)return;
 const bottle=COMIC_EXTRAS.agentBottle;
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){
  const digit=Number(bottle.rows[r][c]);
  if(digit)pixel(q,bx+c*k,by+r*k,k,k,bottle.colors[digit-1]);
 }
}
// Start at the trailing corner when the flag moves under the boots.
function drawCyberEcho(q,x,foot,scale,flip,id,u,quiet,hud=0){
 if(quiet||id<10||id>=28&&id<38)return;
 const win=id>=38&&id<=43,fail=id>=44;
 const t=clamp((u-.22)/.60,0,1);
 const offset=win?78:fail?16+60*u:108*t-54;
 const cx=x+(flip?-1:1)*offset*scale;
 const lift=fail?48*u:win?0:14*Math.sin(Math.PI*t);
 const y=foot-Math.min(lift*scale,Math.max(0,foot-hud-96*scale));
 const alpha=win?.62:fail?.54*(1-u):.48*Math.sin(Math.PI*t);
 if(alpha<.02||y-96*scale<hud||cx<40*scale||cx>q.canvas.width-40*scale)return;
 q.save();
 q.globalAlpha*=alpha;
 sprite(q,cx,y,scale,undefined,'stand',win?!flip:flip,1,fail?21:id,true);
 q.restore();
}
function drawParcelClones(q,x,foot,scale,u,flip,hudSafe){
 if(u<.26||u>=.76)return;
 const t=(u-.26)*2,k=Math.max(1,Math.round(2*scale)),dir=flip?1:-1;
 for(let i=0;i<2;i++){
  const p=t-i*.16;
  if(p<=0||p>=.84)continue;
  const cx=Math.round(x+dir*(23+46*p)*scale)-4*k;
  const cy=Math.round(foot-(36+(i?1:-1)*18*Math.sin(p*Math.PI))*scale)-4*k;
  if(cx<0||cx+8*k>q.canvas.width||cy<hudSafe+3||cy+8*k>q.canvas.height)continue;
  const prop=p<.12||p>.62?COMIC_EXTRAS.smokePuff:COMIC_EXTRAS.shadowBox;
  q.save();
  q.globalAlpha*=Math.min(.9,p*10,(.84-p)*6);
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
   const ink=Number(prop.rows[r][c]);
   if(ink)pixel(q,cx+c*k,cy+r*k,k,k,prop.colors[ink-1]);
  }
  q.restore();
 }
}
function drawTrayGlint(q,x,foot,scale,u,flip,hudSafe){
 if(u<.31||u>=.68)return;
 const phase=(u-.31)/.37*4*Math.PI;
 const cx=Math.round(x+(flip?-1:1)*(6+32*Math.sin(phase))*scale);
 const cy=Math.round(foot+(-77+6*Math.cos(phase))*scale);
 const k=Math.max(1,Math.round(scale*2));
 if(cy-2*k<hudSafe||cy+3*k>q.canvas.height||cx-2*k<0||cx+3*k>q.canvas.width)return;
 q.save();
 q.globalAlpha*=.7+.3*Math.cos(phase);
 pixel(q,cx-2*k,cy,5*k,k,'#fff194');
 pixel(q,cx,cy-2*k,k,5*k,'#ffffff');
 q.restore();
}
function drawCapeWake(q,x,foot,scale,u,flip,hudSafe){
 if(u<.31||u>=.84)return;
 const fade=Math.min(1,(u-.31)*16,(.84-u)*12),dir=flip?1:-1;
 const k=Math.max(1,Math.round(2*scale));
 q.save();
 for(let i=0;i<7;i++){
  const t=(i/7+(u-.31)*3)%1;
  const px=Math.round(x+dir*(30+32*t)*scale);
  const py=Math.round(foot+(-23+9*t+3*Math.sin(t*10))*scale);
  if(px-2*k<2||px+3*k>q.canvas.width-2||py-k<hudSafe+4||py+2*k>q.canvas.height)continue;
  q.globalAlpha=fade*(1-t);
  pixel(q,px-2*k,py,5*k,k,'#ed3299');
  pixel(q,px-k,py,3*k,k,'#ff99cb');
  if(i%2===0)pixel(q,px,py-k,k,3*k,'#fff3ff');
 }
 q.restore();
}
// Schedule pages trail the rising foot. They never affect the landing surface.
function drawScheduleSteps(q,x,foot,scale,u,flip,hudSafe){
 if(u<=.1||u>=.68)return;
 const k=Math.max(1,Math.round(2*scale)),dir=flip?1:-1;
 const phase=(u-.1)*10,progress=phase%1;
 q.save();
 for(let i=0;i<3;i++){
  const step=i+progress;
  const left=Math.round(x+dir*step*11*k-5*k),top=Math.round(foot+(1+step*6)*k);
  if(step>phase||left<2||left+10*k>q.canvas.width-2||top<hudSafe+4||top+5*k>q.canvas.height)continue;
  q.globalAlpha=Math.min(1,step*4,3-step,(.68-u)*12);
  pixel(q,left,top,10*k,5*k,'#532243');
  pixel(q,left+k,top+k,8*k,3*k,'#fff7df');
  pixel(q,left+k,top+k,8*k,k,'#ff609b');
  pixel(q,left+2*k,top+3*k,4*k,k,'#685887');
 }
 q.restore();
}
const SPELL_LETTERS=[[2,5,7,5,5],[6,5,6,5,6],[7,4,4,4,7]];
function drawStudySpell(q,x,foot,scale,u,age,flying,flip,hudSafe){
 const k=Math.max(1,Math.round(scale*1.65)),dir=flip?-1:1;
 const dot=(dx,dy,w,h,color)=>{
  const left=Math.round(x+(dir>0?dx:-dx-w)*k),top=Math.round(foot+dy*k);
  if(left>=2&&left+w*k<=q.canvas.width-2&&top>=hudSafe+4&&top+h*k<=q.canvas.height)
   pixel(q,left,top,w*k,h*k,color);
 };
 if(flying){
  if(u<.16||u>.78)return;
  const t=clamp((u-.16)/.15,0,1)*clamp((.78-u)/.10,0,1);
  q.save();q.globalAlpha=t;
  dot(-13,-3,32,2,'#623966');dot(-13,-3,31,1,'#ffcb67');
  for(let j=0;j<4;j++){
   const length=j+1;
   dot(-28-length,-5-j,17-4*j,1,'#d38341');
   dot(-28-length,1+j,17-4*j,1,'#d38341');
  }
  dot(-13,-5,3,7,'#692954');dot(-12,-5,1,7,'#ffbe46');
  for(let i=0;i<3;i++){
   const dx=-28+i*5,dy=-5+Math.round((1-t)*(i-1)*7);
   dot(dx-1,dy-1,5,7,'#573975');
   SPELL_LETTERS[flip?2-i:i].forEach((bits,row)=>{
    for(let col=0;col<3;col++)if(bits&(4>>col))
     dot(dx+(flip?2-col:col),dy+row,1,1,'#fff29e');
   });
  }
  q.restore();
 }else if(age>=300&&age<940){
  const stars=[[-17,-49],[-9,-54],[0,-50],[8,-56],[16,-51]];
  const count=Math.min(5,1+Math.floor((age-300)/85));
  for(let i=0;i<count;i++){
   const [a,b]=stars[i];
   if(i){
    const [c,d]=stars[i-1];
    for(let j=1;j<a-c;j++)dot(c+j,Math.round(d+(b-d)*j/(a-c)),1,1,'#9262c4');
   }
   dot(a-1,b,3,1,'#f19c27');dot(a,b-1,1,3,'#f19c27');dot(a,b,1,1,'#ffffca');
  }
 }
}
function drawComicReaction(q,x,foot,scale,g,age,frame,variant,hudSafe,reduced,studentCue='',flying=false,flip=false){
 if(reduced||scale<=0)return;
 if(studyWizard(variant)&&studentCue==='super'&&(flying||g.last!=='miss')){
  drawStudySpell(q,x,foot,scale,frame.u,age,flying,flip,hudSafe);return;
 }
 if(variant===STUDENT_CHARACTER&&!researchStudent(variant)){drawStudentStudyEffect(q,x,foot,scale,age,frame,hudSafe,studentCue,flying,flip);return}
 const mode=comicReactionState(g,age,frame,variant,flying);if(!mode)return;
 const p=comicPropPose(q,x,foot,scale,hudSafe,flip,age,frame,mode);if(!p||p.alpha<=0)return;
 for(const part of comicStorySprites(q,p,frame,age,mode,variant,flip,hudSafe)){
  const {prop,x:px,y:py,k,alpha}=part;q.save();q.globalAlpha=alpha;
  if(mode==='super'&&(onLeave(variant)||nightShift(variant)||chickenMascot(variant)||repairVendor(variant)||marketVendor(variant)||concertFan(variant))){
   const cx=px+4*k,cy=py+4*k,r=6*k;
   if(cy-r>=hudSafe&&cy+r<=q.canvas.height&&cx-r>=0&&cx+r<=q.canvas.width){
    q.translate(cx,cy);q.rotate((flip?-1:1)*2*Math.PI*(frame.u-.10)/.38);q.translate(-cx,-cy);
   }
  }
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){const digit=Number(prop.rows[row][col]);if(digit)pixel(q,px+col*k,py+row*k,k,k,prop.colors[digit-1])}
  q.restore();
 }
}

// Final-miss stage props: reuse original pixel art; two new tiny wig/paper
// motifs complement the existing atlas poses. No game or reward state changes.
const END_PROP_EXTRA=Object.freeze({
 wig:{colors:['#33232d','#654036','#ac7751'],rows:['..1111..','.112211.','11222211','12233221','12111121','11....11','1......1','........']},
 paper:{colors:['#8a7895','#fff3db','#ed7776'],rows:['.22222..','.211122.','.222222.','.213122.','.222222.','.211122.','.222222.','........']}
});
const END_PROP_STORIES=Object.freeze([
 ['prop','spark','prop'],['prop','button','button'],['prop','sleep'],['prop','heart','heart'],
 ['wig','prop','stamp'],['paper','paper','paper'],['prop','prop','drops'],['prop','crumb','prop'],
 ['prop','duck'],['prop','muscle'],['prop','button','ramen'],['prop','boot','whistle']
].map(Object.freeze));
function endPropPoses(variant,side,age,w,h,quiet=false){
 const spec=LEGEND_PROPS[legendOutfit(variant)]??(spaceYogurt(variant)?['ringPlanet','coldPod','spark']:worldStar(variant)?['starMic','marchNote','spark']:researchStudent(variant)?['ringPlanet','spark','ringPlanet']:redDemon(variant)?['ember','smokePuff','spark']:blueGod(variant)?['pixelHalo','ringPlanet','spark']:vendorEmperor(variant)?['goldRemote','miniBot','spark']:goldBoss(variant)?['banknote','vault','spark']:drillTrainer(variant)?['whistle','spark','marchNote']:pcChef(variant)?['egg','ramen','spark']:gymHero(variant)?['spark','powerBand','spark']:ninjaCourier(variant)?['smokePuff','waybill','spark']:chickenKnight(variant)?['spark','cloche','spark']:robotVendor(variant)?['spark','miniBot','spark']:redHero(variant)?['spark','crest','spark']:studyWizard(variant)?['typo','eraser','spark']:fanManager(variant)?['spark','walkie','spark']:yogurtAgent(variant)?['frostStar','coldPod','frostStar']:heroBoss(variant)?['heroPin','cape','wig']:onLeave(variant)?['railPass','returnDate','railPass']:nightShift(variant)?['sleepZ','nightClock','sleepZ']:expressCourier(variant)?['waybill','stamp','waybill']:chickenMascot(variant)?['fluff','feather','fluff']:repairVendor(variant)?['screw','cable','screw']:proGamer(variant)?['button','headset','button']:festivalRed(variant)?['blossom','fan','blossom']:sportsStudent(variant)?['toast','hurdle','paper']:concertFan(variant)?['ticket','photocard','heart']:marketVendor(variant)?['cabbage','leek','cabbage']:vacationBoss(variant)?['drops','duck','drops']:END_PROP_STORIES[variant]);if(!spec||!Number.isFinite(age)||w<64||h<64)return [];
 const dir=side===0?-1:1,x=w*(side===0?.28:.72),k=Math.max(1,Math.min(3,Math.floor(w/120),Math.floor(h/54))),size=k*8;
 if(gymBuilder(variant)){
  // The contestant slips away. Only the bib reaches the top step.
  if(!quiet&&age<425)return [];
  const t=quiet?1:clamp((age-425)/475,0,1);
  const px=clamp(Math.round(x+dir*w*.225-size/2),2,w-size-2);
  const py=Math.min(h-size-2,Math.round(h*.72));
  const bx=clamp(Math.round(px-dir*w*.025*(1-t)),2,w-size-2);
  const by=Math.max(2,Math.round(py-6*k-h*.06*(1-t)-h*.27*Math.sin(Math.PI*t)));
  return [{prop:COMIC_EXTRAS.podium,x:px,y:py,k,alpha:1},
          {prop:COMIC_EXTRAS.contestant,x:bx,y:by,k,alpha:1}];
 }
 const out=[];
 for(let i=0;i<spec.length;i++){
  const key=spec[i],prop=key==='prop'?COMIC_PROPS[variant]:END_PROP_EXTRA[key]||COMIC_EXTRAS[key];if(!prop)continue;
  // Start after the detached wig in frame 43. Keep the other props clear of the hair.
  const delay=heroBoss(variant)?[410,550,Math.ceil(850*2/6)][i]:i*105;
  const t=quiet?1:clamp((age-delay)/900,0,1);
  if(!quiet&&age<delay)continue;
  const travel=(22+i*15)*w/360,arc=Math.sin(t*Math.PI)*(25+i*6)*h/160;
  const px=clamp(Math.round(x+dir*(24*w/360+travel*t)-size/2),2,w-size-2);
  const py=clamp(Math.round(h*(.16+i*.06)+h*.48*t*t-arc),2,h-size-2);
  out.push({prop,x:px,y:py,k,alpha:quiet?1:clamp(.35+t*5,0,1)});
 }
 return out;
}
function drawEndProps(q,variant,side,age,w,h,quiet=false){
 for(const p of endPropPoses(variant,side,age,w,h,quiet)){
  q.save();q.globalAlpha=p.alpha;
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){const d=Number(p.prop.rows[row][col]);if(d)pixel(q,p.x+col*p.k,p.y+row*p.k,p.k,p.k,p.prop.colors[d-1])}
  q.restore();
 }
}

// The two character-specific props travel inward along short mirrored arcs.
function teamComedyPoses(g,pair,age,w,h,top){
 const story=teamComedyCue(g,pair,age);if(!story||w<120||h-top<90)return [];
 const k=w>=380?3:2,size=8*k,t=age/780,alpha=Math.min(1,t*8,(1-t)*5),out=[];
 for(let i=0;i<2;i++){
  const side=pair.indexOf(story.pair[i]),key=story.props[i],prop=key==='prop'?COMIC_PROPS[story.pair[i]]:END_PROP_EXTRA[key]||COMIC_EXTRAS[key];
  if(!prop)continue;
  const x=Math.round(w*(side===0?.17+.19*t:.83-.19*t)-size/2),y=Math.round(top+Math.min(100,(h-top)*.35)-Math.sin(t*Math.PI)*24-size/2);
  if(x>=3&&x+size<=w-3&&y>=top+4&&y+size<=h-3)out.push({prop,x,y,k,alpha});
 }
 return out;
}
function drawTeamComedy(q,g,pair,age,w,h,top,quiet){
 if(quiet)return;
 for(const p of teamComedyPoses(g,pair,age,w,h,top)){
  q.save();q.globalAlpha=p.alpha;bonusPixelSprite(q,p.prop.rows,p.prop.colors,p.x,p.y,p.k,w,h,top);q.restore();
 }
}
// Bonus encounters use small, distinct pixel motifs in the scene margins.
// Visual only: never move the character, landing target, timing window or HUD.
const BONUS_MOTIFS=Object.freeze([
 ['........','..222...','.233322.','23333332','.222222.','........','..111...','........'],
 ['........','..3333..','.22.....','...3333.','.....22.','.3333...','........','........'],
 ['........','11....11','11333311','..3223..','..3223..','11333311','11....11','........'],
 ['........','...3....','..232...','3333333.','..232...','...3....','..111...','........'],
 ['.......3','.....33.','...223..','..223...','.233....','233.....','.2......','........'],
 ['..3.....','.232....','..3...2.','.....232','..1...2.','.121....','..1.....','........'],
 ['...3....','...3....','..232...','3333333.','..232...','...3....','...3....','........'],
 ['...3....','..232...','.23332..','..232...','...3..2.','.....232','......2.','........']
].map(Object.freeze));
const BONUS_COLORS=Object.freeze([
 ['#7899bd','#c3e4f1','#f7ffff'],['#729fbd','#b6e9fa','#e8ffff'],
 ['#698bb0','#afc8dc','#fff0a8'],['#828cc3','#91e5fa','#fff6b5'],
 ['#b65a4c','#ffad63','#fff0bd'],['#986b73','#ffd09b','#fff5d4'],
 ['#776bb6','#bcaff5','#fff5cf'],['#9c72c4','#edb5ff','#fff6c5']
].map(Object.freeze));
function bonusEventVisual(g){
 if(!g.eventsEnabled||g.practiceGate!==null||g.done||g.ending||activeBreakthrough(g))return -1;
 const e=altitudeEvent(g);return e?g.eventIndex*2+Number(Boolean(e.mode)):-1;
}
function bonusPixelSprite(q,rows,colors,x,y,k,w,h,top){
 x=Math.round(x);y=Math.round(y);
 if(x<3||x+8*k>w-3||y<top+4||y+8*k>h-3)return false;
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){const n=Number(rows[row][col]);if(n)pixel(q,x+col*k,y+row*k,k,k,colors[n-1])}
 return true;
}
// U02e: presentation snapshots only. Never mutate the gate or event model.
function bossProgressCue(g,previous=null){
 const b=activeBreakthrough(g),index=g.gateIndex,hit=g.impacts,progress=b?g.gateProgress:0;
 const same=previous&&previous.index===index;
 const reset=!!(same&&!g.done&&!g.ending&&!g.gateNotice?.includes('성공!')&&progress===0&&
  ((previous.hit!==hit&&previous.progress>0)||(previous.hit===hit&&previous.reset)));
 return {index,hit,progress,reset,remaining:b?Math.max(0,b.required-progress):0,active:!!b};
}
function drawEncounterPressureFX(q,g,w,h,clock,top=0,quiet=false){
 if(quiet||g.done||g.ending||!Number.isFinite(clock)||w<120||h-top<100)return;
 const b=activeBreakthrough(g),hazard=gaugeHazard(g),wind=!!b&&g.gateIndex===0||!!hazard&&['돌풍','난기류'].includes(hazard.name),meteor=!b&&bonusEventVisual(g)>=0&&g.eventIndex===2;
 if(!wind&&!meteor)return;
 const span=h-top,edge=Math.min(w*.17,48),n=meteor?6:5;
 q.save();q.beginPath();q.rect(0,top,w,span);q.clip();
 for(let i=0;i<n;i++){
  const p=((clock/(meteor?780:560)+i*.217)%1+1)%1,side=i%2,x=side?w-edge:edge,y=top+16+(span-32)*p;
  q.globalAlpha=Math.sin(Math.PI*p)*(meteor?.6:.36);q.strokeStyle=meteor?(i%2?'#ffd29a':'#ff946e'):'#d7efff';q.lineWidth=meteor?2:1.5;
  q.beginPath();q.moveTo(x+(meteor?10:-9),y-(meteor?15:2));q.lineTo(x+(meteor?-7:9),y+(meteor?8:2));q.stroke();
 }
 q.restore();
}
function drawBonusEventFX(q,g,w,h,clock,top=0,reduced=false){
 const id=bonusEventVisual(g);if(reduced||id<0||!Number.isFinite(clock)||h-top<100||w<120)return;
 const k=w>=420?2:1,size=k*8,space=h-top-2*size-20;
 q.save();q.globalAlpha=.58;
 for(let i=0;i<4;i++){
  const phase=((clock/1800+i*.27)%1+1)%1,side=i%2,margin=8+Math.round((1+Math.sin(phase*2*Math.PI))*7);
  const x=side?w-size-margin:margin,y=top+10+space*(id<4?phase:1-phase);
  bonusPixelSprite(q,BONUS_MOTIFS[id],BONUS_COLORS[id],x,y,k,w,h,top);
 }
 q.restore();
}
// A flying character's own prop briefly escapes toward the outside edge.
// Student uses a small paper motif; existing study, wig and other atlas poses are untouched.
const BONUS_STUDENT_PAPER=Object.freeze({rows:['.22222..','.23332..','.23232..','.23332..','.23232..','.23332..','.22222..','........'],colors:['#8495b4','#f5eedc','#9cb1ca']});
function drawBonusComic(q,g,frame,x,foot,scale,variant,flip,top=0,reduced=false){
 const id=bonusEventVisual(g);if(reduced||id<0||g.superJump||!Number.isFinite(frame.u)||frame.u<.33||frame.u>.65||!Number.isFinite(scale)||scale<=0)return;
 const prop=COMIC_EXTRAS[LEGEND_PROPS[legendOutfit(variant)]?.[0]]??(spaceYogurt(variant)?COMIC_EXTRAS.ringPlanet:worldStar(variant)?COMIC_EXTRAS.starMic:researchStudent(variant)?COMIC_EXTRAS.ringPlanet:redDemon(variant)?COMIC_EXTRAS.ember:blueGod(variant)?COMIC_EXTRAS.pixelHalo:vendorEmperor(variant)?COMIC_EXTRAS.goldRemote:goldBoss(variant)?COMIC_EXTRAS.vault:drillTrainer(variant)?COMIC_EXTRAS.whistle:pcChef(variant)?COMIC_EXTRAS.wok:gymHero(variant)?COMIC_EXTRAS.powerBand:ninjaCourier(variant)?COMIC_EXTRAS.shadowBox:chickenKnight(variant)?COMIC_EXTRAS.cloche:robotVendor(variant)?COMIC_EXTRAS.miniBot:blueCyber(variant)?COMIC_EXTRAS.cyberPad:redHero(variant)?COMIC_EXTRAS.glowSword:studyWizard(variant)?COMIC_EXTRAS.spellbook:fanManager(variant)?COMIC_EXTRAS.walkie:yogurtAgent(variant)?COMIC_EXTRAS.coldPod:heroBoss(variant)?COMIC_EXTRAS.heroPin:onLeave(variant)?COMIC_EXTRAS.railPass:nightShift(variant)?COMIC_EXTRAS.nightClock:gymBuilder(variant)?COMIC_EXTRAS.contestant:expressCourier(variant)?COMIC_EXTRAS.stamp:chickenMascot(variant)?COMIC_EXTRAS.feather:repairVendor(variant)?COMIC_EXTRAS.screw:proGamer(variant)?COMIC_EXTRAS.headset:festivalRed(variant)?COMIC_EXTRAS.blossom:sportsStudent(variant)?COMIC_EXTRAS.toast:concertFan(variant)?COMIC_EXTRAS.photocard:marketVendor(variant)?COMIC_EXTRAS.cabbage:vacationBoss(variant)?COMIC_EXTRAS.duck:variant===STUDENT_CHARACTER?BONUS_STUDENT_PAPER:COMIC_PROPS[variant]);if(!prop)return;
 const t=(frame.u-.33)/.32,w=q.canvas.width,h=q.canvas.height,k=scale>=1?2:1;
 // Pick one side for the entire arc so the prop never jumps across the face.
 const outward=flip?1:-1,room=flip?w-x:x;
 const dir=room>=57*scale+12+4*k+3?outward:-outward;
 const drift=Math.sin(t*Math.PI),px=x+dir*(57*scale+12*drift)-4*k,py=foot-(56+20*drift)*scale-4*k;
 q.save();q.globalAlpha=Math.min(.9,drift*2);
 bonusPixelSprite(q,prop.rows,prop.colors,px,py,k,w,h,top);q.restore();
}

// Deep-space landmarks use deterministic, world-anchored procedural pixel art.
const SPACE_LANDMARKS=Object.freeze([
 {alt:42000,kind:'aurora',x:.76,size:.46,depth:.78},
 {alt:145000,kind:'earth',x:.10,size:.52,depth:.86},
 {alt:400000,kind:'station',x:.80,size:.16,depth:.92},
 {alt:1e6,kind:'satellite',x:.20,size:.13,depth:.90},
 {alt:35786000,kind:'satellite',x:.79,size:.15,depth:.90},
 {alt:384400000,kind:'moon',x:.17,size:.31,depth:.89},
 {alt:1e9,kind:'comet',x:.78,size:.21,depth:.94},
 {alt:1e10,kind:'mars',x:.17,size:.24,depth:.88},
 {alt:1e11,kind:'planet',x:.78,size:.29,depth:.89},
 {alt:1e12,kind:'nebula',x:.19,size:.40,depth:.78},
 {alt:1e14,kind:'galaxy',x:.75,size:.37,depth:.80},
 {alt:1e15,kind:'nebula',x:.17,size:.33,depth:.82},
 {alt:MAX_HEIGHT,kind:'hole',x:.78,size:.19,depth:.90}
].map(Object.freeze));
// Fixed world coordinates; no random changes while rendering or crossing altitude bands.
const DEEP_STARS=Object.freeze(Array.from({length:12},(_,band)=>Array.from({length:30},(_,i)=>{
 const seed=gateMix(Math.imul(band+1,0x9e3779b9)^Math.imul(i+1,0x85ebca6b));
 return Object.freeze({alt:1e4*Math.pow(10,band+(i+.25)/30),x:(seed%997)/997,depth:.76+(seed%17)/100,size:i%13===0?2:1,color:i%5===0?'#e3bd90':'#a9b9e8'});
})).flat());
function spaceLandmarkPose(o,f,w,h){return {x:w*o.x,y:layerY(o.alt,f,h,o.depth),r:Math.min(w,h*.92,480)*o.size}}
function spaceStarPose(s,f,w,h){return {x:s.x*w,y:layerY(s.alt,f,h,s.depth),size:s.size,color:s.color}}
function drawPlanetDisk(q,x,y,r,kind){
 const colors=kind==='moon'?['#454965','#b6c1d4','#e2e7df','#747c98']:kind==='earth'?['#142c65','#316cb0','#9bd9ed','#4b9f98']:kind==='mars'?['#6e3445','#c87951','#f5b783','#8d4945']:['#58404f','#c7956d','#f3d8a4','#966274'];
 const radius=r*.76;
 q.save();q.beginPath();q.arc(x,y,radius,0,Math.PI*2);q.clip();
 const grad=q.createLinearGradient(x-radius,y-radius,x+radius,y+radius);grad.addColorStop(0,colors[2]);grad.addColorStop(.42,colors[1]);grad.addColorStop(1,colors[0]);q.fillStyle=grad;q.fillRect(x-radius,y-radius,radius*2,radius*2);
 if(kind==='moon'){
  for(let j=0;j<11;j++){const a=j*2.39996,d=radius*(.18+(j*7%11)/14),cx=x+Math.cos(a)*d,cy=y+Math.sin(a)*d,cr=radius*(.065+(j%4)*.035);q.fillStyle=colors[3];q.beginPath();q.ellipse(cx,cy,cr,cr*.78,0,0,Math.PI*2);q.fill();q.strokeStyle=colors[2];q.lineWidth=Math.max(1,cr*.13);q.beginPath();q.arc(cx,cy,cr,2.7,4.9);q.stroke()}
 }else if(kind==='earth'){
  for(let j=0;j<9;j++){const cx=x+radius*(Math.sin(j*2.37)*.65),cy=y+radius*(Math.cos(j*1.73)*.70),s=radius*(.15+j%3*.06);pixel(q,cx-s,cy-s*.4,s*1.8,s*.8,colors[3]);pixel(q,cx-s*.5,cy+s*.3,s*.8,s*.85,'#387969')}
  q.globalAlpha=.45;for(let j=0;j<7;j++){const cy=y-radius+j*radius*.30,cx=x+Math.sin(j*2.2)*radius*.28;pixel(q,cx-radius*.34,cy,radius*.70,Math.max(2,radius*.06),'#ecf7ff')}q.globalAlpha=1;
 }else{
  q.globalAlpha=.36;for(let j=0;j<12;j++){const cy=y-radius+j*radius*.18,cx=x+Math.sin(j*1.8)*radius*.18;pixel(q,cx-radius,cy,radius*2,Math.max(1,radius*(.035+j%3*.025)),j%2?colors[3]:colors[2])}q.globalAlpha=1;
  if(kind==='mars'){q.fillStyle='#dca18a';q.beginPath();q.ellipse(x-radius*.17,y+radius*.18,radius*.31,radius*.10,-.24,0,Math.PI*2);q.fill()}
 }
 q.restore();
 q.strokeStyle=kind==='earth'?'#73c9f0':colors[3];q.lineWidth=Math.max(1,r*.025);q.beginPath();q.arc(x,y,radius,0,Math.PI*2);q.stroke();
 if(kind==='earth'){q.globalAlpha=.23;q.strokeStyle='#9edaff';q.lineWidth=Math.max(2,r*.045);q.beginPath();q.arc(x,y,radius+r*.04,0,Math.PI*2);q.stroke();q.globalAlpha=1}
}
function drawSpaceLandmark(q,o,p){
 const {x,y,r}=p;if(r<=0)return;q.save();
 if(o.kind==='hole')drawHole(q,x,y,r);
 else if(o.kind==='planet'){
  const rings=front=>{q.save();q.translate(x,y);q.rotate(-.36);for(let j=0;j<3;j++){q.strokeStyle=['#8a7186','#e8b884','#b68569'][j];q.lineWidth=Math.max(1,r*(.11-j*.025));q.beginPath();q.ellipse(0,0,r*(1.12+j*.09),r*(.24+j*.034),0,0,front?Math.PI:Math.PI*2);q.stroke()}q.restore()};
  rings(false);drawPlanetDisk(q,x,y,r,'planet');rings(true);
 }else if(['moon','earth','mars'].includes(o.kind))drawPlanetDisk(q,x,y,r,o.kind);
 else if(o.kind==='station'||o.kind==='satellite'){
  const s=r/12;q.save();q.translate(x,y);q.rotate(o.kind==='station'?-.21:.28);
  for(const side of [-1,1]){const px=side<0?-11*s:4*s;pixel(q,px,-3*s,7*s,6*s,'#344d88');pixel(q,px+s,-2*s,5*s,4*s,'#688fbf');for(let j=1;j<7;j++)pixel(q,px+j*s,-3*s,Math.max(1,s*.16),6*s,'#a6c7e9');pixel(q,px,0,7*s,Math.max(1,s*.3),'#394f83')}
  pixel(q,-4*s,-s,8*s,2*s,'#aab8cf');pixel(q,-3*s,-4*s,6*s,8*s,'#d9e1e9');pixel(q,-2*s,-3*s,4*s,2*s,'#f4e1b8');pixel(q,-2*s,2*s,4*s,2*s,'#7f8ba5');pixel(q,-s,-6*s,2*s,12*s,'#b4c2d2');pixel(q,-2*s,-2*s,4*s,2*s,'#628ac7');q.strokeStyle='#c7d4e3';q.lineWidth=Math.max(1,s*.5);q.beginPath();q.arc(0,-5*s,3*s,Math.PI,2*Math.PI);q.stroke();q.restore();
 }else if(o.kind==='comet'){
  for(let j=19;j>=0;j--){const k=j/20;q.globalAlpha=(1-k)*.48;pixel(q,x-j*r*.105,y+j*r*.035,r*(.15+k*.12),r*(.12+k*.07),j%2?'#78a7cc':'#b3d6eb')}q.globalAlpha=1;pixel(q,x-r*.11,y-r*.09,r*.22,r*.18,'#fff2d7');
 }else if(o.kind==='aurora'){
  q.globalAlpha=.22;for(let j=0;j<44;j++){const k=j/43,xx=x-r+2*r*k,yy=y+Math.sin(k*8)*r*.16;pixel(q,xx,yy-r*.28,Math.max(2,r*.055),r*(.32+.16*Math.sin(k*13)**2),j%3?'#59cbbd':'#8dc9f6')}
 }else{
  const galaxy=o.kind==='galaxy';for(let j=0;j<78;j++){const a=j*2.39996,d=Math.sqrt((j+.5)/78)*r,arm=galaxy?a+d/r*3:a,xx=x+Math.cos(arm)*d,yy=y+Math.sin(arm)*d*(galaxy?.40:.60);q.globalAlpha=.13+(1-d/r)*.34;const size=Math.max(1,r*(.025+j%4*.012));pixel(q,xx,yy,size*1.6,size,j%4===0?'#f4c6b5':j%2?'#a48bd0':'#7195d5')}q.globalAlpha=.55;pixel(q,x-r*.035,y-r*.025,r*.07,r*.05,'#eee1d8');
 }
 q.restore();
}
function drawHole(q,x,y,r,t=0){q.save();q.translate(x,y);q.rotate(-.28);for(let i=8;i>=1;i--){q.strokeStyle=i%2?'#b34279':'#e66e41';q.globalAlpha=.035+(8-i)*.017;q.lineWidth=Math.max(1,r*.15);q.beginPath();q.ellipse(0,0,r*(1.05+i*.115),r*(.23+i*.047),0,0,Math.PI*2);q.stroke()}q.globalAlpha=1;for(let i=5;i>=1;i--){q.strokeStyle=['#ffdf9a','#ffb55c','#c45c42','#723650','#39213e'][i-1];q.lineWidth=Math.max(1,r*.065);q.beginPath();q.ellipse(0,0,r*(1+i*.13),r*(.24+i*.045),0,0,Math.PI*2);q.stroke()}q.fillStyle='#030207';q.beginPath();q.arc(0,0,r*.57,0,Math.PI*2);q.fill();q.strokeStyle='#f4bc80';q.lineWidth=Math.max(1,r*.035);q.stroke();q.restore()}
function drawDeepSpace(q,w,h,f,top){
 if(h<=top||w<=0)return;
 const starlight=ease(15000,50000,f.meters);
 if(starlight<=0&&f.meters<15000)return;
 q.save();q.beginPath();q.rect(0,top,w,h-top);q.clip();
 for(const s of DEEP_STARS){const p=spaceStarPose(s,f,w,h);if(p.y<top||p.y>=h)continue;q.globalAlpha=.46*starlight;pixel(q,p.x,p.y,p.size,p.size,p.color)}
 q.globalAlpha=1;
 for(const o of SPACE_LANDMARKS){const p=spaceLandmarkPose(o,f,w,h);if(p.y+p.r*1.5<top||p.y-p.r*1.5>h)continue;drawSpaceLandmark(q,o,p)}
 q.restore();
}
// One short success accent per real gate notice; no changes to progression or reward.
function gatePassPose(g,age){
 if(!Number.isFinite(age)||age<0||age>=850||g.last!=='perfect'||g.practiceGate!==null)return null;
 const index=g.gateIndex-1,b=BREAKTHROUGHS[index];
 if(!b||!g.gateNotice?.startsWith(b.name+' 성공!'))return null;
 return {index,progress:age/850,color:['#d8f6ff','#82dcff','#e1e5ff','#ffd4a0','#e0b0ff'][index]};
}
function drawGatePassFX(q,g,w,h,age,top=0,quiet=false){
 const p=gatePassPose(g,age);
 if(!p||quiet||w<=0||h<=top)return;
 const k=1-p.progress,span=h-top,cy=top+span*(.25+.48*p.progress);
 q.save();q.beginPath();q.rect(0,top,w,span);q.clip();
 q.globalAlpha=k*.7;q.strokeStyle=p.color;q.lineWidth=2;
 for(let i=0;i<2;i++){const rx=w*(.16+.36*p.progress)+i*9;
  q.beginPath();q.ellipse(w/2,cy,rx,Math.max(3,rx*.17),0,0,Math.PI*2);q.stroke()}
 q.globalAlpha=k*.55;q.fillStyle=p.color;
 for(let i=0;i<8;i++){const x=w*(.08+.12*(i%4))+(i>=4?w*.48:0);q.fillRect(x,cy-8-(i%3)*7,2,8+12*p.progress)}
 q.restore();
}
function drawBlackHoleEnding(q,w,h,g,team,colors,quiet=false){const p=clamp(g.endingTime/BLACK_HOLE_SECONDS,0,1),cx=w*.5,cy=h*.43,r=Math.min(w,h)*(.16+.12*p);q.fillStyle='#090511';q.fillRect(0,0,w,h);if(art.scenery?.nebula){q.save();q.globalAlpha=.48*(1-p*.4);q.imageSmoothingEnabled=true;worldCover(q,art.scenery.nebula,w,h,0);q.restore()}q.save();for(let i=0;i<60;i++){const a=i*2.39996+(quiet?0:p*3),d=(.15+(i*17%59)/59)*Math.hypot(w,h)*.55*(1-p*.72),x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;q.globalAlpha=.7*(1-p*.45);pixel(q,x,y,i%7===0?3:1,i%7===0?3:1,i%3?'#c5c6ee':'#ffc17a')}q.restore();drawHole(q,cx,cy,r);for(let i=0;i<2;i++){const angle=(i?1:-1)*(quiet?0:p*6)+i*Math.PI,d=(1-p)*Math.min(w*.32,h*.28),scale=Math.min(1.2,w/260,h/320)*(1-p);if(scale<=0)continue;q.save();q.translate(cx+Math.cos(angle)*d,cy+Math.sin(angle)*d);if(!quiet)q.rotate(angle*p);q.globalAlpha=1-p*.65;sprite(q,0,20*scale,scale,colors[team[i]],'fall',i===1,team[i],team[i]===STUDENT_CHARACTER?studentAbsorptionFrame(p,quiet):26,false);q.restore()}if(p>.72){q.fillStyle='rgba(0,0,0,'+clamp((p-.72)/.28,0,1)+')';q.fillRect(0,0,w,h)}}

// Cosmetic effects are rendering-only; never change timing, height, score or RNG.
const COSMETICS=Object.freeze([
 {id:'fire',kind:'trail',name:'불꽃 궤적',cost:200,desc:'붉은 불꽃과 잔불'},
 {id:'bolt',kind:'trail',name:'번개 궤적',cost:350,desc:'푸른 전기와 섬광'},
 {id:'rainbow',kind:'trail',name:'무지개 궤적',cost:500,desc:'일곱 빛깔 리본'},
 {id:'confetti',kind:'trail',name:'폭죽 종이 궤적',cost:450,desc:'알록달록한 종이 조각과 별'},
 {id:'gold',kind:'aura',name:'황금 오라',cost:600,desc:'금빛 별과 광채'},
 {id:'galaxy',kind:'aura',name:'은하수 오라',cost:800,desc:'보랏빛 은하와 별'},
 {id:'blackhole',kind:'aura',name:'블랙홀 오라',cost:1500,desc:'검은 중심과 보라색 고리'},
 {id:'frost',kind:'aura',name:'얼음 결정 오라',cost:950,desc:'푸른 육각 결정과 서리'},
 {id:'nova',kind:'super',name:'슈퍼 점프 폭발',cost:1000,desc:'슈퍼 점프 순간 황금 충격파'},
 {id:'comic',kind:'super',name:'만화 대폭발',cost:1350,desc:'만화처럼 퍼지는 별과 집중선'},
 {id:'paperstorm',kind:'trail',name:'휴지 폭풍',cost:1800,desc:'공중에서 풀려 나가는 휴지와 종이 조각'},
 {id:'duckfleet',kind:'aura',name:'우주 오리 편대',cost:2400,desc:'캐릭터 주변을 도는 노란 고무 오리'},
 {id:'potburst',kind:'super',name:'냄비 대폭발',cost:3200,desc:'슈퍼 점프 순간 날아가는 냄비 뚜껑과 김'},
 {id:'bubble',kind:'trail',name:'비눗방울 궤적',cost:150,desc:'통통 튀는 투명 비눗방울'},
 {id:'orbit',kind:'aura',name:'미니 행성 오라',cost:650,desc:'작은 행성과 달이 주변을 공전'},
 {id:'popcorn',kind:'super',name:'팝콘 대폭발',cost:2200,desc:'슈퍼 점프 순간 황금 팝콘이 터져 나옴'}
].map(Object.freeze));
const COSMETIC_KINDS=['trail','aura','super'];
function cosmeticState(saved){const owned=[...new Set(Array.isArray(saved?.cosmeticOwned)?saved.cosmeticOwned.filter(id=>COSMETICS.some(i=>i.id===id)):[])];const equip={};for(const k of COSMETIC_KINDS){const id=saved?.cosmeticEquip?.[k];equip[k]=owned.includes(id)&&COSMETICS.some(i=>i.id===id&&i.kind===k)?id:''}return {cosmeticOwned:owned,cosmeticEquip:equip}}
function cosmeticAction(d,id){const item=COSMETICS.find(i=>i.id===id);if(!item)return 'invalid';if(!d.cosmeticOwned.includes(id)){if(!Number.isSafeInteger(d.coins)||d.coins<item.cost)return 'poor';d.coins-=item.cost;d.cosmeticOwned.push(id);d.cosmeticEquip[item.kind]=id;return 'bought'}if(d.cosmeticEquip[item.kind]===id){d.cosmeticEquip[item.kind]='';return 'off'}d.cosmeticEquip[item.kind]=id;return 'on'}
function cosmeticPreviewEquip(d,id,combined=true){
 const item=COSMETICS.find(i=>i.id===id),equip=combined?{...d.cosmeticEquip}:{};
 if(item)equip[item.kind]=item.id;return equip;
}
function cosmeticPreviewFrame(ms,quiet=false,superFocus=false){
 const period=superFocus?1100:2400,t=quiet?(superFocus?220:420):Math.max(0,ms)%period,u=t/period;
 return {u,age:t,foot:214-76*4*u*(1-u),clock:t,superJump:t<650};
}
function cosmeticStar(q,x,y,r,color){q.fillStyle=color;q.beginPath();q.moveTo(x,y-r);q.lineTo(x+r*.32,y-r*.32);q.lineTo(x+r,y);q.lineTo(x+r*.32,y+r*.32);q.lineTo(x,y+r);q.lineTo(x-r*.32,y+r*.32);q.lineTo(x-r,y);q.lineTo(x-r*.32,y-r*.32);q.closePath();q.fill()}
function cosmeticDraw(q,e,x,foot,s,t,u,age,superJump,hudSafe=0,quiet=false){
 if(!e||(!e.trail&&!e.aura&&!e.super)||s<=0)return;
 q.save();q.beginPath();q.rect(0,hudSafe,q.canvas.width,Math.max(0,q.canvas.height-hudSafe));q.clip();q.translate(x,foot-44*s);q.scale(s,s);const phase=quiet?0:t/1000,dir=u<.5?1:-1;
 if(e.trail){const n=quiet?6:15;for(let j=n;j>=1;j--){const v=j/n,yy=dir*(14+v*78),xx=Math.sin(phase*8+j*.72)*(5+v*11);q.globalAlpha=(1-v*.84)*.8;
 if(e.trail==='fire'){q.fillStyle=['#fff2a1','#ffbc42','#ff6834','#da314c'][Math.min(3,Math.floor(v*4))];q.beginPath();q.ellipse(xx,yy,4+v*5,5+v*8,0,0,Math.PI*2);q.fill();if(j%3===0)cosmeticStar(q,xx+12,yy,3,'#ffdf80')}
 else if(e.trail==='bolt'){q.strokeStyle=j%2?'#8eeeff':'#c1b4ff';q.lineWidth=2.8-v;q.beginPath();q.moveTo(xx-7,yy);q.lineTo(xx+6,yy+5);q.lineTo(xx-3,yy+10);q.stroke();if(j%3===0)cosmeticStar(q,xx+10,yy,3,'#fff')}
 else if(e.trail==='confetti'){const colors=['#ff7199','#ffd76b','#8ae0dc','#b7a2ff','#fff1d2'];q.save();q.translate(xx+(j%2?9:-9),yy);q.rotate(j*.83+phase*2);pixel(q,-3,-2,6,3,colors[j%5]);q.restore();if(j%4===0)cosmeticStar(q,xx,yy,3,'#fff5b8')}
 else if(e.trail==='paperstorm'){q.save();q.translate(xx,yy);q.rotate(j*.65+phase*1.5);pixel(q,-4,-3,8,6,'#fff5e2');pixel(q,-4,1,8,2,'#a6b5c5');if(j%3===0)pixel(q,-6,-4,3,8,'#d8dfe9');q.restore()}
 else if(e.trail==='bubble'){q.strokeStyle=j%2?'#b7ecff':'#ffc5eb';q.lineWidth=1.5;q.beginPath();q.ellipse(xx,yy,3+v*6,3+v*6,0,0,Math.PI*2);q.stroke();pixel(q,xx-2,yy-3,2,2,'#fff8ec')}
 else if(e.trail==='rainbow'){for(let k=0;k<7;k++){q.strokeStyle=['#ff5268','#ffad46','#ffe666','#72e99b','#56d9ff','#8098ff','#e6a0ff'][k];q.lineWidth=2.5;q.beginPath();q.moveTo(xx+(k-3)*3,yy);q.lineTo(xx+(k-3)*3,yy+dir*8);q.stroke()}}}}
 q.globalAlpha=1;
 if(e.aura==='frost'){q.globalAlpha=.55;for(let j=0;j<(quiet?4:8);j++){const a=j*Math.PI/4+phase*.7,xx=Math.cos(a)*48,yy=Math.sin(a)*55;q.save();q.translate(xx,yy);q.rotate(a);q.strokeStyle='#a6edff';q.lineWidth=1.8;q.beginPath();for(let k=0;k<3;k++){const angle=k*Math.PI/3;q.moveTo(-Math.cos(angle)*6,-Math.sin(angle)*6);q.lineTo(Math.cos(angle)*6,Math.sin(angle)*6)}q.stroke();q.restore()}q.globalAlpha=.4;q.strokeStyle='#79c9ee';q.lineWidth=1.5;q.beginPath();q.ellipse(0,0,43,51,-.2,0,Math.PI*2);q.stroke();q.globalAlpha=1}
 else if(e.aura==='orbit'){q.globalAlpha=.45;q.strokeStyle='#b2d8ff';q.lineWidth=1.5;q.beginPath();q.ellipse(0,0,52,35,-.4,0,Math.PI*2);q.stroke();q.globalAlpha=.9;for(let j=0;j<3;j++){const a=phase*1.6+j*Math.PI*2/3,xx=Math.cos(a)*50,yy=Math.sin(a)*35;pixel(q,xx-4,yy-4,8,8,['#78d8ce','#ffc17e','#bdb3ff'][j]);pixel(q,xx-3,yy-3,3,2,'#fff1d6');pixel(q,xx+2,yy+2,3,2,'#5966a4')}}
 else if(e.aura==='duckfleet'){const n=quiet?3:5;for(let j=0;j<n;j++){const a=j*Math.PI*2/n+phase*1.1,xx=Math.round(Math.cos(a)*49),yy=Math.round(Math.sin(a)*51);q.save();q.globalAlpha=.9;q.translate(xx-8,yy-8);if(Math.cos(a)<0){q.translate(16,0);q.scale(-1,1)}const p=COMIC_EXTRAS.duck;for(let row=0;row<8;row++)for(let col=0;col<8;col++){const d=Number(p.rows[row][col]);if(d)pixel(q,col*2,row*2,2,2,p.colors[d-1])}q.restore()}}
 else if(e.aura){const color=e.aura==='gold'?'#ffd56a':e.aura==='galaxy'?'#c4a4ff':'#bf79ff';q.globalAlpha=.30;q.strokeStyle=color;q.lineWidth=3;q.beginPath();q.ellipse(0,0,41,49,-.25,0,Math.PI*2);q.stroke();q.globalAlpha=.72;q.lineWidth=1.5;q.beginPath();q.ellipse(0,0,46,54,.3,phase,phase+Math.PI*1.6);q.stroke();for(let j=0;j<(quiet?4:10);j++){const a=j*Math.PI*2/(quiet?4:10)+phase*1.3;cosmeticStar(q,Math.cos(a)*48,Math.sin(a)*55,2.5+(j%3),j%3===0?'#fff6da':color)}if(e.aura==='blackhole'){q.globalAlpha=.75;q.strokeStyle='#37214f';q.lineWidth=5;q.beginPath();q.ellipse(0,0,52,26,-.42,0,Math.PI*2);q.stroke();q.strokeStyle='#d797ff';q.lineWidth=2;q.stroke()}}
 if(e.super==='comic'&&superJump&&age>=0&&age<650){const k=quiet?.5:age/650;q.globalAlpha=.85*(1-k);for(let j=0;j<12;j++){const a=j*Math.PI/6,r=28+k*60,xx=Math.cos(a)*r,yy=Math.sin(a)*r*.66+12;q.strokeStyle=j%2?'#ffb650':'#fff0a7';q.lineWidth=2.5;q.beginPath();q.moveTo(Math.cos(a)*r*.7,Math.sin(a)*r*.46+12);q.lineTo(xx,yy);q.stroke();if(j%2===0)cosmeticStar(q,xx,yy,5,'#fff5c5')}}
 else if(e.super==='popcorn'&&superJump&&age>=0&&age<650){const k=quiet?.5:age/650,n=quiet?6:12;q.globalAlpha=.9*(1-k);for(let j=0;j<n;j++){const a=j*Math.PI*2/n,r=25+k*(44+j%3*7),xx=Math.cos(a)*r,yy=Math.sin(a)*r*.8;pixel(q,xx-4,yy-2,8,5,'#ffce6e');pixel(q,xx-2,yy-5,5,8,'#fff4bd');pixel(q,xx+2,yy+1,3,3,'#dc9349')}}
 else if(e.super==='potburst'&&superJump&&age>=0&&age<650){const k=quiet?.5:age/650;q.globalAlpha=.9*(1-k);for(let j=0;j<(quiet?4:8);j++){const a=j*Math.PI*2/(quiet?4:8),r=31+k*46,xx=Math.cos(a)*r,yy=Math.sin(a)*r*.8;q.save();q.translate(xx,yy);q.rotate(a+k*2);pixel(q,-9,-3,18,4,'#899caf');pixel(q,-7,-5,14,2,'#e8edf5');pixel(q,-3,-8,6,3,'#e8a057');pixel(q,-10,1,20,2,'#536d89');q.restore();cosmeticStar(q,xx*.7,yy*.7,3,'#fff1d2')}}
 else if(e.super==='nova'&&superJump&&age>=0&&age<650){const k=quiet?.5:age/650;q.globalAlpha=.85*(1-k);for(let j=0;j<3;j++){q.strokeStyle=['#fff5bb','#ffce5c','#ff814a'][j];q.lineWidth=3-j*.5;q.beginPath();q.ellipse(0,15,25+k*65+j*9,18+k*46+j*7,0,0,Math.PI*2);q.stroke()}for(let j=0;j<12;j++){const a=j*Math.PI/6;cosmeticStar(q,Math.cos(a)*(27+k*70),Math.sin(a)*(24+k*45)+15,4,'#fff1ac')}}q.restore();
}

// Local coordinates face the partner. The original board and flight coordinates stay untouched.
function flightComedy(g,u,quiet,ready){
 if(quiet||ready||g.done||g.ending||g.superJump||g.practiceGate!==null||
    activeBreakthrough(g)||bonusEventVisual(g)>=0||u<=.15||u>=.79||!art.jumpProps)return null;
 // Alternating players each get the three patterns once in six launches.
 const take=(Math.floor(g.impacts/2)+g.rhythmSeed%3)%3;
 const t=(u-.15)/.64,beat=Math.sin(Math.PI*t);
 // Hold at the jumper, then send the prop back just above the partner's head.
 const back=take===1?clamp((t-.51)/.30,0,1):0;
 const duck=take===1?Math.sin(Math.PI*clamp((t-.67)/.33,0,1)):0;
 return {take,t,beat,back,duck,alternate:Math.floor(g.impacts/2)%2===0,alpha:Math.min(1,beat*2.8),hit:Math.sin(Math.PI*clamp((t-.36)/.48,0,1))};
}
function flightAct(v,{take,t,beat,hit}){
 const wave=Math.sin(t*Math.PI*6),arc=Math.sin(t*Math.PI),spin=t*Math.PI*2;
 let x=36,y=-50,size=35,angle=0,tilt=0,behind=false;
 switch(v){
  case 0: // The collectible slips, tumbles, then gets caught.
   x=25+44*arc;y=-39-36*arc+23*hit;angle=spin;tilt=.36*hit;break;
  case 1: // The gaming chair ejects the player and drops away.
   behind=true;size=68;x=24*hit;y=-32+60*t*t;angle=-.74*hit;tilt=-.32*hit;break;
  case 2: // A runaway desk fan pushes its seller backwards.
   x=73-28*hit;y=-46+8*wave;size=43;angle=.19*wave;tilt=-.32*hit;break;
  case 3: // A giant light stick turns into a swinging pendulum.
   angle=wave*1.1;x=40+16*Math.sin(angle);y=-51-17*arc;size=48;tilt=-angle*.22;break;
  case 4: // Toupee flies off and lands sideways.
   x=47*arc;y=-68-16*arc;size=45;angle=spin+.45*t;tilt=.32*arc;break;
  case 5: // Exam paper sticks to the student's face, then peels away.
   x=58*(1-hit);y=-38-27*hit;size=42;angle=.8*wave*(1-hit);tilt=.25*wave*hit;break;
  case 6: // The bottle shakes violently before shooting up like a cork.
   x=39+5*wave;y=-20-68*t*t;angle=.42*wave;tilt=-.28*hit;break;
  case 7: // A hen drags the owner by the collar.
   x=39-24*hit;y=-66-10*Math.abs(wave);size=43;angle=.22*wave;tilt=-.36*hit;break;
  case 8: // A self-packing courier sinks into an open carton.
   x=34*(1-hit);y=6-26*hit;size=65;angle=.2*wave;tilt=.19*wave;break;
  case 9: // The dumbbell wins the tug of war.
   x=37+12*arc;y=-66+62*hit;size=47;angle=.72*wave;tilt=.43*hit;break;
  case 10: // Ramen flips and returns as a hat.
   x=48*(1-t);y=-29-45*t-26*arc;size=42;angle=spin;tilt=-.28*hit;break;
  case 11: // Midair nap, followed by a startled wake-up.
   x=30-15*hit;y=-30-4*hit;size=44;angle=-.42*hit;tilt=.55*hit;break;
 }
 return {x,y,size,angle,tilt:tilt*beat,behind};
}
function drawFlightProp(q,x,foot,scale,flip,variant,beat,act,top,partnerX,partnerY){
 if(scale<=0)return;
 const dir=flip?-1:1,w=q.canvas.width,h=q.canvas.height;
 const put=(dx,dy,size,angle,alpha)=>{
  const width=size*scale,edge=width*.71+2;
  if(h-top<edge*2||w<edge*2)return;
  const px=clamp(x+dir*dx*scale,edge,w-edge),py=clamp(foot+dy*scale,top+edge,h-edge);
  q.save();q.globalAlpha*=alpha;q.translate(px,py);q.rotate(angle*dir);
  if(flip!==(variant===2))q.scale(-1,1);
  q.drawImage(art.jumpProps,variant%4*128,Math.floor(variant/4)*128,128,128,-width/2,-width/2,width,width);
  q.restore();
 };
 const {t,take,alpha,hit}=beat,{x:dx,y,size,angle}=act;
 if(take===0)put(dx,y,size,angle,alpha);
 if(take===1){ // The partner tosses the prop into the flight path.
  const p=Math.min(1,t/.5)-beat.back,rest=1-p;
  const startX=(partnerX-x)*dir/scale-24;
  const startY=(Math.min(partnerY,h)-foot)/scale-42;
  const rebound=beat.back*beat.back;
  const spin=beat.back>0?beat.back*6.28:-rest*6.28;
  put((startX+29*rebound)*rest+dx*p,
      (startY-49*rebound-16*beat.duck)*rest+y*p-4*p*rest*34,
      size*(.65+.35*p),angle+spin,alpha);
 }
 if(take===2){ // Overshoot, grow on impact, and ricochet toward the middle.
  put(dx+52*Math.max(0,(t-.56)/.44),y+18*Math.sin(t*Math.PI*2),size*(.76+.55*hit),angle+.68*Math.sin(t*Math.PI*3),alpha);
 }
}

// Each row has its own anticipation, hold, surprise and payoff timing.
const BODY_GAGS=[
 [5,.18,.54,.72], [1,.16,.48,.68], [10,.19,.41,.66],
 [4,.18,.39,.72], [9,.17,.46,.67], [11,.30,.48,.71],
 [0,.21,.42,.65], [2,.19,.44,.69], [3,.18,.46,.70],
 [6,.24,.38,.67], [7,.17,.39,.72], [8,.20,.37,.68]
];
// Rows 0–11 match character indices. The extra research outfit belongs to student 5.
const OUTFIT_GAGS=['red-demon','blue-god','vendor-emperor','fan-star','boss-gold','student-wizard',
 'yogurt-space','chicken-gold','courier-galaxy','gym-god','pc-master','reserve-space','student-research'];
// Atlas order: all rare outfits, then hero outfits except wizard and chef.
const JUMP_COSTUMES=[
 'red-festival','blue-pro','vendor-repair','fan-concert','boss-vacation','student-sports',
 'yogurt-market','chicken-mascot','courier-express','gym-builder','pc-night','reserve-leave',
 'red-hero','blue-cyber','vendor-robot','fan-manager','boss-hero',
 'yogurt-agent','chicken-knight','courier-ninja','gym-hero','reserve-trainer'
];
// Four rows per character in costume tier order, starting with the base look.
const ALTERNATE_GAGS=new Map([
 [4,{start:0}], [5,{start:4,column:examGagColumn}],
 [1,{start:8,column:gamerGagColumn}], [0,{start:12,column:fanGagColumn}],
 [10,{start:16,column:pcCafeGagColumn}], [2,{start:20,column:vendorGagColumn}],
 [3,{start:0,column:idolGagColumn,sheet:'alternateGags2'}]
]);
function idolGagColumn(tier,t){
 // A second scarf swing before it wraps around the fan.
 if(tier===1)return t<.15?0:t<.27?1:t<.38?2:t<.47?1:t<.66?2:3;
 if(tier===2)return t<.18?0:t<.40?1:t<.65?2:3;
 if(tier===3)return t<.19?0:t<.46?1:t<.63?2:3;
 return t<.16?0:t<.38?1:t<.69?2:3;
}
function vendorGagColumn(tier,t){
 // Two turns on the screwdriver before the dizzy pose.
 if(tier===1)return t<.14?0:t<.27?1:t<.37?2:t<.47?1:t<.67?2:3;
 if(tier===2)return t<.17?0:t<.42?1:t<.59?2:3;
 if(tier===3)return t<.22?0:t<.46?1:t<.61?2:3;
 return t<.17?0:t<.35?1:t<.68?2:3;
}
function pcCafeGagColumn(tier,t){
 // Pause on the inflated bubble and the falling egg before impact.
 if(tier===1)return t<.14?0:t<.35?1:t<.73?2:3;
 if(tier===2)return t<.18?0:t<.37?1:t<.69?2:3;
 if(tier===3)return t<.22?0:t<.44?1:t<.61?2:3;
 return t<.18?0:t<.36?1:t<.63?2:3;
}
function fanGagColumn(tier,t){
 // Repeat the glow-stick swing before taking off.
 if(tier===1)return t<.16?0:t<.28?1:t<.38?2:t<.48?1:t<.62?2:3;
 if(tier===0)return t<.19?0:t<.43?1:t<.67?2:3;
 if(tier===2)return t<.14?0:t<.36?1:t<.68?2:3;
 return t<.18?0:t<.47?1:t<.62?2:3;
}
function gamerGagColumn(tier,t){
 // Two keystrokes, then hold the broken keyboard before the tears.
 if(tier===1)return t<.14?0:t<.27?1:t<.36?0:t<.48?1:t<.71?2:3;
 if(tier===0)return t<.16?0:t<.43?1:t<.65?2:3;
 if(tier===2)return t<.21?0:t<.39?1:t<.58?2:3;
 return t<.18?0:t<.46?1:t<.67?2:3;
}
function examGagColumn(tier,t){
 // The late runner takes two full strides before the spinning-feet pose.
 if(tier===1)return t<.20?0:t<.32?1:t<.43?2:t<.54?1:t<.66?2:3;
 // Hold the snapped pencil, the first wrong answers, or the caffeine jolt.
 if(tier===0)return t<.15?0:t<.44?1:t<.68?2:3;
 if(tier===2)return t<.19?0:t<.41?1:t<.64?2:3;
 return t<.23?0:t<.49?1:t<.63?2:3;
}
function bodyGagFrame(v,gag){
 if(!gag)return null;
 const row=BODY_GAGS.findIndex(entry=>entry[0]===v);
 if(row<0)return null;
 const [,a,b,c]=BODY_GAGS[row],t=gag.t;
 const col=t<a?0:t<b?1:t<c?2:3;
 const routine=gag.alternate&&ALTERNATE_GAGS.get(v);
 const sheet=routine?.sheet??'alternateGags';
 if(routine&&art[sheet]){
  const id=activeCostumeArt.get(v)?.id;
  const tier=activeCostumeArt.has(v)?COSTUMES.find(c=>c.character===v&&c.id===id)?.tier:0;
  if(tier!==undefined){
   const frame=routine.column?.(tier,t)??col;
   return {row:routine.start+tier,col:frame,alternate:sheet};
  }
 }
 if(activeCostumeArt.has(v)&&!pcChef(v)){
  const id=activeCostumeArt.get(v).id;
  const extra=JUMP_COSTUMES.indexOf(id);
  if(extra>=0){
   if(!art.jumpCostumes||!COSTUMES.some(c=>c.id===id&&c.character===v))return null;
   return {row:extra,col,extra:true};
  }
  const outfit=OUTFIT_GAGS.indexOf(id);
  return art.outfitGags&&outfit>=0&&(outfit===12?5:outfit)===v?{row:outfit,col,outfit:true}:null;
 }
 return art.bodyGags?{row:pcChef(v)?BODY_GAGS.length:row,col}:null;
}
function drawBodyGag(q,x,foot,scale,flip,{row,col,outfit,extra,alternate}){
 const size=104*scale;
 q.save();
 q.translate(Math.round(x),Math.round(foot));
 if(flip)q.scale(-1,1);
 q.imageSmoothingEnabled=true;
 const cell=extra?128:(outfit||alternate)?160:192;
 const sheet=alternate?art[alternate]:extra?art.jumpCostumes:outfit?art.outfitGags:art.bodyGags;
 q.drawImage(sheet,col*cell,row*cell,cell,cell,-size/2,-size,size,size);
 q.restore();
}
