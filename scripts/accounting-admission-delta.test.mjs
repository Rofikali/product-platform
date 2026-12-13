import test from 'node:test';
import assert from 'node:assert/strict';
import {compareAdmission,inspectAdmission} from './accounting-admission-delta.mjs';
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
