import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {verifyHostedPortal} from './hosted-portal-review.mjs';
import {verifyProvider} from './cloudflare-static-preflight.mjs';
import {snapshot,parseHeaders,makeServer,checkProduct} from './product-preview.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),ids=['design-platform','imgengine-free','language-platform'];
export function loadProviderProduct(id,source,provider,receipt){
 assert.ok(ids.includes(id));
 const pub=join(provider,id,'public'),{files,summary}=snapshot(pub);
 assert.deepEqual(summary,receipt.products[id].static);
 const header=files.get('/_headers');assert.ok(header);
 assert.equal(digest(header),receipt.products[id].headersSha256);
 const headers=parseHeaders(header.toString('utf8'));
 assert.deepEqual(verifyProvider(source,provider),receipt);
 return {id,files,summary,headers};
}
export async function checkExactHttpAssets(product){
 const server=makeServer(product);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  let served=0,bytes=0;
  for(const [path,expected] of product.files){
   if(path==='/_headers')continue;
   assert.match(path,/^\/[A-Za-z0-9_./-]+$/,'unreviewed preview route');
   const response=await fetch(origin+(path==='/index.html'?'/':path),{redirect:'manual',signal:AbortSignal.timeout(10000)});
   assert.equal(response.status,200,'local staged asset unavailable: '+path);
   assert.ok(response.headers.get('content-type'),'missing content type: '+path);
   assert.equal(response.headers.get('content-security-policy'),product.headers['content-security-policy']);
   assert.equal(response.headers.get('x-content-type-options'),'nosniff');
   assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow');
   assert.equal(response.headers.get('cache-control'),'no-store');
   const actual=Buffer.from(await response.arrayBuffer());
   assert.equal(actual.length,expected.length);assert.equal(digest(actual),digest(expected),'staged HTTP asset bytes differ: '+path);
   served++;bytes+=actual.length;
  }
  for(const path of ['/_headers','/wrangler.json','/receipt.json','/package.json','/api/example','/missing-preview-file']){
   const response=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(5000)});
   assert.equal(response.status,404,'metadata or missing path exposed: '+path);await response.arrayBuffer();
  }
  const refused=await fetch(origin+'/',{method:'POST',signal:AbortSignal.timeout(5000)});assert.equal(refused.status,405);await refused.arrayBuffer();
  assert.equal(served,product.summary.files-1);
  assert.equal(bytes,product.summary.bytes-product.files.get('/_headers').length);
  return {served,bytes,hiddenPolicyFiles:1};
 }finally{server.closeAllConnections();await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
}
export function loadHostedPortalProduct(dist,receipt){
 const {files,summary}=snapshot(join(dist,'hosted-portal-review','public'));
 assert.deepEqual(summary,receipt.static);
 assert.deepEqual([...files.keys()].sort(),['/_headers','/index.html','/portal.css','/styles.css','/tokens.css']);
 return {id:'product-portal',files,summary,headers:parseHeaders(files.get('/_headers').toString('utf8'))};
}
export async function verifyFourSiteHttp(base=root){
 const dist=join(base,'dist'),before=verifyHostedPortal(dist),products=await verifyProviderHttp(base);
 const portal=loadHostedPortalProduct(dist,before);
 await checkProduct(portal);
 const checked=await checkExactHttpAssets(portal);
 assert.equal(checked.served,4);
 assert.deepEqual(verifyHostedPortal(dist),before);
 assert.equal(products.checkoutCommit,before.checkoutCommit);
 assert.equal(products.providerReceiptSha256,before.providerReceiptSha256);
 return {...products,status:'four-site-local-http-verification-not-provider-acceptance',hostedPortalReceiptSha256:digest(readFileSync(join(dist,'hosted-portal-review','receipt.json'))),products:{...products.products,'product-portal':{staticSha256:portal.summary.sha256,...checked}}};
}
export async function verifyProviderHttp(base=root){
 const dist=join(base,'dist'),source=join(dist,'unified-products'),provider=join(dist,'cloudflare-review'),receipt=verifyProvider(source,provider);
 const result={};
 for(const id of ids){
  const product=loadProviderProduct(id,source,provider,receipt);
  await checkProduct(product);
  result[id]={staticSha256:product.summary.sha256,...await checkExactHttpAssets(product)};
 }
 assert.deepEqual(verifyProvider(source,provider),receipt);
 const receiptBytes=readFileSync(join(provider,'receipt.json'));assert.ok(receiptBytes.length<=16384);
 return {schema:1,status:'local-staged-http-verification-not-provider-acceptance',checkoutCommit:receipt.checkoutCommit,providerReceiptSha256:digest(receiptBytes),publicationAuthorized:false,products:result};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.ok(process.argv.length===2||process.argv.length===3&&process.argv[2]==='--include-hosted-portal');
 const all=process.argv[2]==='--include-hosted-portal';
 console.log((all?'FOUR_SITE_HTTP_PASS ':'PROVIDER_PACKAGE_HTTP_PASS ')+JSON.stringify(await (all?verifyFourSiteHttp():verifyProviderHttp())));
}
