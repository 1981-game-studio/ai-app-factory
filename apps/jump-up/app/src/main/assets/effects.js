'use strict';
// v0.6.0: independent scrolling artwork and damped seesaw feedback.
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function skyBlend(m){return {cloud:ease(4,25,m),space:ease(75,200,m)}}
function boardMotion(u,age,quality,turn,half,demo=false){
 const p=clamp(u,0,1),t=Math.max(0,age)/1000,sign=turn===0?1:-1;
 const hit=demo?0:quality==='perfect'?1:quality==='good'?.72:quality==='miss'?.45:0;
 const swing=demo?6:Math.sin(Math.PI*p)*7+hit*20*Math.exp(-5.4*t)*Math.sin(t*23);
 const bend=demo?0:hit*5*Math.exp(-9*t)*Math.sin(t*34);
 const shake=demo?0:hit*Math.exp(-16*t)*Math.sin(t*73)*3;
 return {slope:sign*clamp(swing,-23,23)/Math.max(1,half),bend,shake};
}
function deckY(m,x,half){return m.slope*x+m.bend*(x/Math.max(1,half))**2}
function skyPanel(q,image,side,w,h,altitude,opacity){
 if(opacity<=0)return;
 const panelW=image.naturalWidth/2,panelH=image.naturalHeight;
 const zoom=1.20, cropW=Math.min(panelW,panelH*w/h)/zoom,cropH=cropW*h/w;
 const maxY=Math.max(0,panelH-cropH),scroll=clamp(Math.log2(1+altitude/12)/7,0,1);
 q.save();q.globalAlpha=opacity;q.imageSmoothingEnabled=false;
 q.drawImage(image,side*panelW+(panelW-cropW)/2,maxY*(1-scroll),cropW,cropH,0,0,w,h);q.restore();
}
function atmosphere(q,w,h,t,frame){
 if(!art.sky){backdrop(q,frame.zone,w,h,t,frame);return}
 const m=frame.meters,o=frame.offset,b=skyBlend(m);
 const g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,skyColor(m));g.addColorStop(1,skyColor(m*.65));q.fillStyle=g;q.fillRect(0,0,w,h);
 skyPanel(q,art.sky,0,w,h,m,1);skyPanel(q,art.sky,1,w,h,m,b.space);
 if(art.roof&&o<h){q.save();q.globalAlpha=1-b.cloud*.78;const shift=Math.min(o,h),fade=Math.min(h*.22,Math.max(1,h-shift));q.drawImage(art.roof,0,shift,w,h);if(shift>0){const c=q.createLinearGradient(0,shift,0,shift+fade);c.addColorStop(0,skyColor(m));c.addColorStop(1,skyColor(m)+'00');q.fillStyle=c;q.fillRect(0,shift,w,fade)}q.restore()}
 // World-space drift, not a static wallpaper. Subtle foreground petals/cloud wisps.
 if(m<32){q.save();q.globalAlpha=(1-ease(12,32,m))*.7;for(let i=0;i<13;i++){const x=((i*71+t*.017)% (w+25))-12,y=((i*119+t*.011+o*.74)%(h+30))-15;pixel(q,x,y,3,2,'#ffc2de');pixel(q,x+2,y-1,2,1,'#ffedf4')}q.restore()}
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
function impactFX(q,x,y,age,quality,seed){
 if(age<0||age>480||!quality)return;const p=age/480,k=1-p,perfect=quality==='perfect',bad=quality==='miss',color=bad?'#ff7893':perfect?'#fff6ab':'#c6ffdd';
 q.save();q.globalAlpha=k*k;q.strokeStyle=color;q.lineWidth=2;q.beginPath();q.ellipse(x,y,10+p*58,3+p*15,0,0,Math.PI*2);q.stroke();
 for(let i=0;i<(perfect?23:12);i++){const a=(i*2.39996+seed*.37),speed=20+(i*17%33),px=x+Math.cos(a)*speed*p,py=y+Math.sin(a)*speed*p*.6-18*p+26*p*p,s=2+(i%3);pixel(q,px,py,s,s,color);if(perfect&&i%4===0){pixel(q,px-s,py+1,s*3,1,'#fff');pixel(q,px+1,py-s,1,s*3,'#fff')}}
 if(age<180){q.globalAlpha=(1-age/180)*.6;for(let i=0;i<6;i++){const dir=i%2?1:-1,d=4+age*.11+(i%3)*5;pixel(q,x+dir*d,y-3-i%3*3,5,3,'#f2d8d6')}}q.restore();
}
