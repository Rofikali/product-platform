import assert from 'node:assert/strict';
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {inventory} from './product-workspace.mjs';
import {verifyUnifiedProducts} from './unified-product-export.mjs';
import {parseHeaders} from './product-preview.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),ids=['design-platform','imgengine-free','language-platform'];
const status='offline-provider-candidate-not-authorized';
function directory(p){const st=lstatSync(p);assert.ok(st.isDirectory()&&!st.isSymbolicLink(),'unsafe directory');}
function regular(p,max){const st=lstatSync(p);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=max);return readFileSync(p);}
function rows(dir){inventory(dir);const list=[];function walk(folder,prefix=''){for(const n of readdirSync(folder).sort()){const p=join(folder,n),st=lstatSync(p);assert.ok(!st.isSymbolicLink());if(st.isDirectory())walk(p,prefix+n+'/');else{assert.ok(st.isFile());list.push({path:prefix+n,bytes:st.size,sha256:digest(readFileSync(p))});}}}walk(dir);return list;}
export function providerHeaders(input,id){
 const text=input.toString('utf8');assert.deepEqual(Buffer.from(text),input);
 parseHeaders(text);
 const robots=text.split(/\r?\n/).filter(l=>/^  x-robots-tag:/i.test(l));
 assert.ok(robots.length<=1);
 let output=text;
 if(robots.length===0){assert.equal(id,'design-platform','missing original noindex policy');output=text.trimEnd()+'\n  X-Robots-Tag: noindex, nofollow\n';}
 else assert.match(robots[0],/^  x-robots-tag: noindex, nofollow$/i);
 assert.ok(output.split(/\r?\n/).every(l=>l.length<=2000&&Buffer.byteLength(l)<=2000),'provider header line limit');
 assert.equal(output.split(/\r?\n/).filter(l=>l&&!l.startsWith('  ')).length,1);
 return Buffer.from(output);
}
export function providerConfig(id,has404){
 assert.ok(ids.includes(id)&&typeof has404==='boolean');
 return {name:'pp-review-'+id,compatibility_date:'2026-11-26',workers_dev:false,preview_urls:false,assets:{directory:'./public',html_handling:'auto-trailing-slash',not_found_handling:has404?'404-page':'none'}};
}
function expected(source,id){
 const base=join(source,id),pub=join(base,'public'),sourceRows=rows(pub);
 assert.ok(!sourceRows.some(r=>r.path.split('/').some(p=>['_redirects','_routes.json'].includes(p))),'unreviewed provider routing file');
 const header=providerHeaders(regular(id==='design-platform'?join(base,'candidate-headers.txt'):join(pub,'_headers'),8192),id);
 if(id==='design-platform')assert.ok(!sourceRows.some(r=>r.path==='_headers'),'unexpected Design header collision');
 const expectedRows=sourceRows.filter(r=>r.path!=='_headers');
 expectedRows.push({path:'_headers',bytes:header.length,sha256:digest(header)});
 expectedRows.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const config=providerConfig(id,sourceRows.some(r=>r.path==='404.html'));
 return {pub,header,expectedRows,config};
}
function verifyTree(source,out,id){
 const folder=join(out,id);directory(folder);assert.deepEqual(readdirSync(folder).sort(),['public','wrangler.json']);
 const e=expected(source,id),pub=join(folder,'public'),actualRows=rows(pub).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 assert.deepEqual(actualRows,e.expectedRows,'provider package bytes differ from reviewed source');
 assert.deepEqual(regular(join(pub,'_headers'),8192),e.header);
 const config=JSON.parse(regular(join(folder,'wrangler.json'),8192));assert.deepEqual(config,e.config,'provider config drift');
 return {static:inventory(pub),headersSha256:digest(e.header),configSha256:digest(regular(join(folder,'wrangler.json'),8192)),candidateWorkerName:config.name};
}
export function verifyProvider(source,out,verify=verifyUnifiedProducts){
 const original=verify(source);directory(out);assert.deepEqual(readdirSync(out).sort(),[...ids,'receipt.json'].sort());
 const receipt=JSON.parse(regular(join(out,'receipt.json'),16384));
 assert.equal(receipt.schema,1);assert.equal(receipt.status,status);assert.equal(receipt.sourceReceiptSha256,digest(regular(join(source,'receipt.json'),16384)));assert.equal(receipt.checkoutCommit,original.checkoutCommit);assert.equal(receipt.lockSha256,original.lockSha256);
 const products={};for(const id of ids)products[id]=verifyTree(source,out,id);
 assert.deepEqual(receipt.products,products);assert.equal(receipt.publicationAuthorized,false);
 return receipt;
}
export function stageProvider(source,dist,verify=verifyUnifiedProducts){
 const original=verify(source);directory(dist);const out=join(dist,'cloudflare-review');assert.ok(!existsSync(out),'provider output already exists');
 const pending=mkdtempSync(join(dist,'.provider-'));
 try{const products={};
  for(const id of ids){const e=expected(source,id),folder=join(pending,id),pub=join(folder,'public');mkdirSync(folder);cpSync(e.pub,pub,{recursive:true});assert.deepEqual(inventory(pub),inventory(e.pub));
   if(id==='design-platform')writeFileSync(join(pub,'_headers'),e.header,{flag:'wx'});
   else assert.deepEqual(readFileSync(join(pub,'_headers')),e.header);
   writeFileSync(join(folder,'wrangler.json'),JSON.stringify(e.config,null,2)+'\n',{flag:'wx'});
   products[id]=verifyTree(source,pending,id);
  }
  const receipt={schema:1,status,checkoutCommit:original.checkoutCommit,lockSha256:original.lockSha256,sourceReceiptSha256:digest(regular(join(source,'receipt.json'),16384)),publicationAuthorized:false,products};
  writeFileSync(join(pending,'receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  verifyProvider(source,pending,verify);assert.ok(!existsSync(out));renameSync(pending,out);return verifyProvider(source,out,verify);
 }finally{if(existsSync(pending))rmSync(pending,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,3);assert.ok(['stage','verify'].includes(process.argv[2]));
 const dist=join(root,'dist'),source=join(dist,'unified-products');
 const result=process.argv[2]==='stage'?stageProvider(source,dist):verifyProvider(source,join(dist,'cloudflare-review'));
 console.log('CLOUDFLARE_OFFLINE_PREFLIGHT '+JSON.stringify(result));
}
