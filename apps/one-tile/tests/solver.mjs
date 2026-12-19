import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { solve, validateFiles } from '../tools/validate-levels.mjs';
import { validateLevel } from '../app/src/main/assets/game/schema.mjs';
import { levels } from '../app/src/main/assets/game/levels.mjs';
import { createState, simulate, stateHash, step } from '../app/src/main/assets/game/core.mjs';

// FIRST-TEN authoring targets. Keep these independent of the bundled answers.
const cards = {
  //    actors, required, min/max legal pairs, clear/perfect window, duration
  C01: [1, 1, 1, 1, 60, 60, 240],
  C02: [2, 2, 1, 2, 60, 60, 260],
  C03: [2, 2, 1, 1, 60, 60, 280],
  C04: [2, 2, 1, 2, 40, 40, 300],
  C05: [2, 2, 2, 2, 60, 60, 280],
  C06: [2, 2, 2, 3, 40, 40, 300],
  C07: [3, 3, 2, 3, 40, 40, 320],
  C08: [3, 1, 2, 4, 40, 30, 320],
  C09: [3, 2, 2, 4, 40, 30, 340],
  C10: [3, 2, 2, 4, 40, 30, 360]
};
const paths = Object.keys(cards).map(id => 'tests/fixtures/' + id + '.json');
const reports = validateFiles(paths);
const sum = values => values.reduce((a, b) => a + b, 0);
for (const [i, report] of reports.entries()) {
  const { levelId: id, windows, difficulty: { G, clear, perfect } } = report;
  const level = levels[i];
  const [cars, required, minG, maxG, minClear, minPerfect, duration] = cards[id];
  assert.equal(level.levelId, id);
  assert.deepEqual([level.rows, level.cols], i < 3 ? [5, 4] : [6, 5], id);
  assert.equal(level.durationTicks, duration, id);
  assert.equal(level.entities.length, cars, id);
  assert.equal(level.entities.filter(e => e.required).length, required, id);
  assert.ok(G >= minG && G <= maxG, id);
  const pairs = level.tiles.filter(t => t.movable).flatMap(t =>
    level.sockets.filter(s => Math.abs(s.r - t.r) + Math.abs(s.c - t.c) === 1));
  assert.equal(report.tested, duration * pairs.length, id);
  assert.equal(report.tested, clear.ticks + sum(Object.values(report.failures)), id);
  assert.deepEqual([...new Set(windows.map(w => w.stars))].sort(),
    id === 'C08' ? [1, 2, 3] : i >= 8 ? [2, 3] : [3], id);

  for (const [tier, minimum] of [[clear, minClear], [perfect, minPerfect]]) {
    const eligible = windows.filter(w => tier === clear || w.stars === 3);
    assert.equal(tier.W, new Set(eligible.map(w => JSON.stringify([w.from, w.to]))).size, id);
    assert.equal(tier.ticks, sum(eligible.map(w => w.end - w.start + 1)), id);
    // Every tier change here has at least one unavailable tick between windows.
    assert.equal(tier.longest, Math.max(...eligible.map(w => w.end - w.start + 1)), id);
    assert.ok(tier.longest >= minimum, id);
    assert.ok(simulate(level, [tier.witness]).stars >= (tier === clear ? 1 : 3), id);
    assert.equal(tier.D, tier.S + tier.T + tier.A + tier.C + tier.R, id);
    assert.ok(tier.D >= 0 && tier.D <= 100, id);
  }
  for (const { from, to, start, end, stars } of windows) {
    // Replay the complete interval against the answer-free runtime catalog.
    for (let tick = start; tick <= end; tick++) {
      const run = simulate(level, [{ from, to, tick }]);
      const saved = new Set(run.events.map(e => e.id));
      const count = stars === 3 ? cars : stars;
      assert.equal(run.status, 'SUCCESS', id);
      assert.equal(run.movesLeft, 0, id);
      assert.equal(run.stars, stars, id);
      assert.equal(saved.size, count, id);
      assert.equal(run.events.length, count, id);
      assert.ok(level.entities.every(e => !e.required || saved.has(e.id)), id);
      assert.equal(run.score, [0, 100, 250, 400][count], id);
    }
    for (const tick of [start - 1, end + 1]) {
      if (tick >= 1 && tick <= duration) assert.notEqual(simulate(level, [{ from, to, tick }]).stars, stars, id);
    }
  }
  const reordered = structuredClone(level);
  for (const key of ['tiles', 'entities', 'goals', 'sockets']) reordered[key].reverse();
  assert.equal(stateHash(simulate(reordered, [report.replay.command])), report.replay.hash, id);
}

// Waiting protects the first car on C04. Source entry, occupancy and
// departure reject the move without consuming the player's only action.
const wait = tick => ({ ...reports[3].replay.command, tick });
const early = simulate(levels[3], [wait(40)]);
assert.equal(early.movesLeft, 0);
assert.equal(early.losses[0].id, 'car1');
assert.equal(early.losses[0].reason, 'DISCONNECTED');
const retried = simulate(levels[3], [41, 42, 61, 62].map(wait));
assert.equal(retried.command.tick, 62);
assert.equal(retried.stars, 3);
const late = simulate(levels[3], [wait(115)]);
assert.equal(late.movesLeft, 1);
assert.equal(late.losses[0].id, 'car2');
assert.equal(late.stars, 0);

// Compare actual routes rather than tile decoration, absolute placement, or speed.
// Record one heading per traversed edge, ignoring waiting and actor IDs.
const routes = new Set();
const directions = new Set();
for (const level of levels) {
  const { command } = reports.find(r => r.levelId === level.levelId).replay;
  const { from, to, tick } = command;
  directions.add([to.r - from.r, to.c - from.c].join(','));
  const state = createState(level);
  const paths = state.actors.map(() => '');
  while (state.status === 'RUNNING') {
    const before = state.actors.map(a => a.r * level.cols + a.c);
    step(state, [command]);
    state.actors.forEach((a, i) => {
      if (before[i] !== a.r * level.cols + a.c) paths[i] += a.dir;
    });
  }
  const signature = paths.sort().join('/');
  assert.ok(!routes.has(signature), level.levelId + ' repeats ' + signature);
  routes.add(signature);

  if (level.levelId < 'C05') continue;
  assert.ok(paths.some(path => new Set(path).size > 1), level.levelId + ' needs a turn');
  // At the winning tick, another legal choice must consume the same single
  // move but yield fewer stars. A blocked or unreachable socket does not count.
  const alternatives = level.tiles.filter(t => t.movable).flatMap(tile =>
    level.sockets.map(socket => simulate(level, [{ tick, from: tile, to: socket }])));
  assert.ok(alternatives.some(run => run.movesLeft === 0 && run.stars < 3), level.levelId);
}
assert.equal(directions.size, 4, 'Vary the winning swipe direction across the chapter');

const fork = structuredClone(levels[5]);
fork.entities[1].priority = fork.entities[0].priority;
assert.equal(simulate(fork, [reports[5].replay.command]).status, 'FAILURE');

// A change to spacing alone can turn C07's safe crossing into a collision.
const crossing = structuredClone(levels[6]);
crossing.entities.find(e => e.id === 'car3').spawnTick = 33;
const crash = simulate(crossing, [reports[6].replay.command]);
assert.equal(crash.status, 'FAILURE');
assert.deepEqual(crash.losses.map(e => [e.id, e.reason, e.tick]),
  [['car2', 'COLLISION', 93], ['car3', 'COLLISION', 93]]);

assert.throws(() => validateFiles([paths[0], paths[0]]), /Duplicate/);
const base = JSON.parse(readFileSync(paths[0]));
for (const corrupt of [
  l => delete l.solution, l => l.goals[0].extra = true, l => l.durationTicks = Infinity,
  l => l.tiles[0].ports = ['E', 'E'], l => l.tiles[1].id = l.entities[0].id,
  l => l.entities[0].goalId = 'missing', l => l.solution.to.c = -1,
  l => l.terrain[2][2] = 'void', l => l.sockets.push(l.sockets[0]),
  l => l.entities[0].travelTicks = 0, l => l.objectives.minSafe = 2
]) {
  const invalid = structuredClone(base);
  corrupt(invalid);
  assert.throws(() => validateLevel(invalid), /Invalid level/);
}
assert.throws(() => solve({ ...base, revision: base.revision + 1 }), /golden/);
assert.throws(() => solve({ ...base, solution: { ...base.solution, tick: 61 } }), /golden/);
const impossible = structuredClone(base);
impossible.entities[0].travelTicks = 100;
assert.throws(() => solve(impossible), /no three-star/);
const automatic = structuredClone(base);
automatic.goals[0].cell.c = 1;
assert.throws(() => solve(automatic), /no-move/);

const boundary = structuredClone(base);
boundary.entities[0].dir = 'W';
assert.deepEqual(simulate(validateLevel(boundary)).losses[0],
  { id: base.entities[0].id, tick: base.entities[0].spawnTick + 20, r: 2, c: 0, reason: 'DISCONNECTED' });

const junction = structuredClone(base);
junction.tiles.find(t => t.r === 2 && t.c === 1).ports.push('S');
assert.throws(() => validateLevel(junction), /priority/);
junction.entities[0].priority = ['right', 'right', 'left'];
assert.throws(() => validateLevel(junction), /priority/);
junction.entities[0].priority = ['right', 'straight', 'left'];
assert.equal(simulate(validateLevel(junction), [junction.solution]).status, 'FAILURE');
junction.entities[0].priority = ['straight', 'right', 'left'];
assert.equal(simulate(validateLevel(junction), [junction.solution]).status, 'SUCCESS');

const optional = JSON.parse(readFileSync(paths[2]));
optional.entities[1].required = false;
optional.goals[1].required = false;
optional.objectives.minSafe = 1;
optional.hazards.push({ id: 'stop', kind: 'block', startTick: 1, params: optional.goals[1].cell });
const partial = simulate(validateLevel(optional), [optional.solution]);
assert.equal(partial.stars, 1);
assert.equal(partial.score, 100);
optional.goals[1].required = true;
assert.equal(simulate(optional, [optional.solution]).status, 'FAILURE');
console.log('Schema and golden replays passed:', reports.length, 'levels,',
  sum(reports.map(r => r.tested)), 'move/tick pairs,',
  sum(reports.map(r => r.windows.length)), 'star windows');
