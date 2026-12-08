import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {digest,gitBlobId} from './scoped-transfer-lib.mjs';
import {validatePublicPlan,verifyPublicBundle} from './public-transfer-verify.mjs';
test('public publication receipt binds purpose, trusted signature, exact files and complete closure',()=>{
 const root=mkdtempSync(join(tmpdir(),'public-transfer-test-'));
 try{
  const bytes=Buffer.from('export const synthetic = true;\n'),sha=gitBlobId(bytes),commit='a'.repeat(40),tree='b'.repeat(40);
  const metadata={inventorySha256:'c'.repeat(64),reviewSha256:'d'.repeat(64),inventories:[{name:'language-platform',commit,tree,entries:[['public/demo.js','100644',sha,'candidate:web']]}],review:{sources:[{name:'language-platform',held:[]}]}};
  const closure={source:'language-platform',commit,tree,records:[{path:'public/demo.js'}]};
  const now=Date.now(),plan={status:'reviewed-for-public-snapshot',inventorySha256:metadata.inventorySha256,reviewSha256:metadata.reviewSha256,evidence:Object.fromEntries(['scope','rights','security','dependencyClosure'].map(k=>[k,'e'.repeat(64)])),sources:[{name:'language-platform',commit,tree,files:[{path:'public/demo.js',mode:'100644',sha}]}],approval:{destination:'Rofikali/product-platform',visibility:'public',purpose:'source-consolidation-not-deployment',issuedAt:new Date(now-1000).toISOString(),expiresAt:new Date(now+60000).toISOString()}};
  const rec=validatePublicPlan(plan,metadata,closure,now)[0];mkdirSync(join(root,'language-platform/public'),{recursive:true});writeFileSync(join(root,rec.dest),bytes,{mode:0o644});
  const {publicKey,privateKey}=generateKeyPairSync('ed25519'),fp=digest(publicKey.export({type:'spki',format:'der'}));
  const make=p=>{const b=Buffer.from(JSON.stringify(p));return {schema:1,status:'public-local-parity-verified-not-release-approved',planBase64:b.toString('base64'),signatureBase64:sign(null,b,privateKey).toString('base64'),publicKeyPem:publicKey.export({type:'spki',format:'pem'}),scannedAt:new Date(now).toISOString(),scanner:{version:'8.24.2',scope:'selected-current-bytes'},records:[{...rec,size:bytes.length,expectedSize:bytes.length,sha256:digest(bytes)}]};};
  const bundle=make(plan),check=(b=bundle,key=fp,c=closure)=>verifyPublicBundle(b,key,metadata,c,root);
  assert.deepEqual(check(),[{path:'apps/'+rec.dest,mode:'100644',sha}]);
  assert.throws(()=>check(bundle,'f'.repeat(64)));
  for(const mutate of [p=>p.status='reviewed-for-local-transfer',p=>p.approval.visibility='private',p=>p.approval.purpose='deploy',p=>p.approval.destination='other/repo',p=>p.approval.expiresAt=new Date(now-1).toISOString(),p=>p.inventorySha256='0'.repeat(64),p=>p.sources[0].files[0].sha='0'.repeat(40),p=>p.evidence.rights='unreviewed']){
   const changed=structuredClone(plan);mutate(changed);assert.throws(()=>check(make(changed)));
  }
  assert.throws(()=>check(bundle,fp,{...closure,records:[...closure.records,{path:'tests/missing.test.js'}]}));
  for(const mutate of [b=>b.signatureBase64='A'.repeat(88),b=>b.records[0].sha256='0'.repeat(64),b=>b.scanner.version='unknown']){
   const b=structuredClone(bundle);mutate(b);assert.throws(()=>check(b));
  }
  writeFileSync(join(root,rec.dest),'changed');assert.throws(()=>check());writeFileSync(join(root,rec.dest),bytes);
  writeFileSync(join(root,'language-platform/public/extra.js'),'extra');assert.throws(()=>check());
 }finally{rmSync(root,{recursive:true,force:true});}
});
