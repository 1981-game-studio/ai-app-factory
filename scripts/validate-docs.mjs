import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const required = ['README','GDD','UI-UX','ART-DESIGN','LEVEL-DESIGN','ARCHITECTURE','QUALITY-STANDARD','WORK-ORDER','WORK-STATUS','WORK-HISTORY','QA','RELEASE'].map(x=>x+'.md');
const apps = ['one-tile','jump-up','stack-up','lockdown-king'];
const errors = [];
for (const app of apps) {
  const dir = join('apps',app,'docs');
  if (!existsSync(dir)) { errors.push(dir+': missing'); continue; }
  const entries = readdirSync(dir,{withFileTypes:true});
  for (const name of required) if (!entries.some(e=>e.isFile()&&e.name===name)) errors.push(dir+'/'+name+': missing');
  for (const e of entries) if (e.isFile()&&!required.includes(e.name)) errors.push(dir+'/'+e.name+': unexpected root file');
}
for (const e of readdirSync('docs',{withFileTypes:true})) {
  if (/^(ONE-TILE|JUMP-UP|STACK-UP|LOCKDOWN-KING)-/i.test(e.name)||['one-tile','jump-up-concepts'].includes(e.name)) errors.push('docs/'+e.name+': app-specific root entry');
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode=1; }
else console.log('Validated mandatory document layout for '+apps.length+' apps.');
