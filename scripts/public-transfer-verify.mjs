import assert from 'node:assert/strict';
import {createPublicKey,verify} from 'node:crypto';
import {readFileSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {digest,selectRecords,verifySnapshot} from './scoped-transfer-lib.mjs';
import {loadMetadata} from './scoped-transfer-review.mjs';
const hex=/^[0-9a-f]{64}$/;
const EVIDENCE=['scope','rights','security','dependencyClosure'];
const MAX_FILES=512,MAX_BYTES=128*1024*1024;
const exact=(obj,keys)=>assert.deepEqual(Object.keys(obj).sort(),[...keys].sort());
export function validatePublicPlan(plan,metadata,closure,at){
 exact(plan,['status','inventorySha256','reviewSha256','evidence','sources','approval']);
 assert.equal(plan.status,'reviewed-for-public-snapshot');
 assert.equal(plan.inventorySha256,metadata.inventorySha256);
 assert.equal(plan.reviewSha256,metadata.reviewSha256);
 exact(plan.approval,['destination','visibility','purpose','issuedAt','expiresAt']);
 assert.equal(plan.approval.destination,'Rofikali/product-platform');
 assert.equal(plan.approval.visibility,'public');
 assert.equal(plan.approval.purpose,'source-consolidation-not-deployment');
 const start=Date.parse(plan.approval.issuedAt),end=Date.parse(plan.approval.expiresAt);
 assert.ok(Number.isFinite(at)&&Number.isFinite(start)&&Number.isFinite(end)&&start<=at&&at<end&&end-start<=7*86400000,'invalid publication approval window');
 assert.equal(plan.approval.issuedAt,new Date(start).toISOString());assert.equal(plan.approval.expiresAt,new Date(end).toISOString());
 exact(plan.evidence,EVIDENCE);for(const k of EVIDENCE)assert.match(plan.evidence[k],hex);
 assert.ok(Array.isArray(plan.sources)&&plan.sources.length===1,'first import is Language only');
 const s=plan.sources[0];exact(s,['name','commit','tree','files']);assert.equal(s.name,'language-platform');
 assert.equal(closure.source,s.name);assert.equal(closure.commit,s.commit);assert.equal(closure.tree,s.tree);
 assert.ok(Array.isArray(s.files)&&s.files.length>0&&s.files.length<=MAX_FILES);
 for(const item of s.files){
  exact(item,item.resolution===undefined?['path','mode','sha']:['path','mode','sha','resolution']);
  if(item.resolution!==undefined)assert.equal(item.resolution,'review:'+plan.evidence.dependencyClosure,'held-path resolution must reference reviewed closure digest');
 }
 const selected=selectRecords(plan.sources,metadata.inventories,metadata.review);
 const set=new Set(selected.map(x=>x.path));
 for(const item of closure.records)assert.ok(set.has(item.path),'incomplete Language baseline closure');
 return selected;
}
export function verifyPublicBundle(bundle,fingerprint,metadata,closure,root){
 assert.match(fingerprint,hex,'trusted owner fingerprint required');
 exact(bundle,['schema','status','planBase64','signatureBase64','publicKeyPem','scannedAt','scanner','records']);
 assert.equal(bundle.schema,1);assert.equal(bundle.status,'public-local-parity-verified-not-release-approved');
 assert.ok(typeof bundle.planBase64==='string'&&bundle.planBase64.length<=1400000);
 const bytes=Buffer.from(bundle.planBase64,'base64');assert.equal(bytes.toString('base64'),bundle.planBase64);
 assert.ok(bytes.length>0&&bytes.length<=1024*1024);
 assert.ok(typeof bundle.publicKeyPem==='string'&&bundle.publicKeyPem.length<=8192&&bundle.publicKeyPem.startsWith('-----BEGIN PUBLIC KEY-----'));
 const key=createPublicKey(bundle.publicKeyPem);
 assert.equal(key.asymmetricKeyType,'ed25519');assert.equal(digest(key.export({type:'spki',format:'der'})),fingerprint);
 assert.equal(bundle.publicKeyPem,key.export({type:'spki',format:'pem'}),'public key must be canonical PEM');
 assert.ok(typeof bundle.signatureBase64==='string'&&bundle.signatureBase64.length===88);
 const sig=Buffer.from(bundle.signatureBase64,'base64');assert.equal(sig.length,64);assert.equal(sig.toString('base64'),bundle.signatureBase64);
 assert.ok(verify(null,bytes,key,sig),'invalid publication signature');
 const plan=JSON.parse(bytes);
 const at=Date.parse(bundle.scannedAt);assert.equal(bundle.scannedAt,new Date(at).toISOString());
 assert.ok(at<=Date.now(),'future scan time');
 const selected=validatePublicPlan(plan,metadata,closure,at);
 assert.deepEqual(bundle.scanner,{version:'8.24.2',scope:'selected-current-bytes'});
 assert.ok(Array.isArray(bundle.records)&&bundle.records.length===selected.length);
 let total=0;
 for(let i=0;i<selected.length;i++){
  const {size,sha256,expectedSize,...identity}=bundle.records[i];assert.deepEqual(identity,selected[i]);
  assert.ok(Number.isSafeInteger(size)&&size>=0&&size<=25*1024*1024&&size===expectedSize);assert.match(sha256,hex);
  total+=size;assert.ok(total<=MAX_BYTES);
 }
 verifySnapshot(root,bundle.records);
 return bundle.records.map(r=>({path:'apps/'+r.dest,mode:r.mode,sha:r.sha}));
}
export const bundlePath='migration/public-transfer-receipt.json';
export function readPublicBundle(root,fingerprint){
 const p=join(root,bundlePath),s=lstatSync(p);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=2*1024*1024);
 const closure=JSON.parse(readFileSync(join(root,'migration/scope/language-writing-closure.json'),'utf8'));
 return verifyPublicBundle(JSON.parse(readFileSync(p,'utf8')),fingerprint,loadMetadata(root),closure,join(root,'apps'));
}
