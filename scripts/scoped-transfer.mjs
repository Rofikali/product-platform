import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,renameSync,rmSync,chmodSync,lstatSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {digest,validatePlan,verifyBytes,verifySnapshot} from './scoped-transfer-lib.mjs';
import {command,verifySourceTrees,fetchSnapshot} from './scoped-transfer-source.mjs';
import {verifyApproval} from './scoped-transfer-approval.mjs';
import {verifyScannerVersion,scanSnapshot,SCANNER_VERSION} from './scoped-transfer-scanner.mjs';

function present(path){try{lstatSync(path);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}

const root=command('git',['rev-parse','--show-toplevel']);
const read=p=>readFileSync(join(root,p));
const json=p=>JSON.parse(read(p));
function privateDestination(){
  assert.equal(command('gh',['api','repos/Rofikali/product-platform','--jq','.private']),'true','destination must be PRIVATE');
}
function main(){
  assert.equal(process.argv.length,7,'usage: node scripts/scoped-transfer.mjs PLAN SIGNATURE OWNER_PUBLIC_KEY OWNER_KEY_SHA256 EVIDENCE_DIRECTORY');
  const planPath=resolve(process.argv[2]);
  assert.ok(!planPath.startsWith(root+'/'),'keep approval evidence outside checkout');
  assert.ok(['https://github.com/Rofikali/product-platform.git','https://github.com/Rofikali/product-platform','git@github.com:Rofikali/product-platform.git'].includes(command('git',['remote','get-url','origin'])),'unexpected origin');
  assert.equal(command('git',['status','--porcelain','--untracked-files=all']),'','clean checkout required');
  const branch=command('git',['branch','--show-current']);
  assert.ok(branch.startsWith('migration/')&&branch!=='main','use migration branch');
  privateDestination();
  assert.ok(!present(join(root,'apps'))&&!present(join(root,'migration/transfer-receipt.json')),'existing transfer must not be overwritten');
  const inventories=['imgengine','language-platform','design-platform'].map(n=>json('migration/scope/'+n+'.json'));
  const inventoryDigest=digest(Buffer.concat(inventories.map(i=>read('migration/scope/'+i.name+'.json'))));
  const reviewBytes=read('migration/scope/dependency-review.json');
  const {plan,planBytes,approval}=verifyApproval(root,planPath,...process.argv.slice(3));
  const records=validatePlan(plan,inventories,JSON.parse(reviewBytes),inventoryDigest,digest(reviewBytes));
  verifyScannerVersion();
  verifySourceTrees(records);
  const work=mkdtempSync(join(root,'.scoped-transfer-'));
  const stage=join(work,'snapshot');
  mkdirSync(stage,{mode:0o700});
  
  try{
    fetchSnapshot(stage,records);
    verifySnapshot(stage,records);
    // Do not print scanner output; findings require local review. No exceptions.
    scanSnapshot(work,stage);
    verifySnapshot(stage,records);
    privateDestination();
    assert.ok(Date.now()<Date.parse(approval.expiresAt),'approval expired during transfer');
    const receipt={status:'local-parity-verified-not-release-approved',planSha256:digest(planBytes),approval,scanner:{version:SCANNER_VERSION,scope:'selected-current-bytes'},records};
    assert.ok(!present(join(root,'apps'))&&!present(join(root,'migration/transfer-receipt.json')),'transfer destination appeared during review');
    renameSync(stage,join(root,'apps'));
    writeFileSync(join(root,'migration/transfer-receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    verifySnapshot(join(root,'apps'),records);
    console.log('Local scoped transfer verified: '+records.length+' files. No commit, push, build or deployment.');
  }finally{
    rmSync(work,{recursive:true,force:true});
  }
}
try{main();}catch(e){console.error('STOP: '+(e instanceof SyntaxError?'invalid JSON evidence':e.message));process.exitCode=1;}
