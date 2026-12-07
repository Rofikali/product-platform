import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import wabtFactory from 'wabt';
const wabt=await wabtFactory();
function assemble(wat){
 const mod=wabt.parseWat('fixture.wat',wat);
 try {mod.resolveNames();mod.validate();return Buffer.from(mod.toBinary({canonicalize_lebs:true}).buffer);}
 finally {mod.destroy();}
}
const bytes=assemble('(module (func (export "add") (param i32 i32) (result i32) local.get 0 local.get 1 i32.add))');
const imports=assemble('(module (import "host" "x" (func)) (func (export "add")))');
const memory=assemble('(module (memory (export "mem") 1) (func (export "add")))');
const sha=b=>createHash('sha256').update(b).digest('hex');
const loader=readFileSync(process.argv[2]);
const server=createServer((req,res)=>{
 if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>WASM loader</title>');}
 else if(req.url==='/loader.mjs'){res.setHeader('Content-Type','text/javascript');res.end(loader);}
 else if(req.url==='/redirect.wasm'){res.writeHead(302,{Location:'/add.wasm'}).end();}
 else if(req.url==='/wrong.wasm'){res.setHeader('Content-Type','text/plain');res.end(bytes);}
 else if(req.url==='/slow.wasm'){res.setHeader('Content-Type','application/wasm');res.flushHeaders();setTimeout(()=>res.end(bytes),300);}
 else if(req.url==='/large.wasm'){res.setHeader('Content-Type','application/wasm');res.write(Buffer.alloc(64));res.end(Buffer.alloc(64));}
 else if(req.url==='/add.wasm'||req.url==='/imports.wasm'||req.url==='/memory.wasm'){
  res.setHeader('Content-Type','application/wasm');res.end(req.url==='/add.wasm'?bytes:req.url==='/imports.wasm'?imports:memory);
 }else res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:'+server.address().port);
 const result=await page.evaluate(async ({hash,importHash,memoryHash})=>{
  const {fetchVerifiedWasm}=await import('/loader.mjs');
  const p={sha256:hash,exports:['add']};
  const instance=await WebAssembly.instantiate(await fetchVerifiedWasm('/add.wasm',p),{});
  async function rejects(path,opts){try{await fetchVerifiedWasm(path,opts);return false;}catch{return true;}}
  return {sum:instance.exports.add(19,23),denied:await Promise.all([
   rejects('/add.wasm',{...p,sha256:'0'.repeat(64)}),
   rejects('/wrong.wasm',p),rejects('/redirect.wasm',p),
   rejects('/large.wasm',{...p,maxBytes:64}),rejects('/slow.wasm',{...p,timeoutMs:25}),
   rejects('/imports.wasm',{...p,sha256:importHash}),
   rejects('/memory.wasm',{...p,sha256:memoryHash}),
   rejects('https://example.invalid/add.wasm',p),rejects('/add.wasm?x=1',p)
  ])};
 },{hash:sha(bytes),importHash:sha(imports),memoryHash:sha(memory)});
 assert.equal(result.sum,42);assert.deepEqual(result.denied,Array(9).fill(true));
 console.log('Browser WASM package: valid execution and 9 rejection checks passed');
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
