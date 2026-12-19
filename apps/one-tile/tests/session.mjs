import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Session } from '../app/src/main/assets/game/clock.mjs';
import { levels } from '../app/src/main/assets/game/levels.mjs';
import { stateHash } from '../app/src/main/assets/game/core.mjs';

const from = { r: 1, c: 2 };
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

// C05 has two legal sockets. A second tap in the same frame must not
// overwrite the first decision, and a fresh attempt can choose the other path.
for (const [first, second, stars] of [[1, 3, 3], [3, 1, 0]]) {
  const choice = new Session(levels[4]);
  for (let ms = 0; ms < levels[4].previewMs; ms += 50) choice.advance(50);
  choice.queue({ r: 2, c: 2 }, { r: 2, c: first });
  choice.queue({ r: 2, c: 2 }, { r: 2, c: second });
  for (let tick = 0; tick < levels[4].durationTicks; tick++) choice.advance(50);
  assert.equal(choice.phase, 'TERMINAL');
  assert.equal(choice.state.command.to.c, first);
  assert.equal(choice.state.movesLeft, 0);
  assert.equal(choice.state.stars, stars);
}

function replay(level, fps, solution) {
  const session = new Session(level);
  for (let frame = 0; frame < fps * 20 && session.phase !== 'TERMINAL'; frame++) {
    if (session.state.tick + 1 === solution.tick) session.queue(solution.from, solution.to);
    session.advance(1000 / fps);
  }
  assert.equal(session.phase, 'TERMINAL');
  assert.equal(session.state.stars, 3);
  return stateHash(session.state);
}
for (const level of levels) {
  const { solution } = JSON.parse(readFileSync(new URL(`./fixtures/${level.levelId}.json`, import.meta.url)));
  for (const fps of [30, 60]) {
    assert.equal(replay(level, fps, solution), solution.stateHash, level.levelId + ' at ' + fps);
  }
}
console.log('Session, pause, cancellation and 30/60 fps results passed');
