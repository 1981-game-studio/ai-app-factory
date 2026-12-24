// One-thumb input: a movement pointer owns the stick; the dodge button uses that same
// thumb after release. Cancel/blur/pause clears both stick and queued action.
export const DEAD_ZONE=8;
export const MAX_RADIUS=36;
export function createInput(){return {id:null,startX:0,startY:0,currentX:0,currentY:0,x:0,y:0,dodge:false};}
export function beginMove(input,id,x,y) {
  if(input.id!==null || id===null || id===undefined || !Number.isFinite(x)||!Number.isFinite(y))return false;
  input.id=id;input.startX=x;input.startY=y;input.currentX=x;input.currentY=y;input.x=0;input.y=0;
  return true;
}
export function movePointer(input,id,x,y) {
  if(input.id===null || input.id!==id || !Number.isFinite(x)||!Number.isFinite(y))return false;
  const dx=x-input.startX,dy=y-input.startY,n=Math.hypot(dx,dy);
  const radius=Math.min(MAX_RADIUS,n);
  input.currentX=input.startX+(n?dx/n*radius:0);
  input.currentY=input.startY+(n?dy/n*radius:0);
  const magnitude=Math.max(0,(radius-DEAD_ZONE)/(MAX_RADIUS-DEAD_ZONE));
  input.x=n?dx/n*magnitude:0;input.y=n?dy/n*magnitude:0;
  return true;
}
export function endMove(input,id) {
  if(input.id===null || input.id!==id)return false;
  input.id=null;input.x=0;input.y=0;input.currentX=input.startX;input.currentY=input.startY;
  return true;
}
export function queueDodge(input,id) {
  if(input.id!==null || input.dodge)return false;
  input.dodge=true;return true;
}
export function clearInput(input){
  input.id=null;input.x=0;input.y=0;input.dodge=false;
  input.currentX=input.startX;input.currentY=input.startY;
}
export function sampleInput(input){
  const sample={x:input.x,y:input.y,dodge:input.dodge};
  input.dodge=false;return sample;
}
