import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {verifyScannerVersion,scanSnapshot} from './scoped-transfer-scanner.mjs';
verifyScannerVersion();
const root=mkdtempSync(join(tmpdir(),'real-scanner-acceptance-'));
try{
 const fixture=(name,content,extra={})=>{
  const work=join(root,name),stage=join(work,'snapshot');
  mkdirSync(stage,{recursive:true});
  writeFileSync(join(stage,'sample.txt'),content);
  for(const [path,value] of Object.entries(extra))writeFileSync(join(stage,path),value);
  return ()=>scanSnapshot(work,stage);
 };
 // Random, deliberately fabricated GitHub-shaped marker; never a real credential.
 // Do not print it or persist the scanner output.
 const marker=['gh','p','_'].join('')+randomBytes(18).toString('hex');
 fixture('clean','ordinary sample text\n')();
 console.log('PASS: real scanner accepts clean sample');
 const reject=scan=>assert.throws(scan,e=>e.message==='SCANNER_REJECTED_OR_UNAVAILABLE');
 reject(fixture('positive','token = '+marker+'\n'));
 console.log('PASS: real scanner rejects fabricated credential marker');
 reject(fixture('inline','token = '+marker+' # gitleaks:allow\n'));
 console.log('PASS: inline allow comment cannot suppress finding');
 const old=process.env.GITLEAKS_CONFIG;
 const hostile=join(root,'permissive.toml');writeFileSync(hostile,'title = "empty rules"\n');
 process.env.GITLEAKS_CONFIG=hostile;
 try{
  reject(fixture('config','token = '+marker+'\n',{'.gitleaks.toml':'title = "empty rules"\n','.gitleaksignore':'sample.txt:github-pat:1\n'}));
  console.log('PASS: inherited and snapshot-local scanner configuration cannot suppress finding');
 }finally{if(old===undefined)delete process.env.GITLEAKS_CONFIG;else process.env.GITLEAKS_CONFIG=old;}
 const large='ordinary text\n'.repeat(100000)+'token = '+marker+'\n';
 reject(fixture('large',large));
 console.log('PASS: real scanner detects marker beyond one MiB of file data');
}finally{rmSync(root,{recursive:true,force:true});}
