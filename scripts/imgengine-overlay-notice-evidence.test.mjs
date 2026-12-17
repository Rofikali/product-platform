import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addedOverlayPackages,registryTarball,noticeMembers,checkRegistryMetadata} from './imgengine-overlay-notice-evidence.mjs';
import {applyHistoricalImgengineSecurityOverlay} from './product-workspace.mjs';
test('exact pinned overlay delta covers every added identity, including other platform bindings',()=>{
 const original=readFileSync(new URL('../migration/original-workspace/apps/imgengine-free/pnpm-lock.yaml',import.meta.url));
 const effective=applyHistoricalImgengineSecurityOverlay(original),delta=addedOverlayPackages(original,effective);
 assert.equal(delta.length,25);assert.equal(delta.filter(p=>p.inspectArchive).length,11);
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
