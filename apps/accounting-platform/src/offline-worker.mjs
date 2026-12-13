// Build harness prefixes the exact generated asset manifest and version.
// Only a dedicated accounting origin may register this root-scoped worker.
// No runtime cache population, financial record caching, or arbitrary fallback.
const prefix='accounting-static-v1-';
const cacheName=prefix+OFFLINE_VERSION;
const paths=new Set(OFFLINE_ASSETS.map(a=>a.path));
const absolute=path=>new URL(path,self.location.origin).href;
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
   await caches.delete(cacheName);
   const cache=await caches.open(cacheName);
   try{
     for(const asset of OFFLINE_ASSETS){
       const response=await fetch(absolute(asset.path),{cache:'reload',credentials:'omit',redirect:'error'});
       if(!response.ok||response.type==='opaque')throw Error('OFFLINE_ASSET_FETCH');
       const bytes=await response.clone().arrayBuffer();
       if(bytes.byteLength!==asset.bytes||await digest(bytes)!==asset.sha256)throw Error('OFFLINE_ASSET_INTEGRITY');
       await cache.put(absolute(asset.path),response);
     }
   }catch(e){await caches.delete(cacheName);throw e;}
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
   // Activate only after the browser's normal waiting lifecycle. Never force
   // skipWaiting and never delete a different product's cache.
   for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
   await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.search||url.hash||request.headers.has('Range'))return;
 const path=url.pathname==='/'&&request.mode==='navigate'?'/index.html':url.pathname;
 if(!paths.has(path))return;
 event.respondWith((async()=>{
   // Do not recreate a cache after explicit deletion.
   const response=await caches.match(absolute(path),{cacheName});
   return response??fetch(request);
 })());
});
self.addEventListener('message',event=>{
 if(event.data!=='ACCOUNTING_OFFLINE_STATUS'||!event.ports[0])return;
 const port=event.ports[0];
 event.waitUntil((async()=>{
   try{
     const names=await caches.keys();
     if(!names.includes(cacheName)){port.postMessage({complete:false,files:0,bytes:0});return;}
     const cache=await caches.open(cacheName),keys=await cache.keys();
     const found=new Set(keys.map(k=>k.url));
     const complete=found.size===paths.size&&OFFLINE_ASSETS.every(a=>found.has(absolute(a.path)));
     port.postMessage({complete,files:found.size,bytes:OFFLINE_ASSETS.reduce((n,a)=>n+a.bytes,0),version:OFFLINE_VERSION});
   }catch{port.postMessage({complete:false,files:0,bytes:0});}
 })());
});
