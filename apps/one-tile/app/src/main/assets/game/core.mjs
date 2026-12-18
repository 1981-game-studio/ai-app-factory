export const TICK_MS = 50;
const directions = ['N', 'E', 'S', 'W'];
const turns = { straight: 0, right: 1, left: 3 };
const defaultPriority = ['straight', 'right', 'left'];
const offsets = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const same = (a, b) => a.r === b.r && a.c === b.c;
const cell = ({ r, c }) => ({ r, c });
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const tileAt = (tiles, pos) => tiles.find(t => same(t, pos));

export function initialState() {
  return { tick: 0, movesLeft: 1 };
}

// The caller keeps the validated level immutable. Each run owns its tile positions.
export function createState(level) {
  return {
    ...initialState(), level, status: 'RUNNING', command: null,
    tiles: level.tiles.map(t => ({ ...t })).sort(byId),
    actors: level.entities.map(e => ({
      ...e, ...cell(e.start), status: 'WAITING', progressTicks: 0
    })).sort(byId),
    events: [], losses: [], score: 0, stars: 0
  };
}

export function destination(tiles, actor) {
  const tile = tileAt(tiles, actor);
  const forward = directions.indexOf(actor.dir);
  for (const turn of actor.priority ?? defaultPriority) {
    const i = (forward + turns[turn]) % 4;
    if (tile?.ports.includes(directions[i])) {
      return { r: actor.r + offsets[i][0], c: actor.c + offsets[i][1], dir: directions[i] };
    }
  }
  return null;
}

function validCell(level, pos) {
  return Number.isInteger(pos?.r) && Number.isInteger(pos.c) &&
    pos.r >= 0 && pos.r < level.rows && pos.c >= 0 && pos.c < level.cols;
}

function commit(state, commands, occupied) {
  if (!state.movesLeft) return;
  const { level, tiles, tick } = state;
  for (const command of commands) {
    if (command?.tick !== tick) continue;
    const { from, to } = command;
    if (!validCell(level, from) || !validCell(level, to)) continue;
    if (Math.abs(from.r - to.r) + Math.abs(from.c - to.c) !== 1) continue;
    const tile = tileAt(tiles, from);
    if (!tile?.movable || tileAt(tiles, to)) continue;
    if (!level.sockets.some(s => same(s, to) && s.allowedKinds.includes(tile.kind))) continue;
    if (occupied.some(p => same(p, from) || same(p, to))) continue;
    Object.assign(tile, cell(to));
    state.command = { tick, from: cell(from), to: cell(to) };
    state.movesLeft = 0;
    return;
  }
}

function intent(tiles, actor) {
  if (!tileAt(tiles, actor)) return { actor, to: actor, error: 'DISCONNECTED' };
  if (actor.progressTicks < actor.travelTicks) return { actor, to: actor };
  const to = destination(tiles, actor);
  if (!to) return { actor, to: actor, error: 'DEAD_END' };
  const opposite = directions[(directions.indexOf(to.dir) + 2) % 4];
  const connected = tileAt(tiles, to)?.ports.includes(opposite);
  return { actor, to, error: connected ? null : 'DISCONNECTED' };
}

function resolve(state, intents) {
  const { level, tick } = state;
  // Inspect every pair before writing positions, including stationary occupants.
  for (let i = 0; i < intents.length; i++) {
    const a = intents[i];
    for (const b of intents.slice(i + 1)) {
      if (same(a.actor, b.actor) || same(a.to, b.to) ||
          (same(a.actor, b.to) && same(b.actor, a.to))) {
        a.error = b.error = 'COLLISION';
      }
    }
  }
  for (const { actor, to, error } of intents) {
    const blocked = level.hazards.some(h => h.startTick <= tick && same(h.params, to));
    if (error || blocked) {
      actor.status = 'LOST';
      state.losses.push({ id: actor.id, tick, ...cell(validCell(level, to) ? to : actor), reason: error || 'HAZARD' });
      continue;
    }
    if (actor !== to) Object.assign(actor, to, { progressTicks: 0 });
    if (state.command && same(actor, state.command.to)) actor.crossedBridge = true;
    const goal = level.goals.find(g => g.id === actor.goalId);
    if (same(actor, goal.cell)) {
      actor.status = 'SAFE';
      state.events.push({ id: actor.id, goalId: goal.id, tick });
    }
  }
}

function evaluate(state) {
  const { level, actors, events, tick } = state;
  const { minSafe, star2Safe, star3Safe, star3Chain } = level.objectives;
  const n = events.length;
  state.score = 100 * n + 50 * Math.max(0, n - 1);
  const live = actors.filter(a => a.status === 'ACTIVE' || a.status === 'WAITING');
  const requiredLost = actors.some(a => a.required && a.status === 'LOST');
  const impossibleGoal = level.goals.some(g => g.required &&
    !actors.some(a => a.goalId === g.id && a.status !== 'LOST'));
  if (requiredLost || impossibleGoal || n + live.length < minSafe) {
    state.status = 'FAILURE';
    return;
  }
  if (live.length && tick < level.durationTicks) return;
  if (n < minSafe || live.some(a => a.required) ||
      level.goals.some(g => g.required && !events.some(e => e.goalId === g.id))) {
    state.status = 'FAILURE';
    return;
  }
  state.status = 'SUCCESS';
  const chain = actors.filter(a => a.status === 'SAFE' && a.crossedBridge).length;
  state.stars = n >= star3Safe && chain >= star3Chain ? 3 : n >= star2Safe ? 2 : 1;
}

export function step(state, commands = []) {
  if (state.status !== 'RUNNING') return state;
  state.tick++;
  const active = [];
  const occupied = [];
  for (const actor of state.actors) {
    if (actor.spawnTick === state.tick) actor.status = 'ACTIVE';
    if (actor.status !== 'ACTIVE') continue;
    active.push(actor);
    occupied.push(actor);
    if (actor.spawnTick < state.tick) actor.progressTicks++;
    if (actor.progressTicks === actor.travelTicks) {
      const next = destination(state.tiles, actor);
      if (next) occupied.push(next);
    }
  }
  commit(state, commands, occupied);
  resolve(state, active.map(a => intent(state.tiles, a)));
  evaluate(state);
  return state;
}

export function simulate(level, commands = []) {
  const state = createState(level);
  while (state.status === 'RUNNING' && state.tick < level.durationTicks) step(state, commands);
  return state;
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
}

// Non-security replay checksum. Solution metadata is deliberately excluded.
export function stateHash(state) {
  const { level, tiles, ...run } = state;
  const snapshot = {
    ...run, levelId: level.levelId, revision: level.revision, seed: level.seed,
    tiles: tiles.map(t => ({ ...t, ports: [...t.ports].sort() }))
      .sort((a, b) => a.r - b.r || a.c - b.c),
    hazards: [...level.hazards].sort(byId)
  };
  let hash = 2166136261;
  for (const ch of JSON.stringify(canonical(snapshot))) {
    hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
