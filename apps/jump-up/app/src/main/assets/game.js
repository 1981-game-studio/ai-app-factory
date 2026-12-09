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
// Original 80x96 game sprites; hand-authored pixel silhouettes, no mockup crops.
// Integer scanline rasterization: no antialiased outlines or vector scaling.
const INK='#211d2c',SKIN='#efb38e',LIT='#ffd8ae',SHADE='#bb725e';
function pixel(q,x,y,w,h,c){q.fillStyle=c;q.fillRect(Math.round(x),Math.round(y),w,h)}
function pixelPoly(q,pts,c){const lo=Math.min(...pts.map(p=>p[1])),hi=Math.max(...pts.map(p=>p[1]));for(let y=lo;y<hi;y++){const cuts=[];for(let i=0;i<pts.length;i++){const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length];if((y1<=y+.5&&y2>y+.5)||(y2<=y+.5&&y1>y+.5))cuts.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1))}cuts.sort((a,b)=>a-b);for(let i=0;i+1<cuts.length;i+=2){const x=Math.ceil(cuts[i]),w=Math.ceil(cuts[i+1])-x;if(w>0)pixel(q,x,y,w,1,c)}}}
function tone(c,f){return '#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('')}
function paintDuo(q,color,pose,v){
const r=(x,y,w,h,c)=>pixel(q,x,y,w,h,c),p=(points,c)=>pixelPoly(q,points,c);
const hair=v?'#292938':'#39242b',hair2=v?'#434354':'#583538',hair3=v?'#656071':'#89554c',cloth=v?'#3b4562':'#633548',dark=tone(color,.51),mid=tone(color,.76),bright=tone(color,1.12),jeans='#413b4c',jeanHi='#625267',jeanDark='#302b39';
const flying=pose==='fly',squash=pose==='squash';
// Hair silhouette, wide round face, and body are separate layered pixel shapes.
p([[19,72],[60,72],[68,81],[63,88],[63,92],[43,94],[39,87],[35,94],[15,92],[15,86],[11,82]],INK);
p([[20,73],[59,74],[64,81],[59,88],[45,90],[40,81],[35,90],[19,88],[15,81]],jeans);
p([[16,77],[25,78],[28,83],[23,87],[18,85]],jeanHi);p([[47,78],[58,76],[62,81],[57,86],[48,87]],jeanHi);
p([[27,78],[36,79],[39,82],[36,88],[32,85]],jeanDark);r(21,79,8,5,jeanDark);r(22,80,6,1,jeanHi);r(51,80,7,5,jeanDark);r(52,81,5,1,jeanHi);
for(const x of [12,43]){p([[x+4,86],[x+19,86],[x+24,90],[x+25,95],[x,95],[x,91]],INK);p([[x+5,87],[x+18,87],[x+22,90],[x+22,93],[x+2,93],[x+2,91]],v?'#51657d':'#a94b50');r(x+3,91,18,3,'#f5e4d7');r(x+4,94,18,1,'#9d8a9d');r(x+8,88,9,1,'#fff0d4');r(x+7,90,10,1,'#fff0d4')}
// Open overshirt and rounded belly, separate folded sleeves.
p([[24,42],[53,42],[64,47],[69,56],[70,69],[65,79],[54,83],[24,83],[13,79],[9,69],[11,55],[16,47]],INK);
p([[25,44],[53,44],[62,49],[66,58],[67,69],[62,77],[53,80],[25,80],[16,77],[12,68],[14,55],[19,49]],cloth);
p([[27,45],[52,45],[57,54],[60,67],[55,78],[24,78],[20,70],[23,54]],'#e9d7cc');
p([[27,47],[51,47],[54,55],[57,66],[53,75],[26,75],[23,67],[25,56]],'#fff0df');
p([[23,70],[28,74],[51,74],[57,69],[55,78],[24,78]],'#cbb4c1');
p([[24,46],[28,49],[25,60],[22,74],[16,76],[12,67],[14,55],[18,49]],color);
p([[53,45],[59,49],[65,56],[67,69],[62,77],[56,75],[59,66],[56,53]],color);
for(const [x,y,w,h] of [[16,50,8,5],[14,58,9,5],[13,66,9,5],[16,74,7,3],[57,50,6,5],[59,58,7,5],[60,66,7,5],[57,74,6,3]]){r(x,y,w,h,mid);r(x,y+1,w,2,dark);r(x+2,y,2,h,dark);r(x+4,y+1,1,h-1,bright)}
r(17,54,3,4,bright);r(62,55,2,5,bright);r(15,70,2,5,mid);r(63,70,2,5,dark);
p([[24,44],[34,48],[29,55],[24,51]],INK);p([[25,45],[32,48],[29,52],[25,50]],bright);p([[53,44],[45,48],[50,54],[54,51]],INK);p([[52,45],[47,48],[50,52],[53,50]],bright);r(24,58,2,2,'#f4d3b0');r(23,66,2,2,'#f4d3b0');r(22,73,2,2,'#f4d3b0');
// Miniature ORIGINAL pink-haired anime mascot on shirt.
p([[33,55],[44,55],[48,59],[49,66],[45,70],[33,70],[30,65],[30,59]],'#a94f79');
p([[35,56],[43,56],[46,60],[45,67],[33,67],[32,60]],'#ed83ad');r(34,61,10,5,'#ffe0be');r(33,57,3,6,'#f5a5c5');r(42,57,3,6,'#f5a5c5');r(36,60,2,4,'#ce679a');r(35,63,2,2,'#634c83');r(41,63,2,2,'#634c83');r(38,66,3,1,'#c46c83');p([[32,68],[37,68],[39,71],[42,68],[46,68],[45,73],[33,73]],'#7975ae');r(38,69,3,3,'#ed7ea2');
if(flying){// Arms raised with clenched hands; cuffs and knuckles.
for(const [x,d] of [[4,1],[64,-1]]){p([[x,37],[x+10,37],[x+12,44],[x+11,55],[x+16,59],[x+12,65],[x+4,60],[x+1,51]],INK);p([[x+2,40],[x+9,40],[x+10,47],[x+8,52],[x+2,50]],SKIN);r(x+3,41,4,5,LIT);r(x+3,46,2,1,SHADE);p([[x+2,52],[x+10,51],[x+13,58],[x+10,61],[x+4,57]],mid);r(x+4,53,5,2,dark)}}
else{for(const x of [5,61]){p([[x+4,51],[x+11,51],[x+15,59],[x+13,69],[x+10,74],[x+4,73],[x,67],[x+1,58]],INK);p([[x+3,54],[x+10,53],[x+12,59],[x+10,63],[x+2,62]],mid);r(x+3,55,7,2,dark);r(x+4,54,2,5,bright);p([[x+2,64],[x+10,64],[x+11,69],[x+8,72],[x+4,71]],SKIN);r(x+4,65,3,4,LIT);r(x+6,70,3,1,SHADE)}}
// Crossbody strap, buckle and ita bag with tiny pins + keychain.
p([[52,46],[57,48],[27,76],[20,77],[20,72]],INK);p([[53,48],[55,49],[25,74],[22,74],[23,72]],'#514152');
p([[34,61],[38,58],[42,62],[38,66]],'#c9a9a0');p([[35,61],[38,59],[40,62],[38,64]],INK);
p([[10,69],[24,68],[30,73],[29,85],[25,89],[9,89],[4,85],[4,74]],INK);p([[10,71],[23,70],[27,74],[26,84],[23,87],[10,87],[6,83],[6,75]],'#504454');p([[7,74],[24,73],[26,76],[22,78],[9,78]],'#6a5668');
r(10,75,5,5,'#efb3a7');r(11,76,3,2,'#ffe9b9');r(11,75,1,1,'#ffe9b9');r(13,75,1,1,'#ffe9b9');r(18,79,6,4,'#a6cee5');r(19,80,1,2,'#4d4c71');r(22,80,1,1,'#d26687');r(9,82,5,4,'#dd8db9');r(10,83,3,2,'#ffdbbb');r(25,83,2,6,'#d9bfb1');r(23,89,5,4,'#e58cae');r(24,91,3,2,'#ffe2bd');
// Head: oversized chibi silhouette, ears, warm skin ramps, bangs and individual hair locks.
p([[17,14],[16,8],[25,7],[27,3],[36,4],[41,0],[45,4],[53,3],[59,8],[66,8],[63,14],[70,19],[67,25],[69,31],[64,35],[62,42],[54,47],[44,50],[29,48],[19,44],[15,36],[10,32],[12,24],[8,20]],INK);
p([[17,15],[19,9],[28,8],[31,5],[37,6],[41,3],[44,7],[53,5],[58,10],[63,10],[61,16],[67,21],[64,25],[66,30],[61,34],[60,41],[53,45],[44,48],[30,46],[21,42],[18,35],[13,31],[15,25],[11,20]],hair);
p([[20,20],[29,13],[48,13],[58,19],[62,29],[61,36],[55,43],[45,47],[32,46],[23,42],[17,35],[18,27]],SKIN);
p([[19,28],[17,25],[13,27],[13,33],[18,36],[22,35]],SKIN);r(15,28,3,5,SHADE);r(16,29,2,2,LIT);
p([[59,27],[64,26],[66,29],[64,34],[60,36]],SKIN);r(62,28,2,4,SHADE);
p([[22,23],[30,17],[49,17],[57,22],[59,31],[55,39],[45,43],[31,42],[23,37]],LIT);
p([[21,35],[28,41],[39,44],[51,42],[58,37],[55,43],[46,47],[32,46],[24,42]],'#d68e76');
p([[16,18],[19,12],[29,9],[38,8],[44,7],[54,9],[60,13],[64,21],[59,23],[55,19],[49,15],[43,17],[38,12],[34,18],[28,21],[24,17],[19,24]],hair);
if(v){p([[20,12],[30,8],[40,8],[48,10],[54,15],[45,13],[38,11],[29,14]],hair2);p([[25,10],[34,9],[39,10],[33,12],[26,13]],hair3);p([[48,10],[56,12],[60,17],[55,15]],hair3)}
else{p([[18,16],[24,10],[34,8],[31,12],[25,15],[23,21]],hair2);p([[32,8],[39,7],[46,10],[43,14],[38,10],[34,13]],hair2);p([[45,9],[54,10],[60,16],[56,16],[51,12]],hair2);p([[22,13],[28,10],[31,10],[26,13]],hair3);p([[35,9],[39,8],[43,10],[39,10]],hair3);p([[50,11],[55,12],[57,14],[53,13]],hair3)}
p([[18,20],[22,19],[21,26],[17,28]],hair);p([[59,19],[63,21],[63,28],[59,27]],hair);
r(27,22,7,2,'#67413b');r(47,22,7,2,'#67413b');
// Thick stepped spectacles; huge eyes, highlights, rosy cheeks.
p([[23,24],[35,24],[39,27],[39,33],[36,36],[24,36],[21,33],[21,27]],INK);p([[45,24],[57,24],[60,27],[60,33],[57,36],[45,36],[42,33],[42,27]],INK);r(38,27,6,3,INK);r(18,26,4,2,INK);r(59,26,4,2,INK);
p([[24,26],[35,26],[37,28],[37,32],[35,34],[25,34],[23,32],[23,28]],'#f5e9d7');p([[46,26],[57,26],[58,28],[58,32],[56,34],[46,34],[44,32],[44,28]],'#f5e9d7');
for(const x of [27,48]){if(flying||squash){r(x,30,2,2,'#58404a');r(x+2,28,5,2,'#58404a');r(x+7,30,2,2,'#58404a')}else{r(x+1,27,6,7,'#704b49');r(x+2,28,4,5,'#392a37');r(x+1,27,2,2,'#fff9e5');r(x+5,31,1,1,'#f2be9d')}r(x-2,26,4,1,'#fffdf1')}
r(39,32,3,3,'#d18c72');r(39,32,2,1,LIT);r(24,37,6,2,'#e79589');r(51,37,6,2,'#e79589');r(25,36,1,2,'#f0aa9d');r(53,36,1,2,'#f0aa9d');
if(flying){p([[35,37],[46,37],[45,42],[41,44],[37,42]],'#8d4653');r(37,38,7,2,'#fff3de');r(39,42,4,1,'#f28e94')}
else{r(36,39,9,1,'#a45b5b');r(35,38,2,1,'#a45b5b');r(44,38,2,1,'#a45b5b');r(38,40,5,1,'#e1a58b')}
for(const [x,y] of [[25,40],[28,42],[31,43],[34,44],[37,45],[40,45],[43,45],[46,44],[49,43],[52,42],[55,40],[29,40],[51,40]])r(x,y,1,2,v?'#93605c':'#96695c');
}
const duoCache=new Map();
function sprite(q,x,y,scale,color,pose='stand',flip=false,variant=flip?1:0){q.save();q.translate(Math.round(x),Math.round(y));q.scale(flip?-scale:scale,scale);if(pose==='squash')q.scale(1,.87);q.translate(-40,-96);
if(typeof document!=='undefined'&&typeof q.drawImage==='function'){const key=[color,pose,variant].join(':');let im=duoCache.get(key);if(!im){im=document.createElement('canvas');im.width=80;im.height=96;const c=im.getContext('2d');c.imageSmoothingEnabled=false;paintDuo(c,color,pose,variant);duoCache.set(key,im)}q.imageSmoothingEnabled=false;q.drawImage(im,0,0)}else paintDuo(q,color,pose,variant);q.restore()}
function cloud(q,x,y,c){pixel(q,x,y+8,48,12,c);pixel(q,x+8,y,30,21,c);pixel(q,x+18,y-7,15,9,c)}
function mountain(q,x,y,c){for(let i=0;i<14;i++)pixel(q,x+i*4,y-i*4,112-i*8,4,c)}
function backdrop(q,n,w,h,t,groundY){const sky=[['#69b6da','#cce9cb'],['#5488d0','#c1e9fa'],['#263f78','#75a8d4'],['#151d44','#3b326e']][n];let g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,sky[0]);g.addColorStop(1,sky[1]);q.fillStyle=g;q.fillRect(0,0,w,h);if(n<2){for(let i=0;i<6;i++)cloud(q,((i*83+t*.009*(i%2+1))%(w+70))-60,55+i*37,'#eff9e7b0');for(let i=0;i<5;i++)mountain(q,i*88-35,h-56, n===0?'#7bae97':'#a9d6ef')}else{for(let i=0;i<45;i++){const x=(i*97+31)%w,y=(i*53+17)%h;pixel(q,x,y,i%5===0?3:1,i%5===0?3:1,i%3?'#e9f3ff':'#ffe59e')}if(n===3){pixel(q,w-72,66,45,45,'#ddb081');pixel(q,w-65,59,31,59,'#ddb081');pixel(q,w-87,84,77,6,'#c68eaf')}}
const gy=groundY??h-65;pixel(q,0,gy,w,h-gy,n===0?'#886646':n===1?'#b3d4ea':n===2?'#4b6d94':'#353e65');pixel(q,0,gy,w,8,n===0?'#6ea75e':'#e6edf1');for(let i=0;i<Math.ceil(w/13);i++){pixel(q,i*13,gy+14+(i%3)*8,6,3,n===0?'#a17c52':'#ffffff22');if(n===0)pixel(q,i*13,gy-3,3,5,'#4f8952')}}
