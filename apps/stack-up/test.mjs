import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html=readFileSync(new URL('./app/src/main/assets/index.html',import.meta.url),'utf8');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new Function(js);
const resolve=new Function(js.slice(js.indexOf('function resolvePlacement'),js.indexOf('const $='))+';return resolvePlacement')();
const base={x:-67,z:-67,w:134,d:134,c:0};
for(const axis of ['x','z']){
 const size=axis==='x'?'w':'d';
 for(const delta of [-4,0,4]) {const r=resolve(base,{...base,[axis]:base[axis]+delta},axis);assert(r.perfect);assert.equal(r.placed[size],134);}
 for(const delta of [-100,-25,-5,5,25,100,133]){const r=resolve(base,{...base,[axis]:base[axis]+delta},axis);assert(!r.perfect&&!r.miss);assert.equal(r.placed[size],134-Math.abs(delta));assert.equal(r.cut[size],Math.abs(delta));assert.equal(r.placed[size]+r.cut[size],134);}
 for(const delta of [-200,-134,134,200]) assert(resolve(base,{...base,[axis]:base[axis]+delta},axis).miss);
}
const worldAt=new Function(js.match(/function worldAt\(n\)\{[^}]+\}/)[0]+';return worldAt')();
for(const [floor,world] of [[0,0],[49,0],[50,1],[99,1],[100,2],[199,2],[200,3],[1000,3]]) assert.equal(worldAt(floor),world);
assert.match(html,/<title>Stack Up! Sky World<\/title>/);
assert.equal([...html.matchAll(/data:image\/webp;base64,[A-Za-z0-9+/=]+/g)].length,2);
assert.match(js,/localStorage\.setItem\('perfect-stack-v1'/);
const manifest=readFileSync(new URL('./app/src/main/AndroidManifest.xml',import.meta.url),'utf8');
assert.doesNotMatch(manifest,/android\.permission\.INTERNET/);
assert.match(manifest,/android:allowBackup="false"/);
console.log('PASS: 28 placement cases, 8 world boundaries, syntax, embedded art, storage key and offline manifest.');
