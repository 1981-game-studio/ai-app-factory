import { createRebootState, applyRebootMove } from './reboot.mjs';

const tile = (id, x, y, group = null, fixed = false) => ({ id, x, y, group, fixed });
const scenario = (levelId, width, height, maxMoves, mode, tiles, row, first, last, minimum) => Object.freeze({
  level: createRebootState({ schema: 1, levelId, revision: 1, width, height, maxMoves, modes: [mode], tiles }).level,
  targets: Object.freeze(Array.from({ length: last-first+1 }, (_, i) => Object.freeze({ x: first+i, y: row }))),
  minimum
});
export const scenarios = Object.freeze([
  scenario('R01', 4, 4, 3, 'individual', [tile('A',1,0),tile('B',2,1)], 1,1,2,1),
  scenario('R02', 4, 4, 3, 'simultaneous', [tile('A',1,0,'G'),tile('B',2,0,'G'),
    tile('F1',0,1,null,true),tile('F2',3,1,null,true)], 2,1,2,2),
  scenario('R03', 5, 4, 6, 'chain', [tile('A',0,1),tile('B',1,1),tile('C',2,1),
    tile('F1',0,2,null,true),tile('F2',1,2,null,true)], 2,2,4,5)
]);
export const routeReady = (scenario, state) => scenario.targets.every(({x,y}) =>
  state.tiles.some(t => !t.fixed && t.x === x && t.y === y));
export function outcome(scenario, state) {
  return routeReady(scenario,state) ? 'won' : state.movesLeft === 0 ? 'lost' : 'playing';
}
export function step(scenario, state, tileId, direction) {
  if (outcome(scenario,state) !== 'playing') return { ok:false,reason:'finished',state };
  return applyRebootMove(state,{tileId,direction,mode:scenario.level.modes[0],turn:state.turn});
}
