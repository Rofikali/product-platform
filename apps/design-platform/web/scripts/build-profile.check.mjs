import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildProfile,validationAlias} from '../build-profile.mjs';
import * as staticAdapter from '../utils/wasm-adapter-static.mjs';
test('explicit profile, legacy default and unknown value refusal',()=>{
 assert.equal(buildProfile('legacy'),'legacy');
 assert.equal(buildProfile('static'),'static');
 for(const bad of ['','STATIC','wasm','production'])assert.throws(()=>buildProfile(bad));
 assert.match(validationAlias('legacy')['#dp-validation-engine'],/wasm-adapter-legacy\.mjs$/);
 assert.match(validationAlias('static')['#dp-validation-engine'],/wasm-adapter-static\.mjs$/);
 assert.throws(()=>validationAlias('bad'));
});
test('static adapter reports unavailable, does not counterfeit WASM validation',async()=>{
 for(const name of ['loadWasmValidator','loadTypographyWasm','loadLayoutWasm'])assert.equal(await staticAdapter[name](),null);
});
