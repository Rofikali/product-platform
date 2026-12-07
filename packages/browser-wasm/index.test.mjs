import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compileVerifiedWasm,fetchVerifiedWasm} from './index.mjs';
// (module (func (export "add") (param i32 i32) (result i32) local.get 0 local.get 1 i32.add))
const add=Uint8Array.from([0,97,115,109,1,0,0,0,1,7,1,96,2,127,127,1,127,3,2,1,0,7,7,1,3,97,100,100,0,0,10,9,1,7,0,32,0,32,1,106,11]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const p={sha256:sha(add),exports:['add']};
test('verified module executes after explicit instantiation',async()=>{
 const module=await compileVerifiedWasm(add,p);
 const instance=await WebAssembly.instantiate(module,{});
 assert.equal(instance.exports.add(19,23),42);
});
test('hash mismatch and malformed binary denied',async()=>{
 await assert.rejects(compileVerifiedWasm(add,{...p,sha256:'0'.repeat(64)}),/integrity/);
 const bad=add.subarray(0,add.length-1);
 await assert.rejects(compileVerifiedWasm(bad,{...p,sha256:sha(bad)}),/Invalid WASM binary/);
});
test('size, export contract and policy denied',async()=>{
 await assert.rejects(compileVerifiedWasm(add,{...p,maxBytes:8}),/size/);
 await assert.rejects(compileVerifiedWasm(add,{...p,exports:['other']}),/export contract/);
 assert.throws(()=>compileVerifiedWasm(add,{...p,exports:['add','add']}),/export contract/);
 assert.throws(()=>compileVerifiedWasm(add,{...p,maxBytes:5*1024*1024}),/limit/);
});
test('caller mutation cannot alter verified copy',async()=>{
 const mutable=new Uint8Array(add);
 const pending=compileVerifiedWasm(mutable,p);
 mutable.fill(0);
 const instance=await WebAssembly.instantiate(await pending,{});
 assert.equal(instance.exports.add(1,2),3);
});
test('browser fetch API refuses absent browser origin',async()=>{
 await assert.rejects(fetchVerifiedWasm('/add.wasm',p),/location required/);
});
