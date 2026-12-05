import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const base=new URL('./',import.meta.url);
test('developer site is static, linked, and labels policy draft accurately',async()=>{
 const pages=['index.html','support.html','passportkit/privacy.html'];
 for(const page of pages){
  const html=await readFile(new URL(page,base),'utf8');
  assert.match(html,/<html lang="ko">/);
  assert.match(html,/name="viewport"/);
  assert.match(html,/Content-Security-Policy/);
  assert.doesNotMatch(html,/<(?:script|iframe|form)\b/i);
  assert.match(html,/mailto:sdchoi1981@gmail\.com/);
  for(const [,href] of html.matchAll(/href="([^"]+)"/g)){
   if(href.startsWith('.') ) await readFile(new URL(href,new URL(page,base)));
  }
 }
 assert.match(await readFile(new URL('passportkit/privacy.html',base),'utf8'),/REVIEW DRAFT/);
 assert.equal(await readFile(new URL('app-ads.txt',base),'utf8'),'google.com, pub-5463928766941402, DIRECT, f08c47fec0942fa0\n');
});
