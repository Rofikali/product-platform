import assert from 'node:assert/strict';
import {readFileSync,lstatSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gitBlobId,digest} from './scoped-transfer-lib.mjs';
import {loadWorkspaceProfile} from './durable-workspace-profile.mjs';
import {verifyHistoricalSnapshot} from './historical-source-snapshot.mjs';
import {readCurrentApps,summarizeCurrentApps} from './current-app-source.mjs';
import {languageAdaptations} from './language-shared-focus.mjs';
import {transformImgengineFocus,transformImgengineHostNotice} from './imgengine-shared-focus.mjs';
import {transformDesignFocus} from './design-shared-focus.mjs';
import {transformDesignNoticeReport} from './bundled-notice-evidence.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export const archivePrefix='migration/original-workspace/';
export const archives=Object.freeze({
  "apps/language-platform/public/style.css": "a0dba3cbedd6d6e97ffe06c46cd962df714be759",
  "apps/language-platform/public/offline-policy.js": "d9448c9809215f0476410374e26756ca47d8b05a",
  "apps/language-platform/public/shell-integrity.js": "4aac4e7d5a56fe2e516096730a809477413f052e",
  "pnpm-lock.yaml": "e2f8821ee9d7367e6b424c00df717ce02cfc7ea9",
  "pnpm-workspace.yaml": "10074aff060e083aa8205ed2ce0e63c63224a219",
  "apps/imgengine-free/app.vue": "42ade704e152c14d9ef02ad8523380ec15851f33",
  "apps/imgengine-free/free-static/pages/privacy.vue": "9fa92f5167b94496bf5fc131a4d2cea1ef88ba10",
  "apps/imgengine-free/package.json": "e4514db2e6a6cfde0217bf45e11db1a1587b9609",
  "apps/imgengine-free/pnpm-lock.yaml": "74d4c82bab667bf99430bf5ee5efd6037bdd3c29",
  "apps/imgengine-free/pnpm-workspace.yaml": "ba5f54c006b078ec71c53d75f6cfc7b2965e1e91",
  "apps/design-platform/web/package.json": "c0180ba58211e5531507db4e746781239c514026",
  "apps/design-platform/web/pnpm-lock.yaml": "0a8db9b11d8da601d9dbc96c5e6a5018af22917b",
  "apps/design-platform/web/pages/index.vue": "e2e22cbd702630118f147e72f2b7ed9437bec521",
  "apps/design-platform/web/nuxt.config.ts": "ea467c4ca976aac3018453cdc0c4f01b3196e4b8"
});
const adaptations=Object.freeze({'apps/imgengine-free/app.vue':transformImgengineFocus,'apps/imgengine-free/free-static/pages/privacy.vue':transformImgengineHostNotice,'apps/design-platform/web/pages/index.vue':transformDesignFocus,'apps/design-platform/web/nuxt.config.ts':transformDesignNoticeReport});
const removed=['apps/imgengine-free/pnpm-lock.yaml','apps/imgengine-free/pnpm-workspace.yaml','apps/design-platform/web/pnpm-lock.yaml'];
const added='apps/language-platform/package.json';
const encode=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
export const originalPath=p=>Object.hasOwn(archives,p)?archivePrefix+p:p;
function bytes(base,p){
 assert.ok(typeof p==='string'&&/^[A-Za-z0-9_.\/-]+$/.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..'));
 let cursor=base;const parts=p.split('/');
 for(const [i,n] of parts.entries()){cursor=join(cursor,n);const st=lstatSync(cursor);assert.ok(!st.isSymbolicLink()&&(i===parts.length-1?st.isFile()&&st.size<=1024*1024:st.isDirectory()),'unsafe tracked source path '+p);}
 return readFileSync(cursor);
}
export function trackedIndex(base,paths){
 const text=execFileSync('git',['ls-files','--stage','-z','--',...paths],{cwd:base,encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024});
 const index=new Map();
 for(const line of text.split('\0').filter(Boolean)){const m=/^([0-9]{6}) ([a-f0-9]{40}) 0\t(.+)$/.exec(line);assert.ok(m&&!index.has(m[3])&&['100644','100755'].includes(m[1]),'invalid tracked entry');index.set(m[3],{mode:m[1],sha:m[2]});}
 return index;
}
function checkIndexed(base,index,p,expected){
 const b=bytes(base,p),sha=gitBlobId(b);assert.equal(sha,expected??sha,'tracked blob drift '+p);
 assert.deepEqual(index.get(p),{mode:Boolean(lstatSync(join(base,p)).mode&0o111)?'100755':'100644',sha},'index drift '+p);return b;
}
export function canonicalAppPaths(original){
 assert.ok(Array.isArray(original)&&original.length===new Set(original).size);
 const set=new Set(original);for(const p of removed){assert.ok(set.delete(p),'missing historical nested lock');}
 assert.ok(!set.has(added));set.add(added);return [...set].sort();
}
export function maintainableWorkspace(base=root){
 const mode=JSON.parse(bytes(base,'engineering/public-portfolio.json')).status;
 assert.ok(['public-monorepo-canonical-workspace','public-monorepo-maintainable-workspace'].includes(mode),'unsupported canonical workspace mode');
 return mode==='public-monorepo-maintainable-workspace';
}
export function verifyCanonicalRoot(base=root){
 const {profile,pin,policyBytes,manifests,lock}=loadWorkspaceProfile(base);
 const index=trackedIndex(base,['package.json','pnpm-lock.yaml','pnpm-workspace.yaml','apps','migration/original-workspace','engineering/public-portfolio.json','migration/public-language-baseline.json','migration/public-design-baseline.json','migration/public-imgengine-free-baseline.json','migration/scope/language-writing-closure.json','migration/sources.tsv']);
 assert.deepEqual(checkIndexed(base,index,'pnpm-lock.yaml',pin.lock.gitBlob),lock);
 assert.deepEqual(checkIndexed(base,index,'pnpm-workspace.yaml'),policyBytes);
 checkIndexed(base,index,'package.json');
 for(const [p,sha] of manifests.slice(1)){assert.equal(digest(checkIndexed(base,index,p)),sha);assert.deepEqual(bytes(base,p),encode(profile.manifests[p]));}
 for(const p of removed)assert.ok(!index.has(p)&&!existsSync(join(base,p)),'nested dependency policy must be absent');
 assert.deepEqual([...index.keys()].filter(p=>p.startsWith(archivePrefix)).sort(),Object.keys(archives).map(originalPath).sort());
 for(const [p,sha] of Object.entries(archives))checkIndexed(base,index,originalPath(p),sha);
 if(maintainableWorkspace(base)){
  for(const p of ['engineering/public-portfolio.json','migration/public-language-baseline.json','migration/public-design-baseline.json','migration/public-imgengine-free-baseline.json','migration/scope/language-writing-closure.json','migration/sources.tsv'])checkIndexed(base,index,p);
  const historical=verifyHistoricalSnapshot(base),current=readCurrentApps(base);
  return {profile,pin,index,historical,current,currentSource:summarizeCurrentApps(current)};
 }
 for(const [p,transform] of Object.entries(adaptations)){
  const original=bytes(base,originalPath(p)),source=original.toString('utf8');assert.deepEqual(Buffer.from(source),original);
  assert.deepEqual(checkIndexed(base,index,p),Buffer.from(transform(source)),'canonical application adaptation drift '+p);
 }
 for(const [p,content] of Object.entries(languageAdaptations(base)))assert.deepEqual(checkIndexed(base,index,p),Buffer.from(content),'Language canonical adaptation drift '+p);
 return {profile,pin,index};
}
export function originalAppInventory(base,app,relative){
 const {index}=verifyCanonicalRoot(base);
 const expected=relative.map(p=>app+'/'+p),live=expected.filter(p=>!removed.includes(p));
 if(app==='apps/language-platform')live.push(added);
 assert.deepEqual([...index.keys()].filter(p=>p.startsWith(app+'/')).sort(),live.sort(),'unexpected canonical app path');
 return relative;
}
export function copyOriginalProduct(base,app,dest,records){
 assert.ok(records.length>0&&records.every(r=>r.path.startsWith(app+'/')));
 for(const r of records){const p=originalPath(r.path),b=bytes(base,p);assert.equal(gitBlobId(b),r.sha);const out=join(dest,r.path.slice(app.length+1));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,b,{flag:'wx',mode:r.mode==='100755'?0o755:0o644});}
}
export function copyCanonicalProduct(base,app,dest,records){
 assert.ok(records.length>0&&records.every(r=>r.path.startsWith(app+'/')));
 const {index}=verifyCanonicalRoot(base);
 const expected=records.filter(r=>!removed.includes(r.path)).map(r=>r.path);
 if(app==='apps/language-platform')expected.push(added);
 assert.deepEqual([...index.keys()].filter(p=>p.startsWith(app+'/')).sort(),expected.sort());
 const originals=new Map(records.map(r=>[r.path,r]));
 for(const p of expected){
  const r=index.get(p),original=originals.get(p),b=checkIndexed(base,index,p,r.sha);
  if(!Object.hasOwn(archives,p)&&p!==added)assert.deepEqual(r,{mode:original.mode,sha:original.sha});
  const out=join(dest,p.slice(app.length+1));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,b,{flag:'wx',mode:r.mode==='100755'?0o755:0o644});
 }
}
export function copyTrackedPackages(base,dest){
 const index=trackedIndex(base,['packages']);assert.ok(index.size>0);
 for(const [p,r] of index){assert.ok(p.startsWith('packages/'));const b=checkIndexed(base,index,p,r.sha),out=join(dest,p);mkdirSync(dirname(out),{recursive:true});writeFileSync(out,b,{flag:'wx',mode:r.mode==='100755'?0o755:0o644});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){assert.equal(process.argv.length,2);const {pin}=verifyCanonicalRoot();console.log('CANONICAL_ROOT_WORKSPACE_PASS '+JSON.stringify({lockSha256:pin.lock.sha256,policySha256:pin.lock.policySha256,archivedOriginals:Object.keys(archives).length,status:'canonical-workspace-not-release-approved'}));}
