import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,lstatSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {verifyCanonicalRoot} from './canonical-root-workspace.mjs';
import {readCurrentApps,summarizeCurrentApps} from './current-app-source.mjs';
import {verifyUnifiedProducts} from './unified-product-export.mjs';
import {stageProvider,verifyProvider} from './cloudflare-static-preflight.mjs';
import {buildProvenance} from './release-asset-provenance.mjs';
import {parsePdfWorkerReport} from './pdf-worker-notice-evidence.mjs';
import {parseViteJson,parseViteMarkdown} from './bundled-notice-evidence.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),ids=['design-platform','imgengine-free','language-platform'];
const reports={'design-platform':['_nuxt/third-party-licenses.json',parseViteJson],'imgengine-free':['_nuxt/third-party-licenses.txt',parseViteMarkdown]};
function regular(p,max=1024*1024){const s=lstatSync(p);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max);const b=readFileSync(p);assert.equal(b.length,s.size);return b;}
const encode=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
export function checkBundleReport(id,record,bytes,staticSha){
 assert.ok(Object.hasOwn(reports,id));const [path,parse]=reports[id];
 assert.equal(record.reportPath,path);assert.equal(record.reportSha256,digest(bytes));assert.equal(record.staticSha256,staticSha);
 const parsed=parse(bytes);assert.equal(record.reportedIdentities,parsed.length);assert.equal(record.rows.length,parsed.length);
 const keys=['name','version','identifier','noticeTextPresent','noticeTextSha256'];
 let gaps=0;
 for(let i=0;i<parsed.length;i++){
  const row=record.rows[i];assert.deepEqual(Object.fromEntries(keys.map(k=>[k,row[k]])),parsed[i]);
  assert.ok(typeof row.installedConventionalNotice==='boolean');assert.ok(row.installedLicense===null||typeof row.installedLicense==='string');
  const expected=row.noticeTextPresent&&row.installedConventionalNotice?'text-present-review-required':'notice-gap-review-required';
  assert.equal(row.reviewStatus,expected);if(expected==='notice-gap-review-required')gaps++;
 }
 assert.equal(record.reportedNoticeGaps,gaps);
 return {reportedIdentities:parsed.length,reportedNoticeGaps:gaps,reportSha256:record.reportSha256};
}
export function verifyPdfWorkerRecord(record,report,adobe){
 const parsed=parsePdfWorkerReport(report,adobe);
 const {rows,...metadata}=parsed;
 assert.deepEqual(Object.fromEntries(Object.keys(metadata).map(k=>[k,record[k]])),metadata);
 assert.equal(record.rows.length,rows.length);
 let gaps=0;
 for(let i=0;i<rows.length;i++){
  const row=record.rows[i],raw=rows[i];
  assert.deepEqual(Object.fromEntries(Object.keys(raw).map(k=>[k,row[k]])),raw);
  assert.equal(row.installedLicense,raw.identifier);assert.ok(typeof row.installedConventionalNotice==='boolean');
  const status=row.installedConventionalNotice?'text-present-review-required':'notice-gap-review-required';
  assert.equal(row.reviewStatus,status);if(!row.installedConventionalNotice)gaps++;
 }
 return {reportedIdentities:rows.length,reportedNoticeGaps:gaps,fontMetrics:metadata.fontMetricNames.length,adobeNoticeSha256:metadata.adobeNoticeSha256,fontAttributionSha256:metadata.fontAttributionSha256};
}
export function verifyBundleEvidence(source,unified,bytes){
 const report=JSON.parse(bytes);assert.equal(report.schema,1);assert.equal(report.status,'bundle-evidence-not-redistribution-clearance');
 assert.equal(report.checkoutCommit,unified.checkoutCommit);assert.equal(report.lockSha256,unified.lockSha256);
 assert.equal(report.sourceReceiptSha256,digest(regular(join(source,'receipt.json'),16384)));
 assert.deepEqual(Object.keys(report.products).sort(),ids);
 const summary={};for(const [id,[path]] of Object.entries(reports))summary[id]=checkBundleReport(id,report.products[id],regular(join(source,id,'public',path),4*1024*1024),unified.products[id].static.sha256);
 summary['imgengine-free'].pdfWorker=verifyPdfWorkerRecord(report.products['imgengine-free'].pdfWorker,regular(join(source,'imgengine-free','public',reports['imgengine-free'][0]),4*1024*1024),regular(join(source,'imgengine-free','public','_nuxt/Adobe-Core14-MustRead.html.txt')));
 assert.deepEqual(report.products['language-platform'],{staticSha256:unified.products['language-platform'].static.sha256,status:'direct-static-source-and-asset-review-required'});
 return summary;
}
function checkout(base){
 const git=args=>execFileSync('git',args,{cwd:base,encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
 assert.equal(git(['status','--porcelain','--untracked-files=all']),'','release evidence requires a clean tracked checkout');
 const sha=git(['rev-parse','HEAD']).trim();assert.match(sha,/^[a-f0-9]{40}$/);return sha;
}
export function buildReleaseReview(base=root){
 const {pin}=verifyCanonicalRoot(base),commit=checkout(base),dist=join(base,'dist'),source=join(dist,'unified-products'),provider=join(dist,'cloudflare-review');
 const d=lstatSync(dist);assert.ok(d.isDirectory()&&!d.isSymbolicLink());
 const unified=verifyUnifiedProducts(source),staged=verifyProvider(source,provider);
 assert.equal(unified.checkoutCommit,commit,'candidate belongs to a different checkout');
 assert.deepEqual(unified.currentSource,summarizeCurrentApps(readCurrentApps(base)),'candidate current source differs from checkout');
 assert.equal(unified.lockSha256,pin.lock.sha256);
 const bundleBytes=regular(join(dist,'bundled-notice-evidence.json')),bundles=verifyBundleEvidence(source,unified,bundleBytes);
 const provenance=buildProvenance(source,provider,base),provenanceBytes=regular(join(dist,'release-asset-provenance.json'));
 assert.deepEqual(provenanceBytes,encode(provenance),'asset provenance is not the exact recomputed record');
 const products={};
 for(const id of ids)products[id]={unified:unified.products[id].static,provider:staged.products[id].static,scope:unified.products[id].browserScope,assetClasses:provenance.products[id].classes,bundledNotice:bundles[id]??null,providerWorkerProposal:staged.products[id].candidateWorkerName};
 return {schema:1,status:'release-review-evidence-verified-publication-blocked',checkoutCommit:commit,lockSha256:pin.lock.sha256,currentSource:unified.currentSource,publicationAuthorized:false,receiptHashes:{unified:digest(regular(join(source,'receipt.json'),16384)),provider:digest(regular(join(provider,'receipt.json'),16384)),bundledNotice:digest(bundleBytes),assetProvenance:digest(provenanceBytes)},audit:unified.audit,products,remainingGates:['Complete artifact-specific redistribution and source/data/font rights review.','Verify final full CI and physical-device acceptance; local receipt is not independent CI proof.','Verify actual Cloudflare account, billing, security, routing, headers and final exact deployment authorization.'],limitations:['Local unsigned metadata is not release authorization or a cryptographic attestation.','Installed conventional notice presence is build-time recorded evidence; this review re-parses emitted reports, not the removed installation.','Provider packages are offline candidates; no provider calls or publication.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,3);const action=process.argv[2];assert.ok(['prepare','write','verify'].includes(action));
 const dist=join(root,'dist'),source=join(dist,'unified-products'),provider=join(dist,'cloudflare-review'),prov=join(dist,'release-asset-provenance.json'),out=join(dist,'release-review.json');
 if(action==='prepare'){
  assert.ok(!existsSync(provider)&&!existsSync(prov)&&!existsSync(out),'existing review outputs: use verify or fresh build directory');
  verifyCanonicalRoot(root);const commit=checkout(root),unified=verifyUnifiedProducts(source);assert.equal(unified.checkoutCommit,commit);
  verifyBundleEvidence(source,unified,regular(join(dist,'bundled-notice-evidence.json')));
  stageProvider(source,dist);writeFileSync(prov,encode(buildProvenance(source,provider)),{flag:'wx'});
 }
 const result=buildReleaseReview(),bytes=encode(result);assert.ok(bytes.length<=1024*1024);
 if(action==='verify')assert.deepEqual(regular(out),bytes);else writeFileSync(out,bytes,{flag:'wx'});
 console.log('CONSOLIDATED_RELEASE_REVIEW '+JSON.stringify({sha256:digest(bytes),checkoutCommit:result.checkoutCommit,products:Object.keys(result.products),publicationAuthorized:false,status:result.status}));
}
