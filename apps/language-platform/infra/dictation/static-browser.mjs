// Run after the original microphone and WAV journey in the same CI workflow.
// Serve the actual disk readback without the local preview's model route.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from './build-static.mjs';
import {policy,server} from './edition.mjs';
import {MODEL_CACHE} from './model-parts.mjs';

export async function checkStatic(browser,temp,wav,expected){
 const root=await mkdtemp(join(temp,'as-static-'));
 let context,app;
 try{
  const data=await build('speech',join(root,'speech'));
  assert.ok(!data.has('/model_cpu_int8.onnx')&&!data.has('/runtime.tgz')&&!data.has('/sw.js'));
  const parts=[...data.keys()].filter(k=>k.endsWith('.bin'));
  assert.equal(parts.length,24);
  app=server(data,{...policy,'X-Robots-Tag':'noindex, nofollow'});
  app.listen(0,'127.0.0.1');await once(app,'listening');
  const origin='http://127.0.0.1:'+app.address().port;
  context=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block'});
  const attempts=[],errors=[],seen=new Set();
  let damage=true;
  await context.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin!==origin||url.search||!data.has(url.pathname)||req.method()!=='GET'||req.postData()){
    errors.push('Unexpected request');return route.abort();
   }
   seen.add(url.pathname);
   if(parts.includes(url.pathname)){
    attempts.push(url.pathname);
    if(damage)return route.fulfill({status:200,body:'damaged'});
   }
   return route.continue();
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.name));
  const phase=want=>page.waitForFunction(value=>document.querySelector('#dictation').dataset.phase===value,
   want,{timeout:100000});
  const load=()=>page.click('#speech-load');
  const finish=async()=>{
   if(!(await page.locator('#session-disclosure').evaluate(node=>node.open)))await page.locator('#session-disclosure > summary').click();
   page.once('dialog',d=>d.accept());
   await page.click('#finish-session');await phase('off');
  };
  const response=await page.goto(origin+'/');
  assert.equal(response.headers()['x-robots-tag'],'noindex, nofollow');
  assert.match(response.headers()['permissions-policy'],/microphone=\(self\)/);
  await page.waitForFunction(()=>document.querySelector('#voice-status').textContent.length>0);
  assert.equal(await page.locator('#voice-more-tools').getAttribute('open'),null);
  assert.equal(await page.locator('#voice-cache-tools').getAttribute('open'),null);
  assert.equal(await page.locator('#speech-remove').isVisible(),false);
  assert.equal(await page.locator('#voice-navigation').getAttribute('open'),null);
  assert.equal(await page.locator('#wave-input').isVisible(),false);
  assert.ok(!await page.isChecked('#speech-remember'));
  assert.ok(!seen.has('/recognize.mjs')&&!seen.has('/ort-wasm-simd-threaded.wasm'));
  assert.equal(attempts.length,0);
  await page.selectOption('#interface-language','en');
  await page.fill('#editor','Keep');
  await load();
  await page.waitForFunction(()=>document.querySelector('#voice-status').textContent.includes('Could not load'));
  await phase('off');
  assert.equal(attempts.length,1);
  assert.equal(await page.inputValue('#editor'),'Keep');
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
  damage=false;attempts.length=0;
  await page.locator('#voice-cache-tools summary').click();
  await page.check('#speech-remember');await load();await phase('ready');
  assert.deepEqual(attempts,parts);
  assert.ok(seen.has('/ort-wasm-simd-threaded.wasm'));
  assert.equal(await page.evaluate(()=>document.querySelector('#speech-progress').value),parts.length);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setInputFiles('#speech-file',{name:'test.wav',mimeType:'audio/wav',buffer:wav});
  await phase('review');
  assert.equal(await page.inputValue('#speech-draft'),expected);
  assert.equal(await page.inputValue('#editor'),'Keep');
  await finish();
  assert.ok(!await page.isChecked('#speech-remember'));
  assert.equal(await page.inputValue('#speech-draft'),'');
  assert.deepEqual(await page.evaluate(async name=>(await (await caches.open(name)).keys())
   .map(k=>new URL(k.url).pathname).sort(),MODEL_CACHE),parts);
  attempts.length=0;
  await page.check('#speech-remember');await load();await phase('ready');
  assert.equal(attempts.length,0);
  await finish();await page.click('#speech-remove');
  await page.waitForFunction(()=>!document.querySelector('#speech-remove').disabled);
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
  assert.deepEqual(errors,[]);
  console.log('AS_STATIC_WASM_PASS verified 24 parts, damage rejection, WAV parity, optional cache reuse and removal');
 }finally{
  await context?.close();app?.close();await rm(root,{recursive:true,force:true});
 }
}
