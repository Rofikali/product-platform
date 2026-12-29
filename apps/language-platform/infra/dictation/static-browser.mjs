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
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await page.locator('main>header').evaluate(node=>node.scrollWidth===node.clientWidth),true);
  assert.equal(await page.locator('#studio-voice-mode').evaluate(node=>node.closest('#script-dock')!==null),true);
  assert.ok(await page.locator('.studio-header-actions').evaluate(node=>node.getBoundingClientRect().bottom<=document.querySelector('main>header').getBoundingClientRect().bottom));
  assert.equal(await page.locator('#studio-command-menu').isVisible(),false);
  assert.equal(await page.locator('#studio-selection-popover').isVisible(),false);
  await page.setViewportSize({width:1920,height:1000});
  assert.equal(await page.locator('main>header').evaluate(node=>node.scrollWidth===node.clientWidth),true);
  assert.equal(await page.locator('#interface-language').evaluate(node=>node.closest('#script-dock')!==null),true);
  assert.ok(await page.locator('.editor-options .editor-option label').evaluate(node=>node.getBoundingClientRect().width>=45));
  assert.equal(await page.locator('#copy').evaluate(node=>node.closest('#editor-format-tools')!==null),true);
  assert.equal(await page.locator('#voice-quick-actions').evaluate(node=>node.closest('#editor-format-tools')!==null),true);
  await page.setViewportSize({width:1280,height:900});
  assert.equal(await page.locator('main>header').evaluate(node=>node.scrollWidth===node.clientWidth),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1440,height:900});
  const studioToolbar=page.locator('#editor-format-tools');
  await page.locator('#studio-font-size-stepper button[aria-label="Increase font size"]').click();
  assert.equal(await page.locator('#studio-font-size-stepper output').textContent(),'16');
  await page.locator('#studio-font-size-stepper button[aria-label="Decrease font size"]').click();
  assert.equal(await page.locator('#studio-font-size-stepper output').textContent(),'14');
  await page.locator('.studio-format-collapse').click();
  assert.equal(await studioToolbar.getAttribute('data-collapsed'),'true');
  await page.locator('.studio-format-pill').click();
  assert.equal(await studioToolbar.getAttribute('data-collapsed'),'false');
  const workspaceEditor=page.locator('#editor');
  await workspaceEditor.fill('/');
  await workspaceEditor.pressSequentially('signature');
  assert.equal(await page.locator('#studio-command-menu').isVisible(),true);
  await workspaceEditor.press('Enter');
  assert.ok((await workspaceEditor.inputValue()).startsWith(String.fromCodePoint(0x0987,0x09a4,0x09bf)));
  assert.equal(await page.locator('#studio-command-menu').isVisible(),false);
  await workspaceEditor.fill('selection text');
  await workspaceEditor.evaluate(el=>{el.focus();el.setSelectionRange(0,9);el.dispatchEvent(new Event('select',{bubbles:true}));});
  assert.equal(await page.locator('#studio-selection-popover').isVisible(),true);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('main')).marginLeft==='0px');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const selectionBox=await page.locator('#studio-selection-popover').boundingBox();
  assert.ok(selectionBox.x>=0&&selectionBox.x+selectionBox.width<=390);
  await workspaceEditor.fill('');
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
