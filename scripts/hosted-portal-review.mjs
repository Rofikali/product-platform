import assert from 'node:assert/strict';
import {existsSync,lstatSync,mkdtempSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {buildPortal,renderPortal,headers,validateHostedOrigins} from './product-portal.mjs';
import {inventory} from './product-workspace.mjs';
import {verifyProvider} from './cloudflare-static-preflight.mjs';
import {digest} from './scoped-transfer-lib.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const status='hosted-portal-review-not-authorized';
export const offlineWorkersFixtureAccount='pp-offline-ci-fixture';
export const offlineWorkersFixture=Object.freeze(Object.fromEntries(['design-platform','imgengine-free','language-platform','product-portal'].map(id=>[id,'https://'+id+'.'+offlineWorkersFixtureAccount+'.workers.dev'])));
const fixture={'product-portal':'https://portal.example.invalid','imgengine-free':'https://images.example.invalid','language-platform':'https://language.example.invalid','design-platform':'https://design.example.invalid'};
function read(path,max=65536){const s=lstatSync(path);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max);return readFileSync(path);}
function config(){return {name:'pp-review-product-portal',compatibility_date:'2026-11-26',workers_dev:false,preview_urls:false,assets:{directory:'./public',html_handling:'auto-trailing-slash',not_found_handling:'none'}};}
function inputs(dist,origins,verify){
 validateHostedOrigins(origins);
 const p=join(dist,'cloudflare-review'),receipt=verify(join(dist,'unified-products'),p);
 assert.equal(receipt.publicationAuthorized,false);
 return {schema:1,status,checkoutCommit:receipt.checkoutCommit,providerReceiptSha256:digest(read(join(p,'receipt.json'))),origins:Object.fromEntries(Object.keys(origins).sort().map(k=>[k,origins[k]])),publicationAuthorized:false};
}
export function verifyHostedPortal(dist,out=join(dist,'hosted-portal-review'),verify=verifyProvider,source=root){
 const receipt=JSON.parse(read(join(out,'receipt.json')));
 assert.deepEqual(readdirSync(out).sort(),['public','receipt.json','wrangler.json']);
 const pub=join(out,'public');assert.deepEqual(readdirSync(pub).sort(),['_headers','index.html','portal.css','styles.css','tokens.css']);
 const expected=inputs(dist,receipt.origins,verify);
 assert.deepEqual(read(join(pub,'index.html')),Buffer.from(renderPortal(receipt.origins)));
 assert.deepEqual(read(join(pub,'_headers')),Buffer.from(headers));
 for(const n of ['styles.css','tokens.css'])assert.deepEqual(read(join(pub,n)),read(join(source,'packages/design-system',n)));
 assert.deepEqual(JSON.parse(read(join(out,'wrangler.json'))),config());
 const scratch=mkdtempSync(join(dist,'.portal-recompute-'));
 try{
  const exact=buildPortal(join(scratch,'public'),source,receipt.origins);
  assert.deepEqual(inventory(pub),exact);
  assert.deepEqual(receipt,{...expected,static:exact,configSha256:digest(read(join(out,'wrangler.json')))});
 }finally{rmSync(scratch,{recursive:true,force:true});}
 return receipt;
}
export function stageHostedPortal(dist,origins,verify=verifyProvider,source=root){
 const input=inputs(dist,origins,verify),out=join(dist,'hosted-portal-review');
 assert.ok(!existsSync(out),'hosted portal output already exists');
 const pending=mkdtempSync(join(dist,'.hosted-portal-'));
 try{
  const summary=buildPortal(join(pending,'public'),source,origins);
  const cfg=Buffer.from(JSON.stringify(config(),null,2)+'\n');
  writeFileSync(join(pending,'wrangler.json'),cfg,{flag:'wx'});
  writeFileSync(join(pending,'receipt.json'),JSON.stringify({...input,static:summary,configSha256:digest(cfg)},null,2)+'\n',{flag:'wx'});
  verifyHostedPortal(dist,pending,verify,source);assert.ok(!existsSync(out));renameSync(pending,out);
  return verifyHostedPortal(dist,out,verify,source);
 }finally{if(existsSync(pending))rmSync(pending,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [action,arg,...rest]=process.argv.slice(2),dist=join(root,'dist');
 assert.equal(rest.length,0);
 let result;
 if(action==='stage'){assert.ok(arg,'explicit origin JSON file or --fixture required');result=stageHostedPortal(dist,arg==='--fixture'?fixture:arg==='--offline-workers-fixture'?offlineWorkersFixture:JSON.parse(read(arg,4096)));}
 else{assert.equal(action,'verify');assert.equal(arg,undefined);result=verifyHostedPortal(dist);}
 console.log('HOSTED_PORTAL_REVIEW '+JSON.stringify(result));
}
