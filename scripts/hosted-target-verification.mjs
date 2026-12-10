import assert from 'node:assert/strict';
import {readFileSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {digest} from './scoped-transfer-lib.mjs';
import {snapshot,parseHeaders} from './product-preview.mjs';
import {verifyWorkersDevReview,workerNameForOrigin} from './workers-dev-review.mjs';
import {offlineWorkersFixtureAccount} from './hosted-portal-review.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const ids=['design-platform','imgengine-free','language-platform','product-portal'];
const denied=['/_headers','/wrangler.json','/receipt.json','/package.json','/api/example','/pp-missing-verification-file'];
const maxRequests=256,maxBody=25*1024*1024;
const hex=/^[a-f0-9]{64}$/;
function read(p,max){const s=lstatSync(p);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max);const b=readFileSync(p);assert.equal(b.length,s.size);return b;}
export function canonicalAssetRoute(path){
 assert.ok(typeof path==='string'&&path.length<=1024&&/^\/[A-Za-z0-9_./-]+$/.test(path)&&path.slice(1).split('/').every(p=>p&&!p.startsWith('.')),'unsafe hosted asset path');
 if(path==='/index.html')return '/';
 if(path.endsWith('/index.html'))return path.slice(0,-'index.html'.length);
 if(path.endsWith('.html'))return path.slice(0,-5);
 return path;
}
export function planHostedRequests(files,config){
 assert.equal(config.assets.html_handling,'auto-trailing-slash');
 assert.ok(['none','404-page'].includes(config.assets.not_found_handling));
 const routes=new Set(),requests=[];
 for(const [path,bytes] of files){
  if(path==='/_headers')continue;
  assert.ok(Buffer.isBuffer(bytes)&&bytes.length<=maxBody);
  const route=canonicalAssetRoute(path);assert.ok(!routes.has(route)&&!denied.includes(route),'ambiguous hosted route');routes.add(route);
  // Cloudflare serves the nearest custom 404 body with status 404 for a missing route.
  if(path==='/404.html'&&config.assets.not_found_handling==='404-page')continue;
  requests.push({route,status:200,bytes:bytes.length,sha256:digest(bytes)});
 }
 assert.ok(routes.has('/'),'missing root asset');
 const custom=config.assets.not_found_handling==='404-page'?files.get('/404.html'):null;
 assert.ok(config.assets.not_found_handling!=='404-page'||Buffer.isBuffer(custom),'missing custom 404');
 for(const route of denied)requests.push({route,status:404,...(route==='/pp-missing-verification-file'&&custom?{bytes:custom.length,sha256:digest(custom)}:{})});
 assert.ok(requests.length<=maxRequests,'hosted request count exceeds reviewed bound');
 return requests;
}
async function verifyBody(response,expected){
 assert.ok(response.body,'missing hosted response body');
 const reader=response.body.getReader(),hash=createHash('sha256');let bytes=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;
   bytes+=value.byteLength;assert.ok(bytes<=expected.bytes&&bytes<=maxBody,'hosted body exceeds expected bound');hash.update(value);
  }
  assert.equal(bytes,expected.bytes,'hosted body length differs');
  assert.equal(hash.digest('hex'),expected.sha256,'hosted body digest differs');
 }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
export async function checkHostedTarget({origin,subdomain,files,config,headers},request=fetch){
 assert.ok(subdomain!==offlineWorkersFixtureAccount,'offline fixture cannot be contacted');
 assert.equal(workerNameForOrigin(origin,subdomain),config.name);
 const steps=planHostedRequests(files,config);
 const overall=AbortSignal.timeout(180000);
 let assets=0,verifiedBytes=0,deniedPaths=0,custom404=false;
 for(const expected of steps){
  const url=origin+expected.route;
  assert.equal(new URL(url).origin,origin);
  const response=await request(url,{method:'GET',redirect:'manual',credentials:'omit',cache:'no-store',headers:{'Accept-Encoding':'identity'},signal:AbortSignal.any([overall,AbortSignal.timeout(10000)])});
  try{
   assert.ok(!response.redirected&&(!response.url||response.url===url),'unexpected hosted redirect or response URL');
   assert.equal(response.status,expected.status,'unexpected hosted status: '+expected.route);
   if(expected.status===200){
    assert.ok(response.headers.get('content-type'),'missing hosted content type');
    for(const [name,value] of Object.entries(headers)){
     if(name==='cache-control')continue; // local simulator cache policy is not a provider guarantee
     assert.equal(response.headers.get(name),value,'hosted security header mismatch: '+name+' '+expected.route);
    }
    await verifyBody(response,expected);assets++;verifiedBytes+=expected.bytes;
   }else{
    deniedPaths++;
    if(expected.sha256){await verifyBody(response,expected);custom404=true;}
   }
  }finally{if(response.body&&!response.body.locked)await response.body.cancel().catch(()=>{});}
 }
 return {assets,verifiedBytes,deniedPaths,custom404,requests:steps.length};
}
export async function verifyHostedRelease(base,subdomain,id,expectedReceiptSha,request=fetch){
 assert.ok(ids.includes(id),'explicit single product required');
 assert.match(expectedReceiptSha,hex);assert.notEqual(subdomain,offlineWorkersFixtureAccount);
 const dist=join(base,'dist','workers-dev-review'),receiptBytes=read(join(dist,'receipt.json'),1024*1024);
 assert.equal(digest(receiptBytes),expectedReceiptSha,'review receipt differs from explicitly selected target');
 const target=verifyWorkersDevReview(base,subdomain),p=target.products[id];
 const pub=join(dist,id,'public'),{files,summary}=snapshot(pub);
 assert.deepEqual(summary,p.static);
 const configBytes=read(join(dist,id,'wrangler.json'),8192);assert.equal(digest(configBytes),p.configSha256);
 const config=JSON.parse(configBytes),headers=parseHeaders(files.get('/_headers').toString('utf8'));
 const result=await checkHostedTarget({origin:p.origin,subdomain,files,config,headers},request);
 assert.deepEqual(verifyWorkersDevReview(base,subdomain),target);
 assert.equal(digest(read(join(dist,'receipt.json'),1024*1024)),expectedReceiptSha);
 return {schema:1,status:'hosted-http-observation-not-release-approval',checkoutCommit:target.checkoutCommit,targetReceiptSha256:expectedReceiptSha,product:id,origin:p.origin,staticSha256:p.static.sha256,configSha256:p.configSha256,observedAt:new Date().toISOString(),...result,publicationAuthorized:false,providerWritePerformed:false,limitations:['Point-in-time public HTTPS observation, not provider account/deployment/version verification.','No browser behavior, physical acceptance, rights clearance or other product availability inferred.','Exact decoded body and security headers required; provider transformations or redirects must be investigated separately.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [subdomain,id,sha,confirm,...rest]=process.argv.slice(2);
 assert.ok(rest.length===0&&confirm==='--confirm-public-https-read','explicit public HTTPS read authorization flag required');
 try{console.log('HOSTED_TARGET_HTTP_OBSERVED '+JSON.stringify(await verifyHostedRelease(root,subdomain,id,sha)));}
 catch(e){console.error('HOSTED_TARGET_HTTP_FAILED: '+e.message);process.exitCode=1;}
}
