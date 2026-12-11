// Original neighborhood pixel sprites, 64x64 native resolution, 3x nearest-neighbor.
// Each of the 48 poses is generated independently; no external assets.
const characters=[
 {name:'요구르트 아줌마',file:'anim-yogurt-v120.png',hair:'#49302b',hairHi:'#765043',shirt:'#bba17b',light:'#eed4a5',dark:'#856749',pants:'#514a49',shoe:'#f0e4cb',skin:'#f1bd96',build:12,kind:'yogurt'},
 {name:'치킨집 사장님',file:'anim-chicken-v120.png',hair:'#302733',hairHi:'#53404b',shirt:'#a94e43',light:'#e37e5e',dark:'#71352e',pants:'#434352',shoe:'#7b564a',skin:'#eeb088',build:15,kind:'chicken'},
 {name:'택배 기사',file:'anim-courier-v120.png',hair:'#2e303a',hairHi:'#4f5265',shirt:'#427a9e',light:'#82c0d3',dark:'#315273',pants:'#35475e',shoe:'#6a7280',skin:'#dba17d',build:11,kind:'courier'},
 {name:'헬스장 형',file:'anim-gym-v120.png',hair:'#292631',hairHi:'#4c3d48',shirt:'#394b45',light:'#72a88a',dark:'#243630',pants:'#363c4d',shoe:'#d2d6d7',skin:'#dca47c',build:16,kind:'gym'},
 {name:'PC방 알바',file:'anim-pc-v120.png',hair:'#36303f',hairHi:'#66526e',shirt:'#796393',light:'#af95c7',dark:'#514161',pants:'#3d4356',shoe:'#bab9c6',skin:'#efc7aa',build:10,kind:'pc'},
 {name:'예비군 아저씨',file:'anim-reserve-v120.png',hair:'#302b32',hairHi:'#514844',shirt:'#75845a',light:'#b1ad76',dark:'#4b5941',pants:'#555e45',shoe:'#70594c',skin:'#d9a580',build:13,kind:'reserve'}
];
const pal=['#000000'];const index=new Map();
function cidx(c){if(!index.has(c)){if(pal.length===256)throw Error('palette');index.set(c,pal.length);pal.push(c)}return index.get(c)}
function pose(c,id){
 const pix=new Uint8Array(64*64),O='#302530',S='#bd805f',H='#ffe0b8',W='#fff4de';
 let phase=id<6?'idle':id<10?'prep':id<16?'rise':id<24?'air':id<30?'fall':id<38?'land':id<44?'success':'fail';
 const offsets={idle:0,prep:6,rise:10,air:16,fall:24,land:30,success:38,fail:44},counts={idle:6,prep:4,rise:6,air:8,fall:6,land:8,success:6,fail:4};
 let t=(id-offsets[phase])/(counts[phase]-1),k=Math.sin(Math.PI*t),swing=Math.sin(t*Math.PI*2);
 let crouch=phase==='prep'?Math.round(9*t):phase==='land'?Math.round(10*(1-t)):phase==='fail'?Math.round(7*t):phase==='idle'?Math.round(k):0;
 let up=phase==='rise'?Math.round(4*k):phase==='air'?Math.round(5*k):phase==='success'?Math.round(3*k):0;
 let lean=phase==='air'?Math.round(3*swing):phase==='fall'?Math.round(4*t):phase==='fail'?Math.round(-4*t):0;
 const bx=31+lean,by=39+crouch-up,headY=by-18,headX=bx+2;
 function point(x,y,col){x=Math.round(x);y=Math.round(y);if(x>=0&&x<64&&y>=0&&y<64)pix[y*64+x]=cidx(col)}
 function rect(x,y,w,h,col){for(let j=Math.round(y);j<Math.round(y+h);j++)for(let i=Math.round(x);i<Math.round(x+w);i++)point(i,j,col)}
 function ellipse(x,y,rx,ry,col){for(let j=Math.floor(y-ry);j<=y+ry;j++)for(let i=Math.floor(x-rx);i<=x+rx;i++)if(((i-x)/rx)**2+((j-y)/ry)**2<=1)point(i,j,col)}
 function poly(ps,col){let xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]);for(let y=Math.floor(Math.min(...ys));y<=Math.ceil(Math.max(...ys));y++)for(let x=Math.floor(Math.min(...xs));x<=Math.ceil(Math.max(...xs));x++){let hit=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const [a,b]=ps[i],[d,e]=ps[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)hit=!hit}if(hit)point(x,y,col)}}
 function limb(x1,y1,x2,y2,r,col){const dx=x2-x1,dy=y2-y1,len=Math.max(1,Math.hypot(dx,dy)),n=Math.ceil(len*2);for(let j=0;j<=n;j++)ellipse(x1+dx*j/n,y1+dy*j/n,r,r,col)}
 function segment(x1,y1,x2,y2,r,col,hi){limb(x1,y1,x2,y2,r+1,O);limb(x1,y1,x2,y2,r,col);limb(x1-1,y1-1,x2-1,y2-1,Math.max(1,r*.35),hi)}
 function outlined(x,y,rx,ry,col){ellipse(x,y,rx+1,ry+1,O);ellipse(x,y,rx,ry,col)}
 const action=phase==='rise'||phase==='air'||phase==='fall'||phase==='success';
 const dx=phase==='air'?Math.round(5*swing):phase==='fall'?5:phase==='rise'?-3:0;
 const lift=action?Math.round((phase==='success'?4:7)*k):0;
 const footY=61-lift, hipY=by+9, footL=bx-7-dx,footR=bx+8+dx;
 segment(bx-6,hipY,footL,footY-4,4,c.pants,'#707381');segment(bx+6,hipY,footR,footY-4,4,c.pants,'#707381');
 for(const [x,y] of [[footL,footY],[footR,footY]]){outlined(x+1,y-2,6,3,c.shoe);rect(x-3,y-1,9,1,'#413641');rect(x+1,y-4,4,1,'#e1d5c1')}
 const backX=bx-c.build+1,armY=by+2;
 let ax=backX-3,ay=by+11;
 if(action){ax=backX-6;ay=by-5-Math.round(7*k)}
 if(phase==='fail'){ax=bx-10;ay=by-9}
 segment(backX+3,armY,ax,ay,c.kind==='gym'?4:3,c.kind==='gym'?c.skin:c.dark,c.kind==='gym'?H:c.light);outlined(ax,ay,3,3,c.skin);
 // Torso silhouette and shaded layered clothing.
 outlined(bx,by+2,c.build,12,c.dark);ellipse(bx-1,by,c.build-1,10,c.shirt);ellipse(bx-4,by-3,c.build-5,6,c.light);
 rect(bx-c.build+3,by+8,c.build*2-6,2,c.dark);
 if(c.kind==='yogurt'){poly([[bx-9,by-8],[bx-2,by-6],[bx+1,by+8],[bx-10,by+8]],'#92734d');poly([[bx+3,by-7],[bx+9,by-7],[bx+12,by+8],[bx+2,by+9]],'#92734d');rect(bx-6,by+4,4,3,'#d4bb8f');rect(bx+5,by+4,4,3,'#d4bb8f');rect(bx,by-5,1,12,'#e7cca1')}
 if(c.kind==='chicken'){poly([[bx-7,by-7],[bx+7,by-7],[bx+11,by+11],[bx-11,by+11]],'#e5cfaa');rect(bx-6,by-7,1,6,'#fff0d1');rect(bx+5,by-7,1,6,'#fff0d1');rect(bx-5,by+3,10,5,'#b89a79');rect(bx-4,by+3,8,1,'#f4dfba');rect(bx-2,by-4,4,3,'#b44838')}
 if(c.kind==='courier'){rect(bx-8,by-5,16,3,'#a8cbd4');rect(bx-8,by-5,8,1,'#d6edf0');rect(bx-8,by,5,4,c.dark);rect(bx+4,by,5,4,c.dark);rect(bx,by-4,1,12,'#273b4d')}
 if(c.kind==='gym'){poly([[bx-9,by-9],[bx-5,by-5],[bx+4,by-5],[bx+9,by-9],[bx+7,by+9],[bx-7,by+9]],'#303e3c');rect(bx-6,by,5,2,'#6e9d80');rect(bx+2,by,5,2,'#6e9d80');rect(bx-3,by+4,6,3,'#243430');rect(bx-1,by-7,2,6,'#b37e5f')}
 if(c.kind==='pc'){poly([[bx-10,by-9],[bx,by-3],[bx+9,by-9],[bx+4,by+1],[bx-4,by+1]],c.dark);rect(bx-3,by-3,1,8,'#e5d8df');rect(bx+3,by-3,1,8,'#e5d8df');rect(bx-5,by+6,11,4,c.dark);rect(bx-4,by+6,8,1,c.light)}
 if(c.kind==='reserve'){for(let j=0;j<8;j++){let x=bx-10+(j*7%18),y=by-6+(j*5%15);rect(x,y,3,2,j%2?'#b3a46a':'#414f3d')}rect(bx-8,by-3,6,4,c.dark);rect(bx+3,by-3,6,4,c.dark);rect(bx-8,by-3,5,1,c.light);rect(bx+3,by-3,5,1,c.light)}
 // Forearm gestures, hand and props follow the phase.
 let fx=bx+c.build+1,fy=by+7;
 if(phase==='prep'){fx=bx+9;fy=by+9}
 if(phase==='rise'){fx=bx+13;fy=by-6-Math.round(6*t)}
 if(phase==='air'){fx=bx+15;fy=by-8+Math.round(4*swing)}
 if(phase==='fall'){fx=bx+13;fy=by-8+Math.round(8*t)}
 if(phase==='success'){fx=bx+12;fy=by-10-Math.round(6*k)}
 if(phase==='fail'){fx=bx+8;fy=by-14+Math.round(t*3)}
 segment(bx+c.build-3,by-2,fx,fy,c.kind==='gym'?5:4,c.kind==='gym'?c.skin:c.shirt,c.kind==='gym'?H:c.light);
 outlined(fx,fy,4,4,c.skin);rect(fx-2,fy-2,3,2,H);rect(fx+2,fy,1,2,S);
 // Face: prominent cheek, side ear, facial expression and layered hair.
 outlined(headX-1,headY,14,14,c.hair);
 if(c.kind==='yogurt'){outlined(headX-13,headY+1,5,7,c.hair);ellipse(headX-14,headY-2,2,3,c.hairHi)}
 outlined(headX+1,headY+2,13,11,c.skin);ellipse(headX-2,headY,10,8,H);ellipse(headX+6,headY+7,6,4,c.skin);
 outlined(headX-12,headY+3,3,4,c.skin);ellipse(headX-12,headY+3,1.5,2,S);
 poly([[headX-15,headY-3],[headX-14,headY-11],[headX-8,headY-15],[headX+3,headY-15],[headX+13,headY-10],[headX+14,headY-4],[headX+7,headY-7],[headX-2,headY-5],[headX-10,headY-2]],c.hair);
 poly([[headX-11,headY-10],[headX-6,headY-13],[headX+3,headY-13],[headX+9,headY-10],[headX+3,headY-10],[headX-4,headY-7]],c.hairHi);
 if(c.kind==='pc'){poly([[headX-14,headY-9],[headX-10,headY-18],[headX-6,headY-14],[headX-1,headY-18],[headX+4,headY-14],[headX+10,headY-16],[headX+13,headY-5],[headX+6,headY-9],[headX+1,headY-4],[headX-4,headY-9]],c.hair);rect(headX-7,headY-12,6,2,c.hairHi)}
 if(c.kind==='gym'){rect(headX-10,headY-9,22,3,'#2a3035');rect(headX-7,headY-10,14,2,c.hairHi)}
 const blink=phase==='idle'&&id===2||phase==='land'&&id===31;
 const shocked=phase==='rise'||phase==='air'||phase==='fall'||phase==='fail';
 const eyeY=headY+1;
 if(c.kind==='pc'){rect(headX-8,eyeY-2,10,7,O);rect(headX+3,eyeY-2,10,7,O);rect(headX-7,eyeY-1,8,5,'#dce8e8');rect(headX+4,eyeY-1,8,5,'#dce8e8');rect(headX+1,eyeY,3,2,O);rect(headX-6,eyeY,4,1,'#ffffff');rect(headX+5,eyeY,4,1,'#ffffff')}
 else if(!blink){ellipse(headX-4,eyeY,3,3,W);ellipse(headX+7,eyeY,3,3,W)}
 if(blink){rect(headX-6,eyeY+1,5,1,O);rect(headX+5,eyeY+1,5,1,O)}
 else {rect(headX-3,eyeY,2,shocked?3:2,O);rect(headX+8,eyeY,2,shocked?3:2,O)}
 rect(headX-7,eyeY-4,5,1,O);rect(headX+5,eyeY-4,6,1,O);rect(headX+1,headY+5,3,2,S);rect(headX-7,headY+6,3,1,'#e29782');
 if(shocked){outlined(headX+4,headY+9,3,3,'#853f45');rect(headX+3,headY+8,3,1,W)}
 else if(phase==='success'){outlined(headX+4,headY+8,4,2,'#833e42');rect(headX+1,headY+7,6,1,W)}
 else {rect(headX+2,headY+9,5,1,'#7f4943');if(c.kind==='reserve'||c.kind==='chicken'){rect(headX-2,headY+7,3,1,'#a77768');rect(headX+7,headY+9,3,1,'#a77768')}}
 // Unique headwear.
 if(['yogurt','courier','reserve'].includes(c.kind)){const cap=c.kind==='yogurt'?'#d3b787':c.kind==='courier'?'#396e9a':'#75845a',hi=c.kind==='yogurt'?'#f2d9af':c.kind==='courier'?'#76b4ce':'#a9ac76';outlined(headX,headY-10,14,6,cap);ellipse(headX-3,headY-12,9,3,hi);rect(headX-11,headY-7,26,2,c.dark);poly([[headX+2,headY-8],[headX+17,headY-7],[headX+18,headY-4],[headX+5,headY-4]],O);rect(headX+5,headY-7,12,2,cap);rect(headX-1,headY-12,4,3,hi)}
 if(c.kind==='chicken'){outlined(headX-1,headY-10,14,4,'#eee1c7');rect(headX-12,headY-12,22,2,'#fff5dc');rect(headX-8,headY-11,16,2,'#b94840');poly([[headX-12,headY-10],[headX-18,headY-9],[headX-16,headY-5],[headX-12,headY-8]],'#b94840')}
 // Props are drawn with their own highlights and shadows, animated with the hand.
 if(c.kind==='yogurt'){const x=bx-16+(phase==='air'?Math.round(swing*3):0),y=Math.min(50,by+5);rect(x-6,y-2,14,15,O);rect(x-5,y-1,12,13,'#91734e');rect(x-4,y,10,4,'#d3bb88');rect(x-2,y+6,7,4,'#d8c6a3');rect(x,y-5,4,4,'#63503c');if(phase==='success'){rect(fx-2,fy-8,5,9,O);rect(fx-1,fy-7,3,7,'#fff0c2');rect(fx-1,fy-8,3,2,'#e6b36a')}}
 if(c.kind==='chicken'){const x=fx+2,y=fy-3;outlined(x,y-2,4,4,'#d59144');ellipse(x-1,y-3,2,2,'#f7bc62');rect(x+1,y+1,2,5,'#f0e1ba');rect(x,y+5,4,2,'#f0e1ba');point(x+1,y-3,'#ad592f')}
 if(c.kind==='courier'){let x=bx-16+(action?Math.round(2*swing):0),y=Math.min(48,by+3);rect(x-6,y-4,16,15,O);rect(x-5,y-3,14,13,'#b38153');rect(x-5,y-3,14,4,'#e6b581');rect(x+1,y-3,3,13,'#f3d7a3');rect(x-3,y+4,4,3,'#f5e6cf');rect(x-2,y+5,2,1,'#654a43')}
 if(c.kind==='gym'){rect(fx-6,fy-2,12,4,O);rect(fx-8,fy-5,4,10,'#53606a');rect(fx+5,fy-5,4,10,'#53606a');rect(fx-7,fy-4,2,7,'#a6b1bc');rect(fx+6,fy-4,2,7,'#a6b1bc')}
 if(c.kind==='pc'){rect(fx-4,fy-6,8,11,O);rect(fx-3,fy-5,6,9,'#708daf');rect(fx-2,fy-4,4,6,'#9bd7df');rect(fx-1,fy+3,2,1,W)}
 if(c.kind==='reserve'){rect(bx-15,by+1,7,10,O);rect(bx-14,by+2,5,8,'#687653');rect(bx-13,by+3,3,2,'#9ca474')}
 // Comic motion accents are pose-dependent and remain within cell bounds.
 if(phase==='success'||phase==='rise'){for(let j=0;j<3;j++){const x=51+j*3,y=7+j*3+Math.round(2*swing);rect(x,y,2,5,'#f5c858');point(x-1,y+1,'#ffeab0')}}
 if(phase==='air'||phase==='fall'||phase==='fail'){for(let j=0;j<2+(id%2);j++){const x=7+j*4,y=7+j*3+Math.round(3*k);ellipse(x,y,2,3,'#5598cb');point(x-1,y-1,'#bde9f5')}}
 if(phase==='land'&&t<.4){for(let j=0;j<3;j++){rect(5+j*3,57-j*2,3,2,'#f4cf83');rect(53+j*2,57-j*2,3,2,'#f4cf83')}}
 // Tiny distinct glint / garment fold for every frame, including symmetric phases.
 point(bx-5+(id%5),by+4+Math.floor(id/5)%4,c.light);
 return pix;
}
function be(n){return [(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255]}
const crcTable=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function chunk(name,data){const s=Array.from(name,x=>x.charCodeAt(0)),all=new Uint8Array(12+data.length);all.set(be(data.length));all.set(s,4);all.set(data,8);let crc=0xffffffff;for(let i=4;i<8+data.length;i++)crc=crcTable[(crc^all[i])&255]^(crc>>>8);all.set(be((crc^0xffffffff)>>>0),8+data.length);return all}
function deflate(raw){let out=[0x78,0x01],bits=0,count=0;function put(v,n){bits|=v<<count;count+=n;while(count>=8){out.push(bits&255);bits>>>=8;count-=8}}function reverse(v,n){let r=0;for(let i=0;i<n;i++){r=(r<<1)|(v&1);v>>>=1}return r}function lit(v){if(v<144)put(reverse(0x30+v,8),8);else if(v<256)put(reverse(0x190+v-144,9),9);else if(v<280)put(reverse(v-256,7),7);else put(reverse(0xc0+v-280,8),8)}const bases=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],extra=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];put(1,1);put(1,2);for(let i=0;i<raw.length;){let n=1;if(i>0&&raw[i]===raw[i-1])while(n<258&&i+n<raw.length&&raw[i+n]===raw[i])n++;if(n>=3){let j=bases.length-1;while(bases[j]>n)j--;lit(257+j);put(n-bases[j],extra[j]);put(0,5);i+=n}else{lit(raw[i++])}}lit(256);if(count)out.push(bits&255);let a=1,b=0;for(const x of raw){a=(a+x)%65521;b=(b+a)%65521}out.push(...be((b<<16)|a));return Uint8Array.from(out)}
function png(w,h,pixels){const raw=new Uint8Array((w+1)*h);for(let y=0;y<h;y++){let off=y*(w+1);raw[off]=2;for(let x=0;x<w;x++)raw[off+x+1]=(pixels[y*w+x]-(y?pixels[(y-1)*w+x]:0))&255}const palette=Uint8Array.from(pal.flatMap(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))));const parts=[Uint8Array.from([137,80,78,71,13,10,26,10]),chunk('IHDR',Uint8Array.from([...be(w),...be(h),8,3,0,0,0])),chunk('PLTE',palette),chunk('tRNS',Uint8Array.from([0])),chunk('IDAT',deflate(raw)),chunk('IEND',new Uint8Array())];const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let pos=0;for(const p of parts){out.set(p,pos);pos+=p.length}return out}
function makeAtlas(c){const w=1536,h=1152,data=new Uint8Array(w*h);for(let id=0;id<48;id++){const p=pose(c,id),xx=id%8*192,yy=Math.floor(id/8)*192;for(let y=0;y<192;y++)for(let x=0;x<192;x++)data[(yy+y)*w+xx+x]=p[Math.floor(y/3)*64+Math.floor(x/3)]}return png(w,h,data)}
function makePreview(){const w=768,h=384,data=new Uint8Array(w*h);for(let i=0;i<6;i++){const p=pose(characters[i],0),xx=i%3*256+32,yy=Math.floor(i/3)*192;for(let y=0;y<192;y++)for(let x=0;x<192;x++)data[(yy+y)*w+xx+x]=p[Math.floor(y/3)*64+Math.floor(x/3)]}return png(w,h,data)}

export {characters,makeAtlas,makePreview,pose};
