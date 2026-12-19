import { destination } from './core.mjs';

// Geometry uses 100 drawing units per cell. World landmarks are anchored at
// cell centers; only the actor and drag overlays interpolate between them.
const ink = '#113e40';
const cream = '#fff6de';
const ports = { N: [0, -50], E: [50, 0], S: [0, 50], W: [-50, 0] };
const same = (a, b) => a.r === b.r && a.c === b.c;
const scenery = new WeakMap();

function box(ctx, x, y, w, h, radius, fill) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, color, width, ...points) {
  ctx.beginPath();
  for (const point of points) ctx.lineTo(...point);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function at(ctx, { r, c }, paint) {
  ctx.save();
  ctx.translate((c + 0.5) * 100, (r + 0.5) * 100);
  paint();
  ctx.restore();
}

function tree(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  box(ctx, -14, -6, 36, 14, 7, '#82bb56');
  box(ctx, -5, -20, 10, 20, 4, '#99552f');
  box(ctx, -19, -55, 38, 42, 19, '#177657');
  box(ctx, -19, -57, 34, 36, 17, '#28a666');
  box(ctx, -14, -54, 21, 15, 7, '#66ce70');
  ctx.restore();
}

function house(ctx, roof) {
  box(ctx, -27, 13, 68, 22, 10, '#87bd59');
  box(ctx, -29, -11, 58, 40, 6, '#c68250');
  box(ctx, -29, -15, 58, 39, 4, cream);
  box(ctx, -19, 6, 14, 21, 3, '#995333');
  box(ctx, 5, 6, 15, 12, 3, '#459ba5');
  box(ctx, 7, 7, 11, 4, 2, '#8ae1ec');
  box(ctx, 13, -37, 11, 16, 2, '#995333');
  box(ctx, -35, -25, 70, 27, 6, '#983f31');
  box(ctx, -35, -28, 70, 24, 6, roof);
  box(ctx, -30, -26, 60, 5, 2, '#ffffff60');
  for (let x = -25; x < 30; x += 13) box(ctx, x, -18, 4, 14, 2, '#6e1f1926');
}

function ground(ctx, level) {
  ctx.fillStyle = '#76aa52';
  ctx.fillRect(0, 0, level.cols * 100, level.rows * 100);
  level.terrain.forEach((row, r) => row.forEach((type, c) => at(ctx, { r, c }, () => {
    if (type === 'water') {
      box(ctx, -50, -50, 100, 100, 10, '#258fa2');
      box(ctx, -49, -43, 98, 93, 9, '#55d6e4');
      for (const [x, y] of [[-30, -23], [3, -14], [-10, 13], [14, 20]]) {
        box(ctx, x, y, 18, 4, 2, '#b9fcf6');
      }
      return;
    }
    box(ctx, -49, -49, 98, 94, 9, '#d2ec87');
    box(ctx, -49, -45, 98, 90, 9, (r + c) % 2 ? '#b3de73' : '#a9d96b');
    for (const [x, y] of [[-39, -32], [19, 28]]) {
      line(ctx, '#86bf57', 4, [x, y], [x + 4, y + 6], [x + 10, y - 2]);
    }
    if (level.tiles.some(t => same(t, { r, c })) || level.sockets.some(s => same(s, { r, c }))) return;
    const variant = (r * 5 + c * 3 + level.seed) % 7;
    if (variant === 0 || variant === 4) house(ctx, variant ? '#ff6949' : '#ffa336');
    else if (variant === 2) {
      for (const [x, y] of [[-18, 10], [6, 21], [17, -7]]) {
        box(ctx, x, y, 12, 12, 6, cream);
        box(ctx, x + 3, y + 3, 6, 6, 3, '#ffae22');
      }
    } else {
      tree(ctx, variant % 2 ? -13 : 9, 20, 1.08);
      if (variant % 2) tree(ctx, 17, 32, 0.73);
    }
  })));
}

function road(ctx, tile) {
  const paths = tile.ports.map(p => ports[p]);
  ctx.lineJoin = 'round';
  for (const [width, color] of [[65, '#fff0bc'], [56, '#405562'], [4, '#fff2c6']]) {
    if (width === 4) ctx.setLineDash([12, 13]);
    for (const end of paths.slice(1)) line(ctx, color, width, paths[0], [0, 0], end);
  }
  ctx.setLineDash([]);
  // Junction dots mark all connected arms, independent of port ordering.
  if (paths.length > 2) {
    for (const [x, y] of paths) box(ctx, x * 0.68 - 4, y * 0.68 - 4, 8, 8, 4, cream);
  }
}

// Only redraw the static miniature when the level or backing size changes.
function background(canvas, level) {
  let layer = scenery.get(canvas);
  if (layer?.level !== level || layer.image.width !== canvas.width || layer.image.height !== canvas.height) {
    const image = canvas.ownerDocument.createElement('canvas');
    image.width = canvas.width;
    image.height = canvas.height;
    const ctx = image.getContext('2d');
    ctx.scale(canvas.width / (100 * level.cols), canvas.height / (100 * level.rows));
    ground(ctx, level);
    for (const tile of level.tiles) {
      if (!tile.movable) at(ctx, tile, () => road(ctx, tile));
    }
    layer = { image, level };
    scenery.set(canvas, layer);
  }
  return layer.image;
}

function bridge(ctx, tile, selected, invalid, sockets = []) {
  const edge = invalid ? '#ae2920' : selected ? ink : '#bc591a';
  box(ctx, -49, -50, 98, 100, 13, edge);
  box(ctx, -44, -46, 88, 88, 9, selected ? '#ffe464' : '#ffad31');
  road(ctx, tile);
  for (const x of [-36, 30]) {
    for (const y of [-41, 34]) box(ctx, x, y, 6, 6, 3, '#9f571a');
  }
  for (const socket of sockets) {
    ctx.save();
    ctx.rotate(Math.atan2(socket.c - tile.c, tile.r - socket.r));
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [width, color] of [[16, ink], [9, '#ffda55']]) {
      if (sockets.length === 1) line(ctx, color, width, [0, 17], [0, -20]);
      line(ctx, color, width, [-15, -7], [0, -22], [15, -7]);
    }
    ctx.restore();
  }
}

function badge(ctx, order, x, y, optional) {
  if (optional) {
    box(ctx, x + 12, y - 15, 22, 30, 5, ink);
    line(ctx, cream, 4, [17 + x, y], [29 + x, y]);
    line(ctx, cream, 4, [23 + x, y - 6], [23 + x, y + 6]);
  }
  box(ctx, x - 15, y - 15, 30, 30, 15, cream);
  box(ctx, x - 12, y - 12, 24, 24, 12, ink);
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'white';
  ctx.fillText(order, x, y + 7);
}

function flag(ctx, safe, order, optional) {
  box(ctx, -17, -43, 5, 55, 2, ink);
  box(ctx, -14, -43, 36, 28, 2, cream);
  for (let i = 0; i < 4; i++) {
    for (let j = i % 2; j < 3; j += 2) {
      box(ctx, -14 + i * 9, -43 + j * 9, 9, 9, 0, ink);
    }
  }
  if (safe) {
    box(ctx, -20, -14, 40, 40, 20, '#007452');
    line(ctx, 'white', 6, [-11, 4], [-3, 13], [12, -2]);
  } else if (order) badge(ctx, order, 6, 7, optional);
}

// Round only the last/first 0.32 cell at a turn. The quadratic's tangent
// steers the body while the simulation retains its exact grid occupancy.
function pose(tiles, actor, next, progress) {
  const dir = next?.dir ?? actor.dir;
  const [dx, dy] = ports[dir];
  const straight = {
    r: actor.r + progress * dy / 50, c: actor.c + progress * dx / 50,
    angle: Math.atan2(dy, dx)
  };
  if (!next || actor.status !== 'ACTIVE') return straight;
  const radius = 0.32;
  const entering = progress > 1 - radius;
  if (!entering && progress >= radius) return straight;
  const corner = entering ? next : actor;
  const before = entering ? dir : actor.dir;
  const after = entering ? destination(tiles, { ...actor, ...next })?.dir : dir;
  if (!after || before === after) return straight;
  const [x, y] = ports[before];
  const [u, v] = ports[after];
  const t = 0.5 + (progress - Number(entering)) / (2 * radius);
  const a = 1 - t;
  return {
    c: corner.c + radius * (u * t * t - x * a * a) / 50,
    r: corner.r + radius * (v * t * t - y * a * a) / 50,
    angle: Math.atan2(y * a + v * t, x * a + u * t)
  };
}

function sparks(ctx, age, count) {
  if (age < 0 || age >= 10) return;
  ctx.save();
  const t = age / 10;
  ctx.globalAlpha = 1 - t * t;
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate(2 * Math.PI * i / count + 0.15);
    const r = 23 + (i % 2 ? 28 : 44) * t;
    line(ctx, i % 2 ? cream : '#ffce32', 5, [r, 0], [r + 12 * (1 - t), 0]);
    ctx.restore();
  }
  ctx.restore();
}

function car(ctx, actor, angle, order, moving) {
  ctx.save();
  if (actor.status === 'WAITING' && actor.spawnTick > 1) ctx.globalAlpha = 0.68;
  ctx.rotate(angle);
  if (moving) {
    const streak = Math.min(25, 340 / actor.travelTicks);
    for (const y of [-12, 10]) line(ctx, '#fff6deaa', 3, [-34 - streak, y], [-36, y]);
  }
  box(ctx, -34, -17, 70, 43, 14, '#16293799');
  for (const x of [-24, 12]) {
    box(ctx, x, -23, 13, 46, 4, '#172f36');
  }
  box(ctx, -34, -19, 68, 38, 11, order === 3 ? '#753399' : order === 2 ? '#2361bb' : '#bd3522');
  box(ctx, -34, -21, 68, 34, 11, order === 3 ? '#c38aff' : order === 2 ? '#5daaff' : '#ff6040');
  box(ctx, -24, -19, 40, 30, 7, '#193848');
  box(ctx, -17, -19, 22, 30, 5, cream);
  box(ctx, 8, -14, 5, 14, 2, '#6ac6d3');
  for (const y of [-16, 2]) box(ctx, 27, y, 6, 9, 3, '#fff4ae');
  line(ctx, ink, 9, [39, -10], [48, 0], [39, 10]);
  line(ctx, cream, 5, [39, -10], [48, 0], [39, 10]);
  ctx.restore();
  if (order) badge(ctx, order, -20, -25, !actor.required);
}

export function drawScene(canvas, state, { selected, ghost, invalid, fraction = 0, reduced } = {}) {
  const { level, actors, tiles } = state;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const width = Math.round(canvas.clientWidth * dpr);
  const height = Math.round(canvas.clientHeight * dpr);
  if (!width || !height) return;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(background(canvas, level), 0, 0);
  ctx.save();
  ctx.scale(width / (100 * level.cols), height / (100 * level.rows));
  if (state.movesLeft) {
    for (const socket of level.sockets) at(ctx, socket, () => {
      box(ctx, -41, -41, 82, 82, 10, selected ? '#ffef9666' : '#ffffff10');
      ctx.lineWidth = 5;
      ctx.strokeStyle = selected ? ink : '#106070';
      ctx.setLineDash([12, 7]);
      ctx.stroke();
    });
  }
  for (const tile of tiles.filter(t => t.movable)) {
    at(ctx, tile, () => bridge(ctx, tile, selected, invalid, state.movesLeft ? level.sockets : []));
    if (ghost && state.movesLeft) at(ctx, ghost, () => {
      ctx.globalAlpha = 0.76;
      bridge(ctx, tile, true, invalid);
    });
  }
  if (!reduced && state.command) {
    at(ctx, state.command.to, () => sparks(ctx, state.tick + fraction - state.command.tick, 8));
  }
  const ordered = actors.slice().sort((a, b) => a.spawnTick - b.spawnTick);
  for (const goal of level.goals) {
    const safe = state.events.find(e => e.goalId === goal.id);
    const order = actors.length > 1 && ordered.findIndex(a => a.goalId === goal.id) + 1;
    at(ctx, goal.cell, () => {
      flag(ctx, safe, order, !goal.required);
      if (safe && !reduced && state.tick - safe.tick < 10) {
        const age = state.tick + fraction - safe.tick;
        sparks(ctx, age, 12);
        ctx.strokeStyle = state.events.length > 1 ? '#ffde59' : cream;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 26 + 2 * age, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }
  ordered.forEach((actor, index) => {
    // Suppress a waiting car while a moving one is crossing its start cell.
    if (actor.status === 'WAITING') {
      if (actors.some(a => a.status === 'ACTIVE' &&
        (same(a, actor) || same(destination(tiles, a) ?? a, actor)))) return;
    } else if (actor.status !== 'ACTIVE') return;
    const next = destination(tiles, actor);
    const moving = actor.status === 'ACTIVE' && !reduced;
    const progress = actor.status === 'ACTIVE'
      ? (actor.progressTicks + (moving ? Math.min(1, fraction) : 0)) / actor.travelTicks : 0;
    const pos = pose(tiles, actor, next, progress);
    at(ctx, pos, () => {
      const wait = actor.spawnTick - state.tick - fraction;
      if (!reduced && actor.status === 'WAITING' && wait > 0 && wait <= 24) {
        ctx.beginPath();
        ctx.arc(0, 0, 39, -Math.PI / 2, Math.PI * (1.5 - wait / 12));
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#ffd953';
        ctx.stroke();
      }
      car(ctx, actor, pos.angle, actors.length > 1 && index + 1, moving);
    });
  });
  // Bonus-car losses may occur on a socket that still needs a bridge.
  for (const loss of state.losses) {
    if (state.tick - loss.tick > 8) continue;
    at(ctx, loss, () => {
      box(ctx, -26, -26, 52, 52, 26, '#b73522');
      line(ctx, cream, 8, [-11, -11], [11, 11]);
      line(ctx, cream, 8, [-11, 11], [11, -11]);
    });
  }
  ctx.restore();
}
