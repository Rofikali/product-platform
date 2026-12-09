import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseHeaders,makeServer,checkProduct,ports} from './product-preview.mjs';
import {headers} from './product-portal.mjs';
test('strict headers and separate loopback ports',()=>{
 assert.equal(new Set(Object.values(ports)).size,4);
 assert.equal(parseHeaders(headers)['x-robots-tag'],'noindex, nofollow');
 for(const bad of [headers+'\n  Set-Cookie: x=y',headers.replace("default-src 'none'","default-src *"),headers.replace('nosniff','invalid')])assert.throws(()=>parseHeaders(bad));
});
test('actual loopback HTTP rejects metadata, unknown routes and writes',async()=>{
 const files=new Map([['/index.html',Buffer.from('<h1>synthetic</h1>')],['/_headers',Buffer.from(headers)]]);
 await checkProduct({id:'product-portal',files,headers:parseHeaders(headers),summary:{files:2,bytes:0,sha256:'synthetic'}});
});
