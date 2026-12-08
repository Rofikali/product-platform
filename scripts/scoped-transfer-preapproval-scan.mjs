import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,lstatSync,realpathSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {loadMetadata,draftPlan} from './scoped-transfer-review.mjs';
import {digest,selectRecords,verifySnapshot} from './scoped-transfer-lib.mjs';
import {command,verifySourceTrees,fetchSnapshot} from './scoped-transfer-source.mjs';
import {verifyScannerVersion,scanSnapshot,SCANNER_VERSION} from './scoped-transfer-scanner.mjs';
function outside(root,path){
 const r=relative(root,path);
 return r==='..'||r.startsWith('../')||isAbsolute(r);
}
function main(){
 assert.equal(process.argv.length,4);
 const root=realpathSync(command('git',['rev-parse','--show-toplevel']));
 assert.ok(['https://github.com/Rofikali/product-platform.git','https://github.com/Rofikali/product-platform','git@github.com:Rofikali/product-platform.git'].includes(command('git',['remote','get-url','origin'])),'unexpected origin');
 assert.equal(command('git',['status','--porcelain','--untracked-files=all']),'','clean checkout required');
 const review=realpathSync(resolve(process.argv[3]));
 const stat=lstatSync(review);
 assert.ok(stat.isDirectory()&&outside(root,review)&&(stat.mode&0o077)===0,'external private review directory required');
 const path=resolve(process.argv[2]);
 const input=lstatSync(path);
 assert.ok(input.isFile()&&!input.isSymbolicLink()&&input.size>0&&input.size<=1024*1024&&outside(root,realpathSync(path)),'external explicit selection required');
 const bytes=readFileSync(path);
 assert.equal(bytes.length,input.size);
 const metadata=loadMetadata(root);
 const draft=draftPlan(JSON.parse(bytes),metadata);
 const records=selectRecords(draft.sources,metadata.inventories,metadata.review);
 verifyScannerVersion();
 verifySourceTrees(records);
 const work=mkdtempSync(join(review,'.source-scan-'));
 const stage=join(work,'snapshot');
 try{
  mkdirSync(stage,{mode:0o700});
  fetchSnapshot(stage,records);
  verifySnapshot(stage,records);
  scanSnapshot(work,stage);
  verifySnapshot(stage,records);
  const report={status:'selected-current-content-scan-clean-not-authorized',scanner:{version:SCANNER_VERSION,scope:'selected-current-bytes'},scannedAt:new Date().toISOString(),selectionSha256:digest(bytes),inventorySha256:draft.inventorySha256,reviewSha256:draft.reviewSha256,records};
  writeFileSync(join(review,'selected-source-scan.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('Selected current-content scan clean: '+records.length+' files. No approval, transfer or historical remediation established.');
 }finally{rmSync(work,{recursive:true,force:true});}
}
try{main();}catch(e){
 console.error('STOP: preapproval scan failed or unavailable; no clearance. '+(['SCANNER_FINDING','SCANNER_UNAVAILABLE','SCANNER_VERSION_MISMATCH'].includes(e.message)?e.message:'Check local environment and exact source selection.'));
 process.exitCode=1;
}
