import assert from 'node:assert/strict';
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {inventory} from './product-workspace.mjs';
import {parseReplayProject} from './mixed-lock-replay.mjs';
import {validateCurrentSummary} from './current-app-source.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const ids=['design-platform','imgengine-free','language-platform'];
const status='unified-candidate-not-release-approved';
const scopes={'design-platform':['editor-chromium','export-chromium','export-firefox','export-webkit','detached-csp'],'imgengine-free':['desktop-chromium','zero-storage-probe'],'language-platform':['unit-http','writing-chromium','offline-update','docx-office']};
export function parseUnifiedArgs(args){
 const replay=parseReplayProject(args);
 if(replay)return {capture:false,exportProducts:false,replay};
 assert.ok(new Set(args).size===args.length&&args.every(x=>['--capture','--export-products'].includes(x)),'expected --capture, --export-products or one --replay=PROJECT');
 return {capture:args.includes('--capture'),exportProducts:args.includes('--export-products'),replay:null};
}
function regular(p,max){const s=lstatSync(p);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max);return readFileSync(p);}
function directory(p){const s=lstatSync(p);assert.ok(s.isDirectory()&&!s.isSymbolicLink());}
function identity(input,pin){
 assert.match(input.checkoutCommit,/^[a-f0-9]{40}$/);
 validateCurrentSummary(input.currentSource);
 assert.equal(input.lockSha256,pin.lock.sha256);assert.equal(input.policySha256,pin.lock.policySha256);assert.deepEqual(input.manifests,pin.lock.manifests);
 assert.equal(input.audit.blocked,false);
 for(const key of ['low','moderate','high','critical'])assert.ok(Number.isSafeInteger(input.audit.counts[key])&&input.audit.counts[key]>=0);
 assert.equal(input.audit.counts.moderate+input.audit.counts.high+input.audit.counts.critical,0);
}
const currentPin=()=>JSON.parse(readFileSync(join(root,'migration/mixed-lock-verified/pin.json')));
export function verifyUnifiedProducts(dir,pin=currentPin()){
 directory(dir);assert.deepEqual(readdirSync(dir).sort(),[...ids,'receipt.json'].sort());
 const receipt=JSON.parse(regular(join(dir,'receipt.json'),16384));
 assert.equal(receipt.schema,1);assert.equal(receipt.status,status);identity(receipt,pin);
 assert.deepEqual(Object.keys(receipt.products).sort(),ids);
 for(const id of ids){
  const folder=join(dir,id);directory(folder);
  assert.deepEqual(readdirSync(folder).sort(),id==='design-platform'?['candidate-headers.txt','public']:['public']);
  const record=receipt.products[id];
  assert.deepEqual(record.browserScope,scopes[id]);assert.deepEqual(inventory(join(folder,'public')),record.static);
  if(id==='design-platform')assert.equal(digest(regular(join(folder,'candidate-headers.txt'),8192)),record.detachedHeadersSha256);
  else assert.equal(record.detachedHeadersSha256,null);
 }
 return receipt;
}
export function exportUnifiedProducts(dist,input,sources,headerPath,pin=currentPin()){
 identity(input,pin);assert.deepEqual(Object.keys(sources).sort(),ids);
 if(!existsSync(dist))mkdirSync(dist);directory(dist);
 const out=join(dist,'unified-products');assert.ok(!existsSync(out),'unified output already exists');
 const pending=mkdtempSync(join(dist,'.unified-products-'));
 try{
  const products={};
  for(const id of ids){
   const before=inventory(sources[id]),folder=join(pending,id);mkdirSync(folder);cpSync(sources[id],join(folder,'public'),{recursive:true});assert.deepEqual(inventory(join(folder,'public')),before);
   let detachedHeadersSha256=null;
   if(id==='design-platform'){const header=regular(headerPath,8192);writeFileSync(join(folder,'candidate-headers.txt'),header,{flag:'wx'});detachedHeadersSha256=digest(header);}
   products[id]={static:before,browserScope:scopes[id],detachedHeadersSha256};
  }
  const receipt={schema:1,status,...input,products};
  writeFileSync(join(pending,'receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  verifyUnifiedProducts(pending,pin);assert.ok(!existsSync(out));renameSync(pending,out);return verifyUnifiedProducts(out,pin);
 }finally{if(existsSync(pending))rmSync(pending,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){assert.equal(process.argv.length,2);console.log('UNIFIED_PRODUCT_EXPORT_VERIFIED '+JSON.stringify(verifyUnifiedProducts(join(root,'dist/unified-products'))));}
