import assert from 'node:assert/strict';
import {readFileSync,lstatSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {verifyWorkersDevReview} from './workers-dev-review.mjs';
import {buildFourSiteReview} from './four-site-final-review.mjs';
import {offlineWorkersFixtureAccount} from './hosted-portal-review.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const ids=['design-platform','imgengine-free','language-platform','product-portal'];
const registryPath='engineering/product-release-plans.json';
const notesPath='docs/engineering/PRODUCT-RELEASES.md';
const hex=/^[a-f0-9]{64}$/;
const version=/^(0|[1-9][0-9]{0,8})\.(0|[1-9][0-9]{0,8})\.(0|[1-9][0-9]{0,8})$/;
const encode=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
function read(p,max=1024*1024){const s=lstatSync(p);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max);const b=readFileSync(p);assert.equal(b.length,s.size);return b;}
export function validateReleaseRegistry(registry){
 assert.deepEqual(Object.keys(registry).sort(),['products','publicationAuthorized','schema','status']);
 assert.equal(registry.schema,1);assert.equal(registry.status,'proposals-only-not-published');assert.equal(registry.publicationAuthorized,false);
 assert.deepEqual(Object.keys(registry.products).sort(),ids);
 for(const id of ids){
  const p=registry.products[id];assert.deepEqual(Object.keys(p).sort(),['notesPath','previousPublishedVersion','proposedVersion','releaseHistoryVerified','tagPrefix']);
  assert.match(p.proposedVersion,version);assert.equal(p.tagPrefix,id+'/v');assert.equal(p.notesPath,notesPath);
  // This initial registry does not assert any actual prior release. A separately reviewed
  // future schema must record independently verified release history before claiming it.
  assert.equal(p.previousPublishedVersion,null);assert.equal(p.releaseHistoryVerified,false);
 }
 return registry;
}
export function planIndependentReleases(registry,target,review,hashes,subdomain){
 validateReleaseRegistry(registry);assert.equal(target.publicationAuthorized,false);assert.equal(target.providerCallsMade,false);assert.equal(review.publicationAuthorized,false);
 assert.equal(target.subdomain,subdomain);assert.match(target.checkoutCommit,/^[a-f0-9]{40}$/);assert.equal(target.checkoutCommit,review.checkoutCommit);
 assert.match(review.lockSha256,hex);assert.deepEqual(Object.keys(target.products).sort(),ids);assert.deepEqual(Object.keys(review.products).sort(),ids);
 for(const k of ['registry','notes','target','fourSite'])assert.match(hashes[k],hex);
 assert.equal(target.fourSiteReviewSha256,hashes.fourSite);
 const products={};
 for(const id of ids){
  const p=registry.products[id],t=target.products[id],r=review.products[id];
  assert.deepEqual(t.static,r.static);assert.equal(t.origin,r.origin);assert.match(t.static.sha256,hex);assert.match(t.configSha256,hex);
  assert.ok(Number.isSafeInteger(t.static.files)&&t.static.files>0);assert.equal(r.assetReviewRows,t.static.files);
  products[id]={proposedVersion:p.proposedVersion,proposedGitTag:p.tagPrefix+p.proposedVersion,previousPublishedVersion:null,releaseHistoryVerified:false,origin:t.origin,workerName:t.name,static:t.static,configSha256:t.configSha256,assetReviewRows:r.assetReviewRows,status:'proposal-not-approved',requiresVerifiedApplicationOrigins:id==='product-portal'};
 }
 return {schema:1,status:'independent-release-plans-not-authorized',checkoutCommit:target.checkoutCommit,lockSha256:review.lockSha256,offlineFixture:subdomain===offlineWorkersFixtureAccount,publicationAuthorized:false,providerCallsMade:false,gitTagsCreated:false,receiptHashes:hashes,products,remainingGates:['Verify actual existing Git tags/releases and provider deployments for each product before choosing a final version.','Complete actual rights, security, device, account and provider acceptance; confirm exact target and product-specific authorization.','For portal, verify all three application origins before publication.','Create namespaced tag and record actual deployment only after separately authorized verified publication.']};
}
export function buildIndependentReleasePlans(base=root,subdomain){
 const dist=join(base,'dist'),registryBytes=read(join(base,registryPath),16384),notes=read(join(base,notesPath),65536);
 const registry=JSON.parse(registryBytes),review=buildFourSiteReview(base),reviewBytes=read(join(dist,'four-site-final-review.json'));
 assert.deepEqual(reviewBytes,encode(review));
 const target=verifyWorkersDevReview(base,subdomain,()=>review),targetBytes=read(join(dist,'workers-dev-review/receipt.json'));
 assert.deepEqual(targetBytes,encode(target));
 return planIndependentReleases(registry,target,review,{registry:digest(registryBytes),notes:digest(notes),target:digest(targetBytes),fourSite:digest(reviewBytes)},subdomain);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [action,subdomain]=process.argv.slice(2);assert.equal(process.argv.length,4);assert.ok(['write','verify'].includes(action));
 const out=join(root,'dist','independent-product-release-plans.json'),record=buildIndependentReleasePlans(root,subdomain),bytes=encode(record);
 if(action==='write')writeFileSync(out,bytes,{flag:'wx',mode:0o600});else assert.deepEqual(read(out),bytes);
 console.log('INDEPENDENT_PRODUCT_RELEASE_PLANS '+JSON.stringify({sha256:digest(bytes),checkoutCommit:record.checkoutCommit,offlineFixture:record.offlineFixture,publicationAuthorized:false,products:Object.fromEntries(ids.map(id=>[id,record.products[id].proposedGitTag]))}));
}
