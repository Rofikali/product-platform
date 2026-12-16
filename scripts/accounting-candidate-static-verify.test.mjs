import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync,readdirSync,renameSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {verifyStaticCandidate,verifyReusableCandidate} from './accounting-candidate-static-verify.mjs';
import {probeLocalCandidate,createLocalAcceptanceServer,listenLocal,codespaceName} from './accounting-candidate-local-serve.mjs';
import {request} from 'node:http';
const hash=b=>createHash('sha256').update(b).digest('hex');
const commit='a'.repeat(40);
const template={name:'accounting-platform-candidate',compatibility_date:'2026-12-14',workers_dev:false,preview_urls:false,assets:{directory:'./public',not_found_handling:'none'}};
const header="/*\n  Content-Security-Policy: default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' blob:; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-cache\n";
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'accounting-static-fixture-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const pub=join(dir,'public');mkdirSync(pub);
 const put=(name,data)=>{const file=join(pub,name);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,data);};
 const base={'index.html':'<!doctype html><title>Candidate</title>','ocr/asm.traineddata.gz':'asm','ocr/eng.traineddata.gz':'eng','ocr/manifest.json':'{}'};
 const offline=Object.entries(base).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([path,text])=>({path:'/'+path,bytes:Buffer.byteLength(text),sha256:hash(text)}));
 for(const [name,data] of Object.entries(base))put(name,data);
 put('_headers',header);put('accounting-offline-worker.js','const OFFLINE_VERSION="test";\nconst OFFLINE_ASSETS='+JSON.stringify(offline)+';\n');
 const files=[];
 function walk(path,prefix=''){for(const n of readdirSync(path,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){if(n.isDirectory())walk(join(path,n.name),prefix+n.name+'/');else{const b=readFileSync(join(path,n.name));files.push({path:prefix+n.name,bytes:b.length,sha256:hash(b)});}}}
 walk(pub);
 const meta={schema:1,status:'local-static-development-candidate-not-release-approved',checkoutCommit:commit,publicationAuthorized:false,assetCount:files.length,totalBytes:files.reduce((n,x)=>n+x.bytes,0),largestAsset:files.reduce((a,b)=>b.bytes>a.bytes?b:a),inventorySha256:hash(JSON.stringify(files)),files};
 writeFileSync(join(dir,'static-inventory.json'),JSON.stringify(meta));writeFileSync(join(dir,'wrangler.candidate.json'),JSON.stringify(template));
 return {dir,pub,meta,put,verify:()=>verifyStaticCandidate(dir,commit,meta.inventorySha256)};
}
test('accept exact portable candidate and bind independently supplied identity',t=>{
 const x=fixture(t);const result=x.verify();assert.equal(result.assetCount,6);assert.equal(result.publicationAuthorized,false);
 assert.throws(()=>verifyStaticCandidate(x.dir,'b'.repeat(40),x.meta.inventorySha256));
 assert.throws(()=>verifyStaticCandidate(x.dir,commit,'f'.repeat(64)));
});
test('reject changed, missing, unexpected and symlinked assets',t=>{
 const x=fixture(t);x.put('index.html','changed');assert.throws(x.verify);
 x.put('index.html','<!doctype html><title>Candidate</title>');x.verify();
 x.put('unexpected.js','x');assert.throws(x.verify);rmSync(join(x.pub,'unexpected.js'));
 rmSync(join(x.pub,'ocr/asm.traineddata.gz'));assert.throws(x.verify);
 symlinkSync('eng.traineddata.gz',join(x.pub,'ocr/asm.traineddata.gz'));assert.throws(x.verify);
});
test('reject enabled provider endpoints, added bindings and manipulated receipt',t=>{
 const x=fixture(t);const path=join(x.dir,'wrangler.candidate.json');
 for(const v of [{...template,workers_dev:true},{...template,preview_urls:true},{...template,main:'worker.js'},{...template,kv_namespaces:[]}]){writeFileSync(path,JSON.stringify(v));assert.throws(x.verify);}
 writeFileSync(path,JSON.stringify(template));x.verify();
 writeFileSync(join(x.dir,'static-inventory.json'),JSON.stringify({...x.meta,publicationAuthorized:true}));assert.throws(x.verify);
});

test('serve only verified assets with generated security headers on loopback',async t=>{
 const x=fixture(t),report=await probeLocalCandidate(x.dir,commit,x.meta.inventorySha256);
 assert.equal(report.servedAssetCount,5);assert.equal(report.loopbackOnly,true);assert.equal(report.publicationAuthorized,false);
 x.put('index.html','changed');await assert.rejects(()=>probeLocalCandidate(x.dir,commit,x.meta.inventorySha256));
})

test('Codespaces opt-in exact forwarded host, no listener widening or metadata exposure',async t=>{
 const x=fixture(t),name='synthetic-codespace',env={CODESPACES:'true',CODESPACE_NAME:name,GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'app.github.dev'};
 assert.equal(codespaceName(env),name);
 for(const bad of [{...env,CODESPACES:'false'},{...env,CODESPACE_NAME:'a.b'},{...env,GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'example.org'}])assert.throws(()=>codespaceName(bad));
 for(const enabled of [false,true]){
   const {server}=createLocalAcceptanceServer(x.dir,commit,x.meta.inventorySha256,enabled?{forwardedName:name}:{});
   await listenLocal(server,0);assert.equal(server.address().address,'127.0.0.1');
   const port=server.address().port,host=name+'-'+port+'.app.github.dev';
   const send=(hostname,path='/',method='GET',extra={})=>new Promise((ok,fail)=>{
     const req=request({hostname:'127.0.0.1',port,path,method,headers:{Host:hostname,...extra}},res=>{
       const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>ok({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));
     });req.on('error',fail);req.end();
   });
   try{
     assert.equal((await send('127.0.0.1:'+port)).status,200);
     const r=await send(host);assert.equal(r.status,enabled?200:421);
     if(enabled){assert.equal(r.headers['x-frame-options'],'DENY');assert.equal(hash(r.body),hash(readFileSync(join(x.pub,'index.html'))));assert.equal((await send(host,'/_headers')).status,404);assert.equal((await send(host,'/static-inventory.json')).status,404);assert.equal((await send(host,'/','POST')).status,405);}
     for(const invalid of ['evil.example',name+'-'+(port+1)+'.app.github.dev',host+'.evil.example'])assert.equal((await send(invalid,'/','GET',{'X-Forwarded-Host':host})).status,421);
   }finally{await new Promise((ok,fail)=>server.close(e=>e?fail(e):ok()));}
 }
});

test('reuse requires recorded packet, exact checkout, separate evidence and unchanged assets',t=>{
 const x=fixture(t),work=mkdtempSync(join(tmpdir(),'accounting-reuse-fixture-'));
 t.after(()=>rmSync(work,{recursive:true,force:true}));
 const candidate=join(work,'candidate'),evidence=join(work,'evidence');renameSync(x.dir,candidate);mkdirSync(evidence);
 const evidenceSha256={};
 for(const name of ['static-inventory.json','wrangler.candidate.json']){
   const bytes=readFileSync(join(candidate,name));writeFileSync(join(evidence,name),bytes);evidenceSha256[name]=hash(bytes);
 }
 const packet={schema:1,status:'technical-candidate-evidence-not-release-approval',publicationAuthorized:false,checkoutCommit:commit,inventorySha256:x.meta.inventorySha256,assetCount:x.meta.assetCount,totalBytes:x.meta.totalBytes,largestAsset:x.meta.largestAsset,evidenceSha256,observations:{checks:['ACCOUNTING_CANDIDATE_BROWSER_PASS']}};
 const packetPath=join(evidence,'accounting-release-evidence.json'),save=p=>{const bytes=JSON.stringify(p);writeFileSync(packetPath,bytes);return hash(bytes);};
 const expected=save(packet),verify=()=>verifyReusableCandidate(work,commit,expected);
 assert.equal(verify().inventorySha256,x.meta.inventorySha256);
 assert.throws(()=>verifyReusableCandidate(work,'b'.repeat(40),expected),/exact checkout/);
 assert.throws(()=>verifyReusableCandidate(work,commit,'f'.repeat(64)),/packet hash/);
 const bad=save({...packet,observations:{checks:[]}});assert.throws(()=>verifyReusableCandidate(work,commit,bad),/browser acceptance/);save(packet);
 const inventory=join(evidence,'static-inventory.json'),original=readFileSync(inventory);writeFileSync(inventory,'{}');assert.throws(verify,/separate evidence mismatch/);writeFileSync(inventory,original);
 writeFileSync(join(candidate,'public/index.html'),'changed');assert.throws(verify);
});

 test('Docker listener is explicit and preserves host and method restrictions',async t=>{
 const x=fixture(t),{server}=createLocalAcceptanceServer(x.dir,commit,x.meta.inventorySha256);
 await listenLocal(server,0,{docker:true});
 try{
   assert.equal(server.address().address,'0.0.0.0');
   const url='http://127.0.0.1:'+server.address().port;
   assert.equal((await fetch(url)).status,200);
   // fetch may normalize/replace Host. Send the exact wire header using node:http.
   const sendHost=host=>new Promise((ok,fail)=>{
     const req=request({hostname:'127.0.0.1',port:server.address().port,path:'/',headers:{Host:host}},res=>{
       res.resume();res.on('end',()=>ok(res.statusCode));res.on('error',fail);
     });req.on('error',fail);req.end();
   });
   assert.equal(await sendHost('127.0.0.1:'+server.address().port),200);
   assert.equal(await sendHost('evil.example'),421);
   assert.equal((await fetch(url,{method:'POST'})).status,405);
   assert.equal((await fetch(url+'/static-inventory.json')).status,404);
 }finally{await new Promise((ok,fail)=>server.close(e=>e?fail(e):ok()));}
});
