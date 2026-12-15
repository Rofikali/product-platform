import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createLocalAcceptanceServer,listenLocal} from './accounting-candidate-local-serve.mjs';
const [directory,commit,digest,...extra]=process.argv.slice(2);
assert.ok(directory&&commit&&digest&&!extra.length);
const {server}=createLocalAcceptanceServer(directory,commit,digest);
let browser;
try{
 const origin=await listenLocal(server,0);
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext();
 const page=await context.newPage();
 const errors=[],workers=[],unexpected=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('worker',w=>workers.push(w.url()));
 await context.route('**/*',route=>{
   if(new URL(route.request().url()).origin===origin)return route.continue();
   unexpected.push(new URL(route.request().url()).origin);return route.abort();
 });
 await page.goto(origin);
 await page.getByRole('heading',{name:'Accounting Platform',exact:true}).waitFor();
 await page.getByRole('checkbox',{name:'Advanced tools',exact:true}).check();
 const input=page.getByLabel('Select document image');
 const image=async mime=>Buffer.from(await page.evaluate(async mime=>{
   const canvas=document.createElement('canvas');canvas.width=1043;canvas.height=1472;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1043,1472);
   ctx.fillStyle='#222';ctx.font='36px Arial';ctx.fillText('SYNTHETIC CASH BOOK',100,100);
   ctx.strokeStyle='#444';for(let i=0;i<=19;i++){ctx.beginPath();ctx.moveTo(100,200+i*50);ctx.lineTo(950,200+i*50);ctx.stroke();}
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,0.9));
   return Array.from(new Uint8Array(await blob.arrayBuffer()));
 },mime));
 const png=await image('image/png');
 await input.setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:png});
 await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
 await page.getByText('Source: 1043 × 1472 pixels · Preview: 1043 × 1472 pixels').waitFor();
 assert.ok(workers.length>=1,'expected actual preparation worker');
 const workerUrl=workers[0];assert.equal(new URL(workerUrl).origin,origin);
 const head=await page.request.head(workerUrl);assert.equal(head.status(),200);
 assert.match(head.headers()['content-type'],/^(?:text|application)\/javascript/);
 await page.getByRole('button',{name:'Clear document image'}).click();
 // Reproduce the observed generic worker failure by refusing the actual
 // worker asset, then verify meaningful diagnostics and a successful retry.
 await context.route(workerUrl,route=>route.fulfill({status:404,contentType:'text/plain',body:'missing'}));
 await input.setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:png});
 await page.getByRole('alert').filter({hasText:'WORKER_ERROR'}).waitFor();
 const diagnostic=page.getByTestId('image-worker-diagnostic');await diagnostic.waitFor();assert.match(await diagnostic.textContent(),/Worker asset HTTP status 404/);
 await context.unroute(workerUrl);
 await page.getByRole('button',{name:'Clear document image'}).click();
 await input.setInputFiles({name:'synthetic.jpg',mimeType:'image/jpeg',buffer:await image('image/jpeg')});
 await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
 await page.getByText('Source: 1043 × 1472 pixels · Preview: 1043 × 1472 pixels').waitFor();
 assert.equal(await page.getByTestId('image-worker-diagnostic').count(),0);
 await page.getByText('No posted transactions.').waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
 console.log('ACCOUNTING_EXPORTED_PREVIEW_WORKER_PASS — actual PNG/JPEG worker, controlled asset failure, safe diagnostic and retry');
}finally{await browser?.close();server.closeAllConnections();await new Promise(ok=>server.close(ok));}
