import assert from 'node:assert/strict';
import {loadPortal,loadUnifiedProduct,startPreview,ports} from './product-preview.mjs';
export async function verifyUnifiedNavigation(chromium,dir){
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
   if(id==='language-platform')assert.equal(await page.locator('#editor').count(),1);
   else assert.ok(await page.locator('body').innerText());
  }
  assert.deepEqual(external,[],'unexpected external request');
  assert.deepEqual(errors,[],'unexpected page error');
  await context.close();
  console.log('UNIFIED_PORTAL_NAVIGATION_PASS '+JSON.stringify({products:ids,viewport:360,status:'local-only-not-release-approved'}));
 }finally{try{if(browser)await browser.close();}finally{await session.close();}}
}
