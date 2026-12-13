import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openBrowserStorage,StoragePolicyError} from './index.mjs';
const rejects=(p,code)=>assert.rejects(p,e=>e instanceof StoragePolicyError&&e.code===code);
test('reject unknown product namespace',()=>rejects(openBrowserStorage('other'),'INVALID_NAMESPACE'));
test('reject invalid budgets before opening storage',async()=>{
 for(const options of [{maxRecords:0},{maxRecords:129},{maxRecordBytes:Infinity},{maxTotalBytes:9*1024*1024},{maxTotalBytes:1.5}])
  await rejects(openBrowserStorage('design-platform',options),'INVALID_POLICY');
});
test('explicitly unavailable outside browser IndexedDB',()=>rejects(openBrowserStorage('language-platform'),'UNAVAILABLE'));

test('accounting namespace accepts only the one-record 2 MiB policy',async()=>{
 await rejects(openBrowserStorage('accounting-platform'),'UNAVAILABLE');
 for(const options of [{maxRecords:2},{maxRecordBytes:2*1024*1024+1},{maxTotalBytes:2*1024*1024+1}])
  await rejects(openBrowserStorage('accounting-platform',options),'INVALID_POLICY');
});
