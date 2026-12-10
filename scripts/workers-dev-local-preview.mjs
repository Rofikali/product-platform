import assert from 'node:assert/strict';
import {readFileSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {verifyWorkersDevReview} from './workers-dev-review.mjs';
import {snapshot,parseHeaders,startPreview,ports} from './product-preview.mjs';
import {checkExactHttpAssets} from './provider-package-http.mjs';
import {offlineWorkersFixtureAccount} from './hosted-portal-review.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const ids=['design-platform','imgengine-free','language-platform','product-portal'];
function readReceipt(base){
 const path=join(base,'dist','workers-dev-review','receipt.json'),s=lstatSync(path);
 assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=1024*1024);
 const bytes=readFileSync(path);assert.equal(bytes.length,s.size);return bytes;
}
export function loadExactTargets(base,subdomain,expectedSha,build){
 assert.match(expectedSha,/^[a-f0-9]{64}$/,'explicit reviewed target receipt SHA-256 required');
 const original=readReceipt(base);
 assert.equal(digest(original),expectedSha,'reviewed target receipt hash mismatch');
 const receipt=verifyWorkersDevReview(base,subdomain,build);
 assert.equal(receipt.publicationAuthorized,false);assert.equal(receipt.providerCallsMade,false);
 const products=ids.map(id=>{
  const {files,summary}=snapshot(join(base,'dist','workers-dev-review',id,'public'));
  assert.deepEqual(summary,receipt.products[id].static);
  const header=files.get('/_headers');assert.ok(header);
  assert.match(header.toString('utf8'),/^  X-Robots-Tag: noindex, nofollow$/mi);
  return {id,files,summary,headers:parseHeaders(header.toString('utf8'))};
 });
 assert.deepEqual(verifyWorkersDevReview(base,subdomain,build),receipt);
 assert.deepEqual(readReceipt(base),original);
 return {receipt,products};
}
export function observation(target,sha){
 return {schema:1,status:'exact-target-loopback-not-release-approval',checkoutCommit:target.receipt.checkoutCommit,targetReceiptSha256:sha,publicationAuthorized:false,providerCallsMade:false,products:Object.fromEntries(target.products.map(p=>[p.id,{origin:'http://127.0.0.1:'+ports[p.id],static:p.summary}])),limitations:['Loopback simulation only; not Cloudflare routing, provider account or real device acceptance.','Portal retains exact real target links; do not follow them until separately authorized live verification.','Use synthetic inputs only. No public tunnel or remote bind.']};
}
export async function checkExactTargets(base,subdomain,sha,build){
 const target=loadExactTargets(base,subdomain,sha,build),coverage={};
 for(const product of target.products)coverage[product.id]=await checkExactHttpAssets(product);
 const after=loadExactTargets(base,subdomain,sha,build);
 assert.deepEqual(after.receipt,target.receipt);
 return {...observation(target,sha),coverage};
}
export async function serveExactTargets(base,subdomain,sha,build){
 assert.notEqual(subdomain,offlineWorkersFixtureAccount,'offline CI fixture is not an operator destination');
 const target=loadExactTargets(base,subdomain,sha,build);
 // startPreview binds only 127.0.0.1, serves the bounded in-memory snapshot
 // and closes every previously opened listener if a later bind fails.
 const session=await startPreview(target.products);
 return {observation:observation(target,sha),close:session.close};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [action,subdomain,sha,...rest]=process.argv.slice(2);
 assert.ok(rest.length===0&&['check','serve'].includes(action)&&subdomain&&sha,'usage: node scripts/workers-dev-local-preview.mjs check|serve ACCOUNT_SUBDOMAIN EXACT_TARGET_RECEIPT_SHA256');
 if(action==='check')console.log('EXACT_TARGET_PREVIEW_CHECK '+JSON.stringify(await checkExactTargets(root,subdomain,sha)));
 else{
  const session=await serveExactTargets(root,subdomain,sha);
  console.log('EXACT_TARGET_PREVIEW '+JSON.stringify(session.observation));
  let stopped=false;
  const stop=async()=>{if(stopped)return;stopped=true;try{await session.close();}catch(e){console.error(e.message);process.exitCode=1;}};
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
 }
}
