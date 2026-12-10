import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {inventory} from './product-workspace.mjs';
import {workerTarget,stageWorkersDevReview,verifyWorkersDevReview,workersDevHttpEvidence,workersDevScanEvidence} from './workers-dev-review.mjs';
import {headers} from './product-portal.mjs';
const ids=['design-platform','imgengine-free','language-platform','product-portal'],subdomain='offline-test-account';
const config=id=>({name:'pp-review-'+id,compatibility_date:'2026-11-26',workers_dev:false,preview_urls:false,assets:{directory:'./public',html_handling:'auto-trailing-slash',not_found_handling:'none'}});
const origin=id=>'https://'+id+'.'+subdomain+'.workers.dev';
test('exact account subdomain and assets-only target, no preview URLs',()=>{
 assert.deepEqual(workerTarget(origin('imgengine-free'),subdomain,config('imgengine-free')),{...config('imgengine-free'),name:'imgengine-free',workers_dev:true});
 for(const bad of ['https://images.example.invalid','http://imgengine-free.offline-test-account.workers.dev','https://imgengine-free.other.workers.dev','https://user@imgengine-free.offline-test-account.workers.dev','https://imgengine-free.offline-test-account.workers.dev/','https://imgengine-free.offline-test-account.workers.dev:8443'])assert.throws(()=>workerTarget(bad,subdomain,config('imgengine-free')));
 assert.throws(()=>workerTarget(origin('imgengine-free'),subdomain,{...config('imgengine-free'),main:'worker.js'}));
});
test('stage exact four static trees; verify HTTP bytes, evidence tampering and no overwrite',async()=>{
 const base=mkdtempSync(join(tmpdir(),'pp-workers-dev-'));const dist=join(base,'dist');
 try{
  mkdirSync(join(dist,'cloudflare-review'),{recursive:true});
  const products={};
  for(const id of ids){
   const folder=id==='product-portal'?join(dist,'hosted-portal-review'):join(dist,'cloudflare-review',id);
   const pub=join(folder,'public');mkdirSync(pub,{recursive:true});
   writeFileSync(join(pub,'index.html'),'<h1>'+id+'</h1>');
   writeFileSync(join(pub,'_headers'),headers);
   writeFileSync(join(folder,'wrangler.json'),JSON.stringify(config(id)));
   products[id]={origin:origin(id),static:inventory(pub),candidateWorkerName:config(id).name,assetReviewRows:2};
  }
  const review={schema:1,status:'four-site-review-not-authorized',checkoutCommit:'a'.repeat(40),publicationAuthorized:false,products};
  const file=join(dist,'four-site-final-review.json');writeFileSync(file,JSON.stringify(review,null,2)+'\n');const build=()=>review;
  review.products['design-platform'].assetReviewRows=1;writeFileSync(file,JSON.stringify(review,null,2)+'\n');
  assert.throws(()=>stageWorkersDevReview(base,subdomain,build),/rights review coverage mismatch/);
  review.products['design-platform'].assetReviewRows=2;writeFileSync(file,JSON.stringify(review,null,2)+'\n');
  const out=join(dist,'workers-dev-review'),result=stageWorkersDevReview(base,subdomain,build);
  assert.equal(result.publicationAuthorized,false);assert.equal(result.providerCallsMade,false);
  const calls=[],stages=[],scanPath=join(dist,'workers-dev-scan-evidence.json');
  const scanner={verify:()=>calls.push('version'),scan:(work,stage)=>{calls.push('scan');stages.push(stage);assert.equal(stage,join(work,'snapshot'));assert.ok(existsSync(join(stage,'wrangler.json')));assert.equal(inventory(join(stage,'public')).files,2);}};
  assert.throws(()=>workersDevScanEvidence(base,subdomain,'write',build,{...scanner,scan:()=>{throw Error('SCANNER_FINDING');}}),/SCANNER_FINDING/);assert.ok(!existsSync(scanPath));
  assert.throws(()=>workersDevScanEvidence(base,subdomain,'write',build,{...scanner,scan:(_work,stage)=>writeFileSync(join(stage,'public/index.html'),'tampered')}));assert.ok(!existsSync(scanPath));
  const scan=workersDevScanEvidence(base,subdomain,'write',build,scanner);assert.equal(scan.publicationAuthorized,false);
  for(const id of ids)assert.equal(scan.products[id].scannedFiles,3);
  assert.deepEqual(workersDevScanEvidence(base,subdomain,'verify',build,scanner),scan);assert.equal(calls.filter(c=>c==='scan').length,8);assert.ok(stages.every(p=>!existsSync(p)));
  assert.throws(()=>workersDevScanEvidence(base,subdomain,'write',build,scanner),/already exists/);
  const scanBytes=readFileSync(scanPath);writeFileSync(scanPath,'{}');assert.throws(()=>workersDevScanEvidence(base,subdomain,'verify',build,scanner));writeFileSync(scanPath,scanBytes);
  assert.deepEqual(verifyWorkersDevReview(base,subdomain,build),result);
  const evidence=await workersDevHttpEvidence(base,subdomain,'write',build);
  assert.equal(evidence.publicationAuthorized,false);assert.equal(evidence.providerCallsMade,false);
  for(const id of ids)assert.equal(evidence.products[id].served,1);
  assert.deepEqual(await workersDevHttpEvidence(base,subdomain,'verify',build),evidence);
  await assert.rejects(workersDevHttpEvidence(base,subdomain,'write',build),/already exists/);
  const evidencePath=join(dist,'workers-dev-http-evidence.json'),evidenceBytes=readFileSync(evidencePath);
  writeFileSync(evidencePath,'{}');await assert.rejects(workersDevHttpEvidence(base,subdomain,'verify',build));writeFileSync(evidencePath,evidenceBytes);
  assert.throws(()=>stageWorkersDevReview(base,subdomain,build));assert.throws(()=>verifyWorkersDevReview(base,'other',build));
  const cfg=join(out,'imgengine-free','wrangler.json'),original=readFileSync(cfg);
  writeFileSync(cfg,JSON.stringify({...config('imgengine-free'),name:'wrong-target',workers_dev:true}));assert.throws(()=>verifyWorkersDevReview(base,subdomain,build));
  writeFileSync(cfg,original);writeFileSync(join(out,'imgengine-free/public/index.html'),'changed');assert.throws(()=>verifyWorkersDevReview(base,subdomain,build));
  await assert.rejects(workersDevHttpEvidence(base,subdomain,'verify',build));
  assert.ok(existsSync(join(dist,'cloudflare-review/imgengine-free/public/index.html')));
 }finally{rmSync(base,{recursive:true,force:true});}
});
