import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArgs,inventory,verifyCandidate} from './product-workspace.mjs';
test('explicit product and action allowlist, no deploy/native/unknown arguments',()=>{
 assert.deepEqual(parseArgs(['list']),{action:'list'});
 assert.equal(parseArgs(['build','language-platform']).id,'language-platform');
 assert.equal(parseArgs(['verify','language-platform']).action,'verify');
 assert.equal(parseArgs(['accept','language-platform','--export-candidate']).exportCandidate,true);
 assert.throws(()=>parseArgs(['verify','language-platform','--export-candidate']));
 assert.equal(parseArgs(['accept','imgengine-free','--browser=desktop-firefox']).browser,'desktop-firefox');
 for(const a of [[],['deploy','language-platform'],['check','../outside'],['build','design-platform','--install-browsers'],['accept','design-platform','--browser=desktop-firefox'],['accept','imgengine-free','--browser=unknown'],['accept','language-platform','--install-browsers']])assert.throws(()=>parseArgs(a));
});
test('bounded static artifact inventory rejects symlink, server and missing index',()=>{
 const root=mkdtempSync(join(tmpdir(),'pp-workspace-test-'));
 try{assert.throws(()=>inventory(root));writeFileSync(join(root,'index.html'),'synthetic');assert.equal(inventory(root).files,1);mkdirSync(join(root,'server'));writeFileSync(join(root,'server','index.js'),'synthetic');assert.throws(()=>inventory(root));rmSync(join(root,'server'),{recursive:true});symlinkSync(join(root,'index.html'),join(root,'link.html'));assert.throws(()=>inventory(root));}finally{rmSync(root,{recursive:true,force:true});}
});

test('exported candidate verifies exact tree and rejects changed bytes, product, status and extra files',()=>{
 const root=mkdtempSync(join(tmpdir(),'pp-candidate-test-'));
 try{
  const pub=join(root,'public');mkdirSync(pub);const index=join(pub,'index.html');writeFileSync(index,'synthetic');
  const receipt={schema:1,product:'language-platform',checkoutCommit:'a'.repeat(40),lockSha256:null,mode:'accept',browser:null,...inventory(pub),detachedHeadersSha256:null,status:'candidate-not-release-approved'};
  const path=join(root,'candidate.json'),save=r=>writeFileSync(path,JSON.stringify(r));
  save(receipt);assert.deepEqual(verifyCandidate(root,'language-platform'),receipt);
  writeFileSync(index,'different');assert.throws(()=>verifyCandidate(root,'language-platform'));writeFileSync(index,'synthetic');
  save({...receipt,status:'approved'});assert.throws(()=>verifyCandidate(root,'language-platform'));save(receipt);
  assert.throws(()=>verifyCandidate(root,'design-platform'));
  writeFileSync(join(root,'extra.txt'),'extra');assert.throws(()=>verifyCandidate(root,'language-platform'));rmSync(join(root,'extra.txt'));
  writeFileSync(join(pub,'debug.map'),'synthetic');assert.throws(()=>verifyCandidate(root,'language-platform'));rmSync(join(pub,'debug.map'));
  mkdirSync(join(pub,'nested'));writeFileSync(join(pub,'nested','package.json'),'{}');assert.throws(()=>verifyCandidate(root,'language-platform'));
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('Design acceptance receipt binds detached header bytes outside public tree',()=>{
 const root=mkdtempSync(join(tmpdir(),'pp-design-candidate-test-'));
 try{
  const pub=join(root,'public');mkdirSync(pub);writeFileSync(join(pub,'index.html'),'synthetic');
  const header=join(root,'candidate-headers.txt');writeFileSync(header,'synthetic header');
  const receipt={schema:1,product:'design-platform',checkoutCommit:'a'.repeat(40),lockSha256:'9136f46d247936140771ff38b9b12cc35070c8739a7be8424293ed44ca93e0a0',mode:'accept',browser:null,...inventory(pub),detachedHeadersSha256:createHash('sha256').update('synthetic header').digest('hex'),status:'candidate-not-release-approved'};
  writeFileSync(join(root,'candidate.json'),JSON.stringify(receipt));assert.deepEqual(verifyCandidate(root,'design-platform'),receipt);
  writeFileSync(header,'modified header');assert.throws(()=>verifyCandidate(root,'design-platform'));
 }finally{rmSync(root,{recursive:true,force:true});}
});
