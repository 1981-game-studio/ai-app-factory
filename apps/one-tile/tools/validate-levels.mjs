import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { simulate, stateHash } from '../app/src/main/assets/game/core.mjs';
import { validateLevel } from '../app/src/main/assets/game/schema.mjs';

import { difficulty, measure } from './difficulty.mjs';

const here = fileURLToPath(import.meta.url);
const fixtures = join(dirname(here), '../tests/fixtures');

export function solve(level) {
  validateLevel(level);
  const { levelId, revision, solution } = level;
  const idle = simulate(level);
  if (idle.status !== 'FAILURE') throw Error(levelId + ': no-move success');
  const windows = [];
  const failures = {};
  const wins = [];
  let G = 0;
  let tested = 0;
  for (const { r, c, movable } of level.tiles) {
    if (!movable) continue;
    for (const socket of level.sockets) {
      if (Math.abs(r - socket.r) + Math.abs(c - socket.c) !== 1) continue;
      const from = { r, c };
      const to = { r: socket.r, c: socket.c };
      let current;
      let legal = false;
      for (let tick = 1; tick <= level.durationTicks; tick++) {
        const { state: run, peak, prior } = measure(level, { tick, from, to });
        if (run.command) legal = true;
        tested++;
        if (!run.command || !run.stars) {
          const reason = !run.command ? 'REJECTED_OR_ENDED' : run.losses[0]?.reason ?? 'TIMEOUT';
          failures[reason] = (failures[reason] ?? 0) + 1;
          current = null;
          continue;
        }
        wins.push({ command: run.command, stars: run.stars, safe: run.events.length, peak, prior });
        if (current?.stars !== run.stars) {
          current = { from, to, start: tick, end: tick, stars: run.stars };
          windows.push(current);
        }
        current.end = tick;
      }
      if (legal) G++;
    }
  }
  if (!windows.some(w => w.stars === 3)) throw Error(levelId + ': no three-star solution');
  const golden = simulate(level, [solution]);
  const hash = stateHash(golden);
  if (!golden.command || golden.events.length !== solution.expectedSafe ||
      golden.stars !== solution.expectedStars || hash !== solution.stateHash) {
    throw Error(levelId + ': golden replay mismatch at revision ' + revision);
  }
  return { levelId, revision, tested, idle: idle.losses, failures, windows,
    difficulty: { G, clear: difficulty(level, G, wins, false), perfect: difficulty(level, G, wins, true) },
    replay: { score: golden.score, stars: golden.stars, seed: level.seed, command: golden.command, events: golden.events, hash } };
}

export function validateFiles(paths) {
  const seen = new Set();
  return paths.map(path => {
    const level = JSON.parse(readFileSync(path, 'utf8'));
    if (seen.has(level.levelId)) throw Error('Duplicate level ' + level.levelId);
    seen.add(level.levelId);
    return solve(level);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === here) {
  const args = process.argv.slice(2);
  const paths = args.length ? args : readdirSync(fixtures).filter(f => /^C\d+\.json$/.test(f))
    .sort().map(f => join(fixtures, f));
  if (!paths.length) throw Error('No fixtures');
  for (const report of validateFiles(paths)) console.log(JSON.stringify(report));
}
