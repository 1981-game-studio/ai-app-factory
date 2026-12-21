// R1 tile movement only. No UI, clock, vehicle simulation or persistence.
const MODES = ['individual', 'simultaneous', 'chain'];
const DIRECTIONS = Object.freeze({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] });
const identifier = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,48}$/.test(v);
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const cellKey = (x, y) => `${x},${y}`;
const compareId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const keys = (v, allowed) => record(v) && Object.keys(v).every(k => allowed.includes(k));
const inside = (level, x, y) => int(x, 0, level.width - 1) && int(y, 0, level.height - 1);
const requireValid = (condition, message) => { if (!condition) throw new TypeError(message); };

export function validateRebootLevel(raw) {
  requireValid(keys(raw, ['schema', 'levelId', 'revision', 'width', 'height', 'maxMoves', 'modes', 'tiles']), 'invalid level fields');
  requireValid(raw.schema === 1 && identifier(raw.levelId) && int(raw.revision, 1, 1000000), 'invalid level identity');
  requireValid(int(raw.width, 1, 32) && int(raw.height, 1, 32) && int(raw.maxMoves, 1, 100), 'invalid dimensions or move budget');
  requireValid(Array.isArray(raw.modes) && raw.modes.length > 0 && raw.modes.length <= MODES.length &&
    Array.from(raw.modes).every(m => MODES.includes(m)) && new Set(raw.modes).size === raw.modes.length, 'invalid modes');
  requireValid(Array.isArray(raw.tiles) && raw.tiles.length > 0 && raw.tiles.length <= raw.width * raw.height, 'invalid tiles');
  const ids = new Set(), cells = new Set();
  const tiles = Array.from(raw.tiles, t => {
    requireValid(keys(t, ['id', 'x', 'y', 'fixed', 'group']) && identifier(t.id) &&
      inside(raw, t.x, t.y) && typeof t.fixed === 'boolean' &&
      (t.group === null || identifier(t.group)) && !(t.fixed && t.group !== null), 'invalid tile');
    const cell = cellKey(t.x, t.y);
    requireValid(!ids.has(t.id) && !cells.has(cell), 'duplicate tile or position');
    ids.add(t.id); cells.add(cell);
    return Object.freeze({ id: t.id, x: t.x, y: t.y, fixed: t.fixed, group: t.group });
  }).sort(compareId);
  // Group identity is explicit and its initial cells must be orthogonally connected.
  const groups = new Map();
  for (const t of tiles) if (t.group !== null) {
    if (!groups.has(t.group)) groups.set(t.group, []);
    groups.get(t.group).push(t);
  }
  for (const members of groups.values()) {
    const remaining = new Set(members.map(t => cellKey(t.x, t.y)));
    const queue = [members[0]];
    remaining.delete(cellKey(queue[0].x, queue[0].y));
    for (let i = 0; i < queue.length; i++) {
      const { x, y } = queue[i];
      for (const [dx, dy] of Object.values(DIRECTIONS)) {
        if (remaining.delete(cellKey(x + dx, y + dy))) queue.push({ x: x + dx, y: y + dy });
      }
    }
    requireValid(remaining.size === 0, 'disconnected group');
  }
  return Object.freeze({ schema: 1, levelId: raw.levelId, revision: raw.revision, width: raw.width,
    height: raw.height, maxMoves: raw.maxMoves, modes: Object.freeze([...raw.modes].sort()), tiles: Object.freeze(tiles) });
}

// States returned by the engine are immutable; only these states are accepted.
const states = new WeakSet();
function makeState(level, tiles, history) {
  const state = Object.freeze({ level, tiles: Object.freeze(tiles), history: Object.freeze(history),
    turn: history.length, movesLeft: level.maxMoves - history.length });
  states.add(state);
  return state;
}
export function createRebootState(raw) {
  const level = validateRebootLevel(raw);
  return makeState(level, level.tiles, []);
}
const checkState = state => requireValid(states.has(state), 'invalid engine state');
const failure = reason => Object.freeze({ ok: false, reason });
export function previewRebootMove(state, command) {
  checkState(state);
  if (!keys(command, ['turn', 'tileId', 'mode', 'direction']) || !identifier(command.tileId) ||
      !MODES.includes(command.mode) || typeof command.direction !== 'string' ||
      !Object.hasOwn(DIRECTIONS, command.direction) || !int(command.turn, 0, 100)) return failure('invalid-command');
  if (command.turn !== state.turn) return failure('stale-turn');
  if (state.movesLeft === 0) return failure('budget-exhausted');
  if (!state.level.modes.includes(command.mode)) return failure('mode-disabled');
  const selected = state.tiles.find(t => t.id === command.tileId);
  if (!selected || selected.fixed) return failure('tile-unavailable');
  const [dx, dy] = DIRECTIONS[command.direction];
  const occupied = new Map(state.tiles.map(t => [cellKey(t.x, t.y), t]));
  let moving = [selected];
  if (command.mode === 'simultaneous' && selected.group !== null) {
    moving = state.tiles.filter(t => t.group === selected.group);
  } else if (command.mode === 'chain') {
    let current = selected;
    while (true) {
      const x = current.x + dx, y = current.y + dy;
      if (!inside(state.level, x, y)) return failure('boundary');
      const next = occupied.get(cellKey(x, y));
      if (!next) break;
      if (next.fixed) return failure('blocked');
      moving.push(next);
      current = next;
    }
  }
  // In mixed-mode levels group bonds belong to simultaneous mode only.
  const movingIds = new Set(moving.map(t => t.id));
  const moves = [];
  for (const tile of moving.sort(compareId)) {
    const x = tile.x + dx, y = tile.y + dy;
    if (!inside(state.level, x, y)) return failure('boundary');
    const blocker = occupied.get(cellKey(x, y));
    if (blocker && !movingIds.has(blocker.id)) return failure('blocked');
    moves.push(Object.freeze({ id: tile.id, fromX: tile.x, fromY: tile.y, x, y }));
  }
  return Object.freeze({ ok: true, moves: Object.freeze(moves) });
}

export function applyRebootMove(state, command) {
  const preview = previewRebootMove(state, command);
  if (!preview.ok) return Object.freeze({ ...preview, state });
  const dest = new Map(preview.moves.map(m => [m.id, m]));
  const tiles = state.tiles.map(t => {
    const m = dest.get(t.id);
    return m ? Object.freeze({ ...t, x: m.x, y: m.y }) : t;
  });
  const accepted = Object.freeze({ turn: command.turn, tileId: command.tileId, mode: command.mode, direction: command.direction });
  return Object.freeze({ ...preview, state: makeState(state.level, tiles, [...state.history, accepted]) });
}

export function rebootReplayHash(state) {
  checkState(state);
  // Canonical validated property order, tile ID ordering and accepted commands only.
  const value = JSON.stringify([state.level, state.tiles, state.history]);
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
}
export function replayReboot(raw, commands) {
  requireValid(Array.isArray(commands) && commands.length <= 100, 'invalid replay');
  let state = createRebootState(raw);
  for (const command of commands) {
    const result = applyRebootMove(state, command);
    if (!result.ok) throw new TypeError('invalid replay command: ' + result.reason);
    state = result.state;
  }
  return state;
}
