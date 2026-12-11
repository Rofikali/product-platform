import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:net';
import {ports} from './product-preview.mjs';
import {parseExactImgengineReplay,loadExactImgengineReplay,stageExactImgengineReplay,verifyExactImgengineReplay,exactReplayEvidencePath,makeExactReplayEvidence,writeExactReplayEvidence} from './exact-imgengine-replay.mjs';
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

async function occupy(port){
 const server=createServer(socket=>socket.destroy());
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.off('error',reject);resolve();});});
 return server;
}
async function release(server){
 if(server?.listening)await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
}
async function assertPortsReusable(ids){
 const listeners=[];
 try{for(const id of ids)listeners.push(await occupy(ports[id]));}
 finally{for(const server of listeners)await release(server);}
}
test('operator serve opens four exact loopback snapshots and closes all listeners',async()=>{
 const base=mkdtempSync(join(tmpdir(),'pp-exact-serve-'));let session;
 try{
  const {build,sha}=fixture(base),target=loadExactTargets(base,account,sha,build);
  session=await serveExactTargets(base,account,sha,build);
  assert.equal(session.observation.targetReceiptSha256,sha);
  assert.equal(session.observation.providerCallsMade,false);
  for(const product of target.products){
   const local='http://127.0.0.1:'+ports[product.id];
   assert.equal(session.observation.products[product.id].origin,local);
   const response=await fetch(local+'/',{redirect:'manual',signal:AbortSignal.timeout(5000)});
   assert.equal(response.status,200);
   assert.deepEqual(Buffer.from(await response.arrayBuffer()),product.files.get('/index.html'));
   assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow');
   const denied=await fetch(local+'/_headers',{redirect:'manual',signal:AbortSignal.timeout(5000)});
   assert.equal(denied.status,404);await denied.arrayBuffer();
  }
  // Only the verified, pre-loaded bytes are served for this session.
  writeFileSync(join(base,'dist','workers-dev-review','product-portal','public','index.html'),'changed on disk');
  const portal=await fetch('http://127.0.0.1:'+ports['product-portal']+'/',{signal:AbortSignal.timeout(5000)});
  assert.equal(await portal.text(),'<a href="'+origin('imgengine-free')+'">IMGENGINE</a>');
  assert.throws(()=>loadExactTargets(base,account,sha,build));
  await session.close();await session.close();session=null;
  await assertPortsReusable(ids);
 }finally{if(session)await session.close();rmSync(base,{recursive:true,force:true});}
});
test('occupied third preview port rolls back earlier binds without touching blocker',async()=>{
 const base=mkdtempSync(join(tmpdir(),'pp-exact-bind-failure-'));let blocker,session;
 try{
  const {build,sha}=fixture(base);
  blocker=await occupy(ports['language-platform']);
  await assert.rejects(async()=>{session=await serveExactTargets(base,account,sha,build);},error=>error.code==='EADDRINUSE');
  assert.equal(blocker.listening,true);
  await assertPortsReusable(['design-platform','imgengine-free','product-portal']);
  await release(blocker);blocker=null;
  session=await serveExactTargets(base,account,sha,build);
  await session.close();session=null;
  await assertPortsReusable(ids);
 }finally{if(session)await session.close();await release(blocker);rmSync(base,{recursive:true,force:true});}
});

test('explicit exact browser replay stages only reviewed IMGENGINE bytes, never overwrites or rebuilds',()=>{
 const base=mkdtempSync(join(tmpdir(),'pp-exact-browser-'));
 try{
  const {build,sha}=fixture(base),args=['--exact-target-replay=desktop-firefox','--account='+account,'--receipt-sha256='+sha];
  const options=parseExactImgengineReplay(args);
  assert.deepEqual(options,{project:'desktop-firefox',account,sha,offlineFixture:false});
  const fixtureArgs=['--exact-fixture-replay=desktop-chromium','--receipt-sha256='+sha];
  assert.deepEqual(parseExactImgengineReplay(fixtureArgs),{project:'desktop-chromium',account:offlineWorkersFixtureAccount,sha,offlineFixture:true});
  assert.throws(()=>parseExactImgengineReplay(['--exact-fixture-replay=desktop-firefox',fixtureArgs[1]]));
  assert.throws(()=>parseExactImgengineReplay([...fixtureArgs,'--account='+account]));
  assert.throws(()=>loadExactImgengineReplay(base,{...options,offlineFixture:true},'a'.repeat(40),build));
  assert.equal(parseExactImgengineReplay(['--replay=desktop-firefox']),null);
  for(const bad of [[...args,'--capture'],args.slice(0,2),['--exact-target-replay=all',...args.slice(1)],[args[0],'--account='+offlineWorkersFixtureAccount,args[2]],[...args.slice(0,2),'--receipt-sha256=bad']])assert.throws(()=>parseExactImgengineReplay(bad));
  const loaded=loadExactImgengineReplay(base,options,'a'.repeat(40),build);
  assert.throws(()=>loadExactImgengineReplay(base,options,'b'.repeat(40),build));
  const output=join(base,'public');stageExactImgengineReplay(loaded,output);
  assert.deepEqual(verifyExactImgengineReplay(loaded,output),loaded.product.summary);
  assert.equal(readFileSync(join(output,'index.html'),'utf8'),'<h1>imgengine-free</h1>');
  assert.throws(()=>stageExactImgengineReplay(loaded,output),/must not exist/);
  writeFileSync(join(output,'index.html'),'tampered');assert.throws(()=>verifyExactImgengineReplay(loaded,output));
  assert.deepEqual(loadExactImgengineReplay(base,options,'a'.repeat(40),build).receipt,loaded.receipt);
 }finally{rmSync(base,{recursive:true,force:true});}
});

test('exact replay evidence binds successful selected project and reviewed target without overwriting',()=>{
 const base=mkdtempSync(join(tmpdir(),'pp-exact-evidence-'));
 try{
  const {build,sha}=fixture(base),options=parseExactImgengineReplay(['--exact-target-replay=desktop-firefox','--account='+account,'--receipt-sha256='+sha]);
  const loaded=loadExactImgengineReplay(base,options,'a'.repeat(40),build);
  const inputs={checkoutCommit:'a'.repeat(40),lockSha256:'b'.repeat(64),policySha256:'c'.repeat(64),node:'v24.23.0',pnpm:'12.26.0',currentSource:Object.fromEntries(['design-platform','imgengine-free','language-platform'].map(id=>[id,{files:1,bytes:1,inventorySha256:'d'.repeat(64)}]))};
  const evidence=makeExactReplayEvidence(options,loaded,loaded.product.summary,inputs);
  assert.equal(evidence.publicationAuthorized,false);assert.equal(evidence.providerCallsMade,false);assert.equal(evidence.offlineFixture,false);
  assert.equal(evidence.targetReceiptSha256,sha);assert.equal(evidence.result,'passed');
  const written=writeExactReplayEvidence(base,options,evidence),path=exactReplayEvidencePath(base,options),bytes=readFileSync(path);
  assert.equal(written.sha256,digest(bytes));assert.deepEqual(JSON.parse(bytes),evidence);
  assert.throws(()=>writeExactReplayEvidence(base,options,evidence),/EEXIST/);
  assert.throws(()=>makeExactReplayEvidence(options,loaded,{...loaded.product.summary,sha256:'e'.repeat(64)},inputs));
  assert.throws(()=>makeExactReplayEvidence(options,loaded,loaded.product.summary,{...inputs,checkoutCommit:'f'.repeat(40)}));
  assert.throws(()=>writeExactReplayEvidence(base,options,{...evidence,publicationAuthorized:true}));
  assert.throws(()=>makeExactReplayEvidence({...options,offlineFixture:true},loaded,loaded.product.summary,inputs));
 }finally{rmSync(base,{recursive:true,force:true});}
});
