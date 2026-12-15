import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {stageProvider,verifyProvider} from './cloudflare-static-preflight.mjs';
import {stageHostedPortal,verifyHostedPortal} from './hosted-portal-review.mjs';
import {loadProviderProduct,loadHostedPortalProduct} from './provider-package-http.mjs';
import {makeServer} from './product-preview.mjs';
const fixtureOrigins=Object.freeze({'product-portal':'https://portal.example.invalid','imgengine-free':'https://images.example.invalid','language-platform':'https://language.example.invalid','design-platform':'https://design.example.invalid'});
const labels={'imgengine-free':'IMGENGINE Free','language-platform':'Language Platform','design-platform':'Design Platform'};
export function fixtureRouteTarget(raw,method,local,origins=fixtureOrigins){
 const u=new URL(raw),id=Object.keys(origins).find(k=>origins[k]===u.origin);
 if(!id||method!=='GET'||u.username||u.password||!Object.hasOwn(local,id))return null;
 const base=local[id];assert.match(base,/^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}$/);
 return base+u.pathname+u.search;
}
export async function verifyHostedOriginBrowser(chromium,unified){
 const dist=mkdtempSync(join(tmpdir(),'pp-hosted-browser-'));
 try{
  const source=join(dist,'unified-products');cpSync(unified,source,{recursive:true});
  const receipt=stageProvider(source,dist),portal=stageHostedPortal(dist,fixtureOrigins);
  const products=[loadHostedPortalProduct(dist,portal),...Object.keys(labels).map(id=>loadProviderProduct(id,source,join(dist,'cloudflare-review'),receipt))];
  await verifyPortalNavigation(chromium,products,fixtureOrigins);
  assert.deepEqual(verifyHostedPortal(dist),portal);assert.deepEqual(verifyProvider(source,join(dist,'cloudflare-review')),receipt);
  console.log('HOSTED_ORIGIN_BROWSER_PASS '+JSON.stringify({products:Object.keys(labels),distinctOrigins:4,externalRequests:0,publicationAuthorized:false,status:'intercepted-fixture-not-provider-acceptance'}));
 }finally{rmSync(dist,{recursive:true,force:true});}
}

// Chromium sees the selected HTTPS names, but every request must resolve to
// one of the four in-memory snapshots. Never forward browser headers or cookies.
export async function verifyPortalNavigation(chromium,products,origins){
 const servers=[];let browser;
 try{
  const local={};
  for(const product of products){
   const server=makeServer(product);servers.push(server);
   await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
   local[product.id]='http://127.0.0.1:'+server.address().port;
  }
  browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--disable-background-networking']});
  const context=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block'});
  const page=await context.newPage(),unexpected=[],errors=[];
  page.on('pageerror',e=>errors.push(e.name));
  await context.route('**/*',async route=>{
   const req=route.request(),target=fixtureRouteTarget(req.url(),req.method(),local,origins);
   if(!target){unexpected.push(new URL(req.url()).origin);return route.abort();}
   const response=await fetch(target,{redirect:'manual',signal:AbortSignal.timeout(10000)});
   const headers=Object.fromEntries([...response.headers].filter(([k])=>!['connection','keep-alive','transfer-encoding','content-length','date'].includes(k)));
   await route.fulfill({status:response.status,headers,body:Buffer.from(await response.arrayBuffer())});
  });
  await context.routeWebSocket('**/*',socket=>{unexpected.push('websocket');return socket.close();});
  for(const [id,label] of Object.entries(labels)){
   const home=await page.goto(origins['product-portal']+'/',{waitUntil:'load'});
   assert.equal(home?.status(),200);
   assert.equal(home.headers()['x-robots-tag'],'noindex, nofollow');
   if(origins['product-portal'].endsWith('.workers.dev')){
    assert.equal(await page.getByText('Free browser tools',{exact:true}).count(),1);
    assert.doesNotMatch(await page.title(),/review/i);
   }
   assert.equal(await page.getByRole('heading',{name:'Product Platform',exact:true}).count(),1);
   assert.equal(await page.evaluate(()=>location.origin),origins['product-portal']);
   const card=page.locator('article').filter({has:page.getByRole('heading',{name:label,exact:true})});
   const disclosures={'imgengine-free':'Selected images are processed in your browser','language-platform':'Documents and custom dictionaries are not automatically saved','design-platform':'The current design can remain in this browser'};
   assert.equal(await card.count(),1);assert.ok((await card.innerText()).includes(disclosures[id]));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   // Synthetic marker exists only in this isolated browser test context.
   await page.evaluate(()=>sessionStorage.setItem('pp-synthetic-origin-marker','test-only'));
   const link=page.getByRole('link',{name:'Open '+label,exact:true});
   assert.equal(await link.getAttribute('href'),origins[id]+'/');
   const [response]=await Promise.all([page.waitForNavigation({waitUntil:'load',timeout:30000}),link.click()]);
   assert.equal(response?.status(),200);assert.equal(page.url(),origins[id]+'/');
   assert.equal(response.headers()['x-robots-tag'],'noindex, nofollow');
   assert.match(response.headers()['content-security-policy'],/default-src 'none'/);
   assert.deepEqual(await page.evaluate(()=>({origin:location.origin,referrer:document.referrer,marker:sessionStorage.getItem('pp-synthetic-origin-marker')})),{origin:origins[id],referrer:'',marker:null});
   assert.ok((await page.title()).trim());
  }
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  await context.close();
 }finally{
  try{if(browser)await browser.close();}finally{
   for(const server of servers){if(server.listening){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}
  }
 }
}
