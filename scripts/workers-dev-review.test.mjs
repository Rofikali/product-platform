import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {inventory} from './product-workspace.mjs';
import {workerTarget,stageWorkersDevReview,verifyWorkersDevReview} from './workers-dev-review.mjs';
const ids=['design-platform','imgengine-free','language-platform','product-portal'],subdomain='offline-test-account';
const config=id=>({name:'pp-review-'+id,compatibility_date:'2026-11-26',workers_dev:false,preview_urls:false,assets:{directory:'./public',html_handling:'auto-trailing-slash',not_found_handling:'none'}});
const origin=id=>'https://'+id+'.'+subdomain+'.workers.dev';
test('exact account subdomain and assets-only target, no preview URLs',()=>{
 assert.deepEqual(workerTarget(origin('imgengine-free'),subdomain,config('imgengine-free')),{...config('imgengine-free'),name:'imgengine-free',workers_dev:true});
 for(const bad of ['https://images.example.invalid','http://imgengine-free.offline-test-account.workers.dev','https://imgengine-free.other.workers.dev','https://user@imgengine-free.offline-test-account.workers.dev','https://imgengine-free.offline-test-account.workers.dev/','https://imgengine-free.offline-test-account.workers.dev:8443'])assert.throws(()=>workerTarget(bad,subdomain,config('imgengine-free')));
 assert.throws(()=>workerTarget(origin('imgengine-free'),subdomain,{...config('imgengine-free'),main:'worker.js'}));
});
test('stage exact four static trees with only explicit configuration changes; verify tampering and no overwrite',()=>{
 const base=mkdtempSync(join(tmpdir(),'pp-workers-dev-'));const dist=join(base,'dist');
 try{
  mkdirSync(join(dist,'cloudflare-review'),{recursive:true});
  const products={};
  for(const id of ids){
   const folder=id==='product-portal'?join(dist,'hosted-portal-review'):join(dist,'cloudflare-review',id);
   const pub=join(folder,'public');mkdirSync(pub,{recursive:true});
   writeFileSync(join(pub,'index.html'),'<h1>'+id+'</h1>');
   writeFileSync(join(pub,'_headers'),'/*\n  X-Robots-Tag: noindex, nofollow\n');
   writeFileSync(join(folder,'wrangler.json'),JSON.stringify(config(id)));
   products[id]={origin:origin(id),static:inventory(pub),candidateWorkerName:config(id).name};
  }
  const review={schema:1,status:'four-site-review-not-authorized',checkoutCommit:'a'.repeat(40),publicationAuthorized:false,products};
  const file=join(dist,'four-site-final-review.json');writeFileSync(file,JSON.stringify(review,null,2)+'\n');const build=()=>review;
  const out=join(dist,'workers-dev-review'),result=stageWorkersDevReview(base,subdomain,build);
  assert.equal(result.publicationAuthorized,false);assert.equal(result.providerCallsMade,false);
  assert.deepEqual(verifyWorkersDevReview(base,subdomain,build),result);
  assert.throws(()=>stageWorkersDevReview(base,subdomain,build));assert.throws(()=>verifyWorkersDevReview(base,'other',build));
  const cfg=join(out,'imgengine-free','wrangler.json'),original=readFileSync(cfg);
  writeFileSync(cfg,JSON.stringify({...config('imgengine-free'),name:'wrong-target',workers_dev:true}));assert.throws(()=>verifyWorkersDevReview(base,subdomain,build));
  writeFileSync(cfg,original);writeFileSync(join(out,'imgengine-free/public/index.html'),'changed');assert.throws(()=>verifyWorkersDevReview(base,subdomain,build));
  assert.ok(existsSync(join(dist,'cloudflare-review/imgengine-free/public/index.html')));
 }finally{rmSync(base,{recursive:true,force:true});}
});
