import {test} from 'node:test';
import assert from 'node:assert/strict';
import {identifyFormat,makeRow} from './asset-rights-inventory.mjs';
import {digest} from './scoped-transfer-lib.mjs';
test('magic signatures do not grant rights or trust extension',()=>{
 for(const [path,bytes,category,status] of [
 ['a.woff2',Buffer.from('wOF2'),'font','matches-extension'],
 ['a.js',Buffer.from('0061736d01000000','hex'),'wasm','signature-without-matching-extension'],
 ['a.png',Buffer.from('not a png'),'image','extension-signature-mismatch'],
 ['a.pdf',Buffer.from('%PDF-1.7'),'document-or-archive','matches-extension'],
 ['a.svg',Buffer.from('<svg/>'),'image','not-signature-checked'],
 ['_headers',Buffer.from('policy'),'provider-policy','not-signature-checked'],
 ['opaque',Buffer.from('unknown'),'unclassified','not-signature-checked']
 ]){const f=identifyFormat(path,bytes);assert.equal(f.category,category);assert.equal(f.signatureStatus,status);}
});
test('exact bytes required and source provenance never implies clearance',()=>{
 const b=Buffer.from('hello'),row={path:'dictionary.json',bytes:b.length,sha256:digest(b),sourcePath:'apps/language-platform/public/dictionary.json',classification:'exact-imported-public-file'};
 assert.equal(makeRow(row,b).reviewStatus,'pending-review');
 assert.equal(makeRow(row,b).reviewTask,'verify-data-text-and-embedded-content-rights');
 assert.throws(()=>makeRow(row,Buffer.from('world')));
});
