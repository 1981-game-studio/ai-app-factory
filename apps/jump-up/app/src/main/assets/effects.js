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
 // Feather ONLY the fixed artwork boundary. It is not an altitude-dependent scene crossfade.
 const roof=make(480,854),r=roof.getContext('2d');r.drawImage(art.roof,0,0,480,854);
 r.globalCompositeOperation='destination-in';let mask=r.createLinearGradient(0,0,0,170);mask.addColorStop(0,'#0000');mask.addColorStop(1,'#000');r.fillStyle=mask;r.fillRect(0,0,480,854);
 const stars=make(480,854),s=stars.getContext('2d');s.drawImage(art.sky,480,0,480,854,0,0,480,854);
 s.globalCompositeOperation='destination-in';mask=s.createLinearGradient(0,0,0,854);mask.addColorStop(0,'#000');mask.addColorStop(.77,'#000');mask.addColorStop(1,'#0000');s.fillStyle=mask;s.fillRect(0,0,480,854);
 worldCache={roof,stars};return worldCache;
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
function drawSkyEncounter(q,node,frame,w,h,t,top=0){
 const p=skyObjectPose(node,frame,w,h,t);
 if(!art.objects||!p||p.x+p.w<=0||p.x>=w||p.y+p.h<=top||p.y>=h)return;
 q.save();q.beginPath();q.rect(0,top,w,Math.max(0,h-top));q.clip();q.globalAlpha=p.alpha;q.imageSmoothingEnabled=false;
 if(p.flip){q.translate(p.x+p.w,p.y);q.scale(-1,1);q.drawImage(art.objects,p.sx,p.sy,p.sw,p.sh,0,0,p.w,p.h)}
 else q.drawImage(art.objects,p.sx,p.sy,p.sw,p.sh,p.x,p.y,p.w,p.h);
 q.restore();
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
 if(tex&&visibleBand(cosmicTop,cosmicH,h)){q.imageSmoothingEnabled=false;worldCover(q,tex.stars,w,cosmicH,cosmicTop)}
 // Distant fixed stars, not a repeating viewport pattern.
 q.save();for(let i=0;i<64;i++){const altitude=30000*Math.pow(5.3,i/63),y=layerY(altitude,frame,h,.85);if(y<0||y>h)continue;q.globalAlpha=ease(25000,80000,altitude)*.68;const x=(i*137+31)%Math.max(1,w),s=i%9===0?2:1;pixel(q,x,y,s,s,i%3?'#dbe8ff':'#ffe6a2')}q.restore();
 for(const node of CLOUD_NODES)if(node.depth<1)drawCloudNode(q,node,w,h,frame);
 // Rooftop belongs to the same ground plane as the seesaw and cannot follow the camera.
 if(off<h){q.imageSmoothingEnabled=false;worldCover(q,off<.5?art.roof:(tex?.roof||art.roof),w,h,off)}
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
function impactFX(q,x,y,age,quality,seed,combo=0,superJump=false,reduced=false){
 const perfect=quality==='perfect',bad=quality==='miss',duration=perfect?(superJump?680:520):360;if(age<0||age>duration||!quality)return;const p=age/duration,k=1-p,color=bad?'#ff7893':perfect?'#fff6ab':'#c6ffdd',strength=perfect?1+Math.min(.45,combo*.016)+(superJump?.65:0):.72;
 q.save();q.globalAlpha=k*k;q.strokeStyle=color;q.lineWidth=perfect?2.5:1.5;q.beginPath();q.ellipse(x,y,10+p*58*strength,3+p*15*strength,0,0,Math.PI*2);q.stroke();if(perfect&&!reduced){q.globalAlpha=k*.42;q.beginPath();q.ellipse(x,y,7+p*37*strength,2+p*10*strength,0,0,Math.PI*2);q.stroke();q.globalAlpha=k*k}
 for(let i=0;i<(reduced?0:perfect?(superJump?48:32):12);i++){const a=(i*2.39996+seed*.37),speed=(20+(i*17%33))*strength,px=x+Math.cos(a)*speed*p,py=y+Math.sin(a)*speed*p*.6-18*p+26*p*p,s=2+(i%3);pixel(q,px,py,s,s,color);if(perfect&&i%4===0){pixel(q,px-s,py+1,s*3,1,'#fff');pixel(q,px+1,py-s,1,s*3,'#fff')}}
 if(!reduced&&perfect&&age<150){q.globalAlpha=(1-age/150)*.9;for(let i=0;i<8;i++){const a=i*Math.PI/4,r=8+age*.16;pixel(q,x+Math.cos(a)*r,y+Math.sin(a)*r*.45,3,3,i%2?'#fff':'#ffcf56')}}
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
 for(const p of ghosts){q.globalAlpha=p.alpha;const id=animationFrame({flying:true,demo:false,u:p.u,age:0,clock,last:g.last,combo:g.combo,variant,studentCue});sprite(q,x,foot+p.dy,scale,color,'stand',flip,variant,id,false)}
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
function drawComicReaction(q,x,foot,scale,g,age,frame,variant,hudSafe,reduced,studentCue='',flying=false,flip=false){
 if(reduced||scale<=0)return;
 if(variant===STUDENT_CHARACTER){drawStudentStudyEffect(q,x,foot,scale,age,frame,hudSafe,studentCue,flying,flip);return}
 const miss=g.last==='miss'&&age>=0&&age<360,fall=frame.u>.73&&frame.u<.97&&g.height>=250;
 if(!miss&&!fall)return;
 const y=foot-95*scale;if(y<hudSafe+8)return;
 q.save();q.globalAlpha=miss?1-age/420:.65;const k=Math.max(1,Math.round(scale*2)),px=Math.round(x+36*scale),py=Math.round(y);
 if(miss){pixel(q,px,py,2*k,5*k,'#fff2ae');pixel(q,px+k,py+k,2*k,3*k,'#ed9460');pixel(q,px,py+6*k,2*k,2*k,'#fff2ae')}
 else{pixel(q,px,py,k,2*k,'#e0f9ff');pixel(q,px-k,py+2*k,3*k,3*k,'#88d9ff');pixel(q,px,py+2*k,k,k,'#fff')}
 q.restore();
}

// Deep-space landmarks use deterministic, world-anchored procedural pixel art.
const SPACE_LANDMARKS=Object.freeze([{alt:400000,kind:'station'},{alt:1e6,kind:'satellite'},{alt:35786000,kind:'satellite'},{alt:384400000,kind:'moon'},{alt:1e9,kind:'comet'},{alt:1e11,kind:'planet'},{alt:1e12,kind:'nebula'},{alt:MAX_HEIGHT,kind:'hole'}]);
function drawHole(q,x,y,r,t=0){q.save();q.translate(x,y);q.rotate(-.28);for(let i=5;i>=1;i--){q.strokeStyle=['#ffdf9a','#ffb55c','#c45c42','#723650','#39213e'][i-1];q.lineWidth=Math.max(1,r*.065);q.beginPath();q.ellipse(0,0,r*(1+i*.13),r*(.24+i*.045),0,0,Math.PI*2);q.stroke()}q.fillStyle='#030207';q.beginPath();q.arc(0,0,r*.57,0,Math.PI*2);q.fill();q.strokeStyle='#f4bc80';q.lineWidth=Math.max(1,r*.035);q.stroke();q.restore()}
function drawDeepSpace(q,w,h,f,top){if(f.meters<100000)return;q.save();q.beginPath();q.rect(0,top,w,Math.max(0,h-top));q.clip();const depth=Math.log10(Math.max(1,f.meters/100000));for(let i=0;i<72;i++){const band=Math.floor(depth)+((i*31%73)/73),alt=100000*Math.pow(10,band),y=layerY(alt,f,h,.85),x=(i*127+Math.floor(band)*67)%Math.max(1,w);if(y>=top&&y<h)pixel(q,x,y,i%13===0?2:1,i%13===0?2:1,i%4===0?'#ffd699':'#cbd6f9')}
for(let i=0;i<SPACE_LANDMARKS.length;i++){const o=SPACE_LANDMARKS[i],y=layerY(o.alt,f,h,.90),x=w*(i%2?.78:.22),r=Math.min(w*.14,64);if(y+r<top||y-r>h)continue;if(o.kind==='hole'){drawHole(q,x,y,r);continue}if(o.kind==='moon'||o.kind==='planet'){q.fillStyle=o.kind==='moon'?'#b9bccd':'#c7966c';q.beginPath();q.arc(x,y,r*.8,0,Math.PI*2);q.fill();if(o.kind==='moon'){for(let j=0;j<6;j++){q.fillStyle='#84899e';q.beginPath();q.arc(x+Math.sin(j*2.4)*r*.48,y+Math.cos(j*2.4)*r*.45,r*(.08+j%3*.035),0,Math.PI*2);q.fill()}}else{q.strokeStyle='#f4d29f';q.lineWidth=r*.14;q.beginPath();q.ellipse(x,y,r*1.24,r*.28,-.3,0,Math.PI*2);q.stroke()}}else if(o.kind==='station'||o.kind==='satellite'){const s=r/12;pixel(q,x-3*s,y-2*s,6*s,4*s,'#d9deeb');pixel(q,x-10*s,y-s,7*s,2*s,'#698ecb');pixel(q,x+3*s,y-s,7*s,2*s,'#698ecb');for(let j=-9;j<10;j+=2)pixel(q,x+j*s,y-s,s,2*s,'#a6d9f9');pixel(q,x-s,y-5*s,2*s,10*s,'#a7afc0')}else if(o.kind==='comet'){for(let j=0;j<14;j++)pixel(q,x-j*r*.12,y+j*r*.06,r*.15,r*.10,'#8cb0d8');pixel(q,x,y,r*.22,r*.22,'#fff2d7')}else{q.globalAlpha=.40;for(let j=0;j<32;j++){const v=j*2.4;pixel(q,x+Math.cos(v)*r*(j%7)/7,y+Math.sin(v)*r*.55,5,4,j%2?'#b18acc':'#7789cc')}q.globalAlpha=1}}
q.restore()}
function drawBlackHoleEnding(q,w,h,g,team,colors,quiet=false){const p=clamp(g.endingTime/BLACK_HOLE_SECONDS,0,1),cx=w*.5,cy=h*.43,r=Math.min(w,h)*(.16+.12*p);q.fillStyle='#090511';q.fillRect(0,0,w,h);q.save();for(let i=0;i<60;i++){const a=i*2.39996+(quiet?0:p*3),d=(.15+(i*17%59)/59)*Math.hypot(w,h)*.55*(1-p*.72),x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;q.globalAlpha=.7*(1-p*.45);pixel(q,x,y,i%7===0?3:1,i%7===0?3:1,i%3?'#c5c6ee':'#ffc17a')}q.restore();drawHole(q,cx,cy,r);for(let i=0;i<2;i++){const angle=(i?1:-1)*(quiet?0:p*6)+i*Math.PI,d=(1-p)*Math.min(w*.32,h*.28),scale=Math.min(1.2,w/260,h/320)*(1-p);if(scale<=0)continue;q.save();q.translate(cx+Math.cos(angle)*d,cy+Math.sin(angle)*d);if(!quiet)q.rotate(angle*p);q.globalAlpha=1-p*.65;sprite(q,0,20*scale,scale,colors[team[i]],'fall',i===1,team[i],team[i]===STUDENT_CHARACTER?studentAbsorptionFrame(p,quiet):26,false);q.restore()}if(p>.72){q.fillStyle='rgba(0,0,0,'+clamp((p-.72)/.28,0,1)+')';q.fillRect(0,0,w,h)}}

// Cosmetic effects are rendering-only; never change timing, height, score or RNG.
const COSMETICS=Object.freeze([
 {id:'fire',kind:'trail',name:'불꽃 궤적',cost:200,desc:'붉은 불꽃과 잔불'},
 {id:'bolt',kind:'trail',name:'번개 궤적',cost:350,desc:'푸른 전기와 섬광'},
 {id:'rainbow',kind:'trail',name:'무지개 궤적',cost:500,desc:'일곱 빛깔 리본'},
 {id:'gold',kind:'aura',name:'황금 오라',cost:600,desc:'금빛 별과 광채'},
 {id:'galaxy',kind:'aura',name:'은하수 오라',cost:800,desc:'보랏빛 은하와 별'},
 {id:'blackhole',kind:'aura',name:'블랙홀 오라',cost:1500,desc:'검은 중심과 보라색 고리'},
 {id:'nova',kind:'super',name:'슈퍼 점프 폭발',cost:1000,desc:'슈퍼 점프 순간 황금 충격파'}
].map(Object.freeze));
const COSMETIC_KINDS=['trail','aura','super'];
function cosmeticState(saved){const owned=[...new Set(Array.isArray(saved?.cosmeticOwned)?saved.cosmeticOwned.filter(id=>COSMETICS.some(i=>i.id===id)):[])];const equip={};for(const k of COSMETIC_KINDS){const id=saved?.cosmeticEquip?.[k];equip[k]=owned.includes(id)&&COSMETICS.some(i=>i.id===id&&i.kind===k)?id:''}return {cosmeticOwned:owned,cosmeticEquip:equip}}
function cosmeticAction(d,id){const item=COSMETICS.find(i=>i.id===id);if(!item)return 'invalid';if(!d.cosmeticOwned.includes(id)){if(!Number.isSafeInteger(d.coins)||d.coins<item.cost)return 'poor';d.coins-=item.cost;d.cosmeticOwned.push(id);d.cosmeticEquip[item.kind]=id;return 'bought'}if(d.cosmeticEquip[item.kind]===id){d.cosmeticEquip[item.kind]='';return 'off'}d.cosmeticEquip[item.kind]=id;return 'on'}
function cosmeticStar(q,x,y,r,color){q.fillStyle=color;q.beginPath();q.moveTo(x,y-r);q.lineTo(x+r*.32,y-r*.32);q.lineTo(x+r,y);q.lineTo(x+r*.32,y+r*.32);q.lineTo(x,y+r);q.lineTo(x-r*.32,y+r*.32);q.lineTo(x-r,y);q.lineTo(x-r*.32,y-r*.32);q.closePath();q.fill()}
function cosmeticDraw(q,e,x,foot,s,t,u,age,superJump,hudSafe=0,quiet=false){
 if(!e||(!e.trail&&!e.aura&&!e.super)||s<=0)return;
 q.save();q.beginPath();q.rect(0,hudSafe,q.canvas.width,Math.max(0,q.canvas.height-hudSafe));q.clip();q.translate(x,foot-44*s);q.scale(s,s);const phase=quiet?0:t/1000,dir=u<.5?1:-1;
 if(e.trail){const n=quiet?6:15;for(let j=n;j>=1;j--){const v=j/n,yy=dir*(14+v*78),xx=Math.sin(phase*8+j*.72)*(5+v*11);q.globalAlpha=(1-v*.84)*.8;
 if(e.trail==='fire'){q.fillStyle=['#fff2a1','#ffbc42','#ff6834','#da314c'][Math.min(3,Math.floor(v*4))];q.beginPath();q.ellipse(xx,yy,4+v*5,5+v*8,0,0,Math.PI*2);q.fill();if(j%3===0)cosmeticStar(q,xx+12,yy,3,'#ffdf80')}
 else if(e.trail==='bolt'){q.strokeStyle=j%2?'#8eeeff':'#c1b4ff';q.lineWidth=2.8-v;q.beginPath();q.moveTo(xx-7,yy);q.lineTo(xx+6,yy+5);q.lineTo(xx-3,yy+10);q.stroke();if(j%3===0)cosmeticStar(q,xx+10,yy,3,'#fff')}
 else if(e.trail==='rainbow'){for(let k=0;k<7;k++){q.strokeStyle=['#ff5268','#ffad46','#ffe666','#72e99b','#56d9ff','#8098ff','#e6a0ff'][k];q.lineWidth=2.5;q.beginPath();q.moveTo(xx+(k-3)*3,yy);q.lineTo(xx+(k-3)*3,yy+dir*8);q.stroke()}}}}
 q.globalAlpha=1;
 if(e.aura){const color=e.aura==='gold'?'#ffd56a':e.aura==='galaxy'?'#c4a4ff':'#bf79ff';q.globalAlpha=.30;q.strokeStyle=color;q.lineWidth=3;q.beginPath();q.ellipse(0,0,41,49,-.25,0,Math.PI*2);q.stroke();q.globalAlpha=.72;q.lineWidth=1.5;q.beginPath();q.ellipse(0,0,46,54,.3,phase,phase+Math.PI*1.6);q.stroke();for(let j=0;j<(quiet?4:10);j++){const a=j*Math.PI*2/(quiet?4:10)+phase*1.3;cosmeticStar(q,Math.cos(a)*48,Math.sin(a)*55,2.5+(j%3),j%3===0?'#fff6da':color)}if(e.aura==='blackhole'){q.globalAlpha=.75;q.strokeStyle='#37214f';q.lineWidth=5;q.beginPath();q.ellipse(0,0,52,26,-.42,0,Math.PI*2);q.stroke();q.strokeStyle='#d797ff';q.lineWidth=2;q.stroke()}}
 if(e.super==='nova'&&superJump&&age>=0&&age<650){const k=quiet?.5:age/650;q.globalAlpha=.85*(1-k);for(let j=0;j<3;j++){q.strokeStyle=['#fff5bb','#ffce5c','#ff814a'][j];q.lineWidth=3-j*.5;q.beginPath();q.ellipse(0,15,25+k*65+j*9,18+k*46+j*7,0,0,Math.PI*2);q.stroke()}for(let j=0;j<12;j++){const a=j*Math.PI/6;cosmeticStar(q,Math.cos(a)*(27+k*70),Math.sin(a)*(24+k*45)+15,4,'#fff1ac')}}q.restore();
}
