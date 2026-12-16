import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,extname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyStaticCandidate} from './accounting-candidate-static-verify.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.wasm':'application/wasm','.gz':'application/octet-stream','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2'};
// Never read a request-supplied filesystem path; only serve verified in-memory
// assets, bounded by the candidate verifier. No provider emulation claim.
// Codespaces mode admits one exact forwarded host, not arbitrary proxy headers.
// The server cannot verify GitHub port visibility: the owner must keep it private.
export function codespaceName(env=process.env){
 assert.equal(env.CODESPACES,'true','Codespaces mode requires GitHub Codespaces');
 assert.equal(env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN,'app.github.dev','unexpected Codespaces forwarding domain');
 assert.match(env.CODESPACE_NAME??'',/^[a-z0-9](?:[a-z0-9-]{0,57}[a-z0-9])?$/,'invalid Codespaces name');
 return env.CODESPACE_NAME;
}
export function createLocalAcceptanceServer(directory,commit,digest,{forwardedName=null}={}){
 if(forwardedName!==null)assert.match(forwardedName,/^[a-z0-9](?:[a-z0-9-]{0,57}[a-z0-9])?$/);
 const receipt=verifyStaticCandidate(directory,commit,digest);
 const root=resolve(directory),meta=JSON.parse(readFileSync(join(root,'static-inventory.json'),'utf8'));
 assert.equal(hash(JSON.stringify(meta.files)),digest);
 const assets=new Map();
 for(const file of meta.files){
   const bytes=readFileSync(join(root,'public',file.path));
   assert.equal(bytes.length,file.bytes);assert.equal(hash(bytes),file.sha256);
   assets.set('/'+file.path,bytes);
 }
 const raw=assets.get('/_headers').toString('utf8').trimEnd().split('\n');
 assert.equal(raw.shift(),'/*');
 const headers=Object.fromEntries(raw.map(line=>{const m=/^  ([A-Za-z-]+): (.+)$/.exec(line);assert.ok(m);return [m[1],m[2]];}));
 assets.delete('/_headers');
 const server=createServer((req,res)=>{
   // This server intentionally has no API, redirect, upload or request logging.
   const answer=(status,extra={},body)=>{res.writeHead(status,{...headers,...extra});res.end(req.method==='HEAD'?undefined:body);};
   if(!['GET','HEAD'].includes(req.method)){answer(405,{'Allow':'GET, HEAD'});return;}
   const port=server.address().port;
   const admitted=['127.0.0.1:'+port];
   if(forwardedName!==null)admitted.push(forwardedName+'-'+port+'.app.github.dev');
   if(!admitted.includes(req.headers.host)){answer(421);return;}
   const url=req.url??'';
   if(!url.startsWith('/')||url.startsWith('//')||url.length>4096){answer(400);return;}
   let pathname;try{pathname=decodeURIComponent(url.split('?')[0]);}catch{answer(400);return;}
   const key=pathname==='/'?'/index.html':pathname;
   const bytes=assets.get(key);
   if(!bytes){answer(404);return;}
   answer(200,{'Content-Type':types[extname(key)]??'application/octet-stream','Content-Length':bytes.length},bytes);
 });
 server.requestTimeout=10000;server.headersTimeout=5000;
 return {server,receipt};
}
export async function listenLocal(server,port,{docker=false}={}){
 assert.ok(Number.isInteger(port)&&port>=0&&port<=65535);
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,docker?'0.0.0.0':'127.0.0.1',ok);});
 return 'http://127.0.0.1:'+server.address().port;
}
export async function probeLocalCandidate(directory,commit,digest){
 const {server,receipt}=createLocalAcceptanceServer(directory,commit,digest);
 try{
   const url=await listenLocal(server,0);
   const root=await fetch(url);assert.equal(root.status,200);
   assert.match(root.headers.get('content-type'),/^text\/html/);
   assert.equal(root.headers.get('x-frame-options'),'DENY');
   assert.equal(root.headers.get('x-content-type-options'),'nosniff');
   assert.match(root.headers.get('content-security-policy'),/frame-ancestors 'none'/);
   const meta=JSON.parse(readFileSync(join(directory,'static-inventory.json'),'utf8'));
   for(const row of meta.files.filter(x=>x.path!=='_headers')){
     const r=await fetch(url+'/'+row.path);
     assert.equal(r.status,200);const b=Buffer.from(await r.arrayBuffer());
     assert.equal(b.length,row.bytes);assert.equal(hash(b),row.sha256);
   }
   for(const path of ['/_headers','/static-inventory.json','/wrangler.candidate.json','/missing-asset.js','/.git/config'])assert.equal((await fetch(url+path)).status,404);
   assert.equal((await fetch(url,{method:'POST',body:'synthetic'})).status,405);
   assert.equal((await fetch(url,{method:'HEAD'})).status,200);
   return {...receipt,servedAssetCount:receipt.assetCount-1,loopbackOnly:true};
 }finally{await new Promise((ok,fail)=>server.close(e=>e?fail(e):ok()));}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [directory,commit,digest,mode,...extra]=process.argv.slice(2);
 assert.ok(directory&&commit&&digest&&(extra.length===0||extra.length===1&&['--codespaces','--docker'].includes(extra[0])&&mode!=='--probe'),'usage: serve DIR EXPECTED_COMMIT EXPECTED_INVENTORY_SHA256 [PORT|--probe] [--codespaces|--docker]');
 if(mode==='--probe')console.log('ACCOUNTING_LOCAL_ACCEPTANCE_SERVER_PASS '+JSON.stringify(await probeLocalCandidate(directory,commit,digest)));
 else{
   const port=mode===undefined?4173:Number(mode);
   assert.ok(Number.isInteger(port)&&port>0&&port<=65535,'invalid port');
   const docker=extra[0]==='--docker';
   if(docker){assert.equal(process.env.ACCOUNTING_DOCKER_PREVIEW,'1','explicit container preview required');assert.equal(port,4173,'Docker preview uses fixed port 4173');}
   const forwardedName=extra[0]==='--codespaces'?codespaceName():null;
   const {server}=createLocalAcceptanceServer(directory,commit,digest,{forwardedName});
   const url=await listenLocal(server,port,{docker});
   console.log('Local training candidate: '+url+(docker?' (container listener; publish only to host 127.0.0.1, not a release)':' (loopback only, not a release)'));
   if(forwardedName)console.log('Codespaces browser: https://'+forwardedName+'-'+port+'.app.github.dev (verify Private port visibility in Ports panel; synthetic data only)');
 }
}
