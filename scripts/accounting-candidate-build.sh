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
 node scripts/accounting-workspace-pin.mjs --document-only "$root" "$(pnpm --version)"
 cp -- migration/accounting-pdf-workspace-verified/document-only-lock.yaml pnpm-lock.yaml
 cp -- migration/accounting-workspace-verified/pnpm-workspace.yaml pnpm-workspace.yaml
 node scripts/accounting-admission-delta.mjs "$root/pnpm-lock.yaml" pnpm-lock.yaml "$root/pnpm-workspace.yaml" pnpm-workspace.yaml | tee "$tmp/preserved-admission.log"
 lock_before="$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
 pnpm install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
 test "$lock_before" = "$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
 test ! -e apps/accounting-platform/node_modules/write-excel-file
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
 const assets=[],licenses=[],runtimeDeduplication=[];
 const gitBlobSha=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 const upstreamRevision='806cd9adc8c6e8abc11c782db1818c990576bebc';
 const upstreamModels={eng:{gitBlobSha1:'730a6a59010b9440e38dd85f9fe6b6bf0637e6eb',bytes:2952873},asm:{gitBlobSha1:'6a97cad7554249b02ffbbcb855863fae5517c006',bytes:1469955}};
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
   const wrapperPath=variant+'.wasm.js',binaryPath=variant+'.wasm';
   const wrapper=readFileSync(join(modules,'tesseract.js-core',wrapperPath));
   const binaryFile=join(modules,'tesseract.js-core',binaryPath);
   // Frozen package may contain an Emscripten single-file wrapper as well as
   // the external binary. Omit ONLY a complete, byte-identical data-URI
   // payload; partial matches or alternative builds retain the binary.
   if(!existsSync(binaryFile)){runtimeDeduplication.push({variant,wrapperPath,binaryPath,status:'upstream-binary-absent',omittedBytes:0});continue;}
   const binary=readFileSync(binaryFile);
   assert.ok(binary.length>8&&binary.length<=25*1024*1024&&binary.subarray(0,4).equals(Buffer.from([0,97,115,109])),'invalid installed WASM binary');
   const encoded=binary.toString('base64'),source=wrapper.toString('utf8');
   const payloads=[...source.matchAll(/data:application\/(?:octet-stream|wasm);base64,([A-Za-z0-9+/]+={0,2})/g)].map(m=>m[1]);
   const exact=payloads.some(p=>p===encoded&&Buffer.from(p,'base64').equals(binary));
   if(!exact)copy('tesseract.js-core',binaryPath,binaryPath);
   runtimeDeduplication.push({variant,wrapperPath,binaryPath,status:exact?'exact-embedded-binary-omitted':'external-binary-retained',binaryBytes:binary.length,binarySha256:createHash('sha256').update(binary).digest('hex'),wrapperSha256:createHash('sha256').update(wrapper).digest('hex'),omittedBytes:exact?binary.length:0});
 }
 for(const lang of ['eng','asm'])copy('@tesseract.js-data/'+lang,'4.0.0_best_int/'+lang+'.traineddata.gz',lang+'.traineddata.gz');
 // Exact upstream compressed model identities are pinned from the immutable
 // naptha/tessdata tree. SHA-1 is Git's content identity, not a security
 // replacement for the frozen npm integrity and staged SHA-256 evidence.
 const sourceLicense=readFileSync('docs/architecture/ACCOUNTING-PLATFORM-OCR-UPSTREAM-LICENSE.md');
 assert.equal(gitBlobSha(sourceLicense),'261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64','upstream OCR license byte drift');
 const licensePath='tessdata-upstream-LICENSE.txt';
 writeFileSync(join(dest,licensePath),sourceLicense,{flag:'wx'});
 const license={sourcePath:'LICENSE',path:licensePath,bytes:sourceLicense.length,gitBlobSha1:gitBlobSha(sourceLicense),sha256:createHash('sha256').update(sourceLicense).digest('hex'),declaredLicense:'Apache-2.0'};
 const models=Object.entries(upstreamModels).map(([lang,expected])=>{
   const path=lang+'.traineddata.gz',bytes=readFileSync(join(dest,path));
   assert.equal(bytes.length,expected.bytes,'upstream traineddata size drift '+lang);
   assert.equal(gitBlobSha(bytes),expected.gitBlobSha1,'upstream traineddata identity drift '+lang);
   return {package:'@tesseract.js-data/'+lang,version:'1.0.0',sourcePath:'4.0.0_best_int/'+path,path,bytes:bytes.length,gitBlobSha1:expected.gitBlobSha1,sha256:createHash('sha256').update(bytes).digest('hex')};
 });
 const upstreamProvenance={repository:'https://github.com/naptha/tessdata',revision:upstreamRevision,status:'exact-upstream-byte-match-license-review-required',license,models};
 const total=assets.reduce((n,a)=>n+a.bytes,0)+license.bytes;
 assert.ok(total<=60*1024*1024,'OCR aggregate asset budget');
 writeFileSync(join(dest,'manifest.json'),JSON.stringify({status:'development-candidate-not-release-approved',packages:licenses,totalBytes:total,assets,upstreamProvenance,runtimeDeduplication},null,2)+'\n');
 console.log('ACCOUNTING_OCR_UPSTREAM_PROVENANCE '+JSON.stringify(upstreamProvenance));
 console.log('ACCOUNTING_OCR_RUNTIME_DEDUPLICATION '+JSON.stringify(runtimeDeduplication));
 console.log('ACCOUNTING_OCR_ASSETS '+JSON.stringify({files:assets.length,totalBytes:total,packages:licenses}));
NODE

 # Copy only the independently verified browser modules and license. Optional
 # native canvas dependencies remain build-install metadata, never static assets.
 node --input-type=module - <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync,mkdirSync,lstatSync} from 'node:fs';
 import {join} from 'node:path';
 import {createHash} from 'node:crypto';
 const pin=JSON.parse(readFileSync('migration/accounting-pdf-workspace-verified/pin.json','utf8'));
 const pkg='apps/accounting-platform/node_modules/pdfjs-dist',dest='apps/accounting-platform/public/pdf';
 const meta=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8'));
 assert.equal(meta.name,'pdfjs-dist');assert.equal(meta.version,pin.version);assert.equal(meta.license,'Apache-2.0');
 mkdirSync(dest,{recursive:true});
 for(const a of pin.assets){
   const file=join(pkg,a.path==='LICENSE'?'LICENSE':'build/'+a.path),st=lstatSync(file);
   assert.ok(st.isFile()&&!st.isSymbolicLink());const b=readFileSync(file);
   assert.equal(b.length,a.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);
   writeFileSync(join(dest,a.path),b,{flag:'wx'});
 }
 writeFileSync(join(dest,'manifest.json'),JSON.stringify({status:'development-candidate-not-release-approved',version:pin.version,license:'Apache-2.0',assets:pin.assets,publicationAuthorized:false},null,2)+'\n',{flag:'wx'});
 console.log('ACCOUNTING_PDF_STATIC_ASSETS_PASS '+JSON.stringify({version:pin.version,assets:pin.assets,publicationAuthorized:false}));
NODE


 # Local font used by image exports, exact frozen package. Copy license alongside.
 node --input-type=module - <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
 import {join} from 'node:path';
 import {createHash} from 'node:crypto';
 const source='apps/accounting-platform/node_modules/@fontsource/noto-sans-bengali',dest='apps/accounting-platform/public/document-fonts';
 const meta=JSON.parse(readFileSync(join(source,'package.json'),'utf8'));assert.equal(meta.version,'5.2.11');assert.equal(meta.license,'OFL-1.1');
 mkdirSync(dest,{recursive:true});
 const files=[['files/noto-sans-bengali-bengali-400-normal.woff2','noto-sans-bengali.woff2']];
 const licenses=readdirSync(source).filter(n=>/^(license|ofl)(\.|$)/i.test(n));assert.ok(licenses.length);
 for(const n of licenses)files.push([n,n]);
 const assets=files.map(([from,path])=>{const b=readFileSync(join(source,from));assert.ok(b.length>0&&b.length<1024*1024);writeFileSync(join(dest,path),b,{flag:'wx'});return {path,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};});
 writeFileSync(join(dest,'manifest.json'),JSON.stringify({version:meta.version,license:meta.license,assets,publicationAuthorized:false},null,2)+'\n',{flag:'wx'});
 console.log('ACCOUNTING_DOCUMENT_FONT_PASS '+JSON.stringify({version:meta.version,assets,publicationAuthorized:false}));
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
 const proof=ocr.runtimeDeduplication;
 assert.deepEqual(proof.map(p=>p.variant),['tesseract-core-lstm','tesseract-core-simd-lstm','tesseract-core-relaxedsimd-lstm']);
 for(const p of proof){
   const wrapper=regular(join(root,'ocr',p.wrapperPath),25*1024*1024);
   if(p.status==='upstream-binary-absent'){assert.equal(p.omittedBytes,0);continue;}
   assert.equal(hash(wrapper),p.wrapperSha256);
   const original=regular(join('apps/accounting-platform/node_modules/tesseract.js-core',p.binaryPath),25*1024*1024);
   assert.equal(original.length,p.binaryBytes);assert.equal(hash(original),p.binarySha256);
   if(p.status==='exact-embedded-binary-omitted'){
     assert.equal(p.omittedBytes,p.binaryBytes);assert.ok(!ocr.assets.some(a=>a.path===p.binaryPath));
     const payloads=[...wrapper.toString('utf8').matchAll(/data:application\/(?:octet-stream|wasm);base64,([A-Za-z0-9+/]+={0,2})/g)].map(m=>m[1]);
     assert.ok(payloads.some(b=>Buffer.from(b,'base64').equals(original)));
   }else{assert.equal(p.status,'external-binary-retained');assert.equal(p.omittedBytes,0);assert.ok(ocr.assets.some(a=>a.path===p.binaryPath&&a.sha256===p.binarySha256));}
 }
 const upstream=ocr.upstreamProvenance;
 assert.equal(upstream?.status,'exact-upstream-byte-match-license-review-required');
 assert.equal(upstream.revision,'806cd9adc8c6e8abc11c782db1818c990576bebc');
 assert.equal(upstream.repository,'https://github.com/naptha/tessdata');
 const gitBlobSha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 assert.equal(upstream.license.path,'tessdata-upstream-LICENSE.txt');
 const licenseBytes=regular(join(root,'ocr',upstream.license.path),65536);
 assert.equal(gitBlobSha(licenseBytes),'261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64');
 assert.equal(hash(licenseBytes),upstream.license.sha256);assert.equal(licenseBytes.length,upstream.license.bytes);
 assert.deepEqual(upstream.models.map(m=>m.path).sort(),['asm.traineddata.gz','eng.traineddata.gz']);
 for(const m of upstream.models){
   const data=regular(join(root,'ocr',m.path),25*1024*1024);
   assert.equal(gitBlobSha(data),m.gitBlobSha1);assert.equal(hash(data),m.sha256);assert.equal(data.length,m.bytes);
   assert.ok(copied.some(p=>p.name===m.package&&p.version===m.version&&p.assets.some(a=>a.path===m.path&&a.sha256===m.sha256)));
 }
 const pdfBytes=regular(join(root,'pdf/manifest.json'),65536),pdf=JSON.parse(pdfBytes);
 const pdfPin=JSON.parse(readFileSync('migration/accounting-pdf-workspace-verified/pin.json','utf8'));
 assert.deepEqual(pdf.assets,pdfPin.assets);assert.equal(pdf.version,pdfPin.version);assert.equal(pdf.publicationAuthorized,false);
 for(const asset of pdf.assets){const b=regular(join(root,'pdf',asset.path),25*1024*1024);assert.equal(b.length,asset.bytes);assert.equal(hash(b),asset.sha256);}
 const pdfInstalled=installed.find(i=>i.name==='pdfjs-dist'&&i.version===pdf.version);assert.ok(pdfInstalled);assert.equal(pdfInstalled.license,'Apache-2.0');
 const copiedPdf={manifestSha256:hash(pdfBytes),version:pdf.version,assets:pdf.assets,noticeFiles:pdfInstalled.notices,status:'review-required'};
 const fontBytes=regular(join(root,'document-fonts/manifest.json'),65536),font=JSON.parse(fontBytes);
 assert.equal(font.version,'5.2.11');assert.equal(font.license,'OFL-1.1');assert.equal(font.publicationAuthorized,false);
 const fontPackage=installed.find(i=>i.name==='@fontsource/noto-sans-bengali'&&i.version===font.version);assert.ok(fontPackage);assert.equal(fontPackage.license,font.license);
 for(const asset of font.assets){const b=regular(join(root,'document-fonts',asset.path),1024*1024);assert.equal(b.length,asset.bytes);assert.equal(hash(b),asset.sha256);}
 const copiedFont={manifestSha256:hash(fontBytes),version:font.version,declaredLicense:font.license,assets:font.assets,noticeFiles:fontPackage.notices,status:'review-required'};
 assert.ok(!installed.some(i=>['write-excel-file','archiver-node','fflate'].includes(i.name)),'retired Excel dependency in installed inventory');
 const evidence={schema:1,copiedPdf,copiedFont,status:'review-leads-not-redistribution-clearance',publicationAuthorized:false,lockSha256:hash(regular('pnpm-lock.yaml',1024*1024)),vite:{path:reportPath,sha256:hash(reportBytes),reportedIdentities:rows.length,thirdParty:bundle,firstPartyReported:local,noticeGaps:bundle.filter(r=>r.reviewStatus==='notice-gap-review-required').length},copiedOcr:{manifestSha256:hash(ocrBytes),packages:copied,upstreamProvenance:upstream,runtimeDeduplication:proof},firstPartyWorkspace:workspaces,installed:{identities:installed.length,conventional:installed.filter(r=>r.notices.length).length,leads:installed.filter(r=>!r.notices.length).map(({name,version,license,status})=>({name,version,license,status}))},limitations:['Vite report does not prove complete runtime attribution, especially worker chunks, CSS, generated code and copied assets.','OCR package declarations and model source licenses must be independently reconciled; no missing notice is treated as cleared.','First-party and original imported source rights are outside this automated review.']};
 const bytes=JSON.stringify(evidence,null,2)+'\n';
 assert.ok(Buffer.byteLength(bytes)<=1024*1024);
 writeFileSync(join(tmp,'accounting-notice-evidence.json'),bytes,{flag:'wx'});
 console.log('ACCOUNTING_RELEASE_NOTICE_EVIDENCE '+JSON.stringify({status:evidence.status,reportSha256:evidence.vite.sha256,reportedIdentities:rows.length,thirdParty:bundle.length,noticeGaps:evidence.vite.noticeGaps,copiedPackages:copied.length,upstreamByteMatches:upstream.models.length,upstreamLicenseIncluded:true,copiedNoticeLeads:copied.filter(r=>!r.noticeFiles.length).map(r=>({name:r.name,version:r.version,license:r.declaredLicense,status:r.status})),sha256:hash(bytes),publicationAuthorized:false}));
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
 node scripts/accounting-candidate-browser.mjs | tee "$tmp/accounting-browser.log"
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
 for(const required of ['index.html','accounting-offline-worker.js','ocr/manifest.json','ocr/eng.traineddata.gz','ocr/asm.traineddata.gz','ocr/tessdata-upstream-LICENSE.txt','pdf/pdf.mjs','pdf/pdf.worker.mjs','pdf/LICENSE','pdf/manifest.json'])assert.ok(files.some(x=>x.path===required),'missing required asset');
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
   # Keep only synthetic aggregate browser measurements in the evidence packet.
   grep -E '^ACCOUNTING_(PRINTED_FULL_GRID_METRICS |COMPOSITE_LAYOUT_PASS |EXTRACTION_TIMING_PASS |ASSAMESE_BENCHMARK |ASSAMESE_DEGRADED_PASS |INDEPENDENT_REFERENCE_PASS |OCR_UPSTREAM_NOTICE_PASS |FINACLE_PDF_INPUT_PASS |FINACLE_DIGITAL_PDF_PASS |BANK_BOUNDED_PDF_PASS |HIGH_RES_SCAN_PASS |BANK_PHYSICAL_REGISTER_PASS |BANK_LINE_REVIEW_PASS |BANK_OBSERVATIONS_PASS |BANK_MONTH_BATCH_PASS |BANK_ANNUAL_PASS |BANK_CASH_CONTRA_PASS |VERIFIED_MEETINGS_PASS |PARTY_LEDGER_PASS |PARTY_REPORT_PASS |PRACTICE_ISOLATION_PASS |RULED_REGISTER_PASS |PRACTICE_COMPONENT_PASS |BANK_SPATIAL_HEADER_PASS |BANK_PARTICULARS_PASS |BANK_PURPOSE_PASS |BANK_CONTROLS_PASS |BANK_LARGE_REVIEW_PASS |BANK_EDIT_SUMMARY_PASS |BANK_PRINTED_YEAR_PASS |BANK_CANCEL_PASS |BANK_SOURCE_DETAIL_PASS |BANK_ESTIMATED_TILT_PASS |BANK_SINGLE_SELECTION_PASS |BANK_BALANCE_GAPS_PASS |BANK_HEADER_REVIEW_PASS |BANK_ORDER_ASSIST_PASS |ANNUAL_SCOPE_PASS |RECONCILIATION_PDF_PASS |BANK_SOURCE_GUIDANCE_PASS |BANK_ACTUAL_PDF_PASS |BANK_MONTH_DIRECT_PDF_PASS |FINACLE_OFFLINE_PDF_PASS |BANK_OFFLINE_IMAGE_PASS |DOCUMENT_IMAGE_EXPORT_PASS |EXCEL_RETIREMENT_PASS |OCR_RUNTIME_VARIANTS_PASS |DEMAND_LOADING_PASS |GRID_DESKEW_PASS |ASRLM_PDF_PAIR_PASS |ASRLM_PAIRED_EXPORT_PASS |OFFLINE_PASS |STATIC_HEADERS_BROWSER_PASS |CANDIDATE_BROWSER_PASS$)' "$tmp/accounting-browser.log" > "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_BANK_OCR_BENCHMARK_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_BANK_SHADOW_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_SYNTHETIC_PAIR_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_PDF_NUMBERING_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_BANK_EIGHT_PAGE_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_NAMED_BLUE_REGISTER_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_REGISTER_SELECTION_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_WEEKLY_REGISTER_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_EIGHT_CASH_EXPORT_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_PDF_STAGE_TIMING ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_BROWSER_MEMORY_DIAGNOSTIC ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_BANK_ROW_TILT_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_BANK_PREPROCESS_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
   grep -E '^ACCOUNTING_BANK_IMAGE_DESKEW_PASS ' "$tmp/accounting-browser.log" >> "$tmp/accounting-selected-browser.log"
 fi
)
test "$before" = "$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
if [[ -n "${ACCOUNTING_CANDIDATE_EVIDENCE_DIR:-}" ]]; then
 node --input-type=module - "$ACCOUNTING_CANDIDATE_EVIDENCE_DIR" "$(git rev-parse HEAD)" "$(pnpm --version)" "$tmp/accounting-selected-browser.log" <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync,lstatSync} from 'node:fs';
 import {join,dirname} from 'node:path';
 import {createHash} from 'node:crypto';
 import {readAccountingCandidate,candidatePaths} from './scripts/accounting-candidate-source.mjs';
 import {compareAdmission} from './scripts/accounting-admission-delta.mjs';
 const [dir,checkoutCommit,pnpm,browserLog]=process.argv.slice(2);
 const lock=readFileSync(join(dir,'pnpm-lock.yaml')),policy=readFileSync(join(dir,'pnpm-workspace.yaml'));
 const result=compareAdmission(readFileSync('pnpm-lock.yaml'),lock,readFileSync('pnpm-workspace.yaml'),policy);
 const rows=readAccountingCandidate();assert.equal(rows.length,candidatePaths.length);
 const accountingSourceSha256=createHash('sha256').update(JSON.stringify(rows.map(({content,...row})=>row))).digest('hex');
 const receipt={schema:1,status:'isolated-accounting-not-canonical-admission',checkoutCommit,node:process.version,pnpm,lockSha256:result.candidateLockSha256,policySha256:result.candidatePolicySha256,accountingSourceSha256,publicationAuthorized:false};
 writeFileSync(join(dir,'receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
 // This is a local execution receipt, not independent attestation or approval.
 // Bind exact evidence bytes; never collect private source images or user data.
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const bounded=(path,limit=1024*1024)=>{const st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=limit);const b=readFileSync(path);assert.equal(b.length,st.size);return b;};
 const names=['receipt.json','static-inventory.json','wrangler.candidate.json','accounting-notice-evidence.json','portable-verification.log','local-acceptance-server.log','preview-browser.log','preserved-admission.log','pnpm-lock.yaml','pnpm-workspace.yaml'];
 const evidence=Object.fromEntries(names.map(name=>[name,hash(bounded(join(dir,name),2*1024*1024))]));
 const json=name=>JSON.parse(bounded(join(dir,name)).toString('utf8'));
 const inventory=json('static-inventory.json'),notices=json('accounting-notice-evidence.json');
 const lines=bounded(browserLog,65536).toString('utf8').trim().split('\n');
 const matching=(items,prefix)=>items.filter(line=>line===prefix||line.startsWith(prefix+' '));
 const one=(items,prefix)=>{const found=matching(items,prefix);assert.equal(found.length,1,'missing or repeated evidence marker '+prefix);return found[0];};
 const payload=(items,prefix)=>JSON.parse(one(items,prefix).slice(prefix.length+1));
 // No input paths are taken from the log. Retain only the named synthetic
 // exercise in the short-lived evidence folder, outside the served site.
 const sampleReport=payload(lines,'ACCOUNTING_SYNTHETIC_PAIR_PASS');
 const samplePaths=['Training-bank-statement.pdf','Training-Assamese-cash-book.pdf'];
 assert.deepEqual(Object.keys(sampleReport),samplePaths);
 for(const [i,name] of samplePaths.entries()){
   const sample=bounded(join(dirname(browserLog),name),i===0?64*1024:32*1024*1024);
   assert.equal(sample.subarray(0,5).toString(),'%PDF-');
   if(!i)assert.ok(sample.includes('TRAINING STATEMENT     /     SYNTHETIC DATA'));
   assert.equal(hash(sample),sampleReport[name]);
   writeFileSync(join(dir,name),sample,{flag:'wx',mode:0o600});
   evidence[name]=hash(sample);
 }
 const log=name=>bounded(join(dir,name)).toString('utf8').trim().split('\n');
 const portable=payload(log('portable-verification.log'),'ACCOUNTING_PORTABLE_CANDIDATE_PASS');
 const server=payload(log('local-acceptance-server.log'),'ACCOUNTING_LOCAL_ACCEPTANCE_SERVER_PASS');
 one(log('preview-browser.log'),'ACCOUNTING_EXPORTED_PREVIEW_WORKER_PASS');
 for(const x of [inventory,portable,server]){assert.equal(x.checkoutCommit,checkoutCommit);assert.equal(x.inventorySha256,inventory.inventorySha256);assert.equal(x.publicationAuthorized,false);assert.equal(x.assetCount,inventory.assetCount);assert.equal(x.totalBytes,inventory.totalBytes);}
 assert.equal(portable.templateSha256,evidence['wrangler.candidate.json']);assert.equal(server.templateSha256,portable.templateSha256);
 assert.equal(notices.lockSha256,receipt.lockSha256);assert.equal(notices.publicationAuthorized,false);
 assert.equal(notices.copiedOcr.upstreamProvenance.models.length,2);
 assert.equal(notices.copiedOcr.upstreamProvenance.status,'exact-upstream-byte-match-license-review-required');
 const modelProof=notices.copiedOcr.upstreamProvenance;
 for(const asset of [...modelProof.models,modelProof.license]){
   assert.ok(inventory.files.some(f=>f.path==='ocr/'+asset.path&&f.bytes===asset.bytes&&f.sha256===asset.sha256),'model/notice inventory mismatch');
 }
 assert.ok(inventory.files.some(f=>f.path==='ocr/manifest.json'&&f.sha256===notices.copiedOcr.manifestSha256));
 const dedup=notices.copiedOcr.runtimeDeduplication;
 for(const p of dedup){assert.ok(inventory.files.some(f=>f.path==='ocr/'+p.wrapperPath));if(p.status==='exact-embedded-binary-omitted')assert.ok(!inventory.files.some(f=>f.path==='ocr/'+p.binaryPath),'omitted binary present in final tree');}
 const runtimeProbe=payload(lines,'ACCOUNTING_OCR_RUNTIME_VARIANTS_PASS');
 assert.deepEqual(runtimeProbe.variants,dedup.map(p=>p.variant));assert.equal(runtimeProbe.omittedBytes,dedup.reduce((n,p)=>n+p.omittedBytes,0));
 assert.ok(inventory.files.some(f=>f.path==='pdf/manifest.json'&&f.sha256===notices.copiedPdf.manifestSha256));
 for(const asset of notices.copiedPdf.assets)assert.ok(inventory.files.some(f=>f.path==='pdf/'+asset.path&&f.bytes===asset.bytes&&f.sha256===asset.sha256));
 assert.ok(inventory.files.some(f=>f.path==='document-fonts/manifest.json'&&f.sha256===notices.copiedFont.manifestSha256));
 for(const asset of notices.copiedFont.assets)assert.ok(inventory.files.some(f=>f.path==='document-fonts/'+asset.path&&f.bytes===asset.bytes&&f.sha256===asset.sha256));
 const markers=['ACCOUNTING_OCR_UPSTREAM_NOTICE_PASS','ACCOUNTING_FINACLE_PDF_INPUT_PASS','ACCOUNTING_FINACLE_DIGITAL_PDF_PASS','ACCOUNTING_BANK_BOUNDED_PDF_PASS','ACCOUNTING_HIGH_RES_SCAN_PASS','ACCOUNTING_BANK_PHYSICAL_REGISTER_PASS','ACCOUNTING_BANK_LINE_REVIEW_PASS','ACCOUNTING_BANK_OBSERVATIONS_PASS','ACCOUNTING_BANK_MONTH_BATCH_PASS','ACCOUNTING_BANK_ANNUAL_PASS','ACCOUNTING_BANK_CASH_CONTRA_PASS','ACCOUNTING_VERIFIED_MEETINGS_PASS','ACCOUNTING_PARTY_LEDGER_PASS','ACCOUNTING_PARTY_REPORT_PASS','ACCOUNTING_PRACTICE_ISOLATION_PASS','ACCOUNTING_RULED_REGISTER_PASS','ACCOUNTING_PRACTICE_COMPONENT_PASS','ACCOUNTING_BANK_SPATIAL_HEADER_PASS','ACCOUNTING_BANK_PARTICULARS_PASS','ACCOUNTING_BANK_PURPOSE_PASS','ACCOUNTING_BANK_CONTROLS_PASS','ACCOUNTING_BANK_LARGE_REVIEW_PASS','ACCOUNTING_BANK_PRINTED_YEAR_PASS','ACCOUNTING_BANK_CANCEL_PASS','ACCOUNTING_BANK_SOURCE_DETAIL_PASS','ACCOUNTING_BANK_ESTIMATED_TILT_PASS','ACCOUNTING_BANK_SINGLE_SELECTION_PASS','ACCOUNTING_BANK_BALANCE_GAPS_PASS','ACCOUNTING_BANK_HEADER_REVIEW_PASS','ACCOUNTING_BANK_ORDER_ASSIST_PASS','ACCOUNTING_ANNUAL_SCOPE_PASS','ACCOUNTING_RECONCILIATION_PDF_PASS','ACCOUNTING_BANK_SOURCE_GUIDANCE_PASS','ACCOUNTING_BANK_ACTUAL_PDF_PASS','ACCOUNTING_BANK_MONTH_DIRECT_PDF_PASS','ACCOUNTING_FINACLE_OFFLINE_PDF_PASS','ACCOUNTING_BANK_OFFLINE_IMAGE_PASS','ACCOUNTING_DOCUMENT_IMAGE_EXPORT_PASS','ACCOUNTING_EXCEL_RETIREMENT_PASS','ACCOUNTING_OCR_RUNTIME_VARIANTS_PASS','ACCOUNTING_DEMAND_LOADING_PASS','ACCOUNTING_GRID_DESKEW_PASS','ACCOUNTING_ASSAMESE_DEGRADED_PASS','ACCOUNTING_INDEPENDENT_REFERENCE_PASS','ACCOUNTING_ASRLM_PDF_PAIR_PASS','ACCOUNTING_ASRLM_PAIRED_EXPORT_PASS','ACCOUNTING_OFFLINE_PASS','ACCOUNTING_STATIC_HEADERS_BROWSER_PASS','ACCOUNTING_CANDIDATE_BROWSER_PASS'];
 markers.push('ACCOUNTING_BANK_OCR_BENCHMARK_PASS','ACCOUNTING_BANK_EDIT_SUMMARY_PASS','ACCOUNTING_PDF_NUMBERING_PASS');
 for(const marker of markers)one(lines,marker);
 const bankOcrBenchmark=JSON.parse(one(lines,'ACCOUNTING_BANK_OCR_BENCHMARK_PASS').slice('ACCOUNTING_BANK_OCR_BENCHMARK_PASS '.length));
 assert.equal(bankOcrBenchmark.fixture,'synthetic-printed-bank-v1');
 assert.equal(bankOcrBenchmark.publicationAuthorized,false);
 assert.deepEqual(bankOcrBenchmark.results.map(r=>r.variant),['original','low-contrast-jpeg','tilted-noisy-jpeg','uneven-light-jpeg']);
 for(const r of bankOcrBenchmark.results){
   assert.match(r.sourceSha256,/^[a-f0-9]{64}$/);assert.match(r.referenceSha256,/^[a-f0-9]{64}$/);
   assert.equal(r.reviewAuthorized,false);assert.equal(typeof r.reconcilesWithReferenceBalances,'boolean');
   for(const key of ['elapsedMs','fragmentCount','exactFields','comparedFields','exactNumeric','comparedNumeric','exactRows','comparedRows'])assert.ok(Number.isSafeInteger(r[key])&&r[key]>=0);
   assert.equal(r.comparedFields,r.comparedRows*7);assert.equal(r.comparedNumeric,r.comparedRows*3);
   assert.ok(r.exactFields<=r.comparedFields&&r.exactNumeric<=r.comparedNumeric&&r.exactRows<=r.comparedRows);
 }
 assert.equal(new Set(bankOcrBenchmark.results.map(r=>r.sourceSha256)).size,4);
 const shadow=payload(lines,'ACCOUNTING_BANK_SHADOW_PASS'),input=bankOcrBenchmark.results[3];
 assert.equal(shadow.sourceSha256,input.sourceSha256);assert.equal(shadow.variant,input.variant);
 assert.equal(shadow.baselineExact,input.exactFields);assert.equal(shadow.baselineAmounts,input.exactNumeric);
 assert.match(shadow.processedSha256,/^[a-f0-9]{64}$/);assert.notEqual(shadow.processedSha256,shadow.sourceSha256);
 assert.ok(Number.isSafeInteger(shadow.elapsedRetryMs)&&shadow.elapsedRetryMs>=0);
 assert.ok(Number.isSafeInteger(shadow.exact)&&shadow.exact>=10&&shadow.exact<=14);
 assert.equal(shadow.rows,2);assert.equal(shadow.exactDates,4);assert.equal(shadow.exactAmounts,6);
 assert.equal(shadow.reconciles,true);assert.equal(shadow.reviewAuthorized,false);
 markers.push('ACCOUNTING_BANK_SHADOW_PASS');
 const bankRowTilt=payload(lines,'ACCOUNTING_BANK_ROW_TILT_PASS');
 assert.equal(bankRowTilt.publicationAuthorized,false);assert.equal(bankRowTilt.results.length,1);
 const rt=bankRowTilt.results[0];
 assert.equal(rt.variant,'tilted-noisy-jpeg');assert.equal(rt.angleDegrees,1.2);assert.equal(rt.reviewAuthorized,false);
 assert.equal(rt.sourceSha256,bankOcrBenchmark.results[2].sourceSha256);assert.equal(rt.baselineExactFields,bankOcrBenchmark.results[2].exactFields);
 for(const n of [rt.exactFields,rt.comparedFields,rt.exactNumeric,rt.comparedNumeric])assert.ok(Number.isSafeInteger(n)&&n>=0);
 assert.ok(rt.exactFields<=rt.comparedFields&&rt.exactNumeric<=rt.comparedNumeric);assert.equal(typeof rt.reconciles,'boolean');
 markers.push('ACCOUNTING_BANK_ROW_TILT_PASS');
 const bankPreprocessing=payload(lines,'ACCOUNTING_BANK_PREPROCESS_PASS');
 assert.equal(bankPreprocessing.publicationAuthorized,false);
 assert.deepEqual(bankPreprocessing.results.map(t=>t.mode),['contrast','median-contrast']);
 for(const [i,t] of bankPreprocessing.results.entries()){
   const base=bankOcrBenchmark.results[i+1];
   assert.equal(t.variant,base.variant);assert.equal(t.sourceSha256,base.sourceSha256);assert.equal(t.baselineExactFields,base.exactFields);
   assert.match(t.processedSha256,/^[a-f0-9]{64}$/);assert.equal(t.reviewAuthorized,false);
   for(const n of [t.elapsedMs,t.exactFields,t.comparedFields,t.exactNumeric,t.comparedNumeric])assert.ok(Number.isSafeInteger(n)&&n>=0);
   assert.ok(t.exactFields<=t.comparedFields&&t.exactNumeric<=t.comparedNumeric);assert.equal(typeof t.reconciles,'boolean');
 }
 markers.push('ACCOUNTING_BANK_PREPROCESS_PASS');
 const bankImageDeskew=payload(lines,'ACCOUNTING_BANK_IMAGE_DESKEW_PASS');
 assert.equal(bankImageDeskew.publicationAuthorized,false);assert.equal(bankImageDeskew.results.length,1);
 const dt=bankImageDeskew.results[0],db=bankOcrBenchmark.results[2];
 assert.equal(dt.mode,'deskew-contrast');assert.equal(dt.variant,db.variant);assert.equal(dt.sourceSha256,db.sourceSha256);assert.equal(dt.baselineExactFields,db.exactFields);assert.match(dt.processedSha256,/^[a-f0-9]{64}$/);assert.equal(dt.reviewAuthorized,false);
 for(const n of [dt.elapsedMs,dt.exactFields,dt.comparedFields,dt.exactNumeric,dt.comparedNumeric])assert.ok(Number.isSafeInteger(n)&&n>=0);
 assert.ok(dt.exactFields<=dt.comparedFields&&dt.exactNumeric<=dt.comparedNumeric);assert.equal(typeof dt.reconciles,'boolean');
 markers.push('ACCOUNTING_BANK_IMAGE_DESKEW_PASS');
 const estimated=payload(lines,'ACCOUNTING_BANK_ESTIMATED_TILT_PASS');
 assert.equal(estimated.sourceSha256,db.sourceSha256);
 assert.match(estimated.processedSha256,/^[a-f0-9]{64}$/);
 assert.equal(estimated.actual,1.2);
 assert.ok(Number.isFinite(estimated.measured)&&Math.abs(estimated.actual-estimated.measured)<=.11);
 assert.equal(estimated.rows,2);assert.equal(estimated.exact,14);assert.equal(estimated.exactAmounts,6);
 assert.equal(estimated.reconciles,true);assert.equal(estimated.reviewAuthorized,false);
 assert.ok(Number.isSafeInteger(estimated.elapsedRetryMs)&&estimated.elapsedRetryMs>=0);
 const eightPage=payload(lines,'ACCOUNTING_BANK_EIGHT_PAGE_PASS');
 assert.equal(eightPage.pageCount,8);assert.equal(eightPage.uniqueRasterHashes,8);assert.match(eightPage.sourceSha256,/^[a-f0-9]{64}$/);assert.equal(eightPage.publicationAuthorized,false);assert.equal(eightPage.overBudgetRejected,true);assert.equal(eightPage.nineRejected,true);
 assert.ok(Number.isSafeInteger(eightPage.totalPixels)&&eightPage.totalPixels>0&&eightPage.totalPixels<=24_000_000);assert.ok(Number.isSafeInteger(eightPage.totalPngBytes)&&eightPage.totalPngBytes>0&&eightPage.totalPngBytes<=24*1024*1024);
 markers.push('ACCOUNTING_BANK_EIGHT_PAGE_PASS');
 const namedRegister=payload(lines,'ACCOUNTING_NAMED_BLUE_REGISTER_PASS');
 assert.equal(namedRegister.pages,2);assert.equal(namedRegister.nameOnPrintPages,true);assert.equal(namedRegister.publicationAuthorized,false);
 assert.equal(namedRegister.bluePixels.length,2);assert.ok(namedRegister.bluePixels.every(n=>Number.isSafeInteger(n)&&n>20));
 markers.push('ACCOUNTING_NAMED_BLUE_REGISTER_PASS');
 const eightCashExport=payload(lines,'ACCOUNTING_EIGHT_CASH_EXPORT_PASS');
 assert.equal(eightCashExport.sourcePages,8);assert.equal(eightCashExport.registerPages,24);assert.equal(eightCashExport.fullLineageOnPrint,true);assert.equal(eightCashExport.reviewRevoked,true);assert.equal(eightCashExport.publicationAuthorized,false);
 assert.equal(eightCashExport.boundaryPdfPages.length,2);assert.ok(eightCashExport.boundaryPdfPages.every(n=>Number.isSafeInteger(n)&&n>=2&&n<=40));
 assert.deepEqual(eightCashExport.boundaryPdfPages,[2,2]);
 const weeklyRegister=payload(lines,'ACCOUNTING_WEEKLY_REGISTER_PASS');
 assert.equal(weeklyRegister.leapWeeks,5);assert.equal(weeklyRegister.actualMeeting,true);assert.equal(weeklyRegister.plannedOnly,true);
 assert.equal(weeklyRegister.assameseDigits,true);assert.equal(weeklyRegister.reviewRevoked,true);assert.equal(weeklyRegister.publicationAuthorized,false);
 markers.push('ACCOUNTING_WEEKLY_REGISTER_PASS');
 markers.push('ACCOUNTING_EIGHT_CASH_EXPORT_PASS');
 const registerSelection=payload(lines,'ACCOUNTING_REGISTER_SELECTION_PASS');
 assert.equal(registerSelection.annualPages,24);assert.equal(registerSelection.reviewRevoked,true);assert.equal(registerSelection.publicationAuthorized,false);
 assert.equal(registerSelection.cancelledDownloads,0);assert.equal(registerSelection.sideInk.length,2);
 assert.ok(registerSelection.sideInk.every(n=>Number.isSafeInteger(n)&&n>20));
 markers.push('ACCOUNTING_REGISTER_SELECTION_PASS');
 const pdfStageTiming=payload(lines,'ACCOUNTING_PDF_STAGE_TIMING');
 assert.equal(pdfStageTiming.publicationAuthorized,false);
 for(const [name,count] of [['sixDigital',6],['threeScanned',3]]){
   const t=pdfStageTiming[name];assert.equal(t.pages.length,count);assert.ok(Number.isSafeInteger(t.elapsedMs)&&t.elapsedMs>=0&&Number.isSafeInteger(t.inputBytes)&&t.inputBytes>0&&t.inputBytes<=12*1024*1024);
   assert.ok(t.pages.reduce((n,p)=>n+p.pixels,0)<=24_000_000);assert.ok(t.pages.reduce((n,p)=>n+p.pngBytes,0)<=24*1024*1024);
   for(const [i,p] of t.pages.entries()){assert.equal(p.page,i+1);assert.ok(Number.isSafeInteger(p.pixels)&&p.pixels>0&&p.pixels<=8_000_000&&Number.isSafeInteger(p.pngBytes)&&p.pngBytes>=8);for(const k of ['textMs','renderMs','sampleMs','encodeMs','hashMs'])assert.ok(Number.isSafeInteger(p[k])&&p[k]>=0);}
 }
 markers.push('ACCOUNTING_PDF_STAGE_TIMING');
 const browserMemory=payload(lines,'ACCOUNTING_BROWSER_MEMORY_DIAGNOSTIC');
 assert.equal(browserMemory.publicationAuthorized,false);
 for(const stage of ['sixDigital','threeScanned']){
   const m=browserMemory[stage];assert.equal(m.scope,'sum-of-reported-chromium-process-rss');assert.equal(m.intervalMs,250);
   assert.ok(Number.isSafeInteger(m.samples)&&m.samples>=0&&Number.isSafeInteger(m.skipped)&&m.skipped>=0);
   assert.ok(['sampled','unavailable'].includes(m.status));
   if(m.status==='sampled'){assert.ok(m.samples>=2);for(const n of [m.firstRssBytes,m.lastRssBytes,m.maxSampledRssBytes])assert.ok(Number.isSafeInteger(n)&&n>0);assert.ok(m.maxSampledRssBytes>=m.firstRssBytes&&m.maxSampledRssBytes>=m.lastRssBytes);assert.equal(m.reason,null);}
   else assert.equal(typeof m.reason,'string');
 }
 const demand=payload(lines,'ACCOUNTING_DEMAND_LOADING_PASS');
 for(const stage of ['startup','firstOcr','repeatOcr','offlinePreparation'])for(const n of Object.values(demand[stage]))assert.ok(Number.isSafeInteger(n)&&n>=0);
 assert.equal(demand.startup.ocrRequests,0);assert.equal(demand.startup.pdfRequests,0);assert.ok(demand.firstOcr.ocrBytes>0);assert.equal(demand.firstOcr.pdfRequests,0);assert.equal(demand.repeatOcr.pdfRequests,0);assert.ok(demand.offlineCacheBytes>0&&demand.offlineCacheBytes<=inventory.totalBytes);assert.ok(demand.offlineCacheFiles>0&&demand.offlineCacheFiles<=inventory.assetCount);
 const grids=matching(lines,'ACCOUNTING_PRINTED_FULL_GRID_METRICS').map(x=>JSON.parse(x.slice('ACCOUNTING_PRINTED_FULL_GRID_METRICS '.length)));
 assert.equal(grids.length,6);
 const layouts=['horizontal','vertical','separate'],sides=['receipt','payment'];
 for(const layout of layouts)for(const side of sides){
   const matches=grids.filter(g=>g.layout===layout&&g.side===side);
   assert.equal(matches.length,1);assert.equal(matches[0].fixture,'synthetic-printed-v1');
   for(const t of Object.values(matches[0].metrics)){
     for(const n of ['compared','exact','missing','unexpected','different'])assert.ok(Number.isSafeInteger(t[n])&&t[n]>=0);
     assert.equal(t.compared,t.exact+t.missing+t.unexpected+t.different);assert.equal(t.accuracy,t.compared?t.exact/t.compared:null);
   }
 }
 const composites=matching(lines,'ACCOUNTING_COMPOSITE_LAYOUT_PASS').map(x=>JSON.parse(x.slice('ACCOUNTING_COMPOSITE_LAYOUT_PASS '.length)));
 assert.deepEqual(composites.map(c=>c.layout).sort(),['horizontal','vertical']);
 for(const c of composites){assert.equal(c.sourcePages,2);assert.equal(c.postingAuthorized,false);assert.ok(Number.isSafeInteger(c.elapsedMs)&&c.elapsedMs>=0);}
 const timing=payload(lines,'ACCOUNTING_EXTRACTION_TIMING_PASS');
 for(const n of Object.values(timing))assert.ok(Number.isSafeInteger(n)&&n>=0);
 const assamese=payload(lines,'ACCOUNTING_ASSAMESE_BENCHMARK');
 assert.equal(assamese.samples.length,4);
 const sum=k=>assamese.samples.reduce((n,x)=>{assert.ok(Number.isSafeInteger(x[k])&&x[k]>=0);return n+x[k];},0);
 const printedAssamese={sampleCount:4,characterEdits:sum('characterEdits'),referenceCharacters:sum('referenceCharacters'),wordEdits:sum('wordEdits'),referenceWords:sum('referenceWords'),numericExactCount:assamese.numericExactCount,characterErrorRate:assamese.characterErrorRate,wordErrorRate:assamese.wordErrorRate,fontSha256:assamese.fontSha256};
 assert.equal(printedAssamese.characterErrorRate,printedAssamese.characterEdits/printedAssamese.referenceCharacters);
 assert.equal(printedAssamese.wordErrorRate,printedAssamese.wordEdits/printedAssamese.referenceWords);
 assert.equal(printedAssamese.numericExactCount,assamese.samples.filter(s=>s.numericExact===true).length);
 const degradedAssamese=payload(lines,'ACCOUNTING_ASSAMESE_DEGRADED_PASS');
 assert.deepEqual(degradedAssamese.samples.map(x=>x.id),['receipts','payments']);
 for(const sample of degradedAssamese.samples){assert.ok([6,-5].includes(sample.angle));for(const phase of ['before','after']){const m=sample[phase];for(const k of ['characterEdits','referenceCharacters','wordEdits','referenceWords','elapsedMs'])assert.ok(Number.isSafeInteger(m[k])&&m[k]>=0);assert.ok(m.referenceCharacters>0&&m.referenceWords>0);assert.equal(typeof m.numericExact,'boolean');}assert.equal(sample.before.referenceCharacters,sample.after.referenceCharacters);assert.equal(sample.before.referenceWords,sample.after.referenceWords);}
 const packet={schema:1,status:'technical-candidate-evidence-not-release-approval',checkoutCommit,publicationAuthorized:false,inventorySha256:inventory.inventorySha256,accountingSourceSha256,lockSha256:receipt.lockSha256,policySha256:receipt.policySha256,node:process.version,pnpm,assetCount:inventory.assetCount,totalBytes:inventory.totalBytes,largestAsset:inventory.largestAsset,evidenceSha256:evidence,observations:{syntheticOnly:true,checks:markers,printedGrids:grids,bankOcrBenchmark,shadow,bankRowTilt,bankPreprocessing,bankImageDeskew,browserMemory,pdfStageTiming,eightPage,namedRegister,eightCashExport,weeklyRegister,registerSelection,composites,stageTiming:timing,demandLoading:demand,printedAssamese,degradedAssamese,upstreamModelByteMatches:2,upstreamLicenseIncluded:true,noticeReviewStatus:notices.status},ownerAcceptance:Object.fromEntries(['representativeDummyHandwriting','actualPhysicalDevices','physicalPrintAndIndependentExportReview','sourceRightsAndRedistributionNotices','operatorPrivacyTermsAndPrivateSupport','providerAccountFreePlanMfaAndSpendingControls','exactArtifactPublicationApproval'].map(key=>[key,'not-observed'])),limitations:['Unsigned local execution record; verify exact CI and independently supplied artifact identities.','Printed synthetic tests are not representative handwriting or physical-device evidence.','No production deployment, provider verification or rights clearance.']};
 const bytes=JSON.stringify(packet,null,2)+'\n';assert.ok(Buffer.byteLength(bytes)<=65536);
 writeFileSync(join(dir,'accounting-release-evidence.json'),bytes,{flag:'wx',mode:0o600});
 console.log('ACCOUNTING_RELEASE_EVIDENCE_PACKET_PASS '+JSON.stringify({checkoutCommit,inventorySha256:inventory.inventorySha256,sha256:hash(bytes),ownerAcceptance:'not-observed',publicationAuthorized:false}));
NODE
fi
echo 'ACCOUNTING_CANDIDATE_BUILD_PASS — isolated lock and static browser smoke; no release approval'
