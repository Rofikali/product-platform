import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,readdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {gitBlobId,digest} from './scoped-transfer-lib.mjs';
const cli=fileURLToPath(new URL('./scoped-transfer-preapproval-scan.mjs',import.meta.url));
const bytes=Buffer.from('ordinary synthetic source\n'),sha=gitBlobId(bytes),commit='a'.repeat(40),tree='b'.repeat(40);
for(const scenario of ['success','drift','membership','size','tamper','scanner','scanner-version','excluded','unsafe-directory','existing-report'])test('preapproval scan '+scenario,()=>{
 const outer=mkdtempSync(join(tmpdir(),'preapproval-')),root=join(outer,'repo'),bin=join(outer,'bin'),review=join(outer,'review');
 try{
  mkdirSync(root);mkdirSync(bin);mkdirSync(review,{mode:scenario==='unsafe-directory'?0o755:0o700});mkdirSync(join(root,'migration/scope'),{recursive:true});
  for(const name of ['imgengine','language-platform','design-platform'])writeFileSync(join(root,'migration/scope',name+'.json'),JSON.stringify({name,commit,tree,entries:name==='language-platform'?[['public/demo.js','100644',sha,'candidate:web'],['research/demo.js','100644',sha,'excluded:research']]:[]}));
  writeFileSync(join(root,'migration/scope/dependency-review.json'),JSON.stringify({sources:[{name:'language-platform',held:[]}]}));
  const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:'ignore'});
  git('init','-b','main');git('config','user.name','Synthetic');git('config','user.email','synthetic@example.invalid');git('add','.');git('commit','-m','fixture');git('remote','add','origin','https://github.com/Rofikali/product-platform.git');
  for(const tool of ['gh','gitleaks'])writeFileSync(join(bin,tool),readFileSync(new URL('../fixtures/transfer/mock-'+tool+'.cjs',import.meta.url)),{mode:0o755});
  const selection=join(review,'selection.json'),report=join(review,'selected-source-scan.json');
  writeFileSync(selection,JSON.stringify({sources:[{name:'language-platform',files:[{path:scenario==='excluded'?'research/demo.js':'public/demo.js'}]}]}));
  if(scenario==='existing-report')writeFileSync(report,'existing evidence');
  const result=spawnSync(process.execPath,[cli,selection,review],{cwd:root,encoding:'utf8',env:{...process.env,PATH:bin+':'+process.env.PATH,SCENARIO:scenario,MOCK_STATE:outer,MOCK_COMMIT:commit,MOCK_TREE:tree,MOCK_SHA:sha,MOCK_BYTES:bytes.toString()}});
  assert.ok(!existsSync(join(root,'apps'))&&!existsSync(join(root,'migration/transfer-receipt.json')));
  assert.ok(!readdirSync(review).some(x=>x.startsWith('.source-scan-')));
  assert.equal(execFileSync('git',['status','--porcelain'],{cwd:root,encoding:'utf8'}),'');
  if(scenario==='success'){
   assert.equal(result.status,0,result.stderr);
   const r=JSON.parse(readFileSync(report));assert.equal(r.status,'selected-current-content-scan-clean-not-authorized');
   assert.equal(r.selectionSha256,digest(readFileSync(selection)));assert.equal(r.records[0].sha256,digest(bytes));
   assert.ok(!readFileSync(join(outer,'calls'),'utf8').includes('repos/Rofikali/product-platform'));
  }else{
   assert.notEqual(result.status,0);
   if(scenario==='existing-report')assert.equal(readFileSync(report,'utf8'),'existing evidence');
   else assert.ok(!existsSync(report));
   assert.ok(!(result.stdout+result.stderr).includes('synthetic-sensitive-marker'));
   if(['drift','membership','size','scanner-version','excluded','unsafe-directory'].includes(scenario))assert.ok(!existsSync(join(outer,'calls'))||!readFileSync(join(outer,'calls'),'utf8').includes('/blobs/'));
  }
 }finally{rmSync(outer,{recursive:true,force:true});}
});
