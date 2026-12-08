import assert from 'node:assert/strict';
import {readFileSync,lstatSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {gitBlobId,digest} from './scoped-transfer-lib.mjs';
export const designReceipt='migration/public-design-baseline.json';
export function verifyDesignBaseline(root){
 const m=JSON.parse(readFileSync(join(root,designReceipt),'utf8'));
 assert.equal(m.schema,1);assert.equal(m.status,'owner-authorized-existing-public-design-baseline-not-release-approved');
 assert.equal(m.source,'Rofikali/design-platform');assert.equal(m.commit,'07100cae537fd5aba05580dd128c44d9f22920e4');assert.equal(m.tree,'c2b72d2e3366a21dc1d839b011cd2237b043ffd8');
 assert.deepEqual(m.scan,{"run":48056843232,"job":147444449450,"version":"8.24.2","files":84,"bytes":690521,"inventorySha256":"dba7fd5858ee8a210b72756e27ff2ffd01e049d9eea03119c4f6aab192815d27"});
 assert.deepEqual(m.audit,{"lockSha256":"9136f46d247936140771ff38b9b12cc35070c8739a7be8424293ed44ca93e0a0","counts":{"low":0,"moderate":0,"high":0,"critical":0}});
 assert.equal(m.records.length,84);assert.equal(m.records.reduce((n,x)=>n+x.size,0),690521);
 const app=join(root,'apps/design-platform'),found=[];
 function walk(dir,prefix=''){
  const st=lstatSync(dir);assert.ok(st.isDirectory()&&!st.isSymbolicLink());
  for(const n of readdirSync(dir)){const p=join(dir,n),r=prefix+n,s=lstatSync(p);assert.ok(!s.isSymbolicLink());if(s.isDirectory())walk(p,r+'/');else{assert.ok(s.isFile());found.push(r);}}
 }
 walk(app);assert.deepEqual(found.sort(),m.records.map(r=>r.path).sort());
 const scanRecords=[];
 for(const r of m.records){
  assert.match(r.path,/^(?:web|fixtures)\/[A-Za-z0-9_.\/-]+$/);assert.ok(!r.path.split('/').some(x=>x==='..'||x==='.'||!x));assert.equal(r.mode,'100644');
  const p=join(app,r.path),bytes=readFileSync(p),s=lstatSync(p);assert.equal(bytes.length,r.size);assert.equal(gitBlobId(bytes),r.sha);assert.equal(Boolean(s.mode&0o111),false);
  scanRecords.push({source:'design-platform',commit:m.commit,tree:m.tree,path:r.path,mode:r.mode,sha:r.sha,dest:'design-platform/'+r.path,expectedSize:r.size,size:r.size,sha256:digest(bytes)});
 }
 assert.equal(digest(Buffer.from(JSON.stringify(scanRecords))),m.scan.inventorySha256,'actual scan inventory identity mismatch');
 return m.records.map(r=>({path:'apps/design-platform/'+r.path,mode:r.mode,sha:r.sha}));
}
