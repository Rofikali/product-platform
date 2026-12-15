import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {standardWorkerOrigins,parsePreparation,planReviewSteps,preflight,readOrigins,withOriginSnapshot,validateOperatorOrigins,validateWorkersOperatorOrigins} from './prepare-four-site-review.mjs';
import {buildPortal} from './product-portal.mjs';
import {loadHostedPortalProduct,checkExactHttpAssets} from './provider-package-http.mjs';
const origins={'product-portal':'https://portal.example.invalid','imgengine-free':'https://images.example.invalid','language-platform':'https://language.example.invalid','design-platform':'https://design.example.invalid'};
test('offline operator sequence has exact fixed commands and explicit origin file',()=>{
 const args=planReviewSteps('/tmp/origins.json');
 assert.equal(args.length,14);assert.deepEqual(args[11],['scripts/provider-package-http.mjs','--include-hosted-portal']);assert.deepEqual(args.at(-1),['scripts/four-site-final-review.mjs','verify']);
 assert.deepEqual(args[9],['scripts/hosted-portal-review.mjs','stage','/tmp/origins.json']);
 assert.deepEqual(args.slice(0,4),[['scripts/canonical-root-workspace.mjs'],['scripts/scoped-transfer-real-scanner.acceptance.mjs'],['scripts/current-app-source.mjs','--scan'],['scripts/actual-unified-workspace.mjs','--export-products']]);
 assert.ok(!args.flat().some(x=>/deploy|wrangler|publish|--fixture/.test(x)));
 assert.throws(()=>planReviewSteps(''));
});
test('preflight refuses invalid origins and existing dist without deleting it',()=>{
 const base=mkdtempSync(join(tmpdir(),'pp-review-'));
 try{const file=join(base,'origins.json');writeFileSync(file,'{}');assert.throws(()=>preflight(base,file));writeFileSync(file,JSON.stringify(origins));mkdirSync(join(base,'dist'));assert.throws(()=>preflight(base,file),/fresh checkout/);}finally{rmSync(base,{recursive:true,force:true});}
});
test('exact hosted portal public bytes served, metadata and missing paths refused',async()=>{
 const dist=mkdtempSync(join(tmpdir(),'pp-four-http-'));
 try{const folder=join(dist,'hosted-portal-review');mkdirSync(folder);const summary=buildPortal(join(folder,'public'),undefined,origins);const product=loadHostedPortalProduct(dist,{static:summary});const result=await checkExactHttpAssets(product);assert.equal(result.served,4);assert.equal(result.hiddenPolicyFiles,1);assert.throws(()=>loadHostedPortalProduct(dist,{static:{...summary,bytes:0}}));}finally{rmSync(dist,{recursive:true,force:true});}
});

test('initial origin snapshot is immutable across input edit and is cleaned up on failure',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-origin-test-'));let snapshot;
 try{
  const path=join(dir,'origins.json');writeFileSync(path,JSON.stringify(origins));
  const initial=readOrigins(path);assert.ok(Object.isFrozen(initial));
  writeFileSync(path,JSON.stringify({...origins,'imgengine-free':'https://changed.example.invalid'}));
  assert.throws(()=>withOriginSnapshot(initial,file=>{snapshot=file;assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),origins);throw Error('synthetic failure');}),/synthetic failure/);
  assert.equal(existsSync(snapshot),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('operator preflight rejects reserved fixture destinations; fixture builders remain available',()=>{
 assert.throws(()=>validateOperatorOrigins(origins),/reserved review fixture/);
 const syntactic=Object.fromEntries(Object.keys(origins).map(k=>[k,'https://'+k+'.review-demo-domain.net']));
 assert.deepEqual(validateOperatorOrigins(syntactic),syntactic);
 for(const host of ['example.com','x.example.net','x.example.org','x.example','x.invalid','x.onion'])assert.throws(()=>validateOperatorOrigins({...syntactic,'imgengine-free':'https://'+host}));
});


test('optional workers.dev plan is explicit and validates all four targets before building',()=>{
 const account='review-operator-account';
 const mapping=Object.fromEntries(Object.keys(origins).map(id=>[id,'https://'+id+'.'+account+'.workers.dev']));
 assert.deepEqual(validateWorkersOperatorOrigins(mapping,account),mapping);
 assert.deepEqual(planReviewSteps('/tmp/origins.json',account).slice(-8),[['scripts/workers-dev-review.mjs','stage',account],['scripts/workers-dev-review.mjs','verify',account],['scripts/workers-dev-review.mjs','http-write',account],['scripts/workers-dev-review.mjs','http-verify',account],['scripts/workers-dev-review.mjs','scan-write',account],['scripts/workers-dev-review.mjs','scan-verify',account],['scripts/independent-product-release.mjs','write',account],['scripts/independent-product-release.mjs','verify',account]]);
 assert.throws(()=>validateWorkersOperatorOrigins(mapping,'other'));
 assert.throws(()=>validateWorkersOperatorOrigins(origins,account));
 const fixture=Object.fromEntries(Object.keys(origins).map(id=>[id,'https://'+id+'.pp-offline-ci-fixture.workers.dev']));
 assert.throws(()=>validateWorkersOperatorOrigins(fixture,'pp-offline-ci-fixture'),/fixture/);
 assert.throws(()=>validateOperatorOrigins(fixture),/fixture/);
});

test('one account argument selects four distinct static sites and retains explicit overrides',()=>{
 const account='demo-operator';
 const standard=standardWorkerOrigins(account);
 assert.ok(Object.isFrozen(standard));
 assert.deepEqual(standard,{
  'design-platform':'https://design-platform.demo-operator.workers.dev',
  'imgengine-free':'https://imgengine-free.demo-operator.workers.dev',
  'language-platform':'https://language-platform.demo-operator.workers.dev',
  'product-portal':'https://product-portal.demo-operator.workers.dev'
 });
 assert.deepEqual(parsePreparation(['--workers-dev',account]),{originFile:null,subdomain:account});
 assert.deepEqual(parsePreparation(['a.json','--workers-dev',account]),{originFile:'a.json',subdomain:account});
 assert.deepEqual(parsePreparation(['a.json']),{originFile:'a.json',subdomain:undefined});
 for(const value of [undefined,'','-bad','Bad','a.b','a/b','pp-offline-ci-fixture','x'.repeat(64)])assert.throws(()=>standardWorkerOrigins(value));
 for(const args of [[],['--workers-dev'],['--workers-dev',account,'--deploy'],['--other'],['a.json','--workers-dev']])assert.throws(()=>parsePreparation(args));
});
