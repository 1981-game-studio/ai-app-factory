import assert from 'node:assert/strict';
import { Session } from '../app/src/main/assets/game/clock.mjs';
import { levels } from '../app/src/main/assets/game/levels.mjs';
import { stateHash } from '../app/src/main/assets/game/core.mjs';

const from = { r: 3, c: 2 };
const to = { r: 2, c: 2 };
const run = new Session(levels[0]);
run.advance(500);
run.pause();
run.advance(450);
run.resume();
run.advance(500);
assert.equal(run.state.tick, 0);
run.queue(from, to);
run.advance(49);
assert.equal(run.state.movesLeft, 1);
run.pause();
run.resume();
run.advance(1);
assert.equal(run.state.movesLeft, 1);
run.queue(from, to);
run.advance(501);
assert.equal(run.phase, 'PAUSED');
assert.equal(run.pending, null);
run.resume();
run.queue(from, to);
run.advance(50);
assert.equal(run.state.movesLeft, 0);
run.pause();
run.advance(400);
assert.equal(run.state.tick, 2);
run.resume();
run.advance(50);
assert.equal(run.state.movesLeft, 0);

function replay(level, fps) {
  const session = new Session(level);
  const tile = level.tiles.find(t => t.movable);
  const socket = level.sockets[0];
  for (let frame = 0; frame < fps * 20 && session.phase !== 'TERMINAL'; frame++) {
    if (session.state.tick === 4) session.queue(tile, socket);
    session.advance(1000 / fps);
  }
  assert.equal(session.phase, 'TERMINAL');
  assert.equal(session.state.stars, 3);
  return stateHash(session.state);
}
for (const level of levels) assert.equal(replay(level, 30), replay(level, 60));
console.log('Session, pause, cancellation and 30/60 fps results passed');
