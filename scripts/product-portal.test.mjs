import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {renderPortal,buildPortal,headers} from './product-portal.mjs';
test('portal uses only explicit independent loopback product links and local styles',()=>{
 const html=renderPortal();assert.deepEqual([...html.matchAll(/href="(http:[^"]+)"/g)].map(x=>x[1]),['http://127.0.0.1:4101/','http://127.0.0.1:4102/','http://127.0.0.1:4103/']);
 assert.ok(!/<(?:script|iframe|form)\b|https:|localStorage|sessionStorage/.test(html));assert.match(headers,/default-src 'none'/);assert.match(headers,/noindex, nofollow/);
});
test('portal exports exact shared CSS with deterministic digest and refuses overwrite',()=>{
 const root=mkdtempSync(join(tmpdir(),'pp-portal-test-'));
 try{const a=join(root,'a'),b=join(root,'b');assert.deepEqual(buildPortal(a),buildPortal(b));assert.deepEqual(readdirSync(a).sort(),['_headers','index.html','portal.css','styles.css','tokens.css']);assert.equal(readFileSync(join(a,'styles.css'),'utf8'),readFileSync(new URL('../packages/design-system/styles.css',import.meta.url),'utf8'));assert.throws(()=>buildPortal(a));}finally{rmSync(root,{recursive:true,force:true});}
});
