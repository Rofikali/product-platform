import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sourceIdentity,verifySourceFile,addedOverlayPackages,registryTarball,noticeMembers,checkRegistryMetadata} from './imgengine-overlay-notice-evidence.mjs';
import {applyHistoricalImgengineSecurityOverlay} from './product-workspace.mjs';
test('exact pinned overlay delta covers every added identity, including other platform bindings',()=>{
 const original=readFileSync(new URL('../migration/original-workspace/apps/imgengine-free/pnpm-lock.yaml',import.meta.url));
 const effective=applyHistoricalImgengineSecurityOverlay(original),delta=addedOverlayPackages(original,effective);
 assert.equal(delta.length,25);assert.equal(delta.filter(p=>p.inspectArchive).length,25);
 assert.ok(delta.some(p=>p.name==='vite'&&p.version==='8.3.7'));
 assert.ok(delta.some(p=>p.name==='@rolldown/binding-wasm32-wasi'&&p.inspectArchive));
 assert.throws(()=>addedOverlayPackages(original,Buffer.from(effective.toString().replace('vite@8.3.7:','vite@8.3.8:'))));
});
test('exact package identity and integrity, registry-only archive URL, bounded notice members',()=>{
 const spec={name:'test',version:'1.0.0',integrity:'sha512-synthetic'};
 const meta={name:'test',version:'1.0.0',license:'MIT',dist:{integrity:spec.integrity,tarball:'https://registry.npmjs.org/test/-/test-1.0.0.tgz'}};
 assert.equal(checkRegistryMetadata(spec,meta).license,'MIT');
 assert.throws(()=>checkRegistryMetadata(spec,{...meta,version:'1.0.1'}));
 assert.throws(()=>checkRegistryMetadata(spec,{...meta,dist:{...meta.dist,integrity:'different'}}));
 for(const url of ['http://registry.npmjs.org/a.tgz','https://example.org/a.tgz','https://registry.npmjs.org/a.tgz?x=1','https://user@registry.npmjs.org/a.tgz'])assert.throws(()=>registryTarball(url));
 assert.deepEqual(noticeMembers('package/package.json\npackage/LICENSE.md\npackage/NOTICE\npackage/nested/LICENSE\n../LICENSE\n'),['package/LICENSE.md','package/NOTICE']);
 assert.throws(()=>noticeMembers('package/LICENSE\n'));assert.throws(()=>noticeMembers('package/package.json\npackage/LICENSE\npackage/LICENSE\n'));
});

test('release evidence separates absent, conflicting and matching registry revisions',()=>{
 const pkg='@napi-rs/wasm-runtime',version='1.2.6',release='4fff029f67693d08be0ff16818eb9ead2637a99e';
 assert.equal(sourceIdentity(pkg,version,release).comparison,'matches');
 assert.equal(sourceIdentity(pkg,version,'f'.repeat(40)).comparison,'differs');
 for(const head of [undefined,null,'short','https://example.org'])assert.equal(sourceIdentity(pkg,version,head).comparison,'unavailable');
 for(const target of ['linux-x64-gnu','wasm32-wasi','win32-x64-msvc']){
   const s=sourceIdentity('@rolldown/binding-'+target,'1.2.19',null);
   assert.equal(s.repo,'rolldown/rolldown');assert.equal(s.commit,'b9c75ddc8bd50f2c1a4c7be0b548bdab5cba85ab');
 }
 assert.equal(sourceIdentity('vite','8.3.7',release),null);
 assert.throws(()=>sourceIdentity(pkg,'1.2.7',release));
 assert.throws(()=>sourceIdentity('@rolldown/binding-fake','1.2.19',release));
 for(let index=0;index<5;index++)assert.throws(()=>verifySourceFile(index,Buffer.from('altered')),/upstream bytes/);
 assert.throws(()=>verifySourceFile(5,Buffer.alloc(0)),/invalid source index/);
});
