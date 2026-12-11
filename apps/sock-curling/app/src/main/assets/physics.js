'use strict';
(function(root){
const levels=[
 {name:'거실',target:360,surfaces:[{end:560,friction:115}],bumper:null},
 {name:'복도',target:420,surfaces:[{end:250,friction:85},{end:560,friction:165}],bumper:null},
 {name:'휴게실',target:375,surfaces:[{end:180,friction:150},{end:560,friction:85}],bumper:290},
 {name:'마트',target:450,surfaces:[{end:260,friction:65},{end:390,friction:210},{end:560,friction:85}],bumper:320}
];
function make(level){return {level,x:0,v:0,braked:false,bumped:false,done:false,crash:false,started:false};}
function launch(s,p){if(s.started||!Number.isFinite(p))return false;s.started=true;s.v=105+Math.max(0,Math.min(1,p))*315;return true;}
function brake(s){if(!s.started||s.done||s.braked)return false;s.braked=true;s.v*=0.57;return true;}
function step(s,dt){if(!s.started||s.done||!(dt>0&&dt<=0.05))return;
 const l=s.level, a=l.surfaces.find(z=>s.x<z.end)?.friction||115;
 const next=Math.max(0,s.v-a*dt);
 s.x+=(s.v+next)*dt/2;s.v=next;
 if(l.bumper!==null&&!s.bumped&&s.x>=l.bumper){s.bumped=true;s.v*=0.76;}
 if(s.x>=560){s.x=560;s.v=0;s.done=true;s.crash=true;}
 else if(s.v===0)s.done=true;
}
function points(s){if(!s.done||s.crash)return 0;return Math.max(0,100-Math.round(Math.abs(s.level.target-s.x)*1.6));}
const api={levels,make,launch,brake,step,points};if(typeof module!=='undefined')module.exports=api;else root.SockPhysics=api;
})(typeof globalThis!=='undefined'?globalThis:this);
