import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,renameSync,rmSync,existsSync,chmodSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {digest,validatePlan,verifyBytes,verifySnapshot} from './scoped-transfer-lib.mjs';

function command(bin,args,options={}){
  try{return execFileSync(bin,args,{encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe'],...options}).trim();}
  catch{throw Error(bin+' command failed; inspect locally without exposing credentials or source');}
}
const root=command('git',['rev-parse','--show-toplevel']);
const read=p=>readFileSync(join(root,p));
const json=p=>JSON.parse(read(p));
function privateDestination(){
  assert.equal(command('gh',['api','repos/Rofikali/product-platform','--jq','.private']),'true','destination must be PRIVATE');
}
function main(){
  assert.equal(process.argv.length,3,'usage: node scripts/scoped-transfer.mjs /outside/reviewed-plan.json');
  const planPath=resolve(process.argv[2]);
  assert.ok(!planPath.startsWith(root+'/'),'keep approval evidence outside checkout');
  assert.ok(['https://github.com/Rofikali/product-platform.git','https://github.com/Rofikali/product-platform','git@github.com:Rofikali/product-platform.git'].includes(command('git',['remote','get-url','origin'])),'unexpected origin');
  assert.equal(command('git',['status','--porcelain','--untracked-files=all']),'','clean checkout required');
  const branch=command('git',['branch','--show-current']);
  assert.ok(branch.startsWith('migration/')&&branch!=='main','use migration branch');
  privateDestination();
  assert.ok(!existsSync(join(root,'apps'))&&!existsSync(join(root,'migration/transfer-receipt.json')),'existing transfer must not be overwritten');
  const inventories=['imgengine','language-platform','design-platform'].map(n=>json('migration/scope/'+n+'.json'));
  const inventoryDigest=digest(Buffer.concat(inventories.map(i=>read('migration/scope/'+i.name+'.json'))));
  const reviewBytes=read('migration/scope/dependency-review.json');
  const planBytes=readFileSync(planPath);
  const plan=JSON.parse(planBytes);
  const records=validatePlan(plan,inventories,JSON.parse(reviewBytes),inventoryDigest,digest(reviewBytes));
  assert.ok(records.length>0);
  command('gitleaks',['version']);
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
    }
  }
  const stage=mkdtempSync(join(root,'.scoped-transfer-'));
  let promoted=false;
  try{
    for(const r of records){
      const blob=JSON.parse(command('gh',['api','repos/Rofikali/'+r.source+'/git/blobs/'+r.sha]));
      assert.equal(blob.sha,r.sha);assert.equal(blob.encoding,'base64');
      const bytes=Buffer.from(blob.content,'base64');
      assert.equal(bytes.length,blob.size);
      Object.assign(r,verifyBytes(bytes,r));
      const p=join(stage,r.dest);
      mkdirSync(dirname(p),{recursive:true});
      writeFileSync(p,bytes,{flag:'wx',mode:r.mode==='100755'?0o755:0o644});
      chmodSync(p,r.mode==='100755'?0o755:0o644);
    }
    verifySnapshot(stage,records);
    // Do not print scanner output; findings require local review. No exceptions.
    command('gitleaks',['dir','--redact=100','--exit-code=1',stage]);
    privateDestination();
    const receipt={status:'local-parity-verified-not-release-approved',planSha256:digest(planBytes),records};
    assert.ok(!existsSync(join(root,'apps'))&&!existsSync(join(root,'migration/transfer-receipt.json')),'transfer destination appeared during review');
    renameSync(stage,join(root,'apps'));promoted=true;
    writeFileSync(join(root,'migration/transfer-receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    verifySnapshot(join(root,'apps'),records);
    console.log('Local scoped transfer verified: '+records.length+' files. No commit, push, build or deployment.');
  }finally{
    if(!promoted)rmSync(stage,{recursive:true,force:true});
  }
}
try{main();}catch(e){console.error('STOP: '+e.message);process.exitCode=1;}
