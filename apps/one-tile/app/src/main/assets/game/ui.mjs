import { localeFor } from './locale.mjs';
import { drawScene } from './renderer.mjs';

// Future input will submit commands to core. Storage and audio will consume
// confirmed results and events here, outside the simulation.
const copy = localeFor(navigator.language);
document.documentElement.lang = copy.lang;
document.title = copy.title;
document.querySelector('h1').textContent = copy.title;
document.querySelector('#tagline').textContent = copy.tagline;
document.querySelector('#status').textContent = copy.status;
drawScene(document.querySelector('canvas'));
