import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {gitBlobId} from './scoped-transfer-lib.mjs';
const root=new URL('../',import.meta.url);
const read=p=>JSON.parse(readFileSync(new URL(p,root)));
const key=x=>x.name+'@'+x.version;
export function combineRecords(leads,prior,extension){
 assert.equal(leads.status,'review-leads-not-redistribution-clearance');
 assert.equal(prior.status,'review-leads-not-clearance');
 assert.equal(extension.schema,1);assert.equal(extension.status,'upstream-evidence-not-redistribution-clearance');
 assert.equal(extension.lockSha256,leads.lockSha256);
 assert.equal(extension.historical.sourceRun,prior.sourceRun);assert.equal(extension.historical.expectedRecords,prior.records.length);
 const records=[...prior.records,...extension.records].sort((a,b)=>key(a).localeCompare(key(b),'en'));
 assert.equal(records.length,new Set(records.map(key)).size);
 assert.deepEqual(records.map(key),leads.leads.map(key).sort((a,b)=>a.localeCompare(b,'en')));
 return records;
}
const sha=/^[a-f0-9]{40}$/;
function validatePath(path){assert.ok(typeof path==='string'&&path.length<=512&&path.split('/').every(x=>/^(?:[A-Za-z0-9_.-]+|@[A-Za-z0-9_-]+)$/.test(x)&&x!=='.'&&x!=='..'),'invalid upstream path');}
async function readPublic(url){
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{accept:'application/octet-stream'}});
 assert.equal(response.status,200,'upstream evidence unavailable');
 const reader=response.body.getReader();let total=0;const chunks=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;assert.ok(total<=1024*1024,'upstream evidence exceeds limit');chunks.push(Buffer.from(value));}}
 finally{await reader.cancel();}
 assert.ok(total>0);return Buffer.concat(chunks);
}
export async function verifyRecord(r,load=readPublic){
 assert.match(r.repo,/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);assert.ok(r.repo.split('/').every(x=>x!=='.'&&x!=='..'));assert.match(r.commit,sha);
 assert.ok(['exact-version-license-lead','family-version-license-lead','incomplete-license-text'].includes(r.status));
 const get=async file=>{validatePath(file.path);assert.match(file.blob,sha);const bytes=await load('https://raw.githubusercontent.com/'+r.repo+'/'+r.commit+'/'+file.path);assert.ok(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=1024*1024);assert.equal(gitBlobId(bytes),file.blob,'upstream blob mismatch');return bytes;};
 const manifest=JSON.parse(await get(r.manifest));assert.equal(manifest.name,r.manifest.name);assert.equal(manifest.version,r.version);
 if(r.status==='exact-version-license-lead')assert.equal(manifest.name,r.name);
 if(r.status!=='incomplete-license-text')assert.ok(r.notices.length>0);
 for(const notice of r.notices)await get(notice);
 return {name:r.name,version:r.version,status:r.status,noticeFiles:r.notices.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,2);
 const leads=read('migration/mixed-lock-verified/notice-leads.json'),prior=read('engineering/dependencies/upstream-notice-review.json'),extension=read('migration/mixed-lock-verified/upstream-review.json'),pin=read('migration/mixed-lock-verified/pin.json');
 assert.equal(extension.lockSha256,pin.lock.sha256);assert.equal(extension.historical.path,'engineering/dependencies/upstream-notice-review.json');
 const records=combineRecords(leads,prior,extension);
 for(const record of records)console.log('UPSTREAM_NOTICE_EVIDENCE '+JSON.stringify(await verifyRecord(record)));
 console.log('UPSTREAM_NOTICE_REVIEW_PASS '+JSON.stringify({identities:records.length,status:extension.status}));
}
