import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,symlinkSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {inventory,auditSummary,advisoryRecords} from './native-free-static-evidence.mjs';
const fixture=fn=>{const root=realpathSync(mkdtempSync(join(tmpdir(),'dp-static-')));try{writeFileSync(join(root,'index.html'),'<!doctype html>');fn(root);}finally{rmSync(root,{recursive:true,force:true});}};
test('canonical digest, exact counts and deterministic order',()=>fixture(root=>{
 mkdirSync(join(root,'_nuxt'));writeFileSync(join(root,'_nuxt','a.js'),'abc');
 const a=inventory(root);assert.equal(a.files,2);assert.equal(a.bytes,18);
 assert.equal(a.treeSha256,inventory(root).treeSha256);
 writeFileSync(join(root,'_nuxt','a.js'),'abd');assert.notEqual(a.treeSha256,inventory(root).treeSha256);
}));
test('deny unexpected files, symlinks and native binaries',()=>{
 for(const name of ['.env','_worker.js','design_wasm.js','a.wasm','secret.pem','package.json'])fixture(root=>{writeFileSync(join(root,name),'x');assert.throws(()=>inventory(root));});
 fixture(root=>{symlinkSync(join(root,'index.html'),join(root,'alias.html'));assert.throws(()=>inventory(root));});
});
test('audit threshold separate from diagnostic execution',()=>{
 const v={info:0,low:2,moderate:5,high:0,critical:0};const report={metadata:{vulnerabilities:v}};
 const r=auditSummary(report,1);assert.equal(r.publicationThresholdBlocked,true);assert.equal(r.canonicalHighThresholdBlocked,false);
 assert.throws(()=>auditSummary(report,0));assert.throws(()=>auditSummary({},1));assert.throws(()=>auditSummary({metadata:{vulnerabilities:{...v,moderate:-1}}},1));
 assert.equal(auditSummary({metadata:{vulnerabilities:{low:0,moderate:0,high:0,critical:0}}},0).publicationThresholdBlocked,false);
});

test('sanitized advisory details preserve identities and omit raw paths and URLs',()=>{
 const report={metadata:{vulnerabilities:{info:0,low:0,moderate:1,high:0,critical:0}},advisories:{'1234':{module_name:'minimatch',severity:'moderate',github_advisory_id:'GHSA-abcd-efgh-ijkl',vulnerable_versions:'<11.0.8',patched_versions:'>=11.0.8',url:'https://example.invalid/private',findings:[{paths:['private/path']}]}}};
 const audit=auditSummary(report,1);
 assert.deepEqual(advisoryRecords(report,audit),[{id:'1234',package:'minimatch',severity:'moderate',ghsa:'GHSA-abcd-efgh-ijkl',affected:'<11.0.8',patched:'>=11.0.8'}]);
 for(const bad of [{...report,advisories:{}},{...report,advisories:null},{...report,advisories:{'invalid/path':report.advisories['1234']}},{...report,advisories:{'1234':{...report.advisories['1234'],module_name:'bad/path'}}}])assert.throws(()=>advisoryRecords(bad,audit));
 const clean={metadata:{vulnerabilities:{low:0,moderate:0,high:0,critical:0}}};
 assert.deepEqual(advisoryRecords(clean,auditSummary(clean,0)),[]);
});
