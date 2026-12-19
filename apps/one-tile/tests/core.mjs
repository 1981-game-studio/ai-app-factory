import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState, simulate, stateHash, step } from '../app/src/main/assets/game/core.mjs';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/C01.json', import.meta.url), 'utf8'));
// Pin an immediate spawn for tick-boundary unit tests, independent of the tutorial lead-in.
fixture.entities[0].spawnTick = 1;
const source = fixture.solution.from;
const level = () => structuredClone(fixture);
const cell = (r, c) => ({ r, c });
const move = (tick, from = source, to = cell(2, 2)) => ({ tick, from, to });
const at = (state, { r, c }) => state.tiles.find(tile => tile.r === r && tile.c === c);

function advance(board, count) {
  const state = createState(board);
  for (let i = 0; i < count; i++) step(state);
  assert.equal(state.tick, count);
  assert.equal(state.status, 'RUNNING');
  return state;
}

function rejected(board, command) {
  const actual = advance(board, command.tick - 1);
  step(actual, [command]);
  assert.equal(actual.movesLeft, 1);
  const baseline = advance(board, command.tick - 1);
  step(baseline);
  assert.deepEqual(actual, baseline);
}

const input = level();
input.sockets.push({ ...source, allowedKinds: ['road'] });
const original = structuredClone(input);
const state = advance(input, 4);
const tile = at(state, move(5).from);
const invalid = move(5, source, cell(2, 1));
step(state, [invalid, move(5), move(5)]);
assert.equal(state.movesLeft, 0);
assert.equal(at(state, move(5).from), undefined);
assert.equal(at(state, move(5).to).id, tile.id);
assert.deepEqual(state.command, move(5));
step(state, [move(6, cell(2, 2), source)]);
assert.equal(state.movesLeft, 0);
assert.deepEqual(state.command, move(5));
assert.equal(at(state, move(5).to).id, tile.id);
assert.deepEqual(input, original);

for (const to of [cell(2, 1), cell(3, 2), source, cell(3, -1), cell(5, 2)]) {
  rejected(level(), move(5, source, to));
}
const occupied = level();
occupied.tiles.push({ ...at(occupied, source), id: 'other', ...cell(2, 2) });
rejected(occupied, move(5));
const locked = level();
at(locked, move(5).from).movable = false;
rejected(locked, move(5));
const incompatible = level();
incompatible.sockets.find(s => s.r === 2 && s.c === 2).allowedKinds = [];
rejected(incompatible, move(5));

// Give the road a valid empty destination. Occupancy and next-tick entry
// must independently prevent moving the supporting tile away.
function movableRoad(column) {
  const board = level();
  const road = at(board, cell(2, column));
  road.movable = true;
  board.sockets.push({ ...cell(3, column), allowedKinds: [road.kind] });
  return board;
}
rejected(movableRoad(0), move(5, cell(2, 0), cell(3, 0)));
const entry = movableRoad(1);
const beforeEntry = advance(entry, 19);
step(beforeEntry, [move(20, cell(2, 1), cell(3, 1))]);
assert.equal(beforeEntry.movesLeft, 0);
rejected(entry, move(21, cell(2, 1), cell(3, 1)));
rejected(level(), move(41));

const solved = simulate(level(), [move(5)]);
assert.equal(solved.status, 'SUCCESS');
assert.equal(solved.tick, 61);
assert.equal(solved.events.length, 1);
assert.equal(solved.stars, 3);
assert.equal(solved.score, 100);
const frozen = structuredClone(solved);
step(solved, [move(62)]);
assert.deepEqual(solved, frozen);
assert.equal(simulate(level()).status, 'FAILURE');

const deadline = level();
deadline.durationTicks = 61;
assert.equal(simulate(deadline, [move(5)]).status, 'SUCCESS');
deadline.durationTicks = 60;
assert.equal(simulate(deadline, [move(5)]).status, 'FAILURE');
deadline.durationTicks = 61;
deadline.hazards.push({ id: 'closure', kind: 'block', startTick: 61, params: cell(2, 3) });
const blocked = simulate(deadline, [move(5)]);
assert.equal(blocked.status, 'FAILURE');
assert.equal(blocked.events.length, 0);
assert.equal(blocked.score, 0);

// Same destination, head-on swap, and entry into a stationary occupied cell.
for (const [column, travelTicks] of [[2, 20], [1, 20], [1, 30]]) {
  const board = level();
  Object.assign(at(board, source), cell(2, 2));
  board.entities.push({ ...board.entities[0], id: 'opposing', start: cell(2, column), dir: 'W', travelTicks });
  const collision = simulate(board);
  assert.equal(collision.tick, 21);
  assert.equal(collision.status, 'FAILURE');
  assert.equal(collision.events.length, 0);
  assert.equal(collision.score, 0);
  assert.equal(collision.stars, 0);
  assert.deepEqual(collision.losses.map(loss => loss.reason), ['COLLISION', 'COLLISION']);
  board.entities.reverse();
  assert.equal(stateHash(simulate(board)), stateHash(collision));
}

function replay(fps, commands) {
  const run = createState(level());
  let accumulator = 0;
  for (let frame = 0; frame < fps * fixture.durationTicks / 20 + 1; frame++) {
    accumulator += 20;
    while (accumulator >= fps) {
      accumulator -= fps;
      step(run, commands.filter(command => command.tick === run.tick + 1));
      if (run.status !== 'RUNNING') return run;
    }
  }
  assert.fail('Simulation exceeded level duration');
}

let seed = 0x51a7;
function randomInt(limit) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return Math.floor(seed / 2 ** 32 * limit);
}
for (let trial = 0; trial < 128; trial++) {
  const commands = Array.from({ length: 8 }, () => {
    const tick = randomInt(65) + 1;
    if (randomInt(4) === 0) return move(tick);
    return move(tick, source, cell(randomInt(7) - 1, randomInt(6) - 1));
  }).sort((a, b) => a.tick - b.tick);
  const result = simulate(level(), commands);
  assert.ok(result.movesLeft === 0 || result.movesLeft === 1);
  assert.ok(result.events.length <= 1);
  assert.equal(result.score, result.events.length * 100);
  assert.equal(result.status === 'SUCCESS', result.movesLeft === 0);
  for (const fps of [30, 60]) {
    assert.equal(stateHash(replay(fps, commands)), stateHash(result), 'trial ' + trial + ' at ' + fps);
  }
}
console.log('One Tile core passed 128 seeded replays at 30/60 fps and movement, collision and deadline cases');
