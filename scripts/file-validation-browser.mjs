import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
const module=readFileSync(process.argv[2]);
const server=createServer((req,res)=>{
 if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>File validation</title><input type="file" multiple>');}
 else if(req.url==='/screen.mjs'){res.writeHead(200,{'Content-Type':'text/javascript'}).end(module);}
 else res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 const external=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))external.push(r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const png=Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1]);
 await page.locator('input').setInputFiles([{name:'sample.png',mimeType:'image/png',buffer:png},{name:'fake.pdf',mimeType:'application/pdf',buffer:Buffer.from('not PDF')}]);
 const result=await page.evaluate(async()=>{
  const {screenFiles}=await import('/screen.mjs');
  const files=Array.from(document.querySelector('input').files);
  const valid=await screenFiles(files.slice(0,1),{allowed:['png']});
  async function code(p){try{await p;return 'unexpected-success';}catch(e){return e.code;}}
  return {valid,invalid:await code(screenFiles(files,{allowed:['png','pdf']})),limit:await code(screenFiles(files,{allowed:['png','pdf'],maxFiles:1})),mime:await code(screenFiles([new Blob([await files[0].arrayBuffer()],{type:'application/pdf'})],{allowed:['png']}))};
 });
 assert.deepEqual(result,{valid:[{index:0,kind:'png',mime:'image/png',size:24}],invalid:'FORMAT_NOT_ALLOWED',limit:'FILE_COUNT',mime:'MIME_MISMATCH'});
 assert.deepEqual(external,[]);
 console.log('Chromium native file selection, header screening, MIME/count rejection and no external requests passed');
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
