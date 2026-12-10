import assert from 'node:assert/strict';
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {inventory} from './product-workspace.mjs';
import {buildFourSiteReview} from './four-site-final-review.mjs';
import {snapshot,parseHeaders} from './product-preview.mjs';
import {checkExactHttpAssets} from './provider-package-http.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const ids=['design-platform','imgengine-free','language-platform','product-portal'];
const encode=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
const label=/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const status='workers-dev-target-prepared-not-authorized';
function read(p,max=1024*1024){const s=lstatSync(p);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max);const bytes=readFileSync(p);assert.equal(bytes.length,s.size);return bytes;}
function dir(p){const s=lstatSync(p);assert.ok(s.isDirectory()&&!s.isSymbolicLink());}
export function workerNameForOrigin(origin,subdomain){
 assert.ok(typeof subdomain==='string'&&label.test(subdomain),'explicit account workers.dev subdomain required');
 assert.ok(typeof origin==='string');
 const u=new URL(origin);assert.equal(u.origin,origin);
 const parts=u.hostname.split('.');
 assert.equal(parts.length,4);
 const [name,account,service,tld]=parts;
 assert.ok(label.test(name)&&account===subdomain&&service==='workers'&&tld==='dev','origin must be a Worker under the explicitly selected account subdomain');
 assert.equal(origin,'https://'+name+'.'+subdomain+'.workers.dev');
 return name;
}
export function workerTarget(origin,subdomain,config){
 const name=workerNameForOrigin(origin,subdomain);
 assert.deepEqual(Object.keys(config).sort(),['assets','compatibility_date','name','preview_urls','workers_dev']);
 assert.equal(config.workers_dev,false);assert.equal(config.preview_urls,false);
 assert.match(config.name,/^pp-review-[a-z-]+$/);
 assert.match(config.compatibility_date,/^\d{4}-\d{2}-\d{2}$/);
 assert.deepEqual(Object.keys(config.assets).sort(),['directory','html_handling','not_found_handling']);
 assert.equal(config.assets.directory,'./public');assert.equal(config.assets.html_handling,'auto-trailing-slash');
 assert.ok(['404-page','none'].includes(config.assets.not_found_handling));
 return {...config,name,workers_dev:true,preview_urls:false};
}
function sourceDir(dist,id){return id==='product-portal'?join(dist,'hosted-portal-review'):join(dist,'cloudflare-review',id);}
function input(base,subdomain,build){
 const dist=join(base,'dist'),review=build(base),bytes=read(join(dist,'four-site-final-review.json'));
 assert.deepEqual(bytes,encode(review));assert.equal(review.publicationAuthorized,false);assert.equal(review.status,'four-site-review-not-authorized');
 assert.match(review.checkoutCommit,/^[a-f0-9]{40}$/);assert.deepEqual(Object.keys(review.products).sort(),ids);
 const products={},seen=new Set();
 for(const id of ids){
  const source=sourceDir(dist,id);dir(source);
  const pub=join(source,'public');dir(pub);
  const original=JSON.parse(read(join(source,'wrangler.json'),8192));
  assert.equal(original.name,review.products[id].candidateWorkerName);
  const config=workerTarget(review.products[id].origin,subdomain,original);
  assert.ok(!seen.has(config.name),'duplicate Worker target');seen.add(config.name);
  const tree=inventory(pub);assert.deepEqual(tree,review.products[id].static);
  assert.equal(review.products[id].assetReviewRows,tree.files,'target rights review coverage mismatch');
  assert.match(read(join(pub,'_headers'),8192).toString('utf8'),/^  X-Robots-Tag: noindex, nofollow$/mi);
  products[id]={source,pub,config,tree,origin:review.products[id].origin};
 }
 return {checkoutCommit:review.checkoutCommit,subdomain,reviewSha256:digest(bytes),products};
}
function receipt(inputs){
 return {schema:1,status,checkoutCommit:inputs.checkoutCommit,subdomain:inputs.subdomain,fourSiteReviewSha256:inputs.reviewSha256,publicationAuthorized:false,providerCallsMade:false,products:Object.fromEntries(ids.map(id=>{const p=inputs.products[id];return [id,{name:p.config.name,origin:p.origin,static:p.tree,configSha256:digest(encode(p.config))}];})),warning:'Noindex is not access control. Running a deployment can expose these assets publicly; this output is preparation only.'};
}
function verifyOutput(inputs,out){
 dir(out);assert.deepEqual(readdirSync(out).sort(),[...ids,'receipt.json'].sort());
 for(const id of ids){
  const p=inputs.products[id],folder=join(out,id);dir(folder);assert.deepEqual(readdirSync(folder).sort(),['public','wrangler.json']);
  assert.deepEqual(read(join(folder,'wrangler.json'),8192),encode(p.config));
  assert.deepEqual(inventory(join(folder,'public')),p.tree);
  assert.deepEqual(inventory(p.pub),p.tree);
 }
 const expected=receipt(inputs);assert.deepEqual(read(join(out,'receipt.json')),encode(expected));return expected;
}
export function verifyWorkersDevReview(base,subdomain,build=buildFourSiteReview){
 return verifyOutput(input(base,subdomain,build),join(base,'dist','workers-dev-review'));
}
export function stageWorkersDevReview(base,subdomain,build=buildFourSiteReview){
 const inputs=input(base,subdomain,build),dist=join(base,'dist'),out=join(dist,'workers-dev-review');
 assert.ok(!existsSync(out),'target review already exists; use verify or a fresh workspace');
 const temp=mkdtempSync(join(dist,'.workers-dev-review-'));
 try{
  for(const id of ids){
   const p=inputs.products[id],folder=join(temp,id);mkdirSync(folder);
   cpSync(p.pub,join(folder,'public'),{recursive:true,errorOnExist:true,force:false});
   writeFileSync(join(folder,'wrangler.json'),encode(p.config),{flag:'wx'});
  }
  writeFileSync(join(temp,'receipt.json'),encode(receipt(inputs)),{flag:'wx'});
  verifyOutput(inputs,temp);assert.ok(!existsSync(out));renameSync(temp,out);
  return verifyWorkersDevReview(base,subdomain,build);
 }finally{rmSync(temp,{recursive:true,force:true});}
}
export async function verifyWorkersDevHttp(base,subdomain,build=buildFourSiteReview){
 const receipt=verifyWorkersDevReview(base,subdomain,build),out=join(base,'dist','workers-dev-review');
 const receiptBytes=read(join(out,'receipt.json')),products={};
 for(const id of ids){
  const {files,summary}=snapshot(join(out,id,'public'));
  assert.deepEqual(summary,receipt.products[id].static);
  const header=files.get('/_headers');assert.ok(header);
  assert.match(header.toString('utf8'),/^  X-Robots-Tag: noindex, nofollow$/mi);
  const headers=parseHeaders(header.toString('utf8'));
  const result=await checkExactHttpAssets({id,files,summary,headers});
  products[id]={staticSha256:summary.sha256,...result};
 }
 assert.deepEqual(verifyWorkersDevReview(base,subdomain,build),receipt);
 assert.deepEqual(read(join(out,'receipt.json')),receiptBytes);
 return {schema:1,status:'workers-dev-local-http-not-provider-acceptance',checkoutCommit:receipt.checkoutCommit,targetReceiptSha256:digest(receiptBytes),publicationAuthorized:false,providerCallsMade:false,products};
}
export async function workersDevHttpEvidence(base,subdomain,action,build=buildFourSiteReview){
 assert.ok(['write','verify'].includes(action));
 const path=join(base,'dist','workers-dev-http-evidence.json');
 if(action==='write')assert.ok(!existsSync(path),'HTTP evidence already exists; use verify');
 const result=await verifyWorkersDevHttp(base,subdomain,build),bytes=encode(result);
 if(action==='write')writeFileSync(path,bytes,{flag:'wx'});
 else assert.deepEqual(read(path),bytes);
 return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [action,subdomain,...rest]=process.argv.slice(2);
 assert.equal(rest.length,0);assert.ok(['stage','verify','http-write','http-verify'].includes(action)&&subdomain);
 const http=action.startsWith('http-');
 const result=http?await workersDevHttpEvidence(root,subdomain,action.slice(5)):action==='stage'?stageWorkersDevReview(root,subdomain):verifyWorkersDevReview(root,subdomain);
 console.log((http?'WORKERS_DEV_HTTP_PASS ':'WORKERS_DEV_TARGET_REVIEW ')+JSON.stringify(result));
}
