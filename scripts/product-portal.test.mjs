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

test('launcher clearly distinguishes local document persistence from application cache',()=>{
 const html=renderPortal();
 for(const phrase of ['Selected images are processed in your browser','Documents and custom dictionaries are not automatically saved','Optional offline tools cache application files only','current design can remain in this browser','Export a copy before clearing site data'])assert.ok(html.includes(phrase));
});

test('workers.dev launcher contains only the three exact app links and browser-local disclosures',()=>{
 const ids=['imgengine-free','language-platform','design-platform','product-portal'];
 const origins=Object.fromEntries(ids.map(id=>[id,'https://my-'+id+'.pp-offline-ci-fixture.workers.dev']));
 const html=renderPortal(origins);
 assert.deepEqual([...html.matchAll(/href="(https:[^"]+)"/g)].map(x=>x[1]),ids.slice(0,3).map(id=>origins[id]+'/'));
 assert.doesNotMatch(html,/CANDIDATE|review|localhost|127\.0\.0\.1|<(?:script|iframe|form)\b/i);
 assert.match(html,/noindex,nofollow/);
 assert.match(html,/Free browser tools/);
 for(const disclosure of ['Selected images are processed in your browser','Documents and custom dictionaries are not automatically saved','current design can remain in this browser'])assert.ok(html.includes(disclosure));
});
