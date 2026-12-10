import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {verifyCanonicalRoot,canonicalAppPaths,originalPath,archives} from './canonical-root-workspace.mjs';
import {verifyHistoricalSnapshot,stageHistoricalProduct} from './historical-source-snapshot.mjs';
import {copyCurrentApps,verifyCopiedCurrentApps,referenceDelta,readReferenceFile} from './current-app-source.mjs';
import {gitBlobId} from './scoped-transfer-lib.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
test('canonical root preserves exact durable lock and all fourteen archived original configuration and source blobs',()=>{
 const {pin,historical,currentSource}=verifyCanonicalRoot(root);
 assert.equal(pin.lock.gitBlob,gitBlobId(readFileSync(join(root,'pnpm-lock.yaml'))));
 assert.equal(Object.keys(archives).length,14);assert.equal(historical.summary.publicationAuthorized,false);assert.ok(currentSource);
 for(const [p,sha] of Object.entries(archives))assert.equal(gitBlobId(readFileSync(join(root,originalPath(p)))),sha);
});
test('all historical application bytes reconstruct exactly from independent immutable Git objects',()=>{
 const temp=mkdtempSync(join(tmpdir(),'pp-legacy-recovery-'));
 try{
  const {records}=verifyHistoricalSnapshot(root);
  assert.equal(Object.values(records).flat().length,261);
  assert.equal(canonicalAppPaths(Object.values(records).flat().map(x=>x.path)).length,259);
  for(const [id,rows] of Object.entries(records)){const dest=join(temp,id);stageHistoricalProduct(root,id,dest);for(const r of rows)assert.equal(gitBlobId(readFileSync(join(dest,r.relative))),r.sha);}
  assert.equal(existsSync(join(temp,'language-platform/package.json')),false);
  assert.ok(existsSync(join(temp,'imgengine-free/pnpm-lock.yaml')));
  assert.ok(existsSync(join(temp,'design-platform/web/pnpm-lock.yaml')));
 }finally{rmSync(temp,{recursive:true,force:true});}
});
test('current copy exactly matches current tracked inventory, reference Design overlay remains pinned',()=>{
 const temp=mkdtempSync(join(tmpdir(),'pp-canonical-copy-'));
 try{
  const {current,currentSource}=verifyCanonicalRoot(root);copyCurrentApps(current,temp);
  assert.deepEqual(verifyCopiedCurrentApps(current,temp),currentSource);
  assert.equal(existsSync(join(temp,'apps/design-platform/web/pnpm-lock.yaml')),false);
  assert.equal(gitBlobId(readReferenceFile(root,'apps/design-platform/web/pages/index.vue')),'d141f3326799015fe1c89c49592a1ff67f8daf26');
 }finally{rmSync(temp,{recursive:true,force:true});}
});
test('real isolated checkout permits staged current edit/add/delete, preserves historical evidence, denies root/receipt drift',()=>{
 const temp=mkdtempSync(join(tmpdir(),'pp-mutable-proof-')),clone=join(temp,'repo');
 const git=(cwd,...args)=>execFileSync('git',args,{cwd,stdio:['ignore','pipe','pipe'],timeout:60000,maxBuffer:4*1024*1024}).toString('utf8');
 try{
  const sha=git(root,'rev-parse','HEAD').trim();
  git(temp,'clone','--local','--no-hardlinks','--no-checkout',root,clone);git(clone,'checkout','--detach',sha);
  const before=verifyCanonicalRoot(clone),prior=referenceDelta(clone,before.current);
  const change='apps/imgengine-free/utils/api-errors.ts',add='apps/imgengine-free/utils/maintenance-fixture-only.test.ts',remove='apps/imgengine-free/utils/api-errors.test.ts';
  assert.ok(!existsSync(join(clone,add)));assert.ok(existsSync(join(clone,change))&&existsSync(join(clone,remove)));
  writeFileSync(join(clone,change),Buffer.concat([readFileSync(join(clone,change)),Buffer.from('\n// isolated maintenance verification fixture\n')]));
  writeFileSync(join(clone,add),'// isolated maintenance verification fixture\n',{flag:'wx'});
  rmSync(join(clone,remove));git(clone,'add','-A','apps');
  const after=verifyCanonicalRoot(clone);assert.deepEqual(after.historical.summary,before.historical.summary);
  assert.equal(after.currentSource['imgengine-free'].files,before.currentSource['imgengine-free'].files);
  assert.notEqual(after.currentSource['imgengine-free'].inventorySha256,before.currentSource['imgengine-free'].inventorySha256);
  const delta=referenceDelta(clone,after.current);assert.ok(delta.added.includes(add)&&delta.modified.includes(change)&&delta.deleted.includes(remove));
  assert.deepEqual(after.currentSource['language-platform'],before.currentSource['language-platform']);
  assert.deepEqual(after.currentSource['design-platform'],before.currentSource['design-platform']);
  execFileSync(process.execPath,['scripts/public-portfolio.mjs'],{cwd:clone,stdio:'pipe',timeout:60000});
  const receipt='migration/public-imgengine-free-baseline.json',original=readFileSync(join(clone,receipt));
  writeFileSync(join(clone,receipt),Buffer.concat([original,Buffer.from(' ')]));git(clone,'add',receipt);
  assert.throws(()=>verifyCanonicalRoot(clone));writeFileSync(join(clone,receipt),original);git(clone,'add',receipt);
  const manifest='apps/imgengine-free/package.json',old=readFileSync(join(clone,manifest));writeFileSync(join(clone,manifest),Buffer.concat([old,Buffer.from(' ')]));git(clone,'add',manifest);assert.throws(()=>verifyCanonicalRoot(clone));
 }finally{rmSync(temp,{recursive:true,force:true});}
});
