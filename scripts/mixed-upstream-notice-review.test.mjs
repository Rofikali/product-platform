import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {combineRecords,verifyRecord} from './mixed-upstream-notice-review.mjs';
test('coverage must match exact lock and unique complete package identities',()=>{
 const a={name:'one',version:'1.0.0'},b={name:'two',version:'2.0.0'},lockSha256='a'.repeat(64);
 const leads={status:'review-leads-not-redistribution-clearance',lockSha256,leads:[a,b]};
 const prior={status:'review-leads-not-clearance',sourceRun:1,records:[a]};
 const ext={schema:1,status:'upstream-evidence-not-redistribution-clearance',lockSha256,historical:{sourceRun:1,expectedRecords:1},records:[b]};
 assert.deepEqual(combineRecords(leads,prior,ext),[a,b]);
 assert.throws(()=>combineRecords(leads,prior,{...ext,records:[a]}));
 assert.throws(()=>combineRecords(leads,prior,{...ext,lockSha256:'b'.repeat(64)}));
});
test('exact source manifest and notice blob validation',async()=>{
 const manifest=Buffer.from(JSON.stringify({name:'synthetic',version:'1.0.0'})),notice=Buffer.from('synthetic notice');
 const record={name:'synthetic',version:'1.0.0',repo:'example/example',commit:'a'.repeat(40),status:'exact-version-license-lead',manifest:{name:'synthetic',path:'package.json',blob:gitBlobId(manifest)},notices:[{path:'license',blob:gitBlobId(notice)}]};
 const load=async url=>url.endsWith('/package.json')?manifest:notice;
 assert.equal((await verifyRecord(record,load)).noticeFiles,1);
 await assert.rejects(verifyRecord(record,async()=>Buffer.from('changed bytes')));
 await assert.rejects(verifyRecord({...record,version:'2.0.0'},load));
 await assert.rejects(verifyRecord({...record,repo:'../example'},load));
});

test('upstream scoped-package path accepted, aliases and URL delimiters refused',async()=>{
 const manifest=Buffer.from(JSON.stringify({name:'@example/test',version:'1.0.0'})),notice=Buffer.from('synthetic notice');
 const record={name:'@example/test',version:'1.0.0',repo:'example/example',commit:'a'.repeat(40),status:'exact-version-license-lead',manifest:{name:'@example/test',path:'npm/@example/test/package.json',blob:gitBlobId(manifest)},notices:[{path:'LICENSE',blob:gitBlobId(notice)}]};
 const load=async url=>url.endsWith('/package.json')?manifest:notice;
 assert.equal((await verifyRecord(record,load)).noticeFiles,1);
 for(const path of ['../package.json','/package.json','npm//package.json','npm/%2e%2e/package.json','npm/a?x/package.json','npm/a#x/package.json','npm/@../package.json'])await assert.rejects(verifyRecord({...record,manifest:{...record.manifest,path}},load));
});
