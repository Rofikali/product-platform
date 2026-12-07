import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const src=readFileSync('packages/browser-storage/index.mjs');
const server=createServer((req,res)=>{
 if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html','Content-Security-Policy':"default-src 'self'; connect-src 'none'"}).end('<!doctype html><title>Storage check</title>');}
 else if(req.url==='/storage.mjs'){res.writeHead(200,{'Content-Type':'text/javascript'}).end(src);}
 else res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 const external=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))external.push(r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const initial=await page.evaluate(async()=>{
  const {openBrowserStorage}=await import('/storage.mjs');
  const code=async p=>{try{await p;return 'ok';}catch(e){return e.code;}};
  const a=await openBrowserStorage('language-platform',{maxRecords:2,maxRecordBytes:64,maxTotalBytes:40});
  const b=await openBrowserStorage('design-platform');
  const unicode=JSON.stringify({text:'অসমীয়া'});
  await a.put('draft',1,unicode);
  const first=await a.get('draft',1);
  const missing=await a.get('missing',1);
  const isolation=await b.get('draft',1);
  const schema=await code(a.get('draft',2));
  const malformed=await code(a.put('bad',1,'{'));
  const invalidKey=await code(a.put('../bad',1,'{}'));
  const invalidSchema=await code(a.put('bad',0,'{}'));
  const oversized=await code(a.put('large',1,JSON.stringify('আ'.repeat(30))));
  const total=await code(a.put('large',1,JSON.stringify('x'.repeat(35))));
  await a.put('second',1,'{}');
  const count=await code(a.put('third',1,'{}'));
  await a.put('second',2,'{"x":1}');
  const replaced=await a.get('second',2);
  const unchanged=await a.get('draft',1);
  await b.put('draft',1,'{"design":true}');
  a.close();const closed=await code(a.get('draft',1));b.close();
  return {first,missing,isolation,schema,malformed,invalidKey,invalidSchema,oversized,total,count,replaced,unchanged,closed};
 });
 assert.equal(initial.first.json,JSON.stringify({text:'অসমীয়া'}));
 assert.equal(initial.first.bytes,Buffer.byteLength(initial.first.json));
 assert.equal(initial.missing,null);assert.equal(initial.isolation,null);
 assert.equal(initial.schema,'SCHEMA_MISMATCH');assert.equal(initial.malformed,'INVALID_JSON');
 assert.equal(initial.invalidKey,'INVALID_KEY');assert.equal(initial.invalidSchema,'INVALID_SCHEMA');
 assert.equal(initial.oversized,'RECORD_TOO_LARGE');assert.equal(initial.total,'TOTAL_TOO_LARGE');assert.equal(initial.count,'RECORD_COUNT');
 assert.equal(initial.replaced.json,'{"x":1}');assert.deepEqual(initial.first,initial.unchanged);assert.equal(initial.closed,'CLOSED');
 await page.reload();
 const later=await page.evaluate(async()=>{
  const {openBrowserStorage}=await import('/storage.mjs');
  const a=await openBrowserStorage('language-platform'),b=await openBrowserStorage('design-platform');
  const saved=await a.get('draft',1),other=await b.get('draft',1);
  await a.remove('second');const removed=await a.get('second',2);
  await a.clear();const cleared=await a.get('draft',1),preserved=await b.get('draft',1);
  a.close();b.close();
  const x=await openBrowserStorage('imgengine-free',{maxRecords:1,maxTotalBytes:4});
  const y=await openBrowserStorage('imgengine-free',{maxRecords:1,maxTotalBytes:4});
  const results=await Promise.allSettled([x.put('one',1,'{}'),y.put('two',1,'{}')]);
  const outcomes=results.map(r=>r.status==='fulfilled'?'ok':r.reason.code).sort();
  const one=await x.get('one',1),two=await y.get('two',1);
  await x.clear();x.close();y.close();
  return {saved,other,removed,cleared,preserved,outcomes,stored:Number(one!==null)+Number(two!==null)};
 });
 assert.equal(later.saved.json,initial.first.json);assert.equal(later.other.json,'{"design":true}');
 assert.equal(later.removed,null);assert.equal(later.cleared,null);assert.deepEqual(later.preserved,later.other);
 assert.deepEqual(later.outcomes,['RECORD_COUNT','ok']);assert.equal(later.stored,1);assert.deepEqual(external,[]);
 console.log('IndexedDB: UTF-8 budget, version checks, atomic concurrent count, reload persistence, namespace separation, delete/clear and no external requests passed');
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
