import test from 'node:test';
import assert from 'node:assert/strict';
import {preservePdfExtension,inspectPdfExtension,compareAdmission,inspectAdmission,preserveAdmission,verifyAdmissionReceipt} from './accounting-admission-delta.mjs';
const policy={packages:['packages/*','apps/imgengine-free','apps/design-platform/web','apps/language-platform'],ignoreScripts:true,strictPeerDependencies:true};
const encode=x=>Buffer.from(JSON.stringify(x)+'\n');
const tool="---\nlockfileVersion: '9.0'\nimporters:\n  .: {}\npackages:\n  pnpm@12.26.0: {}\nsnapshots:\n  pnpm@12.26.0: {}\n";
const app="---\nlockfileVersion: '9.0'\nsettings:\n  autoInstallPeers: true\ncatalogs:\n  default: {}\noverrides:\n  vue: 3.5.47\nimporters:\n  .: {}\n  apps/imgengine-free:\n    dependencies:\n      vue:\n        version: 3.5.47\npackages:\n  vue@3.5.47:\n    resolution: {integrity: sha512-example}\nsnapshots:\n  vue@3.5.47: {}\n";
const base=Buffer.from(tool+app);
const next=Buffer.from(tool+app.replace('packages:\n  vue@3.5.47:', '  apps/accounting-platform: {}\npackages:\n  accounting-dependency@1.0.0: {}\n  vue@3.5.47:').replace('snapshots:\n  vue@3.5.47:', 'snapshots:\n  accounting-dependency@1.0.0: {}\n  vue@3.5.47:'));
const candidate={...policy,packages:[...policy.packages,'apps/accounting-platform']};
const verify=(lock=next,p=candidate)=>compareAdmission(base,lock,encode(policy),encode(p));
test('additive lock admits only Accounting importer and additive resolution blocks',()=>{
 const r=verify();
 assert.deepEqual(r.counts.importers,{existing:2,added:1,addedKeys:['apps/accounting-platform']});
 assert.equal(r.counts.packages.added,1);assert.equal(r.counts.snapshots.added,1);
 assert.equal(r.publicationAuthorized,false);
});
test('existing dependency, tool, settings, importer or policy drift fails closed',()=>{
 for(const text of [
   next.toString().replace('version: 3.5.47','version: 3.5.48'),
   next.toString().replace('sha512-example','sha512-other'),
   next.toString().replace('  vue@3.5.47: {}\n',''),
   next.toString().replace('pnpm@12.26.0','pnpm@12.26.1'),
   next.toString().replace('autoInstallPeers: true','autoInstallPeers: false'),
   next.toString().replace('apps/accounting-platform','apps/unknown'),
   next.toString().replace('  apps/accounting-platform: {}','  apps/accounting-platform: {}\n  apps/accounting-platform: {}'),
   next.toString().replace('---\n',''),
   next.toString().replace('  vue@3.5.47:\n    resolution:', '  vue@3.5.47:\n    resolution: evil\n    resolution:')
 ])assert.throws(()=>verify(Buffer.from(text)));
 assert.throws(()=>verify(next,{...candidate,ignoreScripts:false}));
 assert.throws(()=>verify(next,{...candidate,packages:[...candidate.packages,'apps/other']}));
});

test('isolated report identifies exact drift while strict admission remains blocked',()=>{
 const changed=Buffer.from(next.toString().replace('version: 3.5.47','version: 3.5.48').replace('sha512-example','sha512-other'));
 const result=inspectAdmission(base,changed,encode(policy),encode(candidate));
 assert.equal(result.status,'blocked-existing-dependency-drift');
 assert.equal(result.additive,false);
 assert.equal(result.publicationAuthorized,false);
 assert.deepEqual(result.drift.importers.changed,['apps/imgengine-free']);
 assert.deepEqual(result.drift.packages.changed,['vue@3.5.47']);
 assert.throws(()=>compareAdmission(base,changed,encode(policy),encode(candidate)),/canonical admission blocked/);
 assert.throws(()=>inspectAdmission(base,changed,encode(policy),encode({...candidate,ignoreScripts:false})));
});

test('pinned pnpm explicit snapshot key syntax is compared without losing long peer records',()=>{
 const key="'@nuxt/vite-server@4.6.4("+ 'peer@1.0.0('.repeat(110)+'base'+')'.repeat(110)+")'";
 const block="  ? "+key+"\n  : dependencies:\n      vue: 3.5.47\n";
 const old=Buffer.from(base.toString()+block),candidateLock=Buffer.from(next.toString()+block);
 assert.equal(compareAdmission(old,candidateLock,encode(policy),encode(candidate)).additive,true);
 const changed=Buffer.from(next.toString()+block.replace('vue: 3.5.47','vue: 3.5.48'));
 assert.deepEqual(inspectAdmission(old,changed,encode(policy),encode(candidate)).drift.snapshots.changed,[key]);
 assert.throws(()=>compareAdmission(old,changed,encode(policy),encode(candidate)),/canonical admission blocked/);
 for(const bad of [block.replace('  : dependencies:','  : unknown:'),block.split('\n')[0]+'\n',block+block,block+"  "+key+": {}\n"])assert.throws(()=>inspectAdmission(old,Buffer.from(next.toString()+bad),encode(policy),encode(candidate)));
});

test('preserved candidate retains original peer contexts and only adds Accounting resolution records',()=>{
 const old=Buffer.from(base.toString().replace('  vue@3.5.47: {}\n','  vue@3.5.47: {}\n  old-peer@1.0.0: {}\n'));
 const generated=Buffer.from(next.toString().replace('version: 3.5.47','version: 3.5.48')+'  new-peer@1.0.0: {}\n');
 const drift=inspectAdmission(old,generated,encode(policy),encode(candidate));
 assert.equal(drift.additive,false);
 assert.deepEqual(drift.drift.snapshots.removed,['old-peer@1.0.0']);
 const preserved=preserveAdmission(old,generated,encode(policy),encode(candidate));
 const report=compareAdmission(old,preserved,encode(policy),encode(candidate));
 assert.equal(report.additive,true);
 assert.ok(preserved.toString().includes('version: 3.5.47'));
 assert.ok(!preserved.toString().includes('version: 3.5.48'));
 assert.ok(preserved.toString().includes('  old-peer@1.0.0: {}'));
 assert.ok(preserved.toString().includes('  new-peer@1.0.0: {}'));
 assert.deepEqual(preserveAdmission(old,generated,encode(policy),encode(candidate)),preserved);
 assert.throws(()=>preserveAdmission(old,Buffer.from(generated.toString().replace('sha512-example','sha512-other')),encode(policy),encode(candidate)),/conflicting existing packages/);
 assert.throws(()=>preserveAdmission(old,Buffer.from(generated.toString().replace('  vue@3.5.47: {}','  vue@3.5.47:\n    dependencies:\n      foo: 1.0.0')),encode(policy),encode(candidate)),/conflicting existing snapshots/);
});

test('preserved-lock receipt binds exact checkout, source, toolchain and lock without release authority',()=>{
 const expected={checkoutCommit:'a'.repeat(40),node:'v24.23.0',pnpm:'12.26.0',lockSha256:'b'.repeat(64),policySha256:'c'.repeat(64),accountingSourceSha256:'d'.repeat(64)};
 const receipt={schema:1,status:'isolated-accounting-not-canonical-admission',publicationAuthorized:false,...expected};
 assert.deepEqual(verifyAdmissionReceipt(receipt,expected),receipt);
 for(const key of Object.keys(expected))assert.throws(()=>verifyAdmissionReceipt({...receipt,[key]:'wrong'},expected),/admission receipt mismatch/);
 assert.throws(()=>verifyAdmissionReceipt({...receipt,publicationAuthorized:true},expected));
 assert.throws(()=>verifyAdmissionReceipt({...receipt,unexpected:true},expected));
 assert.throws(()=>verifyAdmissionReceipt({...receipt,status:'production-approved'},expected));
});


test('PDF extension allows only the exact Accounting runtime dependency and additive lock blocks',()=>{
 const accepted=Buffer.from(next.toString().replace('  apps/accounting-platform: {}','  apps/accounting-platform:\n    dependencies:\n      accounting-dependency:\n        specifier: 1.0.0\n        version: 1.0.0'));
 const proposed=Buffer.from(accepted.toString().replace('        version: 1.0.0\npackages:','        version: 1.0.0\n      pdfjs-dist:\n        specifier: 6.5.438\n        version: 6.5.438\npackages:').replace('packages:\n  accounting-dependency@','packages:\n  pdfjs-dist@6.5.438: {}\n  accounting-dependency@').replace('snapshots:\n  accounting-dependency@','snapshots:\n  pdfjs-dist@6.5.438: {}\n  accounting-dependency@'));
 const report=inspectPdfExtension(accepted,proposed);
 assert.equal(report.additive,true);assert.equal(report.publicationAuthorized,false);
 assert.deepEqual(report.counts.packages.addedKeys,['pdfjs-dist@6.5.438']);
 assert.equal(inspectPdfExtension(accepted,Buffer.from(proposed.toString().replace('version: 3.5.47','version: 3.5.48'))).additive,false);
 assert.equal(inspectPdfExtension(accepted,Buffer.from(proposed.toString().replace('version: 1.0.0','version: 1.0.1'))).additive,false);
 assert.equal(inspectPdfExtension(accepted,Buffer.from(proposed.toString().replace('sha512-example','sha512-changed'))).additive,false);
 assert.throws(()=>inspectPdfExtension(accepted,Buffer.from(proposed.toString().replace('specifier: 6.5.438','specifier: ^6.5.438'))));
 assert.throws(()=>inspectPdfExtension(accepted,Buffer.from(proposed.toString().replace('pdfjs-dist@6.5.438: {}','other@6.5.438: {}'))));
});


test('PDF preservation retains accepted unrelated peer contexts and rejects unexpected changes',()=>{
 const accepted=Buffer.from(next.toString().replace('  apps/accounting-platform: {}','  apps/accounting-platform:\n    dependencies:\n      accounting-dependency:\n        specifier: 1.0.0\n        version: 1.0.0')+'  old-peer@1.0.0: {}\n');
 const generated=Buffer.from(accepted.toString().replace('version: 3.5.47','version: 3.5.48').replace('        version: 1.0.0\npackages:','        version: 1.0.0\n      pdfjs-dist:\n        specifier: 6.5.438\n        version: 6.5.438\npackages:').replace('packages:\n  accounting-dependency@','packages:\n  pdfjs-dist@6.5.438: {}\n  accounting-dependency@').replace('snapshots:\n  accounting-dependency@','snapshots:\n  pdfjs-dist@6.5.438: {}\n  accounting-dependency@').replace('  old-peer@1.0.0: {}\n','')+'  new-peer@1.0.0: {}\n');
 assert.equal(inspectPdfExtension(accepted,generated).additive,false);
 const preserved=preservePdfExtension(accepted,generated);
 assert.equal(inspectPdfExtension(accepted,preserved).additive,true);
 assert.ok(preserved.toString().includes('version: 3.5.47'));
 assert.ok(!preserved.toString().includes('version: 3.5.48'));
 assert.ok(preserved.toString().includes('  old-peer@1.0.0: {}'));
 assert.ok(preserved.toString().includes('  new-peer@1.0.0: {}'));
 assert.deepEqual(preservePdfExtension(accepted,generated),preserved);
 assert.deepEqual(preservePdfExtension(accepted,preserved),preserved);
 for(const text of [
  generated.toString().replace('version: 1.0.0','version: 1.0.1'),
  generated.toString().replace('sha512-example','sha512-other'),
  generated.toString().replace('  vue@3.5.47: {}','  vue@3.5.47:\n    dependencies:\n      foo: 1.0.0'),
  generated.toString().replace('  vue@3.5.47:\n    resolution: {integrity: sha512-example}\n',''),
 ])assert.throws(()=>preservePdfExtension(accepted,Buffer.from(text)));
});
