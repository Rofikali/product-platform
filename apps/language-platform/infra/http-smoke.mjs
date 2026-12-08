// HTTP integration smoke, not a browser or microphone test.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import http from 'node:http';
import assert from 'node:assert/strict';
import {HTTP_TYPES} from '../public/static-assets.js';
const child=spawn(process.execPath,['infra/serve.mjs'],{env:{...process.env,PREVIEW_PORT:'0'},stdio:['ignore','pipe','pipe']});
let timeout;
try{
 const base=await new Promise((resolve,reject)=>{let data='';timeout=setTimeout(()=>reject(Error('Preview startup timeout')),5000);child.once('error',reject);child.once('exit',code=>reject(Error('Preview exited: '+code)));child.stdout.on('data',chunk=>{data+=chunk;const m=/http:\/\/127\.0\.0\.1:\d+/.exec(data);if(m)resolve(m[0]);});});
 clearTimeout(timeout);
 for(const path of Object.keys(HTTP_TYPES)){
  const r=await fetch(base+path,{signal:AbortSignal.timeout(5000),redirect:'manual'});
  if(path==='/index.html'){assert.equal(r.status,307);assert.equal(r.headers.get('location'),'/');continue;}
  assert.equal(r.status,200,path);assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);assert.match(r.headers.get('x-robots-tag'),/noindex/);assert.match(r.headers.get('permissions-policy'),/microphone=\(\)/);assert.ok(!r.headers.get('content-security-policy').includes('wasm-unsafe-eval'));assert.equal(r.headers.get('x-content-type-options'),'nosniff');const body=await r.text();assert.ok(body.length>0,path);
  assert.equal(r.headers.get('content-type'),HTTP_TYPES[path]);
 }
 for(const path of ["/audio-analysis.js","/audio-controller.js","/audio-energy.js","/audio-resample.js","/audio-ui.js","/audio-wav.js","/audio-worker.js","/microphone-controller.js","/microphone-lock.js","/microphone-pcm.js","/microphone-worklet.js","/speech.js",'/research/audio-speech/audio-ui.js','/favicon.ico','/missing','/research/wasm/audio-energy.mjs','/../AGENTS.md','/package.json','/_headers']){const r=await fetch(base+path,{signal:AbortSignal.timeout(5000)});assert.equal(r.status,404,path);await r.text();}
 // Use node:http instead of fetch: URL normalization would conceal raw aliases.
 const raw=(path,method='GET',headers={},body)=>new Promise((resolve,reject)=>{
  const req=http.request(base,{path,method,headers,agent:false},res=>{let data='';res.setEncoding('utf8');res.on('data',chunk=>data+=chunk);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:data}));res.on('error',reject);});
  req.setTimeout(5000,()=>req.destroy(Error('Raw HTTP timeout')));req.on('error',reject);req.end(body);
 });
 for(const target of ['/app.js?x=synthetic','/app.js?','/./app.js','/x/../app.js','/%61pp.js','//app.js',base+'/app.js','/app.js#synthetic']){
  const r=await raw(target);assert.equal(r.status,404,target);assert.equal(r.body,'Not found');assert.equal(r.headers['cache-control'],'no-store');assert.equal(r.headers.connection,'close');
 }
 for(const method of ['HEAD','POST','PUT','DELETE','OPTIONS']){
  const r=await raw('/app.js',method);assert.equal(r.status,405,method);assert.equal(r.headers.allow,'GET');assert.equal(r.headers.connection,'close');
 }
 for(const headers of [{'Content-Length':'4'},{'Transfer-Encoding':'chunked'}]){
  const r=await raw('/app.js','GET',headers,'test');assert.equal(r.status,400);assert.equal(r.body,'Bad request');
 }
 for(const expect of ['100-continue','unknown-expectation']){
  const r=await raw('/app.js','GET',{Expect:expect,'Content-Length':'4'});assert.equal(r.status,417);assert.equal(r.body,'Expectation failed');
 }
 assert.equal((await raw('/app.js','GET',{'Content-Length':'0'})).status,200);
 assert.equal((await raw('/')).status,200,'preview recovery after refused requests');
 console.log('HTTP smoke passed: allowlisted assets, headers, denied nonpublic routes, raw aliases, methods, body framing and expectations. No browser execution implied.');
}finally{clearTimeout(timeout);if(child.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit');}}
