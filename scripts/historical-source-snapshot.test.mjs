import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,readFileSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {parseHistoricalTree,selectHistoricalEntry,validateHistoricalBytes,verifyHistoricalSnapshot,recoverHistoricalProduct,stageHistoricalProduct} from './historical-source-snapshot.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
test('historical lookup refuses symlink, duplicate, escape, mode, blob and byte drift',()=>{
 const b=Buffer.from('old'),sha=gitBlobId(b),path='apps/imgengine-free/page.vue',arch='migration/original-workspace/'+path,record={mode:'100644',sha,size:b.length};
 const line='100644 blob '+sha+'\t'+path+'\0',archive='100644 blob '+sha+'\t'+arch+'\0';
 assert.equal(selectHistoricalEntry(parseHistoricalTree(line),path,record),path);
 assert.equal(selectHistoricalEntry(parseHistoricalTree(line+archive),path,record),arch);
 for(const bad of [line+line,'120000 blob '+sha+'\t'+path+'\0','100644 blob '+sha+'\tapps/../escape\0'])assert.throws(()=>parseHistoricalTree(bad));
 assert.throws(()=>selectHistoricalEntry(parseHistoricalTree(line),path,{...record,mode:'100755'}));
 assert.throws(()=>selectHistoricalEntry(parseHistoricalTree(line),path,{...record,sha:'a'.repeat(40)}));
 assert.throws(()=>selectHistoricalEntry(parseHistoricalTree(line),'apps/../escape',record));
 validateHistoricalBytes(b,record);assert.throws(()=>validateHistoricalBytes(Buffer.from('new'),record));assert.throws(()=>validateHistoricalBytes(b,{...record,size:4}));
});
test('all 261 real historical records recover from immutable Git objects without current app reads',()=>{
 const {records,summary}=verifyHistoricalSnapshot(root);
 assert.equal(summary.publicationAuthorized,false);assert.equal(summary.products['language-platform'].records,43);assert.equal(summary.products['design-platform'].records,84);assert.equal(summary.products['imgengine-free'].records,134);
 const dir=mkdtempSync(join(tmpdir(),'pp-historical-proof-'));
 try{
  for(const [id,rows] of Object.entries(records)){
   const dest=join(dir,id);mkdirSync(dest);recoverHistoricalProduct(records,id,dest);
   for(const r of rows)assert.equal(gitBlobId(readFileSync(join(dest,r.relative))),r.sha);
   assert.throws(()=>recoverHistoricalProduct(records,id,dest));
  }
  const bad=join(dir,'unsafe');mkdirSync(bad);
  const first=records['imgengine-free'].find(r=>r.relative.includes('/'));
  const fake={...records,'imgengine-free':[first,...records['imgengine-free'].filter(r=>r!==first)]};
  symlinkSync(dir,join(bad,first.relative.split('/')[0]));assert.throws(()=>recoverHistoricalProduct(fake,'imgengine-free',bad),/destination must be empty/);
  const stage=join(dir,'new-stage');const result=stageHistoricalProduct(root,'imgengine-free',stage);assert.equal(result.records,134);
  for(const r of records['imgengine-free'])assert.equal(gitBlobId(readFileSync(join(stage,r.relative))),r.sha);
  assert.throws(()=>stageHistoricalProduct(root,'imgengine-free',stage),/destination must be empty/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
