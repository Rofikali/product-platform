import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {verifyApproval,EVIDENCE} from './scoped-transfer-approval.mjs';
import {digest} from './scoped-transfer-lib.mjs';
test('trusted signature binds exact plan and four external evidence records',()=>{
 const dir=mkdtempSync(join(tmpdir(),'approval-'));
 try{
  const root=join(dir,'repo'),evidence=join(dir,'evidence');mkdirSync(root);mkdirSync(evidence);
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const key=join(dir,'owner.pem'),sig=join(dir,'plan.sig'),p=join(dir,'plan.json');
  const fp=digest(publicKey.export({type:'spki',format:'der'}));
  writeFileSync(key,publicKey.export({type:'spki',format:'pem'}));
  const plan={approval:{destination:'Rofikali/product-platform',issuedAt:'2026-12-07T00:00:00.000Z',expiresAt:'2026-12-08T00:00:00.000Z'},evidence:{}};
  for(const id of EVIDENCE){const data=Buffer.from('synthetic reviewed record '+id);writeFileSync(join(evidence,id+'.txt'),data);plan.evidence[id]=digest(data);}
  const save=()=>{const bytes=Buffer.from(JSON.stringify(plan));writeFileSync(p,bytes);writeFileSync(sig,sign(null,bytes,privateKey));};
  const check=()=>verifyApproval(root,p,sig,key,fp,evidence,Date.parse('2026-12-07T12:00:00Z'));
  save();assert.equal(check().approval.keySha256,fp);
  plan.approval.destination='other/repo';save();assert.throws(check);
  plan.approval.destination='Rofikali/product-platform';plan.approval.expiresAt='2026-12-30T00:00:00.000Z';save();assert.throws(check);
  plan.approval.expiresAt='2026-12-08T00:00:00.000Z';save();
  const file=join(evidence,'rights.txt'),target=join(root,'rights.txt');writeFileSync(target,'synthetic reviewed record rights');rmSync(file);symlinkSync(target,file);assert.throws(check);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
