// Convert the official r180 minified ESM distribution to a classic script for
// Android's locked-down file:// WebView. No dependencies or runtime imports.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const source = process.argv[2];
if (!source) throw Error('Usage: node bundle-three.mjs /path/to/three.js/build');
const read = (name, hash) => {
  const bytes = readFileSync(join(source, name));
  if (createHash('sha256').update(bytes).digest('hex') !== hash) throw Error('Unexpected r180 input: ' + name);
  return bytes.toString('utf8');
};
const aliases = (list, imports = false) => list.split(',').map(entry => {
  const [from, to = from] = entry.trim().split(/\s+as\s+/);
  return imports ? from + ':' + to : to + ':' + from;
}).join(',');
const core = read('three.core.min.js', '61ba0df005b05991361d040d8ff670e1aadfd0ce7aeebd1fdb0725957a8957de').replace(/export\{([^}]+)\};\s*$/, (_, list) => 'return {' + aliases(list) + '};');
const module = read('three.module.min.js', 'e2b5ee6bccd38fd6d8a2428546b83c5f2426d84b152ef82be8055556e3b40eb6')
  .replace(/import\{([^}]+)\}from"\.\/three\.core\.min\.js";?/, (_, list) => 'const {' + aliases(list, true) + '}=core;')
  .replace(/export\{[^}]+\}from"\.\/three\.core\.min\.js";?/, '')
  .replace(/export\{([^}]+)\};\s*$/, (_, list) => 'return {...core,' + aliases(list) + '};');
const result = '/* Three.js r180 (MIT); generated from pinned upstream builds. */\n(function(){\n"use strict";\nconst core=(function(){\n' + core + '\n})();\nwindow.StackUpThree=(function(core){\n' + module + '\n})(core);\n})();\n';
new Function(result);
writeFileSync(new URL('./app/src/main/assets/vendor/three-r180.js', import.meta.url), result);
