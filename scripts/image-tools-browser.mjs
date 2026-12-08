import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const routes={
 '/':['text/html','<!doctype html><title>Image tools</title><script type="importmap">{"imports":{"@product-platform/file-validation":"/files.mjs"}}</script>'],
 '/images.mjs':['text/javascript',readFileSync('packages/image-tools/index.mjs')],
 '/files.mjs':['text/javascript',readFileSync('packages/file-validation/index.mjs')]
};
const server=createServer((req,res)=>{
 const entry=routes[req.url];if(!entry){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':entry[0],'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'none'"}).end(entry[1]);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 const external=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))external.push(r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const result=await page.evaluate(async()=>{
  const {transformImage}=await import('/images.mjs');
  const c=new OffscreenCanvas(2,2),ctx=c.getContext('2d');
  ctx.fillStyle='#ff0000';ctx.fillRect(0,0,1,1);ctx.fillStyle='#00ff00';ctx.fillRect(1,0,1,1);
  ctx.fillStyle='#0000ff';ctx.fillRect(0,1,1,1);ctx.fillStyle='#ffffff';ctx.fillRect(1,1,1,1);
  const png=await c.convertToBlob({type:'image/png'}),jpeg=await c.convertToBlob({type:'image/jpeg'});
  async function pixels(blob){
   const bm=await createImageBitmap(blob);try{const out=new OffscreenCanvas(bm.width,bm.height),x=out.getContext('2d');x.drawImage(bm,0,0);return Array.from(x.getImageData(0,0,bm.width,bm.height).data);}finally{bm.close();}
  }
  const rotated=await transformImage(png,{rotation:90});
  const cropped=await transformImage(png,{crop:{x:1,y:0,width:1,height:2}});
  const resized=await transformImage(png,{width:4,height:6,rotation:270});
  const converted=await transformImage(jpeg,{format:'image/webp',quality:0.6});
  const transparentCanvas=new OffscreenCanvas(4,4);transparentCanvas.getContext('2d');
  const transparent=await transparentCanvas.convertToBlob();
  const white=await transformImage(transparent,{format:'image/jpeg',quality:1});
  const whitePixel=(await pixels(white.blob)).slice(0,4);
  const code=async p=>{try{await p;return 'unexpected-success';}catch(e){return e.code;}};
  // Mutation immediately after invocation must not change the accepted job.
  const mutable={maxPixels:4,crop:{x:1,y:0,width:1,height:2},rotation:0,format:'image/png'};
  const pending=transformImage(png,mutable);
  mutable.crop.x=0;mutable.rotation=90;mutable.format='image/jpeg';mutable.maxPixels=1;
  const captured=await pending;
  const limit={maxPixels:4,width:3,height:2};
  const rejectedJob=code(transformImage(png,limit));
  limit.maxPixels=100; // Original output exceeds its original budget.
  const capturedLimit=await rejectedJob;
  const large=new Uint8Array(await png.arrayBuffer());new DataView(large.buffer).setUint32(16,99999);
  const invalid=png.slice(0,24,'image/png');
  return {rotation:await pixels(rotated.blob),crop:await pixels(cropped.blob),size:[resized.width,resized.height],
    captured:{size:[captured.width,captured.height],mime:captured.mime,pixels:await pixels(captured.blob)},capturedLimit,
    mime:converted.mime,convertedPixels:(await pixels(converted.blob)).length,whitePixel,
    large:await code(transformImage(new Blob([large],{type:'image/png'}))),
    corrupt:await code(transformImage(invalid)),pixelLimit:await code(transformImage(png,{maxPixels:3})),
    outputLimit:await code(transformImage(png,{maxOutputBytes:1})),unsupported:await code(transformImage(new Blob(['<svg/>'],{type:'image/svg+xml'})))};
 });
 assert.deepEqual(result.rotation,[0,0,255,255,255,0,0,255,255,255,255,255,0,255,0,255]);
 assert.deepEqual(result.crop,[0,255,0,255,255,255,255,255]);
 assert.deepEqual(result.captured,{size:[1,2],mime:'image/png',pixels:[0,255,0,255,255,255,255,255]});
 assert.equal(result.capturedLimit,'PIXEL_LIMIT');
 assert.deepEqual(result.size,[6,4]);assert.equal(result.mime,'image/webp');assert.equal(result.convertedPixels,16);
 assert.ok(result.whitePixel.slice(0,3).every(x=>x>=250)&&result.whitePixel[3]===255);
 assert.equal(result.large,'DIMENSION_LIMIT');assert.equal(result.corrupt,'DECODE_FAILED');assert.equal(result.pixelLimit,'PIXEL_LIMIT');
 assert.equal(result.outputLimit,'OUTPUT_TOO_LARGE');assert.equal(result.unsupported,'INPUT_REJECTED');
 assert.deepEqual(external,[]);
 console.log('Image tools: real PNG/JPEG decode, exact crop/rotation pixels, resize, WebP/JPEG encode, alpha flattening, invocation-time option snapshot and bounded rejection passed');
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
