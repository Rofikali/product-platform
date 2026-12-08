// Real Chromium update lifecycle with synthetic in-memory HTTP generations.
import http from 'node:http';
import {createHash} from 'node:crypto';
import {renderIntegrity} from './shell-integrity.mjs';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {HTTP_TYPES,SHELL_PATHS} from '../public/static-assets.js';
import {CACHE_NAME,CACHE_PREFIX} from '../public/offline-policy.js';
const scopeMigration=process.argv.includes('--scope-migration');
const original=Number(CACHE_NAME.slice((CACHE_PREFIX+'v').length));
assert.ok(Number.isSafeInteger(original)&&original>0&&original<Number.MAX_SAFE_INTEGER-4);
const cacheName=n=>CACHE_PREFIX+'v'+n;
const marker=n=>'LP_SYNTHETIC_GENERATION_'+n;
const chrome=process.env.CHROME_BIN||'google-chrome';
const unrelated='lp-synthetic-unrelated-cache';
const privateMarker='LP_SYNTHETIC_UNSAVED_34';
const assets=new Map(await Promise.all(Object.keys(HTTP_TYPES).map(async path=>[path,await readFile(new URL('../public'+(path==='/'?'/index.html':path),import.meta.url))])));
const policy=assets.get('/offline-policy.js').toString('utf8');
assert.ok(policy.includes("CACHE_PREFIX+'v"+original+"'"));
const headers={};for(const line of (await readFile(new URL('../public/_headers',import.meta.url),'utf8')).split('\n')){const i=line.indexOf(':');if(line.startsWith('  ')&&i>0)headers[line.slice(0,i).trim()]=line.slice(i+1).trim();}
const historicalCommit='cfc1124b837c59bc380c0eefc9e4cae07fbc8629';
const readHistorical=path=>execFileSync('git',['show',historicalCommit+':public/'+(path==='/'?'index.html':path.slice(1))],{maxBuffer:2*1024*1024});
const historicalAssets=new Map(),historicalHeaders={};let historicalPaths=[];
if(scopeMigration){
 assert.ok(original>23,'writing scope must have later version');
 const historicalIntegrity=readHistorical('/shell-integrity.js').toString('utf8');
 assert.match(historicalIntegrity,/INTEGRITY_VERSION='language-platform-shell-v23'/);
 historicalPaths=Object.keys(JSON.parse(historicalIntegrity.split('Object.freeze(')[1].split(');')[0]));
 for(const path of [...historicalPaths,'/sw.js','/shell-integrity.js'])historicalAssets.set(path,readHistorical(path));
 for(const line of readHistorical('/_headers').toString('utf8').split('\n')){const i=line.indexOf(':');if(line.startsWith('  ')&&i>0)historicalHeaders[line.slice(0,i).trim()]=line.slice(i+1).trim();}
 assert.ok(historicalAssets.has('/audio-ui.js')&&historicalAssets.has('/speech.js'));
}
let generation=scopeMigration?23:original,failInstall=false,corruptInstall=false,failedRequests=0,corruptRequests=0;const served=new Map();
function generationBytes(path){
 let data=assets.get(path);
 if(path==='/offline-policy.js')data=policy.replace("CACHE_PREFIX+'v"+original+"'","CACHE_PREFIX+'v"+generation+"'");
 if(path==='/sw.js')data=data.toString('utf8')+'\n// '+marker(generation)+'\n';
 if(path==='/style.css')data=data.toString('utf8')+'\n/* '+marker(generation)+' */\n';
 if(path==='/'||path==='/index.html')data=data.toString('utf8')+'\n<!-- '+marker(generation)+' -->\n';
 return data;
}
const server=http.createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 served.set(path,(served.get(path)||0)+1);
 if(scopeMigration){
  const old=generation===23,inventory=old?historicalAssets:assets,policyHeaders=old?historicalHeaders:headers;
  if(req.method!=='GET'||req.url!==path||!inventory.has(path)){res.writeHead(404,{...policyHeaders,'Cache-Control':'no-store'});res.end('Not found');return;}
  if(!old&&path==='/index.html'){res.writeHead(307,{...policyHeaders,Location:'/', 'Cache-Control':'no-store'});res.end();return;}
  const type=HTTP_TYPES[path]||(path.endsWith('.js')?'text/javascript;charset=utf-8':null);
  assert.ok(type,'historical MIME missing');
  res.writeHead(200,{...policyHeaders,'Content-Type':type,'Cache-Control':'no-store'});res.end(inventory.get(path));return;
 }
 if(!assets.has(path)){res.writeHead(404,headers);res.end('Not found');return;}
 if(path==='/index.html'){res.writeHead(307,{...headers,Location:'/', 'Cache-Control':'no-store'});res.end();return;}
 if(failInstall&&path==='/style.css'){failedRequests++;res.writeHead(503,headers);res.end('Synthetic installation failure');return;}
 let data;
 if(path==='/shell-integrity.js'){
  const hashes=Object.fromEntries(SHELL_PATHS.map(p=>[p,createHash('sha256').update(generationBytes(p)).digest('hex')]));
  data=renderIntegrity(cacheName(generation),hashes);
 }else{
  data=generationBytes(path);
  if(corruptInstall&&path==='/style.css'){corruptRequests++;data=data.toString('utf8')+'\n/* mismatched bytes */\n';}
 }
 res.writeHead(200,{...headers,'Content-Type':HTTP_TYPES[path],'Cache-Control':'no-store'});res.end(data);
});
const profile=await mkdtemp(join(tmpdir(),'lp-update-chrome-'));
let browser,ws,seq=0,origin;const pending=new Map(),requests=[],exceptions=[];
async function until(fn,label,timeout=20000){const end=Date.now()+timeout;let last;while(Date.now()<end){try{const value=await fn();if(value)return value;}catch(e){last=e;}await delay(100);}throw Error(label+' timed out'+(last?': '+last.message:''));}
function send(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},10000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
async function evaluate(tab,expression){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},tab.session);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function openTab(){
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
 const tab={id:targetId,session:sessionId};
 await send('Page.enable',{},sessionId);await send('Runtime.enable',{},sessionId);await send('Network.enable',{},sessionId);
 await send('Page.navigate',{url:origin+'/'},sessionId);
 await until(()=>evaluate(tab,"!!document.querySelector('#keyboard button')"),'application startup');
 return tab;
}
async function closeTab(tab){const r=await send('Target.closeTarget',{targetId:tab.id});assert.equal(r.success,true);}
const active=tab=>evaluate(tab,"(async()=>{const r=await navigator.serviceWorker.getRegistration('/');return !!r?.active&&!!navigator.serviceWorker.controller&&!r.waiting&&!r.installing})()");
const keys=tab=>evaluate(tab,"(async()=> (await caches.keys()).sort())()");
const pageGeneration=(tab,n)=>evaluate(tab,"(async()=> (await (await fetch('/')).text()).includes("+JSON.stringify(marker(n))+"))()");
const cacheInventory=(tab,n)=>evaluate(tab,"(async()=>{const c=await caches.open("+JSON.stringify(cacheName(n))+");return (await c.keys()).map(r=>new URL(r.url).pathname).sort()})()");
async function requestUpdate(tab){
 await evaluate(tab,"(async()=>{const r=await navigator.serviceWorker.getRegistration('/');window.lpUpdateState='requested';r.addEventListener('updatefound',()=>{const w=r.installing;if(!w)return;window.lpUpdateState=w.state;w.addEventListener('statechange',()=>window.lpUpdateState=w.state);},{once:true});void r.update().catch(()=>{});})()");
}
try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 origin='http://127.0.0.1:'+server.address().port;
 console.log(execFileSync(chrome,['--version'],{encoding:'utf8'}).trim());
 browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-sync','--no-first-run','--no-default-browser-check','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 const port=await until(async()=>{const p=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];return /^\d+$/.test(p)?p:null;},'Chrome startup');
 const debuggerUrl=await until(async()=> (await (await fetch('http://127.0.0.1:'+port+'/json/version')).json()).webSocketDebuggerUrl,'browser debugger');
 ws=new WebSocket(debuggerUrl);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',()=>reject(Error('CDP connection failed')),{once:true});});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}}else if(m.method==='Network.requestWillBeSent')requests.push(m.params.request.url);else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);});
 if(scopeMigration){
  const a=await openTab();assert.equal(await evaluate(a,"!!document.querySelector('#audio-heading')&&!!document.querySelector('#speech-heading')"),true);
  await evaluate(a,"document.querySelector('#enable-offline').click()");await until(()=>active(a),'historical v23 worker activation');
  await evaluate(a,"caches.open("+JSON.stringify(unrelated)+").then(()=>true)");
  assert.deepEqual(await cacheInventory(a,23),[...historicalPaths].sort());
  const b=await openTab();await until(()=>active(b),'second historical tab');
  await evaluate(a,"(()=>{const e=document.querySelector('#editor');e.value="+JSON.stringify(privateMarker)+";e.dispatchEvent(new Event('input'));})()");
  generation=original;await requestUpdate(a);
  await until(()=>evaluate(a,"(async()=>!!(await navigator.serviceWorker.getRegistration('/'))?.waiting)()"),'exact writing generation waiting');
  assert.deepEqual(await keys(a),[cacheName(23),cacheName(original),unrelated].sort());
  assert.deepEqual(await cacheInventory(a,original),[...SHELL_PATHS].sort());
  assert.equal(await evaluate(a,"!!document.querySelector('#audio-heading')&&document.querySelector('#editor').value==="+JSON.stringify(privateMarker)),true);
  assert.equal(await evaluate(b,"!!document.querySelector('#speech-heading')"),true);
  await closeTab(b);assert.equal(await evaluate(a,"(async()=>!!(await navigator.serviceWorker.getRegistration('/'))?.waiting)()"),true);
  await evaluate(a,"(()=>{const old=window.confirm;try{window.confirm=()=>true;document.querySelector('#acknowledge-saved').click();}finally{window.confirm=old}})()");
  await closeTab(a);
  let c;const deadline=Date.now()+20000;
  while(Date.now()<deadline){
   const tab=await openTab();
   try{if(await active(tab)&&!(await keys(tab)).includes(cacheName(23))&&await evaluate(tab,"!document.querySelector('#audio-heading,#speech-heading,#mic-start,#audio-file')")){c=tab;break;}}catch{}
   await closeTab(tab);await delay(250);
  }
  assert.ok(c,'writing generation activates after old clients close');
  assert.deepEqual(await keys(c),[cacheName(original),unrelated].sort());
  assert.deepEqual(await cacheInventory(c,original),[...SHELL_PATHS].sort());
  assert.equal(await evaluate(c,"(()=>{const p=document.permissionsPolicy||document.featurePolicy;return p?p.allowsFeature('microphone'):false})()"),false);
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0},c.session);
  await send('Page.reload',{ignoreCache:false},c.session);
  await until(()=>evaluate(c,"!navigator.onLine&&!!document.querySelector('#keyboard button')"),'writing-only offline reload');
  assert.equal(await evaluate(c,"!document.querySelector('#audio-heading,#speech-heading,#mic-start,#audio-file')"),true);
  assert.equal(await evaluate(c,"document.querySelector('#editor').value"),'');
  assert.equal(await evaluate(c,"(()=>{document.querySelector('#keyboard button').click();return document.querySelector('#editor').value})()"),'অ');
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1},c.session);
  const removed=historicalPaths.filter(p=>!SHELL_PATHS.includes(p)&&p!=='/index.html');
  assert.equal(SHELL_PATHS.includes('/index.html'),false);
  assert.equal(await evaluate(c,"fetch('/index.html',{redirect:'error'}).then(()=>false,()=>true)"),true);
  assert.equal(removed.length,12);
  assert.deepEqual(await evaluate(c,"Promise.all("+JSON.stringify(removed)+".map(async p=>(await fetch(p)).status))"),removed.map(()=>404));
  await evaluate(c,"(()=>{const old=window.confirm;try{window.confirm=()=>true;document.querySelector('#acknowledge-saved').click();}finally{window.confirm=old}})()");
  await closeTab(c);
  assert.deepEqual(exceptions,[],'page JavaScript errors');assert.deepEqual(requests.filter(url=>/^https?:/.test(url)&&new URL(url).origin!==origin),[],'unexpected external page requests');
  console.log('Exact writing scope migration PASS: v23 to v'+original+'; two old clients, explicit discard of synthetic edits, waiting activation, old audio cache removed, unrelated cache preserved, 12 former audio paths 404, writing-only offline reload.');
  console.log('Scope: exact historical Git source and current local assets in Chromium loopback; not deployed or physical-device evidence.');
 }else{
 const a=await openTab();
 await evaluate(a,"document.querySelector('#enable-offline').click()");
 await until(()=>active(a),'initial worker activation');
 await evaluate(a,"caches.open("+JSON.stringify(unrelated)+").then(()=>true)");
 assert.deepEqual(await cacheInventory(a,original),[...SHELL_PATHS].sort());
 const b=await openTab();await until(()=>active(b),'second controlled tab');
 await evaluate(a,"(()=>{const e=document.querySelector('#editor');e.value="+JSON.stringify(privateMarker)+";e.dispatchEvent(new Event('input'));})()");
 // A failed precache must not replace the active worker or damage the old shell.
 generation=original+1;failInstall=true;await requestUpdate(a);
 await until(()=>evaluate(a,"window.lpUpdateState==='redundant'"),'failed candidate becomes redundant');
 assert.ok(failedRequests>0);
 await until(async()=>!(await keys(a)).includes(cacheName(original+1)),'failed candidate cache cleanup');
 assert.equal(await active(a),true);assert.equal(await active(b),true);
 assert.equal(await pageGeneration(a,original),true);assert.equal(await pageGeneration(b,original),true);
 assert.deepEqual(await cacheInventory(a,original),[...SHELL_PATHS].sort());
 console.log('Failed precache PASS: old clients/cache remain active; failed namespace removed.');
 // An HTTP 200 with the wrong bytes must also fail integrity, not populate the new cache.
 generation=original+2;failInstall=false;corruptInstall=true;await requestUpdate(a);
 await until(()=>evaluate(a,"window.lpUpdateState==='redundant'"),'digest mismatch becomes redundant');
 assert.ok(corruptRequests>0);
 await until(async()=>!(await keys(a)).includes(cacheName(original+2)),'corrupt candidate cache cleanup');
 assert.equal(await active(a),true);assert.equal(await active(b),true);
 assert.equal(await pageGeneration(a,original),true);assert.equal(await pageGeneration(b,original),true);
 console.log('Integrity mismatch PASS: HTTP 200 wrong bytes rejected; active shell preserved.');
 // A valid later candidate waits until both old clients have gone.
 generation=original+3;corruptInstall=false;await requestUpdate(a);
 await until(()=>evaluate(a,"(async()=>!!(await navigator.serviceWorker.getRegistration('/'))?.waiting)()"),'new worker waiting');
 assert.deepEqual(await keys(a),[cacheName(original),cacheName(generation),unrelated].sort());
 assert.equal(await pageGeneration(a,original),true);assert.equal(await pageGeneration(b,original),true);
 assert.deepEqual(await cacheInventory(a,generation),[...SHELL_PATHS].sort());
 assert.equal(await evaluate(a,"(async()=>{const c=await caches.open("+JSON.stringify(cacheName(generation))+");return (await (await c.match('/')).text()).includes("+JSON.stringify(marker(generation))+")})()"),true);
 await evaluate(a,"window.confirm=()=>true;document.querySelector('#disable-offline').click()");
 await until(()=>evaluate(a,"document.querySelector('#offline-status').textContent.includes('Wait until installation finishes')"),'removal refused during waiting update');
 assert.equal(await evaluate(a,"document.querySelector('#editor').value"),privateMarker);
 assert.deepEqual(await keys(a),[cacheName(original),cacheName(generation),unrelated].sort());
 await closeTab(b);
 assert.equal(await evaluate(a,"(async()=>!!(await navigator.serviceWorker.getRegistration('/'))?.waiting)()"),true);
 assert.equal(await pageGeneration(a,original),true);
 // Deliberate discard of synthetic work before closing the old client.
 await evaluate(a,"(()=>{const old=window.confirm;try{window.confirm=()=>true;document.querySelector('#acknowledge-saved').click();}finally{window.confirm=old}})()");
 await closeTab(a);
 // A newly opened client may race activation. Close any old-generation client
 // before retrying; do not force skipWaiting or claim an active old client.
 let c;
 const end=Date.now()+20000;
 while(Date.now()<end){
  const tab=await openTab();
  try{
   if(await active(tab)&&await pageGeneration(tab,generation)&&!(await keys(tab)).includes(cacheName(original))){c=tab;break;}
  }catch{}
  await closeTab(tab);await delay(250);
 }
 assert.ok(c,'new generation activates after old clients close');
 assert.deepEqual(await keys(c),[cacheName(generation),unrelated].sort());
 assert.deepEqual(await cacheInventory(c,generation),[...SHELL_PATHS].sort());
 await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0},c.session);
 await send('Page.reload',{ignoreCache:false},c.session);
 await until(()=>evaluate(c,"!navigator.onLine&&!!document.querySelector('#keyboard button')"),'updated offline reload');
 assert.equal(await pageGeneration(c,generation),true);
 assert.equal(await evaluate(c,"document.querySelector('#editor').value"),'');
 assert.equal(await evaluate(c,"(()=>{document.querySelector('#keyboard button').click();return document.querySelector('#editor').value})()"),'অ');
 assert.equal(await evaluate(c,"(async()=>{const cache=await caches.open("+JSON.stringify(cacheName(generation))+");for(const r of await cache.keys())if((await (await cache.match(r)).text()).includes("+JSON.stringify(privateMarker)+"))return false;return true})()"),true);
 await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1},c.session);
 // Simulate eviction while a different deployment is available on the network.
 const installed=generation;generation=original+4;
 const beforeStyle=served.get('/style.css')||0,beforeRoot=served.get('/')||0;
 assert.equal(await evaluate(c,"(async()=>{const cache=await caches.open("+JSON.stringify(cacheName(installed))+");return cache.delete('/style.css')})()"),true);
 assert.deepEqual(await evaluate(c,"(async()=>{const r=await fetch('/style.css');return {status:r.status,body:(await r.text()).includes('Offline application cache incomplete'),type:r.headers.get('content-type')}})()"),{status:503,body:true,type:'text/plain;charset=utf-8'});
 assert.equal(served.get('/style.css')||0,beforeStyle,'evicted entry must not fetch newer CSS');
 assert.equal(await pageGeneration(c,installed),true,'other cached assets remain old generation');
 assert.equal(await evaluate(c,"caches.delete("+JSON.stringify(cacheName(installed))+")"),true);
 assert.equal(await evaluate(c,"(async()=>{const r=await fetch('/');return r.status===503&&(await r.text()).includes('browser settings')})()"),true);
 assert.equal(served.get('/')||0,beforeRoot,'missing namespace must not fetch newer root');
 assert.deepEqual(await keys(c),[unrelated],'missing cache must not be recreated');
 assert.equal(await evaluate(c,"document.querySelector('#editor').value"),'অ','eviction refusal does not mutate editor');
 console.log('Cache eviction PASS: missing entry and namespace refuse newer network bytes; no cache recreation.');
 await evaluate(c,"window.confirm=()=>true;document.querySelector('#disable-offline').click()");
 await until(()=>evaluate(c,"(async()=>!(await navigator.serviceWorker.getRegistration('/')))()"),'updated registration removed');
 await until(async()=>JSON.stringify(await keys(c))===JSON.stringify([unrelated]),'owned cache removal preserves unrelated cache');
 await evaluate(c,"(()=>{const old=window.confirm;try{window.confirm=()=>true;document.querySelector('#acknowledge-saved').click();}finally{window.confirm=old}})()");
 await closeTab(c);
 const recovered=await openTab();
 assert.equal(await evaluate(recovered,"(async()=>!(await navigator.serviceWorker.getRegistration('/')))()"),true);
 assert.equal(await pageGeneration(recovered,generation),true);
 assert.deepEqual(await keys(recovered),[unrelated]);
 console.log('Explicit removal recovery PASS: reopened online without worker, latest fixture available.');
 assert.deepEqual(exceptions,[],'page JavaScript errors');
 assert.deepEqual(requests.filter(url=>/^https?:/.test(url)&&new URL(url).origin!==origin),[],'unexpected external page requests');
 console.log('Offline update PASS: two old clients, waiting generation, removal refusal, activation after close, old cache cleanup, unrelated cache preserved, offline reload and no synthetic document cached.');
 console.log('Scope: synthetic same-origin generations in Chromium, not deployed update, rollback or physical device evidence.');
 }
}finally{
 if(ws){for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('CDP closed'));}ws.close();}
 if(browser&&browser.exitCode===null&&browser.signalCode===null){browser.kill();await until(()=>browser.exitCode!==null||browser.signalCode!==null,'browser cleanup',5000).catch(()=>browser.kill('SIGKILL'));}
 server.closeAllConnections();await new Promise(resolve=>server.close(()=>resolve()));
 await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});
}
