import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {applyHistoricalImgengineSecurityOverlay} from './product-workspace.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const registry='https://registry.npmjs.org';
const hash=(algorithm,b,encoding='hex')=>createHash(algorithm).update(b).digest(encoding);
const MAX_ARCHIVE=64*1024*1024,MAX_TOTAL=192*1024*1024;
const NOTICE_LIMIT=256*1024;
const expected=Object.freeze([
 '@emnapi/core@2.0.0-beta.2','@emnapi/runtime@2.0.0-beta.2','@emnapi/wasi-threads@2.2.0',
 '@napi-rs/wasm-runtime@1.2.6',
 ...['android-arm-eabi','android-arm64','darwin-arm64','darwin-x64','freebsd-x64','linux-arm-gnueabihf','linux-arm64-gnu','linux-arm64-musl','linux-ppc64-gnu','linux-s390x-gnu','linux-x64-gnu','linux-x64-musl','openharmony-arm64','wasm32-wasi','win32-arm64-msvc','win32-x64-msvc'].map(n=>'@rolldown/binding-'+n+'@1.2.19'),
 '@tybys/wasm-util@0.10.5','rolldown@1.2.19','semver@7.8.6','tslib@2.9.1','vite@8.3.7'
].sort());

export function addedOverlayPackages(original,effective){
 const parse=bytes=>{
   const section=bytes.toString('utf8').split('\npackages:\n')[1]?.split('\nsnapshots:\n')[0];
   assert.ok(section,'missing lock package section');
   const records=new Map();let key=null;
   for(const line of section.split('\n')){
     const h=/^  (?:'([^']+)'|([^ '\s][^:]*)):$/.exec(line);
     if(h){key=h[1]??h[2];assert.ok(!records.has(key),'duplicate package key');records.set(key,null);continue;}
     const m=/^    resolution: \{integrity: (sha512-[A-Za-z0-9+/]{86}==)\}$/.exec(line);
     if(m&&key){assert.equal(records.get(key),null);records.set(key,m[1]);}
   }
   return records;
 };
 const a=parse(original),b=parse(effective),keys=[...b.keys()].filter(k=>!a.has(k)).sort();
 assert.deepEqual(keys,expected,'lock delta requires explicit review');
 return keys.map(key=>{
   const pos=key.lastIndexOf('@'),name=key.slice(0,pos),version=key.slice(pos+1),integrity=b.get(key);
   assert.ok(integrity&&/^(?:@[a-z0-9-]+\/)?[a-z0-9-]+$/.test(name)&&/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/.test(version));
   return {name,version,integrity,inspectArchive:true};
 });
}
export function registryTarball(url){
 const u=new URL(url);
 assert.ok(u.origin===registry&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.endsWith('.tgz'),'unapproved archive URL');
 return u.href;
}
export function noticeMembers(list){
 const lines=list.split('\n').filter(Boolean);
 assert.ok(lines.length<=50000,'archive member limit');
 const notices=lines.filter(s=>/^package\/(?:license|licence|copying|notice|copyright)(?:[._-][A-Za-z0-9_.-]+)?$/i.test(s));
 assert.ok(notices.length<=32&&new Set(notices).size===notices.length,'ambiguous or excessive notices');
 assert.equal(lines.filter(s=>s==='package/package.json').length,1,'manifest member missing or duplicated');
 return notices.sort();
}
const license=m=>typeof m.license==='string'&&m.license.length<=256&&!/[\u0000-\u001f\u007f]/.test(m.license)?m.license:null;
export function checkRegistryMetadata(spec,metadata){
 assert.equal(metadata.name,spec.name);assert.equal(metadata.version,spec.version);assert.equal(metadata.dist?.integrity,spec.integrity,'registry integrity differs from pinned lock');
 return {tarball:registryTarball(metadata.dist.tarball),license:license(metadata)};
}
async function fetchBounded(url,limit){
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(60000),headers:{accept:'application/json, application/octet-stream'}});
 assert.equal(response.status,200,'evidence HTTP failure');
 const declared=response.headers.get('content-length');if(declared!==null)assert.ok(Number(declared)<=limit,'declared body too large');
 assert.ok(response.body,'registry body missing');
 const reader=response.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;assert.ok(size<=limit,'registry body too large');chunks.push(Buffer.from(value));}}
 finally{await reader.cancel().catch(()=>{});}
 return Buffer.concat(chunks);
}
function tar(archive,args,maxBuffer){
 const result=spawnSync('tar',[...args,'--file',archive],{encoding:null,timeout:30000,maxBuffer});
 if(result.error)throw result.error;assert.equal(result.status,0,'archive inspection failed');return result.stdout;
}
const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
// Fixed release references only. No URLs are derived from package metadata.
const sourceFiles=Object.freeze([
  {
    "repo": "napi-rs/napi-rs",
    "commit": "4fff029f67693d08be0ff16818eb9ead2637a99e",
    "path": "wasm-runtime/package.json",
    "sha256": "d6f1c4646138b02b4127e6990b3bb9a71db177e5144937fc8094da3c93ba545c"
  },
  {
    "repo": "napi-rs/napi-rs",
    "commit": "4fff029f67693d08be0ff16818eb9ead2637a99e",
    "path": "LICENSE",
    "sha256": "3f1ce66533302df3a32edbfdfc0b78f0dd34659e4c1f5817162e5ea3c2297215"
  },
  {
    "repo": "rolldown/rolldown",
    "commit": "b9c75ddc8bd50f2c1a4c7be0b548bdab5cba85ab",
    "path": "packages/rolldown/package.json",
    "sha256": "5ddde2429ead92121f3a6297b41bf3b600acc19bde341a0fd381ac54dc258194"
  },
  {
    "repo": "rolldown/rolldown",
    "commit": "b9c75ddc8bd50f2c1a4c7be0b548bdab5cba85ab",
    "path": "LICENSE",
    "sha256": "23ecfff35a5a2e80d92142f75228912c3b1abc4b5a8337a821ff4397e2f9f734"
  },
  {
    "repo": "rolldown/rolldown",
    "commit": "b9c75ddc8bd50f2c1a4c7be0b548bdab5cba85ab",
    "path": "THIRD-PARTY-LICENSE",
    "sha256": "a877291d800ed43692f3f9ae09d8e01cc6f7293ad39d43896059c188ffbb8b7c"
  }
]);
export function sourceIdentity(name,version,gitHead){
 const napi=name==='@napi-rs/wasm-runtime';
 const binding=name.startsWith('@rolldown/binding-');
 if(!napi&&!binding)return null;
 assert.ok(expected.includes(name+'@'+version),'unexpected source package');
 const repo=napi?'napi-rs/napi-rs':'rolldown/rolldown';
 const commit=sourceFiles.find(s=>s.repo===repo).commit;
 const head=typeof gitHead==='string'&&/^[a-f0-9]{40}$/.test(gitHead)?gitHead:null;
 return {repo,commit,registryGitHead:head,comparison:head===null?'unavailable':head===commit?'matches':'differs'};
}
export function verifySourceFile(index,bytes){
 assert.ok(Number.isInteger(index)&&index>=0&&index<sourceFiles.length,'invalid source index');
 const source=sourceFiles[index];
 assert.equal(hash('sha256',bytes),source.sha256,'upstream bytes differ from reviewed revision');
 const text=decode(bytes);
 if(!source.path.endsWith('package.json'))return {...source,text};
 const manifest=JSON.parse(text);
 const napi=source.repo==='napi-rs/napi-rs';
 assert.equal(manifest.name,napi?'@napi-rs/wasm-runtime':'rolldown');
 assert.equal(manifest.version,napi?'1.2.6':'1.2.19');
 assert.equal(manifest.license,'MIT');
 if(!napi){
   assert.equal(manifest.napi.packageName,'@rolldown/binding');
   assert.ok(manifest.napi.targets.includes('x86_64-unknown-linux-gnu'));
   assert.ok(manifest.napi.targets.includes('wasm32-wasip1-threads'));
 }
 return {...source,name:manifest.name,version:manifest.version,declaredLicense:manifest.license};
}
async function upstreamNotices(){
 const files=[];
 for(const [index,s] of sourceFiles.entries()){
   const bytes=await fetchBounded('https://raw.githubusercontent.com/'+s.repo+'/'+s.commit+'/'+s.path,NOTICE_LIMIT);
   files.push(verifySourceFile(index,bytes));
 }
 return files;
}
async function inspect(output){
 const original=readFileSync(join(root,'migration/original-workspace/apps/imgengine-free/pnpm-lock.yaml'));
 const effective=applyHistoricalImgengineSecurityOverlay(original),specs=addedOverlayPackages(original,effective);
 const work=mkdtempSync(join(tmpdir(),'imgengine-overlay-notice-')),records=[];let total=0;
 try{
   for(const spec of specs){
     const meta=JSON.parse(decode(await fetchBounded(registry+'/'+encodeURIComponent(spec.name)+'/'+encodeURIComponent(spec.version),2*1024*1024)));
     const verified=checkRegistryMetadata(spec,meta),record={...spec,registryLicense:verified.license,upstream:sourceIdentity(spec.name,spec.version,meta.gitHead),archiveStatus:'pending',archiveLicense:null,archiveSha256:null,notices:[]};
     {
       const bytes=await fetchBounded(verified.tarball,Math.min(MAX_ARCHIVE,MAX_TOTAL-total));total+=bytes.length;assert.ok(total<=MAX_TOTAL);
       assert.equal('sha512-'+hash('sha512',bytes,'base64'),spec.integrity,'archive integrity mismatch');
       const archive=join(work,'package.tgz');writeFileSync(archive,bytes,{flag:'wx'});
       try{
         const members=noticeMembers(decode(tar(archive,['--list','--gzip','--quoting-style=escape'],4*1024*1024)));
         // GNU tar options precede the exact member; never unpack the archive.
         const member=name=>{
           const result=spawnSync('tar',['--extract','--to-stdout','--gzip','--file',archive,'--',name],{encoding:null,timeout:30000,maxBuffer:NOTICE_LIMIT});
           if(result.error)throw result.error;assert.equal(result.status,0,'notice/member extraction failed');return result.stdout;
         };
         const manifest=JSON.parse(decode(member('package/package.json')));
         assert.equal(manifest.name,spec.name);assert.equal(manifest.version,spec.version);
         record.archiveLicense=license(manifest);assert.equal(record.archiveLicense,record.registryLicense,'registry/archive license differs');
         record.archiveSha256=hash('sha256',bytes);record.archiveStatus='integrity-verified';
         record.notices=members.map(path=>{const data=member(path);assert.ok(data.length>0&&data.length<=NOTICE_LIMIT,'empty or excessive notice');return {path,sha256:hash('sha256',data),text:decode(data)};});
       }finally{rmSync(archive,{force:true});}
     }
     records.push(record);
   }
   assert.equal(records.length,25);
   assert.ok(records.every(x=>x.archiveStatus==='integrity-verified'));
   const upstream=await upstreamNotices();
   const sourceComparison=Object.fromEntries(['matches','differs','unavailable'].map(key=>[key,records.filter(r=>r.upstream?.comparison===key).length]));
   assert.equal(Object.values(sourceComparison).reduce((a,b)=>a+b,0),17);
   const packet={schema:2,upstream,sourceComparison,status:'review-leads-not-redistribution-clearance',lockSha256:hash('sha256',effective),packages:records,archiveBytes:total,publicationAuthorized:false,limitations:['Release notices are independent leads. Registry commit metadata may differ or be missing. Source files do not replace absent archive notices or prove binary composition.','Conventional root notice discovery is not a full bundled-code attribution or legal review.','Missing or nonstandard declarations remain review leads.']};
   const data=JSON.stringify(packet,null,2)+'\n';assert.ok(Buffer.byteLength(data)<=4*1024*1024,'notice evidence limit');writeFileSync(output,data,{flag:'wx'});
   console.log('IMGENGINE_OVERLAY_NOTICE_EVIDENCE '+JSON.stringify({upstreamFiles:upstream.length,sourceComparison,archiveBytes:total,packages:records.length,archives:records.filter(x=>x.archiveStatus==='integrity-verified').length,missingLicense:records.filter(x=>!x.registryLicense).map(x=>x.name),missingRootNotices:records.filter(x=>x.archiveStatus==='integrity-verified'&&!x.notices.length).map(x=>x.name),packetSha256:hash('sha256',data),publicationAuthorized:false}));
 }finally{rmSync(work,{recursive:true,force:true});}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 assert.equal(process.argv.length,3,'usage: imgengine-overlay-notice-evidence.mjs OUTPUT.json');await inspect(process.argv[2]);
}
