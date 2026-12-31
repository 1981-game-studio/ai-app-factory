import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createContext,runInContext} from 'node:vm';const html=readFileSync('app/src/main/assets/index.html','utf8');const scripts=[...html.matchAll(/<script(?: id="engine")?>([\s\S]*?)<\/script>/g)].map(x=>x[1]);assert.equal(scripts.length,2);new (await import('node:vm')).Script(scripts[1]);const ctx=createContext({});runInContext(scripts[0],ctx);const run=s=>runInContext(s,ctx);const expected=process.env.SNAKEKIT_EXTENDED==='true'?500:100;assert.equal(run('SNAKES.length'),expected);assert.equal(run('new Set(SNAKES.map(s=>s.id)).size'),expected);assert.equal(run('new Set(SNAKES.map(s=>s.scientific)).size'),expected);assert.equal(run('SNAKES.every(s=>s.ko&&s.en&&s.scientific&&s.source.startsWith("https://")&&s.fact&&GROUPS[s.group])'),true);assert.equal(run('filterSnakes("샌드 보아","all")[0].id'),'sandboa');assert.equal(run('filterSnakes("Eryx borrii","all")[0].id'),'eryx-borrii');assert.equal(run('filterSnakes("샌드보아","all").slice(0,5).every(s=>!s.basic)'),true);assert.equal(run('filterSnakes("","sea").length'),33);assert.equal(run('filterSnakes("","favorite",["death"]).length'),1);assert.equal(run('filterSnakes("","favorite",[]).length'),0);assert.equal(run('filterSnakes("Pseudocerastes","all")[0].id'),'spider');assert.equal(run('filterSnakes("zzzz","all").length'),0);for(let i=0;i<48;i++){assert.equal(run('new Set(quiz('+i+').choices.map(s=>s.id)).size'),4);assert.equal(run('quiz('+i+').choices.filter(s=>s.id===quiz('+i+').answer).length'),1)}assert.equal(run('venomLabel("rear")'),'뒤쪽 이빨 · 독성 분비물');assert.ok(!/<uses-permission/.test(readFileSync('app/src/main/AndroidManifest.xml','utf8')));assert.equal(run('filterSnakes("레드 샌드보아","all")[0].id'),'redboa');assert.equal(run('filterSnakes("샌드보아","all").slice(0,5).every(s=>s.ko.includes("샌드보아"))'),true);assert.equal(run('TAILS.every(t=>SNAKES.some(s=>s.id===t.id))'),true);assert.equal(run('MORPHS.length'),6);assert.equal(run('FOSSILS.length'),2);assert.equal(run('sizeRatio(13)'),100);assert.equal(run('sizeRatio(0)'),0);assert.equal(run('SNAKES.filter(s=>s.basic).length'),expected-24);assert.equal(run('SNAKES.filter(s=>s.taxonomySource).length'),expected-100);assert.equal(run('SNAKES.filter(s=>s.taxonomySource).every(s=>s.venom==="unknown"&&s.source.startsWith("https://www.gbif.org/species/"))'),true);assert.equal(run('quiz(25).choices.every(s=>!s.basic)'),true);assert.equal(run('nextCup(["a","b"],[],"b").round[0]'),'b');assert.equal(run('nextCup(["a","b","c","d"],["a"],"d").round.join(",")'),'a,d');assert.throws(()=>run('nextCup(["a","b"],[],"x")'));assert.equal(run('CONSERVATION.length'),2);assert.equal(run('SPECIES_SIZES.length'),3);assert.equal(run('levelFor(0).level'),1);assert.equal(run('levelFor(3).level'),2);assert.equal(run('levelFor(24).next'),null);assert.equal(run('venomLabel("unknown")'),'독 정보 확인 중');console.log('SnakeKit expanded catalog, quiz, search, exploration and offline checks passed');
assert.equal(run('makerNormalize({length:999,thickness:0,tail:"invalid",color:"<script>"}).length'),15);
assert.equal(run('makerNormalize({length:999,thickness:0,tail:"invalid",color:"<script>"}).thickness'),10);
assert.equal(run('makerNormalize({tail:"invalid"}).tail'),'point');
assert.equal(run('makerNormalize({color:"<script>"}).color'),'#84984d');
assert.equal(run('makerNormalize({name:"  보라뱀  "}).name'),'보라뱀');
assert.equal(run('makerNormalize({name:"🐍".repeat(40)}).name.length'),48);
assert.notEqual(run('makerPath(.3)'),run('makerPath(15)'));
assert.equal(run('Object.keys(MAKER_OPTIONS.tail).length'),6);
assert.equal(run('Object.keys(MAKER_PRESETS).length'),6);
assert.equal(run('makerUpsert([],"snake-a",{name:"테스트"}).length'),1);
assert.equal(run('makerUpsert(makerUpsert([],"snake-a",{name:"첫 뱀"}),"snake-a",{name:"수정"} )[0].config.name'),'수정');
assert.equal(run('makerRead([{id:"snake-a",config:{name:"뱀"}},{id:"snake-a",config:{name:"중복"}},{id:"bad",config:{name:"오류"}}]).length'),1);
assert.throws(()=>run('makerUpsert([],"snake-a",{name:" "})'));
assert.throws(()=>run('makerUpsert(Array.from({length:30},(_,i)=>({id:"snake-"+i,config:{name:"뱀"+i}})),"snake-extra",{name:"추가"})'));
assert.equal(run('makerRead(JSON.parse(JSON.stringify(makerUpsert([],"snake-a",{name:"라벤더",tail:"spider",color:"#C4ACD8",length:12.5})) ))[0].config.length'),12.5);
assert.equal(run('makerRead(JSON.parse(JSON.stringify(makerUpsert([],"snake-a",{name:"라벤더",tail:"spider",color:"#C4ACD8",length:12.5})) ))[0].config.color'),'#c4acd8');
console.log('SnakeKit maker: normalization, shapes, local collection, edit and capacity checks passed');

assert.equal(run('simTarget(-100,999).x'),22);
assert.equal(run('simTarget(-100,999).y'),218);
assert.equal(run('simStart({length:15}).trail.length'),42);
assert.ok(run('simStart({length:.3}).trail.length<simStart({length:15}).trail.length'));
assert.equal(run('simStep(simStart({}),{x:180,y:120},"normal","land",.05).x'),180);
assert.ok(run('simStep(simStart({}),{x:300,y:120},"fast","land",.05).x>simStep(simStart({}),{x:300,y:120},"slow","land",.05).x'));
assert.ok(run('simStep(simStart({}),{x:300,y:120},"normal","land",.05).x>simStep(simStart({}),{x:300,y:120},"normal","water",.05).x'));
assert.equal(run('simStep(simStart({}),{x:300,y:120},"normal","land",999).x'),run('simStep(simStart({}),{x:300,y:120},"normal","land",.05).x'));
assert.ok(run('(()=>{let s=simStart({length:15});for(let i=0;i<200;i++)s=simStep(s,{x:999,y:-999},"fast","water",.05);return s.x<=338&&s.y>=22&&s.trail.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))})()'));
console.log('SnakeKit simulator: movement limits, terrain, speed and trail checks passed');

assert.equal(run('Object.keys(HUNT_TYPES).length'),5);
assert.ok(run('(()=>{let h=huntStart();return huntAdd(h,"mouse",0,999)&&h.foods[0].x===22&&h.foods[0].y===218&&!h.foods[0].seen})()'));
assert.ok(run('(()=>{let h=huntStart();for(let i=0;i<30;i++)huntAdd(h,"bird",180,120);return !huntAdd(h,"bird",180,120)&&!huntAdd(h,"invalid",180,120)&&h.foods.length===30})()'));
assert.ok(run('(()=>{let h=huntStart(),s=simStart({});huntAdd(h,"mouse",200,120);return huntTarget(h,s).x===200&&huntTick(h,s,.05)===null&&h.foods[0].seen})()'));
assert.ok(run('(()=>{let h=huntStart(),s=simStart({});huntAdd(h,"mouse",180,120);huntAdd(h,"bird",180,120);return huntTick(h,s,.05)==="mouse"&&huntTick(h,s,.05)===null&&h.score===1&&h.foods.length===1})()'));
assert.ok(run('(()=>{let h=huntStart(),s=simStart({});h.full=85;huntAdd(h,"mouse",180,120);huntTick(h,s,.05);return h.rest&&h.full===100&&huntTarget(h,s).x===s.x})()'));
assert.ok(run('(()=>{let h=huntStart(),s=simStart({});huntAdd(h,"fish",22,22);for(let i=0;i<3000&&!h.score;i++){s=simStep(s,huntTarget(h,s),"normal","water",.05);huntTick(h,s,.05)}return h.score===1})()'));
console.log('SnakeKit hunting: hiding, sensing, automatic search, capture, cooldown, fullness and capacity checks passed');

assert.ok(run('(()=>{let h=huntStart(),s=simStart({});huntAdd(h,"mouse",210,120);let f=h.foods[0];huntTick(h,s,.05,false);return f.seen&&f.x>210&&h.score===0})()'));
assert.ok(run('(()=>{let h=huntStart(),s=simStart({});huntAdd(h,"mouse",200,120);huntTick(h,s,.05,false);return h.score===0&&huntStrike(h,s)==="mouse"&&h.score===1&&h.points===100&&huntStrike(h,s)===null})()'));
assert.ok(run('(()=>{let h=huntStart(),s=simStart({});huntAdd(h,"bird",300,120);return huntStrike(h,s)===false&&h.score===0&&h.foods.length===1&&h.cooldown>0})()'));
assert.ok(run('(()=>{let h=huntStart();huntMission(h,"water",()=>.5);return h.goal===5&&h.foods.length===5&&new Set(h.foods.map(f=>f.x+","+f.y)).size===5})()'));
assert.ok(run('(()=>{let h=huntStart(),s=simStart({});huntAdd(h,"mouse",180,120);huntStrike(h,s);for(let i=0;i<25;i++)huntTick(h,s,.05,false);huntAdd(h,"bird",180,120);huntStrike(h,s);return h.combo===2&&h.points===420})()'));
assert.ok(run('(()=>{let h=huntStart(),s=simStart({});huntAdd(h,"bird",338,218);let f=h.foods[0];f.seen=true;for(let i=0;i<400;i++)huntMove(f,s,.05,"fast","water","hard");return f.x>=22&&f.x<=338&&f.y>=22&&f.y<=218})()'));
console.log('SnakeKit chase: escaping prey, manual strike, miss, cooldown, combo, mission and boundaries checks passed');

const coveragePath='app/src/main/assets/photo-coverage.json';
const {existsSync}=await import('node:fs');
const {createHash}=await import('node:crypto');
if(existsSync(coveragePath)){
 const coverage=JSON.parse(readFileSync(coveragePath,'utf8'));
 const extra=JSON.parse(run('JSON.stringify(EXTRA_PHOTO_DATA)'));
 const curated=JSON.parse(run('JSON.stringify(PHOTO_DATA)'));
 const species=JSON.parse(run('JSON.stringify(SNAKES)'));
 assert.equal(coverage.total,species.length);
 assert.equal(coverage.photographed,Object.keys(curated).length+Object.keys(extra).length);
 assert.equal(coverage.photographed+coverage.missing.length,coverage.total);
 assert.equal(coverage.total,500);
 assert.ok(coverage.photographed>=249);
 const sources=new Set();
 for(const [id,p] of Object.entries(extra)){
  assert.equal(species.find(s=>s.id===id)?.scientific,p.scientific);
  assert.equal(p.data,'species-photos/'+id+'.jpg');
  assert.ok(p.credit&&p.source&&p.license.startsWith('https://creativecommons.org/'));
  assert.ok(!sources.has(p.source));sources.add(p.source);
  const bytes=readFileSync('app/src/main/assets/'+p.data);
  assert.equal(bytes[0],255);assert.equal(bytes[1],216);assert.equal(createHash('sha256').update(bytes).digest('hex'),p.sha256);
 }
 assert.deepEqual(coverage.missing.map(x=>x.id).sort(),species.filter(s=>!curated[s.id]&&!extra[s.id]).map(s=>s.id).sort());
 console.log('Verified offline photo coverage: '+coverage.photographed+'/'+coverage.total);
}
assert.equal(run('photoFor("not-a-species")'),null);

// Check build-time photo collector syntax even in the network-free app test.
const {spawnSync}=await import('node:child_process');
const photoSyntax=spawnSync(process.execPath,['--check','prepare-photos.mjs'],{encoding:'utf8'});
assert.equal(photoSyntax.status,0,photoSyntax.stderr||'photo collector syntax check failed');

assert.equal(run('Object.keys(LAB_SPECIES).length'),4);
assert.equal(run('Object.keys(LAB_MODES).length'),6);
assert.equal(run('LAB_SPECIES.python.venom'),false);
assert.ok(run('(()=>{for(const kind of Object.keys(LAB_SPECIES))for(const mode of Object.keys(LAB_MODES)){const m=labMesh(kind,mode,.5,.3);if(!m.faces.length||!m.marks.every(x=>LAB_PARTS[x.id])||!m.faces.every(f=>f.p.every(p=>p.length===3&&p.every(Number.isFinite))))return false;}return true})()'));
assert.ok(run('JSON.stringify(labProject([100,0,30],0,30))!==JSON.stringify(labProject([100,0,30],90,30))'));
assert.ok(run('labMesh("python","fang",1).marks.some(m=>m.id==="teeth")&&!labMesh("python","fang",1).marks.some(m=>m.id==="fang")'));
assert.ok(run('labMesh("cobra","organs").marks.some(m=>m.id==="lung")'));
assert.ok(run('labMesh("rattle","fang",0).faces.length===labMesh("rattle","fang",1).faces.length&&JSON.stringify(labMesh("rattle","fang",0))!==JSON.stringify(labMesh("rattle","fang",1))'));
assert.ok(run('labProject([1,2,3],NaN,Infinity,NaN).every(Number.isFinite)'));
console.log('SnakeKit anatomy: four models, six layers, geometry, projection, teeth and organs checks passed');

// Anatomy number overlays are opt-in, with named controls always available.
const labHtml=readFileSync('app/src/main/assets/index.html','utf8');
assert.ok(labHtml.includes('showNumbers=false'));
assert.ok(labHtml.includes('markerToggle.checked=false'));
assert.ok(labHtml.includes('hotspots=showNumbers?mesh.marks.map'));
assert.ok(labHtml.includes('showNumbers=markerToggle.checked'));
assert.ok(labHtml.includes('ctx.fillText(m.n'));
assert.ok(labHtml.includes('hit.d<16'));
assert.ok(labHtml.includes("parts.append(btn(LAB_PARTS[m.id][0]"));
console.log('SnakeKit anatomy: number overlay off by default, opt-in switch and named controls retained');

assert.equal(run('faceNormalize({eyeSize:999,color:"bad"}).eyeSize'),27);
assert.equal(run('faceNormalize({color:"bad"}).color'),faceColorDefault());
function faceColorDefault(){return run('faceDefault().color')}
assert.equal(run('faceNormalize({strokes:[{points:[[999,-5],[NaN,3]],width:99,mirror:true,erase:true}]}).strokes[0].points.join(",")'),'300,0');
assert.equal(run('faceNormalize({strokes:Array.from({length:50},()=>({points:[[1,2]]}))}).strokes.length'),40);
assert.equal(run('faceNormalize({strokes:[{points:Array.from({length:150},()=>[1,2])}]}).strokes[0].points.length'),100);
assert.ok(run('!Object.hasOwn(makerNormalize({name:"old"}),"face")'));
assert.ok(run('makerRead(JSON.parse(JSON.stringify(makerUpsert([],"snake-face",{name:"얼굴",face:{nose:"horn",strokes:[{points:[[10,20]],mirror:true}]}}))))[0].config.face.strokes[0].mirror'));
assert.equal(run('makerNormalize({face:{nose:"horn"}}).face.nose'),'horn');
assert.ok(run('(()=>{const s={points:[]};return faceAddPoint(s,1,2)&&!faceAddPoint(s,1,2)&&faceAddPoint(s,8,9)})()'));
assert.ok(html.includes('faceSprite=config.face?faceImage(config.face):null'));
assert.ok(html.includes('simulator(id)'));
console.log('SnakeKit face studio: bounded drawing, symmetry flags, legacy storage, maker round-trip and playground integration checks passed');

// Distribution remains a single 500-species photo edition; offline source tests may use the 100-entry seed.
const photoWorkflow=readFileSync('../../.github/workflows/build-snakekit-photos.yml','utf8');
assert.ok(!photoWorkflow.includes('matrix.edition'));
assert.ok(photoWorkflow.includes("SNAKEKIT_EXTENDED: 'true'"));
assert.ok(photoWorkflow.includes('const expected=500;'));
assert.ok(photoWorkflow.includes('snakekit-500-OFFLINE-PHOTO-APK'));
const genericWorkflow=readFileSync('../../.github/workflows/build-android.yml','utf8');
assert.ok(genericWorkflow.includes("- name: Build, lint and verify API 36\n        if: matrix.appId != 'snakekit'"));
assert.ok(readFileSync('app/build.gradle','utf8').includes('dependsOn(verifyStandardCatalog)'));
assert.ok(readFileSync('../../scripts/build-app.mjs','utf8').includes("['prepare-catalog.mjs']"));
console.log('SnakeKit distribution: extended-only photo workflow verified');

// The app shell keeps navigation chrome outside the independent scroll region.
const shell=html.split('<script id="engine">')[0];
assert.match(shell,/<\/header>\s*<main\b[^>]*\bid="screen-content"[^>]*>/);
assert.match(shell,/<\/main>\s*<nav\b[^>]*\bid="nav"[^>]*>/);
assert.ok(!/<main\b[\s\S]*?<nav\b[\s\S]*?<\/main>/.test(shell));
assert.ok(html.includes("$('screen-content').scrollTop=0"));
assert.match(shell,/color-scheme:\s*light\s*;/);

// Offline photo files must remain narrowly whitelisted; other requests are denied.
const activity=readFileSync('app/src/main/java/com/factory/snakekit/MainActivity.java','utf8');
assert.match(activity,/PHOTO_URL_PREFIX\s*=\s*"https:\/\/appassets\.androidplatform\.net\/assets\/species-photos\/"/);
assert.ok(activity.includes('Pattern.compile("[a-z0-9-]+\\\\.jpg")'));
assert.ok(activity.includes('!request.isForMainFrame()'));
assert.ok(activity.includes('PHOTO_FILENAME.matcher(filename).matches()'));
assert.ok(activity.includes('getAssets().open("species-photos/" + filename)'));
assert.ok(activity.includes('img-src data: " + PHOTO_URL_PREFIX'));
assert.ok(activity.includes('default-src \'none\''));
for(const setting of ['setAllowFileAccess(false)','setAllowContentAccess(false)','setAllowUniversalAccessFromFileURLs(false)'])assert.ok(activity.includes(setting));
assert.ok(activity.includes('return blocked(403, "Forbidden")'));
console.log('SnakeKit UI shell: scroll ownership, light color scheme and restricted offline JPEG route checked');

// Catalog controls remain outside the result scroller and every live canvas
// keeps a sibling settings pane instead of sharing its long scroll surface.
const catalogShell=shell.match(/<section id="catalog"[\s\S]*?<\/section>/)?.[0];
assert.ok(catalogShell);
const resultOffset=catalogShell.indexOf('id="catalog-results"');
assert.ok(resultOffset>0);
for(const id of ['catalog-search','search','filters','count'])assert.ok(catalogShell.indexOf('id="'+id+'"')>=0&&catalogShell.indexOf('id="'+id+'"')<resultOffset);
assert.ok(catalogShell.indexOf('id="cards"')>resultOffset);
assert.match(catalogShell,/<form\b[^>]*\bid="catalog-search"[^>]*\brole="search"/);
assert.match(shell,/\.pane-scroll\{[^}]*min-height:\s*0[^}]*overflow-y:\s*auto/);
assert.match(shell,/\.split-workspace\{[^}]*grid-template-rows:\s*auto\s+minmax\(0,1fr\)/);
assert.ok(html.includes("layout.append(stage,scroll)"));
for(const stage of ['[canvas]','[workspace]','[board,stats,status,actions]','[canvas,speciesLabel,layers]'])assert.ok(html.includes('workspacePanes(root,'+stage));
assert.ok(html.includes("$('screen-content').dataset.screen=name"));
assert.ok(html.includes("$('catalog-results').scrollTop=catalogPosition"));
assert.ok(html.includes('results.scrollTop=pos'));
assert.ok(html.includes("function applyCatalogSearch(){shownCount=40;renderList();$('catalog-results').scrollTop=0}"));
assert.ok(html.includes("$('catalog-search').addEventListener('submit'"));
console.log('SnakeKit fixed workspaces: pinned catalog controls, result scroll ownership, stage/control separation and scroll restoration checked');

// The launcher and header use the original explorer artwork, with an adaptive inset.
const iconDir='app/src/main/res/';
const iconForeground=readFileSync(iconDir+'drawable/ic_launcher_foreground.xml','utf8');
const iconFallback=readFileSync(iconDir+'drawable/ic_launcher.xml','utf8');
const iconBackground=readFileSync(iconDir+'drawable/ic_launcher_background.xml','utf8');
const iconAdaptive=readFileSync(iconDir+'drawable-v26/ic_launcher.xml','utf8');
const iconArt=readFileSync(iconDir+'drawable-nodpi/ic_launcher_art.jpg');
assert.ok(iconArt.length>10000&&iconArt[0]===255&&iconArt[1]===216&&iconArt.at(-2)===255&&iconArt.at(-1)===217);
const headerArt=shell.match(/<img class="brand-icon" src="data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"/)?.[1];
assert.ok(headerArt);
const headerBytes=Buffer.from(headerArt,'base64');
assert.ok(headerBytes.length>1000&&headerBytes[0]===255&&headerBytes[1]===216&&headerBytes.at(-2)===255&&headerBytes.at(-1)===217);
assert.ok(iconForeground.includes('@drawable/ic_launcher_art')&&iconFallback.includes('@drawable/ic_launcher_art'));
assert.match(iconForeground,/<inset\b[^>]*android:inset="11%"/s);
assert.ok(iconBackground.includes('#1414CD'));
assert.match(iconAdaptive,/<adaptive-icon\b/);
assert.ok(iconAdaptive.includes('@drawable/ic_launcher_background')&&iconAdaptive.includes('@drawable/ic_launcher_foreground'));
assert.ok(readFileSync('app/src/main/AndroidManifest.xml','utf8').includes('android:icon="@drawable/ic_launcher"'));
console.log('SnakeKit launcher: explorer JPEG, adaptive layers and in-app artwork checked');

// Verify the real route switch sends only a boolean home flag to the optional
// native ads bridge. Every non-home screen (even those with the Home tab
// highlighted) must hide it. Debug/no-bridge and bridge failures must not
// interrupt the offline route switch.
const routeStart=html.indexOf('const SCREENS=');
const routeEnd=html.indexOf('const ACTIVITY_ICONS=',routeStart);
assert.ok(routeStart>=0&&routeEnd>routeStart);
const screenNodes=new Map(),adSignals=[];
const routeWindow={SnakeAds:{setHome:value=>adSignals.push(value)},scrollTo(){}};
const routeCtx=createContext({
  screen:'list',window:routeWindow,
  stopSound(){},stopSimulation(){},stopLab(){},requestAnimationFrame(){},
  $:id=>{if(!screenNodes.has(id))screenNodes.set(id,{dataset:{},children:[]});return screenNodes.get(id)}
});
runInContext(html.slice(routeStart,routeEnd),routeCtx);
const routeNames=JSON.parse(runInContext('JSON.stringify(Object.keys(SCREENS))',routeCtx));
assert.ok(routeNames.includes('home')&&routeNames.includes('quiz')&&routeNames.includes('maker')&&routeNames.includes('simulator'));
for(const route of routeNames){
  const before=adSignals.length;
  runInContext('switchScreen('+JSON.stringify(route)+')',routeCtx);
  assert.deepEqual(adSignals.slice(before),[route==='home']);
  assert.equal(screenNodes.get('screen-content').dataset.screen,route);
}
delete routeWindow.SnakeAds;
assert.doesNotThrow(()=>runInContext('switchScreen("home")',routeCtx));
routeWindow.SnakeAds={setHome(){throw new Error('ads unavailable')}};
assert.doesNotThrow(()=>runInContext('switchScreen("list")',routeCtx));
assert.equal(screenNodes.get('screen-content').dataset.screen,'list');
console.log('SnakeKit ads: only home route signals true; offline navigation survives absent or failing ads bridge');

// Keep the normal debug APK offline; advertising code, metadata and runtime
// permissions belong only to the release source set. The manifest assertions
// verify source restrictions; the final merged manifest still needs CI review.
const gradle=readFileSync('app/build.gradle','utf8');
const debugAds=readFileSync('app/src/debug/java/com/factory/snakekit/BannerController.java','utf8');
const releaseAds=readFileSync('app/src/release/java/com/factory/snakekit/BannerController.java','utf8');
const releaseManifest=readFileSync('app/src/release/AndroidManifest.xml','utf8');
const adsAppId='ca-app-pub-5463928766941402~8761679771';
const bannerUnitId='ca-app-pub-5463928766941402/5514844535';
const adDependencies=[...gradle.matchAll(/^\s*(\w*[iI]mplementation)\s*\(?\s*['"]([^'"]+)['"]/gm)]
  .filter(m=>/play-services-ads|user-messaging-platform/.test(m[2]));
assert.ok(adDependencies.some(m=>m[2].startsWith('com.google.android.gms:play-services-ads:')));
assert.ok(adDependencies.some(m=>m[2].startsWith('com.google.android.ump:user-messaging-platform:')));
assert.ok(adDependencies.every(m=>m[1]==='releaseImplementation'),'ad and consent dependencies must be release only');
assert.doesNotMatch(activity,/import\s+com\.google\.android\.(?:gms\.ads|ump)\./);
assert.doesNotMatch(debugAds,/import\s+com\.google\.android\.(?:gms\.ads|ump)|MobileAds\.|new\s+(?:AdRequest|AdView)\b|loadAd\s*\(/);
assert.doesNotMatch(debugAds,/ca-app-pub-/);
for(const source of [activity,html,debugAds,readFileSync('app/src/main/AndroidManifest.xml','utf8')])assert.ok(!source.includes(adsAppId)&&!source.includes(bannerUnitId),'live IDs must remain release-only');
assert.match(releaseManifest,/<meta-data\b[^>]*android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[^>]*>/);
assert.ok(releaseManifest.includes(adsAppId));
assert.ok(releaseAds.includes(bannerUnitId));
assert.ok(!releaseAds.includes('ca-app-pub-3940256099942544/'),'release must not silently substitute a test ad unit');
const releasePermissions=[...releaseManifest.matchAll(/<uses-permission\b[^>]*>/g)].map(m=>({
  name:m[0].match(/android:name="([^"]+)"/)?.[1],
  remove:/tools:node="remove"/.test(m[0])
}));
assert.deepEqual(releasePermissions.filter(p=>!p.remove).map(p=>p.name).sort(),['android.permission.ACCESS_NETWORK_STATE','android.permission.INTERNET']);
assert.ok(releasePermissions.some(p=>p.name==='com.google.android.gms.permission.AD_ID'&&p.remove),'advertising ID permission must be removed from merged release');
const debugManifestPath='app/src/debug/AndroidManifest.xml';
if(existsSync(debugManifestPath))assert.doesNotMatch(readFileSync(debugManifestPath,'utf8'),/<uses-permission\b[^>]*android:name="android\.permission\.(?:INTERNET|ACCESS_NETWORK_STATE)"/);
assert.match(releaseAds,/AgeRestrictedTreatment\.CHILD/);
assert.match(releaseAds,/MAX_AD_CONTENT_RATING_G/);
assert.match(releaseAds,/PublisherPrivacyPersonalizationState\.DISABLED/);
assert.match(releaseAds,/setTagForUnderAgeOfConsent\(true\)/);
const childConfigAt=releaseAds.search(/MobileAds\.setRequestConfiguration\s*\(/),sdkInitAt=releaseAds.search(/MobileAds\.initialize\s*\(/);
assert.ok(childConfigAt>=0&&sdkInitAt>childConfigAt,'child-directed configuration must precede SDK initialization');
assert.match(releaseAds,/canRequestAds\(\)/);
assert.match(releaseAds,/disableMediationAdapterInitialization\s*\(/);
assert.match(releaseAds,/ConsentStatus\.NOT_REQUIRED/);
assert.match(releaseAds,/PrivacyOptionsRequirementStatus\.NOT_REQUIRED/);
assert.doesNotMatch(releaseAds,/(?:loadAndShowConsentFormIfRequired|showPrivacyOptionsForm)\s*\(/);
console.log('SnakeKit ads: release-only dependency/permissions, exact app and unit IDs, child privacy config and consent gate checked');
for(const name of ['android.permission.ACCESS_ADSERVICES_AD_ID','android.permission.ACCESS_ADSERVICES_ATTRIBUTION','android.permission.ACCESS_ADSERVICES_TOPICS','android.permission.ACCESS_ADSERVICES_CUSTOM_AUDIENCE','android.permission.ACCESS_ADSERVICES_PROTECTED_SIGNALS','android.permission.ACCESS_COARSE_LOCATION','android.permission.ACCESS_FINE_LOCATION']){
  assert.ok(releasePermissions.some(p=>p.name===name&&p.remove),name+' must be removed from merged release');
}
assert.match(releaseManifest,/<meta-data\b[^>]*android:name="com\.google\.android\.gms\.ads\.DELAY_APP_MEASUREMENT_INIT"[^>]*android:value="true"/s);
assert.match(debugAds,/boolean isEnabled\(\)\s*\{\s*return false;\s*\}/);
assert.match(activity,/if\s*\(banners\.isEnabled\(\)\)\s*view\.addJavascriptInterface\(new AdsBridge\(\),\s*"SnakeAds"\)/);
assert.match(activity,/public void setHome\(boolean home\)[\s\S]*?LOCAL_URL\.equals\(view\.getUrl\(\)\)[\s\S]*?banners\.setHome\(home\)/);
assert.match(activity,/void onPageStarted\([\s\S]*?banners\.setHome\(false\)/);
for(const callback of ['onResume','onPause','destroy'])assert.ok(activity.includes('banners.'+callback+'()'));
assert.ok(activity.includes('view.removeJavascriptInterface("SnakeAds")'));
assert.ok(activity.includes('bannerSlot.setVisibility(View.GONE)'));
assert.match(releaseAds,/boolean eligible\(\)\s*\{\s*return home\s*&&\s*resumed\s*&&\s*!closed\s*&&\s*!failed/);
assert.match(releaseAds,/if\s*\(!eligible\(\)\)\s*\{\s*hide\(\);\s*return;\s*\}/);
assert.match(releaseAds,/if\s*\(!consentApproved\)\s*return/);
assert.match(releaseAds,/if\s*\(!initialized\)\s*return/);
assert.match(releaseAds,/if\s*\(!adRequested\)\s*\{\s*loadBanner\(\);\s*return;\s*\}/);
// Reserve fixed non-clickable top space before network/consent; creative
// remains invisible until loaded, so an ad cannot shift into navigation.
const slotAddedAt=activity.indexOf('content.addView(bannerSlot,');
const webAddedAt=activity.indexOf('content.addView(view,');
assert.ok(slotAddedAt>=0&&webAddedAt>slotAddedAt,'banner slot must be above WebView');
assert.match(releaseAds,/slot\.getLayoutParams\(\)\.height\s*=\s*dp\(100\)/);
assert.match(releaseAds,/slot\.setClickable\(false\)/);
assert.match(releaseAds,/slot\.setFocusable\(false\)/);
assert.match(releaseAds,/if\s*\(!eligible\(\)\)\s*\{\s*hide\(\);\s*return;\s*\}\s*slot\.setVisibility\(View\.VISIBLE\);\s*if\s*\(!consentRequested\)/);
assert.match(releaseAds,/panel\s*=\s*new LinearLayout\(activity\);\s*panel\.setVisibility\(View\.INVISIBLE\)/);
assert.match(releaseAds,/if\s*\(loaded\s*&&\s*ad\s*!=\s*null\s*&&\s*panel\s*!=\s*null\)\s*\{\s*panel\.setVisibility\(View\.VISIBLE\)/);
assert.equal((releaseAds.match(/panel\.setVisibility\(View\.VISIBLE\)/g)||[]).length,1);
assert.match(releaseAds,/slot\.setImportantForAccessibility\(View\.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS\)/);
assert.match(releaseAds,/slot\.postDelayed\(loadingTimeout,\s*30_000L\)/);
assert.match(releaseAds,/if\s*\(!loaded\s*&&\s*!closed\)\s*failClosed\(\)/);
assert.match(releaseAds,/loaded\s*=\s*true;\s*slot\.removeCallbacks\(loadingTimeout\)/);
assert.match(releaseAds,/void releaseBanner\(\)\s*\{\s*slot\.removeCallbacks\(loadingTimeout\);\s*slot\.setVisibility\(View\.GONE\)/);
assert.match(releaseAds,/void hide\(\)\s*\{\s*slot\.setVisibility\(View\.GONE\)/);
assert.match(releaseAds,/void failClosed\(\)\s*\{\s*failed\s*=\s*true;\s*releaseBanner\(\)/);
assert.match(releaseAds,/banner\.setAdSize\(AdSize\.BANNER\)/);
assert.ok(releaseAds.includes('label.setText("광고")'));
assert.doesNotMatch(releaseAds,/InterstitialAd|RewardedAd|AppOpenAd/);
console.log('SnakeKit ads: native Home/resume/loaded-only creative visibility, fixed top reservation, no loading touch target, failure/timeout cleanup and privacy permission removals checked');

// Packaging/lint must inspect the actual AGP merged manifest (including
// transitive SDK manifests), not just the release overlay above.
assert.match(gradle,/variant\.artifacts\.get\(SingleArtifact\.MERGED_MANIFEST\.INSTANCE\)/);
assert.match(gradle,/inputs\.file\(mergedManifest\)/);
assert.match(gradle,/\.parse\(mergedManifest\.get\(\)\.asFile\)/);
assert.match(gradle,/element\.tagName\.startsWith\('uses-permission'\)/);
assert.match(gradle,/it\s*==\s*'com\.google\.android\.gms\.permission\.AD_ID'/);
assert.match(gradle,/it\.startsWith\('android\.permission\.ACCESS_ADSERVICES_'\)/);
for(const name of ['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','ACCESS_BACKGROUND_LOCATION','ACCESS_MEDIA_LOCATION','READ_PHONE_STATE','READ_BASIC_PHONE_STATE','READ_PHONE_NUMBERS']){
  assert.ok(gradle.includes('android.permission.'+name),name+' must be forbidden in merged manifests');
}
assert.ok(gradle.includes('if (forbidden) throw new GradleException'));
assert.ok(gradle.includes('permissionNames.containsAll(networkPermissions)'));
assert.ok(gradle.includes("metadata['com.google.android.gms.ads.APPLICATION_ID']"));
assert.ok(gradle.includes("metadata['com.google.android.gms.ads.DELAY_APP_MEASUREMENT_INIT']"));
assert.ok(gradle.includes('permissionNames.any { it in networkPermissions }'));
assert.match(gradle,/\["lint\$\{suffix\}",\s*"assemble\$\{suffix\}",\s*"bundle\$\{suffix\}"\]\.collect\s*\{\s*it\.toString\(\)\s*\}/);
assert.match(gradle,/tasks\.matching\s*\{\s*it\.name in gatedTasks\s*\}/);
assert.match(gradle,/dependsOn verification/);
assert.match(gradle,/dependsOn 'lintRelease',\s*'compileReleaseJavaWithJavac'/);
console.log('SnakeKit ads: real merged-manifest guard required by debug/release lint, assemble and bundle');

assert.match(readFileSync('gradle.properties','utf8'),/^android\.useAndroidX=true$/m);
