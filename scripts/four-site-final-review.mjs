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
export function buildFourSiteReview(base=root){
 const dist=join(base,'dist'),release=buildReleaseReview(base),rights=buildRightsInventory(base),portal=verifyHostedPortal(dist,join(dist,'hosted-portal-review'),undefined,base);
 const releaseBytes=read(join(dist,'release-review.json')),rightsBytes=read(join(dist,'asset-rights-inventory.json')),portalBytes=read(join(dist,'hosted-portal-review/receipt.json'));
 assert.deepEqual(releaseBytes,encode(release));assert.deepEqual(rightsBytes,encode(rights));
 assert.equal(release.checkoutCommit,portal.checkoutCommit);assert.equal(portal.providerReceiptSha256,release.receiptHashes.provider);
 const rows=launcherRights(join(dist,'hosted-portal-review/public'));assert.equal(rows.length,portal.static.files);
 const products=Object.fromEntries(Object.entries(release.products).map(([id,p])=>[id,{static:p.provider,assetReviewRows:rights.products[id].files,candidateWorkerName:p.providerWorkerProposal,origin:portal.origins[id]}]));
 products['product-portal']={static:portal.static,assetReviewRows:rows.length,candidateWorkerName:'pp-review-product-portal',origin:portal.origins['product-portal']};
 return {schema:1,status:'four-site-review-not-authorized',checkoutCommit:release.checkoutCommit,lockSha256:release.lockSha256,publicationAuthorized:false,receiptHashes:{releaseReview:digest(releaseBytes),assetRights:digest(rightsBytes),hostedPortal:digest(portalBytes)},products,launcherRights:rows,remainingGates:[...release.remainingGates,'Review actual four-origin mapping, including launcher assets, and confirm ownership and provider settings.'],limitations:['All asset review tasks remain pending; no legal clearance inferred.','Local metadata is unsigned, and fixture origins do not establish real DNS or provider acceptance.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,3);assert.ok(['write','verify'].includes(process.argv[2]));
 const out=join(root,'dist','four-site-final-review.json'),review=buildFourSiteReview(),bytes=encode(review);
 assert.ok(bytes.length<=1024*1024);
 if(process.argv[2]==='write')writeFileSync(out,bytes,{flag:'wx'});else assert.deepEqual(read(out),bytes);
 console.log('FOUR_SITE_FINAL_REVIEW '+JSON.stringify({sha256:digest(bytes),checkoutCommit:review.checkoutCommit,products:Object.keys(review.products),launcherRightsRows:review.launcherRights.length,publicationAuthorized:false}));
}
