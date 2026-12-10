import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildPortal} from './product-portal.mjs';
import {launcherRights} from './four-site-final-review.mjs';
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
