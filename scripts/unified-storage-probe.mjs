import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
const origin='http://127.0.0.1:3100';
const server=spawn(process.execPath,['scripts/serve-free-static.mjs'],{stdio:'ignore',env:{...process.env,PORT:'3100'}});
let browser;
try{
 let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin,{signal:AbortSignal.timeout(1000)})).ok;}catch{}if(ready)break;await delay(100);}
 assert.ok(ready,'static test server unavailable');
 browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext();
 try{
  const page=await ctx.newPage();
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.addInitScript(()=>{
   globalThis.__ppWrites=[];
   const original=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(this===sessionStorage&&globalThis.__ppWrites.length<20){
     const key=String(k);
     globalThis.__ppWrites.push({key:/^[a-zA-Z0-9_:.\\-]{1,80}$/.test(key)?key:'unclassified',stack:(new Error().stack||'').split('\n').slice(2,6).map(l=>l.replace(/https?:\/\/[^/]+\//g,'/').replace(/[^a-zA-Z0-9_:.() /\\-]/g,'').slice(0,180))});
    }
    return Reflect.apply(original,this,[k,v]);
   };
  });
  await page.goto(origin+'/',{waitUntil:'networkidle',timeout:30000});
  const result=await page.evaluate(()=>({counts:[localStorage.length,sessionStorage.length],keys:Object.keys(sessionStorage).map(k=>/^[a-zA-Z0-9_:.\\-]{1,80}$/.test(k)?k:'unclassified'),writes:globalThis.__ppWrites}));
  console.log('UNIFIED_SYNTHETIC_STORAGE_PROBE '+JSON.stringify(result));
 }finally{await ctx.close();}
}finally{await browser?.close();server.kill();}
