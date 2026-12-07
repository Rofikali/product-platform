import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const routes={
 '/':['text/html','<!doctype html><title>Worker test</title>'],
 '/executor.mjs':['text/javascript',readFileSync('packages/web-workers/index.mjs')],
 '/task.mjs':['text/javascript',readFileSync('fixtures/web-workers/task.mjs')]
};
const server=createServer((req,res)=>{
 const entry=routes[req.url];if(!entry){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':entry[0],'Content-Security-Policy':"default-src 'self'; script-src 'self'; worker-src 'self'; connect-src 'none'"}).end(entry[1]);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 const external=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))external.push(r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const result=await page.evaluate(async()=>{
  const {createWorkerExecutor}=await import('/executor.mjs');
  const buf=(...n)=>Uint8Array.from(n).buffer;
  const code=async p=>{try{await p;return 'unexpected-success';}catch(e){return e.code;}};
  const exec=createWorkerExecutor('/task.mjs',{concurrency:1,timeoutMs:1000,maxInputBytes:64,maxOutputBytes:64});
  const original=buf(1,2,3);
  const output=Array.from(new Uint8Array(await exec.run(original)));
  const retained=Array.from(new Uint8Array(original));
  const timeout=exec.run(buf(2)); const timeoutCode=code(timeout);
  const busy=await code(exec.run(buf(1)));
  const running=exec.activeCount;
  let responsive=false;await new Promise(r=>setTimeout(()=>{responsive=true;r();},30));
  const timedOut=await timeoutCode;
  const abortedBefore=new AbortController();abortedBefore.abort();
  const preAbort=await code(exec.run(buf(1),{signal:abortedBefore.signal}));
  const controller=new AbortController();const pending=code(exec.run(buf(2),{signal:controller.signal}));controller.abort();
  const aborted=await pending;
  const task=await code(exec.run(buf(3)));
  const protocol=await code(exec.run(buf(4)));
  const oversized=await code(exec.run(buf(5)));
  const crash=await code(exec.run(buf(6)));
  const input=await code(exec.run(new ArrayBuffer(65)));
  const recovered=Array.from(new Uint8Array(await exec.run(buf(1))));
  const finalPending=code(exec.run(buf(2)));exec.close();exec.close();
  const closedJob=await finalPending,closedNew=await code(exec.run(buf(1)));
  return {output,retained,busy,running,responsive,timedOut,preAbort,aborted,task,protocol,oversized,crash,input,recovered,closedJob,closedNew,active:exec.activeCount,closed:exec.closed};
 });
 assert.deepEqual(result,{output:[254,253,252],retained:[1,2,3],busy:'BUSY',running:1,responsive:true,timedOut:'TIMEOUT',preAbort:'ABORTED',aborted:'ABORTED',task:'TASK_FAILED',protocol:'PROTOCOL',oversized:'OUTPUT_TOO_LARGE',crash:'WORKER_ERROR',input:'INVALID_INPUT',recovered:[254],closedJob:'CLOSED',closedNew:'CLOSED',active:0,closed:true});
 assert.deepEqual(external,[]);
 console.log('Dedicated Worker execution, transfer, busy rejection, real infinite-loop timeout, cancellation, crash recovery, protocol, output budget and cleanup passed');
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
