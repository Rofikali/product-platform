import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {makeBuildInventory,compareBuildInventories,writeBuildInventory,readBuildInventory,validateBuildInventory} from './build-drift-observation.mjs';
const inputs={checkoutCommit:'a'.repeat(40),lockSha256:'b'.repeat(64),node:'v24.23.0',pnpm:'12.26.0',currentSource:Object.fromEntries(['design-platform','imgengine-free','language-platform'].map(id=>[id,{files:1,bytes:1,inventorySha256:'c'.repeat(64)}]))};
test('same input exact row drift classified without normalizing or claiming reproducibility',()=>{
 const root=mkdtempSync(join(tmpdir(),'pp-build-drift-'));
 try{
  const a=join(root,'a'),b=join(root,'b'),out=join(root,'evidence');
  for(const dir of [a,b]){mkdirSync(join(dir,'_nuxt/builds/meta'),{recursive:true});writeFileSync(join(dir,'index.html'),'unchanged');writeFileSync(join(dir,'_headers'),dir===a?'a':'b');writeFileSync(join(dir,'_nuxt/builds/meta',dir===a?'aaa.json':'bbb.json'),'metadata');}
  const first=makeBuildInventory(a,inputs),next=makeBuildInventory(b,inputs);
  writeBuildInventory(out,first);assert.deepEqual(readBuildInventory(out,inputs),first);assert.throws(()=>writeBuildInventory(out,first));
  assert.equal(compareBuildInventories(first,first,inputs,'desktop-firefox').identical,true);
  const result=compareBuildInventories(first,next,inputs,'mobile-chromium');
  assert.equal(result.identical,false);assert.deepEqual(result.counts,{added:1,removed:1,modified:1});assert.equal(result.unchanged,1);
  assert.ok(result.changes.some(x=>x.category==='security-policy'));assert.equal(result.changes.filter(x=>x.category==='nuxt-build-metadata').length,2);
  assert.throws(()=>readBuildInventory(out,{...inputs,checkoutCommit:'d'.repeat(40)}));
  assert.throws(()=>compareBuildInventories(first,next,inputs,'all'));
  const tampered=structuredClone(first);tampered.rows[0].sha256='d'.repeat(64);assert.throws(()=>validateBuildInventory(tampered,inputs));
  const unsafe=structuredClone(first);unsafe.rows[0].path='../secret';assert.throws(()=>validateBuildInventory(unsafe,inputs));
  const badTree=structuredClone(first);badTree.tree.sha256='d'.repeat(64);assert.throws(()=>validateBuildInventory(badTree,inputs),/tree digest mismatch/);
  mkdirSync(join(a,'foo'));writeFileSync(join(a,'foo','entry'),'nested');writeFileSync(join(a,'foo.txt'),'sibling');
  const nested=makeBuildInventory(a,inputs);assert.deepEqual(validateBuildInventory(nested,inputs),nested);
 }finally{rmSync(root,{recursive:true,force:true});}
});
