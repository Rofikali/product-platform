import assert from 'node:assert/strict';
import {createPublicKey} from 'node:crypto';
import {readFileSync,writeFileSync,lstatSync,realpathSync,mkdtempSync,mkdirSync,rmSync,renameSync} from 'node:fs';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {verifyApproval} from './scoped-transfer-approval.mjs';
import {loadMetadata} from './scoped-transfer-review.mjs';
import {command,verifySourceTrees,fetchSnapshot} from './scoped-transfer-source.mjs';
import {verifyScannerVersion,scanSnapshot,SCANNER_VERSION} from './scoped-transfer-scanner.mjs';
import {verifySnapshot} from './scoped-transfer-lib.mjs';
import {validatePublicPlan,verifyPublicBundle,bundlePath} from './public-transfer-verify.mjs';
const outside=(root,p)=>{const r=relative(root,p);return r==='..'||r.startsWith('../')||isAbsolute(r);};
function absent(p){try{lstatSync(p);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}}
function main(){
 assert.equal(process.argv.length,7,'usage: public-transfer.mjs PLAN SIGNATURE OWNER_PUBLIC_KEY OWNER_KEY_SHA256 EVIDENCE_DIRECTORY');
 const root=realpathSync(command('git',['rev-parse','--show-toplevel']));
 assert.ok(['https://github.com/Rofikali/product-platform.git','https://github.com/Rofikali/product-platform','git@github.com:Rofikali/product-platform.git'].includes(command('git',['remote','get-url','origin'])));
 assert.equal(command('git',['status','--porcelain','--untracked-files=all']),'');
 assert.ok(command('git',['branch','--show-current']).startsWith('migration/'));
 const [planPath,sig,key,fingerprint,evidence]=process.argv.slice(2);
 const dir=realpathSync(resolve(evidence)),stat=lstatSync(dir);
 assert.ok(outside(root,dir)&&stat.isDirectory()&&(stat.mode&0o077)===0,'external private review directory required');
 const config=JSON.parse(readFileSync(join(root,'engineering/public-portfolio.json')));
 assert.equal(config.status,'public-federated-no-import');assert.equal(config.publicImportKeySha256,fingerprint,'register actual independently trusted owner fingerprint first');
 const publicDestination=()=>assert.equal(command('gh',['api','repos/Rofikali/product-platform','--jq','.private']),'false','public destination required');
 const apps=join(root,'apps'),receipt=join(root,bundlePath);
 assert.ok(absent(apps)&&absent(receipt)&&absent(join(root,'products'))&&absent(join(root,'migration/transfer-receipt.json')));
 publicDestination();
 const metadata=loadMetadata(root),closure=JSON.parse(readFileSync(join(root,'migration/scope/language-writing-closure.json')));
 const {plan,planBytes,approval}=verifyApproval(root,planPath,sig,key,fingerprint,dir);
 const records=validatePublicPlan(plan,metadata,closure,Date.now());
 verifyScannerVersion();verifySourceTrees(records);
 const work=mkdtempSync(join(dir,'.public-transfer-')),stage=join(work,'snapshot');
 let promoted=false;
 try{
  mkdirSync(stage,{mode:0o700});fetchSnapshot(stage,records);verifySnapshot(stage,records);
  scanSnapshot(work,stage);verifySnapshot(stage,records);
  verifySourceTrees(records);publicDestination();verifySnapshot(stage,records);
  const scannedAt=new Date().toISOString();assert.ok(Date.parse(scannedAt)<Date.parse(approval.expiresAt));
  const bundle={schema:1,status:'public-local-parity-verified-not-release-approved',planBase64:planBytes.toString('base64'),signatureBase64:readFileSync(sig).toString('base64'),publicKeyPem:createPublicKey(readFileSync(key)).export({type:'spki',format:'pem'}),scannedAt,scanner:{version:SCANNER_VERSION,scope:'selected-current-bytes'},records};
  verifyPublicBundle(bundle,fingerprint,metadata,closure,stage);
  assert.ok(absent(apps)&&absent(receipt),'destination appeared');
  // Atomic local snapshot promotion requires review directory on same filesystem.
  renameSync(stage,apps);promoted=true;
  try{writeFileSync(receipt,JSON.stringify(bundle,null,2)+'\n',{flag:'wx'});}
  catch(e){renameSync(apps,stage);promoted=false;throw e;}
  verifyPublicBundle(bundle,fingerprint,metadata,closure,apps);
  console.log('Local public snapshot and receipt verified: '+records.length+' files. No commit, push, build or deployment.');
 }finally{rmSync(work,{recursive:true,force:true});if(promoted)console.log('Inspect local apps and receipt before any authorized push.');}
}
try{main();}catch{console.error('STOP: public transfer denied or unavailable; inspect trusted local review evidence and any local outputs. No automatic push.');process.exitCode=1;}
