// Schema 1 accepts only the listed keys, including in nested records. Dynamic
// legality, arrival times, the replay hash and solvability belong to the solver.
const directions = ['N', 'E', 'S', 'W'];

function check(valid, path) {
  if (!valid) throw new TypeError(`Invalid level at ${path}`);
}

function record(value, keys, path) {
  check(value !== null && typeof value === 'object' && !Array.isArray(value), path);
  const fields = keys.split(' ');
  for (const key of fields) check(Object.hasOwn(value, key), `${path}.${key}`);
  for (const key of Object.keys(value)) check(fields.includes(key), `${path}.${key}`);
}

function integer(value, min, max, path) {
  check(Number.isInteger(value) && value >= min && value <= max, path);
}

function list(value, min, max, path) {
  check(Array.isArray(value), path);
  integer(value.length, min, max, path);
  return value.entries();
}

function identifier(id, path) {
  check(typeof id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id), path);
}

function claim(set, key, path) {
  check(!set.has(key), `${path} (duplicate)`);
  set.add(key);
}

export function validateLevel(level) {
  record(level, 'schemaVersion levelId revision seed rows cols durationTicks previewMs terrain tiles sockets entities goals hazards objectives solution', 'level');
  const { rows, cols, durationTicks, terrain, entities, objectives, solution } = level;
  check(level.schemaVersion === 1, 'schemaVersion');
  identifier(level.levelId, 'levelId');
  integer(level.revision, 1, Number.MAX_SAFE_INTEGER, 'revision');
  integer(level.seed, 0, 0xffffffff, 'seed');
  integer(rows, 4, 6, 'rows');
  integer(cols, 4, 6, 'cols');
  integer(durationTicks, 240, 360, 'durationTicks');
  integer(level.previewMs, 0, 1500, 'previewMs');
  for (const [r, row] of list(terrain, rows, rows, 'terrain')) {
    for (const [c, type] of list(row, cols, cols, `terrain[${r}]`)) {
      check(['land', 'water', 'void'].includes(type), `terrain[${r}][${c}]`);
    }
  }

  const area = rows * cols;
  const ids = new Set();
  function indexed(items, name, keys, min = 1) {
    for (const [i, item] of list(items, min, area, name)) {
      const path = `${name}[${i}]`;
      const priority = name === 'entities' && item && Object.hasOwn(item, 'priority');
      record(item, `id ${keys}${priority ? ' priority' : ''}`, path);
      identifier(item.id, path + '.id');
      claim(ids, item.id, path + '.id');
    }
    return items;
  }

  function position({ r, c }, path) {
    integer(r, 0, rows - 1, path + '.r');
    integer(c, 0, cols - 1, path + '.c');
    check(terrain[r][c] !== 'void', path);
    return r * cols + c;
  }

  function cell(value, path) {
    record(value, 'r c', path);
    return position(value, path);
  }

  const roads = new Map();
  const sockets = new Set();
  for (const tile of indexed(level.tiles, 'tiles', 'r c kind ports movable')) {
    const key = position(tile, tile.id);
    check(!roads.has(key), tile.id + ' (duplicate tile)');
    check(tile.kind === 'road', tile.id + '.kind');
    check(typeof tile.movable === 'boolean', tile.id + '.movable');
    const ports = new Set();
    for (const [, dir] of list(tile.ports, 2, 4, tile.id + '.ports')) {
      check(directions.includes(dir), tile.id + '.ports');
      claim(ports, dir, tile.id + '.ports');
    }
    roads.set(key, tile);
  }
  for (const [i, socket] of list(level.sockets, 1, area, 'sockets')) {
    const path = `sockets[${i}]`;
    record(socket, 'r c allowedKinds', path);
    const key = position(socket, path);
    check(!roads.has(key), path);
    claim(sockets, key, path);
    list(socket.allowedKinds, 1, 1, path + '.allowedKinds');
    check(socket.allowedKinds[0] === 'road', path + '.allowedKinds');
  }

  const endpoints = new Set();
  const goals = new Set();
  for (const goal of indexed(level.goals, 'goals', 'kind cell required')) {
    check(goal.kind === 'exit', goal.id + '.kind');
    check(typeof goal.required === 'boolean', goal.id + '.required');
    const key = cell(goal.cell, goal.id + '.cell');
    check(roads.has(key), goal.id + '.cell');
    claim(endpoints, key, goal.id + '.cell');
    goals.add(goal.id);
  }
  for (const car of indexed(entities, 'entities', 'kind spawnTick start dir travelTicks goalId required')) {
    if (Object.hasOwn(car, 'priority')) {
      const turns = new Set();
      for (const [, turn] of list(car.priority, 3, 3, car.id + '.priority')) {
        check(['straight', 'right', 'left'].includes(turn), car.id + '.priority');
        claim(turns, turn, car.id + '.priority');
      }
    } else {
      check(level.tiles.every(t => t.ports.length === 2), car.id + '.priority');
    }
    check(car.kind === 'car', car.id + '.kind');
    check(typeof car.required === 'boolean', car.id + '.required');
    integer(car.spawnTick, 1, durationTicks, car.id + '.spawnTick');
    integer(car.travelTicks, 1, durationTicks, car.id + '.travelTicks');
    check(goals.has(car.goalId), car.id + '.goalId');
    const key = cell(car.start, car.id + '.start');
    claim(endpoints, key, car.id + '.start');
    check(roads.has(key), car.id + '.start');
    check(roads.get(key).ports.includes(car.dir), car.id + '.dir');
  }
  const blocks = new Set();
  for (const hazard of indexed(level.hazards, 'hazards', 'kind startTick params', 0)) {
    check(hazard.kind === 'block', hazard.id + '.kind');
    integer(hazard.startTick, 1, durationTicks, hazard.id + '.startTick');
    claim(blocks, cell(hazard.params, hazard.id + '.params'), hazard.id + '.params');
  }

  record(objectives, 'minSafe star2Safe star3Safe star3Chain', 'objectives');
  const { minSafe, star2Safe, star3Safe, star3Chain } = objectives;
  integer(minSafe, 1, entities.length, 'minSafe');
  integer(star2Safe, minSafe, entities.length, 'star2Safe');
  integer(star3Safe, star2Safe, entities.length, 'star3Safe');
  integer(star3Chain, 0, entities.length, 'star3Chain');

  record(solution, 'from to tick expectedSafe expectedStars stateHash', 'solution');
  const { from, to, expectedSafe, expectedStars, stateHash } = solution;
  check(roads.get(cell(from, 'solution.from'))?.movable, 'solution.from');
  check(sockets.has(cell(to, 'solution.to')), 'solution.to');
  check(Math.abs(from.r - to.r) + Math.abs(from.c - to.c) === 1, 'solution adjacency');
  integer(solution.tick, 1, durationTicks, 'solution.tick');
  integer(expectedSafe, minSafe, entities.length, 'solution.expectedSafe');
  integer(expectedStars, 1, 3, 'solution.expectedStars');
  check(typeof stateHash === 'string' && /^[0-9a-f]{8}$/.test(stateHash), 'solution.stateHash');
  return level;
}
