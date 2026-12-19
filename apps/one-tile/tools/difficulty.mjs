// LEVELING-SPEC §7. Keep authoring measurements out of the playable bundle.
import { createState, step, TICK_MS } from '../app/src/main/assets/game/core.mjs';

export function measure(level, command) {
  const state = createState(level);
  let peak = 0;
  const crossed = new Set();
  while (state.status === 'RUNNING') {
    const tick = state.tick + 1;
    let active = 0;
    for (const a of state.actors) {
      if (a.status !== 'ACTIVE' && a.spawnTick !== tick) continue;
      active++;
      if (tick <= command.tick && a.r === command.from.r && a.c === command.from.c) {
        crossed.add(a.id);
      }
    }
    peak = Math.max(peak, active + level.hazards.filter(h => h.startTick <= tick).length);
    step(state, tick === command.tick ? [command] : []);
  }
  const prior = state.actors.filter(a => crossed.has(a.id) && a.status === 'SAFE');
  return { state, peak, prior };
}

export function difficulty(level, G, wins, perfect) {
  const runs = perfect ? wins.filter(w => w.stars === 3) : wins;
  const moves = new Map();
  let longest = 0;
  let witness;
  // Solver visits each move in increasing tick order. Merge adjacent successes
  // even across star changes for the minimum-clear objective.
  for (const { command } of runs) {
    const { from, to, tick } = command;
    const key = [from.r, from.c, to.r, to.c].join(',');
    const last = moves.get(key);
    const start = last?.tick === tick - 1 ? last.start : tick;
    moves.set(key, { start, tick });
    if (tick - start + 1 > longest) {
      longest = tick - start + 1;
      witness = { from, to, tick: Math.floor((tick + start) / 2) };
    }
  }
  const W = moves.size;
  const K = runs.reduce((k, run) => Math.min(k, run.peak), Infinity);
  const required = level.entities.filter(a => a.required).length;
  const count = Math.max(required, perfect ? level.objectives.star3Safe : level.objectives.minSafe);
  const source = runs.every(run => run.prior.some(a => a.required) ||
    run.safe - run.prior.length < count);
  // City rules: connection, source protection, optional rescue for perfection.
  const groups = 1 + Number(source) + Number(perfect && count > level.objectives.minSafe);
  const ms = longest * TICK_MS;
  const S = Math.min(25, 3 * (G - 1) + 2 * (G - W));
  const T = ms >= 3000 ? 0 : ms >= 2000 ? 8 : ms >= 1500 ? 15 : ms >= 1000 ? 22 : ms >= 750 ? 26 : 30;
  const A = Math.min(20, 5 * Math.max(0, K - 1));
  const C = Math.min(15, 5 * (count - 1) + (source ? 5 : 0));
  const R = Math.min(10, 5 * (groups - 1));
  return { W, ticks: runs.length, longest, witness, K, S, T, A, C, R, D: S + T + A + C + R };
}
