import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {destination,verifySnapshot,digest} from './scoped-transfer-lib.mjs';
import {verifySourceTrees,fetchSnapshot} from './scoped-transfer-source.mjs';
import {verifyScannerVersion,scanSnapshot} from './scoped-transfer-scanner.mjs';
function main(){
 const m=JSON.parse(readFileSync(new URL('../migration/remaining-public-web-review.json',import.meta.url)));
 assert.equal(m.status,'review-only-not-authorized');assert.equal(m.schema,1);
 const s=m.products.find(x=>x.name===process.argv[2]);assert.ok(s&&['imgengine','design-platform'].includes(s.name));
 assert.equal(s.repo,'Rofikali/'+s.name);assert.equal(process.argv.length,3);
 assert.ok(s.records.length>50&&s.records.length<=200);
 const records=s.records.map(x=>({source:s.name,commit:s.commit,tree:s.tree,path:x.path,mode:x.mode,sha:x.sha,dest:destination(s.name,x.path)}));
 assert.equal(new Set(records.map(x=>x.dest.toLowerCase())).size,records.length);
 const work=mkdtempSync(join(tmpdir(),'remaining-web-review-')),stage=join(work,'snapshot');
 try{
  mkdirSync(stage,{mode:0o700});verifyScannerVersion();verifySourceTrees(records);
  for(let i=0;i<records.length;i++)assert.equal(records[i].expectedSize,s.records[i].size);
  fetchSnapshot(stage,records);verifySnapshot(stage,records);scanSnapshot(work,stage);verifySnapshot(stage,records);verifySourceTrees(records);
  console.log('WEB_SCAN '+JSON.stringify({source:s.name,commit:s.commit,tree:s.tree,files:records.length,bytes:records.reduce((n,r)=>n+r.size,0),inventorySha256:digest(Buffer.from(JSON.stringify(records))),scanner:'8.24.2',result:'clean-selected-current-bytes-not-authorized'}));
  const app=join(stage,s.cwd),env={PATH:process.env.PATH,HOME:work,TMPDIR:work,CI:'true',LANG:'C.UTF-8',DP_BUILD_PROFILE:'static',IMGENGINE_FREE_STATIC_BUILD:'1'};
  const run=(bin,args,timeout=180000)=>spawnSync(bin,args,{cwd:app,env,encoding:'utf8',timeout,maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']});
  assert.equal(process.version,'v'+s.node);assert.equal(run('pnpm',['--version']).stdout.trim(),s.pnpm);
  const lockDigest=digest(readFileSync(join(app,'pnpm-lock.yaml')));
  const audit=run('pnpm',['audit','--prod','--audit-level','low','--json']);
  assert.ok(!audit.error&&!audit.signal&&[0,1].includes(audit.status));
  const report=JSON.parse(audit.stdout),v=report.metadata?.vulnerabilities;
  assert.ok(v&&['low','moderate','high','critical'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0));
  const counts=Object.fromEntries(['low','moderate','high','critical'].map(k=>[k,v[k]]));
  const total=Object.values(counts).reduce((a,b)=>a+b,0)+(v.info??0);
  assert.equal(audit.status,total===0?0:1);
  console.log('WEB_AUDIT '+JSON.stringify({source:s.name,lockSha256:digest(readFileSync(join(app,'pnpm-lock.yaml'))),counts}));
  assert.equal(counts.high+counts.critical+counts.moderate,0,'release dependency threshold blocked');
  // Only explicit web tools, no lifecycle scripts and no deployment.
  const checked=(label,bin,args,timeout=180000)=>{
   const result=run(bin,args,timeout);console.log('WEB_CHECK '+JSON.stringify({source:s.name,label,exit:result.status,signal:result.signal}));
   assert.equal(result.status,0,'web diagnostic failed');assert.ok(!result.error&&!result.signal);
   return result.stdout;
  };
  checked('frozen-install','pnpm',['install','--frozen-lockfile','--ignore-scripts'],240000);
  const unit=checked('unit-tests','pnpm',['exec','vitest','run']);
  const countsLine=unit.split('\n').map(l=>l.replace(/\x1b\[[0-9;]*m/g,'')).find(l=>/^\s*Tests\s+\d+ passed/.test(l));
  if(countsLine)console.log('WEB_UNIT '+JSON.stringify({source:s.name,summary:countsLine.trim().slice(0,200)}));
  if(s.name==='imgengine'){
   checked('free-static-build','pnpm',['run','build:free-static'],300000);
   checked('free-static-verification','pnpm',['run','verify:free-static']);
  }else{
   checked('static-typecheck','pnpm',['exec','nuxt','typecheck'],240000);
   checked('static-build','pnpm',['exec','nuxt','generate'],300000);
  }
  assert.equal(digest(readFileSync(join(app,'pnpm-lock.yaml'))),lockDigest,'lock drift');
  console.log('WEB_DIAGNOSTIC_COMPLETE '+s.name+'; no publication or deployment');
 }finally{rmSync(work,{recursive:true,force:true});}
}
try{main();}catch(e){console.error('WEB_DIAGNOSTIC_STOP '+(['SCANNER_FINDING','SCANNER_UNAVAILABLE','SCANNER_VERSION_MISMATCH'].includes(e.message)?e.message:'verification-or-test-failure'));process.exitCode=1;}
