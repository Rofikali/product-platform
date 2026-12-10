import assert from 'node:assert/strict';
const expected=Object.freeze({
 'imgengine-free':['/','/about/','/application-photo/','/compress-image/','/contact/','/convert-image/','/crop-image/','/image-to-pdf/','/photo-sheet/','/privacy/','/resize-image/','/rotate-image/','/signature-maker/','/support/','/terms/'],
 'language-platform':['/'],
 'design-platform':['/']
});
export function publicRoutes(id,files){
 assert.ok(Object.hasOwn(expected,id));
 const routes=[],fallbacks=[];
 for(const path of files.keys()){
  if(!path.endsWith('.html'))continue;
  if(['/200.html','/404.html'].includes(path)){fallbacks.push(path);continue;}
  assert.match(path,/^\/(?:[a-z0-9-]+\/)*index\.html$/,'unexpected public HTML page');
  routes.push(path.slice(0,-'index.html'.length));
 }
 assert.deepEqual(routes.sort(),[...expected[id]].sort(),'public route scope changed: '+id);
 assert.deepEqual(fallbacks.sort(),id==='imgengine-free'?['/404.html']:id==='design-platform'?['/200.html','/404.html']:[]);
 return routes;
}
export function validateLink(href,origin,route,files,routes,anchors){
 assert.ok(typeof href==='string'&&href.length<=2048);
 if(href.startsWith('mailto:'))return 'contact-link-not-opened';
 const target=new URL(href,origin+route);
 assert.equal(target.origin,origin,'unexpected cross-origin navigation link');
 assert.ok(!target.username&&!target.password&&!target.search,'unexpected navigation query');
 const path=target.pathname;
 const normalized=path==='/index.html'?'/':path.endsWith('/index.html')?path.slice(0,-'index.html'.length):path.endsWith('/')?path:path+'/';
 const routeTarget=routes.includes(normalized);
 assert.ok(routeTarget||files.has(path)&&!['/_headers','/200.html','/404.html'].includes(path),'unknown navigation target: '+path);
 if(target.hash&&routeTarget&&normalized===route)assert.ok(anchors.has(decodeURIComponent(target.hash.slice(1))),'missing same-page fragment');
 return routeTarget?'internal-page':'internal-asset';
}
export function verifyHostDisclosure(id,route,text){
 if(id==='imgengine-free'&&route==='/privacy/'){
  assert.ok(typeof text==='string'&&text.includes('Cloudflare Workers Static Assets delivers the static site.')&&!text.includes('Cloudflare Pages'),'IMGENGINE hosting disclosure differs from intended target');
 }
}
export async function verifyStaticRoutes(page,product,origin){
 const routes=publicRoutes(product.id,product.files);
 const summary={pages:0,internalPages:0,internalAssets:0,contactLinks:0};
 for(const route of routes){
  const response=await page.goto(origin+route,{waitUntil:'load',timeout:30000});
  assert.equal(response?.status(),200);
  assert.equal(page.url(),origin+route);
  assert.match(response.headers()['content-security-policy'],/default-src 'none'/);
  assert.equal(response.headers()['x-robots-tag'],'noindex, nofollow');
  const dom=await page.evaluate(()=>({title:document.title,heading:document.querySelector('h1')?.textContent?.trim(),mainText:document.querySelector('main')?.textContent??'',links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')),anchors:[...document.querySelectorAll('[id]')].map(e=>e.id)}));
  assert.ok(dom.title.trim()&&dom.heading,'missing title or main heading');
  verifyHostDisclosure(product.id,route,dom.mainText);
  assert.ok(dom.links.length<=500&&dom.anchors.length<=2000);
  for(const link of dom.links){
   const kind=validateLink(link,origin,route,product.files,routes,new Set(dom.anchors));
   if(kind==='internal-page')summary.internalPages++;
   else if(kind==='internal-asset')summary.internalAssets++;
   else summary.contactLinks++;
  }
  summary.pages++;
 }
 for(const path of ['/api/example','/unknown-product-page','/_headers']){
  const response=await page.request.get(origin+path,{maxRedirects:0,timeout:10000});
  assert.equal(response.status(),404,'unexpected fallback for '+product.id);await response.dispose();
 }
 return summary;
}
