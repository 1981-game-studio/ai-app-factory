const WORLDS=['초록 마을','구름 왕국','성층권','별빛 우주'],SKINS=[{name:'레트로 듀오',cost:0,c:['#b94b55','#657aa9']},{name:'숲속 듀오',cost:80,c:['#64b481','#a380d0']},{name:'별빛 듀오',cost:180,c:['#69b6e1','#e99a4d']},{name:'우주 듀오',cost:350,c:['#a5c5dc','#78d6c2']}];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function worldFor(h){return h>=200?3:h>=80?2:h>=25?1:0}
function flight(h){return clamp(1.15+Math.log1p(h)*.12,1.32,2.15)}
function makeGame(){return {height:3,best:3,elapsed:0,turn:0,lives:3,combo:0,maxCombo:0,jumps:0,coins:0,done:false,flash:'',last:'',impacts:0}}
function timing(g){return g.elapsed-flight(g.height)}
function windowFor(g){return {perfect:Math.max(.06,.12-g.jumps*.001),good:Math.max(.16,.24-g.jumps*.0012)}}
function impact(g,quality){if(g.done)return;g.impacts++;g.last=quality;if(quality==='miss'){g.lives--;g.combo=0;g.height=Math.max(3,g.height*.72);g.flash='MISS';if(g.lives===0){g.done=true;return}}else{g.jumps++;g.combo++;g.maxCombo=Math.max(g.maxCombo,g.combo);g.height=Math.min(2500,g.height*(quality==='perfect'?1.24:1.09)+(quality==='perfect'?1.8:.65));g.coins+=quality==='perfect'?3:1;if(g.combo%5===0)g.coins+=5;g.flash=(quality==='perfect'?'PERFECT':'GOOD')+' × '+g.combo}g.best=Math.max(g.best,g.height);g.turn=1-g.turn;g.elapsed=0}
function tap(g){if(g.done)return 'ignored';const e=Math.abs(timing(g)),w=windowFor(g),q=e<=w.perfect+1e-8?'perfect':e<=w.good+1e-8?'good':'miss';impact(g,q);return q}
function advance(g,dt){if(g.done)return;g.elapsed+=clamp(dt,0,.08);if(timing(g)>windowFor(g).good)impact(g,'miss')}
function visual(g){const u=clamp(g.elapsed/flight(g.height),0,1);return {u,height:4*u*(1-u),falling:u>=.5}}
function rewardAmount(run,id,earned){return run&&run.pending===id&&id>0&&earned===true&&!run.claimed?run.amount:0}

// Two independently generated 48-frame animation sheets. Transparent 192px cells, offline PNG.
function pixel(q,x,y,w,h,c){q.fillStyle=c;q.fillRect(Math.round(x),Math.round(y),w,h)}
const art={atlas:[],roof:null,sky:null,ready:false};
const CLIPS=Object.freeze({idle:[0,6],prep:[6,4],rise:[10,6],air:[16,8],fall:[24,6],land:[30,8],success:[38,6],fail:[44,4]});
function clipFrame(name,progress,loop=false){const [first,count]=CLIPS[name]||CLIPS.idle;const t=Number.isFinite(progress)?progress:0;const p=loop?((t%1)+1)%1:clamp(t,0,1);return first+Math.min(count-1,Math.floor(p*count))}
function animationFrame({flying,demo,u,age,clock,last,combo}){if(demo&&!flying)return clipFrame('idle',clock/600,true);if(flying){if(u<.31)return clipFrame('rise',u/.31);if(u<.68)return clipFrame('air',(u-.31)/.37);return clipFrame('fall',(u-.68)/.32)}if(age>=0&&last==='miss'&&age<430)return clipFrame('fail',age/430);if(age>=0&&age<480)return clipFrame('land',age/480);if(last==='perfect'&&combo>0&&combo%5===0&&age>=480&&age<940)return clipFrame('success',(age-480)/460);if(u>.78)return clipFrame('prep',(u-.78)/.22);return clipFrame('idle',clock/650,true)}
function loadArt(){if(typeof Image==='undefined')return Promise.resolve(false);const load=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error(src));im.src=src});return Promise.all([load('anim-red-v050.png'),load('anim-blue-v050.png'),load('rooftop-v040.png'),load('sky-v060.png').catch(()=>null)]).then(([red,blue,roof,sky])=>{for(const a of [red,blue])if(a.naturalWidth!==1536||a.naturalHeight!==1152)throw Error('atlas size');art.atlas=[red,blue];art.roof=roof;art.sky=sky?.naturalWidth===960&&sky?.naturalHeight===854?sky:null;art.ready=true;return true}).catch(()=>false)}
function sprite(q,x,y,scale,color,pose='stand',flip=false,variant=flip?1:0,frame=null){if(!art.ready)return;const id=Number.isInteger(frame)?clamp(frame,0,47):clipFrame(({stand:'idle',fly:'rise',fall:'fall',squash:'land'})[pose]||'idle',0),side=variant%2,w=104*scale,h=104*scale;q.save();q.translate(Math.round(x),Math.round(y));if(flip)q.scale(-1,1);q.imageSmoothingEnabled=true;const skin=SKINS.findIndex(s=>s.c[side]===color);if(skin>0)q.filter='hue-rotate('+[0,45,115,200][skin]+'deg)';q.drawImage(art.atlas[side],(id%8)*192,Math.floor(id/8)*192,192,192,-w/2,-h+6/192*h,w,h);q.restore()}
function cameraFrame(height,elapsed,viewHeight,viewWidth,demo=false){
const u=demo?.5:clamp(elapsed/flight(height),0,1),arc=4*u*(1-u),meters=demo?0:height*arc;
// Arcade distance compresses the high end logarithmically, but grows monotonically with altitude.
const lift=demo?viewHeight*.075:viewHeight*.20*Math.log2(1+meters/2.5);
const boardBase=viewHeight*.79,headRoom=viewHeight*.33,offset=demo?0:Math.max(lift*.32,lift-(boardBase-headRoom));
return {u,arc,meters,lift,offset,boardY:boardBase+offset,zone:worldFor(meters),width:viewWidth};
}
function mixColor(a,b,t){return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')}
function skyColor(m){const stops=[[0,'#4389e9'],[25,'#64a9ef'],[80,'#46579e'],[200,'#202c66'],[500,'#141b42'],[2500,'#0c112e']];for(let i=1;i<stops.length;i++)if(m<=stops[i][0])return mixColor(stops[i-1][1],stops[i][1],(m-stops[i-1][0])/(stops[i][0]-stops[i-1][0]));return stops.at(-1)[1]}
function cloud(q,x,y,s,alpha){q.save();q.globalAlpha=alpha;q.translate(Math.round(x),Math.round(y));q.scale(s,s);pixel(q,-29,1,58,10,'#b6cef0');pixel(q,-25,-5,47,12,'#eff2f7');pixel(q,-17,-11,28,13,'#fff5e8');pixel(q,-7,-16,17,19,'#fff9ef');pixel(q,11,-6,16,9,'#e3e7f4');q.restore()}
function backdrop(q,n,w,h,t,frame){
const m=frame.meters,offset=frame.offset,sky=q.createLinearGradient(0,0,0,h);sky.addColorStop(0,skyColor(m));sky.addColorStop(1,skyColor(m*.65));q.fillStyle=sky;q.fillRect(0,0,w,h);
if(art.ready){const top=offset;if(top<h){q.drawImage(art.roof,0,top,w,h);if(top>0){const fade=Math.min(h*.12,h-top),edge=mixColor(skyColor(m),skyColor(m*.65),clamp(top/h,0,1)),blend=q.createLinearGradient(0,top,0,top+fade);blend.addColorStop(0,edge);blend.addColorStop(1,edge+'00');q.fillStyle=blend;q.fillRect(0,top,w,fade)}}}
// World-space cloud layers wrap at distinct altitudes instead of a screen-fixed wallpaper.
if(offset>0){for(let i=0;i<26;i++){const wy=-i*h*.19-20,x=(i*97+17)%w,y=wy+offset*.85;if(y>-60&&y<h+60)cloud(q,x,y,.55+(i%4)*.21,Math.max(.1,1-m/250))}}
if(m>70){q.save();q.globalAlpha=clamp((m-70)/100,0,1);for(let i=0;i<65;i++){const x=(i*137+31)%w,y=((i*59+offset*.24)%(h+40)+h+40)%(h+40)-20;pixel(q,x,y,i%9===0?2:1,i%9===0?2:1,i%3?'#dbe8ff':'#ffe6a2')}q.restore()}
if(m>170){q.save();q.globalAlpha=clamp((m-170)/70,0,.8);q.fillStyle='#8b82bd';q.beginPath();q.arc(w*.78,h*.27+Math.sin(offset*.002)*15,22,0,Math.PI*2);q.fill();q.fillStyle='#c9b9e4';q.beginPath();q.ellipse(w*.78,h*.27+Math.sin(offset*.002)*15,29,7,-.3,0,Math.PI*2);q.strokeStyle='#c9b9e4';q.lineWidth=2;q.stroke();q.restore()}
}
