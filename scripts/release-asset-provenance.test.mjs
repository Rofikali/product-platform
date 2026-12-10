import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {artifactRows,classifyAssets} from './release-asset-provenance.mjs';
test('Language direct public bytes match complete source baseline only',()=>{
 const bytes=Buffer.from('synthetic'),row={path:'index.html',bytes:bytes.length,sha256:'synthetic',gitBlob:gitBlobId(bytes)},record={path:'apps/language-platform/public/index.html',sha:row.gitBlob};
 assert.equal(classifyAssets('language-platform',[row],[record])[0].classification,'exact-imported-public-file');
 assert.throws(()=>classifyAssets('language-platform',[{...row,gitBlob:'changed'}],[record]));
 assert.throws(()=>classifyAssets('language-platform',[],[record]));
 assert.throws(()=>classifyAssets('language-platform',[row,{...row,path:'extra.js'}],[record]));
});
test('current direct bytes distinguish changed/new source from historical import',()=>{
 const p='apps/language-platform/public/index.html',b=Buffer.from('updated'),row={path:'index.html',bytes:b.length,sha256:'synthetic',gitBlob:gitBlobId(b)};
 const historical=[{path:p,sha:gitBlobId(Buffer.from('old'))}],live=[{path:p,sha:row.gitBlob}];
 assert.equal(classifyAssets('language-platform',[row],historical,{},live)[0].classification,'exact-current-public-file-review-required');
 assert.equal(classifyAssets('language-platform',[row],[],{},live)[0].classification,'exact-current-public-file-review-required');
 assert.throws(()=>classifyAssets('language-platform',[row],historical,{},[]));
 assert.throws(()=>classifyAssets('language-platform',[{...row,gitBlob:'wrong'}],historical,{},live));
});
test('generated and unmapped records never receive source-ownership claims',()=>{
 const base={bytes:1,sha256:'synthetic',gitBlob:'synthetic'};
 const rows=['_headers','_nuxt/third-party-licenses.json','index.html'].map(path=>({path,...base}));
 assert.deepEqual(classifyAssets('design-platform',rows,[]).map(r=>r.classification),['generated-security-policy','generated-license-report','generated-or-unmapped-review-required']);
});
test('actual file census computes exact digest and Git blob',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-asset-provenance-'));
 try{const bytes=Buffer.from('synthetic');writeFileSync(join(dir,'index.html'),bytes);const rows=artifactRows(dir);assert.equal(rows.length,1);assert.equal(rows[0].gitBlob,gitBlobId(bytes));assert.equal(rows[0].bytes,bytes.length);}finally{rmSync(dir,{recursive:true,force:true});}
});
