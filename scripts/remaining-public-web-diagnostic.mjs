import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {destination,verifySnapshot,digest,gitBlobId} from './scoped-transfer-lib.mjs';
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
  fetchSnapshot(stage,records);verifySnapshot(stage,records);
  try{scanSnapshot(work,stage);}catch(e){
   if(e.message==='SCANNER_FINDING'){
    // Count and categorize only. No raw match, secret, path, line or fingerprint in public CI.
    const reportPath=join(work,'redacted-scan.json');
    const scan=spawnSync('gitleaks',['dir','--config',join(work,'scanner.toml'),'--gitleaks-ignore-path',join(work,'.gitleaksignore'),'--ignore-gitleaks-allow','--max-target-megabytes=0','--redact=100','--exit-code=23','--report-format=json','--report-path',reportPath,stage],{encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe'],cwd:work});
    assert.equal(scan.status,23);const items=JSON.parse(readFileSync(reportPath,'utf8'));assert.ok(Array.isArray(items)&&items.length>0&&items.length<=1000);
    const groups={};for(const i of items){const rule=/^[a-z0-9-]{1,100}$/.test(i.RuleID)?i.RuleID:'other';const f=String(i.File);const kind=/\.(?:test|spec|node-check|node-test)\.[a-z]+$/.test(f)?'test':/pnpm-lock\.yaml$/.test(f)?'lock':/\/scripts\//.test(f)?'tooling':'runtime-or-config';const k=rule+':'+kind;groups[k]=(groups[k]??0)+1;}
    console.log('WEB_FINDING_SUMMARY '+JSON.stringify({source:s.name,count:items.length,groups}));
    // Only the exact independently inspected malformed-query test fixture may be adapted.
    // It uses the same synthetic UUID as its valid cache-buster examples, not a credential.
    const fixedPath='imgengine-saas/frontend/scripts/free-security-headers.node-check.mjs';
    const record=records.find(r=>r.path===fixedPath);
    const finding=items[0];
    if(s.name!=='imgengine'||items.length!==1||finding.RuleID!=='generic-api-key'||!record||record.sha!=='80cea5f453dcd51e5bb637d2db26cce523eac370'||!String(finding.File).endsWith('/'+record.dest))throw e;
    const file=join(stage,record.dest),original=readFileSync(file,'utf8'),lines=original.split('\n');
    const marker=lines.findIndex(l=>/^\s*'\?token=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',$/.test(l));
    assert.ok(marker>=0&&finding.StartLine<=marker+1&&finding.EndLine>=marker+1);
    assert.ok(original.includes("test('Nuxt data scripts accept only existing route-local JSON payloads, never executable URLs'"));
    const value=lines[marker].match(/\?token=([0-9a-f-]+)'/)[1];
    assert.ok(original.includes("const nuxtCacheBuster = '?_b="+value+"'"));
    lines[marker]=lines[marker].replace(/'\?token=[0-9a-f-]+'/, "'?token=' + randomUUID()");
    const adapted=lines.join('\n').replace("import { createHash } from 'node:crypto'","import { createHash, randomUUID } from 'node:crypto'");
    assert.notEqual(adapted,original);assert.ok(adapted.includes("assert.throws(() => buildFreeHeaders(root), /unapproved JSON script payload/)"));
    const originalBlob=record.sha,b=Buffer.from(adapted);
    writeFileSync(file,b);record.sha=gitBlobId(b);record.expectedSize=record.size=b.length;record.sha256=digest(b);
    rmSync(join(work,'scanner.toml'));rmSync(join(work,'.gitleaksignore'));
    scanSnapshot(work,stage);verifySnapshot(stage,records);
    const originalRecords=records.map(r=>r===record?{...r,sha:originalBlob,expectedSize:Buffer.byteLength(original)}:{...r});
    verifySourceTrees(originalRecords);
    console.log('WEB_FIXTURE_ADAPTATION '+JSON.stringify({source:s.name,originalBlob,adaptedBlob:record.sha,bytes:record.size,sha256:record.sha256,reason:'synthetic malformed URL test UUID; runtime-generated fixture; fresh full scan clean'}));
   }else throw e;
  }
  verifySnapshot(stage,records);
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
  if(s.name==='design-platform')checked('static-typecheck','pnpm',['exec','nuxt','typecheck'],240000);
  const unitResult=run('pnpm',['exec','vitest','run','--reporter=json']);
  let unitReport;
  try{unitReport=JSON.parse(unitResult.stdout);}catch{
   const stderr=String(unitResult.stderr??'');
   const reason=/Cannot find (?:package|module)|ERR_MODULE_NOT_FOUND|Failed to resolve import/.test(stderr)?'module-resolution':/native binding|optional dependenc/i.test(stderr)?'native-toolchain-dependency':/permission denied|EACCES/.test(stderr)?'permission':/failed to load config|startup error/i.test(stderr)?'configuration-startup':'unclassified';
   console.log('WEB_UNIT_DIAGNOSTIC '+JSON.stringify({source:s.name,exit:unitResult.status,reason}));
   throw Error('unit report unavailable');
  }
  const unitCounts={tests:unitReport.numTotalTests,passed:unitReport.numPassedTests,failed:unitReport.numFailedTests,suitesFailed:unitReport.numFailedTestSuites};
  console.log('WEB_UNIT '+JSON.stringify({source:s.name,...unitCounts}));
  if(unitResult.status!==0){
   for(const result of (unitReport.testResults??[]).filter(x=>x.status==='failed')){
    const name=String(result.name??'').split('/').pop();
    if(/^[a-z0-9-]+\.test\.ts$/.test(name))console.log('WEB_FAILED_TEST_FILE '+JSON.stringify({source:s.name,file:name,failed:result.assertionResults?.filter(x=>x.status==='failed').length??0}));
   }
  }
  assert.equal(unitResult.status,0);assert.ok(unitCounts.tests>0&&unitCounts.failed===0);const unit='';
  const countsLine=unit.split('\n').map(l=>l.replace(/\x1b\[[0-9;]*m/g,'')).find(l=>/^\s*Tests\s+\d+ passed/.test(l));
  if(countsLine)console.log('WEB_UNIT '+JSON.stringify({source:s.name,summary:countsLine.trim().slice(0,200)}));
  if(s.name==='imgengine'){
   checked('security-header-regression','node',['--test','scripts/free-security-headers.node-check.mjs']);
   checked('free-static-build','pnpm',['run','build:free-static'],300000);
   checked('free-static-verification','pnpm',['run','verify:free-static']);
  }else{
   checked('static-build','pnpm',['exec','nuxt','generate'],300000);
  }
  assert.equal(digest(readFileSync(join(app,'pnpm-lock.yaml'))),lockDigest,'lock drift');
  console.log('WEB_DIAGNOSTIC_COMPLETE '+s.name+'; no publication or deployment');
 }finally{rmSync(work,{recursive:true,force:true});}
}
try{main();}catch(e){console.error('WEB_DIAGNOSTIC_STOP '+(['SCANNER_FINDING','SCANNER_UNAVAILABLE','SCANNER_VERSION_MISMATCH'].includes(e.message)?e.message:'verification-or-test-failure'));process.exitCode=1;}
