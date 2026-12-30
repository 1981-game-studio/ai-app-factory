import test from 'node:test';
import assert from 'node:assert/strict';
import { androidReleaseProfile } from './android-release-profile.mjs';
const app=(id,ads,profile)=>({appId:id,monetization:{ads},releaseConfiguration:{androidProfile:profile}});
test('offline profile remains default',()=>assert.equal(androidReleaseProfile(app('datekit',false,undefined)),'offline'));
test('monetized PassportKit requires explicit matching profile',()=>{
 assert.equal(androidReleaseProfile(app('passportkit',true,'passport-ads')),'passport-ads');
 for(const bad of [app('passportkit',true,undefined),app('passportkit',false,'passport-ads'),app('unitkit',true,'passport-ads'),app('passportkit',false,'unknown')]) assert.throws(()=>androidReleaseProfile(bad),/do not match/);
});

test('UnitKit release requires its own monetized profile',()=>{
 assert.equal(androidReleaseProfile(app('unitkit',true,'unitkit-ads')),'unitkit-ads');
 for(const bad of [app('unitkit',false,undefined),app('unitkit',true,undefined),app('unitkit',false,'unitkit-ads'),app('datekit',true,'unitkit-ads')]) assert.throws(()=>androidReleaseProfile(bad),/do not match/);
});

test('PhotoKit release requires its own monetized profile',()=>{
 assert.equal(androidReleaseProfile(app('photokit',true,'photokit-ads')),'photokit-ads');
 for(const bad of [app('photokit',false,undefined),app('photokit',true,undefined),app('photokit',false,'photokit-ads'),app('datekit',true,'photokit-ads'),app('unitkit',true,'photokit-ads')]) assert.throws(()=>androidReleaseProfile(bad),/do not match/);
});
