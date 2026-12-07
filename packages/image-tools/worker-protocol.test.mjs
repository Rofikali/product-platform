import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pack,unpack} from './worker-protocol.mjs';
test('binary envelope round trip and malformed header rejection',()=>{
 const original=Uint8Array.from([1,2,3]);
 const buffer=pack({version:1},original.buffer),decoded=unpack(buffer);
 assert.deepEqual(decoded.meta,{version:1});assert.deepEqual(new Uint8Array(decoded.payload),original);
 for(const value of [new ArrayBuffer(0),new ArrayBuffer(8),new Uint8Array(8)])assert.throws(()=>unpack(value));
 assert.throws(()=>pack({large:'x'.repeat(2048)},original.buffer));
 assert.throws(()=>pack({},new ArrayBuffer(16*1024*1024)));
});
