import {CACHE_NAME,SHELL,cachePath,ownedOldCache,readCachedShell} from './offline-policy.js';
import {INTEGRITY_VERSION,SHELL_SHA256} from './shell-integrity.js';
function integrityRequests(){
 if(INTEGRITY_VERSION!==CACHE_NAME||Object.keys(SHELL_SHA256).length!==SHELL.length||!SHELL.every(p=>Object.hasOwn(SHELL_SHA256,p)&&/^[0-9a-f]{64}$/.test(SHELL_SHA256[p])))throw Error('Offline integrity manifest mismatch');
 return SHELL.map(path=>{
  const bytes=SHELL_SHA256[path].match(/../g).map(x=>parseInt(x,16));
  return new Request(path,{cache:'reload',credentials:'omit',redirect:'error',integrity:'sha256-'+btoa(String.fromCharCode(...bytes))});
 });
}
self.addEventListener('install',event=>{event.waitUntil((async()=>{const requests=integrityRequests();const cache=await caches.open(CACHE_NAME);try{await cache.addAll(requests);}catch(e){await caches.delete(CACHE_NAME);throw e;}})());});
// Do not force activation while older tabs are open.
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const name of await caches.keys())if(ownedOldCache(name))await caches.delete(name);await self.clients.claim();})());});
self.addEventListener('fetch',event=>{const path=cachePath(event.request.url,event.request.method,self.location.origin);if(path===null)return;event.respondWith(readCachedShell(path));});
