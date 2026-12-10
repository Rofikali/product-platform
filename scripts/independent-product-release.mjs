import assert from 'node:assert/strict';
import {readFileSync,lstatSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {verifyWorkersDevReview} from './workers-dev-review.mjs';
import {buildFourSiteReview} from './four-site-final-review.mjs';
import {offlineWorkersFixtureAccount} from './hosted-portal-review.mjs';
import {SCANNER_VERSION} from './scoped-transfer-scanner.mjs';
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
export function validateTargetEvidence(target,http,scan,targetSha){
 assert.match(targetSha,hex);
 for(const evidence of [http,scan]){
  assert.equal(evidence.schema,1);assert.equal(evidence.checkoutCommit,target.checkoutCommit);
  assert.equal(evidence.targetReceiptSha256,targetSha);
  assert.equal(evidence.publicationAuthorized,false);assert.equal(evidence.providerCallsMade,false);
  assert.deepEqual(Object.keys(evidence.products).sort(),ids);
 }
 assert.equal(http.status,'workers-dev-local-http-not-provider-acceptance');
 assert.equal(scan.status,'current-final-target-scan-not-release-approval');
 assert.deepEqual(scan.scanner,{name:'gitleaks',version:SCANNER_VERSION,scope:'four-static-trees-and-worker-configs',defaultRules:true,suppressionsDisabled:true});
 const products={};
 for(const id of ids){
  const t=target.products[id],h=http.products[id],s=scan.products[id];
  assert.match(t.static.sha256,hex);assert.match(t.configSha256,hex);
  assert.ok(Number.isSafeInteger(t.static.files)&&t.static.files>=2);
  assert.ok(Number.isSafeInteger(t.static.bytes)&&t.static.bytes>0);
  assert.deepEqual(Object.keys(h).sort(),['bytes','hiddenPolicyFiles','served','staticSha256']);
  assert.deepEqual(Object.keys(s).sort(),['configSha256','result','scannedFiles','staticSha256']);
  assert.equal(h.staticSha256,t.static.sha256);assert.equal(s.staticSha256,t.static.sha256);assert.equal(s.configSha256,t.configSha256);
  assert.equal(h.hiddenPolicyFiles,1);assert.equal(h.served,t.static.files-1);
  assert.ok(Number.isSafeInteger(h.bytes)&&h.bytes>0&&h.bytes<t.static.bytes);
  assert.equal(s.scannedFiles,t.static.files+1);assert.equal(s.result,'no-findings-reported');
  products[id]={localHttp:{served:h.served,bytes:h.bytes,hiddenPolicyFiles:1},finalTargetScan:{scannedFiles:s.scannedFiles,result:s.result}};
 }
 return products;
}
export function planIndependentReleases(registry,target,review,hashes,subdomain,http,scan){
 validateReleaseRegistry(registry);assert.equal(target.publicationAuthorized,false);assert.equal(target.providerCallsMade,false);assert.equal(review.publicationAuthorized,false);
 assert.equal(target.subdomain,subdomain);assert.match(target.checkoutCommit,/^[a-f0-9]{40}$/);assert.equal(target.checkoutCommit,review.checkoutCommit);
 assert.match(review.lockSha256,hex);assert.deepEqual(Object.keys(target.products).sort(),ids);assert.deepEqual(Object.keys(review.products).sort(),ids);
 assert.deepEqual(Object.keys(hashes).sort(),['finalScan','fourSite','localHttp','notes','registry','target']);
 for(const k of Object.keys(hashes))assert.match(hashes[k],hex);
 const evidence=validateTargetEvidence(target,http,scan,hashes.target);
 assert.equal(target.fourSiteReviewSha256,hashes.fourSite);
 const products={};
 for(const id of ids){
  const p=registry.products[id],t=target.products[id],r=review.products[id];
  assert.deepEqual(t.static,r.static);assert.equal(t.origin,r.origin);assert.match(t.static.sha256,hex);assert.match(t.configSha256,hex);
  assert.ok(Number.isSafeInteger(t.static.files)&&t.static.files>0);assert.equal(r.assetReviewRows,t.static.files);
  products[id]={proposedVersion:p.proposedVersion,proposedGitTag:p.tagPrefix+p.proposedVersion,previousPublishedVersion:null,releaseHistoryVerified:false,origin:t.origin,workerName:t.name,static:t.static,configSha256:t.configSha256,assetReviewRows:r.assetReviewRows,technicalEvidence:evidence[id],status:'proposal-not-approved',requiresVerifiedApplicationOrigins:id==='product-portal'};
 }
 return {schema:1,status:'independent-release-plans-not-authorized',checkoutCommit:target.checkoutCommit,lockSha256:review.lockSha256,offlineFixture:subdomain===offlineWorkersFixtureAccount,publicationAuthorized:false,providerCallsMade:false,gitTagsCreated:false,receiptHashes:hashes,products,evidenceLimitations:['Stored technical evidence is unsigned; compare with independently retained CI metadata and rerun HTTP/scan verification before operator approval.','Local HTTP and credential-pattern scans do not establish actual provider behavior, comprehensive security or legal clearance.'],remainingGates:['Verify actual existing Git tags/releases and provider deployments for each product before choosing a final version.','Complete actual rights, security, device, account and provider acceptance; confirm exact target and product-specific authorization.','For portal, verify all three application origins before publication.','Create namespaced tag and record actual deployment only after separately authorized verified publication.']};
}
export function buildIndependentReleasePlans(base=root,subdomain){
 const dist=join(base,'dist'),registryBytes=read(join(base,registryPath),16384),notes=read(join(base,notesPath),65536);
 const registry=JSON.parse(registryBytes),review=buildFourSiteReview(base),reviewBytes=read(join(dist,'four-site-final-review.json'));
 assert.deepEqual(reviewBytes,encode(review));
 const target=verifyWorkersDevReview(base,subdomain,()=>review),targetBytes=read(join(dist,'workers-dev-review/receipt.json'));
 assert.deepEqual(targetBytes,encode(target));
 const httpBytes=read(join(dist,'workers-dev-http-evidence.json'),65536),scanBytes=read(join(dist,'workers-dev-scan-evidence.json'),65536);
 const http=JSON.parse(httpBytes),scan=JSON.parse(scanBytes);
 assert.deepEqual(httpBytes,encode(http));assert.deepEqual(scanBytes,encode(scan));
 return planIndependentReleases(registry,target,review,{registry:digest(registryBytes),notes:digest(notes),target:digest(targetBytes),fourSite:digest(reviewBytes),localHttp:digest(httpBytes),finalScan:digest(scanBytes)},subdomain,http,scan);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [action,subdomain]=process.argv.slice(2);assert.equal(process.argv.length,4);assert.ok(['write','verify'].includes(action));
 const out=join(root,'dist','independent-product-release-plans.json'),record=buildIndependentReleasePlans(root,subdomain),bytes=encode(record);
 if(action==='write')writeFileSync(out,bytes,{flag:'wx',mode:0o600});else assert.deepEqual(read(out),bytes);
 console.log('INDEPENDENT_PRODUCT_RELEASE_PLANS '+JSON.stringify({sha256:digest(bytes),checkoutCommit:record.checkoutCommit,offlineFixture:record.offlineFixture,publicationAuthorized:false,products:Object.fromEntries(ids.map(id=>[id,record.products[id].proposedGitTag]))}));
}
