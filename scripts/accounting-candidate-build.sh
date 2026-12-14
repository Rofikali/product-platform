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
trap 'rm -rf -- "$tmp"' EXIT
git archive HEAD | tar -x -C "$tmp"
(
 cd "$tmp"
 node --input-type=module - <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync} from 'node:fs';
 const policy=JSON.parse(readFileSync('pnpm-workspace.yaml','utf8'));
 assert.deepEqual(policy.packages,['packages/*','apps/imgengine-free','apps/design-platform/web','apps/language-platform']);
 policy.packages.push('apps/accounting-platform');
 writeFileSync('pnpm-workspace.yaml',JSON.stringify(policy,null,2)+'\n');
NODE
 pnpm install --lockfile-only --ignore-scripts --strict-peer-dependencies
 # Isolated diagnostic only: canonical admission still requires strict mode.
 node scripts/accounting-admission-delta.mjs --report "$root/pnpm-lock.yaml" pnpm-lock.yaml "$root/pnpm-workspace.yaml" pnpm-workspace.yaml | tee "$tmp/admission-delta.log"
 # Experimental preserved-resolution lock; never write to canonical root.
 cp -- pnpm-lock.yaml "$tmp/generated-candidate-lock.yaml"
 node scripts/accounting-admission-delta.mjs --preserve "$root/pnpm-lock.yaml" "$tmp/generated-candidate-lock.yaml" "$root/pnpm-workspace.yaml" pnpm-workspace.yaml "$tmp/preserved-candidate-lock.yaml" | tee "$tmp/preserved-admission.log"
 cp -- "$tmp/preserved-candidate-lock.yaml" pnpm-lock.yaml
 node scripts/accounting-admission-delta.mjs "$root/pnpm-lock.yaml" pnpm-lock.yaml "$root/pnpm-workspace.yaml" pnpm-workspace.yaml
 node scripts/accounting-workspace-pin.mjs "$root" "$tmp" "$(pnpm --version)"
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

 pnpm exec playwright install chromium
 node scripts/accounting-candidate-browser.mjs
 test "$lock_before" = "$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
 printf 'ACCOUNTING_CANDIDATE_LOCK %s\n' "$(sha256sum pnpm-lock.yaml)"
 if [[ -n "${ACCOUNTING_CANDIDATE_EVIDENCE_DIR:-}" ]]; then
   mkdir -p -- "$ACCOUNTING_CANDIDATE_EVIDENCE_DIR"
   cp -- pnpm-lock.yaml pnpm-workspace.yaml "$tmp/generated-candidate-lock.yaml" "$tmp/admission-delta.log" "$tmp/preserved-admission.log" "$ACCOUNTING_CANDIDATE_EVIDENCE_DIR/"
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
