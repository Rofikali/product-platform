import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,lstatSync,realpathSync} from 'node:fs';
import {join,resolve,dirname,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {digest,selectRecords,validatePlan,verifySnapshot} from './scoped-transfer-lib.mjs';
import {verifyApproval,EVIDENCE} from './scoped-transfer-approval.mjs';
const NAMES=['imgengine','language-platform','design-platform'];
const DESTINATION='Rofikali/product-platform';
const MAX_FILES=512, MAX_BYTES=128*1024*1024;
function outside(root,path){
 const rel=relative(realpathSync(root),path);
 return rel==='..'||rel.startsWith('../')||isAbsolute(rel);
}
function readBounded(path,max){
 const s=lstatSync(path);
 assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max,'invalid evidence file');
 const data=readFileSync(path);
 assert.equal(data.length,s.size);
 return data;
}
export function loadMetadata(root){
 const raw=NAMES.map(n=>readBounded(join(root,'migration/scope',n+'.json'),4*1024*1024));
 const review=readBounded(join(root,'migration/scope/dependency-review.json'),4*1024*1024);
 return {inventories:raw.map(x=>JSON.parse(x)),review:JSON.parse(review),inventorySha256:digest(Buffer.concat(raw)),reviewSha256:digest(review)};
}
export function draftPlan(selection,metadata){
 assert.ok(selection&&Array.isArray(selection.sources)&&selection.sources.length>0);
 assert.ok(selection.sources.length<=NAMES.length);
 const sources=selection.sources.map(s=>{
  const inv=metadata.inventories.find(i=>i.name===s.name);
  assert.ok(inv,'unknown source');
  assert.ok(Array.isArray(s.files)&&s.files.length>0&&s.files.length<=MAX_FILES);
  return {name:s.name,commit:inv.commit,tree:inv.tree,files:s.files.map(f=>{
   assert.ok(f&&typeof f.path==='string','explicit path required');
   const e=inv.entries.find(x=>x[0]===f.path);
   assert.ok(e,'unknown path');
   return {path:e[0],mode:e[1],sha:e[2],...(f.resolution===undefined?{}:{resolution:f.resolution})};
  })};
 });
 const selected=selectRecords(sources,metadata.inventories,metadata.review);
 assert.ok(selected.length<=MAX_FILES);
 return {status:'pending-not-authorized',inventorySha256:metadata.inventorySha256,reviewSha256:metadata.reviewSha256,evidence:Object.fromEntries(EVIDENCE.map(k=>[k,''])),sources,approval:{destination:DESTINATION,issuedAt:'',expiresAt:''}};
}
export function verifyReceipt(root,planPath,sigPath,keyPath,fingerprint,evidenceDir){
 const m=loadMetadata(root);
 const {plan,planBytes,approval}=verifyApproval(root,planPath,sigPath,keyPath,fingerprint,evidenceDir);
 const selected=validatePlan(plan,m.inventories,m.review,m.inventorySha256,m.reviewSha256);
 assert.ok(selected.length<=MAX_FILES);
 const receipt=JSON.parse(readBounded(join(root,'migration/transfer-receipt.json'),2*1024*1024));
 assert.equal(receipt.status,'local-parity-verified-not-release-approved');
 assert.equal(receipt.planSha256,digest(planBytes));
 assert.deepEqual(receipt.approval,approval);
 assert.deepEqual(receipt.scanner,{version:'8.24.2',scope:'selected-current-bytes'});
 assert.ok(Array.isArray(receipt.records)&&receipt.records.length===selected.length);
 let total=0;
 for(let i=0;i<selected.length;i++){
  const {size,sha256,expectedSize,...identity}=receipt.records[i];
  assert.deepEqual(identity,selected[i]);
  assert.ok(Number.isSafeInteger(size)&&size>=0&&size<=25*1024*1024&&size===expectedSize);
  assert.ok(typeof sha256==='string'&&/^[a-f0-9]{64}$/.test(sha256));
  total+=size;assert.ok(total<=MAX_BYTES);
 }
 verifySnapshot(join(root,'apps'),receipt.records);
 return {files:selected.length,bytes:total,planSha256:receipt.planSha256};
}
function main(args){
 const root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8',timeout:10000}).trim();
 if(args[0]==='draft'&&args.length===3){
  const selectionPath=realpathSync(resolve(args[1])),out=resolve(args[2]);
  assert.ok(outside(root,selectionPath)&&outside(root,realpathSync(dirname(out))),'keep review files outside checkout');
  const draft=draftPlan(JSON.parse(readBounded(selectionPath,1024*1024)),loadMetadata(root));
  writeFileSync(out,JSON.stringify(draft,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('Draft written: '+draft.sources.reduce((n,s)=>n+s.files.length,0)+' paths; pending-not-authorized. No source fetched or approval generated.');
 }else if(args[0]==='verify-receipt'&&args.length===6){
  const result=verifyReceipt(root,...args.slice(1));
  console.log('Local receipt and snapshot parity verified: '+JSON.stringify(result)+'; not a fresh scan or release approval.');
 }else throw Error('usage');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{main(process.argv.slice(2));}
 catch{console.error('STOP: review operation failed. Check selection, trusted signature, evidence, expiry and local snapshot; no automatic approval or transfer.');process.exitCode=1;}
}
