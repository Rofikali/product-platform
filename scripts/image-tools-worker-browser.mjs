import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
// Resolve the two workspace imports to static URLs for this fixture only.
// Workers do not inherit the page import map. Production requires its own bundling acceptance.
const read=p=>readFileSync(p,'utf8');
const routes={
 '/':'<!doctype html><title>Image worker</title>',
 '/index.mjs':read('packages/image-tools/index.mjs').replace("'@product-platform/file-validation'","'./files.mjs'"),
 '/worker-client.mjs':read('packages/image-tools/worker-client.mjs').replace("'@product-platform/web-workers'","'./workers.mjs'"),
 '/worker-entry.mjs':read('packages/image-tools/worker-entry.mjs'),
 '/worker-protocol.mjs':read('packages/image-tools/worker-protocol.mjs'),
 '/files.mjs':read('packages/file-validation/index.mjs'),
 '/workers.mjs':read('packages/web-workers/index.mjs')
};
const server=createServer((req,res)=>{
 if(!Object.hasOwn(routes,req.url)){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':req.url==='/'?'text/html':'text/javascript','Content-Security-Policy':"default-src 'self'; script-src 'self'; worker-src 'self'; connect-src 'none'"}).end(routes[req.url]);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 const external=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))external.push(r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const result=await page.evaluate(async()=>{
  const {createImageWorker}=await import('/worker-client.mjs');
  const c=new OffscreenCanvas(2,1),ctx=c.getContext('2d');
  ctx.fillStyle='red';ctx.fillRect(0,0,1,1);ctx.fillStyle='blue';ctx.fillRect(1,0,1,1);
  const png=await c.convertToBlob();
  const service=createImageWorker('/worker-entry.mjs');
  const transformed=await service.transform(png,{rotation:90});
  const bm=await createImageBitmap(transformed.blob);
  const out=new OffscreenCanvas(bm.width,bm.height),x=out.getContext('2d');x.drawImage(bm,0,0);bm.close();
  const pixels=Array.from(x.getImageData(0,0,1,2).data);
  const code=async p=>{try{await p;return 'unexpected-success';}catch(e){return typeof e.code==='string'?e.code:e.name;}};
  const rejected=await code(service.transform(new Blob(['bad'],{type:'image/png'})));
  const controller=new AbortController();controller.abort();
  const cancelled=await code(service.transform(png,{}, {signal:controller.signal}));
  const pending=service.transform(png);const saturated=await code(service.transform(png));await pending;
  service.close();const closed=await code(service.transform(png));
  return {pixels,width:transformed.width,height:transformed.height,rejected,cancelled,saturated,closed,active:service.activeCount};
 });
 assert.deepEqual(result,{pixels:[255,0,0,255,0,0,255,255],width:1,height:2,rejected:'INPUT_REJECTED',cancelled:'AbortError',saturated:'PROCESS_FAILED',closed:'PROCESS_FAILED',active:0});
 assert.deepEqual(external,[]);
 console.log('Real image worker: exact rotated pixels, typed input failure, abort, saturation and close passed');
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
