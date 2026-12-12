import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyPortfolio,verifyLiveHeads} from './public-portfolio.mjs';
const names=['imgengine','language-platform','design-platform'];
const fixture=()=>({status:'public-federated-no-import',visibility:'public',paidServicesAuthorized:false,sourceTransferAuthorized:false,products:names.map(name=>({name,repo:'Rofikali/'+name,release:'independent',worker:name}))});
const manifest=names.map(n=>[n,'a'.repeat(40),'b'.repeat(40)].join('\t')).join('\n')+'\n';
test('accept independent canonical products and shared package paths',()=>assert.equal(verifyPortfolio(fixture(),manifest,['packages/ui/a.ts']).length,3));
test('reject paid/transfer approval, modified repo, invalid pins and imported paths',()=>{
 for(const mutate of [x=>x.paidServicesAuthorized=true,x=>x.sourceTransferAuthorized=true,x=>x.products[0].repo='other/imgengine',x=>x.visibility='private']){const c=fixture();mutate(c);assert.throws(()=>verifyPortfolio(c,manifest,[]));}
 for(const p of ['apps/a.js','products/a.js','migration/transfer-receipt.json'])assert.throws(()=>verifyPortfolio(fixture(),manifest,[p]));
 assert.throws(()=>verifyPortfolio(fixture(),manifest.replace('a'.repeat(40),'invalid'),[]));
});
test('reject live drift and unavailable/invalid ref',()=>{
 const pins=verifyPortfolio(fixture(),manifest,[]);
 verifyLiveHeads(pins,()=> 'a'.repeat(40));
 assert.throws(()=>verifyLiveHeads(pins,()=> 'c'.repeat(40)));
 assert.throws(()=>verifyLiveHeads(pins,()=> ''));
});

test('reviewed public mode admits only verified exact app paths and receipt',()=>{
 const c={...fixture(),status:'public-monorepo-reviewed-import',publicImportKeySha256:'e'.repeat(64)},p='apps/language-platform/public/demo.js',receipt='migration/public-transfer-receipt.json';
 assert.equal(verifyPortfolio(c,manifest,[p,receipt],[p]).length,3);
 assert.throws(()=>verifyPortfolio(c,manifest,[p,receipt]));assert.throws(()=>verifyPortfolio(c,manifest,[p,receipt,'apps/extra'],[p]));
 assert.throws(()=>verifyPortfolio({...c,publicImportKeySha256:null},manifest,[p,receipt],[p]));assert.throws(()=>verifyPortfolio(fixture(),manifest,[p,receipt],[p]));
});

test('owner-authorized Language baseline permits exactly its verified paths and receipt, never private artifacts',()=>{
 const c={...fixture(),status:'public-monorepo-language-baseline'},paths=Array.from({length:43},(_,i)=>'apps/language-platform/public/'+i+'.js'),receipt='migration/public-language-baseline.json';
 assert.equal(verifyPortfolio(c,manifest,[...paths,receipt],paths).length,3);
 for(const bad of [[...paths,receipt,'apps/extra'],[...paths,receipt,'migration/transfer-receipt.json'],paths])assert.throws(()=>verifyPortfolio(c,manifest,bad,paths));
 assert.throws(()=>verifyPortfolio(c,manifest,[...paths,receipt]));
 assert.throws(()=>verifyPortfolio(fixture(),manifest,[...paths,receipt],paths));
});

test('two reviewed baseline receipts admit only exact verified application paths',()=>{
 const c={...fixture(),status:'public-monorepo-language-design-baselines'},paths=Array.from({length:127},(_,i)=>'apps/'+(i<43?'language-platform':'design-platform')+'/file'+i),receipts=['migration/public-language-baseline.json','migration/public-design-baseline.json'];
 assert.equal(verifyPortfolio(c,manifest,[...paths,...receipts],paths).length,3);assert.throws(()=>verifyPortfolio(c,manifest,[...paths,...receipts,'apps/imgengine-free/extra.js'],paths));assert.throws(()=>verifyPortfolio(c,manifest,[...paths,...receipts],paths.slice(1)));assert.throws(()=>verifyPortfolio(c,manifest,paths,paths));
});

test('three reviewed baselines admit only exact verified source and all three receipts',()=>{
 const c={...fixture(),status:'public-monorepo-three-baselines'},paths=Array.from({length:261},(_,i)=>'apps/'+(i<43?'language-platform':i<127?'design-platform':'imgengine-free')+'/file'+i),receipts=['migration/public-language-baseline.json','migration/public-design-baseline.json','migration/public-imgengine-free-baseline.json'];
 assert.equal(verifyPortfolio(c,manifest,[...paths,...receipts],paths).length,3);assert.throws(()=>verifyPortfolio(c,manifest,[...paths,...receipts,'apps/extra'],paths));assert.throws(()=>verifyPortfolio(c,manifest,[...paths,...receipts],paths.slice(1)));assert.throws(()=>verifyPortfolio(c,manifest,paths,paths));
});

import {canonicalAppPaths,archivePrefix,archives,originalPath} from './canonical-root-workspace.mjs';
test('canonical workspace admits only reviewed manifest replacements and archived historical inputs',()=>{
 const c={...fixture(),status:'public-monorepo-canonical-workspace'};
 const old=['apps/imgengine-free/pnpm-lock.yaml','apps/imgengine-free/pnpm-workspace.yaml','apps/design-platform/web/pnpm-lock.yaml',...Array.from({length:258},(_,i)=>'apps/imgengine-free/file'+i)];
 const live=canonicalAppPaths(old),receipts=['migration/public-language-baseline.json','migration/public-design-baseline.json','migration/public-imgengine-free-baseline.json'];
 const archived=Object.keys(archives).map(originalPath),tracked=[...live,...receipts,...archived];
 assert.equal(live.length,259);assert.equal(verifyPortfolio(c,manifest,tracked,old).length,3);
 assert.throws(()=>verifyPortfolio(c,manifest,[...tracked,'apps/extra'],old));assert.throws(()=>verifyPortfolio(c,manifest,[...tracked,'apps/imgengine-free/pnpm-lock.yaml'],old));
 assert.throws(()=>verifyPortfolio(c,manifest,tracked.filter(p=>p!==archived[0]),old));assert.throws(()=>verifyPortfolio(c,manifest,[...tracked,archivePrefix+'extra'],old));
});

test('maintainable workspace accepts only reviewed current path inventory and all immutable receipts/archives',()=>{
 const c={...fixture(),status:'public-monorepo-maintainable-workspace'},live=['apps/imgengine-free/utils/new.ts','apps/language-platform/public/app.js','apps/design-platform/web/pages/index.vue'];
 const receipts=['migration/public-language-baseline.json','migration/public-design-baseline.json','migration/public-imgengine-free-baseline.json'],archived=Object.keys(archives).map(originalPath),tracked=[...live,...receipts,...archived];
 assert.equal(verifyPortfolio(c,manifest,tracked,live).length,3);
 for(const bad of [[...tracked,'apps/imgengine-free/utils/extra.ts'],tracked.filter(p=>p!==receipts[0]),[...tracked,archivePrefix+'extra'],[...tracked,'migration/transfer-receipt.json']])assert.throws(()=>verifyPortfolio(c,manifest,bad,live));
 const native='apps/imgengine-free/utils/native.c';assert.throws(()=>verifyPortfolio(c,manifest,[...tracked,native],[...live,native]));
 assert.throws(()=>verifyPortfolio(c,manifest,tracked,live.slice(1)));
});

import {candidatePaths} from './accounting-candidate-source.mjs';
test('new authored candidate is admitted separately without changing original product receipts',()=>{
 const c={...fixture(),status:'public-monorepo-maintainable-workspace'},live=['apps/imgengine-free/utils/new.ts','apps/language-platform/public/app.js','apps/design-platform/web/pages/index.vue'];
 const receipts=['migration/public-language-baseline.json','migration/public-design-baseline.json','migration/public-imgengine-free-baseline.json'],archived=Object.keys(archives).map(originalPath),tracked=[...live,...receipts,...archived,...candidatePaths];
 assert.equal(verifyPortfolio(c,manifest,tracked,live,candidatePaths).length,3);
 assert.throws(()=>verifyPortfolio(c,manifest,tracked,live));
 assert.throws(()=>verifyPortfolio(c,manifest,[...tracked,'apps/accounting-platform/server/api.ts'],live,candidatePaths));
 assert.throws(()=>verifyPortfolio(c,manifest,tracked,live,candidatePaths.slice(1)));
});
