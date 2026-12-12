import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {lstatSync,readFileSync,mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest,gitBlobId} from './scoped-transfer-lib.mjs';
import {verifyScannerVersion,scanSnapshot,SCANNER_VERSION} from './scoped-transfer-scanner.mjs';
import {splitAccountingIndex,readAccountingIndex} from './accounting-candidate-source.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export const appIds=Object.freeze(['design-platform','imgengine-free','language-platform']);
export const currentReference='70a8077949e85264eb00c31b2483c93d1a5f4f54';
const maxFile=1024*1024,maxFiles=4096,maxBytes=64*1024*1024;
const roots={
 'design-platform':new Set(['fixtures','web']),
 'imgengine-free':new Set(['assets','components','composables','free-static','pages','public','scripts','tests','types','utils','workers']),
 'language-platform':new Set(['infra','public','tests'])
};
const top={
 'design-platform':new Set(),
 'imgengine-free':new Set(['.gitignore','app.vue','nuxt.config.ts','package.json','tsconfig.json','vitest.config.ts','playwright.config.ts','playwright.compress.config.ts','playwright.convert.config.ts','playwright.crop.config.ts','playwright.free-static.config.ts','playwright.local-tools.config.ts','playwright.resize.config.ts','playwright.rotate.config.ts']),
 'language-platform':new Set(['SOURCE-LICENSE.md','package.json'])
};
const blocked=new Set(['.git','.github','.env','node_modules','dist','build','coverage','.nuxt','.output','.cache','.wrangler','secrets','credentials','private','vendor','target','native','backend','server','api']);
const extensions=/\.(?:[cm]?js|[cm]?ts|vue|css|html|json|md|svg|webmanifest|txt)$/;
const sha=/^[0-9a-f]{40}$/;
function git(base,args){
 const env={...process.env,GIT_NO_REPLACE_OBJECTS:'1',GIT_NO_LAZY_FETCH:'1',GIT_OPTIONAL_LOCKS:'0'};
 for(const k of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE','GIT_CONFIG_COUNT','GIT_CONFIG_PARAMETERS'])delete env[k];
 return execFileSync('git',['--no-replace-objects',...args],{cwd:base,env,timeout:30000,maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe']}).toString('utf8');
}
export function assertAppPath(path){
 assert.ok(typeof path==='string'&&path.length<=512&&/^[A-Za-z0-9_.\/-]+$/.test(path),'unsafe app path');
 const parts=path.split('/'),[scope,id,...rest]=parts;
 assert.ok(scope==='apps'&&appIds.includes(id)&&rest.length>0&&parts.every(x=>x&&x!=='.'&&x!=='..'),'unknown app boundary');
 assert.ok(rest.every(x=>!blocked.has(x.toLowerCase())&&!x.toLowerCase().startsWith('.env')&&!/\.(?:pem|key|p12|pfx|so|dll|a|exe|rs|c|cpp|h|wasm|wat)$/i.test(x)),'excluded source scope');
 const name=rest.at(-1);
 if(rest.length===1){assert.ok(top[id].has(name),'unreviewed app root file');return id;}
 assert.ok(roots[id].has(rest[0]),'unreviewed app directory');
 if(id==='design-platform'&&rest[0]==='web'&&rest.length>2)assert.ok(['components','pages','scripts','tests','utils','assets','public','composables','types','workers'].includes(rest[1]),'unreviewed Design web directory');
 if(id==='imgengine-free'&&rest[0]==='free-static'&&rest.length>2)assert.ok(['config','empty-server','licenses','pages','site'].includes(rest[1]),'unreviewed Free scope');
 if(rest.includes('empty-server'))assert.equal(path,'apps/imgengine-free/free-static/empty-server/.gitkeep');
 assert.ok(name==='package.json'?path==='apps/design-platform/web/package.json':!['pnpm-lock.yaml','pnpm-workspace.yaml','package-lock.json','yarn.lock'].includes(name),'nested dependency policy');
 assert.ok(rest.every(x=>!x.startsWith('.')||x==='.gitkeep'),'unexpected dotfile');
 assert.ok(extensions.test(name)||name==='_headers'||name==='.gitkeep','unreviewed app file type');
 return id;
}
export function parseIndex(raw,tree=false){
 const out=new Map();
 for(const line of raw.split('\0').filter(Boolean)){
  const m=tree?/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line):/^(100644|100755) ([a-f0-9]{40}) 0\t(.+)$/.exec(line);
  assert.ok(m,'unsafe app index entry');assertAppPath(m[3]);assert.ok(!out.has(m[3]),'duplicate app index entry');out.set(m[3],{mode:m[1],sha:m[2]});
 }
 assert.ok(out.size>0&&out.size<=maxFiles,'app source inventory limit');return out;
}
function readIndexed(base,path,record){
 assertAppPath(path);let cursor=base;const parts=path.split('/');
 for(const [i,p] of parts.entries()){
  cursor=join(cursor,p);const st=lstatSync(cursor);assert.ok(!st.isSymbolicLink()&&(i===parts.length-1?st.isFile()&&st.size<=maxFile:st.isDirectory()),'unsafe source entry');
 }
 const st=lstatSync(cursor),bytes=readFileSync(cursor);
 assert.equal(bytes.length,st.size,'source length changed');assert.equal(gitBlobId(bytes),record.sha,'working-tree/index byte drift: '+path);
 assert.equal(Boolean(st.mode&0o111),record.mode==='100755','working-tree/index mode drift: '+path);
 return bytes;
}
export function readCurrentApps(base=root){
 const split=splitAccountingIndex(git(base,['ls-files','--stage','-z','--','apps']));
 readAccountingIndex(base,split.candidate); // separately admitted new authored source; never part of historical release receipt
 const index=parseIndex(split.legacy);
 assert.equal(git(base,['ls-files','--others','--exclude-standard','-z','--','apps']),'','untracked app source; stage intended changes or remove safely');
 const products=Object.fromEntries(appIds.map(id=>[id,[]]));let bytes=0;
 for(const [path,record] of [...index].sort(([a],[b])=>a<b?-1:a>b?1:0)){
  const content=readIndexed(base,path,record);bytes+=content.length;assert.ok(bytes<=maxBytes,'source inventory byte limit');
  products[assertAppPath(path)].push({path,...record,size:content.length,sha256:digest(content),content});
 }
 for(const id of appIds)assert.ok(products[id].length>0,'missing product scope');
 return products;
}
export function summarizeCurrentApps(products){
 return Object.fromEntries(appIds.map(id=>{
  const rows=products[id].map(({content,...row})=>row);
  return [id,{files:rows.length,bytes:rows.reduce((n,r)=>n+r.size,0),inventorySha256:digest(Buffer.from(JSON.stringify(rows)))}];
 }));
}
export function validateCurrentSummary(summary){
 assert.ok(summary&&typeof summary==='object'&&!Array.isArray(summary));
 assert.deepEqual(Object.keys(summary).sort(),appIds);
 let files=0,bytes=0;
 for(const id of appIds){
  const row=summary[id];assert.ok(row&&typeof row==='object');
  assert.deepEqual(Object.keys(row).sort(),['bytes','files','inventorySha256']);
  assert.ok(Number.isSafeInteger(row.files)&&row.files>0&&row.files<=maxFiles);
  assert.ok(Number.isSafeInteger(row.bytes)&&row.bytes>=0&&row.bytes<=maxBytes);
  assert.match(row.inventorySha256,/^[a-f0-9]{64}$/);
  files+=row.files;bytes+=row.bytes;
 }
 assert.ok(files<=maxFiles&&bytes<=maxBytes);return summary;
}
export function verifyCopiedCurrentApps(products,dest){
 for(const id of appIds)for(const row of products[id]){
  assert.equal(assertAppPath(row.path),id);
  const content=readIndexed(dest,row.path,row);
  assert.equal(content.length,row.size);assert.equal(digest(content),row.sha256);
 }
 return validateCurrentSummary(summarizeCurrentApps(products));
}
export function sourceDelta(previous,current){
 const live=new Map(Object.values(current).flat().map(r=>[r.path,{mode:r.mode,sha:r.sha}])),changes={added:[],modified:[],deleted:[]};
 for(const [path,record] of live){const old=previous.get(path);if(!old)changes.added.push(path);else if(old.sha!==record.sha||old.mode!==record.mode)changes.modified.push(path);}
 for(const path of previous.keys())if(!live.has(path))changes.deleted.push(path);
 for(const rows of Object.values(changes))rows.sort();return changes;
}
export function readReferenceFile(base,path){
 assertAppPath(path);assert.equal(git(base,['rev-parse','--verify',currentReference+'^{commit}']).trim(),currentReference);
 const record=parseIndex(git(base,['ls-tree','-r','-z',currentReference,'--',path]),true).get(path);
 assert.ok(record,'missing historical canonical reference file');
 const bytes=Buffer.from(git(base,['cat-file','blob',record.sha]),'utf8');
 assert.equal(gitBlobId(bytes),record.sha,'historical reference is not exact UTF-8 source');return bytes;
}
export function referenceDelta(base=root,products=readCurrentApps(base)){
 assert.equal(git(base,['rev-parse','--verify',currentReference+'^{commit}']).trim(),currentReference);
 return sourceDelta(parseIndex(git(base,['ls-tree','-r','-z',currentReference,'--','apps']),true),products);
}
export function copyCurrentApps(products,dest){
 const st=lstatSync(dest);assert.ok(st.isDirectory()&&!st.isSymbolicLink());
 for(const id of appIds)for(const row of products[id]){
  assert.equal(assertAppPath(row.path),id);assert.ok(Buffer.isBuffer(row.content)&&sha.test(row.sha));
  assert.equal(row.content.length,row.size);assert.equal(gitBlobId(row.content),row.sha);assert.equal(digest(row.content),row.sha256);
  const parts=row.path.split('/');let folder=dest;
  for(const part of parts.slice(0,-1)){folder=join(folder,part);try{mkdirSync(folder);}catch(e){if(e.code!=='EEXIST')throw e;}const s=lstatSync(folder);assert.ok(s.isDirectory()&&!s.isSymbolicLink(),'unsafe copy directory');}
  writeFileSync(join(dest,row.path),row.content,{flag:'wx',mode:row.mode==='100755'?0o755:0o644});
 }
}
export function scanCurrentApps(base=root,scanner={verify:verifyScannerVersion,scan:scanSnapshot}){
 const products=readCurrentApps(base),summary=summarizeCurrentApps(products);
 const temp=mkdtempSync(join(tmpdir(),'pp-current-app-scan-'));
 try{
  const stage=join(temp,'snapshot');mkdirSync(stage);copyCurrentApps(products,stage);scanner.verify();scanner.scan(temp,stage);
  assert.deepEqual(verifyCopiedCurrentApps(products,stage),summary);
  assert.deepEqual(summarizeCurrentApps(readCurrentApps(base)),summary,'current app source changed during scan');
  return {schema:1,status:'current-app-source-scan-not-release-approval',checkoutCommit:git(base,['rev-parse','HEAD']).trim(),scanner:{name:'gitleaks',version:SCANNER_VERSION},products:summary,publicationAuthorized:false};
 }finally{rmSync(temp,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&['--delta','--scan'].includes(args[0]));
 if(args[0]==='--scan')console.log('CURRENT_APP_SCAN_PASS '+JSON.stringify(scanCurrentApps()));
 else {const products=readCurrentApps();console.log('CURRENT_APP_SOURCE_PASS '+JSON.stringify({products:summarizeCurrentApps(products),...(args[0]==='--delta'?{delta:referenceDelta(root,products)}:{}),publicationAuthorized:false}));}
}
