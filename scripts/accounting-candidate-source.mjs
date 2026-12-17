import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {lstatSync,readFileSync,mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gitBlobId,digest} from './scoped-transfer-lib.mjs';
import {verifyScannerVersion,scanSnapshot,SCANNER_VERSION} from './scoped-transfer-scanner.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export const candidatePrefix='apps/accounting-platform/';
export const candidatePaths=Object.freeze(['AGENTS.md','README.md','app/app.vue','app/PracticeWorkspace.vue','app/BankReviewPanel.vue','app/accounting.css','config/asrlm-basic.json','config/cash-book.json','config/bank-adapter.json','nuxt.config.ts','package.json','src/config.ts','src/core.ts','src/document-image.ts','src/offline-worker.mjs','src/pdf.ts','tests/core.test.ts','tsconfig.json'].map(p=>candidatePrefix+p).sort());
export const isAccountingPath=p=>typeof p==='string'&&p.startsWith(candidatePrefix);
export function splitAccountingIndex(raw){
 const old=[],candidate=[];
 for(const line of raw.split('\0').filter(Boolean)){
  const path=line.slice(line.indexOf('\t')+1);
  (isAccountingPath(path)?candidate:old).push(line);
 }
 return {legacy:old.length?old.join('\0')+'\0':'',candidate};
}
export function verifyAccountingPaths(paths){
 assert.ok(Array.isArray(paths));
 if(paths.length)assert.deepEqual([...paths].sort(),candidatePaths,'unreviewed or incomplete accounting candidate paths');
 return paths;
}
export function readAccountingIndex(base,lines){
 const seen=new Set(),rows=[];
 for(const line of lines){
  const m=/^100644 ([a-f0-9]{40}) 0\t(.+)$/.exec(line);
  assert.ok(m&&candidatePaths.includes(m[2])&&!seen.has(m[2]),'unreviewed accounting source entry');
  const [_,sha,path]=m;seen.add(path);
  let cursor=base;const parts=path.split('/');
  for(const [i,part] of parts.entries()){
   cursor=join(cursor,part);const st=lstatSync(cursor);
   assert.ok(!st.isSymbolicLink()&&(i===parts.length-1?st.isFile()&&st.size<=256*1024:st.isDirectory()),'unsafe accounting source entry');
  }
  const content=readFileSync(cursor);
  assert.equal(gitBlobId(content),sha,'accounting source byte drift');
  assert.equal(Boolean(lstatSync(cursor).mode&0o111),false,'accounting mode drift');
  assert.deepEqual(Buffer.from(content.toString('utf8')),content,'accounting source must be UTF-8');
  rows.push({path,sha,size:content.length,sha256:digest(content),content});
 }
 verifyAccountingPaths([...seen]);
 assert.ok(rows.reduce((n,r)=>n+r.size,0)<=1024*1024,'accounting source budget');
 return rows.sort((a,b)=>a.path<b.path?-1:1);
}
export function readAccountingCandidate(base=root){
 const env={...process.env,GIT_NO_REPLACE_OBJECTS:'1',GIT_NO_LAZY_FETCH:'1',GIT_OPTIONAL_LOCKS:'0'};
 for(const k of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE','GIT_CONFIG_COUNT','GIT_CONFIG_PARAMETERS'])delete env[k];
 const git=args=>execFileSync('git',['--no-replace-objects',...args],{cwd:base,env,encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe']});
 assert.equal(git(['ls-files','--others','--exclude-standard','-z','--',candidatePrefix]),'','untracked accounting source');
 return readAccountingIndex(base,splitAccountingIndex(git(['ls-files','--stage','-z','--','apps'])).candidate);
}
const summary=rows=>({files:rows.length,bytes:rows.reduce((n,r)=>n+r.size,0),inventorySha256:digest(Buffer.from(JSON.stringify(rows.map(({content,...r})=>r))))});
export function scanAccountingCandidate(base=root,scanner={verify:verifyScannerVersion,scan:scanSnapshot}){
 const rows=readAccountingCandidate(base);assert.equal(rows.length,candidatePaths.length);
 const before=summary(rows),temp=mkdtempSync(join(tmpdir(),'pp-accounting-scan-'));
 try{
  const stage=join(temp,'snapshot');mkdirSync(stage);
  for(const row of rows){const out=join(stage,row.path);mkdirSync(dirname(out),{recursive:true});writeFileSync(out,row.content,{flag:'wx'});}
  scanner.verify();scanner.scan(temp,stage);
  for(const row of rows)assert.equal(digest(readFileSync(join(stage,row.path))),row.sha256);
  assert.deepEqual(summary(readAccountingCandidate(base)),before);
  return {...before,scanner:SCANNER_VERSION,publicationAuthorized:false};
 }finally{rmSync(temp,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--scan');
 const rows=readAccountingCandidate();assert.equal(rows.length,candidatePaths.length);
 console.log('ACCOUNTING_CANDIDATE_SOURCE_PASS '+JSON.stringify(args.length?scanAccountingCandidate():{...summary(rows),publicationAuthorized:false}));
}
