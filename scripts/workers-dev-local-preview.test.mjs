import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {digest} from './scoped-transfer-lib.mjs';
import {inventory} from './product-workspace.mjs';
import {stageWorkersDevReview} from './workers-dev-review.mjs';
import {headers} from './product-portal.mjs';
import {offlineWorkersFixtureAccount} from './hosted-portal-review.mjs';
import {loadExactTargets,checkExactTargets,serveExactTargets} from './workers-dev-local-preview.mjs';
const ids=['design-platform','imgengine-free','language-platform','product-portal'];
const account='pp-preview-test';
const origin=(id)=>'https://'+id+'.'+account+'.workers.dev';
function fixture(base){
 const dist=join(base,'dist'),products={};
 for(const id of ids){
  const folder=id==='product-portal'?join(dist,'hosted-portal-review'):join(dist,'cloudflare-review',id),pub=join(folder,'public');
  mkdirSync(pub,{recursive:true});
  writeFileSync(join(pub,'index.html'),id==='product-portal'?'<a href="'+origin('imgengine-free')+'">IMGENGINE</a>':'<h1>'+id+'</h1>');
  writeFileSync(join(pub,'_headers'),headers);
  const config={name:'pp-review-'+id,compatibility_date:'2026-11-26',workers_dev:false,preview_urls:false,assets:{directory:'./public',html_handling:'auto-trailing-slash',not_found_handling:'none'}};
  writeFileSync(join(folder,'wrangler.json'),JSON.stringify(config));
  products[id]={origin:origin(id),static:inventory(pub),candidateWorkerName:config.name,assetReviewRows:2};
 }
 const review={schema:1,status:'four-site-review-not-authorized',checkoutCommit:'a'.repeat(40),publicationAuthorized:false,products};
 writeFileSync(join(dist,'four-site-final-review.json'),JSON.stringify(review,null,2)+'\n');
 const build=()=>review;stageWorkersDevReview(base,account,build);
 return {build,sha:digest(readFileSync(join(dist,'workers-dev-review','receipt.json')))};
}
test('exact four-site snapshot retains real portal link bytes and rejects drift',async()=>{
 const base=mkdtempSync(join(tmpdir(),'pp-exact-preview-'));
 try{
  const {build,sha}=fixture(base),target=loadExactTargets(base,account,sha,build);
  assert.deepEqual(target.products.map(p=>p.id),ids);
  const portal=target.products.find(p=>p.id==='product-portal');
  assert.equal(portal.files.get('/index.html').toString(),'<a href="'+origin('imgengine-free')+'">IMGENGINE</a>');
  const result=await checkExactTargets(base,account,sha,build);
  assert.equal(result.targetReceiptSha256,sha);assert.equal(result.providerCallsMade,false);assert.equal(result.publicationAuthorized,false);
  for(const id of ids){assert.equal(result.coverage[id].served,1);assert.equal(result.coverage[id].hiddenPolicyFiles,1);}
  assert.throws(()=>loadExactTargets(base,account,'b'.repeat(64),build),/receipt hash mismatch/);
  assert.throws(()=>loadExactTargets(base,'other',sha,build));
  await assert.rejects(serveExactTargets(base,offlineWorkersFixtureAccount,sha,build),/fixture/);
  const path=join(base,'dist','workers-dev-review','product-portal','public','index.html');
  writeFileSync(path,'changed');assert.throws(()=>loadExactTargets(base,account,sha,build));
 }finally{rmSync(base,{recursive:true,force:true});}
});
