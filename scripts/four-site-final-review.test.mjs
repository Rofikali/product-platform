import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildPortal} from './product-portal.mjs';
import {launcherRights,reconcileProviderRights} from './four-site-final-review.mjs';
test('actual generated launcher rights cover exact five public files without approval',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-launcher-rights-'));
 try{
  const pub=join(dir,'public');buildPortal(pub);
  const rows=launcherRights(pub);assert.equal(rows.length,5);
  assert.ok(rows.every(r=>r.reviewStatus==='pending-review'&&r.sha256.length===64));
  assert.equal(rows.find(r=>r.path==='tokens.css').sourcePath,'packages/design-system/tokens.css');
  assert.equal(rows.find(r=>r.path==='_headers').reviewTask,'review-provider-policy');
  writeFileSync(join(pub,'extra.js'),'unexpected');assert.throws(()=>launcherRights(pub));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

import {digest} from './scoped-transfer-lib.mjs';
test('exact provider inventory covers detached Design policy and rejects omitted, extra or changed bytes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-provider-rights-'));
 try{
  const pub=join(dir,'public');mkdirSync(pub);
  const bytes=Buffer.from('<h1>Design</h1>'),policy=Buffer.from('/*\n  X-Robots-Tag: noindex, nofollow\n');
  writeFileSync(join(pub,'index.html'),bytes);
  const unified=[{path:'index.html',bytes:bytes.length,sha256:digest(bytes),reviewStatus:'pending-review'}];
  assert.throws(()=>reconcileProviderRights('design-platform',pub,unified));
  writeFileSync(join(pub,'_headers'),policy);
  const additions=reconcileProviderRights('design-platform',pub,unified);
  assert.equal(additions.length,1);assert.equal(additions[0].path,'_headers');assert.equal(additions[0].sha256,digest(policy));
  assert.equal(additions[0].reviewTask,'review-provider-policy');assert.equal(additions[0].reviewStatus,'pending-review');
  assert.throws(()=>reconcileProviderRights('imgengine-free',pub,unified));
  assert.throws(()=>reconcileProviderRights('design-platform',pub,[...unified,...unified]));
  assert.throws(()=>reconcileProviderRights('design-platform',pub,[...unified,{...unified[0],path:'missing.js'}]));
  writeFileSync(join(pub,'extra.js'),'unexpected');assert.throws(()=>reconcileProviderRights('design-platform',pub,unified));rmSync(join(pub,'extra.js'));
  writeFileSync(join(pub,'index.html'),Buffer.from('<h1>Change</h1>'));assert.throws(()=>reconcileProviderRights('design-platform',pub,unified));
  writeFileSync(join(pub,'index.html'),bytes);
  const all=[...unified,{path:'_headers',bytes:policy.length,sha256:digest(policy),reviewStatus:'pending-review'}];
  assert.deepEqual(reconcileProviderRights('imgengine-free',pub,all),[]);
  assert.deepEqual(reconcileProviderRights('language-platform',pub,all),[]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
