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
