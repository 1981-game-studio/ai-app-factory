import { TICK_MS, createState, step } from './core.mjs';

export class Session {
  constructor(level) {
    this.state = createState(level);
    this.phase = 'PREVIEW';
    this.preview = level.previewMs;
    this.elapsed = 0;
    this.pending = null;
  }

  queue(from, to) {
    if (this.phase !== 'RUNNING' || this.pending || !this.state.movesLeft) return;
    this.pending = { from, to, tick: this.state.tick + 1 };
  }

  pause() {
    if (this.phase !== 'PREVIEW' && this.phase !== 'RUNNING') return;
    this.pending = null;
    this.phase = 'PAUSED';
  }

  resume() {
    if (this.phase === 'PAUSED') this.phase = this.preview ? 'PREVIEW' : 'RUNNING';
  }

  advance(ms) {
    if (ms > 500) return this.pause();
    if (this.phase === 'PREVIEW') {
      const wait = Math.min(this.preview, ms);
      this.preview -= wait;
      ms -= wait;
      if (!this.preview) this.phase = 'RUNNING';
    }
    if (this.phase !== 'RUNNING') return;
    this.elapsed += ms;
    while (this.elapsed >= TICK_MS) {
      this.elapsed -= TICK_MS;
      step(this.state, this.pending ? [this.pending] : []);
      this.pending = null;
      if (this.state.status !== 'RUNNING') {
        this.phase = 'TERMINAL';
        break;
      }
    }
  }
}
