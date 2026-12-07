import {createPublicKey,verify} from 'node:crypto';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,relative,isAbsolute,join} from 'node:path';
import {digest} from './scoped-transfer-lib.mjs';
export const EVIDENCE=['scope','rights','security','dependencyClosure'];
const MAX_PLAN=1024*1024, MAX_RECORD=128*1024, MAX_AGE=7*24*60*60*1000;
function requireThat(ok){if(!ok)throw Error('TRANSFER_APPROVAL_INVALID');}
function outside(root,path){
 const rel=relative(root,path);
 return rel==='..'||rel.startsWith('../')||isAbsolute(rel);
}
function externalFile(root,path,max){
 const full=resolve(path),stat=lstatSync(full);
 requireThat(stat.isFile()&&!stat.isSymbolicLink()&&stat.size>0&&stat.size<=max);
 requireThat(outside(realpathSync(root),realpathSync(full)));
 const data=readFileSync(full);
 requireThat(data.length===stat.size);
 return data;
}
/** Trust fingerprint must be obtained independently from the owner, not the plan. */
export function verifyApproval(root,planPath,signaturePath,keyPath,fingerprint,evidenceDir,now=Date.now()){
 try{
  requireThat(/^[0-9a-f]{64}$/.test(fingerprint));
  const planBytes=externalFile(root,planPath,MAX_PLAN);
  const signature=externalFile(root,signaturePath,64);
  requireThat(signature.length===64);
  const pem=externalFile(root,keyPath,8192);
  requireThat(pem.toString('utf8').startsWith('-----BEGIN PUBLIC KEY-----'));
  const key=createPublicKey(pem);
  requireThat(key.asymmetricKeyType==='ed25519');
  requireThat(digest(key.export({type:'spki',format:'der'}))===fingerprint);
  requireThat(verify(null,planBytes,key,signature));
  const plan=JSON.parse(planBytes);
  requireThat(plan.approval?.destination==='Rofikali/product-platform');
  const issued=Date.parse(plan.approval.issuedAt),expires=Date.parse(plan.approval.expiresAt);
  requireThat(Number.isFinite(issued)&&Number.isFinite(expires)&&issued<=now&&now<expires&&expires-issued<=MAX_AGE);
  requireThat(plan.approval.issuedAt===new Date(issued).toISOString()&&plan.approval.expiresAt===new Date(expires).toISOString());
  requireThat(Object.keys(plan.evidence??{}).sort().join(',')===[...EVIDENCE].sort().join(','));
  const dir=realpathSync(resolve(evidenceDir));
  requireThat(outside(realpathSync(root),dir)&&lstatSync(dir).isDirectory());
  const evidenceDigests={};
  for(const id of EVIDENCE){
   const bytes=externalFile(root,join(dir,id+'.txt'),MAX_RECORD);
   const hash=digest(bytes);
   requireThat(/^[0-9a-f]{64}$/.test(plan.evidence[id])&&plan.evidence[id]===hash&&bytes.toString('utf8').trim().length>=8);
   evidenceDigests[id]=hash;
  }
  return {plan,planBytes,approval:{keySha256:fingerprint,signatureSha256:digest(signature),issuedAt:plan.approval.issuedAt,expiresAt:plan.approval.expiresAt,evidenceDigests}};
 }catch{throw Error('TRANSFER_APPROVAL_INVALID');}
}
