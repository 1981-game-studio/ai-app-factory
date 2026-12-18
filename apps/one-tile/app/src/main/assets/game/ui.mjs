import { TICK_MS } from './core.mjs';
import { Session } from './clock.mjs';
import { levels } from './levels.mjs';
import { localeFor } from './locale.mjs';
import { drawScene } from './renderer.mjs';
import { bindInput } from './input.mjs';

const el = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const copy = localeFor(navigator.language);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.lang = copy.lang;
document.title = copy.title;
for (const node of document.querySelectorAll('[data-label]')) node.textContent = copy[node.dataset.label];
for (const id of ['source', 'target']) el(id).setAttribute('aria-label', copy[id]);

let index = 0;
let run;
let last;
let selected = false;
let ghost = null;
let invalidUntil = 0;
let resultAt = 0;
const source = () => run.state.tiles.find(t => t.movable);
const target = () => run.state.level.sockets[0];
const canInput = () => run.phase === 'RUNNING' && run.state.movesLeft && !run.pending;
const cancel = bindInput(el('board'), {
  canInput, source, target,
  submit(from, to) {
    advance(performance.now());
    run.queue({ r: from.r, c: from.c }, { r: to.r, c: to.c });
  },
  discard() { run.pending = null; },
  feedback() { invalidUntil = performance.now() + 350; },
  change(active, point) {
    selected = active;
    ghost = point;
    el('source').setAttribute('aria-pressed', String(active));
  }
});

function text(id, value) {
  if (el(id).textContent !== String(value)) el(id).textContent = value;
}

function paint(now) {
  const { state, phase } = run;
  const invalid = now < invalidUntil;
  document.body.dataset.phase = phase;
  text('goal', state.events.length + '/' + state.level.objectives.minSafe);
  text('time', (Math.ceil((state.level.durationTicks - state.tick) * TICK_MS / 100) / 10).toFixed(1) + 's');
  text('moves', state.movesLeft);
  text('hint', phase === 'PREVIEW' ? copy.ready : !state.movesLeft ? copy.watch :
    invalid ? copy.invalid : selected ? copy.selected : copy.status);
  el('board').classList.toggle('invalid', invalid);
  for (const id of ['source', 'target']) el(id).disabled = !canInput();
  drawScene(canvas, state, { selected, ghost, invalid, fraction: run.elapsed / TICK_MS, reduced: motion.matches });
}

function dialog(phase, title, summary, actions) {
  run.phase = phase;
  document.body.dataset.phase = phase;
  el('game').inert = true;
  text('badge', phase === 'HOME' ? copy.prototype : run.state.level.levelId);
  text('heading', title);
  text('summary', summary);
  el('stars').hidden = phase !== 'RESULT';
  for (const button of el('actions').children) button.hidden = !actions.includes(button.id);
  el('panel').hidden = false;
  el(actions[0]).focus({ preventScroll: true });
}

function showResult() {
  const { status, events, level, stars, score, losses } = run.state;
  const won = status === 'SUCCESS';
  const lastLevel = index === levels.length - 1;
  const title = won ? copy.success : events.length ? copy.partial : copy.failure;
  const loss = losses[0];
  const reason = loss ? copy.gap + ' (' + (loss.r + 1) + ', ' + (loss.c + 1) + ')' : copy.timeout;
  text('stars', '★'.repeat(stars) + '☆'.repeat(3 - stars));
  el('next').disabled = !won || lastLevel;
  const counts = copy.goal + ' ' + events.length + '/' + level.entities.length + ' · ' + copy.score + ' ' + score;
  dialog('RESULT', title, counts + '\n' + (won ? lastLevel ? copy.end : copy.rule : reason), ['again', 'next', 'menu']);
}

function enter() {
  el('panel').hidden = true;
  el('game').inert = false;
  last = performance.now();
  paint(last);
}

function start() {
  cancel();
  invalidUntil = 0;
  run = new Session(levels[index]);
  text('stage', run.state.level.levelId);
  text('name', copy.names[index]);
  for (const [id, pos] of [['source', source()], ['target', target()]]) {
    el(id).style.left = pos.c * 25 + '%';
    el(id).style.top = pos.r * 20 + '%';
  }
  enter();
}

function pause() {
  if (!['RUNNING', 'PREVIEW', 'PAUSED'].includes(run.phase)) return;
  cancel();
  run.pause();
  dialog('PAUSED', copy.paused, copy.rule, ['resume', 'menu']);
}

function home() {
  cancel();
  run.pending = null;
  dialog('HOME', copy.title, copy.names[index] + '\n' + copy.rule, ['play']);
}

function advance(now) {
  if (run.phase === 'TERMINAL') {
    if (now >= resultAt) showResult();
    return;
  }
  if (!['RUNNING', 'PREVIEW'].includes(run.phase)) return;
  const pending = run.pending;
  run.advance(Math.max(0, now - last));
  last = Math.max(now, last);
  if (run.phase === 'PAUSED') return pause();
  if (pending && !run.pending && run.state.movesLeft) invalidUntil = now + 350;
  if (run.phase === 'TERMINAL') {
    cancel();
    resultAt = now + (motion.matches ? 0 : 250);
  }
  paint(now);
}

function frame(now) {
  advance(now);
  requestAnimationFrame(frame);
}

el('pause').onclick = pause;
el('resume').onclick = () => { run.resume(); enter(); };
el('next').onclick = () => { index++; start(); };
for (const id of ['retry', 'again', 'play']) el(id).onclick = start;
for (const id of ['home', 'menu']) el(id).onclick = home;
window.addEventListener('resize', () => {
  run.pending = null;
  cancel();
  paint(performance.now());
});
window.addEventListener('blur', pause);
window.addEventListener('pagehide', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') pause(); });
window.addEventListener('gamepause', pause);
window.addEventListener('gameback', () => {
  if (run.phase === 'PAUSED' || run.phase === 'RESULT') home();
  else pause();
});
start();
requestAnimationFrame(frame);
