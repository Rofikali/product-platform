import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {lstatSync,readFileSync,mkdirSync,writeFileSync,readdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gitBlobId,digest} from './scoped-transfer-lib.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export const historicalAnchor='6bd6c0b50d96fccd258d5ec602ec7f49cfb4bf86';
export const historicalTree='6c5846f6c7168319726c4b1fd9a2755e4ca1cb03';
const archive='migration/original-workspace/';
const receipts=Object.freeze({
 'language-platform':{path:'migration/public-language-baseline.json',blob:'5406600c19f00595a4b774491884ced96ccf2ded',source:'Rofikali/language-platform',commit:'2f99f2bbbb708a2d116ca03bc0779addc294e037',count:43,prefix:''},
 'design-platform':{path:'migration/public-design-baseline.json',blob:'070a27d406416a1a7a60dd9acbc7ccc8b6a1583c',source:'Rofikali/design-platform',commit:'07100cae537fd5aba05580dd128c44d9f22920e4',count:84,prefix:''},
 'imgengine-free':{path:'migration/public-imgengine-free-baseline.json',blob:'ae9a3b66312cba54145641b6e7a5f5dcac87d72f',source:'Rofikali/imgengine',commit:'37161cdbf0c1fa85ad16ce9dda28b6965c4b2d9a',count:134,prefix:'imgengine-saas/frontend/'}
});
const metadata=Object.freeze({...Object.fromEntries(Object.values(receipts).map(r=>[r.path,r.blob])),'migration/scope/language-writing-closure.json':'8b0b9f9a150c9d1a893ac646f8abd8a81fdc6e2f','migration/sources.tsv':'18fdce7f5d387a7585ea3703f636a1a1606b3a97'});
const sha=/^[a-f0-9]{40}$/;
function safe(p){return typeof p==='string'&&p.length<=512&&/^[A-Za-z0-9_.\/-]+$/.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');}
function git(base,args,maxBuffer=4*1024*1024){
 const env={...process.env,GIT_NO_REPLACE_OBJECTS:'1',GIT_NO_LAZY_FETCH:'1',GIT_OPTIONAL_LOCKS:'0'};
 // Do not allow environment-selected alternate repository/index/object database.
 for(const k of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE','GIT_CONFIG_COUNT','GIT_CONFIG_PARAMETERS'])delete env[k];
 return execFileSync('git',['--no-replace-objects',...args],{cwd:base,env,timeout:30000,maxBuffer,stdio:['ignore','pipe','pipe']});
}
function readMetadata(base,p){
 assert.ok(safe(p));let current=base;const parts=p.split('/');
 for(const [i,part] of parts.entries()){current=join(current,part);const s=lstatSync(current);assert.ok(!s.isSymbolicLink()&&(i===parts.length-1?s.isFile()&&s.size<=1024*1024:s.isDirectory()),'unsafe historical metadata path');}
 return readFileSync(current);
}
export function parseHistoricalTree(raw){
 const map=new Map();
 for(const line of raw.split('\0').filter(Boolean)){
  const m=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line);
  assert.ok(m&&safe(m[3])&&!map.has(m[3]),'unsafe historical tree entry');map.set(m[3],{mode:m[1],sha:m[2]});
 }
 return map;
}
export function selectHistoricalEntry(index,path,record){
 assert.ok(safe(path)&&path.startsWith('apps/'));assert.ok(sha.test(record.sha)&&['100644','100755'].includes(record.mode));
 const archived=archive+path,stored=index.has(archived)?archived:path;
 assert.deepEqual(index.get(stored),{mode:record.mode,sha:record.sha},'historical blob or mode mismatch: '+path);
 return stored;
}
export function validateHistoricalBytes(bytes,record){
 assert.ok(Number.isSafeInteger(record.size)&&record.size>=0&&record.size<=1024*1024);
 assert.equal(bytes.length,record.size,'historical size mismatch');assert.equal(gitBlobId(bytes),record.sha,'historical byte identity mismatch');
}
export function verifyHistoricalSnapshot(base=root){
 assert.equal(git(base,['rev-parse','--verify',historicalAnchor+'^{commit}']).toString().trim(),historicalAnchor);
 assert.equal(git(base,['rev-parse','--verify',historicalAnchor+'^{tree}']).toString().trim(),historicalTree);
 const index=parseHistoricalTree(git(base,['ls-tree','-r','-z',historicalAnchor,'--','apps','migration/original-workspace',...Object.keys(metadata)]).toString('utf8'));
 assert.equal([...index.keys()].filter(p=>p.startsWith('apps/')).length,259);
 assert.equal([...index.keys()].filter(p=>p.startsWith(archive)).length,13);
 const blob=id=>{assert.ok(sha.test(id));const b=git(base,['cat-file','blob',id],1024*1024+1);assert.equal(gitBlobId(b),id);return b;};
 const historical={};
 for(const [p,id] of Object.entries(metadata)){
  assert.deepEqual(index.get(p),{mode:'100644',sha:id});
  const b=blob(id);assert.deepEqual(readMetadata(base,p),b,'historical receipt or source metadata drift: '+p);historical[p]=b;
 }
 const products={},records={};
 for(const [id,spec] of Object.entries(receipts)){
  const receipt=JSON.parse(historical[spec.path]);
  assert.equal(receipt.schema,1);assert.equal(receipt.source,spec.source);assert.equal(receipt.commit,spec.commit);assert.equal(receipt.records.length,spec.count);
  const seen=new Set(),rows=[],scan=[];
  for(const r of receipt.records){
   assert.ok(typeof r.path==='string'&&r.path.startsWith(spec.prefix));
   const relative=r.path.slice(spec.prefix.length);assert.ok(safe(relative)&&!seen.has(relative));seen.add(relative);
   const path='apps/'+id+'/'+relative,stored=selectHistoricalEntry(index,path,r),bytes=blob(r.sha);
   validateHistoricalBytes(bytes,r);
   rows.push({path,relative,mode:r.mode,sha:r.sha,size:r.size,stored,bytes});
   if(id!=='language-platform'){
    let scanned=bytes,scannedSha=r.sha;
    if(id==='imgengine-free'&&r.path===receipt.countAdaptation.path){
     scanned=Buffer.from(bytes.toString('utf8').replace('all 180 invocations','all 124 invocations').replace('assert.equal(calls.length, 180)','assert.equal(calls.length, 124)'));
     scannedSha=gitBlobId(scanned);assert.equal(scannedSha,receipt.countAdaptation.originalBlob);assert.equal(scanned.length,r.size);
    }
    if(id==='imgengine-free'&&r.path===receipt.adaptation.path)assert.equal(digest(bytes),receipt.adaptation.sha256);
    scan.push({source:id==='imgengine-free'?'imgengine':id,commit:receipt.commit,tree:receipt.tree,path:r.path,mode:r.mode,sha:scannedSha,dest:id+'/'+relative,expectedSize:scanned.length,size:scanned.length,sha256:digest(scanned)});
   }
  }
  if(id==='language-platform'){
   const c=JSON.parse(historical['migration/scope/language-writing-closure.json']);
   assert.equal(c.commit,receipt.commit);assert.equal(c.tree,receipt.tree);
   const expected=c.records.filter(x=>x.role==='public-asset'||x.role==='rights-notice'||x.role==='test'&&x.decision==='retain'||x.role==='tooling'&&['retain','inspect-runtime'].includes(x.decision)).map(x=>({path:x.path,mode:x.mode,sha:x.blob})).sort((a,b)=>a.path<b.path?-1:1);
   assert.deepEqual(receipt.records.map(({size,...r})=>r),expected);
  }else assert.equal(digest(Buffer.from(JSON.stringify(scan))),receipt.scan.inventorySha256,'historical scan inventory mismatch');
  records[id]=rows;products[id]={source:receipt.source,commit:receipt.commit,records:rows.length,bytes:rows.reduce((n,r)=>n+r.size,0),inventorySha256:digest(Buffer.from(JSON.stringify(rows.map(({path,mode,sha,size})=>({path,mode,sha,size}))))),scanInventorySha256:receipt.scan.inventorySha256,scanInventoryRecomputed:id!=='language-platform'};
 }
 assert.equal(Object.values(products).reduce((n,p)=>n+p.records,0),261);
 return {records,summary:{schema:1,status:'historical-source-recovery-not-current-release-approval',anchor:historicalAnchor,tree:historicalTree,publicationAuthorized:false,products}};
}
// Caller supplies a newly created owned empty destination; no overwrite.
export function recoverHistoricalProduct(records,id,dest){
 assert.ok(Object.hasOwn(receipts,id));const rows=records[id];assert.equal(rows.length,receipts[id].count);
 const s=lstatSync(dest);assert.ok(s.isDirectory()&&!s.isSymbolicLink());assert.deepEqual(readdirSync(dest),[],'historical recovery destination must be empty');
 for(const r of rows){
  assert.ok(safe(r.relative)&&r.path==='apps/'+id+'/'+r.relative);
  validateHistoricalBytes(r.bytes,r);
  const parts=r.relative.split('/');let folder=dest;
  for(const part of parts.slice(0,-1)){
   folder=join(folder,part);try{mkdirSync(folder);}catch(e){if(e.code!=='EEXIST')throw e;}
   const st=lstatSync(folder);assert.ok(st.isDirectory()&&!st.isSymbolicLink(),'unsafe recovery directory');
  }
  writeFileSync(join(dest,r.relative),r.bytes,{flag:'wx',mode:r.mode==='100755'?0o755:0o644});
 }
}
export function stageHistoricalProduct(base,id,dest){
 assert.ok(Object.hasOwn(receipts,id),'unknown historical product');
 const verified=verifyHistoricalSnapshot(base);
 mkdirSync(dest,{recursive:true,mode:0o700});
 recoverHistoricalProduct(verified.records,id,dest);
 return {anchor:verified.summary.anchor,product:id,...verified.summary.products[id]};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);
 if(args.length===0)console.log('HISTORICAL_SOURCE_PASS '+JSON.stringify(verifyHistoricalSnapshot().summary));
 else{assert.equal(args.length,3);assert.equal(args[0],'stage');assert.ok(args[2].startsWith('/'),'explicit absolute historical destination required');console.log('HISTORICAL_PRODUCT_STAGED '+JSON.stringify(stageHistoricalProduct(root,args[1],args[2])));}
}
