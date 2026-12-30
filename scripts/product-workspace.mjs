import assert from 'node:assert/strict';
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {join,delimiter,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {stageHistoricalProduct} from './historical-source-snapshot.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const config=JSON.parse(readFileSync(join(root,'engineering/product-workspace.json'),'utf8'));
const profiles=config.products;
const projects=['desktop-chromium','mobile-chromium','desktop-firefox','desktop-webkit'];
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
export function parseArgs(args){
 if(args.length===1&&args[0]==='list')return {action:'list'};
 const [action,id,...rest]=args;
 assert.ok(['check','build','accept','verify'].includes(action)&&Object.hasOwn(profiles,id),'usage: product-workspace.mjs list | check|build|accept|verify PRODUCT [--install-browsers] [--browser=PROJECT] [--export-candidate]');
 const exportCandidate=rest.includes('--export-candidate');
 const install=rest.includes('--install-browsers'),browser=rest.find(x=>x.startsWith('--browser='))?.slice(10);
 assert.ok(new Set(rest).size===rest.length&&rest.every(x=>x==='--install-browsers'||x==='--export-candidate'||x==='--browser='+browser));
 assert.ok(!rest.length||action==='accept');
 assert.ok(!browser||id==='imgengine-free'&&projects.includes(browser));
 assert.ok(!install||id!=='language-platform');
 return {action,id,install,browser,exportCandidate};
}
export function inventory(directory,inspect){
 const rows=[];let bytes=0,entries=0;
 const denied=/^(?:server|functions|node_modules|api|backend|secrets|private|_worker\.js|_routes\.json|wrangler\.[^/]+|package(?:-lock)?\.json|pnpm-lock\.yaml)$/i;
 function walk(dir,prefix='',depth=0){
  assert.ok(depth<=20,'artifact depth limit');
  const s=lstatSync(dir);assert.ok(s.isDirectory()&&!s.isSymbolicLink());
  for(const n of readdirSync(dir).sort()){
   assert.ok(++entries<=25000,'artifact entry limit');
   assert.ok(/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(n)&&!denied.test(n),'unreviewed artifact name');
   const p=join(dir,n),r=prefix+n,st=lstatSync(p);
   assert.ok(!st.isSymbolicLink());if(st.isDirectory())walk(p,r+'/',depth+1);else{
    assert.ok(st.isFile()&&st.size<=25*1024*1024&&rows.length<20000,'artifact file limit');
    assert.ok((bytes+=st.size)<=128*1024*1024,'candidate aggregate limit');
    assert.ok(extname(n).toLowerCase()!=='.map','source maps require review');
    assert.ok(!/^(?:server|functions|node_modules|api)(?:\/|$)|(?:^|\/)(?:_worker\.js|wrangler\.[^/]+|pnpm-lock\.yaml)$/.test(r));
    const content=readFileSync(p);
    assert.equal(content.length,st.size,'candidate size drift');
    if(inspect)inspect(r,content);
    rows.push({path:r,bytes:st.size,sha256:createHash('sha256').update(content).digest('hex')});
   }
  }
 }
 walk(directory);assert.ok(rows.length>0&&rows.length<=20000&&rows.some(r=>r.path==='index.html'));
 return {files:rows.length,bytes:rows.reduce((n,r)=>n+r.bytes,0),sha256:createHash('sha256').update(JSON.stringify(rows)).digest('hex')};
}
// Only the disposable historical IMGENGINE build uses the Vite overlay.
// Compare the actual client report with the toolchain and inspect copied assets
// separately. License generation cannot see arbitrary files copied into public.
export function inspectHistoricalImgengineOutput(directory){
 const report='_nuxt/third-party-licenses.txt';
 const tools=/^(?:@rolldown\/binding-.+|@napi-rs\/wasm-runtime|@emnapi\/(?:core|runtime|wasi-threads)|@tybys\/wasm-util|rolldown|vite|semver|tslib)$/i;
 const binding=/@rolldown\/binding-|@napi-rs\/wasm-runtime|@emnapi\/(?:core|runtime|wasi-threads)|@tybys\/wasm-util|rolldown-binding-|AGFzbQEAAAA/i;
 const signatures=/^(?:7f454c46|0061736d|4d5a|feedface|feedfacf|cefaedfe|cffaedfe|cafebabe|504b0304|1f8b)/;
 let licenseSha256,packages;
 const workerNotices=[];
 const summary=inventory(directory,(path,content)=>{
  assert.ok(!/\.(?:node|wasm|dll|so(?:\.\d+)*|dylib|exe|tar|zip|tgz|gz|br)$/i.test(path)
   &&!signatures.test(content.subarray(0,4).toString('hex')),'unexpected executable or archive in static preview');
  assert.ok(!binding.test(path)&&!binding.test(content.toString('latin1')),'binding marker in static preview');
  if(path!==report)return;
  assert.ok(content.length>0&&content.length<=256*1024,'unexpected license report size');
  const lines=new TextDecoder('utf-8',{fatal:true}).decode(content).split(/\r?\n/);
  assert.equal(lines[0],'# Licenses','missing Vite license report header');
  packages=[];
  for(const line of lines.filter(line=>line.startsWith('## '))){
   // The historical prepare-free-static script appends a separately pinned
   // worker inventory. Its tslib 1.14.1 is distinct from the overlay's 2.9.1.
   const worker='## PDF worker dependency: ';
   if(line.startsWith(worker)){
    workerNotices.push(line.slice(worker.length));
    continue;
   }
   const m=/^## ((?:@[\w.-]+\/)?[\w.-]+) - (\d+\.\d+\.\d+[\w.+-]*)(?: \(.+\))?$/.exec(line);
   assert.ok(m,'unknown license heading format '+JSON.stringify(line.slice(0,130)));
   assert.ok(!tools.test(m[1]),'overlay package in client report requires review');
   packages.push(m[1]+'@'+m[2]);
  }
  assert.deepEqual(workerNotices.sort(),[
   '@pdf-lib/standard-fonts@1.0.0 (MIT)','@pdf-lib/upng@1.0.1 (MIT)',
   'pako@1.0.11 ((MIT AND Zlib))','pdf-lib@1.17.1 (MIT)','tslib@1.14.1 (0BSD)'
  ],'PDF worker dependency notice delta requires review');
  assert.ok(lines.includes('Font metrics and upstream attribution'),'missing font notices');
  assert.ok(packages.length<=256&&new Set(packages).size===packages.length
   &&packages.some(p=>/^(?:vue|@vue\/runtime-core)@/.test(p)),'unexpected client dependency list');
  licenseSha256=createHash('sha256').update(content).digest('hex');
 });
 assert.ok(licenseSha256,'missing client dependency report');
 return {summary,licenseSha256,packages,workerNotices,publicationAuthorized:false};
}
// Integrity of an exported local candidate; the receipt is not signed approval.
export function verifyCandidate(directory,id){
 assert.ok(Object.hasOwn(profiles,id),'unknown product');
 const st=lstatSync(directory);assert.ok(st.isDirectory()&&!st.isSymbolicLink(),'unsafe candidate directory');
 const receiptPath=join(directory,'candidate.json'),rs=lstatSync(receiptPath);
 assert.ok(rs.isFile()&&!rs.isSymbolicLink()&&rs.size<=8192,'unsafe candidate receipt');
 const receipt=JSON.parse(readFileSync(receiptPath,'utf8'));
 assert.equal(receipt.schema,1);assert.equal(receipt.product,id);assert.equal(receipt.status,'candidate-not-release-approved');
 assert.match(receipt.checkoutCommit,/^[a-f0-9]{40}$/);assert.equal(receipt.lockSha256,profiles[id].lockSha256??null);
 assert.ok(['build','accept'].includes(receipt.mode));
 assert.ok(receipt.browser===null||(receipt.mode==='accept'&&id==='imgengine-free'&&projects.includes(receipt.browser)));
 const hasHeaders=id==='design-platform'&&receipt.mode==='accept';
 const expectedKeys=['schema','product','checkoutCommit','lockSha256','mode','browser','files','bytes','sha256','status','detachedHeadersSha256'].sort();
 assert.deepEqual(Object.keys(receipt).sort(),expectedKeys,'unexpected receipt fields');
 assert.deepEqual(readdirSync(directory).sort(),(hasHeaders?['candidate.json','candidate-headers.txt','public']:['candidate.json','public']).sort(),'unexpected candidate entries');
 if(hasHeaders){
  const p=join(directory,'candidate-headers.txt'),h=lstatSync(p);
  assert.ok(h.isFile()&&!h.isSymbolicLink()&&h.size>0&&h.size<=8192);
  assert.equal(digest(p),receipt.detachedHeadersSha256,'detached headers changed');
 }else assert.equal(receipt.detachedHeadersSha256,null);
 const pub=join(directory,'public');
 const summary=id==='imgengine-free'?inspectHistoricalImgengineOutput(pub).summary:inventory(pub);
 assert.deepEqual(summary,{files:receipt.files,bytes:receipt.bytes,sha256:receipt.sha256},'candidate digest mismatch');
 return receipt;
}
function envFor(id){
 const env={};for(const k of ['PATH','HOME','TMPDIR','LANG','CI','XDG_CACHE_HOME','CHROME_BIN','PLAYWRIGHT_BROWSERS_PATH'])if(process.env[k])env[k]=process.env[k];
 if(id==='design-platform')env.DP_BUILD_PROFILE='static';
 if(id==='imgengine-free')env.IMGENGINE_FREE_STATIC_BUILD='1';
 return env;
}
function run(bin,args,cwd,env,timeout=600000){
 const r=spawnSync(bin,args,{cwd,env,stdio:'inherit',timeout});
 if(r.error)throw r.error;assert.equal(r.signal,null,'interrupted command');assert.equal(r.status,0,'failed: '+bin+' '+args[0]);
}

// Historical recovery remains byte-for-byte. A separately identified security
// overlay is applied ONLY to a disposable acceptance workspace, before install.
// No audit waiver, no source mutation, no registry re-resolution.
const releaseAgeEvidence=Object.freeze({
 minimumReleaseAgeMinutes:1440,
 versionsPublishedAt:{'node-forge@1.5.0':'2026-12-27T18:29:25.212Z','tar@8.1.9':'2026-12-15T17:45:03.920Z','minimatch@11.0.25':'2026-12-25T21:29:13.651Z'}
});
const imgengineOverlayExpected=Object.freeze({"advisories":["GHSA-rfgr-cjwv-66j6","GHSA-p4f5-76q4-ffq7"],"artifactId":17105072952,"artifactSha256":"3c68ce7df15d339bb092ab0fd62baf0a87fb2ea557f6d3584e39a1e114ea722f","overrides":{"vite":"8.3.7","rolldown":"1.2.19","semver":"7.8.6"},"manifestSha256":"f2c0bcf8ef094368e07d3fc3f14ab0a3915a567794d8c479f2135c5d70db222b","historicalManifestBlob":"e4514db2e6a6cfde0217bf45e11db1a1587b9609","effectiveLockSha256":"ff84b2b29cac84e80f380f3cf9356d4a202a4ccbd3e86737e569d6a465885786","lockBlob":"2f54012c511eed2bbf34fd230ddb8704b1406044","manifestBlob":"94bead57453a5acc403dfa00c1e7904985381f0a"});
const currentImgengineOverlayExpected=Object.freeze({"advisories":["GHSA-6jp5-wpxx-g65c","GHSA-4fq2-59rh-c7cw","GHSA-p9q2-3w37-w9wr"],...releaseAgeEvidence,"overrides":{"node-forge":"1.5.0","tar":"8.1.9","minimatch":"11.0.25"},"baseLockSha256":"ff84b2b29cac84e80f380f3cf9356d4a202a4ccbd3e86737e569d6a465885786","baseManifestSha256":"f2c0bcf8ef094368e07d3fc3f14ab0a3915a567794d8c479f2135c5d70db222b","lockSha256":"55a73836bb6d55604c55684fc66c52dfad94054c06c427877b3b057d3b787f28","manifestSha256":"893956b928d6c85b7e7181fd9c57e5e29cb75d521dde837ec1a7530a262b5239","lockBlob":"f1d20d272d15f291b896ad049ba46aece13967cd","manifestBlob":"a5449942228cad0ab88298ddc1af854c77c3772a"});
const designOverlayExpected=Object.freeze({"advisories":["GHSA-6jp5-wpxx-g65c","GHSA-4fq2-59rh-c7cw","GHSA-p9q2-3w37-w9wr"],...releaseAgeEvidence,"overrides":{"node-forge":"1.5.0","@mapbox/node-pre-gyp>tar":"8.1.9","readdir-glob>minimatch":"11.0.25","glob>minimatch":"11.0.25"},"compatibilityProbe":{"path":"scripts/minimatch-parent-probe.mjs","blob":"94d287b9fdf3203b80522b38e88dc23476196ba0"},"staticBuildGuard":{"path":"scripts/build-static.mjs","blob":"1c03652ebec35cf9e32c0b965b1692a38c8e14b2"},"historicalManifestBlob":"c0180ba58211e5531507db4e746781239c514026","historicalLockSha256":"9136f46d247936140771ff38b9b12cc35070c8739a7be8424293ed44ca93e0a0","historicalLockBlob":"0a8db9b11d8da601d9dbc96c5e6a5018af22917b","manifestSha256":"9b201df16675bca2386fbf8dcc07726c050cd443e63e5ab886cf8a13e31d67f6","manifestBlob":"007bb51c0802a07eb52913a4f7b37b37fa5012ec","lockBlob":"df72cf48fb6aa746ab9bb85370ab6f55f00aa9eb"});
const overlayHash=b=>createHash('sha256').update(b).digest('hex');
function pinnedSecurityOverlayFile(name){
 const dir=join(root,'engineering','security-overlays');
 const d=lstatSync(dir);assert.ok(d.isDirectory()&&!d.isSymbolicLink(),'unsafe security overlay directory');
 const path=join(dir,name),st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=256*1024,'unsafe security overlay file');
 return readFileSync(path);
}
function assertReleaseAgeEvidence(overlay){
 assert.equal(overlay.minimumReleaseAgeMinutes,releaseAgeEvidence.minimumReleaseAgeMinutes);
 assert.deepEqual(overlay.versionsPublishedAt,releaseAgeEvidence.versionsPublishedAt);
 for(const [identity,publishedAt] of Object.entries(overlay.versionsPublishedAt)){
  const time=Date.parse(publishedAt);assert.ok(Number.isFinite(time)&&new Date(time).toISOString()===publishedAt,'invalid publication timestamp for '+identity);
  assert.ok(Date.now()-time>=overlay.minimumReleaseAgeMinutes*60*1000,'security overlay version has not passed minimum release age: '+identity);
 }
}
export function applyHistoricalImgengineSecurityOverlay(bytes,candidate=pinnedSecurityOverlayFile('imgengine-vite.lock.yaml')){
 const p=profiles['imgengine-free'],overlay=p.securityOverlay;
 assert.deepEqual(overlay,imgengineOverlayExpected);
 assert.ok(Buffer.isBuffer(bytes)&&overlayHash(bytes)===p.historicalLockSha256,'historical lock mismatch');
 assert.ok(Buffer.isBuffer(candidate)&&candidate.length<=256*1024&&overlayHash(candidate)===overlay.effectiveLockSha256&&gitBlobId(candidate)===overlay.lockBlob,'security overlay effective lock mismatch');
 const lock=candidate.toString('utf8');assert.deepEqual(Buffer.from(lock),candidate);
 assert.ok(lock.includes('  vite@8.3.7:')&&lock.includes('  rolldown@1.2.19:')&&lock.includes('  semver@7.8.6:'));
 assert.ok(!/vite@8\.3\.6|rolldown@1\.2\.16|semver@7\.8\.5/.test(lock));
 return Buffer.from(candidate);
}
export function applyHistoricalImgengineManifestOverlay(bytes,candidate=pinnedSecurityOverlayFile('imgengine-vite.package.json')){
 const overlay=profiles['imgengine-free'].securityOverlay;
 assert.deepEqual(overlay,imgengineOverlayExpected);
 assert.ok(Buffer.isBuffer(bytes)&&gitBlobId(bytes)===overlay.historicalManifestBlob,'historical manifest mismatch');
 assert.ok(Buffer.isBuffer(candidate)&&candidate.length<=256*1024&&overlayHash(candidate)===overlay.manifestSha256&&gitBlobId(candidate)===overlay.manifestBlob,'security overlay manifest mismatch');
 const original=JSON.parse(bytes.toString('utf8'));Object.assign(original.pnpm.overrides,overlay.overrides);
 assert.deepEqual(Buffer.from(JSON.stringify(original,null,2)+'\n'),candidate,'security overlay manifest exceeds reviewed overrides');
 return Buffer.from(candidate);
}
export function applyCurrentImgengineSecurityOverlay(bytes,candidate=pinnedSecurityOverlayFile('imgengine-current.lock.yaml')){
 const overlay=profiles['imgengine-free'].currentSecurityOverlay;
 assert.deepEqual(overlay,currentImgengineOverlayExpected);assertReleaseAgeEvidence(overlay);
 assert.ok(Buffer.isBuffer(bytes)&&overlayHash(bytes)===overlay.baseLockSha256,'IMGENGINE base security lock mismatch');
 assert.ok(Buffer.isBuffer(candidate)&&candidate.length<=256*1024&&overlayHash(candidate)===overlay.lockSha256&&gitBlobId(candidate)===overlay.lockBlob,'current IMGENGINE security lock mismatch');
 const lock=candidate.toString('utf8');assert.deepEqual(Buffer.from(lock),candidate);
 assert.ok(lock.includes('node-forge: 1.5.0')&&lock.includes('tar: 8.1.9')&&lock.includes('minimatch: 11.0.25'));
 assert.ok(!/node-forge@1\.4\.4|tar@8\.0\.2|minimatch@11\.0\.10/.test(lock),'vulnerable package version remains in current IMGENGINE lock');
 return Buffer.from(candidate);
}
export function applyCurrentImgengineManifestOverlay(bytes,candidate=pinnedSecurityOverlayFile('imgengine-current.package.json')){
 const overlay=profiles['imgengine-free'].currentSecurityOverlay;
 assert.deepEqual(overlay,currentImgengineOverlayExpected);assertReleaseAgeEvidence(overlay);
 assert.ok(Buffer.isBuffer(bytes)&&gitBlobId(bytes)===profiles['imgengine-free'].securityOverlay.manifestBlob,'IMGENGINE base security manifest mismatch');
 assert.ok(Buffer.isBuffer(candidate)&&candidate.length<=256*1024&&overlayHash(candidate)===overlay.manifestSha256&&gitBlobId(candidate)===overlay.manifestBlob,'current IMGENGINE security manifest mismatch');
 const original=JSON.parse(bytes.toString('utf8'));Object.assign(original.pnpm.overrides,overlay.overrides);
 assert.deepEqual(Buffer.from(JSON.stringify(original,null,2)+'\n'),candidate,'current IMGENGINE security manifest exceeds reviewed overrides');
 return Buffer.from(candidate);
}
export function applyHistoricalDesignSecurityOverlay(bytes,candidate=pinnedSecurityOverlayFile('design-current.lock.yaml')){
 const overlay=profiles['design-platform'].securityOverlay;
 assert.deepEqual(overlay,designOverlayExpected);assertReleaseAgeEvidence(overlay);
 assert.ok(Buffer.isBuffer(bytes)&&overlayHash(bytes)===overlay.historicalLockSha256&&gitBlobId(bytes)===overlay.historicalLockBlob,'historical Design lock mismatch');
 assert.ok(Buffer.isBuffer(candidate)&&candidate.length<=256*1024&&overlayHash(candidate)===profiles['design-platform'].lockSha256&&gitBlobId(candidate)===overlay.lockBlob,'current Design security lock mismatch');
 const lock=candidate.toString('utf8');assert.deepEqual(Buffer.from(lock),candidate);
 assert.ok(lock.includes('node-forge: 1.5.0')&&lock.includes("'@mapbox/node-pre-gyp>tar': 8.1.9")&&lock.includes('readdir-glob>minimatch: 11.0.25')&&lock.includes('glob>minimatch: 11.0.25'));
 assert.ok(!/node-forge@1\.4\.4|tar@8\.0\.2|minimatch@11\.0\.10/.test(lock),'vulnerable package version remains in current Design lock');
 return Buffer.from(candidate);
}
export function applyHistoricalDesignManifestOverlay(bytes,candidate=pinnedSecurityOverlayFile('design-current.package.json')){
 const overlay=profiles['design-platform'].securityOverlay;
 assert.deepEqual(overlay,designOverlayExpected);assertReleaseAgeEvidence(overlay);
 assert.ok(Buffer.isBuffer(bytes)&&gitBlobId(bytes)===overlay.historicalManifestBlob,'historical Design manifest mismatch');
 assert.ok(Buffer.isBuffer(candidate)&&candidate.length<=256*1024&&overlayHash(candidate)===overlay.manifestSha256&&gitBlobId(candidate)===overlay.manifestBlob,'current Design security manifest mismatch');
 const original=JSON.parse(bytes.toString('utf8'));Object.assign(original.pnpm.overrides,overlay.overrides);
 assert.deepEqual(Buffer.from(JSON.stringify(original,null,2)+'\n'),candidate,'current Design security manifest exceeds reviewed overrides');
 return Buffer.from(candidate);
}
export function adaptDesignMinimatchProbe(bytes,expectedVersion){
 const overlay=profiles['design-platform'].securityOverlay,probe=overlay.compatibilityProbe;
 assert.ok(Buffer.isBuffer(bytes)&&gitBlobId(bytes)===probe.blob,'historical Design compatibility probe mismatch');
 assert.equal(expectedVersion,overlay.overrides['readdir-glob>minimatch'],'probe version must match the reviewed parent override');
 assert.match(expectedVersion,/^11\.\d+\.\d+$/,'unexpected minimatch probe version');
 const original=bytes.toString('utf8'),allowlist="['10.2.6','11.0.10'].includes(expected)";
 assert.equal(original.split(allowlist).length,2,'unexpected historical minimatch probe allowlist');
 const adapted=original.replace(allowlist,"['10.2.6','11.0.10','"+expectedVersion+"'].includes(expected)");
 assert.notEqual(adapted,original);
 return Buffer.from(adapted);
}
export function adaptDesignStaticBuildGuard(bytes,effectiveLockSha256){
 const overlay=profiles['design-platform'].securityOverlay,guard=overlay.staticBuildGuard;
 assert.ok(Buffer.isBuffer(bytes)&&gitBlobId(bytes)===guard.blob,'historical Design static build guard mismatch');
 assert.equal(effectiveLockSha256,profiles['design-platform'].lockSha256,'static build guard digest must match the reviewed overlay lock');
 const original=bytes.toString('utf8'),historical=`const lock='${overlay.historicalLockSha256}';`;
 assert.equal(original.split(historical).length,2,'unexpected historical Design lock guard');
 const adapted=original.replace(historical,`const lock='${effectiveLockSha256}';`);
 assert.notEqual(adapted,original);
 return Buffer.from(adapted);
}

function build(args){
 const {id,action,install,browser,exportCandidate}=args,p=profiles[id];
 assert.equal(process.version,'v'+p.node,'use Node '+p.node+' for '+id);
 const work=mkdtempSync(join(tmpdir(),'pp-product-'));
 try{
  const stage=join(work,p.stage);const historical=stageHistoricalProduct(root,id,stage);console.log('HISTORICAL_ACCEPTANCE_INPUT '+JSON.stringify(historical));
  const cwd=join(stage,p.cwd),env=envFor(id),node=(...args)=>run(process.execPath,args,cwd,env);
  const pm=(...args)=>run('pnpm',args,cwd,env,2400000);
  if(p.pnpm){
   const tools=join(work,'tools');run('npm',['install','--prefix',tools,'--ignore-scripts','--no-audit','--no-fund','pnpm@'+p.pnpm],work,env);
   env.PATH=join(tools,'node_modules','.bin')+delimiter+(env.PATH??'');
   const v=spawnSync('pnpm',['--version'],{cwd,env,encoding:'utf8',timeout:30000});assert.equal(v.status,0);assert.equal(v.stdout.trim(),p.pnpm);
   if(id==='design-platform'){
    const lockPath=join(cwd,'pnpm-lock.yaml'),manifestPath=join(cwd,'package.json');
    const effective=applyHistoricalDesignSecurityOverlay(readFileSync(lockPath));
    const manifest=applyHistoricalDesignManifestOverlay(readFileSync(manifestPath));
    writeFileSync(lockPath,effective);writeFileSync(manifestPath,manifest);
    console.log('HISTORICAL_DESIGN_SECURITY_OVERLAY '+JSON.stringify({advisories:p.securityOverlay.advisories,historicalLockSha256:p.historicalLockSha256,effectiveLockSha256:p.lockSha256,manifestSha256:p.securityOverlay.manifestSha256,minimumReleaseAgeMinutes:p.securityOverlay.minimumReleaseAgeMinutes,publicationAuthorized:false}));
   }else if(id==='imgengine-free'){
    const lockPath=join(cwd,'pnpm-lock.yaml'),manifestPath=join(cwd,'package.json');
    const baseLock=applyHistoricalImgengineSecurityOverlay(readFileSync(lockPath));
    const baseManifest=applyHistoricalImgengineManifestOverlay(readFileSync(manifestPath));
    const effective=applyCurrentImgengineSecurityOverlay(baseLock);
    const manifest=applyCurrentImgengineManifestOverlay(baseManifest);
    writeFileSync(lockPath,effective);writeFileSync(manifestPath,manifest);
    console.log('HISTORICAL_IMGENGINE_SECURITY_OVERLAY '+JSON.stringify({advisories:[...p.securityOverlay.advisories,...p.currentSecurityOverlay.advisories],historicalLockSha256:p.historicalLockSha256,effectiveLockSha256:p.lockSha256,manifestSha256:p.currentSecurityOverlay.manifestSha256,minimumReleaseAgeMinutes:p.currentSecurityOverlay.minimumReleaseAgeMinutes,artifactId:p.securityOverlay.artifactId,publicationAuthorized:false}));
   }
   assert.equal(digest(join(cwd,'pnpm-lock.yaml')),p.lockSha256);
   pm('install','--frozen-lockfile','--ignore-scripts','--strict-peer-dependencies');
  }
  if(id==='design-platform'){
   const probe=p.securityOverlay.compatibilityProbe,probePath=join(cwd,probe.path);
   const adapted=adaptDesignMinimatchProbe(readFileSync(probePath),p.securityOverlay.overrides['readdir-glob>minimatch']);
   writeFileSync(probePath,adapted);
   const guard=p.securityOverlay.staticBuildGuard,guardPath=join(cwd,guard.path);
   const guarded=adaptDesignStaticBuildGuard(readFileSync(guardPath),p.lockSha256);
   writeFileSync(guardPath,guarded);
   console.log('DESIGN_ACCEPTANCE_STAGE_ADAPTATION '+JSON.stringify({probeBlob:probe.blob,resolvedVersion:p.securityOverlay.overrides['readdir-glob>minimatch'],staticBuildGuardBlob:guard.blob,effectiveLockSha256:p.lockSha256,historicalSourcesPreserved:true}));
  }
  if(id==='language-platform'){
   writeFileSync(join(stage,'package.json'),JSON.stringify({private:true,type:'module'})+'\n',{flag:'wx'});
   const tests=readdirSync(join(cwd,'tests')).filter(x=>x.endsWith('.test.js')).sort().map(x=>'tests/'+x);assert.equal(tests.length,16);
   node('--test','--test-reporter=tap',...tests);
   node('--input-type=module','-e',"import {checkIntegrity} from './infra/shell-integrity.mjs';await checkIntegrity();console.log('Language shell integrity verified')");
   node('infra/http-smoke.mjs');
   if(action==='accept'){
    const original=readFileSync(join(root,'tests/product-acceptance/language-browser-smoke.mjs'));
    assert.equal(gitBlobId(original),config.languageBrowser.blob);
    const source=original.toString('utf8'),researchTail="if(process.argv.length===2)await import('./xlit-worker-browser-smoke.mjs');";
    assert.ok(source.trimEnd().endsWith(researchTail),'unexpected research boundary');
    const writingOnly=source.slice(0,source.lastIndexOf(researchTail));
    writeFileSync(join(cwd,'infra/browser-smoke.mjs'),writingOnly,{flag:'wx'});
    node('infra/browser-smoke.mjs');
    node('infra/offline-update-smoke.mjs');
    node('infra/docx-office-smoke.mjs');
   }
  }else if(id==='imgengine-free'){
   pm('exec','nuxt','prepare');pm('exec','vitest','run');
   node('--test',...readdirSync(join(cwd,'scripts')).filter(x=>x.endsWith('.node-check.mjs')||x==='run-free-static-browser-parallel-experiment.node-test.mjs').sort().map(x=>'scripts/'+x));
   node('scripts/check-free-release-dependencies.mjs');
   pm('run','build:free-static');pm('run','verify:free-static');
   if(action==='accept'){
    if(install)pm('exec','playwright','install','--with-deps',...(browser?[browser.includes('chromium')?'chromium':browser.split('-').at(-1)]:['chromium','firefox','webkit']));
    if(browser)run(process.execPath,['--input-type=module','-e',"import {runFreeStaticBrowserMatrix} from './scripts/run-free-static-browser-matrix.mjs'; process.exitCode=runFreeStaticBrowserMatrix(undefined,["+JSON.stringify(browser)+"]);"],cwd,env,2400000);
    else run(process.execPath,['scripts/run-free-static-browser-matrix.mjs'],cwd,env,2400000);
   }
  }else{
   pm('exec','nuxt','typecheck');pm('exec','vitest','run');
   node('--test','scripts/build-profile.check.mjs','scripts/native-free-static-evidence.check.mjs','scripts/native-free-static-csp.check.mjs');
   node('scripts/minimatch-parent-probe.mjs',p.securityOverlay.overrides['readdir-glob>minimatch']);node('scripts/build-static.mjs');
   const audit=spawnSync('pnpm',['audit','--prod','--audit-level','low','--json'],{cwd,env,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024});
   assert.ok([0,1].includes(audit.status)&&!audit.error&&!audit.signal);
   const counts=JSON.parse(audit.stdout).metadata?.vulnerabilities;
   assert.ok(counts&&['low','moderate','high','critical'].every(k=>Number.isSafeInteger(counts[k])&&counts[k]>=0));
   assert.equal(audit.status,Object.values(counts).reduce((a,b)=>a+b,0)===0?0:1);
   assert.equal(counts.moderate+counts.high+counts.critical,0);console.log('DESIGN_AUDIT '+JSON.stringify(counts));
   if(action==='accept'){
    if(install)pm('exec','playwright','install','--with-deps','chromium','firefox','webkit');
    const chrome=spawnSync(process.execPath,['--input-type=module','-e',"import {chromium} from 'playwright';console.log(chromium.executablePath())"],{cwd,env,encoding:'utf8',timeout:30000});
    assert.equal(chrome.status,0);env.CHROME_BIN=chrome.stdout.trim();
    node('scripts/editor-browser-smoke.mjs','--static');node('scripts/export-cross-browser.mjs','--static');
    // Both browser harnesses rebuild; derive the detached CSP from the final tree.
    node('scripts/native-free-static-csp.mjs',join(work,'candidate-headers.txt'));
   }
  }
  if(p.pnpm)assert.equal(digest(join(cwd,'pnpm-lock.yaml')),p.lockSha256,'lock drift');
  if(id==='imgengine-free')assert.equal(digest(join(cwd,'package.json')),p.currentSecurityOverlay.manifestSha256,'manifest drift');
  if(id==='design-platform')assert.equal(digest(join(cwd,'package.json')),p.securityOverlay.manifestSha256,'manifest drift');
  const output=join(cwd,p.output);
  const inspection=id==='imgengine-free'?inspectHistoricalImgengineOutput(output):null;
  const summary=inspection?.summary??inventory(output);
  if(inspection)console.log('HISTORICAL_IMGENGINE_CLIENT_NOTICE_CHECK '+JSON.stringify(inspection));
  if(action==='build'||exportCandidate){
   const dist=join(root,'dist');if(!existsSync(dist))mkdirSync(dist,{mode:0o755});
   const ds=lstatSync(dist);assert.ok(ds.isDirectory()&&!ds.isSymbolicLink(),'unsafe output root');
   const target=join(dist,id);assert.ok(!existsSync(target),'output exists; choose clean dist before rebuilding');
   const pending=mkdtempSync(join(dist,'.candidate-'));
   try{
    cpSync(output,join(pending,'public'),{recursive:true});assert.deepEqual(inventory(join(pending,'public')),summary);
    const revision=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',timeout:10000});
    assert.equal(revision.status,0);const checkoutCommit=revision.stdout.trim();assert.match(checkoutCommit,/^[a-f0-9]{40}$/);
    let detachedHeadersSha256=null;
    if(id==='design-platform'&&action==='accept'){
     const header=join(pending,'candidate-headers.txt');cpSync(join(work,'candidate-headers.txt'),header);detachedHeadersSha256=digest(header);
    }
    const receipt={schema:1,product:id,checkoutCommit,lockSha256:p.lockSha256??null,mode:action,browser:browser??null,...summary,detachedHeadersSha256,status:'candidate-not-release-approved'};
    writeFileSync(join(pending,'candidate.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    verifyCandidate(pending,id);assert.ok(!existsSync(target));renameSync(pending,target);verifyCandidate(target,id);
   }finally{if(existsSync(pending))rmSync(pending,{recursive:true,force:true});}
  }
  console.log('PRODUCT_WORKSPACE '+JSON.stringify({product:id,action,...summary,status:'candidate-not-release-approved'}));
 }finally{rmSync(work,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const args=parseArgs(process.argv.slice(2));if(args.action==='list')console.log(JSON.stringify(config,null,2));else if(args.action==='verify'){const dist=join(root,'dist');const ds=lstatSync(dist);assert.ok(ds.isDirectory()&&!ds.isSymbolicLink());console.log('PRODUCT_CANDIDATE '+JSON.stringify(verifyCandidate(join(dist,args.id),args.id)));}else build(args);}catch(e){console.error(e.message);process.exitCode=1;}
}
