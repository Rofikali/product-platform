import assert from 'node:assert/strict';
import {readFileSync,lstatSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './scoped-transfer-lib.mjs';
import {snapshot} from './product-preview.mjs';
import {validateCurrentSummary} from './current-app-source.mjs';
const hex=/^[a-f0-9]{64}$/;
const projects=['mobile-chromium','desktop-firefox','desktop-webkit'];
const maxBytes=256*1024,maxRows=1024;
const encode=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
const sortRows=rows=>[...rows].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
function identity(value){
 assert.deepEqual(Object.keys(value).sort(),['checkoutCommit','currentSource','lockSha256','node','pnpm']);
 assert.match(value.checkoutCommit,/^[a-f0-9]{40}$/);assert.match(value.lockSha256,hex);
 validateCurrentSummary(value.currentSource);assert.match(value.node,/^v\d+\.\d+\.\d+$/);assert.match(value.pnpm,/^\d+\.\d+\.\d+$/);
 return value;
}
function validateRows(rows){
 assert.ok(Array.isArray(rows)&&rows.length>0&&rows.length<=maxRows);
 assert.deepEqual(rows,sortRows(rows));
 let prior='',bytes=0;
 for(const r of rows){
  assert.deepEqual(Object.keys(r).sort(),['bytes','path','sha256']);
  assert.ok(typeof r.path==='string'&&r.path.length<=512&&/^[A-Za-z0-9_./-]+$/.test(r.path)&&r.path.split('/').every(p=>p&&!p.startsWith('.'))&&r.path>prior,'unsafe or duplicate inventory path');
  assert.ok(Number.isSafeInteger(r.bytes)&&r.bytes>=0&&r.bytes<=25*1024*1024);
  assert.match(r.sha256,hex);prior=r.path;bytes+=r.bytes;
 }
 assert.ok(bytes<=128*1024*1024);return rows;
}
export function makeBuildInventory(directory,inputs){
 identity(inputs);
 const {files,summary}=snapshot(directory);
 const rows=validateRows(sortRows([...files].map(([path,bytes])=>({path:path.slice(1),bytes:bytes.length,sha256:digest(bytes)}))));
 assert.equal(summary.files,rows.length);assert.equal(summary.bytes,rows.reduce((n,r)=>n+r.bytes,0));
 // snapshot and product-workspace independently check their original tree
 // digest; the diagnostic additionally binds the canonical sorted row list.
 return {schema:1,status:'imgengine-static-build-inventory-not-release-approval',inputs,tree:summary,rowsSha256:digest(Buffer.from(JSON.stringify(rows))),rows,publicationAuthorized:false};
}
export function validateBuildInventory(value,inputs){
 assert.deepEqual(Object.keys(value).sort(),['inputs','publicationAuthorized','rows','rowsSha256','schema','status','tree']);
 assert.equal(value.schema,1);assert.equal(value.status,'imgengine-static-build-inventory-not-release-approval');
 assert.deepEqual(identity(value.inputs),identity(inputs));assert.equal(value.publicationAuthorized,false);
 validateRows(value.rows);
 assert.equal(value.rowsSha256,digest(Buffer.from(JSON.stringify(value.rows))));
 assert.deepEqual(Object.keys(value.tree).sort(),['bytes','files','sha256']);
 assert.equal(value.tree.files,value.rows.length);assert.equal(value.tree.bytes,value.rows.reduce((n,r)=>n+r.bytes,0));assert.match(value.tree.sha256,hex);
 // Reconstruct product-workspace's sorted directory traversal, not simple
 // full-path ordering (e.g. foo/entry precedes foo.txt).
 const traversal=[...value.rows].sort((a,b)=>{
  const left=a.path.split('/'),right=b.path.split('/');
  for(let i=0;i<Math.min(left.length,right.length);i++){
   if(left[i]!==right[i])return left[i]<right[i]?-1:1;
  }
  return left.length-right.length;
 });
 for(let i=1;i<traversal.length;i++)assert.ok(!traversal[i].path.startsWith(traversal[i-1].path+'/'),'file/directory collision');
 assert.equal(value.tree.sha256,digest(Buffer.from(JSON.stringify(traversal))),'inventory tree digest mismatch');
 return value;
}
export function compareBuildInventories(candidate,replay,inputs,project){
 assert.ok(projects.includes(project));validateBuildInventory(candidate,inputs);validateBuildInventory(replay,inputs);
 const left=new Map(candidate.rows.map(r=>[r.path,r])),right=new Map(replay.rows.map(r=>[r.path,r]));
 const changes=[];
 for(const path of [...new Set([...left.keys(),...right.keys()])].sort()){
  const before=left.get(path)??null,after=right.get(path)??null;
  if(before&&after&&before.sha256===after.sha256&&before.bytes===after.bytes)continue;
  const kind=!before?'added':!after?'removed':'modified';
  const category=/^_nuxt\/builds\/(?:meta\/[a-f0-9-]+\.json|latest\.json)$/.test(path)?'nuxt-build-metadata':path==='_headers'?'security-policy':path.endsWith('.html')?'html':path.endsWith('_payload.json')?'route-payload':'other';
  changes.push({path,kind,category,before:before&&{bytes:before.bytes,sha256:before.sha256},after:after&&{bytes:after.bytes,sha256:after.sha256}});
 }
 const counts={added:0,removed:0,modified:0};for(const change of changes)counts[change.kind]++;
 const same=changes.length===0;
 assert.equal(candidate.rowsSha256===replay.rowsSha256,same);
 if(same)assert.deepEqual(candidate.tree,replay.tree);
 return {schema:1,status:'same-input-build-drift-observation-not-release-approval',project,inputs,candidateTree:candidate.tree,replayTree:replay.tree,candidateRowsSha256:candidate.rowsSha256,replayRowsSha256:replay.rowsSha256,identical:same,counts,unchanged:candidate.rows.length-counts.modified-counts.removed,changes,publicationAuthorized:false,limitations:['Same checked-out source and lock, not proof of identical runner environment.','Comparison uses final generated bytes without further normalization.','Browser replay tests rebuilt bytes, not the exported candidate tree.']};
}
export function writeBuildInventory(output,inventory){
 validateBuildInventory(inventory,inventory.inputs);const bytes=encode(inventory);assert.ok(bytes.length<=maxBytes);
 mkdirSync(output,{recursive:true});writeFileSync(join(output,'imgengine-static-inventory.json'),bytes,{flag:'wx',mode:0o600});
}
export function readBuildInventory(output,inputs){
 const file=join(output,'imgengine-static-inventory.json'),s=lstatSync(file);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=maxBytes);
 const bytes=readFileSync(file);assert.equal(bytes.length,s.size);const value=JSON.parse(bytes);assert.deepEqual(bytes,encode(value));return validateBuildInventory(value,inputs);
}
export function writeBuildObservation(output,observation){
 const bytes=encode(observation);assert.ok(bytes.length<=2*maxBytes);mkdirSync(output,{recursive:true});writeFileSync(join(output,'imgengine-'+observation.project+'.json'),bytes,{flag:'wx',mode:0o600});
}

// Explicit input for the existing Free-only Nuxt ID and prerender metadata hooks.
// Never reuse the operator's environment or the runner's current clock.
export function imgengineBuildEnvironment(commit,epochSeconds){
 assert.match(commit,/^[a-f0-9]{40}$/);
 assert.match(epochSeconds,/^[1-9][0-9]{0,12}$/);
 assert.ok(Number.isSafeInteger(Number(epochSeconds)*1000),'invalid commit epoch');
 return Object.freeze({IMGENGINE_FREE_STATIC_BUILD:'1',IMGENGINE_FREE_SOURCE_SHA:commit,SOURCE_DATE_EPOCH:epochSeconds});
}
