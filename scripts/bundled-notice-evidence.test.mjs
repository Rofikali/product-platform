import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {parseViteJson,parseViteMarkdown,reconcileBundle,enableDesignNoticeReport} from './bundled-notice-evidence.mjs';
test('JSON and Markdown retain exact identity and notice presence',()=>{
 const rows=[{name:'@test/example',version:'1.2.3',identifier:'MIT',text:'Synthetic license text'},{name:'missing',version:'2.0.0',identifier:'MIT'}];
 const md='# Licenses\n\nThe app bundles dependencies which contain the following licenses:\n\n## @test/example - 1.2.3 (MIT)\n\nSynthetic license text\n\n## missing - 2.0.0 (MIT)\n';
 const expected=parseViteJson(Buffer.from(JSON.stringify(rows)));assert.deepEqual(parseViteMarkdown(Buffer.from(md)),expected);
 assert.equal(expected[0].noticeTextPresent,true);assert.equal(expected[1].noticeTextPresent,false);
 assert.throws(()=>parseViteJson(Buffer.from(JSON.stringify([rows[0],rows[0]]))));
 assert.throws(()=>parseViteMarkdown(Buffer.from('unrecognized report')));
 assert.throws(()=>parseViteJson(Buffer.from('[]')));
 const installed=[{name:'@test/example',version:'1.2.3',license:'MIT',notices:[{}]},{name:'missing',version:'2.0.0',license:'MIT',notices:[]}];
 const checked=reconcileBundle(expected,installed);assert.equal(checked[0].reviewStatus,'text-present-review-required');assert.equal(checked[1].reviewStatus,'notice-gap-review-required');
 assert.throws(()=>reconcileBundle(expected,installed.slice(0,1)));
});
test('temporary Design config insertion is exact and cannot be repeated',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-notice-config-'));
 try{const p=join(dir,'nuxt.config.ts');writeFileSync(p,'export default defineNuxtConfig({\n  devtools: { enabled: false },\n});\n');enableDesignNoticeReport(p);assert.match(readFileSync(p,'utf8'),/third-party-licenses\.json/);assert.throws(()=>enableDesignNoticeReport(p));}finally{rmSync(dir,{recursive:true,force:true});}
});
