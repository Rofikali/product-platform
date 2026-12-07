import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorkerExecutor,WorkerJobError} from './index.mjs';
test('requires browser location',()=>assert.throws(()=>createWorkerExecutor('/task.mjs'),e=>e instanceof WorkerJobError&&e.code==='INVALID_URL'));
test('rejects invalid policies and URLs before starting a worker',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'location');
 Object.defineProperty(globalThis,'location',{configurable:true,value:new URL('https://example.invalid/app/')});
 try {
  for(const url of ['https://other.invalid/task.mjs','/task.mjs?x=1','/task.mjs#x','/task.txt','blob:https://example.invalid/a','https://user@example.invalid/task.mjs'])
   assert.throws(()=>createWorkerExecutor(url),e=>e.code==='INVALID_URL');
  for(const policy of [{concurrency:0},{concurrency:5},{timeoutMs:0},{timeoutMs:60001},{maxInputBytes:Infinity},{maxOutputBytes:17*1024*1024}])
   assert.throws(()=>createWorkerExecutor('/task.mjs',policy),e=>e.code==='INVALID_POLICY');
 }finally{if(old)Object.defineProperty(globalThis,'location',old);else delete globalThis.location;}
});
