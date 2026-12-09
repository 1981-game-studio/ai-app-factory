const WORLDS=['초록 마을','구름 왕국','성층권','별빛 우주'],SKINS=[{name:'레트로 듀오',cost:0,c:['#efb84e','#da687e']},{name:'숲속 듀오',cost:80,c:['#64b481','#a380d0']},{name:'별빛 듀오',cost:180,c:['#69b6e1','#e99a4d']},{name:'우주 듀오',cost:350,c:['#a5c5dc','#78d6c2']}];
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
// Original hand-authored 32x40 pixel sprites. No external art, smoothing or fonts.
const INK='#273044',HAIR='#3a302c',SKIN='#eeb88c',LIT='#ffd6a5',SHADE='#bf785f';
function pixel(q,x,y,w,h,c){q.fillStyle=c;q.fillRect(Math.round(x),Math.round(y),w,h)}
function sprite(q,x,y,scale,color,pose='stand',flip=false){q.save();q.translate(Math.round(x),Math.round(y));q.scale(flip?-scale:scale,scale);q.translate(-16,-40);
const squashed=pose==='squash';if(squashed){q.translate(0,6);q.scale(1,.85)}
const r=(x,y,w,h,c)=>pixel(q,x,y,w,h,c);
// Short legs, sneakers, round belly, T-shirt and rolled sleeves.
r(7,29,18,8,INK);r(8,30,7,7,'#526481');r(17,30,7,7,'#526481');r(7,36,9,3,INK);r(17,36,9,3,INK);r(6,37,10,2,'#dce1d9');r(17,37,10,2,'#dce1d9');
r(5,20,22,12,INK);r(3,23,26,7,INK);r(6,21,20,10,color);r(5,24,22,5,color);r(8,29,17,2,'#00000035');r(11,21,10,2,LIT);r(14,23,4,3,'#ffefcc');r(16,24,2,2,'#fff7e9');
// Expressive arms; up for flight, down when waiting.
if(pose==='fly'){r(1,12,5,13,INK);r(2,13,3,9,SKIN);r(26,12,5,13,INK);r(27,13,3,9,SKIN);r(1,10,5,4,LIT);r(26,10,5,4,LIT)}else{r(2,24,5,8,INK);r(3,25,3,6,SKIN);r(25,24,5,8,INK);r(26,25,3,6,SKIN)}
// Chunky face, messy hair, thick dark glasses and sparse stubble.
r(6,5,20,15,INK);r(4,10,24,9,INK);r(8,6,16,14,SKIN);r(6,11,20,7,SKIN);r(7,8,17,3,LIT);r(9,19,14,2,SHADE);r(5,4,22,5,HAIR);r(7,2,18,4,HAIR);r(10,0,7,3,HAIR);r(5,6,5,6,HAIR);r(23,5,4,7,HAIR);r(8,3,13,2,'#645043');r(11,6,5,2,HAIR);r(20,5,5,3,HAIR);
r(6,11,9,6,INK);r(17,11,9,6,INK);r(14,12,4,2,INK);r(8,12,5,3,'#c8e4df');r(19,12,5,3,'#c8e4df');r(11,13,2,2,'#37343b');r(22,13,2,2,'#37343b');r(8,12,2,1,'#f4ffec');r(19,12,2,1,'#f4ffec');r(15,15,2,3,SHADE);
r(12,18,8,1,'#765046');r(13,19,1,1,'#765046');r(18,19,1,1,'#765046');r(10,19,1,1,'#986855');r(21,19,1,1,'#986855');r(15,20,3,1,'#986855');q.restore()}
function cloud(q,x,y,c){pixel(q,x,y+8,48,12,c);pixel(q,x+8,y,30,21,c);pixel(q,x+18,y-7,15,9,c)}
function mountain(q,x,y,c){for(let i=0;i<14;i++)pixel(q,x+i*4,y-i*4,112-i*8,4,c)}
function backdrop(q,n,w,h,t){const sky=[['#69b6da','#cce9cb'],['#5488d0','#c1e9fa'],['#263f78','#75a8d4'],['#151d44','#3b326e']][n];let g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,sky[0]);g.addColorStop(1,sky[1]);q.fillStyle=g;q.fillRect(0,0,w,h);if(n<2){for(let i=0;i<6;i++)cloud(q,((i*83+t*.009*(i%2+1))%(w+70))-60,55+i*37,'#eff9e7b0');for(let i=0;i<5;i++)mountain(q,i*88-35,h-56, n===0?'#7bae97':'#a9d6ef')}else{for(let i=0;i<45;i++){const x=(i*97+31)%w,y=(i*53+17)%h;pixel(q,x,y,i%5===0?3:1,i%5===0?3:1,i%3?'#e9f3ff':'#ffe59e')}if(n===3){pixel(q,w-72,66,45,45,'#ddb081');pixel(q,w-65,59,31,59,'#ddb081');pixel(q,w-87,84,77,6,'#c68eaf')}}
const gy=h-65;pixel(q,0,gy,w,65,n===0?'#886646':n===1?'#b3d4ea':n===2?'#4b6d94':'#353e65');pixel(q,0,gy,w,8,n===0?'#6ea75e':'#e6edf1');for(let i=0;i<Math.ceil(w/13);i++){pixel(q,i*13,gy+14+(i%3)*8,6,3,n===0?'#a17c52':'#ffffff22');if(n===0)pixel(q,i*13,gy-3,3,5,'#4f8952')}}
