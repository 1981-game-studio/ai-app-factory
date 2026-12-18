import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { solve, validateFiles } from '../tools/validate-levels.mjs';
import { validateLevel } from '../app/src/main/assets/game/schema.mjs';
import { simulate, stateHash } from '../app/src/main/assets/game/core.mjs';

const paths = ['C01', 'C02', 'C03'].map(id => 'tests/fixtures/' + id + '.json');
const reports = validateFiles(paths);
for (const [i, report] of reports.entries()) {
  assert.equal(report.levelId, 'C0' + (i + 1));
  assert.equal(report.tested, 240);
  assert.ok(report.windows.some(w => w.stars === 3 && w.end - w.start + 1 >= 15));
  assert.deepEqual(report.replay.events.map(e => [e.id, e.tick]),
    i === 2 ? [['car1', 61], ['car2', 111]] : [['car1', 61]]);
  const level = JSON.parse(readFileSync(paths[i]));
  for (const key of ['tiles', 'entities', 'goals']) level[key].reverse();
  assert.equal(stateHash(simulate(level, [report.replay.command])), report.replay.hash);
}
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
assert.throws(() => solve({ ...base, revision: 2 }), /golden/);
assert.throws(() => solve({ ...base, solution: { ...base.solution, tick: 41 } }), /golden/);
const impossible = structuredClone(base);
impossible.entities[0].travelTicks = 100;
assert.throws(() => solve(impossible), /no three-star/);
const automatic = structuredClone(base);
automatic.goals[0].cell.c = 1;
assert.throws(() => solve(automatic), /no-move/);

const boundary = structuredClone(base);
boundary.entities[0].dir = 'W';
assert.deepEqual(simulate(validateLevel(boundary)).losses[0],
  { id: 'car1', tick: 21, r: 2, c: 0, reason: 'DISCONNECTED' });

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
optional.hazards.push({ id: 'stop', kind: 'block', startTick: 111, params: { r: 2, c: 3 } });
const partial = simulate(validateLevel(optional), [optional.solution]);
assert.equal(partial.stars, 1);
assert.equal(partial.score, 100);
optional.goals[1].required = true;
assert.equal(simulate(optional, [optional.solution]).status, 'FAILURE');
console.log('Schema, exhaustive timing windows and golden replays passed');
