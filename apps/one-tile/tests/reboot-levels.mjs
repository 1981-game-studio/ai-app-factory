import assert from 'node:assert/strict';
import { createRebootState } from '../app/src/main/assets/game/reboot.mjs';
import { scenarios, outcome, step } from '../app/src/main/assets/game/reboot-levels.mjs';
const dirs=['up','down','left','right'];
for(const scenario of scenarios){
  const initial=createRebootState(scenario.level);
  assert.equal(outcome(scenario,initial),'playing');
  const key=s=>JSON.stringify(s.tiles.map(t=>[t.x,t.y]));
  const queue=[initial],seen=new Set([key(initial)]);
  let won;
  for(let i=0;i<queue.length;i++){
    const state=queue[i];
    if(outcome(scenario,state)==='won'){won=state;break;}
    for(const tile of state.tiles)for(const dir of dirs){
      const result=step(scenario,state,tile.id,dir);
      if(!result.ok){assert.equal(result.state,state);continue;}
      const next=result.state,k=key(next);
      if(!seen.has(k)){seen.add(k);queue.push(next);}
    }
  }
  assert.ok(won,scenario.level.levelId+' can be solved');
  assert.equal(won.turn,scenario.minimum,scenario.level.levelId+' minimum');
  assert.equal(step(scenario,won,'A','left').reason,'finished');
  console.log(scenario.level.levelId+' shortest solution '+won.turn+' turns, '+seen.size+' positions');
}
