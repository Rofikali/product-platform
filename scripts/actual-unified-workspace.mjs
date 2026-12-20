import assert from 'node:assert/strict';
import {cpSync,readFileSync,writeFileSync,rmSync,mkdirSync,mkdtempSync,readdirSync,realpathSync,existsSync,lstatSync} from 'node:fs';
import {join,delimiter,dirname,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {compareAdmission,verifyAdmissionReceipt} from './accounting-admission-delta.mjs';
import {readAccountingCandidate,candidatePaths} from './accounting-candidate-source.mjs';
import {verifyLanguageBaseline} from './public-language-baseline.mjs';
import {verifyDesignBaseline} from './public-design-baseline.mjs';
import {verifyImgengineBaseline} from './public-imgengine-free-baseline.mjs';
import {assessAudit} from './shared-dependency-audit.mjs';
import {inventoryInstalled} from './dependency-notice-review.mjs';
import {inventory} from './product-workspace.mjs';
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {exportUnifiedProducts,parseUnifiedArgs} from './unified-product-export.mjs';
import {verifyMixedNoticeLeads} from './mixed-notice-leads.mjs';
import {loadExactTargets} from './workers-dev-local-preview.mjs';
import {verifyHostedOriginBrowser,verifyPortalNavigation} from './hosted-origin-browser.mjs';
import {verifyUnifiedNavigation} from './unified-preview-browser.mjs';
import {writeBundleEvidence} from './bundled-notice-evidence.mjs';
import {loadWorkspaceProfile} from './durable-workspace-profile.mjs';
import {copyTrackedPackages,verifyCanonicalRoot,maintainableWorkspace} from './canonical-root-workspace.mjs';
import {readCurrentApps,summarizeCurrentApps,copyCurrentApps,verifyCopiedCurrentApps} from './current-app-source.mjs';
import {readReplayLock,parseReplayProject,browserInstallArgs,browserInstallTimeoutMs} from './mixed-lock-replay.mjs';
import {imgengineBuildEnvironment,makeBuildInventory,compareBuildInventories,writeBuildInventory,readBuildInventory,writeBuildObservation} from './build-drift-observation.mjs';
import {parseExactImgengineReplay,loadExactImgengineReplay,stageExactImgengineReplay,verifyExactImgengineReplay,exactReplayEvidencePath,makeExactReplayEvidence,writeExactReplayEvidence} from './exact-imgengine-replay.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const json=p=>JSON.parse(readFileSync(p));
const read=p=>json(join(root,p));
const write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const paths=['apps/imgengine-free','apps/design-platform/web','apps/language-platform'];
const target=read('engineering/dependencies/targets.json').versions,dev=read('engineering/dependencies/dev-targets.json');
assert.equal(process.version,'v'+dev.node);
const args=process.argv.slice(2),accountingAdmission=args.length===1&&args[0].startsWith('--accounting-preserved=')?resolve(args[0].slice('--accounting-preserved='.length)):null;
const exactReplay=accountingAdmission?null:parseExactImgengineReplay(args);
const {capture,exportProducts,replay}=parseUnifiedArgs(exactReplay||accountingAdmission?[]:args);
const verified=verifyCanonicalRoot(root);
if(!maintainableWorkspace(root)){verifyLanguageBaseline(root);verifyDesignBaseline(root);verifyImgengineBaseline(root);}
const currentApps=verified.current??readCurrentApps(root),currentSource=summarizeCurrentApps(currentApps);
const exactCheckout=exactReplay?spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',timeout:30000}):null;
if(exactCheckout)assert.equal(exactCheckout.status,0);
const exactTarget=exactReplay?loadExactImgengineReplay(root,exactReplay,exactCheckout.stdout.trim()):null;
if(exactReplay)assert.ok(!existsSync(exactReplayEvidencePath(root,exactReplay)),'exact replay evidence exists; preserve previous receipt and use fresh reviewed output');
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
 mkdirSync(ws);copyCurrentApps(currentApps,ws);copyTrackedPackages(root,ws);
 const verifySource=()=>{assert.deepEqual(verifyCopiedCurrentApps(currentApps,ws),currentSource);assert.deepEqual(summarizeCurrentApps(readCurrentApps(root)),currentSource,'current checkout app source changed');};
 verifySource();console.log('UNIFIED_CURRENT_SOURCE '+JSON.stringify(currentSource));
 const {profile,policyBytes:canonicalPolicy,manifests:canonicalManifests}=loadWorkspaceProfile(root);
 let policyBytes=canonicalPolicy,manifests=canonicalManifests,admission=null,accountingSource=[];
 write(join(ws,'package.json'),profile.manifests['package.json']);writeFileSync(join(ws,'pnpm-workspace.yaml'),policyBytes);
 for(const [p,sha] of manifests)assert.equal(digest(readFileSync(join(ws,p))),sha);
 if(accountingAdmission){
  // Only exact-head evidence from isolated Accounting acceptance. This mode
  // cannot capture or export release artifacts and never mutates the root.
  const regular=(p,max)=>{const st=lstatSync(p);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=max);const b=readFileSync(p);assert.equal(b.length,st.size);return b;};
  const directory=lstatSync(accountingAdmission);assert.ok(directory.isDirectory()&&!directory.isSymbolicLink());
  const receipt=JSON.parse(regular(join(accountingAdmission,'receipt.json'),8192));
  const candidateLock=regular(join(accountingAdmission,'pnpm-lock.yaml'),1024*1024);
  const candidatePolicy=regular(join(accountingAdmission,'pnpm-workspace.yaml'),65536);
  admission=compareAdmission(readFileSync(join(root,'pnpm-lock.yaml')),candidateLock,canonicalPolicy,candidatePolicy);
  accountingSource=readAccountingCandidate(root);assert.equal(accountingSource.length,candidatePaths.length);
  const summary=accountingSource.map(({content,...row})=>row);
  verifyAdmissionReceipt(receipt,{checkoutCommit:checked('git',['rev-parse','HEAD'],root,{},true),node:process.version,pnpm:target.pnpm,lockSha256:digest(candidateLock),policySha256:digest(candidatePolicy),accountingSourceSha256:digest(Buffer.from(JSON.stringify(summary)))});
  for(const row of accountingSource){const out=join(ws,row.path);mkdirSync(dirname(out),{recursive:true});writeFileSync(out,row.content,{flag:'wx'});}
  policyBytes=candidatePolicy;manifests=[...canonicalManifests,['apps/accounting-platform/package.json',digest(readFileSync(join(ws,'apps/accounting-platform/package.json')))]];
  writeFileSync(join(ws,'pnpm-workspace.yaml'),policyBytes);writeFileSync(join(ws,'pnpm-lock.yaml'),candidateLock);
  console.log('ACCOUNTING_EXISTING_PARITY_INPUT '+JSON.stringify({checkoutCommit:receipt.checkoutCommit,lockSha256:admission.candidateLockSha256,policySha256:admission.candidatePolicySha256,publicationAuthorized:false}));
 }
 const {catalog}=profile.policy,range=profile.router.range;
 checked('npm',['install','--prefix',tool,'--ignore-scripts','--no-audit','--no-fund','pnpm@'+target.pnpm],temp);
 env.PATH=join(tool,'node_modules','.bin')+delimiter+env.PATH;
 assert.equal(checked('pnpm',['--version'],ws,{},true),target.pnpm);
 console.log('DURABLE_WORKSPACE_INPUTS '+JSON.stringify({manifests:manifests.length,policySha256:digest(policyBytes),router:profile.router}));
 if(accountingAdmission){assert.ok(admission?.additive);}
 else if(replay){
  const checkoutCommit=checked('git',['rev-parse','HEAD'],root,{},true);
  const replayLock=readReplayLock(join(root,'dist','mixed-lock-candidate'),{checkoutCommit,node:process.version,pnpm:target.pnpm,policySha256:digest(policyBytes),manifests,currentSource});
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
 assert.equal(digest(lock),accountingAdmission?admission.candidateLockSha256:permanentPin.lock.sha256,'verified mixed lock drift');
 console.log('UNIFIED_MIXED_PROFILE '+JSON.stringify({imgengineNuxt:'4.6.4',imgengineRouter:'5.4.0',designNuxt:catalog.nuxt,vue:catalog.vue,declaredRouterRange:range,status:'experimental-not-approved'}));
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
 if(accountingAdmission){
  const added=new Set(admission.counts.packages.addedKeys.map(k=>k.startsWith("'")&&k.endsWith("'")?k.slice(1,-1):k));
  const original=notices.filter(n=>!added.has(n.name+'@'+n.version)),extra=notices.filter(n=>added.has(n.name+'@'+n.version));
  verifyMixedNoticeLeads(original,permanentPin.lock.sha256);
  console.log('ACCOUNTING_NEW_NOTICE_LEADS '+JSON.stringify({packages:extra.map(({name,version,license,status})=>({name,version,license,status})),status:'review-leads-only'}));
 }else verifyMixedNoticeLeads(notices,digest(lock));
 console.log('UNIFIED_NOTICES '+JSON.stringify({packages:notices.length,conventional:notices.filter(x=>x.notices.length).length,missingConventional:notices.filter(x=>!x.notices.length).length,status:'review-leads-only'}));
 for(const n of notices.filter(x=>!x.notices.length))console.log('UNIFIED_NOTICE_LEAD '+JSON.stringify({name:n.name,version:n.version,license:n.license,status:n.status}));
 const node=(args,cwd,extra={})=>checked(process.execPath,args,cwd,extra);
 const pm=(args,cwd,extra={})=>checked('pnpm',args,cwd,extra);
 // A single git read keeps the commit ID and committer timestamp paired.
 const [sourceCommit,epochSeconds]=checked('git',['--no-replace-objects','show','-s','--format=%H:%ct','HEAD'],root,{},true).split(':');
 const imgBuildEnv=imgengineBuildEnvironment(sourceCommit,epochSeconds);
 const assertSourceCommit=()=>assert.equal(checked('git',['rev-parse','HEAD'],root,{},true),sourceCommit,'checkout changed during build');
 if(exactReplay){
  const img=join(ws,paths[0]),im=imgBuildEnv,out=join(img,'.output','public');
  // Playwright resolves the app tsconfig, which extends .nuxt/tsconfig.json.
  // Prepare only test metadata before staging; never generate or overwrite public bytes.
  pm(['exec','nuxt','prepare'],img,im);
  assert.ok(!existsSync(out),'prepare must not produce static output in exact replay');
  mkdirSync(join(img,'.output'),{recursive:true,mode:0o700});
  stageExactImgengineReplay(exactTarget,out);
  node(['scripts/verify-free-static.mjs'],img,im);assertSourceCommit();
  const installProject=exactReplay.project==='desktop-chromium'?'mobile-chromium':exactReplay.project;
  checked('pnpm',browserInstallArgs(installProject),ws,{},false,browserInstallTimeoutMs);
  const entry="import {runFreeStaticBrowserMatrix} from './scripts/run-free-static-browser-matrix.mjs';process.exitCode=runFreeStaticBrowserMatrix(undefined,["+JSON.stringify(exactReplay.project)+"]);";
  checked(process.execPath,['--input-type=module','-e',entry],img,im,false,2400000);
  if(exactReplay.project==='desktop-chromium'){
   const {chromium}=await import(new URL('file://'+join(ws,'node_modules/playwright/index.mjs')));
   const target=loadExactTargets(root,exactReplay.account,exactReplay.sha);
   assert.deepEqual(target.receipt,exactTarget.receipt);
   const origins=Object.fromEntries(Object.entries(target.receipt.products).map(([id,p])=>[id,p.origin]));
   await verifyPortalNavigation(chromium,target.products,origins);
   console.log('EXACT_FOUR_SITE_NAVIGATION_PASS '+JSON.stringify({targetReceiptSha256:exactReplay.sha,offlineFixture:exactReplay.offlineFixture,providerCallsMade:false,publicationAuthorized:false}));
  }
  const staticSummary=verifyExactImgengineReplay(exactTarget,out);
  const after=loadExactImgengineReplay(root,exactReplay,exactCheckout.stdout.trim());
  assert.deepEqual(after.receipt,exactTarget.receipt);assert.deepEqual(after.product.files,exactTarget.product.files);
  assert.equal(checked('git',['rev-parse','HEAD'],root,{},true),exactCheckout.stdout.trim());
  assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
  assert.deepEqual(readFileSync(join(ws,'pnpm-workspace.yaml')),policyBytes);
  for(const [p,sha] of manifests)assert.equal(digest(readFileSync(join(ws,p))),sha);
  verifySource();
  const evidence=makeExactReplayEvidence(exactReplay,exactTarget,staticSummary,{checkoutCommit:exactCheckout.stdout.trim(),lockSha256:digest(lock),policySha256:digest(policyBytes),node:process.version,pnpm:target.pnpm,currentSource});
  const evidenceFile=writeExactReplayEvidence(root,exactReplay,evidence);
  console.log('EXACT_IMGENGINE_BROWSER_REPLAY '+JSON.stringify({...evidence,evidenceFile}));
 }else if(replay){
  const img=join(ws,paths[0]),im=imgBuildEnv;
  pm(['exec','nuxt','prepare'],img,im);
  pm(['exec','vitest','run'],img,im);
  pm(['exec','nuxt','generate'],img,im);node(['scripts/prepare-free-static.mjs'],img,im);node(['scripts/verify-free-static.mjs'],img,im);assertSourceCommit();
  checked('pnpm',browserInstallArgs(replay),ws,{},false,browserInstallTimeoutMs);
  const entry="import {runFreeStaticBrowserMatrix} from './scripts/run-free-static-browser-matrix.mjs';process.exitCode=runFreeStaticBrowserMatrix(undefined,["+JSON.stringify(replay)+"]);";
  checked(process.execPath,['--input-type=module','-e',entry],img,im,false,2400000);
  assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
  assert.deepEqual(readFileSync(join(ws,'pnpm-workspace.yaml')),policyBytes);
  for(const [p,sha] of manifests)assert.equal(digest(readFileSync(join(ws,p))),sha);
  verifySource();
  const inputs={checkoutCommit:checked('git',['rev-parse','HEAD'],root,{},true),lockSha256:digest(lock),node:process.version,pnpm:target.pnpm,currentSource};
  const first=readBuildInventory(join(root,'dist','build-drift-candidate'),inputs),again=makeBuildInventory(join(img,'.output/public'),inputs);
  const comparison=compareBuildInventories(first,again,inputs,replay);
  writeBuildObservation(join(root,'dist','build-drift-observation'),comparison);
  console.log('UNIFIED_BUILD_DRIFT '+JSON.stringify({project:replay,identical:comparison.identical,counts:comparison.counts,unchanged:comparison.unchanged,candidateTree:comparison.candidateTree,replayTree:comparison.replayTree,publicationAuthorized:false}));
  assert.ok(comparison.identical,'IMGENGINE Free output differs from the candidate. Inspect the inventory before release.');
  console.log('UNIFIED_FROZEN_BROWSER_PASS '+JSON.stringify({project:replay,lockSha256:digest(lock),...inventory(join(img,'.output/public')),status:'diagnostic-not-approved'}));
 }else{
 const lang=join(ws,paths[2]);node(['--test',...readdirSync(join(lang,'tests')).filter(x=>x.endsWith('.test.js')).map(x=>'tests/'+x)],lang);node(['infra/http-smoke.mjs'],lang);
 node(['--input-type=module','-e',"import {checkIntegrity} from './infra/shell-integrity.mjs';await checkIntegrity()"],lang);
 console.log('UNIFIED_PRODUCT '+JSON.stringify({name:'language-platform',...inventory(join(lang,'public'))}));
 const img=join(ws,paths[0]),im=imgBuildEnv;
 pm(['exec','nuxt','prepare'],img,im);pm(['exec','vitest','run'],img,im);
 pm(['exec','nuxt','generate'],img,im);node(['scripts/prepare-free-static.mjs'],img,im);node(['scripts/verify-free-static.mjs'],img,im);assertSourceCommit();
 console.log('UNIFIED_PRODUCT '+JSON.stringify({name:'imgengine-free',...inventory(join(img,'.output/public'))}));
 const design=join(ws,paths[1]),dp={DP_BUILD_PROFILE:'static'};
 // The verified canonical Design page and notice configuration are copied unchanged.
 pm(['exec','nuxt','typecheck'],design,dp);pm(['exec','vitest','run'],design,dp);pm(['exec','nuxt','generate'],design,dp);
 const evidence=await import(new URL('file://'+join(design,'scripts/native-free-static-evidence.mjs')));
 const {rows,...staticSummary}=evidence.inventory(join(design,'.output/public'));assert.equal(staticSummary.sourceMaps,0);
 console.log('UNIFIED_PRODUCT '+JSON.stringify({name:'design-platform',...staticSummary}));
 for(const [p,sha] of manifests)assert.equal(digest(readFileSync(join(ws,p))),sha);
 assert.deepEqual(readFileSync(join(ws,'pnpm-workspace.yaml')),policyBytes);assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
 console.log('UNIFIED_ACTUAL_SOURCE_PASS; one candidate lock, actual web source build and tests, no production authorization');
 // Actual browser parity on the exact captured common lock; no native build hooks.
 checked('pnpm',browserInstallArgs(),ws,{},false,browserInstallTimeoutMs);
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
 if(exportProducts||accountingAdmission){
  const source=readFileSync(join(root,'tests/product-acceptance/language-browser-smoke.mjs'));
  assert.equal(gitBlobId(source),read('engineering/product-workspace.json').languageBrowser.blob);
  const original=source.toString('utf8'),tail="if(process.argv.length===2)await import('./xlit-worker-browser-smoke.mjs');";
  assert.ok(original.trimEnd().endsWith(tail));writeFileSync(join(lang,'infra/browser-smoke.mjs'),original.slice(0,original.lastIndexOf(tail)),{flag:'wx'});
  node(['infra/browser-smoke.mjs'],lang,{CHROME_BIN:chrome});node(['infra/offline-update-smoke.mjs'],lang,{CHROME_BIN:chrome});node(['infra/docx-office-smoke.mjs'],lang);
  verifyDesignStage();
  verifySource();
 }
 if(exportProducts){
  const checkoutCommit=checked('git',['rev-parse','HEAD'],root,{},true);
  const exported=exportUnifiedProducts(join(root,'dist'),{checkoutCommit,lockSha256:digest(lock),policySha256:digest(policyBytes),manifests,currentSource,audit:report},{'language-platform':join(lang,'public'),'imgengine-free':join(img,'.output/public'),'design-platform':join(design,'.output/public')},join(temp,'design-headers.txt'));
  console.log('UNIFIED_PRODUCT_EXPORT '+JSON.stringify(exported));
  writeBundleEvidence(join(root,'dist/unified-products'),notices,join(root,'dist/bundled-notice-evidence.json'));
  const {chromium,firefox,webkit}=await import(new URL('file://'+join(ws,'node_modules/playwright/index.mjs')));
  await verifyUnifiedNavigation(chromium,join(root,'dist/unified-products'),[firefox,webkit]);
  await verifyHostedOriginBrowser(chromium,join(root,'dist/unified-products'));
 }
 verifySource();
 if(accountingAdmission){
  const entry="import {runFreeStaticBrowserMatrix} from './scripts/run-free-static-browser-matrix.mjs';process.exitCode=runFreeStaticBrowserMatrix(undefined,['mobile-chromium','desktop-firefox','desktop-webkit']);";
  checked(process.execPath,['--input-type=module','-e',entry],img,im,false,5400000);
  verifyDesignStage();verifySource();
  for(const row of accountingSource)assert.deepEqual(readFileSync(join(ws,row.path)),row.content,'Accounting candidate source drift');
  assert.deepEqual(readAccountingCandidate(root),accountingSource);
  console.log('ACCOUNTING_EXISTING_PRODUCT_PARITY_PASS '+JSON.stringify({lockSha256:digest(lock),policySha256:digest(policyBytes),products:['imgengine-free','design-platform','language-platform'],imgengineProjects:['desktop-chromium','mobile-chromium','desktop-firefox','desktop-webkit'],publicationAuthorized:false}));
 }
 if(capture){
  const output=join(root,'dist');if(!existsSync(output))mkdirSync(output,{mode:0o755});
  const st=lstatSync(output);assert.ok(st.isDirectory()&&!st.isSymbolicLink(),'unsafe capture directory');
  const targetDir=join(output,'mixed-lock-candidate');assert.ok(!existsSync(targetDir),'capture already exists');
  assert.ok(lock.length>0&&lock.length<=1024*1024,'candidate lock byte limit');
  const checkoutCommit=checked('git',['rev-parse','HEAD'],root,{},true);assert.match(checkoutCommit,/^[a-f0-9]{40}$/);
  const receipt={schema:1,status:'tested-mixed-lock-not-release-approved',checkoutCommit,node:process.version,pnpm:target.pnpm,currentSource,lock:{sha256:digest(lock),bytes:lock.length,policySha256:digest(policyBytes),manifests},audit:report,noticeInventorySha256:digest(Buffer.from(JSON.stringify(notices))),noticeCounts:{packages:notices.length,missingConventional:notices.filter(n=>!n.notices.length).length},browserScope:['imgengine-desktop-chromium','design-chromium','design-firefox','design-webkit'],designTreeSha256:evidence.inventory(join(design,'.output/public')).treeSha256,detachedHeadersSha256:digest(readFileSync(join(temp,'design-headers.txt')))};
  const receiptBytes=Buffer.from(JSON.stringify(receipt,null,2)+'\n');assert.ok(receiptBytes.length<=8192);
  mkdirSync(targetDir,{mode:0o700});writeFileSync(join(targetDir,'pnpm-lock.yaml'),lock,{flag:'wx'});writeFileSync(join(targetDir,'receipt.json'),receiptBytes,{flag:'wx'});
  assert.equal(digest(readFileSync(join(targetDir,'pnpm-lock.yaml'))),receipt.lock.sha256);
  const inputs={checkoutCommit,lockSha256:digest(lock),node:process.version,pnpm:target.pnpm,currentSource};
  const imgInventory=makeBuildInventory(join(img,'.output/public'),inputs);
  writeBuildInventory(join(output,'build-drift-candidate'),imgInventory);
  console.log('UNIFIED_BUILD_DRIFT_CANDIDATE '+JSON.stringify({tree:imgInventory.tree,rowsSha256:imgInventory.rowsSha256,publicationAuthorized:false}));
  console.log('UNIFIED_CAPTURE '+JSON.stringify({sha256:receipt.lock.sha256,bytes:receipt.lock.bytes,receiptSha256:digest(receiptBytes),status:receipt.status}));
 }
 console.log('UNIFIED_MIXED_LOCK_BROWSER_PASS; mixed-version candidate, desktop Chromium IMGENGINE and Design cross-browser, not production approval');
 }
}finally{rmSync(temp,{recursive:true,force:true});}
