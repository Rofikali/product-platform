import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {providerConfig,providerHeaders,stageProvider,verifyProvider} from './cloudflare-static-preflight.mjs';
import {headers} from './product-portal.mjs';
test('offline assets-only config has no runtime, public endpoints or bindings',()=>{
 const c=providerConfig('imgengine-free',true);assert.deepEqual(Object.keys(c).sort(),['assets','compatibility_date','name','preview_urls','workers_dev']);
 assert.equal(c.workers_dev,false);assert.equal(c.preview_urls,false);assert.equal(c.assets.not_found_handling,'404-page');
 assert.equal(providerConfig('language-platform',false).assets.not_found_handling,'none');assert.throws(()=>providerConfig('unknown',true));
});
test('provider header limits and noindex preserved',()=>{
 const input=Buffer.from(headers);assert.deepEqual(providerHeaders(input,'language-platform'),input);
 const noRobots=Buffer.from(headers.replace('  X-Robots-Tag: noindex, nofollow\n',''));
 assert.match(providerHeaders(noRobots,'design-platform').toString(),/X-Robots-Tag: noindex, nofollow/);
 assert.throws(()=>providerHeaders(noRobots,'language-platform'));
 assert.throws(()=>providerHeaders(Buffer.from(headers.replace("style-src 'self'","style-src 'self' "+'x'.repeat(2000))),'design-platform'));
});
test('provider packages retain exact compiled bytes and reject drift',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-cf-preflight-'));
 try{
  const source=join(dir,'unified-products');mkdirSync(source);
  const original={checkoutCommit:'a'.repeat(40),lockSha256:'b'.repeat(64)};writeFileSync(join(source,'receipt.json'),JSON.stringify(original));
  for(const id of ['design-platform','imgengine-free','language-platform']){
   const base=join(source,id),pub=join(base,'public');mkdirSync(pub,{recursive:true});writeFileSync(join(pub,'index.html'),id);
   if(id==='design-platform')writeFileSync(join(base,'candidate-headers.txt'),headers.replace('  X-Robots-Tag: noindex, nofollow\n',''));
   else writeFileSync(join(pub,'_headers'),headers);
  }
  const verify=()=>original,out=join(dir,'cloudflare-review');
  const result=stageProvider(source,dir,verify);assert.deepEqual(verifyProvider(source,out,verify),result);assert.equal(result.publicationAuthorized,false);
  assert.match(readFileSync(join(out,'design-platform/public/_headers'),'utf8'),/noindex, nofollow/);
  assert.throws(()=>stageProvider(source,dir,verify));
  const config=join(out,'language-platform/wrangler.json'),bytes=readFileSync(config);writeFileSync(config,JSON.stringify({...providerConfig('language-platform',false),workers_dev:true}));assert.throws(()=>verifyProvider(source,out,verify));writeFileSync(config,bytes);
  writeFileSync(join(out,'imgengine-free/public/index.html'),'altered');assert.throws(()=>verifyProvider(source,out,verify));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
