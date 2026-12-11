'use strict';
const LivingEngine = (function engine(){
const TYPES={
 empty:{name:"빈 방",cost:0,hp:0},fire:{name:"화염",cost:30,damage:30},ice:{name:"빙결",cost:25,damage:10},spike:{name:"가시",cost:25,damage:38},goblin:{name:"고블린",cost:30,hp:72,attack:17,armor:3},skeleton:{name:"해골",cost:35,hp:110,attack:15,armor:12}
};
const HERO={warrior:{name:"전사",hp:85,attack:12,armor:8,leak:9},knight:{name:"기사",hp:120,attack:14,armor:65,leak:13},rogue:{name:"도적",hp:78,attack:18,armor:4,leak:10}};
const WAVES=[["warrior","warrior","warrior"],["knight","warrior","knight","warrior"],["rogue","knight","rogue","warrior","knight"],["knight","rogue","warrior","rogue","knight","warrior"],["rogue","knight","rogue","knight","warrior","knight","rogue"]];
const SLOTS=[3,5,6,8], links={1:[4],4:[3,5],3:[6],5:[8],6:[7],8:[7],7:[]};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function room(type,level=1){return {type,level,hp:(TYPES[type].hp||0)*(1+(level-1)*.45)};}
function create(){return {version:1,phase:"build",wave:0,gold:120,mana:10,maxMana:10,king:100,gate:"both",cooldown:0,clock:0,spawnTimer:0,spawned:0,heroes:[],rooms:{3:room("fire"),5:room("spike"),6:room("skeleton"),8:room("goblin")},kills:0,leaks:0,casts:0,log:"왼쪽은 화염·해골, 오른쪽은 가시·고블린입니다.",events:[],nextId:1};}
function notify(s,msg,kind="info",node=4){s.log=msg;s.events.push({msg,kind,node,time:s.clock});if(s.events.length>16)s.events.shift();}
function buy(s,id,type){if(s.phase!=="build"||!SLOTS.includes(id)||!TYPES[type]||type==="empty")return false;const old=s.rooms[id];const same=old.type===type;if(same&&old.level>=3)return false;const price=same?40+20*(old.level-1):TYPES[type].cost;if(s.gold<price)return false;s.gold-=price;s.rooms[id]=room(type,same?old.level+1:1);notify(s,TYPES[type].name+" "+(same?"강화":"설치")+" 완료","build",id);return true;}
function start(s){if(s.phase!=="build")return false;s.phase="battle";s.heroes=[];s.spawned=0;s.spawnTimer=.6;s.cooldown=0;s.mana=10;s.events=[];for(const id of SLOTS){const r=s.rooms[id];s.rooms[id]=room(r.type,r.level);}notify(s,"용사들이 침입합니다!");return true;}
function edges(s,node){if(node!==4)return links[node]||[];return s.gate==="left"?[3]:s.gate==="right"?[5]:links[4];}
function routes(s,node,visited=[]){if(node===7)return [[7]];if(visited.includes(node))return [];return edges(s,node).flatMap(n=>routes(s,n,[...visited,node]).map(path=>[node,...path]));}
function estimate(s,h,id){const r=s.rooms[id];if(!r)return 0;const t=TYPES[r.type],scale=1+(r.level-1)*.4;if(t.hp)return r.hp>0?t.attack*scale*2:0;if(r.type==="spike")return t.damage*scale*100/(100+h.armor)*(h.type==="rogue"?.15:1);return (t.damage||0)*scale;}
function path(s,h,node){const paths=routes(s,node);paths.sort((a,b)=>a.reduce((v,n)=>v+estimate(s,h,n),0)-b.reduce((v,n)=>v+estimate(s,h,n),0));return paths[0]||null;}
function gate(s,d){if(!["left","right","both"].includes(d)||!["build","battle"].includes(s.phase)||d===s.gate)return false;if(s.phase==="battle"){if(s.mana<3||s.cooldown>1e-7)return false;s.mana-=3;s.cooldown=3;s.casts++;}s.gate=d;notify(s,"통로: "+({left:"왼쪽",right:"오른쪽",both:"양쪽 개방"}[d]),"gate");return true;}
function damage(s,h,amount,id){h.hp=Math.max(0,h.hp-amount);if(h.hp<=0){h.dead=true;s.kills++;s.gold+=5;notify(s,HERO[h.type].name+" 격퇴! +5G","kill",id);}}
function arrive(s,h){const id=h.node;if(id===7){s.king=Math.max(0,s.king-HERO[h.type].leak);h.dead=true;s.leaks++;notify(s,HERO[h.type].name+" 돌파! 마왕 피해","leak",id);return;}
const r=s.rooms[id];if(r){const t=TYPES[r.type],scale=1+(r.level-1)*.4;
if(r.type==="spike"){damage(s,h,t.damage*scale*100/(100+h.armor)*(h.type==="rogue"?.15:1),id);notify(s,h.type==="rogue"?"도적이 가시를 해제!":"가시 발동","trap",id);}
if(r.type==="fire"){damage(s,h,t.damage*scale,id);h.burn=3;notify(s,"화염 발동","trap",id);}
if(r.type==="ice"){damage(s,h,t.damage*scale,id);h.slow=4;notify(s,"빙결! 이동 감속","trap",id);}
if(t.hp&&r.hp>0){h.mode="fight";h.wait=.15;h.attackTimer=.4;return;}}
h.mode="wait";h.wait=id===4?1.15:.35;
}
function spawn(s){const type=WAVES[s.wave][s.spawned++];const data=HERO[type];const scale=1+s.wave*.055;const h={id:s.nextId++,type,hp:data.hp*scale,maxHp:data.hp*scale,armor:data.armor,attack:data.attack*scale,node:1,to:null,progress:0,mode:"wait",wait:.4,burn:0,slow:0,dead:false,attackTimer:0};s.heroes.push(h);notify(s,data.name+" 침입","spawn",1);}
function updateHero(s,h,dt){if(h.dead)return;
 if(h.burn>0){const t=Math.min(h.burn,dt);h.burn-=t;damage(s,h,t*4,h.node);if(h.dead)return;}h.slow=Math.max(0,h.slow-dt);
 if(h.mode==="move"){h.progress=Math.min(1,h.progress+dt*(h.slow>0?.53:1)/.95);if(h.progress>=1){h.node=h.to;h.to=null;h.progress=0;arrive(s,h);}return;}
 if(h.mode==="fight"){const r=s.rooms[h.node],t=TYPES[r.type];if(r.hp<=0){h.mode="wait";h.wait=.15;return;}h.wait-=dt;h.attackTimer-=dt;if(h.wait<=0){h.wait+=.78;damage(s,h,t.attack*(1+(r.level-1)*.4)*100/(100+h.armor)*(r.type==="skeleton"&&h.burn>0?1.15:1),h.node);if(h.dead)return;}if(h.attackTimer<=0){h.attackTimer+=.9;r.hp=Math.max(0,r.hp-h.attack*100/(100+t.armor));}return;}
 h.wait-=dt;if(h.wait>0)return;const p=path(s,h,h.node);if(!p||p.length<2){h.dead=true;return;}h.to=p[1];h.progress=0;h.mode="move";
}
function tick(s,dt){if(s.phase!=="battle"||!Number.isFinite(dt)||dt<=0||dt>.1)return;s.clock+=dt;s.mana=Math.min(s.maxMana,s.mana+dt*.25);s.cooldown=Math.max(0,s.cooldown-dt);s.spawnTimer-=dt;if(s.spawnTimer<=0&&s.spawned<WAVES[s.wave].length){spawn(s);s.spawnTimer+=2.6;}for(const h of s.heroes)updateHero(s,h,dt);s.heroes=s.heroes.filter(h=>!h.dead);
 if(s.king<=0){s.phase="lost";notify(s,"마왕의 심장이 파괴되었습니다.","leak",7);}
 else if(s.spawned===WAVES[s.wave].length&&s.heroes.length===0){s.gold+=35;s.phase=s.wave===WAVES.length-1?"won":"reward";notify(s,s.phase==="won"?"침공 방어 성공!":"웨이브 방어 완료 +35G","win",7);}
}
function reward(s,choice){if(s.phase!=="reward"||!["gold","heal","repair"].includes(choice))return false;if(choice==="gold")s.gold+=35;if(choice==="heal")s.king=Math.min(100,s.king+18);if(choice==="repair"){const id=SLOTS.find(n=>TYPES[s.rooms[n].type].hp&&s.rooms[n].level<3);if(id!==undefined){const r=s.rooms[id];s.rooms[id]=room(r.type,r.level+1);}else s.gold+=20;}s.wave++;s.phase="build";s.events=[];return true;}
function restore(raw){try{const a=JSON.parse(raw);if(a?.version!==1||!["build","reward","won","lost"].includes(a.phase)||!Number.isInteger(a.wave)||a.wave<0||a.wave>=WAVES.length||!Number.isFinite(a.gold)||a.gold<0||!Number.isFinite(a.king)||a.king<0||a.king>100||!["left","right","both"].includes(a.gate))return null;for(const id of SLOTS){const r=a.rooms[id];if(!TYPES[r.type]||!Number.isInteger(r.level)||r.level<1||r.level>3)return null;}return {...create(),...a,heroes:[],events:[]};}catch{return null;}}
return {TYPES,HERO,WAVES,SLOTS,create,buy,start,gate,path,routes,tick,reward,restore};
})();
if(typeof module!=='undefined')module.exports=LivingEngine;
