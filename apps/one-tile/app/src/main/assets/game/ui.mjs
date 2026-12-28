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
el('source').setAttribute('aria-label', copy.source);
const controls = ['source', 'target', 'target2'];
const best = levels.map(() => 0);
const bestScores = levels.map(() => 0);
const buttons = levels.map(({ levelId }, i) => {
  const button = document.createElement('button');
  button.dataset.level = levelId;
  button.onclick = () => { index = i; start(); };
  el('levels').append(button);
  return button;
});

let index = 0;
let run;
let last;
let selected = false;
let ghost = null;
let invalidUntil = 0;
let invalidMessage;
const finaleMs = 250;
let resultAt = 0;
let audio;
let pointsUntil = 0;
let points = 0;

// Synthesized only after the player opts in. Never wait for audio to advance play.
function chime(count, delay = 0, duration = 0.24) {
  if (audio?.state !== 'running') return;
  const start = audio.currentTime + delay;
  const gain = audio.createGain();
  const note = audio.createOscillator();
  note.frequency.value = [330, 523, 659, 784, 1047, 1319][count];
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.065, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  note.connect(gain).connect(audio.destination);
  note.start(start);
  note.stop(start + duration);
}

function rescueChain(state) {
  return state.actors.filter(actor => actor.status === 'SAFE' && actor.crossedBridge).length;
}

el('audio').onclick = () => {
  if (audio) {
    audio.close();
    audio = null;
  } else {
    audio = new AudioContext();
    chime(0);
  }
  text('audio', audio ? copy.audioOn : copy.audioOff);
};

function reject(message) {
  invalidMessage = message;
  invalidUntil = performance.now() + 650;
}

const source = () => run.state.tiles.find(t => t.movable);
const level = () => run.state.level;
const canInput = () => run.phase === 'RUNNING' && run.state.movesLeft && !run.pending;
const cancel = bindInput(el('board'), {
  canInput, source, level,
  submit(from, to) {
    advance(performance.now());
    run.queue({ r: from.r, c: from.c }, { r: to.r, c: to.c });
  },
  discard() { run.pending = null; },
  feedback() { reject(copy.invalid); },
  change(active, point) {
    selected = active;
    ghost = point;
    el('source').setAttribute('aria-pressed', String(active));
  }
});

function text(id, value) {
  if (el(id).textContent !== String(value)) el(id).textContent = value;
}

function hint(state, phase, invalid) {
  const id = state.level.levelId;
  if (invalid) return invalidMessage;
  if (!state.movesLeft) return id === 'C02' ? copy.vacate : copy.watch;
  if (id === 'C04') {
    const lead = state.actors.find(actor => actor.id === 'car1');
    return lead.c > source().c ? copy.clear : copy.wait;
  }
  if (selected) return copy.selected;
  if (id === 'C01') return copy.status;
  if (id === 'C02') return copy.vacate;
  if (id === 'C03') return copy.pair;
  if (state.actors.some(a => !a.required)) return copy.bonus;
  return phase === 'PREVIEW' ? copy.ready : copy.rule;
}

function paint(now, fraction = run.elapsed / TICK_MS) {
  const { state, phase } = run;
  const invalid = now < invalidUntil;
  document.body.dataset.phase = phase;
  const required = state.actors.filter(actor => actor.required);
  const scoring = state.tick < pointsUntil;
  const goalLabel = required.length < state.actors.length ? copy.required : copy.goal;
  text('goalLabel', scoring ? '+' + points : goalLabel);
  el('goalLabel').classList.toggle('points', scoring);
  text('goal', required.filter(actor => actor.status === 'SAFE').length + '/' + required.length);
  text('time', (Math.ceil((state.level.durationTicks - state.tick) * TICK_MS / 100) / 10).toFixed(1) + 's');
  text('moves', state.movesLeft);
  const chain = rescueChain(state);
  text('hint', !invalid && chain > 1 ? copy.chain + ' ×' + chain + ' · ' + state.score : hint(state, phase, invalid));
  el('board').classList.toggle('invalid', invalid);
  for (const id of controls) el(id).disabled = !canInput();
  drawScene(canvas, state, { selected, ghost, invalid, fraction, reduced: motion.matches });
}

function dialog(phase, title, summary, actions) {
  run.phase = phase;
  document.body.dataset.phase = phase;
  el('game').inert = true;
  text('badge', phase === 'HOME' ? copy.city : run.state.level.levelId);
  text('heading', title);
  text('summary', summary);
  el('levels').hidden = phase !== 'HOME';
  el('r-return').hidden = phase !== 'HOME';
  el('audio').hidden = phase !== 'PAUSED' || !window.AudioContext;
  text('audio', audio ? copy.audioOn : copy.audioOff);
  el('stars').hidden = phase !== 'RESULT';
  el('reward').hidden = phase !== 'RESULT' || run.state.status !== 'SUCCESS';
  el('panel').classList.toggle('victory', !el('reward').hidden);
  for (const button of el('actions').children) button.hidden = !actions.includes(button.id);
  el('panel').hidden = false;
  (actions.length ? el(actions[0]) : buttons[0]).focus({ preventScroll: true });
}

function showResult() {
  const { status, events, level, stars, score, losses } = run.state;
  const won = status === 'SUCCESS';
  const lastLevel = index === levels.length - 1;
  const success = lastLevel ? copy.end : stars === 3 ? copy.perfect : copy.success;
  const title = won ? success : events.length ? copy.partial : copy.failure;
  best[index] = Math.max(best[index], stars);
  const loss = losses.find(l => level.entities.some(e => e.id === l.id && e.required)) ?? losses[0];
  const reason = loss ? copy.reasons[loss.reason] + ' (' + (loss.r + 1) + ', ' + (loss.c + 1) + ')' : copy.timeout;
  Array.from(el('stars').children).forEach((star, i) => {
    star.textContent = i < stars ? '★' : '☆';
    star.classList.toggle('earned', i < stars);
    if (i < stars) chime(i + 2, i * 0.095, 0.42);
  });
  if (won) {
    bestScores[index] = Math.max(bestScores[index], score);
    const chain = rescueChain(run.state);
    const bonus = score - 100 * events.length;
    const reward = (chain > 1 ? copy.chain + ' ×' + chain + ' · ' : '') + copy.extra;
    text('reward', bonus > 0 ? reward + '  +' + bonus : copy.record + '  ' + bestScores[index]);
    if (lastLevel) chime(5, 0.32, 0.6);
  }
  el('next').disabled = !won || lastLevel;
  const counts = copy.goal + ' ' + events.length + '/' + level.entities.length + ' · ' + copy.score + ' ' + score;
  const detail = won ? (stars < 3 ? copy.rule : copy.names[index] + '  ✓') : reason;
  dialog('RESULT', title, counts + '\n' + detail,
    won && lastLevel ? ['again', 'menu'] : won ? ['next', 'again', 'menu'] : ['again', 'next', 'menu']);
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
  pointsUntil = 0;
  run = new Session(levels[index]);
  text('stage', run.state.level.levelId);
  text('name', copy.names[index]);
  const { rows, cols, sockets } = level();
  const board = el('board');
  board.style.aspectRatio = cols + ' / ' + rows;
  board.classList.toggle('large', cols === 5);
  controls.forEach((id, i) => {
    const pos = i === 0 ? source() : sockets[i - 1];
    const button = el(id);
    button.hidden = !pos;
    if (!pos) return;
    button.style.left = pos.c * 100 / cols + '%';
    button.style.top = pos.r * 100 / rows + '%';
    button.style.width = 100 / cols + '%';
    button.style.height = 100 / rows + '%';
    if (i) button.setAttribute('aria-label', copy.target + ' (' + (pos.r + 1) + ', ' + (pos.c + 1) + ')');
  });
  enter();
}

function pause() {
  if (document.body.dataset.screen !== 'legacy' || !['RUNNING', 'PREVIEW', 'PAUSED'].includes(run.phase)) return;
  cancel();
  run.pause();
  dialog('PAUSED', copy.paused, copy.rule, ['resume', 'menu']);
}

function home() {
  cancel();
  run.pending = null;
  const next = best.indexOf(0);
  buttons.forEach((button, i) => {
    button.disabled = i > 0 && !best[i - 1];
    const mark = button.disabled ? '—' : best[i] ? '★'.repeat(best[i]) : '▶';
    button.textContent = levels[i].levelId + '\n' + mark;
    button.setAttribute('aria-label', levels[i].levelId + ' ' + copy.names[i] + ' ' + (button.disabled ? copy.locked : mark));
  });
  dialog('HOME', copy.title, next < 0 ? copy.choose : copy.names[next], next < 0 ? [] : ['play']);
}

function advance(now) {
  if (run.phase === 'TERMINAL') {
    if (now >= resultAt || motion.matches) showResult();
    else paint(now, (finaleMs - (resultAt - now)) / TICK_MS);
    return;
  }
  if (!['RUNNING', 'PREVIEW'].includes(run.phase)) return;
  const pending = run.pending;
  const rescued = run.state.events.length;
  const previousScore = run.state.score;
  run.advance(Math.max(0, now - last));
  last = Math.max(now, last);
  if (run.phase === 'PAUSED') return pause();
  if (pending && !run.pending) {
    if (run.state.movesLeft) reject(copy.occupied);
    else {
      invalidUntil = 0;
      chime(0);
    }
  }
  if (run.state.events.length > rescued) {
    points = run.state.score - previousScore;
    pointsUntil = run.state.tick + 16;
    for (let i = rescued; i < run.state.events.length; i++) chime(i + 1, (i - rescued) * 0.08);
  }
  if (run.phase === 'TERMINAL') {
    cancel();
    resultAt = now + (motion.matches ? 0 : finaleMs);
  }
  paint(now, run.phase === 'TERMINAL' ? 0 : run.elapsed / TICK_MS);
}

function frame(now) {
  if (document.body.dataset.screen === 'legacy') advance(now);
  requestAnimationFrame(frame);
}

el('pause').onclick = pause;
el('resume').onclick = () => { run.resume(); enter(); };
el('next').onclick = () => { index++; start(); };
el('play').onclick = () => { index = best.indexOf(0); start(); };
for (const id of ['retry', 'again']) el(id).onclick = start;
for (const id of ['home', 'menu']) el(id).onclick = home;
window.addEventListener('resize', () => {
  if (document.body.dataset.screen !== 'legacy') return;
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
  if (document.body.dataset.screen !== 'legacy') return;
  if (run.phase === 'PAUSED' || run.phase === 'RESULT') home();
  else pause();
});
start();
requestAnimationFrame(frame);
