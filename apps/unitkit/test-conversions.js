const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('app/src/main/assets/index.html','utf8');
const conversionScript = html.slice(html.indexOf('const data='), html.indexOf('// UI'));
const { data, convert, fmt, parseAmount } = vm.runInNewContext(
  conversionScript + ';({data,convert,fmt,parseAmount})',
);
function c(cat,a,b,v,expected){const u=data[cat][2];const out=convert(v,u.find(x=>x[0]===a),u.find(x=>x[0]===b),cat);assert.ok(Math.abs(out-expected)<=Math.max(1,Math.abs(expected))*1e-10)}
c('length','in','cm',1,2.54);c('mass','lb','kg',1,.45359237);c('temp','°C','°F',100,212);c('temp','°F','°C',32,0);c('temp','K','°C',0,-273.15);c('area','평','m²',1,400/121);c('volume','gal US','L',1,3.785411784);c('speed','km/h','m/s',36,10);c('time','h','s',1,3600);c('data','MiB','B',1,1048576);c('pressure','atm','Pa',1,101325);c('energy','kWh','J',1,3600000);c('angle','deg','rad',180,Math.PI);c('power','kW','W',1,1000);assert.throws(()=>convert(-274,data.temp[2][0],data.temp[2][2],'temp'));
let n=15;for(const [cat,d] of Object.entries(data)){for(const u of d[2]){const base=d[2][0];assert.ok(Math.abs(convert(convert(10,u,base,cat),base,u,cat)-10)<1e-8);n++}}

for (const [input, expected] of [
  ['  +12.5  ', 12.5],
  ['.5', 0.5],
  ['1.', 1],
  ['−0,5', -0.5],
  ['1,25e+2', 125],
  ['4.5e−3', 0.0045],
  ['-0', -0],
  [String(Number.MAX_VALUE), Number.MAX_VALUE],
]) {
  assert.equal(parseAmount(input), expected, input);
  n++;
}

for (const input of [
  '', ' ', '+', '.', ',', '1e', '1e309', 'NaN', 'Infinity', '0x10',
  '1 000', '1,000.5', '1,000,000', '42kg',
]) {
  assert.throws(() => parseAmount(input), { message: 'input' }, input);
  n++;
}

c('length', 'km', 'km', 1e308, 1e308);
c('length', 'km', 'mi', 1e308, (1000 / 1609.344) * 1e308);
c('temp', '°C', 'K', -273.15, 0);
const millimeters = data.length[2].find(([unit]) => unit === 'mm');
assert.equal(convert(Number.MIN_VALUE, millimeters, millimeters, 'length'), Number.MIN_VALUE);
const [grams, milligrams] = data.mass[2].slice(1, 3);
const subnormalGrams = 2.5e-321;
assert.equal(convert(subnormalGrams, grams, milligrams, 'mass'), subnormalGrams * 1000);
for (const value of [Number.MAX_VALUE, -Number.MAX_VALUE]) {
  const formatted = parseAmount(fmt(value));
  assert.ok(Math.abs(formatted - value) <= Math.abs(value) * 1e-11);
  n++;
}
n += 5;

console.log(n + ' tests passed');

// Verify source-level ads profile isolation; Android release compilation/lint is handled by Gradle.
const gradle=fs.readFileSync('app/build.gradle','utf8');
const manifest=fs.readFileSync('app/src/ad-enabled/AndroidManifest.xml','utf8');
const adapter=fs.readFileSync('app/src/ad-enabled/java/com/unitkit/converter/UnitKitBannerActivity.java','utf8');
const registry=JSON.parse(fs.readFileSync('../registry.json','utf8')).apps.find(a=>a.appId==='unitkit');
assert.equal(registry.monetization.ads,true);
assert.equal(registry.releaseConfiguration.androidProfile,'unitkit-ads');
assert.equal(registry.releaseConfiguration.enabled,false);
assert.match(gradle,/debug\.java\.srcDirs.*banner-off\/java/);
assert.match(gradle,/releaseImplementation 'com\.google\.android\.gms:play-services-ads:/);
assert.match(gradle,/releaseImplementation 'com\.google\.android\.ump:user-messaging-platform:/);
const liveApp=manifest.match(/ca-app-pub-(\d{16})~(\d{10})/);
const liveUnit=gradle.match(/ca-app-pub-(\d{16})\/(\d{10})/);
assert.ok(liveApp&&liveUnit);
assert.equal(liveApp[1],liveUnit[1]);
assert.notEqual(liveApp[1],'3940256099942544');
assert.match(manifest,/<uses-permission\s+android:name="com\.google\.android\.gms\.permission\.AD_ID"\s*\/>/);
assert.match(registry.privacy.notes,/declares AD_ID/);
assert.match(manifest,/DELAY_APP_MEASUREMENT_INIT" android:value="true"/);
assert.match(adapter,/BuildConfig\.UNITKIT_LIVE_ADS \? BuildConfig\.UNITKIT_BANNER_ID : TEST_BANNER/);
assert.match(adapter,/granted=error==null&&consent\.canRequestAds\(\)/);
assert.match(adapter,/if\(!active\|\|!allowed\(\)/);
console.log('UnitKit advertising configuration checks passed');


// In-app policy is rendered for both supported locales, using textContent (no external WebView requests).
const labelsSource=html.slice(html.indexOf('const labels ='), html.indexOf('const own ='));
const policyLabels=vm.runInNewContext(labelsSource+';labels');
for(const lang of ['ko','en']){
  const p=policyLabels[lang];
  assert.match(p.privacyData,/1\.3\.2/);
  assert.match(p.privacyAds,/AdMob/);
  assert.match(p.privacyAds,/UMP/);
  assert.match(p.privacyAds,lang==='ko' ? /광고 ID 권한이 포함됩니다/ : /includes the Android advertising ID permission/);
  assert.match(p.privacyAds,/IP/);
  assert.match(p.privacyConsent,/Google/);
  assert.match(p.privacyGoogle,/TLS/);
  assert.match(p.privacyGoogle,/https:\/\/policies\.google\.com\/privacy/);
  assert.match(p.privacyContact,/1981 Game Studio/);
  assert.match(p.privacyContact,/sdchoi1981@gmail\.com/);
  assert.doesNotMatch(p.privacyData,/1\.1|광고나 분석 도구를 사용하지 않습니다|does not collect or share personal data/i);
}
for(const [label,id] of [['privacyData','privacy-data'],['privacyAds','privacy-ads'],['privacyConsent','privacy-consent'],['privacyGoogle','privacy-google'],['privacySettings','privacy-settings'],['privacyCopy','privacy-copy'],['privacyContact','privacy-contact']]){
  assert.ok(html.includes('id="'+id+'"'));
  assert.ok(html.includes("$('"+id+"').textContent = text."+label+";"));
}
assert.equal(registry.versionName,'1.3.2');
assert.equal(registry.versionCode,8);
assert.match(gradle,/versionName '1\.3\.2'/);
assert.match(gradle,/versionCode 8\b/);
console.log('UnitKit bilingual privacy policy checks passed');

// UnitKit's release is actually minified in the required gate; debug is not.
assert.match(gradle,/release\s*\{\s*minifyEnabled true\s*shrinkResources true/);
assert.match(gradle,/proguard-android-optimize\.txt/);
assert.match(gradle,/dependsOn 'lintRelease', 'verifyUnitKitReleaseOptimization'/);
assert.match(gradle,/androidx\.activity:activity:1\.12\.4/);
assert.match(gradle,/androidx\.fragment:fragment:1\.8\.9/);
assert.match(adapter,/UnitKitWindowInsets\.attach\(root, visible ->/);
assert.match(adapter,/active&&!keyboard&&loaded&&allowed\(\)/);
assert.match(adapter,/getPackageName\(\)\.endsWith\("\.adtest"\)/);
assert.doesNotMatch(adapter,/setDecorFitsSystemWindows/);
console.log('UnitKit R8 and ads-enabled edge-to-edge configuration checks passed');

// Exercise UI event handlers in an offline DOM double (no browser or SDK dependency).
// Browser / Android rendering and native clipboard still require device verification.
class TestElement {
  constructor() {
    this.children=[]; this.attributes={}; this.textContent=''; this.value='';
    this.selectedIndex=0; this.disabled=false; this.hidden=false; this.events={};
    this.classList={toggle:()=>{}};
  }
  setAttribute(k,v){this.attributes[k]=String(v);}
  removeAttribute(k){delete this.attributes[k];}
  append(...elements){for(const element of elements)this.children.push(...(element.fragment?element.children:[element]));}
  replaceChildren(...elements){this.children=[];this.append(...elements);}
  get lastElementChild(){return this.children[this.children.length-1];}
  addEventListener(k,handler){this.events[k]=handler;}
  click(){return (this.onclick||this.events.click)?.();}
  focus(){this.focused=true;}
}
const elements=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,new TestElement()]));
elements.amount.value='1';
elements['settings-page'].hidden=true;
const storage=new Map();
let clipboard='';
const makeFragment=()=>Object.assign(new TestElement(),{fragment:true});
const uiContext=vm.createContext({
  window:{scrollTo:()=>{}},
  document:{
    body:new TestElement(),documentElement:new TestElement(),
    getElementById:id=>elements[id],createElement:()=>new TestElement(),
    createDocumentFragment:makeFragment,
  },
  Option:class extends TestElement{constructor(name){super();this.textContent=name;}},
  navigator:{
    language:'ko-KR',clipboard:{writeText:async value=>{clipboard=value;}},
  },
  localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
});
vm.runInContext(html.slice(html.indexOf('<script>')+8,html.indexOf('</script>')),uiContext);
assert.equal(elements.cats.children.length,12);
assert.equal(elements.result.textContent,'0.001 km');
assert.equal(elements['current-category'].textContent,'길이');
assert.equal(elements['settings-page'].hidden,true);
assert.equal(elements['converter-page'].hidden,false);
assert.match(html, /<section id="settings-page"[^>]* hidden>/);
assert.match(html, /<span class="setting-value" id="app-version">1\.3\.2<\/span>/);
assert.ok(html.indexOf('id="privacy-title"')>html.indexOf('id="settings-page"'));
for(const button of elements.cats.children){
  button.click();
  assert.equal(button.attributes['aria-pressed'],'true');
  assert.equal(elements.copy.disabled,false);
  assert.equal(elements.all.children.filter(row=>row.className==='line is-target').length,1);
}
elements.cats.children[2].click();
elements.amount.value='100';elements.amount.oninput();
assert.equal(elements.result.textContent,'212 °F');
elements.swap.click();
assert.equal(elements.result.textContent,'37.7777777778 °C');
elements.swap.click();
elements.amount.value='-274';elements.amount.oninput();
assert.equal(elements.amount.attributes['aria-invalid'],'true');
assert.equal(elements.copy.disabled,true);
elements.clear.click();
assert.equal(elements.amount.value,'');
assert.equal(elements.amount.focused,true);
assert.equal(elements.clear.disabled,true);
elements.amount.value='25';elements.amount.oninput();
assert.equal(elements.result.textContent,'77 °F');
elements['settings-open'].click();
assert.equal(elements['settings-page'].hidden,false);
assert.equal(elements['converter-page'].hidden,true);
assert.equal(elements['settings-back'].focused,true);
assert.equal(elements['settings-open'].attributes['aria-expanded'],'true');
assert.equal(elements['lang-value'].textContent,'한국어');
assert.equal(elements['theme-value'].textContent,'꺼짐');
elements['privacy-details'].open=true;
elements.lang.click();
assert.equal(elements['current-category'].textContent,'Temperature');
assert.equal(elements['settings-title'].textContent,'Settings');
assert.equal(elements['lang-value'].textContent,'English');
assert.equal(elements['privacy-title'].textContent,'Privacy policy');
assert.equal(elements['settings-page'].hidden,false);
assert.equal(elements.clear.attributes['aria-label'],'Clear input');
elements.theme.click();
assert.equal(elements.theme.attributes['aria-pressed'],'true');
assert.equal(elements['theme-value'].textContent,'On');
elements['settings-back'].click();
assert.equal(elements['settings-page'].hidden,true);
assert.equal(elements['converter-page'].hidden,false);
assert.equal(elements['privacy-details'].open,false);
assert.equal(elements['settings-open'].attributes['aria-expanded'],'false');
assert.equal(elements['settings-open'].focused,true);
assert.equal(elements.amount.value,'25');
assert.equal(elements.result.textContent,'77 °F');
assert.equal(JSON.parse(storage.get('unitkit')).dark,true);
assert.equal(JSON.parse(storage.get('unitkit')).lang,'en');
elements.copy.click().then(()=>{
  assert.equal(clipboard,'77');
  assert.equal(elements.status.textContent,'Copied');
  console.log('UnitKit UI event and settings regression checks passed');
}).catch(error=>{console.error(error);process.exitCode=1;});

assert.ok(gradle.includes("releaseImplementation 'com.google.android.gms:play-services-ads:25.6.0'"));
assert.ok(gradle.includes('kotlin-bom:2.3.21'));
