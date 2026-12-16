import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyWorkspacePin,verifyPinnedPdfWorkspace,verifyDocumentOnlyWorkspace,retireExcelLock} from './accounting-workspace-pin.mjs';
import {digest,gitBlobId} from './scoped-transfer-lib.mjs';
const basePolicy=Buffer.from(JSON.stringify({packages:['packages/*','apps/imgengine-free','apps/design-platform/web','apps/language-platform']})+'\n');
const policy=Buffer.from(JSON.stringify({packages:[...JSON.parse(basePolicy).packages,'apps/accounting-platform']})+'\n');
const tool="---\nlockfileVersion: '9.0'\nimporters:\n  .: {}\n";
const app="---\nlockfileVersion: '9.0'\nsettings:\n  autoInstallPeers: true\ncatalogs:\n  default: {}\noverrides:\n  vue: 3.5.47\nimporters:\n  .: {}\npackages:\n  vue@3.5.47: {}\nsnapshots:\n  vue@3.5.47: {}\n";
const base=Buffer.from(tool+app),lock=Buffer.from(tool+app.replace('packages:\n','  apps/accounting-platform: {}\npackages:\n'));
const manifest=Buffer.from('{"name":"accounting"}\n'),toolchain={node:'v24.23.0',pnpm:'12.26.0'},hex='a'.repeat(40),sha='b'.repeat(64);
const pin={schema:1,status:'verified-four-product-development-candidate-not-root-cutover',publicationAuthorized:false,base:{lockSha256:digest(base),policySha256:digest(basePolicy)},candidate:{lockSha256:digest(lock),policySha256:digest(policy),lockBytes:lock.length,policyBytes:policy.length,manifestGitBlob:gitBlobId(manifest),counts:{importers:{existing:1,added:1},packages:{existing:1,added:0},snapshots:{existing:1,added:0}}},toolchain,evidence:{parity:{pr:1,run:2,job:3,merge:hex},accounting:{pr:4,run:5,job:6,artifact:7,archiveBytes:8,head:hex,checkout:hex,merge:hex,archiveSha256:sha,sourceInventorySha256:sha}}};
const args=[base,basePolicy,lock,policy,manifest,toolchain];
test('accepted exact bytes and toolchain produce non-publication receipt',()=>{
 const result=verifyWorkspacePin(pin,...args);
 assert.equal(result.lockSha256,digest(lock));assert.equal(result.publicationAuthorized,false);
});
test('any base, candidate, policy, manifest or toolchain drift fails closed',()=>{
 for(let i=0;i<5;i++){const mutated=[...args];mutated[i]=Buffer.concat([mutated[i],Buffer.from(' ')]);assert.throws(()=>verifyWorkspacePin(pin,...mutated));}
 assert.throws(()=>verifyWorkspacePin(pin,...args.slice(0,5),{...toolchain,pnpm:'different'}));
 assert.throws(()=>verifyWorkspacePin({...pin,publicationAuthorized:true},...args));
 assert.throws(()=>verifyWorkspacePin({...pin,candidate:{...pin.candidate,counts:{}}},...args));
});

test('committed development lock and policy exactly match accepted artifact bytes',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url));
 const dir='migration/accounting-workspace-verified/';
 const actual=JSON.parse(read(dir+'pin.json'));
 const lock=read(dir+'pnpm-lock.yaml'),policy=read(dir+'pnpm-workspace.yaml');
 const result=verifyWorkspacePin(actual,read('pnpm-lock.yaml'),read('pnpm-workspace.yaml'),lock,policy,read('migration/accounting-pdf-workspace-verified/predecessor-manifest.json'),actual.toolchain);
 assert.equal(gitBlobId(lock),'bd490b25b2466a4fd029be55a57baa216d8e689d');
 assert.equal(gitBlobId(policy),'991512441a08bf2b9625b5975090fbd8db6d3bc7');
 assert.equal(result.publicationAuthorized,false);
});


test('PDF runtime candidate uses exact independently recovered artifact lock',()=>{
 const base=new URL('../',import.meta.url).pathname;
 const result=verifyPinnedPdfWorkspace(base,'12.26.0',new URL('../migration/accounting-pdf-workspace-verified/pdf-manifest.json',import.meta.url).pathname);
 assert.equal(result.lockSha256,'3182d79e750401622185d3713d1edc9a9263460d58ef3682e164ef78ee68c0d7');assert.equal(result.publicationAuthorized,false);
});

test('document-only retirement preserves root and predecessor PDF lock',()=>{
 const base=new URL('../',import.meta.url).pathname;
 const result=verifyDocumentOnlyWorkspace(base,'12.26.0');assert.equal(result.publicationAuthorized,false);assert.equal(result.removed.length,3);
 const old=readFileSync(new URL('../migration/accounting-pdf-workspace-verified/pnpm-lock.yaml',import.meta.url));
 assert.throws(()=>retireExcelLock(retireExcelLock(old)));
});
