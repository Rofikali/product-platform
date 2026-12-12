import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('apps/accounting-platform/.output/public');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  assert.ok(file.startsWith(root+sep));
  const bytes=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const unexpected=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin===origin)return route.continue();unexpected.push(url.origin);return route.abort();});
 await page.goto(origin);
 await page.getByRole('heading',{name:'Accounting Platform',exact:true}).waitFor();
 await page.getByLabel('Receipt / voucher').fill('R1');
 await page.getByLabel('Amount (₹)').fill('1000');
 await page.getByText('I verified the source and amount').click();
 await page.getByRole('button',{name:'Post transaction'}).click();
 await page.getByRole('cell',{name:'R1'}).waitFor();
 assert.ok(await page.getByRole('cell',{name:'1,000.00',exact:true}).count()>=1);
 await page.getByLabel('Field language').selectOption('as');
 await page.getByRole('columnheader',{name:'জমা',exact:true}).waitFor();
 await page.getByRole('button',{name:'Clear training project'}).click();
 await page.getByText('No posted transactions.').waitFor();
 await page.getByLabel('Organisation type').selectOption('VO');
 await page.getByLabel('SHG ID').fill('SHG01');
 assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0,'unexpected browser storage');
 assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
 console.log('ACCOUNTING_CANDIDATE_BROWSER_PASS');
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
