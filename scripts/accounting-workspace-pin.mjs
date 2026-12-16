import assert from 'node:assert/strict';
import {readFileSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {compareAdmission,inspectPdfExtension} from './accounting-admission-delta.mjs';
import {digest,gitBlobId} from './scoped-transfer-lib.mjs';

export const pinPath='migration/accounting-workspace-verified/pin.json';
const hex=(v,n)=>assert.match(v,new RegExp('^[a-f0-9]{'+n+'}$'));
const regular=(p,max)=>{const st=lstatSync(p);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=max,'unsafe pinned workspace input');const b=readFileSync(p);assert.equal(b.length,st.size);return b;};
export function verifyWorkspacePin(pin,baseLock,basePolicy,lock,policy,manifest,toolchain){
 assert.equal(pin.schema,1);assert.equal(pin.status,'verified-four-product-development-candidate-not-root-cutover');assert.equal(pin.publicationAuthorized,false);
 assert.deepEqual(toolchain,pin.toolchain,'pinned toolchain drift');
 assert.equal(digest(baseLock),pin.base.lockSha256,'base lock drift');
 assert.equal(digest(basePolicy),pin.base.policySha256,'base policy drift');
 assert.equal(digest(lock),pin.candidate.lockSha256,'accepted candidate lock drift');
 assert.equal(digest(policy),pin.candidate.policySha256,'accepted candidate policy drift');
 assert.equal(lock.length,pin.candidate.lockBytes);assert.equal(policy.length,pin.candidate.policyBytes);
 assert.equal(gitBlobId(manifest),pin.candidate.manifestGitBlob,'Accounting dependency manifest drift');
 const report=compareAdmission(baseLock,lock,basePolicy,policy);
 const counts=Object.fromEntries(Object.entries(report.counts).map(([k,v])=>[k,{existing:v.existing,added:v.added}]));
 assert.deepEqual(counts,pin.candidate.counts);
 const {parity,accounting}=pin.evidence;
 for(const v of [parity.merge,accounting.head,accounting.checkout,accounting.merge])hex(v,40);
 for(const v of [accounting.archiveSha256,accounting.sourceInventorySha256])hex(v,64);
 for(const v of [parity.pr,parity.run,parity.job,accounting.pr,accounting.run,accounting.job,accounting.artifact,accounting.archiveBytes])assert.ok(Number.isSafeInteger(v)&&v>0);
 return {schema:1,status:pin.status,lockSha256:report.candidateLockSha256,policySha256:report.candidatePolicySha256,counts,publicationAuthorized:false};
}
export function verifyPinnedWorkspace(base,candidate,pnpm,manifestPath=join(candidate,'apps/accounting-platform/package.json')){
 const pin=JSON.parse(regular(join(base,pinPath),16384));
 return verifyWorkspacePin(pin,regular(join(base,'pnpm-lock.yaml'),1024*1024),regular(join(base,'pnpm-workspace.yaml'),65536),regular(join(candidate,'pnpm-lock.yaml'),1024*1024),regular(join(candidate,'pnpm-workspace.yaml'),65536),regular(manifestPath,65536),{node:process.version,pnpm});
}

export const pdfPinDirectory='migration/accounting-pdf-workspace-verified';
export function verifyPinnedPdfWorkspace(base,pnpm,manifestPath=join(base,'apps/accounting-platform/package.json')){
 const dir=join(base,pdfPinDirectory),old=join(base,'migration/accounting-workspace-verified');
 const pin=JSON.parse(regular(join(dir,'pin.json'),16384)),manifest=regular(manifestPath,65536);
 const prior=regular(join(dir,'predecessor-manifest.json'),65536);
 const previous=verifyPinnedWorkspace(base,old,pnpm,join(dir,'predecessor-manifest.json'));
 assert.equal(pin.schema,1);assert.equal(pin.status,'verified-pdf-workspace-proposal-development-only');assert.equal(pin.publicationAuthorized,false);
 assert.equal(pin.version,'6.5.438');assert.deepEqual(pin.toolchain,{node:process.version,pnpm});
 const lock=regular(join(dir,'pnpm-lock.yaml'),1024*1024),oldLock=regular(join(old,'pnpm-lock.yaml'),1024*1024);
 assert.equal(digest(oldLock),pin.predecessorLockSha256);assert.equal(previous.lockSha256,pin.predecessorLockSha256);
 assert.equal(digest(lock),pin.lockSha256);assert.equal(lock.length,pin.lockBytes);assert.equal(gitBlobId(lock),pin.lockGitBlob);
 assert.equal(digest(manifest),pin.manifestSha256);assert.equal(gitBlobId(manifest),pin.manifestGitBlob);
 const expected=JSON.parse(prior);assert.ok(!Object.hasOwn(expected.dependencies,'pdfjs-dist'));expected.dependencies['pdfjs-dist']=pin.version;
 assert.deepEqual(JSON.parse(manifest),expected,'unexpected manifest extension');
 const report=inspectPdfExtension(oldLock,lock,pin.version);assert.ok(report.additive);
 assert.deepEqual(Object.fromEntries(Object.entries(report.counts).map(([k,v])=>[k,{existing:v.existing,added:v.added}])),pin.counts);
 assert.equal(previous.policySha256,pin.policySha256);
 assert.deepEqual(pin.assets.map(a=>a.path),['pdf.mjs','pdf.worker.mjs','LICENSE']);
 for(const a of pin.assets){hex(a.sha256,64);assert.ok(Number.isSafeInteger(a.bytes)&&a.bytes>0&&a.bytes<=25*1024*1024);}
 for(const h of [pin.evidence.head,pin.evidence.checkout,pin.evidence.merge])hex(h,40);
 for(const h of [pin.evidence.archiveSha256,pin.evidence.receiptSha256])hex(h,64);
 for(const n of ['pr','run','job','artifact','archiveBytes'])assert.ok(Number.isSafeInteger(pin.evidence[n])&&pin.evidence[n]>0);
 return {schema:1,status:pin.status,lockSha256:pin.lockSha256,policySha256:pin.policySha256,publicationAuthorized:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv[2]==='--pdf'){assert.equal(process.argv.length,5);console.log('ACCOUNTING_PDF_WORKSPACE_PIN_PASS '+JSON.stringify(verifyPinnedPdfWorkspace(...process.argv.slice(3))));process.exit(0);}
 assert.ok([5,6].includes(process.argv.length));
 console.log('ACCOUNTING_DURABLE_WORKSPACE_PIN_PASS '+JSON.stringify(verifyPinnedWorkspace(...process.argv.slice(2))));
}
