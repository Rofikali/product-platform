import assert from 'node:assert/strict';
import {lstatSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest,gitBlobId} from './scoped-transfer-lib.mjs';
import {inventory} from './product-workspace.mjs';
import {verifyUnifiedProducts} from './unified-product-export.mjs';
import {verifyProvider} from './cloudflare-static-preflight.mjs';
import {languageAdaptations} from './language-shared-focus.mjs';
import {readCurrentApps,summarizeCurrentApps} from './current-app-source.mjs';
import {verifyLanguageBaseline} from './public-language-baseline.mjs';
import {verifyImgengineBaseline} from './public-imgengine-free-baseline.mjs';
import {verifyDesignBaseline} from './public-design-baseline.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const ids=['design-platform','imgengine-free','language-platform'];
const sourcePrefixes={'design-platform':'apps/design-platform/web/public/','imgengine-free':'apps/imgengine-free/public/','language-platform':'apps/language-platform/public/'};
const baselines={'design-platform':verifyDesignBaseline,'imgengine-free':verifyImgengineBaseline,'language-platform':verifyLanguageBaseline};
const receipts={'design-platform':'migration/public-design-baseline.json','imgengine-free':'migration/public-imgengine-free-baseline.json','language-platform':'migration/public-language-baseline.json'};
function read(p,max=1024*1024){
 const s=lstatSync(p);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size<=max);
 const b=readFileSync(p);assert.equal(b.length,s.size);return b;
}
export function artifactRows(dir){
 const before=inventory(dir),rows=[];
 function walk(d,prefix=''){
  for(const n of readdirSync(d).sort()){
   const p=join(d,n),s=lstatSync(p);assert.ok(!s.isSymbolicLink());
   if(s.isDirectory())walk(p,prefix+n+'/');
   else{const b=read(p,25*1024*1024);rows.push({path:prefix+n,bytes:b.length,sha256:digest(b),gitBlob:gitBlobId(b)});}
  }
 }
 walk(dir);
 assert.deepEqual({files:rows.length,bytes:rows.reduce((n,r)=>n+r.bytes,0),sha256:digest(Buffer.from(JSON.stringify(rows.map(({gitBlob,...r})=>r))))},before);
 return rows;
}
export function classifyAssets(id,rows,records,adapted={},currentRecords=null){
 assert.ok(ids.includes(id));const prefix=sourcePrefixes[id];
 const exact=new Map(records.filter(r=>r.path.startsWith(prefix)).map(r=>[r.path.slice(prefix.length),r]));
 const current=currentRecords===null?null:new Map(currentRecords.filter(r=>r.path.startsWith(prefix)).map(r=>[r.path.slice(prefix.length),r]));
 const observed=new Set();
 const result=rows.map(r=>{
  assert.ok(!observed.has(r.path));observed.add(r.path);
  const direct=exact.get(r.path),live=current?.get(r.path);
  if(current){
   if(live&&live.sha===r.gitBlob){
    return {...r,sourcePath:live.path,classification:direct?.sha===r.gitBlob?'exact-imported-public-file':'exact-current-public-file-review-required'};
   }
   if(id==='language-platform')throw Error('Language direct asset differs from current source: '+r.path);
   if(r.path==='_headers')return {...r,sourcePath:null,classification:'generated-security-policy'};
   if(r.path==='_nuxt/third-party-licenses.txt'||r.path==='_nuxt/third-party-licenses.json')return {...r,sourcePath:null,classification:'generated-license-report'};
   return {...r,sourcePath:null,classification:live?'transformed-public-file-review-required':'generated-or-unmapped-review-required'};
  }
  if(direct&&direct.sha===r.gitBlob)return {...r,sourcePath:direct.path,classification:'exact-imported-public-file'};
  if(id==='language-platform'&&direct&&Object.hasOwn(adapted,direct.path)){
   assert.equal(r.gitBlob,gitBlobId(Buffer.from(adapted[direct.path])),'canonical Language asset changed');
   return {...r,sourcePath:direct.path,classification:'canonical-adapted-public-file-review-required'};
  }
  if(id==='language-platform')throw Error('Language direct asset differs from imported source: '+r.path);
  if(r.path==='_headers')return {...r,sourcePath:null,classification:'generated-security-policy'};
  if(r.path==='_nuxt/third-party-licenses.txt'||r.path==='_nuxt/third-party-licenses.json')return {...r,sourcePath:null,classification:'generated-license-report'};
  return {...r,sourcePath:null,classification:direct?'transformed-public-file-review-required':'generated-or-unmapped-review-required'};
 });
 if(id==='language-platform')assert.deepEqual([...observed].sort(),[...(current??exact).keys()].sort(),'Language public asset coverage changed');
 return result;
}
export function buildProvenance(source,provider,sourceRoot=root){
 const unified=verifyUnifiedProducts(source),staged=verifyProvider(source,provider);
 const current=readCurrentApps(sourceRoot);assert.deepEqual(unified.currentSource,summarizeCurrentApps(current),'asset provenance current source differs from build');
 const products={};
 for(const id of ids){
  const records=baselines[id](sourceRoot),baseline=JSON.parse(read(join(sourceRoot,receipts[id])));
  const rows=classifyAssets(id,artifactRows(join(source,id,'public')),records,id==='language-platform'?languageAdaptations(sourceRoot):{},current[id]);
  const classes={};for(const row of rows)classes[row.classification]=(classes[row.classification]??0)+1;
  products[id]={sourceRepository:baseline.source,sourceCommit:baseline.commit,sourceTree:baseline.tree,sourceReceiptSha256:digest(read(join(sourceRoot,receipts[id]))),currentSource:unified.currentSource[id],unifiedStaticSha256:unified.products[id].static.sha256,providerStaticSha256:staged.products[id].static.sha256,classes,rows};
 }
 return {schema:1,status:'asset-provenance-not-redistribution-clearance',checkoutCommit:unified.checkoutCommit,lockSha256:unified.lockSha256,sourceReceiptSha256:digest(read(join(source,'receipt.json'))),providerReceiptSha256:digest(read(join(provider,'receipt.json'))),publicationAuthorized:false,limitations:['Exact matching or explicitly verified canonical adapted source bytes identify lineage, not original authorship or copyright ownership.','Generated or unmapped assets require attribution; file names alone cannot establish third-party content.','Fonts, embedded data, templates and copied material still require applicable rights review.'],products};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,3);assert.ok(['write','verify'].includes(process.argv[2]));
 const dist=join(root,'dist'),out=join(dist,'release-asset-provenance.json'),result=buildProvenance(join(dist,'unified-products'),join(dist,'cloudflare-review'));
 const bytes=Buffer.from(JSON.stringify(result,null,2)+'\n');assert.ok(bytes.length<=1024*1024);
 if(process.argv[2]==='write')writeFileSync(out,bytes,{flag:'wx'});else assert.deepEqual(read(out),bytes,'provenance evidence changed');
 console.log('RELEASE_ASSET_PROVENANCE '+JSON.stringify({sha256:digest(bytes),bytes:bytes.length,products:Object.fromEntries(ids.map(id=>[id,result.products[id].classes])),status:result.status}));
}
