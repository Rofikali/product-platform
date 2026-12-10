import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {verifyCanonicalRoot,copyOriginalProduct,copyCanonicalProduct,canonicalAppPaths,originalPath,archives} from './canonical-root-workspace.mjs';
import {verifyLanguageBaseline} from './public-language-baseline.mjs';
import {verifyDesignBaseline} from './public-design-baseline.mjs';
import {verifyImgengineBaseline} from './public-imgengine-free-baseline.mjs';
import {gitBlobId} from './scoped-transfer-lib.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
test('canonical root uses exact durable lock and all thirteen archived original configuration and source blobs',()=>{
 const {pin}=verifyCanonicalRoot(root);
 assert.equal(pin.lock.gitBlob,gitBlobId(readFileSync(join(root,'pnpm-lock.yaml'))));
 assert.equal(Object.keys(archives).length,13);
 for(const [p,sha] of Object.entries(archives))assert.equal(gitBlobId(readFileSync(join(root,originalPath(p)))),sha);
});
test('all historical application bytes reconstructed exactly without installing legacy dependencies',()=>{
 const temp=mkdtempSync(join(tmpdir(),'pp-legacy-recovery-'));
 try{
  const sets=[['apps/language-platform',verifyLanguageBaseline(root)],['apps/design-platform',verifyDesignBaseline(root)],['apps/imgengine-free',verifyImgengineBaseline(root)]];
  assert.equal(sets.reduce((n,[,r])=>n+r.length,0),261);
  assert.equal(canonicalAppPaths(sets.flatMap(([,r])=>r.map(x=>x.path))).length,259);
  for(const [app,records] of sets){const dest=join(temp,app);copyOriginalProduct(root,app,dest,records);for(const r of records)assert.equal(gitBlobId(readFileSync(join(dest,r.path.slice(app.length+1)))),r.sha);}
  assert.equal(existsSync(join(temp,'apps/language-platform/package.json')),false);
  assert.ok(existsSync(join(temp,'apps/imgengine-free/pnpm-lock.yaml')));
  assert.ok(existsSync(join(temp,'apps/design-platform/web/pnpm-lock.yaml')));
 }finally{rmSync(temp,{recursive:true,force:true});}
});

test('canonical copy uses actual adapted Design source and root-pinned manifests, not historical overlays',()=>{
 const temp=mkdtempSync(join(tmpdir(),'pp-canonical-copy-'));
 try{
  const records=verifyDesignBaseline(root),app='apps/design-platform',dest=join(temp,app);
  copyCanonicalProduct(root,app,dest,records);
  for(const p of ['web/pages/index.vue','web/nuxt.config.ts','web/package.json'])assert.deepEqual(readFileSync(join(dest,p)),readFileSync(join(root,app,p)));
  assert.equal(existsSync(join(dest,'web/pnpm-lock.yaml')),false);
  assert.equal(gitBlobId(readFileSync(join(dest,'web/pages/index.vue'))),'fd7151ed3d19539ff0b8b8ecee1076c0781f7967');
 }finally{rmSync(temp,{recursive:true,force:true});}
});
