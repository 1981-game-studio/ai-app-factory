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
// Original 48x48 pixel characters, distinct silhouettes and outfit motifs.
const INK='#252b3a',HAIR='#392e29',SKIN='#e9aa80',LIT='#ffd2a6',SHADE='#bd795e';
function pixel(q,x,y,w,h,c){q.fillStyle=c;q.fillRect(Math.round(x),Math.round(y),w,h)}
function sprite(q,x,y,scale,color,pose='stand',flip=false,variant=flip?1:0){q.save();q.translate(Math.round(x),Math.round(y));q.scale(flip?-scale:scale,scale);q.translate(-24,-48);if(pose==='squash'){q.translate(0,8);q.scale(1,5/6)}
const r=(x,y,w,h,c)=>pixel(q,x,y,w,h,c),v=variant%2;
const hair=v?'#272b38':'#48332b',hi=v?'#454959':'#71513e',shirt=v?'#40475c':color;
// Wide belly, short faded jeans and worn sneakers.
r(10,37,28,6,INK);r(11,38,10,5,'#596b85');r(27,38,10,5,'#596b85');r(12,38,8,1,'#8192aa');r(28,38,8,1,'#8192aa');
r(8,43,14,4,INK);r(26,43,14,4,INK);r(9,43,11,2,'#d9d6c9');r(27,43,11,2,'#d9d6c9');r(8,46,14,2,'#8d9298');r(26,46,14,2,'#8d9298');
r(13,24,22,2,INK);r(9,26,30,4,INK);r(6,30,36,8,INK);r(10,38,28,3,INK);
r(14,25,20,3,shirt);r(10,27,28,4,shirt);r(7,31,34,6,shirt);r(11,37,26,3,shirt);r(8,34,32,2,'#00000017');r(13,38,23,2,'#00000035');r(11,29,2,4,'#ffffff30');r(35,29,2,4,'#ffffff20');r(19,25,10,2,SHADE);r(21,25,6,2,LIT);
if(!v){for(const a of [12,20,28,36])r(a,29,2,9,'#33354b66');for(const a of [29,33,37])r(9,a,30,1,'#53344177');for(const a of [15,23,31])r(a,27,1,11,'#fff4d54a');r(21,28,6,10,'#eadcbb');r(23,29,2,8,'#a68d70');for(const y of [30,34,37])r(24,y,1,1,'#594e45');r(11,31,7,5,'#704c4255');r(12,31,5,1,'#fff2d4aa')}
else{// Original tiny cat mascot tee, camera strap and festival badge.
r(15,28,17,9,color);r(17,29,3,3,'#fff1cf');r(27,29,3,3,'#fff1cf');r(17,31,13,5,'#fff1cf');r(20,32,2,2,INK);r(26,32,2,2,INK);r(23,34,2,1,'#d98583');r(34,27,2,8,'#a38d76');r(33,35,5,4,'#222b3e');r(34,36,2,2,'#9eb4c8')}
if(pose==='fly'){for(const x of [3,39]){r(x,18,6,14,INK);r(x+1,19,4,9,SKIN);r(x+1,18,4,3,LIT);r(x,16,6,4,INK);r(x+1,16,4,3,SKIN)}}
else{for(const x of [3,39]){r(x,28,7,12,INK);r(x+1,29,5,4,shirt);r(x+1,33,5,6,SKIN);r(x+2,34,2,4,LIT);r(x+2,39,3,1,SHADE)}}
// Round cheeks, heavy jaw, distinct messy silhouettes, glasses and beard.
r(11,6,26,2,INK);r(8,8,32,13,INK);r(10,21,28,4,INK);r(15,25,18,2,INK);
r(12,8,24,14,SKIN);r(9,14,30,6,SKIN);r(12,20,24,4,SKIN);r(16,24,16,2,SHADE);r(13,11,22,3,LIT);
r(11,17,3,3,'#df957c');r(34,17,3,3,'#df957c');r(16,21,16,3,'#d69a7a');
if(v){r(8,5,32,5,hair);r(11,2,26,4,hair);r(15,1,21,2,hair);r(9,9,6,7,hair);r(34,8,6,9,hair);r(14,6,18,3,hi);r(18,9,4,4,hair);r(25,8,7,4,hair);r(29,3,4,2,'#686a7c')}
else{r(8,5,32,6,hair);r(12,3,25,4,hair);r(16,0,7,4,hair);r(26,2,10,4,hair);r(8,9,6,7,hair);r(34,9,5,6,hair);r(13,5,14,2,hi);r(15,9,5,3,hair);r(25,8,7,4,hair);r(29,4,5,2,hi)}
// Oversized dark frames, layered glass reflection, asymmetrical brows.
r(10,12,13,2,INK);r(25,12,13,2,INK);r(9,13,15,6,INK);r(24,13,15,6,INK);r(12,19,9,1,INK);r(27,19,9,1,INK);r(22,14,4,2,INK);
r(11,14,11,4,'#b7cfcd');r(26,14,11,4,'#b7cfcd');r(12,14,5,1,'#f7fff5');r(27,14,5,1,'#f7fff5');r(12,15,2,2,'#e4f3ea');r(27,15,2,2,'#e4f3ea');r(17,15,3,3,'#353644');r(32,15,3,3,'#353644');r(18,15,1,1,'#fff');r(33,15,1,1,'#fff');
r(23,17,3,3,SHADE);r(23,17,2,2,LIT);r(20,21,9,1,'#795247');r(21,22,7,1,'#ad705d');for(const [a,b] of [[13,21],[15,23],[17,22],[18,24],[29,24],[31,22],[33,23],[35,21],[20,25],[23,24],[26,25]])r(a,b,1,1,'#805c50');if(v){r(18,20,4,1,'#62473e');r(27,20,4,1,'#62473e');r(22,24,6,2,'#755149')}else{r(19,20,4,1,'#78554a');r(26,20,3,1,'#78554a')}
if(pose==='fly'){r(22,21,5,3,'#70483f');r(23,22,3,1,'#f2d1a5')}q.restore()}
function cloud(q,x,y,c){pixel(q,x,y+8,48,12,c);pixel(q,x+8,y,30,21,c);pixel(q,x+18,y-7,15,9,c)}
function mountain(q,x,y,c){for(let i=0;i<14;i++)pixel(q,x+i*4,y-i*4,112-i*8,4,c)}
function backdrop(q,n,w,h,t){const sky=[['#69b6da','#cce9cb'],['#5488d0','#c1e9fa'],['#263f78','#75a8d4'],['#151d44','#3b326e']][n];let g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,sky[0]);g.addColorStop(1,sky[1]);q.fillStyle=g;q.fillRect(0,0,w,h);if(n<2){for(let i=0;i<6;i++)cloud(q,((i*83+t*.009*(i%2+1))%(w+70))-60,55+i*37,'#eff9e7b0');for(let i=0;i<5;i++)mountain(q,i*88-35,h-56, n===0?'#7bae97':'#a9d6ef')}else{for(let i=0;i<45;i++){const x=(i*97+31)%w,y=(i*53+17)%h;pixel(q,x,y,i%5===0?3:1,i%5===0?3:1,i%3?'#e9f3ff':'#ffe59e')}if(n===3){pixel(q,w-72,66,45,45,'#ddb081');pixel(q,w-65,59,31,59,'#ddb081');pixel(q,w-87,84,77,6,'#c68eaf')}}
const gy=h-65;pixel(q,0,gy,w,65,n===0?'#886646':n===1?'#b3d4ea':n===2?'#4b6d94':'#353e65');pixel(q,0,gy,w,8,n===0?'#6ea75e':'#e6edf1');for(let i=0;i<Math.ceil(w/13);i++){pixel(q,i*13,gy+14+(i%3)*8,6,3,n===0?'#a17c52':'#ffffff22');if(n===0)pixel(q,i*13,gy-3,3,5,'#4f8952')}}
