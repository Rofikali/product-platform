import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,renameSync,rmSync,chmodSync,lstatSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {digest,validatePlan,verifyBytes,verifySnapshot} from './scoped-transfer-lib.mjs';
import {verifyApproval} from './scoped-transfer-approval.mjs';
const MAX_TOTAL=128*1024*1024, MAX_FILES=512;
function present(path){try{lstatSync(path);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}

function command(bin,args,options={}){
  try{return execFileSync(bin,args,{encoding:'utf8',maxBuffer:64*1024*1024,timeout:120000,stdio:['ignore','pipe','pipe'],...options}).trim();}
  catch{throw Error(bin+' command failed; inspect locally without exposing credentials or source');}
}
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
  assert.ok(records.length>0&&records.length<=MAX_FILES,'selection count exceeds bound');
  assert.equal(command('gitleaks',['version']),'8.24.2','reviewed scanner version required');
  let total=0;
  // Check exact public source main and commit-to-tree linkage. No source history fetched.
  for(const name of new Set(records.map(r=>r.source))){
    const r=records.find(x=>x.source===name);
    const prefix='repos/Rofikali/'+name+'/git/';
    assert.equal(command('gh',['api',prefix+'refs/heads/main','--jq','.object.sha']),r.commit,'source main advanced');
    assert.equal(command('gh',['api',prefix+'commits/'+r.commit,'--jq','.tree.sha']),r.tree,'source tree mismatch');
    const live=JSON.parse(command('gh',['api',prefix+'trees/'+r.tree+'?recursive=1']));
    assert.equal(live.sha,r.tree);assert.equal(live.truncated,false);
    const entries=new Map(live.tree.map(e=>[e.path,e]));
    for(const item of records.filter(x=>x.source===name)){
      const entry=entries.get(item.path);
      assert.ok(entry&&entry.type==='blob'&&entry.sha===item.sha&&entry.mode===item.mode,'source path membership mismatch');
      assert.ok(Number.isSafeInteger(entry.size)&&entry.size>=0&&entry.size<=25*1024*1024,'source size exceeds bound');
      total+=entry.size;assert.ok(total<=MAX_TOTAL,'selection byte budget exceeded');item.expectedSize=entry.size;
    }
  }
  const work=mkdtempSync(join(root,'.scoped-transfer-'));
  const stage=join(work,'snapshot');
  mkdirSync(stage,{mode:0o700});
  
  try{
    for(const r of records){
      const blob=JSON.parse(command('gh',['api','repos/Rofikali/'+r.source+'/git/blobs/'+r.sha]));
      assert.equal(blob.sha,r.sha);assert.equal(blob.encoding,'base64');
      const bytes=Buffer.from(blob.content,'base64');
      assert.equal(bytes.length,blob.size,'source blob size mismatch');
      assert.equal(bytes.length,r.expectedSize,'source tree size mismatch');
      Object.assign(r,verifyBytes(bytes,r));
      const p=join(stage,r.dest);
      mkdirSync(dirname(p),{recursive:true});
      writeFileSync(p,bytes,{flag:'wx',mode:r.mode==='100755'?0o755:0o644});
      chmodSync(p,r.mode==='100755'?0o755:0o644);
    }
    verifySnapshot(stage,records);
    // Do not print scanner output; findings require local review. No exceptions.
    const config=join(work,'scanner.toml'),ignore=join(work,'.gitleaksignore');
    writeFileSync(config,'[extend]\nuseDefault = true\n',{flag:'wx',mode:0o600});
    writeFileSync(ignore,'',{flag:'wx',mode:0o600});
    const env={...process.env};delete env.GITLEAKS_CONFIG;delete env.GITLEAKS_CONFIG_TOML;
    command('gitleaks',['dir','--config',config,'--gitleaks-ignore-path',ignore,'--ignore-gitleaks-allow','--redact=100','--exit-code=1',stage],{cwd:work,env});
    verifySnapshot(stage,records);
    privateDestination();
    assert.ok(Date.now()<Date.parse(approval.expiresAt),'approval expired during transfer');
    const receipt={status:'local-parity-verified-not-release-approved',planSha256:digest(planBytes),approval,scanner:{version:'8.24.2',scope:'selected-current-bytes'},records};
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
