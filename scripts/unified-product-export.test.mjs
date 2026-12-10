import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {parseUnifiedArgs,exportUnifiedProducts,verifyUnifiedProducts} from './unified-product-export.mjs';
test('explicit export and capture flags, no mixed replay arguments',()=>{
 assert.deepEqual(parseUnifiedArgs(['--capture','--export-products']),{capture:true,exportProducts:true,replay:null});
 assert.equal(parseUnifiedArgs(['--replay=desktop-firefox']).replay,'desktop-firefox');
 for(const args of [['--deploy'],['--capture','--capture'],['--replay=mobile-chromium','--export-products']])assert.throws(()=>parseUnifiedArgs(args));
});
test('unified export binds lock, exact artifact bytes and detached CSP',()=>{
 const temp=mkdtempSync(join(tmpdir(),'pp-unified-export-'));
 try{
  const sources={};for(const id of ['language-platform','imgengine-free','design-platform']){const p=join(temp,id);mkdirSync(p);writeFileSync(join(p,'index.html'),id);sources[id]=p;}
  const header=join(temp,'headers.txt');writeFileSync(header,'synthetic header');
  const currentSource=Object.fromEntries(['design-platform','imgengine-free','language-platform'].map(id=>[id,{files:1,bytes:1,inventorySha256:'d'.repeat(64)}]));
  const input={currentSource,checkoutCommit:'a'.repeat(40),lockSha256:'b'.repeat(64),policySha256:'c'.repeat(64),manifests:[],audit:{blocked:false,counts:{low:0,moderate:0,high:0,critical:0}}};
  const pin={lock:{sha256:input.lockSha256,policySha256:input.policySha256,manifests:input.manifests}},dist=join(temp,'dist');
  const receipt=exportUnifiedProducts(dist,input,sources,header,pin),out=join(dist,'unified-products');assert.deepEqual(verifyUnifiedProducts(out,pin),receipt);
  assert.throws(()=>exportUnifiedProducts(dist,input,sources,header,pin));
  assert.throws(()=>exportUnifiedProducts(join(temp,'bad'),{...input,currentSource:{}},sources,header,pin));
  writeFileSync(join(out,'design-platform','candidate-headers.txt'),'altered');assert.throws(()=>verifyUnifiedProducts(out,pin));
  writeFileSync(join(out,'design-platform','candidate-headers.txt'),'synthetic header');writeFileSync(join(out,'imgengine-free','public','index.html'),'altered');assert.throws(()=>verifyUnifiedProducts(out,pin));
 }finally{rmSync(temp,{recursive:true,force:true});}
});
