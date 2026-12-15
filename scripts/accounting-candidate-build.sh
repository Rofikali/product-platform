#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
cd "$root"
test "$(node --version)" = "v$(jq -er .node engineering/dependencies/dev-targets.json)"
test "$(pnpm --version)" = "$(jq -er .versions.pnpm engineering/dependencies/targets.json)"
node scripts/accounting-candidate-source.mjs
node --test apps/accounting-platform/tests/core.test.ts
test -z "$(git status --porcelain --untracked-files=no)"
before="$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
tmp="$(mktemp -d)"
scratch=''
trap 'rm -rf -- "$tmp"; if [[ -n "$scratch" ]]; then rm -rf -- "$scratch"; fi' EXIT
# Exercise the actual portable export on every build, even without an owner-selected path.
if [[ -z "${ACCOUNTING_LOCAL_STATIC_EXPORT:-}" ]]; then
 scratch="$(mktemp -d)"
 export ACCOUNTING_LOCAL_STATIC_EXPORT="$scratch/candidate"
fi
git archive HEAD | tar -x -C "$tmp"
(
 cd "$tmp"
 # Use the exact committed, independently accepted lock; no registry
 # re-resolution. Verify against the unchanged canonical baseline before copy.
 node scripts/accounting-workspace-pin.mjs "$root" "$tmp/migration/accounting-workspace-verified" "$(pnpm --version)" "$tmp/apps/accounting-platform/package.json"
 cp -- migration/accounting-workspace-verified/pnpm-lock.yaml pnpm-lock.yaml
 cp -- migration/accounting-workspace-verified/pnpm-workspace.yaml pnpm-workspace.yaml
 node scripts/accounting-admission-delta.mjs "$root/pnpm-lock.yaml" pnpm-lock.yaml "$root/pnpm-workspace.yaml" pnpm-workspace.yaml | tee "$tmp/preserved-admission.log"
 lock_before="$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
 pnpm install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
 test "$lock_before" = "$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
 pnpm audit --audit-level low
 # Build-only, exact npm versions and frozen lock integrity. Do not commit models.
 node --input-type=module - <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync,mkdirSync,readdirSync,copyFileSync,statSync,existsSync} from 'node:fs';
 import {join} from 'node:path';
 import {createHash} from 'node:crypto';
 const app='apps/accounting-platform', modules=join(app,'node_modules'), dest=join(app,'public','ocr');
 assert.ok(!existsSync(dest),'unexpected existing OCR asset directory');
 mkdirSync(dest,{recursive:true});
 const packages={'tesseract.js':'7.0.0','tesseract.js-core':'7.0.0','@tesseract.js-data/eng':'1.0.0','@tesseract.js-data/asm':'1.0.0'};
 const assets=[],licenses=[];
 function copy(pkg,source,target){
   const from=join(modules,pkg,source),to=join(dest,target),size=statSync(from).size;
   assert.ok(size>0&&size<=25*1024*1024,'OCR individual asset budget');
   copyFileSync(from,to);
   assets.push({package:pkg,path:target,bytes:size,sha256:createHash('sha256').update(readFileSync(to)).digest('hex')});
 }
 for(const [name,version] of Object.entries(packages)){
   const meta=JSON.parse(readFileSync(join(modules,name,'package.json'),'utf8'));
   assert.equal(meta.name,name);assert.equal(meta.version,version);
   assert.ok(['Apache-2.0','MIT'].includes(meta.license),'unreviewed OCR package license declaration');
   licenses.push({name,version,declaredLicense:meta.license});
   for(const file of readdirSync(join(modules,name)).filter(x=>/^(license|notice)(\.|$)/i.test(x))){
     if(statSync(join(modules,name,file)).isFile())copy(name,file,name.replace(/[^a-z0-9.-]/gi,'_')+'-'+file);
   }
 }
 copy('tesseract.js','dist/worker.min.js','worker.min.js');
 for(const variant of ['tesseract-core-lstm','tesseract-core-simd-lstm','tesseract-core-relaxedsimd-lstm']){
   copy('tesseract.js-core',variant+'.wasm.js',variant+'.wasm.js');
   if(existsSync(join(modules,'tesseract.js-core',variant+'.wasm')))copy('tesseract.js-core',variant+'.wasm',variant+'.wasm');
 }
 for(const lang of ['eng','asm'])copy('@tesseract.js-data/'+lang,'4.0.0_best_int/'+lang+'.traineddata.gz',lang+'.traineddata.gz');
 const total=assets.reduce((n,a)=>n+a.bytes,0);
 assert.ok(total<=60*1024*1024,'OCR aggregate asset budget');
 writeFileSync(join(dest,'manifest.json'),JSON.stringify({status:'development-candidate-not-release-approved',packages:licenses,totalBytes:total,assets},null,2)+'\n');
 console.log('ACCOUNTING_OCR_ASSETS '+JSON.stringify({files:assets.length,totalBytes:total,packages:licenses}));
NODE
 pnpm --filter @product-platform/accounting-platform run typecheck
 pnpm --filter @product-platform/accounting-platform run build:static
 test -s apps/accounting-platform/.output/public/index.html
 test -z "$(find apps/accounting-platform/.output/public -type f -name '*.map' -print -quit)"

 # Separate shipped bundle evidence from the wider installed build graph.
 # Vite attribution is a review lead, not complete redistribution clearance.
 node --input-type=module - "$tmp" <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync,lstatSync} from 'node:fs';
 import {join} from 'node:path';
 import {createHash} from 'node:crypto';
 import {inventoryInstalled} from './scripts/dependency-notice-review.mjs';
 import {parseViteJson,reconcileBundle} from './scripts/bundled-notice-evidence.mjs';
 const [tmp]=process.argv.slice(2),root='apps/accounting-platform/.output/public';
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const regular=(path,max)=>{const st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=max);return readFileSync(path);};
 const installed=inventoryInstalled('node_modules/.pnpm');
 const workspaces=['design-system','image-tools','browser-storage','web-workers','file-validation'].map(name=>{
   const path='packages/'+name+'/package.json',bytes=regular(path,65536),p=JSON.parse(bytes);
   assert.equal(p.name,'@product-platform/'+name);assert.equal(p.private,true);
   return {name:p.name,version:p.version,manifestPath:path,manifestSha256:hash(bytes),status:'first-party-source-rights-review-required'};
 });
 const reportPath='_nuxt/third-party-licenses.json',reportBytes=regular(join(root,reportPath),4*1024*1024);
 const rows=parseViteJson(reportBytes);
 const local=rows.filter(r=>workspaces.some(w=>w.name===r.name&&w.version===r.version));
 const bundle=reconcileBundle(rows.filter(r=>!local.includes(r)),installed);
 const ocrBytes=regular(join(root,'ocr/manifest.json'),1024*1024),ocr=JSON.parse(ocrBytes);
 assert.equal(ocr.status,'development-candidate-not-release-approved');
 const copied=ocr.packages.map(p=>{
   const item=installed.find(i=>i.name===p.name&&i.version===p.version);
   assert.ok(item,'copied package absent from frozen install');assert.equal(item.license,p.declaredLicense);
   const assets=ocr.assets.filter(a=>a.package===p.name);
   assert.ok(assets.length>0);
   for(const a of assets){
     assert.match(a.path,/^[A-Za-z0-9_.-]+$/);
     const bytes=regular(join(root,'ocr',a.path),25*1024*1024);
     assert.equal(bytes.length,a.bytes);assert.equal(hash(bytes),a.sha256);
   }
   return {name:item.name,version:item.version,declaredLicense:item.license,noticeFiles:item.notices,alternativeLeads:item.alternatives,readmeLeads:item.readmeLeads,status:item.status,assets};
 });
 const evidence={schema:1,status:'review-leads-not-redistribution-clearance',publicationAuthorized:false,lockSha256:hash(regular('pnpm-lock.yaml',1024*1024)),vite:{path:reportPath,sha256:hash(reportBytes),reportedIdentities:rows.length,thirdParty:bundle,firstPartyReported:local,noticeGaps:bundle.filter(r=>r.reviewStatus==='notice-gap-review-required').length},copiedOcr:{manifestSha256:hash(ocrBytes),packages:copied},firstPartyWorkspace:workspaces,installed:{identities:installed.length,conventional:installed.filter(r=>r.notices.length).length,leads:installed.filter(r=>!r.notices.length).map(({name,version,license,status})=>({name,version,license,status}))},limitations:['Vite report does not prove complete runtime attribution, especially worker chunks, CSS, generated code and copied assets.','OCR package declarations and model source licenses must be independently reconciled; no missing notice is treated as cleared.','First-party and original imported source rights are outside this automated review.']};
 const bytes=JSON.stringify(evidence,null,2)+'\n';
 assert.ok(Buffer.byteLength(bytes)<=1024*1024);
 writeFileSync(join(tmp,'accounting-notice-evidence.json'),bytes,{flag:'wx'});
 console.log('ACCOUNTING_RELEASE_NOTICE_EVIDENCE '+JSON.stringify({status:evidence.status,reportSha256:evidence.vite.sha256,reportedIdentities:rows.length,thirdParty:bundle.length,noticeGaps:evidence.vite.noticeGaps,copiedPackages:copied.length,copiedNoticeLeads:copied.filter(r=>!r.noticeFiles.length).map(r=>({name:r.name,version:r.version,license:r.declaredLicense,status:r.status})),sha256:hash(bytes),publicationAuthorized:false}));
NODE
 # Offline worker is generated from the exact static output, never runtime user data.
 node --input-type=module - <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync,readdirSync,lstatSync} from 'node:fs';
 import {join} from 'node:path';
 import {createHash} from 'node:crypto';
 const root='apps/accounting-platform/.output/public';
 const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
 const assets=[];
 function walk(dir,relative=''){
   for(const name of readdirSync(dir).sort()){
     assert.match(name,/^[A-Za-z0-9_.-]+$/);
     assert.ok(name!=='.'&&name!=='..');
     const path=relative+'/'+name,full=join(dir,name),st=lstatSync(full);
     assert.ok(!st.isSymbolicLink(),'unsafe static output');
     if(st.isDirectory())walk(full,path);
     else{
       assert.ok(st.isFile()&&st.size<=25*1024*1024,'offline asset budget');
       assert.ok(path!=='/accounting-offline-worker.js'&&!path.endsWith('.map'),'unexpected offline source');
       assets.push({path,bytes:st.size,sha256:hash(readFileSync(full))});
     }
   }
 }
 walk(root);
 const total=assets.reduce((n,a)=>n+a.bytes,0);
 assert.ok(assets.length<=2000&&total<=80*1024*1024,'offline aggregate budget');
 assert.ok(assets.some(a=>a.path==='/index.html'));
 const worker=readFileSync('apps/accounting-platform/src/offline-worker.mjs','utf8');
 const version=hash(JSON.stringify(assets)+'\n'+worker);
 writeFileSync(join(root,'accounting-offline-worker.js'),'const OFFLINE_VERSION='+JSON.stringify(version)+';\nconst OFFLINE_ASSETS='+JSON.stringify(assets)+';\n'+worker);
 console.log('ACCOUNTING_OFFLINE_ASSETS '+JSON.stringify({files:assets.length,totalBytes:total,version}));
NODE

 # Cloudflare consumes _headers as deployment metadata, not an HTTP asset.
 # Generate AFTER offline manifest so the worker never requests _headers.
 node --input-type=module - <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync,readdirSync,lstatSync} from 'node:fs';
 import {join} from 'node:path';
 import {createHash} from 'node:crypto';
 const root='apps/accounting-platform/.output/public',hashes=new Set();
 function walk(dir){
   for(const name of readdirSync(dir).sort()){
     const file=join(dir,name),st=lstatSync(file);
     assert.ok(!st.isSymbolicLink());
     if(st.isDirectory())walk(file);
     else if(name.endsWith('.html')){
       const html=readFileSync(file,'utf8').replace(/\r\n?/g,'\n');
       for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
         if(!/\bsrc\s*=/i.test(m[1])&&m[2].trim())hashes.add("'sha256-"+createHash('sha256').update(m[2]).digest('base64')+"'");
       }
     }
   }
 }
 walk(root);
 // Only exact generated bootstrap scripts are admitted; never allow arbitrary
 // inline script or JS eval. Local WASM compilation is explicitly permitted.
 const csp=["default-src 'none'","script-src 'self' 'wasm-unsafe-eval' "+[...hashes].sort().join(' '),"style-src 'self' 'unsafe-inline'","img-src 'self' blob: data:","font-src 'self' data:","connect-src 'self' blob:","worker-src 'self'","object-src 'none'","base-uri 'none'","form-action 'none'","frame-ancestors 'none'"].map(x=>x.trim()).join('; ');
 const headers={'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()','X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-cache'};
 const lines=['/*',...Object.entries(headers).map(([k,v])=>'  '+k+': '+v)];
 assert.ok(lines.every(x=>x.length<=2000),'Cloudflare header line budget');
 writeFileSync(join(root,'_headers'),lines.join('\n')+'\n',{flag:'wx'});
 console.log('ACCOUNTING_STATIC_HEADERS_GENERATED '+JSON.stringify({inlineScriptHashes:hashes.size,headerCount:Object.keys(headers).length,publicationAuthorized:false}));
NODE

 pnpm exec playwright install chromium
 node scripts/accounting-candidate-browser.mjs
 node --test scripts/accounting-candidate-static-verify.test.mjs
 test "$lock_before" = "$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
 printf 'ACCOUNTING_CANDIDATE_LOCK %s\n' "$(sha256sum pnpm-lock.yaml)"
 # Inventory the actual post-browser static tree, including the generated worker.
 # Optional local export is never a deploy, release artifact or provider call.
 node --input-type=module - "$root" "$tmp" "$(git -C "$root" rev-parse HEAD)" <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync,mkdirSync,rmSync} from 'node:fs';
 import {join,resolve,dirname,isAbsolute,relative,sep} from 'node:path';
 import {createHash} from 'node:crypto';
 const [checkout,staged,commit]=process.argv.slice(2);
 const root=resolve('apps/accounting-platform/.output/public');
 const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
 const files=[];
 function walk(dir,prefix=''){
   for(const name of readdirSync(dir).sort()){
     assert.match(name,/^[A-Za-z0-9_.-]+$/);
     assert.ok(name!=='.'&&name!=='..'&&!name.startsWith('.'),'hidden/unsafe output path');
     const path=prefix+name,full=join(dir,name),st=lstatSync(full);
     assert.ok(!st.isSymbolicLink(),'symlink in static output');
     if(st.isDirectory())walk(full,path+'/');
     else{
       assert.ok(st.isFile()&&!path.endsWith('.map')&&st.size<=25*1024*1024,'invalid static output');
       const bytes=readFileSync(full);
       assert.equal(bytes.length,st.size);
       files.push({path,bytes:st.size,sha256:digest(bytes)});
     }
   }
 }
 walk(root);
 const totalBytes=files.reduce((n,x)=>n+x.bytes,0);
 const largest=files.reduce((a,b)=>b.bytes>a.bytes?b:a,{path:'',bytes:0});
 assert.ok(files.length>0&&files.length<=2000&&totalBytes<=80*1024*1024);
 for(const required of ['index.html','accounting-offline-worker.js','ocr/manifest.json','ocr/eng.traineddata.gz','ocr/asm.traineddata.gz'])assert.ok(files.some(x=>x.path===required),'missing required asset');
 const manifest={schema:1,status:'local-static-development-candidate-not-release-approved',checkoutCommit:commit,publicationAuthorized:false,assetCount:files.length,totalBytes,largestAsset:largest,inventorySha256:digest(JSON.stringify(files)),files};
 const bytes=JSON.stringify(manifest,null,2)+'\n';
 writeFileSync(join(staged,'static-inventory.verify.json'),bytes,{flag:'wx'});
 const providerTemplate=JSON.stringify({name:'accounting-platform-candidate',compatibility_date:'2026-12-14',workers_dev:false,preview_urls:false,assets:{directory:'./public',not_found_handling:'none'}},null,2)+'\n';
 const evidence=process.env.ACCOUNTING_CANDIDATE_EVIDENCE_DIR;
 if(evidence){assert.ok(isAbsolute(evidence),'evidence path must be absolute');mkdirSync(evidence,{recursive:true});writeFileSync(join(evidence,'static-inventory.json'),bytes,{flag:'wx'});writeFileSync(join(evidence,'wrangler.candidate.json'),providerTemplate,{flag:'wx'});}
 const target=process.env.ACCOUNTING_LOCAL_STATIC_EXPORT;
 if(target){
   assert.ok(isAbsolute(target)&&resolve(target)===target&&target!==sep,'export needs normalized absolute directory');
   const parent=realpathSync(dirname(target)),dest=join(parent,target.slice(dirname(target).length).replace(/^\/+/,''));
   const inside=(base,p)=>{const r=relative(realpathSync(base),p);return r===''||(!r.startsWith('..'+sep)&&r!=='..'&&!isAbsolute(r));};
   assert.ok(!inside(checkout,dest)&&!inside(staged,dest),'export must be outside checkout and temporary workspace');
   mkdirSync(dest,{mode:0o700}); // refuse existing target; never overwrite an export
   try{
     const pub=join(dest,'public');mkdirSync(pub,{mode:0o700});
     for(const file of files){
       const src=join(root,file.path),out=join(pub,file.path),content=readFileSync(src);
       assert.equal(content.length,file.bytes);assert.equal(digest(content),file.sha256);
       mkdirSync(dirname(out),{recursive:true,mode:0o700});writeFileSync(out,content,{flag:'wx',mode:0o600});
       assert.equal(digest(readFileSync(out)),file.sha256);
     }
     writeFileSync(join(dest,'static-inventory.json'),bytes,{flag:'wx',mode:0o600});
     writeFileSync(join(dest,'wrangler.candidate.json'),providerTemplate,{flag:'wx',mode:0o600});
   }catch(error){rmSync(dest,{recursive:true,force:true});throw error;}
 }
 console.log('ACCOUNTING_STATIC_INVENTORY_PASS '+JSON.stringify({assetCount:files.length,totalBytes,largestAsset:largest,inventorySha256:manifest.inventorySha256,publicationAuthorized:false,localExport:Boolean(target)}));
NODE
 node scripts/accounting-candidate-static-verify.mjs "$ACCOUNTING_LOCAL_STATIC_EXPORT" "$(git -C "$root" rev-parse HEAD)" "$(jq -er .inventorySha256 "$tmp/static-inventory.verify.json")" | tee "$tmp/portable-verification.log"
 node scripts/accounting-candidate-local-serve.mjs "$ACCOUNTING_LOCAL_STATIC_EXPORT" "$(git -C "$root" rev-parse HEAD)" "$(jq -er .inventorySha256 "$tmp/static-inventory.verify.json")" --probe | tee "$tmp/local-acceptance-server.log"
 node scripts/accounting-candidate-preview-browser.mjs "$ACCOUNTING_LOCAL_STATIC_EXPORT" "$(git -C "$root" rev-parse HEAD)" "$(jq -er .inventorySha256 "$tmp/static-inventory.verify.json")" | tee "$tmp/preview-browser.log"
 if [[ -n "${ACCOUNTING_CANDIDATE_EVIDENCE_DIR:-}" ]]; then
   mkdir -p -- "$ACCOUNTING_CANDIDATE_EVIDENCE_DIR"
   cp -- "$tmp/portable-verification.log" "$tmp/accounting-notice-evidence.json" "$tmp/local-acceptance-server.log" "$tmp/preview-browser.log" "$ACCOUNTING_CANDIDATE_EVIDENCE_DIR/"
   cp -- pnpm-lock.yaml pnpm-workspace.yaml "$tmp/preserved-admission.log" "$ACCOUNTING_CANDIDATE_EVIDENCE_DIR/"
 fi
)
test "$before" = "$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
if [[ -n "${ACCOUNTING_CANDIDATE_EVIDENCE_DIR:-}" ]]; then
 node --input-type=module - "$ACCOUNTING_CANDIDATE_EVIDENCE_DIR" "$(git rev-parse HEAD)" "$(pnpm --version)" <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync} from 'node:fs';
 import {join} from 'node:path';
 import {createHash} from 'node:crypto';
 import {readAccountingCandidate,candidatePaths} from './scripts/accounting-candidate-source.mjs';
 import {compareAdmission} from './scripts/accounting-admission-delta.mjs';
 const [dir,checkoutCommit,pnpm]=process.argv.slice(2);
 const lock=readFileSync(join(dir,'pnpm-lock.yaml')),policy=readFileSync(join(dir,'pnpm-workspace.yaml'));
 const result=compareAdmission(readFileSync('pnpm-lock.yaml'),lock,readFileSync('pnpm-workspace.yaml'),policy);
 const rows=readAccountingCandidate();assert.equal(rows.length,candidatePaths.length);
 const accountingSourceSha256=createHash('sha256').update(JSON.stringify(rows.map(({content,...row})=>row))).digest('hex');
 const receipt={schema:1,status:'isolated-accounting-not-canonical-admission',checkoutCommit,node:process.version,pnpm,lockSha256:result.candidateLockSha256,policySha256:result.candidatePolicySha256,accountingSourceSha256,publicationAuthorized:false};
 writeFileSync(join(dir,'receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
NODE
fi
echo 'ACCOUNTING_CANDIDATE_BUILD_PASS — isolated lock and static browser smoke; no release approval'
