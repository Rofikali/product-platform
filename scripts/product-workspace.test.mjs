import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArgs,inventory,verifyCandidate,applyHistoricalImgengineSecurityOverlay,applyHistoricalImgengineManifestOverlay,applyCurrentImgengineSecurityOverlay,applyCurrentImgengineManifestOverlay,applyHistoricalDesignSecurityOverlay,applyHistoricalDesignManifestOverlay,adaptDesignMinimatchProbe,adaptDesignStaticBuildGuard,inspectHistoricalImgengineOutput} from './product-workspace.mjs';
test('historical browser report and static assets stay separate from build-time bindings',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-browser-notices-'));
 try{
  const inspect=()=>inspectHistoricalImgengineOutput(dir);
  const report=join(dir,'_nuxt','third-party-licenses.txt');
  mkdirSync(join(dir,'_nuxt'));
  writeFileSync(join(dir,'index.html'),'synthetic');
  assert.throws(inspect,/missing client dependency report/);
  const workerNotices=['@pdf-lib/standard-fonts@1.0.0 (MIT)','@pdf-lib/upng@1.0.1 (MIT)',
   'pako@1.0.11 ((MIT AND Zlib))','pdf-lib@1.17.1 (MIT)','tslib@1.14.1 (0BSD)'];
  const base='# Licenses\n\n## vue - 3.5.0 (MIT)\n\nExample notice\n'+
   workerNotices.map(p=>'## PDF worker dependency: '+p+'\n').join('')+'Font metrics and upstream attribution\n';
  for(const invalid of ['','# Licenses\n','# Licenses\n## invalid\n'+base,base+'## vue - invalid\n',
   base.replace('tslib@1.14.1','tslib@2.9.1'),base.replace('Font metrics and upstream attribution',''),
   base.replace('## PDF worker dependency: pdf-lib','pdf-lib'),base+'## PDF worker dependency: vite@8.3.7 (MIT)\n',
   base+'## vite\n',base+'## vue - 3.5.0\n',
   base+'## @napi-rs/wasm-runtime - 1.2.6 (MIT)\n',base+'## semver - 7.8.6 (ISC)\n']){
   writeFileSync(report,invalid);assert.throws(inspect);
  }
  writeFileSync(report,base);
  assert.deepEqual(inspect(),{summary:inventory(dir),packages:['vue@3.5.0'],workerNotices,
   licenseSha256:createHash('sha256').update(base).digest('hex'),publicationAuthorized:false});
  writeFileSync(report,base+'## @vue/shared - 3.5.0 (MIT)\n');
  assert.deepEqual(inspect().packages,['vue@3.5.0','@vue/shared@3.5.0']);
  for(const [name,bytes] of [['module.node','dummy'],['renamed.txt',Buffer.from('7f454c46','hex')],
   ['example.dat',Buffer.from('0061736d01000000','hex')],['loader.js','@rolldown/binding-wasm32-wasi'],
   ['other.js','data:application/wasm;base64,AGFzbQEAAAA='],['a.gz','123']]){
    const asset=join(dir,name);writeFileSync(asset,bytes);assert.throws(inspect);rmSync(asset);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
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
  const receipt={schema:1,product:'design-platform',checkoutCommit:'a'.repeat(40),lockSha256:'aee894e5e7c6c1475f498781795428b43a13c0d9190252033b48739078425bd8',mode:'accept',browser:null,...inventory(pub),detachedHeadersSha256:createHash('sha256').update('synthetic header').digest('hex'),status:'candidate-not-release-approved'};
  writeFileSync(join(root,'candidate.json'),JSON.stringify(receipt));assert.deepEqual(verifyCandidate(root,'design-platform'),receipt);
  writeFileSync(header,'modified header');assert.throws(()=>verifyCandidate(root,'design-platform'));
 }finally{rmSync(root,{recursive:true,force:true});}
});


test('historical IMGENGINE security overlay retains immutable source and binds the patched lock',()=>{
 const source=readFileSync(new URL('../migration/original-workspace/apps/imgengine-free/pnpm-lock.yaml',import.meta.url));
 const profile=JSON.parse(readFileSync(new URL('../engineering/product-workspace.json',import.meta.url),'utf8')).products['imgengine-free'];
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const before=hash(source),effective=applyHistoricalImgengineSecurityOverlay(source);
 assert.equal(before,profile.historicalLockSha256);assert.equal(hash(source),before);
 assert.equal(hash(effective),profile.securityOverlay.effectiveLockSha256);
 assert.ok(effective.toString().includes('  vite@8.3.7:'));
 assert.ok(effective.toString().includes('  rolldown@1.2.19:'));
 assert.ok(effective.toString().includes('  semver@7.8.6:'));
 assert.ok(!/vite@8\.3\.6|rolldown@1\.2\.16|semver@7\.8\.5/.test(effective.toString()));
 assert.throws(()=>applyHistoricalImgengineSecurityOverlay(source,Buffer.concat([effective,Buffer.from('\n')])),/effective lock mismatch/);
 const originalManifest=readFileSync(new URL('../migration/original-workspace/apps/imgengine-free/package.json',import.meta.url));
 const manifestBefore=hash(originalManifest),manifest=applyHistoricalImgengineManifestOverlay(originalManifest);
 assert.equal(hash(originalManifest),manifestBefore);
 assert.equal(hash(manifest),profile.securityOverlay.manifestSha256);
 const expected=JSON.parse(originalManifest.toString('utf8'));Object.assign(expected.pnpm.overrides,profile.securityOverlay.overrides);
 assert.deepEqual(JSON.parse(manifest.toString('utf8')),expected);
 assert.throws(()=>applyHistoricalImgengineManifestOverlay(manifest),/historical manifest mismatch/);
 assert.throws(()=>applyHistoricalImgengineManifestOverlay(originalManifest,Buffer.concat([manifest,Buffer.from('\n')])),/security overlay manifest mismatch/);
 assert.throws(()=>applyHistoricalImgengineSecurityOverlay(effective),/historical lock mismatch/);
 assert.throws(()=>applyHistoricalImgengineSecurityOverlay(Buffer.concat([source,Buffer.from('\n')])),/historical lock mismatch/);
});

test('current IMGENGINE overlay composes after the retained Vite overlay and preserves direct pins',()=>{
 const sourceLock=readFileSync(new URL('../migration/original-workspace/apps/imgengine-free/pnpm-lock.yaml',import.meta.url));
 const sourceManifest=readFileSync(new URL('../migration/original-workspace/apps/imgengine-free/package.json',import.meta.url));
 const profile=JSON.parse(readFileSync(new URL('../engineering/product-workspace.json',import.meta.url),'utf8')).products['imgengine-free'];
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const oldLock=applyHistoricalImgengineSecurityOverlay(sourceLock),oldManifest=applyHistoricalImgengineManifestOverlay(sourceManifest);
 const lock=applyCurrentImgengineSecurityOverlay(oldLock),manifest=applyCurrentImgengineManifestOverlay(oldManifest);
 assert.equal(hash(lock),profile.lockSha256);assert.equal(hash(manifest),profile.currentSecurityOverlay.manifestSha256);
 const before=JSON.parse(sourceManifest.toString('utf8')),after=JSON.parse(manifest.toString('utf8'));
 assert.deepEqual(after.dependencies,before.dependencies);assert.deepEqual(after.devDependencies,before.devDependencies);
 assert.equal(after.packageManager,before.packageManager);
 for(const [name,version] of Object.entries(profile.currentSecurityOverlay.overrides))assert.equal(after.pnpm.overrides[name],version);
 assert.equal(profile.currentSecurityOverlay.minimumReleaseAgeMinutes,1440);
 assert.throws(()=>applyCurrentImgengineSecurityOverlay(oldLock,Buffer.concat([lock,Buffer.from('\n')])),/current IMGENGINE security lock mismatch/);
 assert.throws(()=>applyCurrentImgengineManifestOverlay(oldManifest,Buffer.concat([manifest,Buffer.from('\n')])),/current IMGENGINE security manifest mismatch/);
 assert.throws(()=>applyCurrentImgengineSecurityOverlay(sourceLock),/IMGENGINE base security lock mismatch/);
});

test('Design security overlay is byte-bound, age-checked and limited to reviewed overrides',()=>{
 const sourceLock=readFileSync(new URL('../migration/original-workspace/apps/design-platform/web/pnpm-lock.yaml',import.meta.url));
 const sourceManifest=readFileSync(new URL('../migration/original-workspace/apps/design-platform/web/package.json',import.meta.url));
 const profile=JSON.parse(readFileSync(new URL('../engineering/product-workspace.json',import.meta.url),'utf8')).products['design-platform'];
 const hash=b=>createHash('sha256').update(b).digest('hex'),lock=applyHistoricalDesignSecurityOverlay(sourceLock),manifest=applyHistoricalDesignManifestOverlay(sourceManifest);
 assert.equal(hash(sourceLock),profile.historicalLockSha256);assert.equal(hash(lock),profile.lockSha256);
 assert.equal(hash(manifest),profile.securityOverlay.manifestSha256);
 const before=JSON.parse(sourceManifest.toString('utf8')),after=JSON.parse(manifest.toString('utf8'));
 assert.deepEqual(after.dependencies,before.dependencies);assert.deepEqual(after.devDependencies,before.devDependencies);
 assert.equal(after.packageManager,before.packageManager);
 for(const [name,version] of Object.entries(profile.securityOverlay.overrides))assert.equal(after.pnpm.overrides[name],version);
 assert.ok(lock.toString('utf8').includes('node-forge@1.5.0')&&lock.toString('utf8').includes('tar@8.1.9')&&lock.toString('utf8').includes('minimatch@11.0.25'));
 assert.equal(profile.securityOverlay.minimumReleaseAgeMinutes,1440);
 assert.throws(()=>applyHistoricalDesignSecurityOverlay(Buffer.concat([sourceLock,Buffer.from('\n')])),/historical Design lock mismatch/);
 assert.throws(()=>applyHistoricalDesignSecurityOverlay(sourceLock,Buffer.concat([lock,Buffer.from('\n')])),/current Design security lock mismatch/);
 assert.throws(()=>applyHistoricalDesignManifestOverlay(sourceManifest,Buffer.concat([manifest,Buffer.from('\n')])),/current Design security manifest mismatch/);
});

test('Design compatibility probe and static build guard adapt only the disposable stage to exact overlay values',()=>{
 const probe=execFileSync('git',['show','HEAD:apps/design-platform/web/scripts/minimatch-parent-probe.mjs']);
 const buildGuard=execFileSync('git',['show','HEAD:apps/design-platform/web/scripts/build-static.mjs']);
 const profile=JSON.parse(readFileSync(new URL('../engineering/product-workspace.json',import.meta.url),'utf8')).products['design-platform'];
 const version=profile.securityOverlay.overrides['readdir-glob>minimatch'];
 const adapted=adaptDesignMinimatchProbe(probe,version),text=adapted.toString('utf8');
 assert.ok(text.includes("['10.2.6','11.0.10','11.0.25'].includes(expected)"));
 assert.ok(!probe.toString('utf8').includes('11.0.25'));
 assert.throws(()=>adaptDesignMinimatchProbe(Buffer.concat([probe,Buffer.from('\n')]),version),/historical Design compatibility probe mismatch/);
 assert.throws(()=>adaptDesignMinimatchProbe(probe,'11.0.26'),/probe version must match/);
 const guarded=adaptDesignStaticBuildGuard(buildGuard,profile.lockSha256),guardedText=guarded.toString('utf8');
 assert.ok(guardedText.includes("const lock='"+profile.lockSha256+"';"));
 assert.ok(!buildGuard.toString('utf8').includes(profile.lockSha256));
 assert.throws(()=>adaptDesignStaticBuildGuard(Buffer.concat([buildGuard,Buffer.from('\n')]),profile.lockSha256),/historical Design static build guard mismatch/);
 assert.throws(()=>adaptDesignStaticBuildGuard(buildGuard,'0'.repeat(64)),/digest must match/);
});
