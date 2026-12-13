import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const game = readFileSync(resolve(process.argv[2] || 'assets', 'game.js'), 'utf8');
const {
  makeGame, makePracticeGame, flightFor, rhythmFor, windowFor, timingGauge, timingQuality,
  advance, tap, activeBreakthrough, BREAKTHROUGHS, BLACK_HOLE_SECONDS, MAX_HEIGHT
} = new Function(game + `;return {
  makeGame, makePracticeGame, flightFor, rhythmFor, windowFor, timingGauge, timingQuality,
  advance, tap, activeBreakthrough, BREAKTHROUGHS, BLACK_HOLE_SECONDS, MAX_HEIGHT
}`)();
const close = (actual, expected) => assert(Math.abs(actual - expected) < 1e-8, `${actual} vs ${expected}`);

// These v0.16.0 measurements cover onboarding, a cloud flight just below 12 km, and the final ascent.
for (const [height, gateIndex, combo, impacts, superJump, duration] of [
  [3, 0, 0, 0, false, 1.329608354],
  [80, 0, 17, 19, true, 1.556908442],
  [249, 0, 30, 29, false, 1.903733740],
  [250, 1, 15, 25, false, 2.009180566],
  [11999, 1, 15, 25, true, 2.727553172],
  [MAX_HEIGHT, 5, 30, 218, false, 2.581097963]
]) {
  const g = Object.assign(makeGame(42), { height, gateIndex, combo, impacts, superJump });
  close(flightFor(g), duration);
}
for (const [index, gate] of BREAKTHROUGHS.entries()) {
  const practice = makePracticeGame(index);
  const observed=[];
  for (const [attempt, factor] of gate.pattern.entries()) {
    practice.gateAttempt = attempt;
    practice.impacts = attempt;
    const rhythm = rhythmFor(practice);
    assert(rhythm.boss);
    if(index<2)assert.equal(rhythm.factor, factor);
    observed.push(rhythm.factor);
    assert.equal(rhythm.pace, 1);
  }
  assert.deepEqual(observed.sort((a,b)=>a-b),gate.pattern.slice().sort((a,b)=>a-b));
}

for (const [height, gateIndex, pace, variation, perfect, good] of [
  [12000, 1, .96, .14, .075, .15],
  [100000, 2, .93, .20, .060, .12],
  [384400000, 3, .90, .23, .055, .12],
  [1e9, 3, .87, .26, .050, .11],
  [1e12, 4, .85, .28, .045, .105]
]) {
  const periods = new Set();
  for (let impacts = 0; impacts < 32; impacts++) {
    const g = Object.assign(makeGame(42), { height, gateIndex, impacts, combo: 30 });
    const rhythm = rhythmFor(g);
    assert(!rhythm.boss);
    assert.equal(rhythm.pace, pace);
    assert(rhythm.factor >= 1 - variation && rhythm.factor <= 1);
    assert.deepEqual(windowFor(g), { perfect, good });
    const duration = flightFor(g);
    assert(duration >= .96 && duration < 3.5);
    periods.add(duration);
    advance(g, .05);
    assert.equal(flightFor(g), duration);
    g.elapsed = duration;
    const gauge = timingGauge(g);
    close(gauge.cursor, gauge.landing);
    assert.equal(timingQuality(g), 'perfect');
    g.elapsed = duration + good;
    advance(g, 0);
    assert.equal(g.impacts, impacts);
    assert.equal(timingQuality(g), 'good');
    advance(g, .001);
    assert.equal(g.impacts, impacts + 1);
    assert.equal(g.timingStats.timeout, 1);
  }
  assert(periods.size > 24);
}

function clearWithMixedTiming(seed) {
  const g = makeGame(seed);
  const interruptedGates = new Set();
  let ordinaryFlights = 0, earlyMiss = false, timeout = false;
  for (let flight = 0; !g.done && flight < 400; flight++) {
    const duration = flightFor(g), window = windowFor(g), gate = activeBreakthrough(g);
    const previous = g.impacts, goodOffset = (window.perfect + window.good) / 2;
    let touchAt = duration;
    if (gate && g.gateProgress === 2 && !interruptedGates.has(g.gateIndex)) {
      interruptedGates.add(g.gateIndex);
      touchAt += goodOffset;
    }
    if (!gate && g.height < MAX_HEIGHT) {
      ordinaryFlights++;
      if (g.height >= 12000 && !earlyMiss) {
        earlyMiss = true;
        touchAt -= window.good + .015;
      } else if (g.height >= 1e6 && !timeout) {
        timeout = true;
        touchAt += window.good + .005;
      } else if (ordinaryFlights % 7 === 0) {
        touchAt += ordinaryFlights % 2 === 0 ? goodOffset : -goodOffset;
      }
    }
    for (let frame = 0; frame < 180 && g.elapsed < touchAt - 1e-9 && g.impacts === previous && !g.ending; frame++) {
      advance(g, Math.min(.025, touchAt - g.elapsed));
    }
    assert(g.ending || g.impacts > previous || g.elapsed >= touchAt - 1e-9);
    if (g.ending) {
      for (let frame = 0; !g.done && frame < 100; frame++) advance(g, .05);
    } else if (g.impacts === previous) {
      tap(g);
    }
  }
  return g;
}

for (const seed of [1, 42, 1592639710]) {
  const g = clearWithMixedTiming(seed);
  assert(g.cleared);
  assert.equal(g.gateIndex, 5);
  assert.equal(g.endingTime, BLACK_HOLE_SECONDS);
  assert.equal(g.perfectCount, 268);
  assert.equal(g.goodCount, 39);
  assert.equal(g.missCount, 2);
  assert.equal(g.timingStats.timeout, 1);
  assert.equal(g.score, 64550);
  assert.equal(g.coins, 1393);
  assert(g.playTime > 710 && g.playTime < 740, `Unexpected mixed clear time for seed ${seed}: ${g.playTime}`);
}
console.log('PASS flight pacing: preserved early/gate/final cadence, bounded seeded variation, stable input windows, and three mixed clears with late-gate progress retention');
