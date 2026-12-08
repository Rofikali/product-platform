import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {destination,verifySnapshot,digest} from './scoped-transfer-lib.mjs';
import {verifySourceTrees,fetchSnapshot} from './scoped-transfer-source.mjs';
import {verifyScannerVersion,scanSnapshot} from './scoped-transfer-scanner.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
function main(){
 const c=read('migration/scope/language-writing-closure.json'),inv=read('migration/scope/language-platform.json');
 assert.equal(c.source,'language-platform');assert.equal(inv.name,c.source);
 assert.equal(c.commit,inv.commit);assert.equal(c.tree,inv.tree);
 assert.equal(c.records.length,48);
 const known=new Map(inv.entries.map(x=>[x[0],x]));
 const records=c.records.map(x=>{
  const e=known.get(x.path);assert.ok(e&&e[1]===x.mode&&e[2]===x.blob&&e[3]===x.classification);
  assert.ok(e[3]==='candidate:web'||e[3]==='hold:build-and-test-reconciliation');
  assert.ok(['100644','100755'].includes(x.mode));
  return {source:c.source,commit:c.commit,tree:c.tree,path:x.path,mode:x.mode,sha:x.blob,dest:destination(c.source,x.path)};
 }).sort((a,b)=>a.dest<b.dest?-1:a.dest>b.dest?1:0);
 assert.equal(new Set(records.map(x=>x.dest.toLowerCase())).size,48);
 const work=mkdtempSync(join(tmpdir(),'public-language-diagnostic-')),stage=join(work,'snapshot');
 try{
  mkdirSync(stage,{mode:0o700});verifyScannerVersion();verifySourceTrees(records);fetchSnapshot(stage,records);verifySnapshot(stage,records);
  scanSnapshot(work,stage);verifySnapshot(stage,records);verifySourceTrees(records);
  console.log('LANGUAGE_SCAN '+JSON.stringify({source:c.commit,tree:c.tree,files:records.length,bytes:records.reduce((n,r)=>n+r.size,0),inventorySha256:digest(Buffer.from(JSON.stringify(records))),scanner:'8.24.2',result:'clean-selected-current-bytes-not-authorized'}));
  const app=join(stage,'language-platform');
  const tests=c.records.filter(x=>x.role==='test'&&x.decision==='retain').map(x=>x.path);
  assert.equal(tests.length,16);
  // Never supply GitHub credentials or the runner environment to source tests.
  // These are existing public, owner-controlled tests, not arbitrary PR input.
  const env={PATH:process.env.PATH,HOME:work,TMPDIR:work,CI:'true',LANG:'C.UTF-8'};
  const run=(args,label)=>{
   const result=spawnSync(process.execPath,args,{cwd:app,env,encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe']});
   const summary={label,exit:result.status,signal:result.signal};
   if(label==='writing-unit-tests'){
    const parse=k=>Number(result.stdout?.match(new RegExp('^# '+k+' (\\d+)$','m'))?.[1]??-1);
    Object.assign(summary,{tests:parse('tests'),pass:parse('pass'),fail:parse('fail')});
    console.log('LANGUAGE_TEST '+JSON.stringify(summary));
    assert.ok(summary.tests>0&&summary.tests===summary.pass&&summary.fail===0);
   }else console.log('LANGUAGE_TEST '+JSON.stringify(summary));
   assert.equal(result.status,0,'selected source diagnostic failed; inspect privately');
  };
  run(['--test','--test-reporter=tap',...tests],'writing-unit-tests');
  run(['infra/http-smoke.mjs'],'local-http-smoke');
  verifySnapshot(stage,records);
  console.log('Read-only actual selected-source scan and bounded test subset passed; no source, artifacts, findings, or approval published.');
 }finally{rmSync(work,{recursive:true,force:true});}
}
try{main();}catch(e){console.error('LANGUAGE_DIAGNOSTIC_STOP '+(['SCANNER_FINDING','SCANNER_UNAVAILABLE','SCANNER_VERSION_MISMATCH'].includes(e.message)?e.message:'verification-or-test-failure'));process.exitCode=1;}
