// Real headless Chromium integration; no user speech or private data.
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {SHELL,CACHE_NAME} from '../public/offline-policy.js';
import {SHELL_SHA256} from '../public/shell-integrity.js';
import {classifyPageRequest} from './page-network-evidence.mjs';
const chrome=process.env.CHROME_BIN||'google-chrome';
console.log(execFileSync(chrome,['--version'],{encoding:'utf8'}).trim());
const profile=await mkdtemp(join(tmpdir(),'lp-chrome-'));
let server,browser,ws;const pending=new Map();let sequence=0;
async function until(fn,label,timeout=20000){const end=Date.now()+timeout;let last;while(Date.now()<end){try{const v=await fn();if(v)return v;}catch(e){last=e;}await delay(100);}throw Error(label+' timed out'+(last?': '+last.message:''));}
function send(method,params={}){return new Promise((resolve,reject)=>{const id=++sequence;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},10000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
try{
 let origin;
 const args=process.argv.slice(2);
 if(args.length){
  assert.equal(args.length,2);assert.equal(args[0],'--loopback-origin');
  assert.match(args[1],/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/);
  const u=new URL(args[1]);assert.equal(u.origin,args[1]);origin=u.origin;
 }else{
 server=spawn(process.execPath,['infra/serve.mjs'],{env:{...process.env,PREVIEW_PORT:'0'},stdio:['ignore','pipe','inherit']});let output='';server.stdout.on('data',c=>{output+=c;});origin=await until(()=>output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0],'HTTP preview startup');
 }

 // CI uses an isolated ephemeral browser profile with synthetic data and loopback only.
 // No-sandbox is permitted here for hosted runner compatibility, not in users' browsers.
 browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-sync','--no-first-run','--no-default-browser-check','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});browser.on('error',e=>console.error(e.message));
 const port=await until(async()=>{const p=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];return /^\d+$/.test(p)?p:null;},'Chrome debug startup');
 const target=await until(async()=>{const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();return targets.find(t=>t.type==='page'&&t.webSocketDebuggerUrl)?.webSocketDebuggerUrl;},'Chrome target');
 ws=new WebSocket(target);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',()=>reject(Error('CDP socket failed')),{once:true});});
 const exceptions=[];const requestCounts=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);else if(m.method==='Network.requestWillBeSent'){const kind=classifyPageRequest(m.params.request,origin);requestCounts.set(kind,(requestCounts.get(kind)||0)+1);}});
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Page.navigate',{url:origin+'/'});
 async function assertPersistence(phase,cacheEnabled){
  // Fresh isolated browser profile; record counts only, not actual user/cookie values.
  const observed=await evaluate(`(async()=>{
   const dbs=await indexedDB.databases(),names=(await caches.keys()).sort();
   return {local:localStorage.length,session:sessionStorage.length,dbs:dbs.length,visibleCookies:document.cookie.length===0,cacheNames:names};
  })()`);
  assert.deepEqual(observed,{local:0,session:0,dbs:0,visibleCookies:true,cacheNames:cacheEnabled?[CACHE_NAME]:[]},phase+' application persistence');
  const cookies=await send('Storage.getCookies');assert.ok(Array.isArray(cookies.cookies));
  assert.equal(cookies.cookies.length,0,phase+' profile cookies (including HttpOnly)');
  if(cacheEnabled){
   const hashes=await evaluate(`(async()=>{
    const c=await caches.open(${JSON.stringify(CACHE_NAME)}),result=[];
    for(const req of await c.keys()){
     const u=new URL(req.url),response=await c.match(req);
     if(u.origin!==location.origin||u.search||u.hash||req.method!=='GET'||req.body!==null||!response||response.status!==200)throw Error('Unexpected cache entry metadata');
     const bytes=await response.arrayBuffer();
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
     result.push([u.pathname,hash]);
    }
    return result.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
   })()`);
   const expected=Object.entries(SHELL_SHA256).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
   assert.deepEqual(hashes,expected,phase+' exact cached bytes');
  }
  console.log('Browser persistence PASS: '+phase+'; storage/database/cookie counts zero; '+(cacheEnabled?'exact shell cache bytes':'no application cache')+'.');
 }

 await until(()=>evaluate("!!document.querySelector('#keyboard button')"),'keyboard startup');
 await assertPersistence('initial online load',false);
 assert.equal(await evaluate("document.querySelector('#language').value"),'as-IN');
 // A real redirect would be rejected by integrity precache; only canonical root is cached.
 assert.equal(await evaluate("fetch('/index.html',{redirect:'error'}).then(()=>false,()=>true)"),true,'canonical HTML alias actually redirects');
 assert.equal(SHELL.includes('/index.html'),false);
 console.log('Canonical HTML routing PASS: redirect refused by fetch, root-only HTML precache.');
 assert.equal(await evaluate("!document.querySelector('#speech-heading,#audio-heading,#start,#stop,#mic-start,#audio-file')"),true,'excluded controls absent online');
 assert.equal(await evaluate("(()=>{const p=document.permissionsPolicy||document.featurePolicy;return p?p.allowsFeature('microphone'):false})()"),false,'microphone denied if policy API available');
 // Verify browser accessibility semantics, without storing document content.
 await send('Accessibility.enable');
 async function assertAccessibleWriting(){
  assert.equal(await evaluate("!document.querySelector('.session-disclosure').open"),true,'shared-device actions start collapsed');
  await evaluate("document.querySelector('.session-disclosure').open=true");
  const {root}=await send('DOM.getDocument',{depth:0});
  const controls=[
   ['#editor','textbox','Document text'],['#language','combobox','Keyboard language'],
   ['#undo','button','Undo'],['#redo','button','Redo'],['#copy','button','Copy'],
   ['#download','button','Download TXT'],['#download-docx','button','Download DOCX'],
   ['#print','button','Print / Save PDF'],['#acknowledge-saved','button','Acknowledge saved copy or discard'],
   ['#template-select','combobox','Choose template'],['#template-show','button','Preview template'],
   ['#search-term','textbox','Find text'],['#replace-term','textbox','Replace with'],
   ['#find-next','button','Find next'],['#inspect-selection','button','Inspect selection'],
   ['#roman','textbox','Roman word'],['#use-candidate','button','Insert suggestion'],
   ['#roman-phrase','textbox','Roman phrase'],['#custom-lexicon','textbox','Custom mappings'],
   ['#apply-dictionary','button','Apply dictionary'],['#export-dictionary','button','Export active dictionary'],
   ['#enable-offline','button','Enable offline tools'],['#disable-offline','button','Remove offline cache']
  ];
  async function ax(selector){
   const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector});
   assert.ok(nodeId,'missing DOM control '+selector);
   const {node}=await send('DOM.describeNode',{nodeId});
   const {nodes}=await send('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false});
   const item=nodes.find(n=>n.backendDOMNodeId===node.backendNodeId);
   assert.ok(item&&!item.ignored,'missing accessible node '+selector);
   return item;
  }
  for(const [selector,role,name] of controls){
   const item=await ax(selector);
   assert.equal(item.role?.value,role,'accessible role '+selector);
   assert.equal(item.name?.value,name,'accessible name '+selector);
  }
  for(const selector of ['#history-status','#unsaved-status','#candidate','#dictionary-status','#offline-status','#status']){
   const item=await ax(selector);
   assert.equal(item.role?.value,'status','accessible status role '+selector);
   assert.equal(item.properties?.find(p=>p.name==='live')?.value?.value,'polite','live status '+selector);
  }
  const {nodes}=await send('Accessibility.getFullAXTree');
  const palette=await evaluate("Array.from(document.querySelectorAll('#keyboard button'),b=>b.textContent)");
  const names=new Set(nodes.filter(n=>!n.ignored&&n.role?.value==='button').map(n=>n.name?.value));
  for(const key of palette)assert.ok(names.has(key),'palette button accessible name missing');
  for(const selector of ['#import','#dictionary-file']){
   const item=await ax(selector);
   assert.ok(typeof item.name?.value==='string'&&item.name.value.trim().length>0,'file control accessible name '+selector);
  }
  return {controls:controls.length,liveStatuses:6,paletteKeys:palette.length,fileInputs:2};
 }
 const axOnline=await assertAccessibleWriting();
 assert.equal(await evaluate("document.querySelector('#editor').lang"),'as');
 await evaluate("(()=>{const l=document.querySelector('#language');l.value='en-IN';l.dispatchEvent(new Event('change'))})()");
 assert.equal(await evaluate("document.querySelector('#editor').lang"),'en');
 await evaluate("(()=>{const l=document.querySelector('#language');l.value='as-IN';l.dispatchEvent(new Event('change'))})()");
 assert.equal(await evaluate("document.querySelector('#editor').lang"),'as');
 console.log('Accessibility tree online PASS: '+JSON.stringify(axOnline)+'; editor lang switching as/en/as.');
 // Narrow-screen layout and native keyboard activation, not physical mobile/AT evidence.
 for(const width of [320,390]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:740,deviceScaleFactor:1,mobile:true});
  await until(()=>evaluate("innerWidth==="+width),'mobile viewport width');
  const layout=await evaluate("(()=>{const root=document.documentElement,keys=[...document.querySelectorAll('#keyboard button')],rects=keys.map(k=>k.getBoundingClientRect());return {width:root.clientWidth,scroll:root.scrollWidth,minW:Math.min(...rects.map(r=>r.width)),minH:Math.min(...rects.map(r=>r.height)),links:document.querySelectorAll('.workspace-links a').length}})()");
  assert.ok(layout.scroll<=layout.width,'horizontal page overflow at '+width+': '+JSON.stringify(layout));
  assert.ok(layout.minW>=43.9&&layout.minH>=43.9,'palette target dimensions at '+width);
  assert.equal(layout.links,4);
 }
 await send('Emulation.clearDeviceMetricsOverride');
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='';e.dispatchEvent(new Event('input'));e.setSelectionRange(0,0);document.querySelector('#keyboard button').focus()})()");
 const press=async(key,code,windowsVirtualKeyCode)=>{
  const base={key,code,windowsVirtualKeyCode,nativeVirtualKeyCode:windowsVirtualKeyCode};
  const text=key==='Enter'?'\r':key===' '?' ':null;
  await send('Input.dispatchKeyEvent',{type:'rawKeyDown',...base});
  if(text!==null)await send('Input.dispatchKeyEvent',{type:'char',...base,text,unmodifiedText:text});
  await send('Input.dispatchKeyEvent',{type:'keyUp',...base});
 };
 await press('Enter','Enter',13);await press('Enter','Enter',13);
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('#editor');return {value:e.value,caret:e.selectionStart,focused:document.activeElement===document.querySelector('#keyboard button')}})()"),{value:'অঅ',caret:2,focused:true});
 await press('Tab','Tab',9);
 assert.equal(await evaluate("document.activeElement===document.querySelectorAll('#keyboard button')[1]"),true);
 await press(' ','Space',32);
 assert.equal(await evaluate("document.querySelector('#editor').value"),'অঅআ');
 await evaluate("document.querySelector('#backspace').focus()");await press('Enter','Enter',13);
 assert.deepEqual(await evaluate("({text:document.querySelector('#editor').value,focused:document.activeElement.id})"),{text:'অঅ',focused:'backspace'});
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='';e.dispatchEvent(new Event('input'));e.setSelectionRange(0,0);e.focus()})()");
 console.log('Mobile layout and keyboard focus PASS: 320/390 CSS px, palette targets, native Enter/Space/Tab and backspace focus.');
 // Computed-color contrast of representative controls in both themes.
 function luminance(rgb){
  const m=/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(rgb);assert.ok(m,'opaque computed RGB: '+rgb);
  const v=m.slice(1).map(x=>{const c=Number(x)/255;return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;});
  return .2126*v[0]+.7152*v[1]+.0722*v[2];
 }
 const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 for(const theme of ['light','dark']){
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme}]});
  await until(()=>evaluate("matchMedia('(prefers-color-scheme: "+theme+")').matches"),'theme switch');
  const samples=await evaluate("(()=>{const selectors=['#editor','#roman','#search-term','#language','#keyboard button','.workspace-links a'];return selectors.map(s=>{const e=document.querySelector(s),c=getComputedStyle(e);let p=e,b;while(p){b=getComputedStyle(p).backgroundColor;if(b!=='rgba(0, 0, 0, 0)')break;p=p.parentElement;}return {selector:s,text:c.color,bg:b,border:c.borderTopColor,placeholder:e.matches('input[type=text],textarea')?getComputedStyle(e,'::placeholder').color:null}})})()");
  let minimumText=Infinity,minimumBorder=Infinity;
  for(const s of samples){const t=ratio(s.text,s.bg),b=ratio(s.border,s.bg);minimumText=Math.min(minimumText,t);minimumBorder=Math.min(minimumBorder,b);assert.ok(t>=4.5,theme+' text '+s.selector+' '+t);assert.ok(b>=3,theme+' border '+s.selector+' '+b);if(s.placeholder)assert.ok(ratio(s.placeholder,s.bg)>=4.5,theme+' placeholder '+s.selector);}
  await evaluate("document.querySelector('#keyboard button').focus()");
  await press('Tab','Tab',9);
  const focus=await evaluate("(()=>{const e=document.activeElement,c=getComputedStyle(e);let p=e,b;while(p){b=getComputedStyle(p).backgroundColor;if(b!=='rgba(0, 0, 0, 0)')break;p=p.parentElement;}return {color:c.outlineColor,bg:b,width:c.outlineWidth,style:c.outlineStyle}})()");
  assert.equal(focus.style,'solid');assert.ok(parseFloat(focus.width)>=3);assert.ok(ratio(focus.color,focus.bg)>=3,theme+' focus contrast');
  console.log('Contrast '+theme+' PASS: text min '+minimumText.toFixed(2)+':1, control border min '+minimumBorder.toFixed(2)+':1, focus '+ratio(focus.color,focus.bg).toFixed(2)+':1.');
 }
 await send('Emulation.setEmulatedMedia',{features:[]});
 await evaluate("document.querySelector('#editor').focus()");


 assert.equal(await evaluate("(async()=>!(await navigator.serviceWorker.getRegistration('/')))()"),true,'no implicit worker');
 assert.equal(await evaluate("(()=>{document.querySelector('#keyboard button').click();return document.querySelector('#editor').value})()"),'অ');
 assert.equal(await evaluate("(()=>{const r=document.querySelector('#roman');r.value='moi';r.dispatchEvent(new Event('input'));document.querySelector('#use-candidate').click();return document.querySelector('#editor').value})()"),'অমই');
 assert.equal(await evaluate("(()=>{const e=document.querySelector('#editor');e.focus();e.setSelectionRange(0,e.value.length);document.querySelector('#backspace').click();return e.value})()"),'');
 assert.equal(await evaluate("(()=>{const l=document.querySelector('#language');l.value='en-IN';l.dispatchEvent(new Event('change'));document.querySelector('#keyboard button').click();return document.querySelector('#editor').value})()"),'q');
 assert.equal(await evaluate("(()=>{const e=document.querySelector('#editor');e.value='';e.dispatchEvent(new Event('input'));e.focus();return e.value})()"),'');
 // Programmatic UTF-16 boundary and native print snapshot lifecycle (synthetic event).
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('#editor');e.value='a😀b';e.dispatchEvent(new Event('input'));e.focus();e.setSelectionRange(2,2);document.querySelector('#space').click();return {text:e.value,caret:e.selectionStart}})()"),{text:'a😀 b',caret:4});
 assert.equal(await evaluate("(()=>{const e=document.querySelector('#editor');e.value='aকিb';e.dispatchEvent(new Event('input'));e.setSelectionRange(2,2);document.querySelector('#backspace').click();return e.value})()"),'ab');
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='ৰৱ <sample>';e.dispatchEvent(new Event('input'));window.dispatchEvent(new Event('beforeprint'))})()");
 assert.equal(await evaluate("document.querySelector('#print-document').textContent"),'ৰৱ <sample>');
 assert.equal(await evaluate("document.querySelector('#print-document').childElementCount"),0);
 await send('Emulation.setEmulatedMedia',{media:'print'});
 assert.equal(await evaluate("getComputedStyle(document.querySelector('#print-document')).display"),'block');
 await send('Emulation.setEmulatedMedia',{media:''});
 await evaluate("window.dispatchEvent(new Event('afterprint'))");
 assert.equal(await evaluate("document.querySelector('#print-document').textContent"),'');
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='';e.dispatchEvent(new Event('input'));const input=document.querySelector('#import'),d=new DataTransfer();d.items.add(new File([new TextEncoder().encode(String.fromCharCode(65279)+'ৰৱ'+String.fromCharCode(13,10)+'কি'+String.fromCharCode(13)+'😀')],'fixture.txt'));input.files=d.files;input.dispatchEvent(new Event('change'))})()");
 await until(()=>evaluate("document.querySelector('#status').textContent==='Opened local UTF-8 text.'"),'UTF-8 editor import');
 assert.equal(await evaluate("document.querySelector('#editor').value"),'ৰৱ\nকি\n😀');
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='';e.dispatchEvent(new Event('input'));e.focus()})()");
 await send('Input.insertText',{text:'PRIVATE_SYNTHETIC_FIXTURE_76A অসমীয়া'});
 assert.equal(await evaluate("document.querySelector('#editor').value"),'PRIVATE_SYNTHETIC_FIXTURE_76A অসমীয়া');
 // Active custom dictionary canary plus document, before any offline cache exists.
 assert.deepEqual(await evaluate("(()=>{const d=document.querySelector('#custom-lexicon'),r=document.querySelector('#roman');d.value='privacysynthetic=ঘৰ';document.querySelector('#apply-dictionary').click();r.value='privacysynthetic';r.dispatchEvent(new Event('input'));return {candidate:document.querySelector('#candidate').textContent,entries:document.querySelector('#dictionary-status').textContent}})()"),{candidate:'ঘৰ',entries:'1 custom entries active · 0 built-in keys overridden.'});
 await assertPersistence('active online document and dictionary',false);
 await evaluate("document.querySelector('#enable-offline').click()");
 await until(()=>evaluate("!!navigator.serviceWorker.controller"),'offline worker activation');
 const cached=await evaluate("(async()=>{const c=await caches.open("+JSON.stringify(CACHE_NAME)+");return (await c.keys()).map(r=>new URL(r.url).pathname).sort()})()");
 assert.deepEqual(cached,[...SHELL].sort());
 await assertPersistence('offline shell installed with active synthetic data',true);
 assert.equal(await evaluate("(async()=>{const c=await caches.open("+JSON.stringify(CACHE_NAME)+");for(const r of await c.keys())if((await (await c.match(r)).text()).includes('PRIVATE_SYNTHETIC_FIXTURE_76A'))return false;return true})()"),true,'document not in cached assets');
 await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 // Explicit acknowledgement before the intentional synthetic offline reload.
 assert.equal(await evaluate("(()=>{const old=window.confirm;try{window.confirm=()=>true;document.querySelector('#acknowledge-saved').click();return document.querySelector('#acknowledge-saved').disabled;}finally{window.confirm=old}})()"),true);
 await send('Page.reload',{ignoreCache:false});
 await until(()=>evaluate("!navigator.onLine&&!!document.querySelector('#keyboard button')&&document.querySelector('#editor').value===''"),'offline reload');
 assert.deepEqual(await evaluate("(()=>{const r=document.querySelector('#roman');r.value='privacysynthetic';r.dispatchEvent(new Event('input'));return {draft:document.querySelector('#custom-lexicon').value,status:document.querySelector('#dictionary-status').textContent,undo:document.querySelector('#undo').disabled,redo:document.querySelector('#redo').disabled,insert:document.querySelector('#use-candidate').disabled}})()"),{draft:'',status:'0 custom entries active · 0 built-in keys overridden.',undo:true,redo:true,insert:true});
 await assertPersistence('offline reload resets tab data',true);
 // Native in-page disclosures remain accessible offline without navigating away from unsaved edits.
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('#editor'),d=document.querySelector('#notice-privacy');e.value='LP_NOTICE_SYNTHETIC';e.dispatchEvent(new Event('input'));e.setSelectionRange(2,5);const url=location.href;d.querySelector('summary').click();const opened=d.open;d.querySelector('summary').click();return {opened,closed:!d.open,text:e.value,start:e.selectionStart,end:e.selectionEnd,samePage:location.href===url}})()"),{opened:true,closed:true,text:'LP_NOTICE_SYNTHETIC',start:2,end:5,samePage:true});
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='';e.dispatchEvent(new Event('input'));e.setSelectionRange(0,0)})()");
 assert.equal(await evaluate("(()=>['privacy','terms','support','operator'].every(id=>{const d=document.querySelector('#notice-'+id);return !!d?.querySelector('div[lang=as]')?.textContent.trim()&&!!d?.querySelector('div[lang=en]')?.textContent.trim()}))()"),true,'both language blocks available offline');
 console.log('Offline notice disclosure PASS: same page, editor text and selection retained.');
 assert.equal(await evaluate("(()=>{document.querySelector('#keyboard button').click();return document.querySelector('#editor').value})()"),'অ');
 // Offline document literal search and explicit replacement confirmation.
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('#editor');e.value='😀ৰৱ ৰৱ রৱ';e.dispatchEvent(new Event('input'));e.setSelectionRange(0,0);document.querySelector('#search-term').value='ৰৱ';document.querySelector('#find-next').click();return [e.selectionStart,e.selectionEnd]})()"),[2,4]);
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('#editor');document.querySelector('#find-next').click();return [e.selectionStart,e.selectionEnd]})()"),[5,7]);
 assert.equal(await evaluate("(()=>{const e=document.querySelector('#editor');document.querySelector('#replace-term').value='$&';const previous=window.confirm;try{window.confirm=()=>false;document.querySelector('#replace-all').click();if(e.value!=='😀ৰৱ ৰৱ রৱ')throw Error('cancel mutated document');window.confirm=()=>true;document.querySelector('#replace-all').click();return e.value;}finally{window.confirm=previous;}})()"),'😀$& $& রৱ');
 await evaluate("(()=>{const e=document.querySelector('#editor');e.dispatchEvent(new Event('compositionstart'));document.querySelector('#replace-all').click();e.dispatchEvent(new Event('compositionend'));})()");
 assert.equal(await evaluate("document.querySelector('#search-status').textContent"),'Finish composing first.');
 // Offline phrase preview: preserve unknown, mixed-script tokens and literal spacing.
 assert.deepEqual(await evaluate("(()=>{const p=document.querySelector('#roman-phrase');p.value='moi, AXOM! unknown moi2 ৰৱ';p.dispatchEvent(new Event('input'));document.querySelector('#preview-phrase').click();return {text:document.querySelector('#phrase-output').value,enabled:!document.querySelector('#insert-phrase').disabled}})()"),{text:'মই, অসম! unknown moi2 ৰৱ',enabled:true});
 assert.equal(await evaluate("(()=>{const e=document.querySelector('#editor'),p=document.querySelector('#roman-phrase');e.value='a😀b';e.dispatchEvent(new Event('input'));e.setSelectionRange(1,3);document.querySelector('#insert-phrase').click();return e.value})()"),'aমই, অসম! unknown moi2 ৰৱb');
 assert.deepEqual(await evaluate("(()=>{const p=document.querySelector('#roman-phrase');p.value='unknown';p.dispatchEvent(new Event('input'));const disabled=document.querySelector('#insert-phrase').disabled;document.querySelector('#preview-phrase').click();return {disabled,stillDisabled:document.querySelector('#insert-phrase').disabled,text:document.querySelector('#phrase-output').value}})()"),{disabled:true,stillDisabled:true,text:'unknown'});
 assert.equal(await evaluate("(()=>{const p=document.querySelector('#roman-phrase');p.value='moi';p.dispatchEvent(new Event('input'));document.querySelector('#preview-phrase').click();p.value='ami';document.querySelector('#insert-phrase').click();return document.querySelector('#insert-phrase').disabled})()"),true);
 await evaluate("(()=>{const p=document.querySelector('#roman-phrase');p.dispatchEvent(new Event('compositionstart'));document.querySelector('#preview-phrase').click();})()");
 assert.equal(await evaluate("document.querySelector('#phrase-status').textContent"),'Finish composing first.');
 await evaluate("document.querySelector('#roman-phrase').dispatchEvent(new Event('compositionend'))");

 // Portable custom dictionary: actual File input and Blob export, while offline.
 assert.deepEqual(await evaluate("(async()=>{const d=document.querySelector('#custom-lexicon'),input=document.querySelector('#dictionary-file'),r=document.querySelector('#roman');d.value='moi=আমি';document.querySelector('#apply-dictionary').click();r.value='moi';r.dispatchEvent(new Event('input'));const before=document.querySelector('#candidate').textContent;const transfer=new DataTransfer();transfer.items.add(new File(['MOI=মই\\r\\nkitap=কিতাপ'],'dictionary.txt',{type:'text/plain'}));input.files=transfer.files;input.dispatchEvent(new Event('change'));for(let i=0;i<100&&input.disabled;i++)await new Promise(resolve=>setTimeout(resolve,10));const draft=d.value,still=document.querySelector('#candidate').textContent;document.querySelector('#apply-dictionary').click();let blob,name;const make=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;try{URL.createObjectURL=b=>{blob=b;return make.call(URL,b)};HTMLAnchorElement.prototype.click=function(){name=this.download};d.value='moi=আমি';d.dispatchEvent(new Event('input'));document.querySelector('#export-dictionary').click();return {before,still,draft,active:document.querySelector('#candidate').textContent,name,exported:await blob.text()}}finally{URL.createObjectURL=make;HTMLAnchorElement.prototype.click=click;document.querySelector('#clear-dictionary').click()}})()"),{before:'আমি',still:'আমি',draft:'moi=মই\nkitap=কিতাপ',active:'মই',name:'assamese-dictionary.txt',exported:'moi=মই\nkitap=কিতাপ'});
 // Actual DOM guard wiring, synthetic cancelable beforeunload; no native-dialog claim.
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('#editor'),ack=document.querySelector('#acknowledge-saved'),old=window.confirm,oldClick=HTMLAnchorElement.prototype.click;function warned(){const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented}try{e.value='UNSAVED_SYNTHETIC';e.dispatchEvent(new Event('input'));const editWarned=warned();HTMLAnchorElement.prototype.click=function(){};document.querySelector('#download').click();const exportStillWarned=warned();window.confirm=()=>false;ack.click();const cancelWarned=warned();window.confirm=()=>true;ack.click();const acknowledged=!warned()&&ack.disabled;e.dispatchEvent(new CompositionEvent('compositionstart'));e.value='মই';e.dispatchEvent(new InputEvent('input',{isComposing:true}));const composing=ack.disabled&&warned();e.dispatchEvent(new CompositionEvent('compositionend'));const newEdit=warned()&&!ack.disabled;ack.click();return {editWarned,exportStillWarned,cancelWarned,acknowledged,composing,newEdit,cleanAfterAck:!warned()}}finally{window.confirm=old;HTMLAnchorElement.prototype.click=oldClick}})()"),{editWarned:true,exportStillWarned:true,cancelWarned:true,acknowledged:true,composing:true,newEdit:true,cleanAfterAck:true});
 // Unified bounded history, offline actual DOM and synthetic IME event sequence.
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('#editor'),u=document.querySelector('#undo'),r=document.querySelector('#redo');e.value='ৰৱ😀';e.dispatchEvent(new Event('input'));e.setSelectionRange(0,2,'backward');document.querySelector('#keyboard button').click();const edited=e.value;u.click();const restored={text:e.value,start:e.selectionStart,end:e.selectionEnd,direction:e.selectionDirection};r.click();const redone=e.value;u.click();e.dispatchEvent(new CompositionEvent('compositionstart'));const blocked=u.disabled&&r.disabled;e.value='মই';e.dispatchEvent(new InputEvent('input',{isComposing:true}));e.value='মই ঘৰ';e.dispatchEvent(new InputEvent('input',{isComposing:true}));e.dispatchEvent(new CompositionEvent('compositionend'));u.click();const imeUndo=e.value;r.click();const imeRedo=e.value;u.click();e.dispatchEvent(new InputEvent('beforeinput',{inputType:'insertText',cancelable:true}));e.value='new';e.dispatchEvent(new InputEvent('input',{inputType:'insertText'}));const invalidated=r.disabled;const key=new KeyboardEvent('keydown',{key:'z',ctrlKey:true,cancelable:true});e.dispatchEvent(key);const shortcut=key.defaultPrevented&&e.value==='ৰৱ😀';return {edited,restored,redone,blocked,imeUndo,imeRedo,invalidated,shortcut}})()"),{edited:'অ😀',restored:{text:'ৰৱ😀',start:0,end:2,direction:'backward'},redone:'অ😀',blocked:true,imeUndo:'ৰৱ😀',imeRedo:'মই ঘৰ',invalidated:true,shortcut:true});
 // Custom session dictionary: applied snapshot, precedence, atomic invalid draft and clear.
 assert.deepEqual(await evaluate("(()=>{const d=document.querySelector('#custom-lexicon');d.value='kitap=কিতাপ'+String.fromCharCode(10)+'moi=আমি';document.querySelector('#apply-dictionary').click();const p=document.querySelector('#roman-phrase');p.value='kitap moi';p.dispatchEvent(new Event('input'));document.querySelector('#preview-phrase').click();return {text:document.querySelector('#phrase-output').value,status:document.querySelector('#dictionary-status').textContent}})()"),{text:'কিতাপ আমি',status:'2 custom entries active · 1 built-in keys overridden.'});
 assert.deepEqual(await evaluate("(()=>{const r=document.querySelector('#roman');r.value='kitap';r.dispatchEvent(new Event('input'));const d=document.querySelector('#custom-lexicon');d.value='kitap=কিতাপ'+String.fromCharCode(10)+'KITAP=ঘৰ';document.querySelector('#apply-dictionary').click();return {text:document.querySelector('#candidate').textContent,unchanged:document.querySelector('#dictionary-status').textContent.includes('Previous active dictionary unchanged')}})()"),{text:'কিতাপ',unchanged:true});
 assert.deepEqual(await evaluate("(()=>{document.querySelector('#custom-lexicon').value='kitap=ঘৰ';document.querySelector('#apply-dictionary').click();return {word:document.querySelector('#candidate').textContent,preview:document.querySelector('#phrase-output').value,disabled:document.querySelector('#insert-phrase').disabled}})()"),{word:'ঘৰ',preview:'',disabled:true});
 assert.deepEqual(await evaluate("(()=>{document.querySelector('#clear-dictionary').click();const r=document.querySelector('#roman');r.value='moi';r.dispatchEvent(new Event('input'));return {word:document.querySelector('#candidate').textContent,draft:document.querySelector('#custom-lexicon').value,status:document.querySelector('#dictionary-status').textContent}})()"),{word:'মই',draft:'',status:'0 custom entries active · 0 built-in keys overridden.'});
 assert.equal(await evaluate("(()=>{const r=document.querySelector('#roman');r.value='ami';const e=document.querySelector('#editor'),before=e.value;document.querySelector('#use-candidate').click();return before===e.value&&document.querySelector('#candidate').textContent==='আমি'})()"),true);
 // Offline ranked candidates remain advisory and require current explicit selection.
 assert.deepEqual(await evaluate("(()=>{const r=document.querySelector('#roman');r.value='moj';r.dispatchEvent(new Event('input'));const e=document.querySelector('#editor'),before=e.value;const buttons=[...document.querySelectorAll('#ranked-suggestions button')];return {exactDisabled:document.querySelector('#use-candidate').disabled,hasMatch:buttons.some(b=>b.textContent.includes('moi (edit distance 1)')),unchanged:e.value===before}})()"),{exactDisabled:true,hasMatch:true,unchanged:true});
 assert.equal(await evaluate("(()=>{const r=document.querySelector('#roman'),e=document.querySelector('#editor');e.value='a';e.dispatchEvent(new Event('input'));e.setSelectionRange(1,1);[...document.querySelectorAll('#ranked-suggestions button')].find(b=>b.textContent.includes('moi (edit distance 1)')).click();return e.value})()"),'aমই');
 assert.equal(await evaluate("(()=>{const r=document.querySelector('#roman'),e=document.querySelector('#editor'),before=e.value,button=document.querySelector('#ranked-suggestions button');r.value='ami';button.click();return e.value===before})()"),true);
 assert.equal(await evaluate("(()=>{const r=document.querySelector('#roman');r.value='mo';r.dispatchEvent(new Event('input'));const old=document.querySelector('#ranked-suggestions button'),e=document.querySelector('#editor'),before=e.value;document.querySelector('#custom-lexicon').value='moi=আমি';document.querySelector('#apply-dictionary').click();old.click();return before===e.value&&document.querySelector('#ranked-suggestions button').textContent.startsWith('আমি')})()"),true);
 await evaluate("(()=>{document.querySelector('#clear-dictionary').click();document.querySelector('#roman').dispatchEvent(new Event('compositionstart'))})()");
 assert.equal(await evaluate("document.querySelectorAll('#ranked-suggestions button').length"),0);
 await evaluate("document.querySelector('#roman').dispatchEvent(new Event('compositionend'))");
 // Offline Unicode inspector reads selection, never mutates it, and clears stale snapshots.
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('#editor');e.value='aৰৱর😀b';e.dispatchEvent(new Event('input'));e.setSelectionRange(1,6);document.querySelector('#inspect-selection').click();return {text:e.value,codes:[...document.querySelectorAll('#inspection-rows tr')].map(r=>r.children[1].textContent)}})()"),{text:'aৰৱর😀b',codes:['U+09F0','U+09F1','U+09B0','U+1F600']});
 assert.equal(await evaluate("document.querySelector('#inspection-status').textContent.includes('13 UTF-8 bytes')"),true);
 await evaluate("(()=>{const e=document.querySelector('#editor');e.setSelectionRange(4,5);document.querySelector('#inspect-selection').click()})()");
 assert.equal(await evaluate("document.querySelector('#inspection-status').textContent"),'Select complete Unicode code points.');
 await evaluate("(()=>{const e=document.querySelector('#editor');e.setSelectionRange(0,1);document.querySelector('#inspect-selection').click();e.dispatchEvent(new Event('input'))})()");
 assert.equal(await evaluate("document.querySelectorAll('#inspection-rows tr').length"),0);
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='a'.repeat(1048577);e.dispatchEvent(new Event('input'))})()");
 assert.equal(await evaluate("document.querySelector('#count').textContent"),'Live counts paused above 1,048,576 UTF-16 units.');
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='ৰৱ';e.dispatchEvent(new Event('input'))})()");
 assert.equal(await evaluate("document.querySelector('#count').textContent"),'1 word · 2 characters · 1 line');
 // Offline original writing templates: preview, stale identity, selection consent, and composition.
 assert.deepEqual(await evaluate("(()=>{const s=document.querySelector('#template-select');s.value='as-letter';s.dispatchEvent(new Event('change'));document.querySelector('#template-show').click();const p=document.querySelector('#template-preview');return {options:s.options.length,lang:p.lang,enabled:!document.querySelector('#template-insert').disabled,placeholder:p.value.includes('[বিষয়]')}})()"),{options:7,lang:'as',enabled:true,placeholder:true});
 assert.equal(await evaluate("(()=>{const e=document.querySelector('#editor'),s=document.querySelector('#template-select'),before=e.value;s.value='en-notice';document.querySelector('#template-insert').click();return before===e.value&&document.querySelector('#template-insert').disabled})()"),true);
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('#editor');e.value='a😀b';e.dispatchEvent(new Event('input'));e.setSelectionRange(1,3);document.querySelector('#template-show').click();const p=document.querySelector('#template-preview'),old=window.confirm;try{window.confirm=()=>false;document.querySelector('#template-insert').click();const cancelled=e.value==='a😀b';window.confirm=()=>true;document.querySelector('#template-insert').click();return {cancelled,inserted:e.value==='a'+p.value+'b',lang:p.lang}}finally{window.confirm=old}})()"),{cancelled:true,inserted:true,lang:'en'});
 assert.equal(await evaluate("(()=>{const e=document.querySelector('#editor'),before=e.value;e.dispatchEvent(new Event('compositionstart'));document.querySelector('#template-insert').click();e.dispatchEvent(new Event('compositionend'));return e.value===before})()"),true);
 // Offline DOCX click: capture actual Blob and filename without writing a user file; independently parse XML.
 assert.deepEqual(await evaluate("(async()=>{const e=document.querySelector('#editor');e.value='ৰৱ & <tag> 😀'+String.fromCharCode(9)+'ক'+String.fromCharCode(10)+'end';e.dispatchEvent(new Event('input'));const expected=e.value;let blob,name;const make=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;try{URL.createObjectURL=b=>{blob=b;return make.call(URL,b)};HTMLAnchorElement.prototype.click=function(){name=this.download};document.querySelector('#download-docx').click();const bytes=await blob.arrayBuffer(),v=new DataView(bytes),decoder=new TextDecoder(),files={};let p=0;while(v.getUint32(p,true)===0x04034b50){const n=v.getUint16(p+26,true),size=v.getUint32(p+18,true),key=decoder.decode(new Uint8Array(bytes,p+30,n));files[key]=decoder.decode(new Uint8Array(bytes,p+30+n,size));p+=30+n+size;}const parser=new DOMParser(),docs=Object.values(files).map(x=>parser.parseFromString(x,'application/xml')),doc=docs[2],ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';const text=[...doc.getElementsByTagNameNS(ns,'p')].map(p=>[...p.getElementsByTagNameNS(ns,'r')].flatMap(r=>[...r.children].map(c=>c.localName==='tab'?String.fromCharCode(9):c.textContent)).join('')).join(String.fromCharCode(10));return {name,mime:blob.type,count:docs.length,valid:docs.every(d=>!d.querySelector('parsererror')),roundtrip:text===expected,unchanged:e.value===expected}}finally{URL.createObjectURL=make;HTMLAnchorElement.prototype.click=click}})()"),{name:'document.docx',mime:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',count:3,valid:true,roundtrip:true,unchanged:true});
 assert.equal(await evaluate("(()=>{const e=document.querySelector('#editor');e.value='a'.repeat(65537);e.dispatchEvent(new Event('input'));document.querySelector('#download-docx').click();return document.querySelector('#status').textContent})()"),'DOCX export supports up to 65,536 UTF-16 units.');
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='ৰৱ';e.dispatchEvent(new Event('input'))})()");
 // Actual Chromium PDF generation while offline, no file write or printer.
 // The browser itself must deliver beforeprint/afterprint, not synthetic dispatch.
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='PDF_SYNTHETIC_31A literal <tag> &'+String.fromCharCode(10)+'অসমীয়া লিখনী';e.dispatchEvent(new Event('input'));window.lpPdfEvents={before:0,after:0};window.addEventListener('beforeprint',()=>window.lpPdfEvents.before++);window.addEventListener('afterprint',()=>window.lpPdfEvents.after++);})()");
 const printed=await send('Page.printToPDF',{displayHeaderFooter:false,preferCSSPageSize:true,printBackground:false});
 assert.equal(typeof printed.data,'string');assert.ok(printed.data.length<2*1024*1024,'bounded synthetic PDF');
 const pdf=Buffer.from(printed.data,'base64');assert.equal(pdf.subarray(0,5).toString('ascii'),'%PDF-');
 assert.ok(pdf.subarray(-64).toString('ascii').includes('%%EOF'),'PDF end marker');
 assert.deepEqual(await evaluate("window.lpPdfEvents"),{before:1,after:1});
 assert.equal(await evaluate("document.querySelector('#print-document').textContent"),'');
 assert.equal(await evaluate("document.querySelector('#editor').value"),'PDF_SYNTHETIC_31A literal <tag> &\nঅসমীয়া লিখনী');
 // Optional independent extractor on the existing runner. Absence is reported, not a text-pass.
 let extracted;
 try{extracted=execFileSync('pdftotext',['-layout','-enc','UTF-8','-','-'],{input:pdf,encoding:'utf8',timeout:10000,maxBuffer:1024*1024});}
 catch(e){if(e.code!=='ENOENT')throw e;console.log('PDF extraction NOT RUN: pdftotext unavailable; binary/event checks only.');}
 if(extracted!==undefined){
  assert.ok(extracted.includes('PDF_SYNTHETIC_31A literal <tag> &'),'printed fixture text');
  for(const unwanted of ['Download DOCX','Find and replace','Offline application shell'])assert.ok(!extracted.includes(unwanted),'application interface leaked into PDF');
  assert.equal(extracted.split('\f').filter(p=>p.trim()).length,1,'one nonempty synthetic page');
  console.log('PDF extraction PASS: synthetic literal text present; named UI labels absent; one nonempty page. No visual/font or physical printer claim.');
 }
 assert.equal(await evaluate("(async()=>{const c=await caches.open("+JSON.stringify(CACHE_NAME)+");for(const r of await c.keys())if((await (await c.match(r)).text()).includes('PDF_SYNTHETIC_31A'))return false;return true})()"),true,'print fixture not in cached assets');
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='ৰৱ';e.dispatchEvent(new Event('input'));delete window.lpPdfEvents;})()");
 await assertPersistence('offline editing dictionary and exports',true);
 const axOffline=await assertAccessibleWriting();
 console.log('Accessibility tree offline PASS: '+JSON.stringify(axOffline)+'. Not screen-reader or physical-device certification.');
 // Writing scope remains excluded after the offline reload.
 assert.equal(await evaluate("!document.querySelector('#speech-heading,#audio-heading,#start,#stop,#mic-start,#audio-file')"),true,'excluded controls absent offline');
 await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await evaluate("window.confirm=()=>true;document.querySelector('#disable-offline').click()");
 await until(()=>evaluate("(async()=>!(await navigator.serviceWorker.getRegistration('/'))&&!(await caches.keys()).includes("+JSON.stringify(CACHE_NAME)+"))()"),'cache removal');
 await assertPersistence('offline cache removed',false);
 await evaluate("(()=>{const e=document.querySelector('#editor');e.value='PRIVATE_SYNTHETIC_FINAL';e.dispatchEvent(new Event('input'));document.querySelector('#acknowledge-saved').click()})()");
 await send('Page.reload',{ignoreCache:true});
 await until(()=>evaluate("!!document.querySelector('#keyboard button')&&document.querySelector('#editor').value===''"),'online reload after removal');
 assert.deepEqual(await evaluate("({draft:document.querySelector('#custom-lexicon').value,status:document.querySelector('#dictionary-status').textContent,undo:document.querySelector('#undo').disabled,redo:document.querySelector('#redo').disabled})"),{draft:'',status:'0 custom entries active · 0 built-in keys overridden.',undo:true,redo:true});
 await assertPersistence('final online reload',false);
 assert.deepEqual(exceptions,[],'page JS errors');assert.ok(requestCounts.get('static-get')>0,'no observed HTTP static requests');assert.deepEqual([...requestCounts].filter(([kind])=>kind!=='static-get'&&kind!=='non-http'&&kind!=='favicon-probe'),[],'unexpected page HTTP request metadata');
 console.log('Page network evidence: static GETs='+requestCounts.get('static-get')+', conventional favicon probes='+(requestCounts.get('favicon-probe')||0)+'; all other HTTP metadata refused by assertion.');
 console.log('Browser smoke passed: Assamese/English typing, explicit dictionary suggestions, UTF-16 edits, UTF-8 import, undo/redo, unsaved-work guard, offline literal search, custom dictionary, Unicode inspection, templates, DOCX roundtrip, PDF generation, offline shell/removal, canonical page network evidence, excluded speech/audio controls absent. No physical device or linguistic signoff.');
}finally{
 if(ws){for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('CDP closed'));}ws.close();}
 for(const child of [browser,server])if(child&&child.exitCode===null&&child.signalCode===null){child.kill();await until(()=>child.exitCode!==null||child.signalCode!==null,'process cleanup',5000).catch(()=>child.kill('SIGKILL'));}
 await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});
}

// Separate research-only synthetic worker fixture; no application assets changed.
if(process.argv.length===2)await import('./xlit-worker-browser-smoke.mjs');
