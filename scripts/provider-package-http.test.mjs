import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkExactHttpAssets} from './provider-package-http.mjs';
import {parseHeaders} from './product-preview.mjs';
const raw="/*\n  Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; script-src 'self'\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Robots-Tag: noindex, nofollow\n";
function fixture(extra){
 const files=new Map([['/_headers',Buffer.from(raw)],['/index.html',Buffer.from('<h1>synthetic</h1>')],['/sample.js',Buffer.from('export const x=1;')],...extra]);
 return {id:'design-platform',files,headers:parseHeaders(raw),summary:{files:files.size,bytes:[...files.values()].reduce((n,b)=>n+b.length,0)}};
}
test('serve all exact synthetic assets and hide metadata',async()=>{
 const p=fixture([]);assert.deepEqual(await checkExactHttpAssets(p),{served:2,bytes:p.summary.bytes-p.files.get('/_headers').length,hiddenPolicyFiles:1});
});
test('refuse unsupported asset route and close loopback listener',async()=>{await assert.rejects(checkExactHttpAssets(fixture([['/unsupported.bin',Buffer.from('test')]])));});
