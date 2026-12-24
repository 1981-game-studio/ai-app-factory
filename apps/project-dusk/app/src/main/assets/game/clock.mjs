// Frame timestamps are provided by the host. A slow frame never simulates unbounded time.
export const TICK_MS=1000/60;
export const MAX_TICKS=5;
export const MAX_DELTA_MS=100;
export function createClock(){return {accumulator:0};}
export function resetClock(clock){clock.accumulator=0;}
export function advanceClock(clock,deltaMs,tickFn){
  const delta=Number.isFinite(deltaMs)?Math.max(0,Math.min(MAX_DELTA_MS,deltaMs)):0;
  clock.accumulator+=delta;
  let count=0;
  while(clock.accumulator+1e-7>=TICK_MS && count<MAX_TICKS) {
    clock.accumulator=Math.max(0,clock.accumulator-TICK_MS);
    tickFn();
    count++;
  }
  // Discard overdue simulation; pause/resume explicitly resets the clock.
  if(clock.accumulator+1e-7>=TICK_MS) clock.accumulator=0;
  return count;
}
