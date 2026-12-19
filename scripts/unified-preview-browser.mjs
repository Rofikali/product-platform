import assert from 'node:assert/strict';
import {checkLanguageWriting,checkGuidedWriting,checkPhoneticWord,checkPageLayout} from '../tests/product-acceptance/language-current.mjs';
import {verifyStaticRoutes} from './static-route-acceptance.mjs';
import {loadPortal,loadUnifiedProduct,startPreview,ports} from './product-preview.mjs';
async function verifyLanguageBrowser(engine){
 const browser=await engine.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.name));
  const origin='http://127.0.0.1:'+ports['language-platform'];
  await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin===origin||['blob:','data:'].includes(url.protocol))return route.continue();
   external.push(url.origin);return route.abort();
  });
  assert.equal((await page.goto(origin+'/'))?.status(),200);
  await checkGuidedWriting(page,engine.name());
  await checkPhoneticWord(page,engine.name());
  await checkPageLayout(page,engine.name());
  assert.deepEqual(external,[],'unexpected external request');
  assert.deepEqual(errors,[],'unexpected page error');
 }finally{await browser.close();}
}
export async function verifyUnifiedNavigation(chromium,dir,extraLanguageEngines=[]){
 const ids=['imgengine-free','language-platform','design-platform'];
 const products=[loadPortal(),...ids.map(id=>loadUnifiedProduct(id,dir))];
 const session=await startPreview(products);let browser;
 try{
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.name));
  const allowed=new Set(Object.values(ports).map(p=>'http://127.0.0.1:'+p));
  await context.route('**/*',route=>{const url=new URL(route.request().url());if(!allowed.has(url.origin)&&!['blob:','data:'].includes(url.protocol)){external.push(url.origin);return route.abort();}return route.continue();});
  const launcher='http://127.0.0.1:'+ports['product-portal']+'/';
  for(const [id,label] of [['imgengine-free','IMGENGINE Free'],['language-platform','Language Platform'],['design-platform','Design Platform']]){
   await page.goto(launcher,{waitUntil:'load'});
   assert.equal(await page.getByRole('heading',{name:'Product Platform',exact:true}).count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'portal mobile overflow');
   const link=page.getByRole('link',{name:'Open '+label,exact:true});
   assert.equal(await link.count(),1);assert.ok(await link.evaluate(e=>e.getBoundingClientRect().height>=44));
   const destination='http://127.0.0.1:'+ports[id]+'/';
   const [response]=await Promise.all([page.waitForNavigation({waitUntil:'load',timeout:30000}),link.click()]);
   assert.equal(response?.status(),200);assert.equal(page.url(),destination);
   assert.match(response.headers()['content-security-policy'],/default-src 'none'/);
   assert.equal(response.headers()['x-robots-tag'],'noindex, nofollow');
   assert.ok((await page.title()).trim().length>0);
   if(id==='imgengine-free'){
    const scope=page.locator('.pp-ui[data-theme="dark"]');assert.equal(await scope.count(),1);
    assert.equal(await scope.evaluate(e=>getComputedStyle(e).getPropertyValue('--pp-focus').trim()),'#93c5fd');
    const skip=page.getByRole('link',{name:'Skip to content',exact:true});assert.equal(await skip.count(),1);
    await skip.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
    assert.equal(await skip.evaluate(e=>e.matches(':focus-visible')),true);
    assert.equal(await skip.evaluate(e=>getComputedStyle(e).outlineColor),'rgb(147, 197, 253)');
    assert.equal(await skip.evaluate(e=>getComputedStyle(e).outlineWidth),'3px');
    console.log('IMGENGINE_SHARED_FOCUS_PASS');
    await page.goto(destination+'image-to-pdf/',{waitUntil:'load'});
    const create=page.getByRole('button',{name:'Create PDF',exact:false}).first();
    assert.equal(await create.count(),1);
    assert.equal(await create.evaluate(e=>getComputedStyle(e).minHeight),'44px');
    assert.ok(await create.evaluate(e=>e.getBoundingClientRect().height>=44));
    console.log('IMGENGINE_SHARED_CONTROL_PASS');
   }
   if(id==='design-platform'){
    const main=page.locator('main.app-shell.pp-ui[data-theme="light"]');assert.equal(await main.count(),1);
    assert.equal(await main.evaluate(e=>getComputedStyle(e).getPropertyValue('--pp-focus').trim()),'#1d4ed8');
    const choice=page.locator('#template-choice');await choice.focus();
    assert.equal(await choice.evaluate(e=>getComputedStyle(e).getPropertyValue('--pp-focus').trim()),'#1d4ed8');
    await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
    assert.equal(await choice.evaluate(e=>e.matches(':focus-visible')),true);
    assert.equal(await choice.evaluate(e=>getComputedStyle(e).outlineColor),'rgb(29, 78, 216)');
    assert.equal(await choice.evaluate(e=>getComputedStyle(e).outlineWidth),'3px');
    console.log('DESIGN_SHARED_FOCUS_PASS');
    await page.getByRole('button',{name:'Add text',exact:false}).click();
    const movement=page.getByRole('button',{name:'Move up',exact:true});
    assert.equal(await movement.count(),1);
    assert.equal(await movement.evaluate(e=>getComputedStyle(e).minHeight),'44px');
    assert.ok(await movement.evaluate(e=>e.getBoundingClientRect().height>=44));
    console.log('DESIGN_SHARED_CONTROL_PASS');
    const disclosure=page.locator('#local-data-notice');
    await page.waitForFunction(()=>localStorage.getItem('design-platform:document:v1')!==null);
    const before=await page.evaluate(()=>localStorage.getItem('design-platform:document:v1'));
    assert.ok(before);
    await disclosure.locator('summary').click();
    assert.equal(await disclosure.evaluate(e=>e.open),true);
    assert.match(await disclosure.innerText(),/Saved data may remain after you close the tab/);
    assert.equal(await movement.count(),1);
    await disclosure.locator('summary').click();
    assert.equal(await disclosure.evaluate(e=>e.open),false);
    assert.equal(await page.evaluate(()=>localStorage.getItem('design-platform:document:v1')),before);
    assert.equal(page.url(),destination);
    console.log('DESIGN_LOCAL_DATA_NOTICE_PASS');
    const shortcuts=page.getByRole('navigation',{name:'Editor sections',exact:true});
    for(const [label,target] of [['Go to canvas','design-canvas'],['Go to tools','design-tools']]){
     const shortcut=shortcuts.getByRole('link',{name:label,exact:true});
     assert.ok(await shortcut.evaluate(e=>e.getBoundingClientRect().height>=44));
     await shortcut.focus();await page.keyboard.press('Enter');
     await page.waitForFunction(id=>location.hash==='#'+id&&document.activeElement?.id===id,target);
     assert.equal(await page.locator('#'+target).count(),1);
     assert.equal(await page.evaluate(()=>localStorage.getItem('design-platform:document:v1')),before);
    }
    assert.equal(await movement.count(),1);
    console.log('DESIGN_SECTION_NAVIGATION_PASS');
   }
   if(id==='language-platform'){
    const editor=page.locator('#editor');assert.equal(await editor.count(),1);
    for(const [scheme,color] of [['light','rgb(29, 78, 216)'],['dark','rgb(147, 197, 253)']]){
     await page.emulateMedia({colorScheme:scheme});
     await editor.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
     assert.equal(await editor.evaluate(e=>e.matches(':focus-visible')),true);
     assert.equal(await editor.evaluate(e=>getComputedStyle(e).outlineColor),color);
     assert.equal(await editor.evaluate(e=>getComputedStyle(e).outlineWidth),'3px');
    }
    await page.emulateMedia({colorScheme:'light'});
    console.log('LANGUAGE_SHARED_FOCUS_PASS');
    await checkLanguageWriting(page);
    await checkGuidedWriting(page,chromium.name());
    await checkPhoneticWord(page,chromium.name());
    await checkPageLayout(page,chromium.name());
   }
   else assert.ok(await page.locator('body').innerText());
  }
  const routeEvidence={};
  for(const product of products.filter(p=>p.id!=='product-portal')){
   routeEvidence[product.id]=await verifyStaticRoutes(page,product,'http://127.0.0.1:'+ports[product.id]);
  }
  console.log('STATIC_ROUTE_ACCEPTANCE '+JSON.stringify({products:routeEvidence,status:'local-only-not-provider-acceptance'}));
  assert.deepEqual(external,[],'unexpected external request');
  assert.deepEqual(errors,[],'unexpected page error');
  await context.close();
  for(const engine of extraLanguageEngines)await verifyLanguageBrowser(engine);
  console.log('UNIFIED_PORTAL_NAVIGATION_PASS '+JSON.stringify({products:ids,viewport:360,status:'local-only-not-release-approved'}));
 }finally{try{if(browser)await browser.close();}finally{await session.close();}}
}
