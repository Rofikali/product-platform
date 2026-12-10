import assert from 'node:assert/strict';
import {lstatSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {buildReleaseReview} from './consolidated-release-review.mjs';
import {buildRightsInventory,makeRow} from './asset-rights-inventory.mjs';
import {verifyHostedPortal} from './hosted-portal-review.mjs';
import {artifactRows} from './release-asset-provenance.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const encode=value=>Buffer.from(JSON.stringify(value,null,2)+'\n');
function read(path,max=1024*1024){const s=lstatSync(path);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max);const b=readFileSync(path);assert.equal(b.length,s.size);return b;}
export function launcherRights(pub){
 const paths=['_headers','index.html','portal.css','styles.css','tokens.css'];
 const rows=artifactRows(pub);assert.deepEqual(rows.map(r=>r.path).sort(),paths);
 return rows.map(r=>makeRow({...r,sourcePath:r.path==='styles.css'||r.path==='tokens.css'?'packages/design-system/'+r.path:r.path==='index.html'||r.path==='portal.css'||r.path==='_headers'?'scripts/product-portal.mjs':null,classification:r.path==='_headers'?'generated-security-policy':r.path==='styles.css'||r.path==='tokens.css'?'exact-shared-source-review-required':'generated-launcher-source-review-required'},read(join(pub,r.path))));
}
// The unified inventory does not include the generated detached Design policy.
// Reconcile every final provider file by path, size and hash; no approval is inferred.
export function reconcileProviderRights(id,pub,unifiedRows){
 assert.ok(['design-platform','imgengine-free','language-platform'].includes(id));
 const remaining=new Map(unifiedRows.map(row=>[row.path,row]));
 assert.equal(remaining.size,unifiedRows.length,'duplicate unified review path');
 const additions=[];
 for(const row of artifactRows(pub)){
  if(remaining.has(row.path)){
   const expected=remaining.get(row.path);
   assert.equal(expected.reviewStatus,'pending-review');
   assert.equal(row.bytes,expected.bytes,'provider asset size drift');
   assert.equal(row.sha256,expected.sha256,'provider asset digest drift');
   remaining.delete(row.path);
  }else{
   assert.ok(id==='design-platform'&&row.path==='_headers','unexpected provider-only asset');
   additions.push(makeRow({...row,sourcePath:null,classification:'generated-security-policy'},read(join(pub,row.path))));
  }
 }
 assert.equal(remaining.size,0,'unified review asset omitted from provider package');
 assert.equal(additions.length,id==='design-platform'?1:0,'unexpected provider-only review coverage');
 return additions;
}
export function buildFourSiteReview(base=root){
 const dist=join(base,'dist'),release=buildReleaseReview(base),rights=buildRightsInventory(base),portal=verifyHostedPortal(dist,join(dist,'hosted-portal-review'),undefined,base);
 const releaseBytes=read(join(dist,'release-review.json')),rightsBytes=read(join(dist,'asset-rights-inventory.json')),portalBytes=read(join(dist,'hosted-portal-review/receipt.json'));
 assert.deepEqual(releaseBytes,encode(release));assert.deepEqual(rightsBytes,encode(rights));
 assert.equal(release.checkoutCommit,portal.checkoutCommit);assert.equal(portal.providerReceiptSha256,release.receiptHashes.provider);
 const rows=launcherRights(join(dist,'hosted-portal-review/public'));assert.equal(rows.length,portal.static.files);
 const providerOnlyRights={},products={};
 for(const [id,p] of Object.entries(release.products)){
  const unifiedRows=rights.products[id].rows;
  assert.equal(unifiedRows.length,rights.products[id].files);
  const additions=reconcileProviderRights(id,join(dist,'cloudflare-review',id,'public'),unifiedRows);
  providerOnlyRights[id]=additions;
  const count=unifiedRows.length+additions.length;
  assert.equal(count,p.provider.files,'final provider rights review count mismatch');
  products[id]={static:p.provider,assetReviewRows:count,candidateWorkerName:p.providerWorkerProposal,origin:portal.origins[id]};
 }
 products['product-portal']={static:portal.static,assetReviewRows:rows.length,candidateWorkerName:'pp-review-product-portal',origin:portal.origins['product-portal']};
 return {schema:1,status:'four-site-review-not-authorized',checkoutCommit:release.checkoutCommit,lockSha256:release.lockSha256,publicationAuthorized:false,receiptHashes:{releaseReview:digest(releaseBytes),assetRights:digest(rightsBytes),hostedPortal:digest(portalBytes)},products,providerOnlyRights,launcherRights:rows,remainingGates:[...release.remainingGates,'Review actual four-origin mapping, including launcher assets, and confirm ownership and provider settings.'],limitations:['All asset review tasks remain pending; no legal clearance inferred.','Local metadata is unsigned, and fixture origins do not establish real DNS or provider acceptance.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,3);assert.ok(['write','verify'].includes(process.argv[2]));
 const out=join(root,'dist','four-site-final-review.json'),review=buildFourSiteReview(),bytes=encode(review);
 assert.ok(bytes.length<=1024*1024);
 if(process.argv[2]==='write')writeFileSync(out,bytes,{flag:'wx'});else assert.deepEqual(read(out),bytes);
 console.log('FOUR_SITE_FINAL_REVIEW '+JSON.stringify({sha256:digest(bytes),checkoutCommit:review.checkoutCommit,products:Object.keys(review.products),launcherRightsRows:review.launcherRights.length,totalAssetReviewRows:Object.values(review.products).reduce((n,p)=>n+p.assetReviewRows,0),publicationAuthorized:false}));
}
