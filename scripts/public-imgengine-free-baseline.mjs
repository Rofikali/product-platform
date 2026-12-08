import assert from 'node:assert/strict';
import {readFileSync,lstatSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {gitBlobId,digest} from './scoped-transfer-lib.mjs';
export const imgengineReceipt='migration/public-imgengine-free-baseline.json';
export function verifyImgengineBaseline(root){
 const m=JSON.parse(readFileSync(join(root,imgengineReceipt),'utf8'));
 assert.equal(m.schema,1);assert.equal(m.status,'owner-authorized-existing-public-imgengine-free-baseline-not-release-approved');
 assert.equal(m.source,'Rofikali/imgengine');assert.equal(m.commit,'37161cdbf0c1fa85ad16ce9dda28b6965c4b2d9a');assert.equal(m.tree,'613e427176323bb4926424f9bf7012e48a339be9');
 assert.deepEqual(m.scan,{"run":48058365179,"job":147449679388,"version":"8.24.2","files":134,"bytes":672690,"inventorySha256":"c303abe28c69c19f0df5831b85d14a9bea0202a3acb50fff8beb141d085d7ac1"});
 assert.deepEqual(m.audit,{"lockSha256":"90bf51af745ca94b2febe250d3ac3256df5ed131d3009dd171d695f7efff8b37","counts":{"low":0,"moderate":0,"high":0,"critical":0}});
 assert.deepEqual(m.adaptation,{"path":"imgengine-saas/frontend/scripts/free-security-headers.node-check.mjs","originalBlob":"80cea5f453dcd51e5bb637d2db26cce523eac370","adaptedBlob":"ad8e83d4eaf112f7f96c7ddeede02ea15be8a342","sha256":"e1f0c93ec6b39a9733ce5da1d7445bd40ea81fae9a7089128aeb70576787888a","reason":"Synthetic malformed URL test UUID generated at runtime; retain negative assertion"});
 assert.deepEqual(m.countAdaptation,{"path":"imgengine-saas/frontend/scripts/run-free-static-browser-parallel-experiment.node-test.mjs","originalBlob":"d5d6ce2ca95d09fd3c8f8e95de093e4179abac65","adaptedBlob":"8580a7871b96fe3333d4e86f39f6db45f9b6d961","reason":"Correct stale invocation count: 2 Chromium invocations plus 89 Firefox plus 89 WebKit = 180; preserve all shard assertions"});
 const prefix='imgengine-saas/frontend/',app=join(root,'apps/imgengine-free'),found=[];
 assert.equal(m.records.length,134);assert.equal(m.records.reduce((n,x)=>n+x.size,0),672690);
 function walk(dir,prefix=''){
  const st=lstatSync(dir);assert.ok(st.isDirectory()&&!st.isSymbolicLink());
  for(const n of readdirSync(dir)){const p=join(dir,n),r=prefix+n,s=lstatSync(p);assert.ok(!s.isSymbolicLink());if(s.isDirectory())walk(p,r+'/');else{assert.ok(s.isFile());found.push(r);}}
 }
 walk(app);assert.deepEqual(found.sort(),m.records.map(r=>r.path.slice(prefix.length)).sort());
 const scanRecords=[];
 for(const r of m.records){
  assert.ok(r.path.startsWith(prefix));assert.match(r.path,/^[A-Za-z0-9_.\/-]+$/);assert.ok(!r.path.split('/').some(x=>x==='..'||x==='.'||!x));assert.equal(r.mode,'100644');
  const relative=r.path.slice(prefix.length),p=join(app,relative),bytes=readFileSync(p),s=lstatSync(p);
  assert.equal(bytes.length,r.size);assert.equal(gitBlobId(bytes),r.sha);assert.equal(Boolean(s.mode&0o111),false);
  if(r.path===m.adaptation.path){assert.equal(r.sha,m.adaptation.adaptedBlob);assert.equal(digest(bytes),m.adaptation.sha256);}
  // Reconstruct the exact earlier scanned bytes only for the numeric test correction.
  let scanned=bytes,scannedSha=r.sha;
  if(r.path===m.countAdaptation.path){
   assert.equal(r.sha,m.countAdaptation.adaptedBlob);
   const original=bytes.toString('utf8').replace('all 180 invocations','all 124 invocations').replace('assert.equal(calls.length, 180)','assert.equal(calls.length, 124)');
   scanned=Buffer.from(original);scannedSha=gitBlobId(scanned);assert.equal(scannedSha,m.countAdaptation.originalBlob);assert.equal(scanned.length,r.size);
  }
  scanRecords.push({source:'imgengine',commit:m.commit,tree:m.tree,path:r.path,mode:r.mode,sha:scannedSha,dest:'imgengine-free/'+relative,expectedSize:scanned.length,size:scanned.length,sha256:digest(scanned)});
 }
 assert.equal(digest(Buffer.from(JSON.stringify(scanRecords))),m.scan.inventorySha256,'actual scan inventory identity mismatch');
 return m.records.map(r=>({path:'apps/imgengine-free/'+r.path.slice(prefix.length),mode:r.mode,sha:r.sha}));
}
