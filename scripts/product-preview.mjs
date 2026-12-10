import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {verifyUnifiedProducts} from './unified-product-export.mjs';
import {readFileSync,lstatSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {inventory,verifyCandidate} from './product-workspace.mjs';
import {buildPortal} from './product-portal.mjs';
import {verifyFreeHeaders} from '../apps/imgengine-free/scripts/free-security-headers.mjs';
import {HTTP_TYPES} from '../apps/language-platform/public/static-assets.js';
import {admitPreviewRequest} from '../apps/language-platform/infra/preview-http-policy.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export const ports=Object.freeze({'product-portal':4100,'imgengine-free':4101,'language-platform':4102,'design-platform':4103});
const names=['content-security-policy','x-content-type-options','x-frame-options','referrer-policy','permissions-policy','cross-origin-opener-policy','cross-origin-resource-policy','x-robots-tag'];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8','.xml':'application/xml','.wasm':'application/wasm'};
export function parseHeaders(text){
 assert.ok(typeof text==='string'&&text.length<=8192);
 const lines=text.split(/\r?\n/);assert.equal(lines.shift(),'/*');const out=Object.create(null);
 for(const line of lines){if(!line)continue;const m=/^  ([A-Za-z-]+): ([\x20-\x7e]+)$/.exec(line);assert.ok(m,'invalid candidate header');const k=m[1].toLowerCase();assert.ok(names.includes(k)&&!Object.hasOwn(out,k));out[k]=m[2];}
 assert.ok(out['content-security-policy']?.includes("default-src 'none'")&&out['content-security-policy'].includes("frame-ancestors 'none'"));
 assert.equal(out['x-content-type-options'],'nosniff');assert.equal(out['x-frame-options'],'DENY');
 assert.ok(!/script-src[^;]*'unsafe-(?:inline|eval)'/.test(out['content-security-policy']));
 assert.ok(['no-referrer','strict-origin-when-cross-origin'].includes(out['referrer-policy']));
 for(const item of ['camera=()','microphone=()','geolocation=()'])assert.ok(out['permissions-policy']?.includes(item));
 return {...out,'x-robots-tag':'noindex, nofollow','cache-control':'no-store'};
}
export function snapshot(directory){
 const before=inventory(directory),files=new Map();
 function walk(dir,prefix=''){
  for(const name of readdirSync(dir).sort()){const p=join(dir,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink());if(s.isDirectory())walk(p,prefix+name+'/');else{
   assert.ok(s.isFile()&&s.size<=25*1024*1024);
   const bytes=readFileSync(p);assert.equal(bytes.length,s.size);files.set('/'+prefix+name,bytes);
  }}
 }
 walk(directory);assert.deepEqual(inventory(directory),before);
 const rows=[...files].map(([path,bytes])=>({path:path.slice(1),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}));
 assert.deepEqual({files:rows.length,bytes:rows.reduce((n,r)=>n+r.bytes,0),sha256:createHash('sha256').update(JSON.stringify(rows)).digest('hex')},before,'snapshot bytes differ from verified tree');
 return {files,summary:before};
}
export function loadProduct(id,dist=join(root,'dist')){
 assert.ok(Object.hasOwn(ports,id)&&id!=='product-portal');
 const d=lstatSync(dist);assert.ok(d.isDirectory()&&!d.isSymbolicLink());
 const folder=join(dist,id),receipt=verifyCandidate(folder,id),pub=join(folder,'public');
 assert.equal(receipt.mode,'accept','preview requires an accepted candidate export');
 if(id==='imgengine-free')verifyFreeHeaders(pub);
 const headerPath=id==='design-platform'?join(folder,'candidate-headers.txt'):join(pub,'_headers');
 const headers=parseHeaders(readFileSync(headerPath,'utf8'));
 const {files,summary}=snapshot(pub);
 assert.deepEqual(summary,{files:receipt.files,bytes:receipt.bytes,sha256:receipt.sha256});
 assert.deepEqual(verifyCandidate(folder,id),receipt);
 if(id==='language-platform')assert.deepEqual([...files.keys()].sort(),['/_headers',...Object.keys(HTTP_TYPES).filter(p=>p!=='/')].sort());
 return {id,files,headers,summary};
}
export function loadUnifiedProduct(id,dir=join(root,'dist/unified-products')){
 assert.ok(Object.hasOwn(ports,id)&&id!=='product-portal');
 const receipt=verifyUnifiedProducts(dir),record=receipt.products[id],folder=join(dir,id),pub=join(folder,'public');
 if(id==='imgengine-free')verifyFreeHeaders(pub);
 const headerPath=id==='design-platform'?join(folder,'candidate-headers.txt'):join(pub,'_headers');
 const headers=parseHeaders(readFileSync(headerPath,'utf8'));
 const {files,summary}=snapshot(pub);
 assert.deepEqual(summary,record.static);
 assert.deepEqual(verifyUnifiedProducts(dir),receipt);
 if(id==='language-platform')assert.deepEqual([...files.keys()].sort(),['/_headers',...Object.keys(HTTP_TYPES).filter(p=>p!=='/')].sort());
 return {id,files,headers,summary};
}
export function loadPortal(){
 const temp=mkdtempSync(join(tmpdir(),'pp-local-portal-'));
 try{const path=join(temp,'public');buildPortal(path);const {files,summary}=snapshot(path);return {id:'product-portal',files,summary,headers:parseHeaders(files.get('/_headers').toString())};}
 finally{rmSync(temp,{recursive:true,force:true});}
}
export function makeServer(product){
 const {id,files,headers}=product;
 const send=(res,status,body,type='text/plain; charset=utf-8',extra={})=>{res.writeHead(status,{...headers,'content-type':type,...extra});res.end(body);};
 const server=createServer((req,res)=>{
  if(req.headers.host!=='127.0.0.1:'+server.address().port){send(res,400,'Bad request');return;}
  if(id==='language-platform'){
   const status=admitPreviewRequest(req.method,req.url,req.headers);
   if(status!==200){send(res,status,'Not found',undefined,status===405?{allow:'GET'}:{});return;}
   if(req.url==='/index.html'){send(res,307,undefined,undefined,{location:'/'});return;}
   send(res,200,files.get(req.url==='/'?'/index.html':req.url),HTTP_TYPES[req.url]);return;
  }
  if(!['GET','HEAD'].includes(req.method)){send(res,405,undefined,undefined,{allow:'GET, HEAD'});return;}
  if(Object.hasOwn(req.headers,'transfer-encoding')||(Object.hasOwn(req.headers,'content-length')&&req.headers['content-length']!=='0')){send(res,400,undefined);return;}
  const target=req.url??'',parts=target.split('?'),path=parts[0];
  if(target.length>1024||parts.length>2||!/^\/[A-Za-z0-9_./-]*$/.test(path)||path.includes('//')||path.split('/').some(p=>p==='.'||p==='..'||p.startsWith('.'))||path==='/_headers'||(parts.length===2&&!/^[A-Za-z0-9_=&.-]{1,256}$/.test(parts[1]))){send(res,404,undefined);return;}
  const choices=path==='/'?['/index.html']:path.endsWith('/')?[path+'index.html']:[path,path+'/index.html',path+'.html'];
  const file=choices.find(p=>p!=='/_headers'&&files.has(p));
  if(!file){send(res,404,req.method==='HEAD'?undefined:files.get('/404.html')??'Not found',files.has('/404.html')?mime['.html']:undefined);return;}
  const type=mime[extname(file)];if(!type){send(res,404,undefined);return;}
  send(res,200,req.method==='HEAD'?undefined:files.get(file),type);
 });
 for(const event of ['checkContinue','checkExpectation'])server.on(event,(_req,res)=>send(res,417,undefined));
 server.requestTimeout=10000;server.headersTimeout=5000;
 return server;
}
function listen(server,port){return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.off('error',reject);resolve(server);});});}
async function close(server){if(server.listening){server.closeAllConnections();await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}}
export async function checkProduct(product){
 const server=await listen(makeServer(product),0);
 try{const base='http://127.0.0.1:'+server.address().port;
  const response=await fetch(base+'/',{signal:AbortSignal.timeout(5000)});assert.equal(response.status,200);assert.match(response.headers.get('content-security-policy'),/default-src 'none'/);assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow');assert.deepEqual(Buffer.from(await response.arrayBuffer()),product.files.get('/index.html'));
  for(const path of ['/_headers','/candidate.json','/package.json','/api/example','/missing-preview-file']){const r=await fetch(base+path,{signal:AbortSignal.timeout(5000)});assert.equal(r.status,404);await r.arrayBuffer();}
  const refused=await fetch(base+'/',{method:'POST',signal:AbortSignal.timeout(5000)});assert.equal(refused.status,405);await refused.arrayBuffer();
  console.log('PRODUCT_PREVIEW_CHECK '+JSON.stringify({product:product.id,...product.summary,status:'local-only-not-release-approved'}));
 }finally{await close(server);}
}
export async function startPreview(products){
 const servers=[];try{for(const p of products){servers.push(await listen(makeServer(p),ports[p.id]));}return {close:async()=>{for(const server of servers)await close(server);}};}catch(e){for(const server of servers)await close(server);throw e;}
}
async function main(){
 const [action,id,...rest]=process.argv.slice(2);
 const unified=rest.length===1&&rest[0]==='--unified';
 assert.ok((rest.length===0||unified)&&(['serve','check'].includes(action)&&Object.hasOwn(ports,id??'')||action==='serve'&&id==='all'),'usage: product-preview.mjs serve all|PRODUCT or check PRODUCT [--unified]');
 const load=id=>id==='product-portal'?loadPortal():unified?loadUnifiedProduct(id):loadProduct(id);
 if(action==='check'){await checkProduct(load(id));return;}
 const ids=id==='all'?Object.keys(ports):[id],products=ids.map(load),session=await startPreview(products);
 for(const p of products)console.log(p.id+' http://127.0.0.1:'+ports[p.id]+'/');
 const stop=()=>session.close();process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{await main();}catch(e){console.error(e.message);process.exitCode=1;}}
