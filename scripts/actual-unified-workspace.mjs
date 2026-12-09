import assert from 'node:assert/strict';
import {cpSync,readFileSync,writeFileSync,rmSync,mkdirSync,mkdtempSync,readdirSync,realpathSync,existsSync,lstatSync} from 'node:fs';
import {join,delimiter} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {verifyLanguageBaseline} from './public-language-baseline.mjs';
import {verifyDesignBaseline} from './public-design-baseline.mjs';
import {verifyImgengineBaseline} from './public-imgengine-free-baseline.mjs';
import {assessAudit} from './shared-dependency-audit.mjs';
import {inventoryInstalled} from './dependency-notice-review.mjs';
import {inventory} from './product-workspace.mjs';
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {exportUnifiedProducts,parseUnifiedArgs} from './unified-product-export.mjs';
import {verifyMixedNoticeLeads} from './mixed-notice-leads.mjs';
import {verifyUnifiedNavigation} from './unified-preview-browser.mjs';
import {enableDesignNoticeReport,writeBundleEvidence} from './bundled-notice-evidence.mjs';
import {applyDesignFocusTokens} from './design-shared-focus.mjs';
import {readReplayLock,parseReplayProject} from './mixed-lock-replay.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const json=p=>JSON.parse(readFileSync(p));
const read=p=>json(join(root,p));
const write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const paths=['apps/imgengine-free','apps/design-platform/web','apps/language-platform'];
const target=read('engineering/dependencies/targets.json').versions,dev=read('engineering/dependencies/dev-targets.json');
assert.equal(process.version,'v'+dev.node);const {capture,exportProducts,replay}=parseUnifiedArgs(process.argv.slice(2));
verifyLanguageBaseline(root);verifyDesignBaseline(root);verifyImgengineBaseline(root);
const temp=mkdtempSync(join(tmpdir(),'pp-unified-')),ws=join(temp,'workspace'),tool=join(temp,'tool');
const env={CI:'true',npm_config_registry:'https://registry.npmjs.org/',npm_config_ignore_scripts:'true'};
for(const k of ['PATH','HOME','TMPDIR','LANG','XDG_CACHE_HOME'])if(process.env[k])env[k]=process.env[k];
function run(bin,args,cwd,extra={},capture=false,timeout=300000){
 const r=spawnSync(bin,args,{cwd,env:{...env,...extra},encoding:'utf8',timeout,maxBuffer:32*1024*1024,stdio:capture?['ignore','pipe','pipe']:'inherit'});
 if(r.error)throw r.error;assert.ok(!r.signal);return r;
}
function checked(bin,args,cwd,extra={},capture=false,timeout=300000){
 const r=run(bin,args,cwd,extra,capture,timeout);assert.equal(r.status,0,'command failed: '+bin+' '+args[0]);return r.stdout?.trim();
}
try{
 mkdirSync(ws);cpSync(join(root,'apps'),join(ws,'apps'),{recursive:true});cpSync(join(root,'packages'),join(ws,'packages'),{recursive:true});cpSync(join(root,'pnpm-lock.yaml'),join(ws,'pnpm-lock.yaml'));
 const rp=read('package.json');delete rp.scripts;write(join(ws,'package.json'),rp);
 const catalog={nuxt:target.nuxt,vue:target.vue,'@nuxt/schema':target.nuxt,'@vue/compiler-sfc':target.vue,...dev.versions,wabt:read('engineering/dependencies/wasm-targets.json').wabt};
 const overrides={};
 for(const p of paths.slice(0,2)){
  const folder=join(ws,p),m=json(join(folder,'package.json'));
  for(const [k,v] of Object.entries(m.pnpm?.overrides??{})){
   const n=['vue','@vue/server-renderer'].includes(k)?catalog.vue:v;
   assert.ok(!Object.hasOwn(overrides,k)||overrides[k]===n,'conflicting override: '+k);overrides[k]=n;
  }
  delete m.pnpm;delete m.scripts;m.packageManager='pnpm@'+target.pnpm;
  for(const group of ['dependencies','devDependencies','optionalDependencies'])for(const k of Object.keys(m[group]??{})){
   if(Object.hasOwn(catalog,k))m[group][k]='catalog:';
   else if(k==='@types/node')m[group][k]='22.20.4';
   else assert.match(m[group][k],/^\d+\.\d+\.\d+$/,'unreviewed dependency: '+k);
  }
  write(join(folder,'package.json'),m);rmSync(join(folder,'pnpm-lock.yaml'));rmSync(join(folder,'pnpm-workspace.yaml'),{force:true});
 }
 write(join(ws,paths[2],'package.json'),{name:'language-platform',private:true,type:'module',packageManager:'pnpm@'+target.pnpm});
 const policy={packages:['packages/*',...paths],catalog,overrides,strictPeerDependencies:true,ignoreScripts:true,allowBuilds:{},minimumReleaseAgeStrict:true};
 write(join(ws,'pnpm-workspace.yaml'),policy);
 let policyBytes=readFileSync(join(ws,'pnpm-workspace.yaml'));const manifestPaths=['package.json',...paths.map(p=>p+'/package.json')];
 let manifests=manifestPaths.map(p=>[p,digest(readFileSync(join(ws,p)))]);
 checked('npm',['install','--prefix',tool,'--ignore-scripts','--no-audit','--no-fund','pnpm@'+target.pnpm],temp);
 env.PATH=join(tool,'node_modules','.bin')+delimiter+env.PATH;
 assert.equal(checked('pnpm',['--version'],ws,{},true),target.pnpm);
 const receipt=read('migration/unified-workspace-candidate/receipt.json');
 assert.equal(receipt.status,'captured-actual-source-candidate-not-approved');
 assert.equal(digest(policyBytes),receipt.lock.policySha256);
 assert.deepEqual(manifests,receipt.lock.manifests);
 const captured=readFileSync(join(root,'migration/unified-workspace-candidate/pnpm-lock.yaml'));
 assert.equal(captured.length,receipt.lock.bytes);assert.equal(digest(captured),receipt.lock.sha256);
 writeFileSync(join(ws,'pnpm-lock.yaml'),captured);
 assert.deepEqual(readFileSync(join(ws,'pnpm-workspace.yaml')),policyBytes,'policy mutation refused');
 // The previous homogeneous candidate fails IMGENGINE's unchanged zero-storage contract.
 // Test a mixed-version single lock in temporary staging only. Preserve the captured
 // candidate and both original app locks; do not force a router outside Nuxt's range.
 const imgManifestPath=join(ws,paths[0],'package.json'),imgManifest=json(imgManifestPath);
 imgManifest.dependencies.nuxt='4.6.4';imgManifest.devDependencies['@nuxt/schema']='4.6.4';
 const nuxtDeps=JSON.parse(checked('pnpm',['view','nuxt@4.6.4','dependencies','--json'],ws,{},true));
 const range=nuxtDeps['vue-router'];assert.equal(typeof range,'string');assert.match(range,/^[0-9^~<>=.*| x-]+$/);
 const exact=JSON.parse(checked('npm',['view','vue-router@5.4.0','version','--json'],temp,{},true));
 assert.equal(exact,'5.4.0','exact router version unavailable');
 const allowed=JSON.parse(checked('npm',['view','vue-router@'+range,'version','--json'],temp,{},true));
 const matched=Array.isArray(allowed)?allowed:[allowed];
 assert.ok(matched.every(v=>typeof v==='string'),'unexpected registry version response');
 const compatible=matched.includes(exact);
 console.log('UNIFIED_ROUTER_RANGE '+JSON.stringify({nuxt:'4.6.4',range,router:exact,matchedVersions:matched.length,compatible}));
 assert.ok(compatible,'original router outside declared Nuxt range');
 assert.ok(!Object.hasOwn(overrides,'nuxt@4.6.4>vue-router'));
 overrides['nuxt@4.6.4>vue-router']='5.4.0';
 write(imgManifestPath,imgManifest);
 // In temporary staging only, provide the native-free build entrypoint the original
 // Design browser harness invokes. Canonical wrapper stays unchanged and enforces its original lock.
 const designManifestPath=join(ws,paths[1],'package.json'),designManifest=json(designManifestPath);
 assert.equal(designManifest.scripts,undefined);
 designManifest.scripts={'build:static':'nuxt generate'};
 write(designManifestPath,designManifest);write(join(ws,'pnpm-workspace.yaml'),policy);
 policyBytes=readFileSync(join(ws,'pnpm-workspace.yaml'));
 manifests=manifestPaths.map(p=>[p,digest(readFileSync(join(ws,p)))]);
 if(replay){
  const checkoutCommit=checked('git',['rev-parse','HEAD'],root,{},true);
  const replayLock=readReplayLock(join(root,'dist','mixed-lock-candidate'),{checkoutCommit,node:process.version,pnpm:target.pnpm,policySha256:digest(policyBytes),manifests});
  writeFileSync(join(ws,'pnpm-lock.yaml'),replayLock);
 }else{
  const pin=read('migration/mixed-lock-verified/pin.json');
  assert.equal(pin.status,'verified-frozen-candidate-not-production-approved');
  assert.equal(pin.node,process.version);assert.equal(pin.pnpm,target.pnpm);
  assert.equal(pin.lock.policySha256,digest(policyBytes));assert.deepEqual(pin.lock.manifests,manifests);
  const durable=readFileSync(join(root,'migration/mixed-lock-verified/pnpm-lock.yaml'));
  assert.equal(durable.length,pin.lock.bytes);assert.equal(digest(durable),pin.lock.sha256);
  writeFileSync(join(ws,'pnpm-lock.yaml'),durable);
 }
 const lock=readFileSync(join(ws,'pnpm-lock.yaml'));
 const permanentPin=read('migration/mixed-lock-verified/pin.json');
 assert.equal(digest(lock),permanentPin.lock.sha256,'verified mixed lock drift');
 console.log('UNIFIED_MIXED_PROFILE '+JSON.stringify({imgengineNuxt:'4.6.4',imgengineRouter:'5.4.0',designNuxt:catalog.nuxt,vue:catalog.vue,declaredRouterRange:range,previousLock:receipt.lock.sha256,status:'experimental-not-approved'}));
 assert.ok(!/minimumReleaseAgeExclude|auditConfig|ignoreCves|ignoreGhsas|https?:\/\/[^\s/'"]+@|_authToken|_auth:/.test(lock.toString()),'unreviewed waiver or credential-shaped registry URL');
 console.log('UNIFIED_LOCK '+JSON.stringify({sha256:digest(lock),bytes:lock.length,profiles:paths,policySha256:digest(policyBytes),manifests,status:'diagnostic-not-approved'}));
 checked('pnpm',['install','--frozen-lockfile','--ignore-scripts'],ws);
 assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
 for(const p of paths.slice(0,2))for(const name of ['nuxt','vue','typescript','vue-tsc','vitest']){
  assert.equal(json(join(ws,p,'node_modules',name,'package.json')).version,p===paths[0]&&name==='nuxt'?'4.6.4':catalog[name]);
 }
 const imgNuxt=realpathSync(join(ws,paths[0],'node_modules/nuxt'));
 assert.equal(json(join(imgNuxt,'package.json')).dependencies['vue-router'],range,'installed Nuxt dependency metadata differs');
 assert.equal(json(join(imgNuxt,'../vue-router/package.json')).version,'5.4.0');
 assert.equal(json(join(ws,paths[0],'node_modules/@nuxt/schema/package.json')).version,'4.6.4');
 for(const n of Object.keys(read('engineering/shared-workspace.json').packages))assert.equal(realpathSync(join(ws,'node_modules','@product-platform',n)),realpathSync(join(ws,'packages',n)));
 const audit=run('pnpm',['audit','--json'],ws,{},true),report=assessAudit(audit.stdout,audit.status,{release:true});
 console.log('UNIFIED_AUDIT '+JSON.stringify(report));assert.ok(!report.blocked,'moderate-or-higher advisory blocks candidate');
 // Diagnose the exact installed router without printing dependency source or storage values.
 const routerEntries=readdirSync(join(ws,'node_modules/.pnpm')).filter(n=>n.startsWith('vue-router@'));
 for(const entry of routerEntries){
  const dir=join(ws,'node_modules/.pnpm',entry,'node_modules/vue-router');
  const version=json(join(dir,'package.json')).version;
  const files=readdirSync(join(dir,'dist')).filter(n=>/\.(?:js|mjs|cjs)$/.test(n));
  for(const file of files){
   const content=readFileSync(join(dir,'dist',file),'utf8');
   if(!content.includes('vue-router:scroll'))continue;
   console.log('UNIFIED_ROUTER_STORAGE_SOURCE '+JSON.stringify({version,file,sha256:digest(Buffer.from(content)),storageKeyPresent:true,propertyAssignment:/sessionStorage\s*\[/.test(content),setItem:/sessionStorage\s*\.\s*setItem/.test(content),getItem:/sessionStorage\s*\.\s*getItem/.test(content),scrollRestoration:/scrollRestoration/.test(content)}));
  }
 }
 const notices=inventoryInstalled(join(ws,'node_modules/.pnpm'));
 verifyMixedNoticeLeads(notices,digest(lock));
 console.log('UNIFIED_NOTICES '+JSON.stringify({packages:notices.length,conventional:notices.filter(x=>x.notices.length).length,missingConventional:notices.filter(x=>!x.notices.length).length,status:'review-leads-only'}));
 for(const n of notices.filter(x=>!x.notices.length))console.log('UNIFIED_NOTICE_LEAD '+JSON.stringify({name:n.name,version:n.version,license:n.license,status:n.status}));
 const node=(args,cwd,extra={})=>checked(process.execPath,args,cwd,extra);
 const pm=(args,cwd,extra={})=>checked('pnpm',args,cwd,extra);
 if(replay){
  const img=join(ws,paths[0]),im={IMGENGINE_FREE_STATIC_BUILD:'1'};
  pm(['exec','nuxt','prepare'],img,im);
  pm(['exec','vitest','run'],img,im);
  pm(['exec','nuxt','generate'],img,im);node(['scripts/prepare-free-static.mjs'],img,im);node(['scripts/verify-free-static.mjs'],img,im);
  pm(['exec','playwright','install','--with-deps',replay.includes('chromium')?'chromium':replay.split('-').at(-1)],ws);
  const entry="import {runFreeStaticBrowserMatrix} from './scripts/run-free-static-browser-matrix.mjs';process.exitCode=runFreeStaticBrowserMatrix(undefined,["+JSON.stringify(replay)+"]);";
  checked(process.execPath,['--input-type=module','-e',entry],img,im,false,2400000);
  assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
  assert.deepEqual(readFileSync(join(ws,'pnpm-workspace.yaml')),policyBytes);
  for(const [p,sha] of manifests)assert.equal(digest(readFileSync(join(ws,p))),sha);
  console.log('UNIFIED_FROZEN_BROWSER_PASS '+JSON.stringify({project:replay,lockSha256:digest(lock),...inventory(join(img,'.output/public')),status:'diagnostic-not-approved'}));
 }else{
 const lang=join(ws,paths[2]);node(['--test',...readdirSync(join(lang,'tests')).filter(x=>x.endsWith('.test.js')).map(x=>'tests/'+x)],lang);node(['infra/http-smoke.mjs'],lang);
 node(['--input-type=module','-e',"import {checkIntegrity} from './infra/shell-integrity.mjs';await checkIntegrity()"],lang);
 console.log('UNIFIED_PRODUCT '+JSON.stringify({name:'language-platform',...inventory(join(lang,'public'))}));
 const img=join(ws,paths[0]),im={IMGENGINE_FREE_STATIC_BUILD:'1'};
 pm(['exec','nuxt','prepare'],img,im);pm(['exec','vitest','run'],img,im);
 pm(['exec','nuxt','generate'],img,im);node(['scripts/prepare-free-static.mjs'],img,im);node(['scripts/verify-free-static.mjs'],img,im);
 console.log('UNIFIED_PRODUCT '+JSON.stringify({name:'imgengine-free',...inventory(join(img,'.output/public'))}));
 const design=join(ws,paths[1]),dp={DP_BUILD_PROFILE:'static'};
 if(exportProducts){enableDesignNoticeReport(join(design,'nuxt.config.ts'));applyDesignFocusTokens(join(design,'pages/index.vue'));}
 pm(['exec','nuxt','typecheck'],design,dp);pm(['exec','vitest','run'],design,dp);pm(['exec','nuxt','generate'],design,dp);
 const evidence=await import(new URL('file://'+join(design,'scripts/native-free-static-evidence.mjs')));
 const {rows,...staticSummary}=evidence.inventory(join(design,'.output/public'));assert.equal(staticSummary.sourceMaps,0);
 console.log('UNIFIED_PRODUCT '+JSON.stringify({name:'design-platform',...staticSummary}));
 for(const [p,sha] of manifests)assert.equal(digest(readFileSync(join(ws,p))),sha);
 assert.deepEqual(readFileSync(join(ws,'pnpm-workspace.yaml')),policyBytes);assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
 console.log('UNIFIED_ACTUAL_SOURCE_PASS; one candidate lock, actual web source build and tests, no production authorization');
 // Actual browser parity on the exact captured common lock; no native build hooks.
 pm(['exec','playwright','install','--with-deps','chromium','firefox','webkit'],ws);
 cpSync(join(root,'scripts/unified-storage-probe.mjs'),join(img,'scripts/unified-storage-probe.mjs'));
 node(['scripts/unified-storage-probe.mjs'],img,im);
 pm(['exec','playwright','test','--config','playwright.free-static.config.ts','--project=desktop-chromium'],img,{...im,IMGENGINE_STATIC_E2E:'1'});
 assert.equal(existsSync(join(design,'generated/design-wasm')),false);
 const chrome=checked(process.execPath,['--input-type=module','-e',"import {chromium} from 'playwright';console.log(chromium.executablePath())"],design,dp,true);
 const verifyDesignStage=()=>{
  assert.equal(existsSync(join(design,'generated/design-wasm')),false,'unexpected native adapter');
  assert.equal(evidence.inventory(join(design,'.output/public')).sourceMaps,0);
  assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
  assert.deepEqual(readFileSync(join(ws,'pnpm-workspace.yaml')),policyBytes);
  for(const [p,sha] of manifests)assert.equal(digest(readFileSync(join(ws,p))),sha);
 };
 node(['scripts/editor-browser-smoke.mjs','--static'],design,{...dp,NODE_ENV:'production',CHROME_BIN:chrome});
 verifyDesignStage();
 node(['scripts/export-cross-browser.mjs','--static'],design,{...dp,NODE_ENV:'production'});
 verifyDesignStage();
 node(['scripts/native-free-static-csp.mjs',join(temp,'design-headers.txt')],design,dp);
 verifyDesignStage();
 console.log('UNIFIED_DESIGN_FINAL_ARTIFACT '+JSON.stringify({treeSha256:evidence.inventory(join(design,'.output/public')).treeSha256,detachedHeadersSha256:digest(readFileSync(join(temp,'design-headers.txt')))}));
 if(exportProducts){
  const source=readFileSync(join(root,'tests/product-acceptance/language-browser-smoke.mjs'));
  assert.equal(gitBlobId(source),read('engineering/product-workspace.json').languageBrowser.blob);
  const original=source.toString('utf8'),tail="if(process.argv.length===2)await import('./xlit-worker-browser-smoke.mjs');";
  assert.ok(original.trimEnd().endsWith(tail));writeFileSync(join(lang,'infra/browser-smoke.mjs'),original.slice(0,original.lastIndexOf(tail)),{flag:'wx'});
  node(['infra/browser-smoke.mjs'],lang,{CHROME_BIN:chrome});node(['infra/offline-update-smoke.mjs'],lang,{CHROME_BIN:chrome});node(['infra/docx-office-smoke.mjs'],lang);
  verifyDesignStage();
  const checkoutCommit=checked('git',['rev-parse','HEAD'],root,{},true);
  const exported=exportUnifiedProducts(join(root,'dist'),{checkoutCommit,lockSha256:digest(lock),policySha256:digest(policyBytes),manifests,audit:report},{'language-platform':join(lang,'public'),'imgengine-free':join(img,'.output/public'),'design-platform':join(design,'.output/public')},join(temp,'design-headers.txt'));
  console.log('UNIFIED_PRODUCT_EXPORT '+JSON.stringify(exported));
  writeBundleEvidence(join(root,'dist/unified-products'),notices,join(root,'dist/bundled-notice-evidence.json'));
  const {chromium}=await import(new URL('file://'+join(ws,'node_modules/playwright/index.mjs')));
  await verifyUnifiedNavigation(chromium,join(root,'dist/unified-products'));
 }
 if(capture){
  const output=join(root,'dist');if(!existsSync(output))mkdirSync(output,{mode:0o755});
  const st=lstatSync(output);assert.ok(st.isDirectory()&&!st.isSymbolicLink(),'unsafe capture directory');
  const targetDir=join(output,'mixed-lock-candidate');assert.ok(!existsSync(targetDir),'capture already exists');
  assert.ok(lock.length>0&&lock.length<=1024*1024,'candidate lock byte limit');
  const checkoutCommit=checked('git',['rev-parse','HEAD'],root,{},true);assert.match(checkoutCommit,/^[a-f0-9]{40}$/);
  const receipt={schema:1,status:'tested-mixed-lock-not-release-approved',checkoutCommit,node:process.version,pnpm:target.pnpm,lock:{sha256:digest(lock),bytes:lock.length,policySha256:digest(policyBytes),manifests},audit:report,noticeInventorySha256:digest(Buffer.from(JSON.stringify(notices))),noticeCounts:{packages:notices.length,missingConventional:notices.filter(n=>!n.notices.length).length},browserScope:['imgengine-desktop-chromium','design-chromium','design-firefox','design-webkit'],designTreeSha256:evidence.inventory(join(design,'.output/public')).treeSha256,detachedHeadersSha256:digest(readFileSync(join(temp,'design-headers.txt')))};
  const receiptBytes=Buffer.from(JSON.stringify(receipt,null,2)+'\n');assert.ok(receiptBytes.length<=8192);
  mkdirSync(targetDir,{mode:0o700});writeFileSync(join(targetDir,'pnpm-lock.yaml'),lock,{flag:'wx'});writeFileSync(join(targetDir,'receipt.json'),receiptBytes,{flag:'wx'});
  assert.equal(digest(readFileSync(join(targetDir,'pnpm-lock.yaml'))),receipt.lock.sha256);
  console.log('UNIFIED_CAPTURE '+JSON.stringify({sha256:receipt.lock.sha256,bytes:receipt.lock.bytes,receiptSha256:digest(receiptBytes),status:receipt.status}));
 }
 console.log('UNIFIED_MIXED_LOCK_BROWSER_PASS; mixed-version candidate, desktop Chromium IMGENGINE and Design cross-browser, not production approval');
 }
}finally{rmSync(temp,{recursive:true,force:true});}
