import {SHELL_PATHS} from './static-assets.js';
// The cache contains application assets only, never documents, recordings or models.
export const CACHE_PREFIX='language-platform-shell-';
export const CACHE_NAME=CACHE_PREFIX+'v30';
export const SHELL=SHELL_PATHS;
export function cachePath(url,method,origin){const u=new URL(url);return method==='GET'&&u.origin===origin&&!u.search&&SHELL.includes(u.pathname)?u.pathname:null;}
export function ownedOldCache(name){return name.startsWith(CACHE_PREFIX)&&name!==CACHE_NAME;}

export function cacheUnavailable(){
 return new Response('Offline application cache incomplete. Save your text from any open platform tab before removing offline cache. Close all platform tabs, then reopen online. If the application cannot open, clear this site’s data in browser settings and reopen online.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
}
// Only called for an admitted shell path. Never reopen/create a missing cache
// or fetch another deployment's bytes to fill a hole in an active generation.
export async function readCachedShell(path,storage=caches){
 try{return (await storage.match(path,{cacheName:CACHE_NAME}))||cacheUnavailable();}
 catch{return cacheUnavailable();}
}
