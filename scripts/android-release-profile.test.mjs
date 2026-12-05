import test from 'node:test';
import assert from 'node:assert/strict';
import { androidReleaseProfile } from './android-release-profile.mjs';
const app=(id,ads,profile)=>({appId:id,monetization:{ads},releaseConfiguration:{androidProfile:profile}});
test('offline profile remains default',()=>assert.equal(androidReleaseProfile(app('unitkit',false,undefined)),'offline'));
test('monetized PassportKit requires explicit matching profile',()=>{
 assert.equal(androidReleaseProfile(app('passportkit',true,'passport-ads')),'passport-ads');
 for(const bad of [app('passportkit',true,undefined),app('passportkit',false,'passport-ads'),app('unitkit',true,'passport-ads'),app('passportkit',false,'unknown')]) assert.throws(()=>androidReleaseProfile(bad),/do not match/);
});
