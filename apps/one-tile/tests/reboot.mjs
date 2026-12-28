import assert from 'node:assert/strict';
import { applyRebootMove, createRebootState, previewRebootMove, rebootReplayHash, replayReboot, validateRebootLevel } from '../app/src/main/assets/game/reboot.mjs';

const tile = (id, x, y, group = null, fixed = false) => ({ id, x, y, group, fixed });
const level = (tiles, modes = ['individual', 'simultaneous', 'chain']) =>
  ({ schema: 1, levelId: 'R-test', revision: 1, width: 5, height: 4, maxMoves: 2, modes, tiles });
const cmd = (mode, tileId = 'A', direction = 'right', turn = 0) => ({ mode, tileId, direction, turn });
const coords = s => s.tiles.map(t => [t.id, t.x, t.y]);
function reject(state, command, reason) {
  const before = rebootReplayHash(state);
  assert.deepEqual(previewRebootMove(state, command), { ok: false, reason });
  const r = applyRebootMove(state, command);
  assert.equal(r.ok, false);
  assert.equal(r.state, state);
  assert.equal(rebootReplayHash(state), before);
}
const base = level([tile('A', 0, 0), tile('B', 2, 0), tile('F', 4, 0, null, true)]);
let start = createRebootState(base);
const preview = previewRebootMove(start, cmd('individual'));
assert.equal(preview.ok, true);
assert.equal(start.turn, 0);
assert.deepEqual(coords(start), [['A',0,0],['B',2,0],['F',4,0]]);
let r = applyRebootMove(start, cmd('individual'));
assert.deepEqual(r.moves, preview.moves);
assert.deepEqual(coords(r.state), [['A',1,0],['B',2,0],['F',4,0]]);
assert.equal(r.state.movesLeft, 1);
reject(r.state, cmd('individual'), 'stale-turn');
reject(r.state, cmd('individual','A','right',1), 'blocked');
reject(start, cmd('individual','A','left'), 'boundary');
reject(start, cmd('individual','F'), 'tile-unavailable');
reject(start, cmd('individual','X'), 'tile-unavailable');
reject(start, cmd('individual','A','toString'), 'invalid-command');
reject(start, null, 'invalid-command');
reject(start, {...cmd('chain'), extra: true}, 'invalid-command');

const pair = level([tile('A',0,0,'g'),tile('B',1,0,'g'),tile('C',1,1,'g'),tile('F',3,1,null,true)]);
start = createRebootState(pair);
r = applyRebootMove(start, cmd('simultaneous'));
assert.ok(r.ok);
assert.deepEqual(coords(r.state), [['A',1,0],['B',2,0],['C',2,1],['F',3,1]]);
reject(r.state, cmd('simultaneous','A','right',1), 'blocked');
reject(start, cmd('simultaneous','A','up'), 'boundary');
assert.deepEqual(coords(applyRebootMove(start,cmd('simultaneous','C','down')).state), [['A',0,1],['B',1,1],['C',1,2],['F',3,1]]);

// Mixed modes keep stable group membership after a geometric split.
const mixed = createRebootState(level([tile('A',1,1,'g'),tile('B',1,2,'g')]));
const split = applyRebootMove(mixed,cmd('individual','A','right')).state;
assert.deepEqual(coords(split), [['A',2,1],['B',1,2]]);
const joinedMove = applyRebootMove(split,cmd('simultaneous','A','right',1));
assert.ok(joinedMove.ok);
assert.deepEqual(coords(joinedMove.state), [['A',3,1],['B',2,2]]);
assert.equal(rebootReplayHash(createRebootState(mixed.level)),rebootReplayHash(mixed));

const chain = level([tile('C',2,0),tile('B',1,0),tile('A',0,0)]);
start = createRebootState(chain);
r = applyRebootMove(start, cmd('chain'));
assert.ok(r.ok);
assert.deepEqual(coords(r.state), [['A',1,0],['B',2,0],['C',3,0]]);
r = applyRebootMove(r.state,cmd('chain','A','right',1));
assert.equal(r.state.movesLeft,0);
reject(r.state,cmd('chain','A','right',2),'budget-exhausted');
assert.deepEqual(coords(replayReboot(chain,r.state.history)),coords(r.state));
assert.equal(rebootReplayHash(replayReboot(chain,r.state.history)),rebootReplayHash(r.state));
assert.equal(rebootReplayHash(createRebootState({...chain,tiles:[...chain.tiles].reverse(),modes:[...chain.modes].reverse()})),rebootReplayHash(start));
assert.notEqual(rebootReplayHash(r.state),rebootReplayHash(start));
assert.throws(()=>replayReboot(chain,[cmd('chain','A','left')]),/invalid replay command/);
reject(createRebootState(level([...chain.tiles,tile('F',3,0,null,true)])),cmd('chain'),'blocked');
reject(createRebootState({...chain,width:3}),cmd('chain'),'boundary');
reject(createRebootState(level([tile('A',0,0)],['individual'])),cmd('chain'),'mode-disabled');
assert.throws(()=>validateRebootLevel(level([tile('A',0,0),tile('A',1,0)])),/duplicate/);
assert.throws(()=>validateRebootLevel(level([tile('A',0,0),tile('B',0,0)])),/duplicate/);
assert.throws(()=>validateRebootLevel(level([tile('A',0,0,'g'),tile('B',2,0,'g')])),/disconnected/);
assert.throws(()=>validateRebootLevel(level([tile('A',0,0,'g',true)])),/invalid tile/);
assert.throws(()=>validateRebootLevel(level([tile('A',-1,0)])),/invalid tile/);
assert.throws(()=>validateRebootLevel({...chain,modes:Array(1)}),/invalid modes/);
assert.throws(()=>validateRebootLevel({...chain,tiles:Array(1)}),/invalid tile/);
assert.throws(()=>validateRebootLevel({...chain,unexpected:true}),/invalid level fields/);
assert.throws(()=>previewRebootMove({...start},cmd('chain')),/invalid engine state/);
assert.throws(()=>{ start.tiles[0].x=9; },TypeError);
assert.throws(()=>{ start.level.modes.push('bad'); },TypeError);

// Exhaustive small linear boards: independently check chain endpoint and occupancy.
let scenarios = 0;
for(let mask=0;mask<16;mask++) for(let fixedMask=0;fixedMask<16;fixedMask++){
  if(fixedMask & ~mask) continue;
  const ts = [tile('A',0,0)];
  for(let i=0;i<4;i++) if(mask & (1<<i)) ts.push(tile('T'+i,i+1,0,null,!!(fixedMask & (1<<i))));
  const s=createRebootState(level(ts));
  let end=1;
  while(end<5 && (mask & (1<<(end-1))) && !(fixedMask & (1<<(end-1)))) end++;
  const expected=end===5?'boundary':(fixedMask & (1<<(end-1)))?'blocked':null;
  if(expected) reject(s,cmd('chain'),expected);
  else {
    const actual=applyRebootMove(s,cmd('chain'));
    assert.ok(actual.ok);
    assert.equal(actual.moves.length,end);
    assert.equal(new Set(actual.state.tiles.map(t=>t.x+','+t.y)).size,ts.length);
    assert.deepEqual(coords(actual.state),ts.map(t=>[t.id,t.x<end?t.x+1:t.x,t.y]).sort((a,b)=>a[0].localeCompare(b[0])));
  }
  scenarios++;
}
console.log('One Tile reboot: movement, atomic rejection, schema, replay and '+scenarios+' exhaustive chain cases passed');
