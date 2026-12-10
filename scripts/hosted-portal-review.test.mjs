import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {validateHostedOrigins,renderPortal} from './product-portal.mjs';
import {stageHostedPortal,verifyHostedPortal} from './hosted-portal-review.mjs';
const origins={'product-portal':'https://portal.example.invalid','imgengine-free':'https://images.example.invalid','language-platform':'https://language.example.invalid','design-platform':'https://design.example.invalid'};
test('explicit separate canonical HTTPS origins, no local or unsafe links',()=>{
 assert.deepEqual(validateHostedOrigins(origins),origins);
 const html=renderPortal(origins);assert.match(html,/HOSTED CANDIDATE/);assert.ok(!html.includes('127.0.0.1'));
 for(const value of ['http://images.example.invalid','https://images.example.invalid/','https://images.example.invalid?q=x','https://images.example.invalid:8443','https://user@images.example.invalid','https://127.0.0.1','https://localhost','https://a.local','https://a.invalid"','https://language.example.invalid'])assert.throws(()=>validateHostedOrigins({...origins,'imgengine-free':value}));
 assert.throws(()=>validateHostedOrigins({...origins,unexpected:'https://other.example.invalid'}));
});
test('hosted review bound to provider receipt, deterministic output and mutation refusal',()=>{
 const dist=mkdtempSync(join(tmpdir(),'pp-hosted-portal-'));
 try{
  const p=join(dist,'cloudflare-review');mkdirSync(p);writeFileSync(join(p,'receipt.json'),'fixture');
  const verify=()=>({checkoutCommit:'a'.repeat(40),publicationAuthorized:false});
  const receipt=stageHostedPortal(dist,origins,verify),out=join(dist,'hosted-portal-review');
  assert.equal(receipt.publicationAuthorized,false);assert.equal(receipt.static.files,5);
  assert.deepEqual(verifyHostedPortal(dist,out,verify),receipt);assert.throws(()=>stageHostedPortal(dist,origins,verify));
  assert.match(readFileSync(join(out,'public/_headers'),'utf8'),/noindex, nofollow/);
  const file=join(out,'public/portal.css'),original=readFileSync(file);writeFileSync(file,'changed');assert.throws(()=>verifyHostedPortal(dist,out,verify));writeFileSync(file,original);
  writeFileSync(join(p,'receipt.json'),'changed');assert.throws(()=>verifyHostedPortal(dist,out,verify));
 }finally{rmSync(dist,{recursive:true,force:true});}
});
