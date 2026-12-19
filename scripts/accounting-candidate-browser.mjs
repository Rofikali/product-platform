import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {compileAsrlmFormat,measureAsrlmCellAccuracy,assembleFinacleLineReview,projectFinacleBankDraft} from '../apps/accounting-platform/src/config.ts';
const root=resolve('apps/accounting-platform/.output/public');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm','.gz':'application/octet-stream'};
// Exercise the exact Cloudflare wildcard header file on loopback. It is
// deployment metadata and must not be served or precached as a public asset.
const headerLines=(await readFile(resolve(root,'_headers'),'utf8')).trimEnd().split('\n');
assert.equal(headerLines.shift(),'/*');
const headers=Object.fromEntries(headerLines.map(line=>{
 const m=/^  ([A-Za-z-]+): (.+)$/.exec(line);assert.ok(m,'invalid header declaration');return [m[1],m[2]];
}));
assert.equal(Object.keys(headers).length,7);
assert.match(headers['Content-Security-Policy'],/script-src 'self' 'wasm-unsafe-eval'/);
assert.ok(!headers['Content-Security-Policy'].split(';').find(s=>s.trim().startsWith('script-src ')).includes("'unsafe-inline'"));
assert.ok(!headers['Content-Security-Policy'].includes("'unsafe-eval'"));
const requested=new Set(),served=[];
// Count successful response bodies at the local server, not compressed wire bytes.
const mark=()=>({index:served.length,start:performance.now()});
function measure(m){const entries=served.slice(m.index);return {elapsedMs:Math.round(performance.now()-m.start),requests:entries.length,bodyBytes:entries.reduce((n,x)=>n+x.bytes,0),ocrRequests:entries.filter(x=>x.path.startsWith('/ocr/')).length,ocrBytes:entries.filter(x=>x.path.startsWith('/ocr/')).reduce((n,x)=>n+x.bytes,0),pdfRequests:entries.filter(x=>x.path.startsWith('/pdf/')).length};}
const server=createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  requested.add(pathname);
  if(pathname==='/_headers'){res.writeHead(404,headers);res.end();return;}
  // Test-only browser API entrypoint, not copied into the public tree.
  if(pathname==='/__accounting-ocr-probe.js'){const bytes=await readFile(resolve('apps/accounting-platform/node_modules/tesseract.js/dist/tesseract.min.js'));res.writeHead(200,{...headers,'Content-Type':'text/javascript'});res.end(bytes);return;}
  const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  assert.ok(file.startsWith(root+sep));
  const bytes=await readFile(file);served.push({path:pathname,bytes:bytes.length});res.writeHead(200,{...headers,'Content-Type':types[extname(file)]??'application/octet-stream'});res.end(bytes);
 }catch{res.writeHead(404,headers);res.end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const violations=[];
 await context.exposeBinding('reportAccountingCspViolation',(_source,v)=>violations.push(v));
 await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.reportAccountingCspViolation(e.violatedDirective)));
 const page=await context.newPage();
 const unexpected=[],errors=[],workerUrls=[];
 page.on('worker',worker=>workerUrls.push(worker.url()));
 page.on('pageerror',e=>errors.push(e.message));
 await page.context().route('**/*',route=>{const url=new URL(route.request().url());if(url.origin===origin)return route.continue();unexpected.push(url.origin);return route.abort();});
 const startupMark=mark();
 const navigation=await page.goto(origin);
 assert.equal(navigation.headers()['content-security-policy'],headers['Content-Security-Policy']);
 assert.equal(navigation.headers()['x-frame-options'],'DENY');
 assert.equal(navigation.headers()['x-content-type-options'],'nosniff');
 await page.getByRole('heading',{name:'Accounting Platform',exact:true}).waitFor();
 await page.waitForLoadState('networkidle');
 const startup=measure(startupMark);
 assert.ok(startup.bodyBytes>0);assert.equal(startup.ocrRequests,0,'OCR assets must not be requested at startup');assert.equal(startup.pdfRequests,0,'PDF assets must not be requested at startup');
 assert.equal((await page.request.get(origin+'/_headers')).status(),404);
 const advanced=page.getByRole('checkbox',{name:'Advanced tools',exact:true});
 const dataExports=page.getByRole('checkbox',{name:'Show advanced data exports (CSV)',exact:true});
 assert.equal(await dataExports.isChecked(),false);await dataExports.check();
 assert.equal(await page.locator('input[type=file][accept="application/pdf,.pdf,image/png,image/jpeg"]').count(),1);
 assert.equal(await page.getByLabel('Upload ASRLM page and extract',{exact:true}).isVisible(),true);
 assert.equal(await page.getByRole('heading',{name:'Financial year and opening balances'}).isVisible(),false);
 await advanced.check();
 assert.equal(await page.locator('input[type=file][accept="image/png,image/jpeg"]').count(),1);
 const notices=page.getByRole('region',{name:'Candidate notices',exact:true});
 await notices.getByRole('heading',{name:'Training use, privacy and support'}).waitFor();
 await notices.getByText('Candidate privacy notice',{exact:true}).click();
 await notices.getByText(/hosting provider receives ordinary website requests/).waitFor();
 await notices.getByText(/does not delete exported files/).waitFor();
 await notices.getByText('Support and reporting issues',{exact:true}).click();
 const supportLink=notices.getByRole('link',{name:'Product Platform public issue tracker'});
 assert.equal(await supportLink.getAttribute('href'),'https://github.com/Rofikali/product-platform/issues');
 assert.equal(await supportLink.getAttribute('rel'),'noopener noreferrer');
 await notices.getByText('অসমীয়া — প্ৰশিক্ষণ আৰু গোপনীয়তা',{exact:true}).click();
 await notices.getByText(/এইটো কেৱল অনুশীলনৰ বাবে/).waitFor();
 await notices.getByText('অসমীয়া — প্ৰশিক্ষণ আৰু গোপনীয়তা',{exact:true}).click();
 await notices.getByText('Support and reporting issues',{exact:true}).click();
 await notices.getByText('Candidate privacy notice',{exact:true}).click();
 await notices.getByText('OCR software and language-data notices',{exact:true}).click();
 const upstreamLink=notices.getByRole('link',{name:'Upstream tessdata Apache-2.0 license',exact:true});
 const manifestLink=notices.getByRole('link',{name:'OCR asset and provenance manifest',exact:true});
 assert.equal(await upstreamLink.getAttribute('href'),'/ocr/tessdata-upstream-LICENSE.txt');
 assert.equal(await manifestLink.getAttribute('href'),'/ocr/manifest.json');
 const getOcrAsset=async name=>{
   const response=await page.request.get(origin+'/ocr/'+name);assert.equal(response.status(),200);
   return await response.body();
 };
 const manifest=JSON.parse((await getOcrAsset('manifest.json')).toString('utf8')),upstream=manifest.upstreamProvenance;
 const gitBlobSha=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(upstream.status,'exact-upstream-byte-match-license-review-required');
 assert.equal(upstream.revision,'806cd9adc8c6e8abc11c782db1818c990576bebc');
 const license=await getOcrAsset('tessdata-upstream-LICENSE.txt');
 assert.equal(gitBlobSha(license),'261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64');
 assert.equal(createHash('sha256').update(license).digest('hex'),upstream.license.sha256);
 const pinnedModels={'asm.traineddata.gz':'6a97cad7554249b02ffbbcb855863fae5517c006','eng.traineddata.gz':'730a6a59010b9440e38dd85f9fe6b6bf0637e6eb'};
 assert.deepEqual(upstream.models.map(m=>m.path).sort(),Object.keys(pinnedModels).sort());
 for(const m of upstream.models){
   const model=await getOcrAsset(m.path);
   assert.equal(gitBlobSha(model),pinnedModels[m.path]);
   assert.equal(createHash('sha256').update(model).digest('hex'),m.sha256);
   assert.equal(model.length,m.bytes);
 }
 await notices.getByText('OCR software and language-data notices',{exact:true}).click();
 console.log('ACCOUNTING_OCR_UPSTREAM_NOTICE_PASS — exact pinned license and both static model bytes served locally, legal clearance not asserted');
 console.log('ACCOUNTING_CANDIDATE_NOTICES_PASS — training, privacy, support and Assamese summary');
 const imageBytes=await page.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=40;c.height=30;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,40,30);ctx.fillStyle='#222';ctx.fillRect(5,5,20,10);
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
   return Array.from(new Uint8Array(await blob.arrayBuffer()));
 });
 await page.getByLabel('Select document image').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(imageBytes)});
 await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
 await page.getByText('Source: 40 × 30 pixels · Preview: 40 × 30 pixels').waitFor();
 const originalDigest=createHash('sha256').update(Buffer.from(imageBytes)).digest('hex');
 assert.equal(await page.getByTestId('source-digest').textContent(),originalDigest);
 const firstPreview=await page.getByTestId('preview-digest').textContent();
 assert.match(firstPreview,/^[a-f0-9]{64}$/);
 await page.getByLabel('Crop width').fill('20');
 await page.getByLabel('Crop height').fill('10');
 await page.getByLabel('Rotation').selectOption('90');
 await page.getByRole('button',{name:'Apply image preparation'}).click();
 await page.getByText('Source: 40 × 30 pixels · Preview: 10 × 20 pixels').waitFor();
 assert.equal(await page.getByTestId('source-digest').textContent(),originalDigest);
 const croppedDigest=await page.getByTestId('preview-digest').textContent();
 assert.match(croppedDigest,/^[a-f0-9]{64}$/);assert.notEqual(croppedDigest,firstPreview);
 // Restore full crop, correct a small angle with expanded bounds, and threshold.
 await page.getByLabel('Crop width').fill('40');
 await page.getByLabel('Crop height').fill('30');
 await page.getByLabel('Rotation').selectOption('0');
 await page.getByLabel('Manual deskew (degrees clockwise)').fill('10');
 await page.getByLabel('Contrast (%)').fill('150');
 await page.getByText('Convert to grayscale').click();
 await page.getByLabel('Black and white threshold (0 disables)').fill('128');
 await page.getByRole('button',{name:'Apply image preparation'}).click();
 await page.getByText('Source: 40 × 30 pixels · Preview: 45 × 37 pixels').waitFor();
 assert.equal(await page.getByTestId('source-digest').textContent(),originalDigest);
 assert.notEqual(await page.getByTestId('preview-digest').textContent(),croppedDigest);
 const palette=await page.getByRole('img',{name:'Prepared document preview'}).evaluate(async img=>{
   await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const d=ctx.getImageData(0,0,c.width,c.height).data;
   let black=0,white=0,other=0;for(let i=0;i<d.length;i+=4){if(d[i]===0&&d[i+1]===0&&d[i+2]===0&&d[i+3]===255)black++;else if(d[i]===255&&d[i+1]===255&&d[i+2]===255&&d[i+3]===255)white++;else other++;}
   return {black,white,other};
 });
 assert.ok(palette.black>0&&palette.white>0);assert.equal(palette.other,0);
 console.log('ACCOUNTING_ENHANCEMENT_PASS '+JSON.stringify(palette));
 assert.ok(workerUrls.length>=2,'image preparation must use dedicated workers');
 assert.ok(workerUrls.every(u=>new URL(u).origin===origin),'worker must be same-origin');
 await page.getByRole('button',{name:'Clear document image'}).click();
 assert.equal(await page.getByRole('img',{name:'Prepared document preview'}).count(),0);
 assert.equal(await page.getByTestId('source-digest').count(),0);
 await page.getByLabel('Select document image').setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
 await page.getByRole('alert').filter({hasText:'INPUT_REJECTED'}).waitFor();
 await page.getByRole('button',{name:'Clear document image'}).click();
 const textImage=await page.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=900;c.height=220;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
   ctx.fillStyle='#000';ctx.font='72px Arial, sans-serif';ctx.fillText('SAVINGS 1000',45,125);
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
   return Array.from(new Uint8Array(await blob.arrayBuffer()));
 });
 await page.getByLabel('Select document image').setInputFiles({name:'printed-english.png',mimeType:'image/png',buffer:Buffer.from(textImage)});
 await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
 await page.getByLabel('OCR language').selectOption('both');
 const firstOcrMark=mark();
 await page.getByRole('button',{name:'Recognize text locally'}).click();
 const draft=page.getByLabel('Recognized text draft');
 await draft.waitFor({timeout:70000});
 const firstOcr=measure(firstOcrMark);
 assert.ok(firstOcr.ocrRequests>0&&firstOcr.ocrBytes>0);assert.equal(firstOcr.pdfRequests,0);
 const recognized=await draft.inputValue();
 assert.match(recognized,/SAVINGS\s+1000/i,'printed English OCR regression');
 assert.ok(requested.has('/ocr/worker.min.js'));
 assert.ok(requested.has('/ocr/eng.traineddata.gz')&&requested.has('/ocr/asm.traineddata.gz'),'both local models must actually load');
 assert.ok([...requested].some(p=>p.startsWith('/ocr/tesseract-core-')&&p.endsWith('.wasm.js')));
 // Force each exact installed core wrapper (including scalar fallback) in
 // the same CSP-protected browser. The normal app still selects dynamically.
 const ocrManifest=JSON.parse(await readFile(resolve(root,'ocr/manifest.json'),'utf8'));
 const runtimeProof=ocrManifest.runtimeDeduplication;
 assert.equal(runtimeProof.length,3);
 const probe=await context.newPage();
 const probeErrors=[];probe.on('pageerror',e=>probeErrors.push(e.message));
 try{
   await probe.goto(origin);
   await probe.addScriptTag({url:origin+'/__accounting-ocr-probe.js'});
   const variants=[];
   for(const item of runtimeProof){
     const result=await probe.evaluate(async({variant,bytes})=>{
       let worker,timer;
       const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('OCR_RUNTIME_PROBE_TIMEOUT')),60000)});
       try{
         const base=new URL('/ocr/',location.origin).href;
         worker=await Promise.race([globalThis.Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+variant+'.wasm.js',langPath:base.slice(0,-1),workerBlobURL:false,cacheMethod:'none',gzip:true,logger:()=>{},errorHandler:()=>{}}),deadline]);
         const result=await Promise.race([worker.recognize(new Blob([new Uint8Array(bytes)],{type:'image/png'})),deadline]);
         return result.data.text;
       }finally{clearTimeout(timer);if(worker)await worker.terminate();}
     },{variant:item.variant,bytes:textImage});
     assert.match(result,/SAVINGS\s+1000/i,'explicit core '+item.variant);assert.ok(requested.has('/ocr/'+item.wrapperPath));
     variants.push(item.variant);
   }
   assert.deepEqual(probeErrors,[]);
   console.log('ACCOUNTING_OCR_RUNTIME_VARIANTS_PASS '+JSON.stringify({variants,omittedBytes:runtimeProof.reduce((n,p)=>n+p.omittedBytes,0),scope:'actual Chromium synthetic OCR, forced scalar/SIMD/relaxed SIMD'}));
 }finally{await probe.close();}
 await page.getByText('I checked this text against the source image').click();
 await page.getByText('Text reviewed only. Enter and verify financial transactions separately.').waitFor();
 // A new prepared preview invalidates the reviewed OCR draft and source link.
 await page.getByLabel('Contrast (%)').fill('130');
 await page.getByRole('button',{name:'Apply image preparation'}).click();
 await page.waitForFunction(()=>!Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Apply image preparation')?.disabled);
 assert.equal(await draft.count(),0);
 const repeatOcrMark=mark();
 await page.getByRole('button',{name:'Recognize text locally'}).click();
 await draft.waitFor({timeout:70000});
 const repeatOcr=measure(repeatOcrMark);assert.equal(repeatOcr.pdfRequests,0);
 assert.match(await draft.inputValue(),/SAVINGS\s+1000/i);
 assert.equal(await page.getByText('I checked this text against the source image').isChecked(),false);
 console.log('ACCOUNTING_ENHANCEMENT_OCR_PASS — new preview invalidated old review and printed text recognized');

 await draft.fill('Corrected draft');
 await page.getByText('Local OCR quality measurement',{exact:true}).click();
 await page.getByLabel('Independent reference transcription').fill('SAVINGS 1000');
 await page.getByRole('button',{name:'Measure raw OCR quality'}).click();
 const quality=page.locator('dl[aria-label="OCR quality measurements"]');
 await quality.waitFor();
 assert.match(await quality.textContent(),/0\.00% \(0 edits \/ 12 reference characters\)/);
 assert.match(await quality.textContent(),/Exact match \(reference 1, recognized 1\)/);
 await page.getByLabel('Independent reference transcription').fill('SAVINGS 1001');
 assert.equal(await quality.count(),0);
 await page.getByRole('button',{name:'Measure raw OCR quality'}).click();
 assert.match(await quality.textContent(),/8\.33% \(1 edits \/ 12 reference characters\)/);
 assert.match(await quality.textContent(),/Mismatch \(reference 1, recognized 1\)/);
 await page.getByLabel('Independent reference transcription').fill('SAVINGS');
 await page.getByRole('button',{name:'Measure raw OCR quality'}).click();
 assert.match(await quality.textContent(),/Mismatch \(reference 0, recognized 1\)/);
 assert.equal(await draft.inputValue(),'Corrected draft');
 await page.getByText('No posted transactions.').waitFor();
 await page.getByText('Local OCR quality measurement',{exact:true}).click();
 console.log('ACCOUNTING_LOCAL_QUALITY_PASS — raw output measured independently of edited draft, numeric mismatch surfaced, no posting');

 assert.equal(await page.getByText('I checked this text against the source image').isChecked(),false);
 await page.getByText('No posted transactions.').waitFor();
 await page.getByText('I checked this text against the source image').click();
 await page.getByRole('button',{name:'Map reviewed text to transaction'}).click();
 await page.getByRole('alert').filter({hasText:'OCR_MAPPING_LABEL_REQUIRED'}).waitFor();
 const labeled='Date: 2025-04-05\nType: Savings\nAmount: 1000\nMember ID: M01\nReceipt: OCR1';
 await draft.fill(labeled);
 await page.getByText('I checked this text against the source image').click();
 await page.getByRole('button',{name:'Map reviewed text to transaction'}).click();
 await page.getByRole('status').filter({hasText:'Source-linked transaction draft'}).waitFor();
 assert.equal(await page.getByLabel('Amount (₹)',{exact:true}).inputValue(),'1000');
 assert.equal(await page.getByText('I verified the source and amount').isChecked(),false);
 await page.getByText('No posted transactions.').waitFor();
 await page.getByText('I verified the source and amount').click();
 await page.getByRole('button',{name:'Post transaction'}).click();
 await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('cell',{name:/OCR1 · OCR source/}).waitFor();
 await page.getByRole('button',{name:'Map reviewed text to transaction'}).click();
 await page.getByRole('status').filter({hasText:'Source-linked transaction draft'}).waitFor();
 await page.getByText('I verified the source and amount').click();
 assert.equal(await page.getByRole('button',{name:'Post transaction'}).isDisabled(),true);
 await page.getByText('I checked the possible duplicate and confirm this is a distinct transaction').click();
 await page.getByRole('button',{name:'Post transaction'}).click();
 await page.getByRole('alert').filter({hasText:'DUPLICATE_SOURCE_DRAFT'}).waitFor();
 // A separately mapped table row with matching facts must also require duplicate review.
 await draft.fill('Date\tType\tAmount\tMember ID\tReceipt\n2025-04-05\tSavings\t1000\tM01\tOCR1');
 await page.getByText('I checked this text against the source image').click();
 await page.getByRole('button',{name:'Map reviewed table'}).click();
 await page.getByText('Possible duplicate batch transactions. Compare source records before posting.').waitFor();
 await page.getByText('I verified every mapped transaction against the source').click();
 assert.equal(await page.getByRole('button',{name:'Post reviewed batch'}).isDisabled(),true);
 await page.getByText('I checked possible batch duplicates and confirm these are distinct transactions').click();
 assert.equal(await page.getByRole('button',{name:'Post reviewed batch'}).isDisabled(),false);
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),2);
 const table='Date\tType\tAmount\tMember ID\tReceipt\n2025-04-06\tSavings\t300\tM01\t=1+2\n2025-04-07\tExpense\t20\t\tB2';
 await draft.fill(table.replace('20\t\tB2','999999\t\tB2'));
 await page.getByText('I checked this text against the source image').click();
 await page.getByRole('button',{name:'Map reviewed table'}).click();
 await page.getByRole('alert').filter({hasText:'INSUFFICIENT_BALANCE'}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),2);
 await draft.fill(table);
 await page.getByText('I checked this text against the source image').click();
 await page.getByRole('button',{name:'Map reviewed table'}).click();
 const batch=page.getByRole('region',{name:'Batch transaction preview'});
 await batch.waitFor();
 assert.equal(await batch.getByRole('row').count(),3);
 assert.equal(await page.getByRole('button',{name:'Post reviewed batch'}).isDisabled(),true);
 await page.getByText('I verified every mapped transaction against the source').click();
 await page.getByRole('button',{name:'Post reviewed batch'}).click();
 await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('cell',{name:/B2 · OCR source/}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),4);
 await page.getByRole('button',{name:'Map reviewed table'}).click();
 await page.getByRole('region',{name:'Image preparation'}).getByRole('alert').filter({hasText:/DUPLICATE_SOURCE_DRAFT|INVALID_DATE/}).waitFor();
 await page.getByLabel('Report to export').selectOption('monthly');
 const downloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const download=await downloadPromise;
 assert.equal(download.suggestedFilename(),'training-SHG-2025-04-01-monthly.csv');
 const exported=await readFile(await download.path(),'utf8');
 assert.ok(exported.includes('"2025-04",0.00,1300.00,20.00,1280.00,0.00,0.00,0.00,0.00,"3"'));
 assert.ok(exported.startsWith('\uFEFF"TRAINING'));
 const journal=page.getByRole('region',{name:'General journal',exact:true});
 assert.equal(await journal.getByRole('row').count(),7);
 await page.getByLabel('Report to export').selectOption('journal');
 const journalPending=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const journalFile=await journalPending;
 assert.equal(journalFile.suggestedFilename(),'training-SHG-2025-04-01-journal.csv');
 const journalCsv=await readFile(await journalFile.path(),'utf8');
 assert.equal(journalCsv.split('\r\n').filter(Boolean).length,8);
 assert.ok(journalCsv.includes('"\'=1+2"'));
 assert.ok(journalCsv.includes(',300.00,0.00,"",""'));
 assert.ok(journalCsv.includes(',0.00,300.00,"",""'));
 console.log('ACCOUNTING_GENERAL_JOURNAL_PASS — posted debit/credit lines and CSV');
 await page.getByLabel('Financial statement date').fill('2025-04-06');
 const cutoff=page.getByRole('region',{name:'Cutoff trial balance'});
 await cutoff.getByRole('cell',{name:'1,300.00',exact:true}).first().waitFor();
 await page.getByLabel('Report to export').selectOption('as-of');
 const cutoffPending=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const cutoffFile=await cutoffPending;
 assert.equal(cutoffFile.suggestedFilename(),'training-SHG-2025-04-01-as-of-2025-04-06.csv');
 const cutoffCsv=await readFile(await cutoffFile.path(),'utf8');
 assert.ok(cutoffCsv.includes('"2025-04-06","Trial balance","Cash",1300.00,0.00,""'));
 assert.ok(cutoffCsv.includes('"2025-04-06","Income and expenditure","Expense","","",0.00'));
 await page.getByLabel('Financial statement date').fill('2025-04-07');
 await cutoff.getByRole('cell',{name:'1,280.00',exact:true}).first().waitFor();
 console.log('ACCOUNTING_CUTOFF_STATEMENTS_PASS — historical trial balance, exact CSV');
 await page.getByLabel('Movement start date').fill('2025-04-06');
 await page.getByLabel('Movement end date').fill('2025-04-07');
 const movementTable=page.getByRole('region',{name:'Account movement table',exact:true});
 const movementCash=movementTable.getByRole('row').filter({has:page.getByRole('rowheader',{name:'Cash',exact:true})});
 await movementCash.getByRole('cell',{name:'280.00',exact:true}).waitFor();
 await page.getByLabel('Report to export').selectOption('movement');
 const movementPending=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const movementFile=await movementPending;
 assert.equal(movementFile.suggestedFilename(),'training-SHG-2025-04-01-movement-2025-04-06-2025-04-07.csv');
 const movementCsv=await readFile(await movementFile.path(),'utf8');
 assert.ok(movementCsv.includes('"2025-04-06","2025-04-07","Account movement","Cash",1000.00,1280.00,280.00'));
 assert.ok(movementCsv.includes('"2025-04-06","2025-04-07","Period results","Surplus / deficit","","",-20.00'));
 await page.getByLabel('Movement end date').fill('2025-04-05');
 await page.getByRole('region',{name:'Period movement report',exact:true}).getByRole('alert').waitFor();
 await page.getByRole('button',{name:'Download report CSV'}).click();
 await page.getByRole('region',{name:'Report exports'}).getByRole('alert').filter({hasText:'INVALID_REPORT_PERIOD'}).waitFor();
 await page.getByLabel('Movement end date').fill('2025-04-07');
 console.log('ACCOUNTING_PERIOD_MOVEMENT_PASS — signed interval balances and reviewed export bounds');
 await page.getByLabel('Ledger account').selectOption('cash');
 const ledger=page.getByRole('region',{name:'General ledger',exact:true});
 await ledger.getByRole('cell',{name:'1,280.00',exact:true}).first().waitFor();
 await page.getByLabel('Report to export').selectOption('ledger');
 const ledgerDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const ledgerFile=await ledgerDownload;
 assert.equal(ledgerFile.suggestedFilename(),'training-SHG-2025-04-01-ledger-cash.csv');
 const ledgerCsv=await readFile(await ledgerFile.path(),'utf8');
 assert.ok(ledgerCsv.includes('"Period movement and closing balance","","",1300.00,20.00,1280.00,0.00'));
 assert.ok(ledgerCsv.includes('"\'=1+2"'));
 await page.getByLabel('Ledger account').selectOption('savings');
 await ledger.getByRole('cell',{name:'1,300.00',exact:true}).first().waitFor();
 console.log('ACCOUNTING_GENERAL_LEDGER_PASS — cash and savings projections, CSV totals');
 await page.getByLabel('Subsidiary party').selectOption('M01');
 await page.getByLabel('Subsidiary account').selectOption('savings');
 const subsidiary=page.getByRole('region',{name:'Subsidiary ledger',exact:true});
 await subsidiary.getByRole('cell',{name:'1,300.00',exact:true}).first().waitFor();
 await page.getByLabel('Report to export').selectOption('subsidiary');
 const partyDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const partyFile=await partyDownload;
 assert.equal(partyFile.suggestedFilename(),'training-SHG-2025-04-01-subsidiary-savings-M01.csv');
 const partyCsv=await readFile(await partyFile.path(),'utf8');
 assert.ok(partyCsv.includes('"Period movement and closing balance","","",0.00,1300.00,0.00,1300.00'));
 assert.ok(!partyCsv.includes('"B2"'));
 console.log('ACCOUNTING_SUBSIDIARY_LEDGER_PASS — selected member and account, exact CSV totals');
 await page.waitForTimeout(1100);
 await page.emulateMedia({media:'print'});
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).isVisible(),true);
 assert.equal(await page.getByRole('button',{name:'Map reviewed table'}).isVisible(),false);
 const pdf=await page.pdf({preferCSSPageSize:true});
 assert.equal(pdf.subarray(0,4).toString(),'%PDF');
 await page.emulateMedia({media:'screen'});
 console.log('ACCOUNTING_BATCH_EXPORT_PASS — atomic posting, CSV totals, browser print PDF');
 // Full-page ASRLM upload automatically crops, runs local OCR and populates the configured grid.
 await page.getByRole('button',{name:'Clear training project'}).click();
 await advanced.uncheck();
 assert.equal(await page.getByLabel('ASRLM upload page type',{exact:true}).count(),0);
 const fullAsrlm=async side=>Buffer.from(await page.evaluate(async side=>{
   const c=document.createElement('canvas');c.width=1443;c.height=2048;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
   // The receipt fixture includes calibrated printed rulings; payment stays unruled.
   if(side==='receipt'){
     const x=Math.round(c.width*116/1000),y=Math.round(c.height*249/1000);
     const w=Math.round(c.width*883/1000)-x,h=Math.round(c.height*908/1000)-y;
     ctx.fillStyle='#000';
     for(let i=0;i<19;i++)ctx.fillRect(x,y+Math.round(h*i/19),w,1);
     for(const edge of [114,369,477,551,652,719,829,884])ctx.fillRect(x+Math.round(w*edge/1000),y,1,h);
   }
   ctx.fillStyle='#000';ctx.font='42px Arial, sans-serif';ctx.fillText(side==='unknown'?'Unknown':side==='payment'?'Payments':'Receipts',620,350);
   ctx.font='25px Arial, sans-serif';
   ctx.fillText(side==='payment'?'V101':'R101',710,549);
   ctx.fillText('450',794,549);ctx.fillText('00',912,549);ctx.fillText('450',1183,549);
   // A printed malformed rupees value, with known source evidence for reread.
   if(side==='payment'){ctx.fillText('450.00',794,620);ctx.fillText('Summary',330,620);}
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
   return Array.from(new Uint8Array(await blob.arrayBuffer()));
 },side));
 // Exercise the simple uploader's own recovery path using the actual worker asset.
 const recoveryWorker=workerUrls[0];assert.ok(recoveryWorker&&new URL(recoveryWorker).origin===origin);
 await context.route(recoveryWorker,route=>route.fulfill({status:404,contentType:'text/plain',body:'missing'}));
 await page.getByLabel('Upload ASRLM page and extract',{exact:true}).setInputFiles({name:'recovery.png',mimeType:'image/png',buffer:await fullAsrlm('unknown')});
 const unidentified=page.getByRole('region',{name:/^Unidentified page /});
 await unidentified.getByRole('alert').filter({hasText:'Image preparation failed:'}).waitFor();
 await unidentified.getByRole('status').filter({hasText:'Worker asset HTTP status 404'}).waitFor();
 assert.equal(await unidentified.getByRole('button',{name:'Use Receipts',exact:true}).count(),0);
 assert.equal(await unidentified.getByTestId('asrlm-ocr-runs').textContent(),'OCR runs: 0');
 await context.unroute(recoveryWorker);
 await unidentified.getByRole('button',{name:'Retry local extraction',exact:true}).click();
 await unidentified.getByRole('button',{name:'Use Receipts',exact:true}).waitFor({timeout:120000});
 assert.equal(await unidentified.getByTestId('asrlm-ocr-runs').textContent(),'OCR runs: 1');
 assert.equal(await unidentified.getByText(/Worker asset HTTP status 404/).count(),0);
 await unidentified.getByText('Manual entry if recognition is unavailable',{exact:true}).click();
 await unidentified.getByRole('button',{name:'Enter Receipts manually',exact:true}).click();
 const manualRecovery=page.getByRole('region',{name:'Extracted receipt page',exact:true});
 await manualRecovery.getByText(/Manual draft opened without rerunning OCR/).waitFor();
 assert.equal(await manualRecovery.getByTestId('asrlm-ocr-runs').textContent(),'OCR runs: 1');
 assert.equal(await manualRecovery.locator('tbody tr').count(),19);
 assert.equal(await manualRecovery.locator('tbody tr').first().locator('input').nth(3).inputValue(),'');
 assert.equal(await manualRecovery.getByRole('button',{name:'Retain reviewed ASRLM source page'}).isDisabled(),true);
 await manualRecovery.getByRole('button',{name:'Remove draft',exact:true}).click();
 console.log('ACCOUNTING_SIMPLE_RECOVERY_PASS — per-page worker failure, explicit retry, blank fallback without repeated OCR');
 // Compare all physical cells with independent fixture truth BEFORE
 // correction or review. The fixture is printed, not handwriting.
 const benchmarkFormat=compileAsrlmFormat(JSON.parse(await readFile(resolve('apps/accounting-platform/config/asrlm-basic.json'),'utf8')));
 const printedReference=side=>{
   const rows=Array.from({length:19},()=>Array(9).fill(''));
   rows[0][3]=side==='payment'?'V101':'R101';rows[0][4]='450';rows[0][5]='00';rows[0][8]='450';
   if(side==='payment'){rows[1][1]='Summary';rows[1][4]='450.00';}
   return rows;
 };
 const benchmarkPage=async(grid,side,layout)=>{
   const actual=await grid.locator('tbody tr').evaluateAll(trs=>trs.map(tr=>Array.from(tr.querySelectorAll('input'),input=>input.value)));
   const metrics=measureAsrlmCellAccuracy(benchmarkFormat,actual,printedReference(side));
   assert.equal(actual.length,19);
   assert.ok(metrics.cells.compared>=4&&metrics.cells.exact>=2);
   assert.equal(metrics.cells.exact+metrics.cells.missing+metrics.cells.unexpected+metrics.cells.different,metrics.cells.compared);
   console.log('ACCOUNTING_PRINTED_FULL_GRID_METRICS '+JSON.stringify({fixture:'synthetic-printed-v1',layout,side,metrics}));
   return metrics;
 };
 // Test both composite orientations, reversed physical order and exact parent lineage.
 // Render the same known source pages, so layout scores are comparable.
 const compositePages=[Array.from(await fullAsrlm('payment')),Array.from(await fullAsrlm('receipt'))];
 for(const layout of ['horizontal','vertical']){
   const composite=Buffer.from(await page.evaluate(async({inputs,layout})=>{
     const c=document.createElement('canvas');c.width=layout==='horizontal'?2886:1443;c.height=layout==='horizontal'?2048:4096;
     const ctx=c.getContext('2d');
     for(const [i,bytes] of inputs.entries()){
       const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}));
       ctx.drawImage(bitmap,layout==='horizontal'?i*1443:0,layout==='vertical'?i*2048:0);bitmap.close();
     }
     return Array.from(new Uint8Array(await (await new Promise(resolve=>c.toBlob(resolve,'image/png'))).arrayBuffer()));
   },{inputs:compositePages,layout}));
   const started=performance.now();
   await page.getByLabel('Upload ASRLM page and extract',{exact:true}).setInputFiles({name:'combined.png',mimeType:'image/png',buffer:composite});
   await page.getByText('Extraction finished. Check both pages and correct any unclear fields.',{exact:true}).waitFor({timeout:240000});
   const elapsedMs=Math.round(performance.now()-started);
   for(const [side,ref,index] of [['payment','V101',1],['receipt','R101',2]]){
     const grid=page.getByRole('region',{name:'Extracted '+side+' page',exact:true});
     await grid.waitFor();
     assert.equal(await grid.getByLabel('ASRLM source row 1 ৰচিদ নং',{exact:true}).inputValue(),ref);
     await grid.getByText('Combined image source — region '+index+' of 2',{exact:true}).click();
     assert.equal(await grid.getByTestId('asrlm-composite-parent').textContent(),createHash('sha256').update(composite).digest('hex'));
     await grid.getByText('Layout: '+layout+' · midpoint split, not free-form page detection. Compare the whole composite and crop.',{exact:true}).waitFor();
     assert.equal(await grid.getByRole('button',{name:'Retain reviewed ASRLM source page'}).isDisabled(),true);
     await benchmarkPage(grid,side,layout);
     await grid.getByRole('button',{name:'Remove draft',exact:true}).click();
   }
   console.log('ACCOUNTING_COMPOSITE_LAYOUT_PASS '+JSON.stringify({layout,elapsedMs,sourcePages:2,postingAuthorized:false}));
 }
 console.log('ACCOUNTING_COMPOSITE_PASS — both midpoint layouts, exact parent digest, heading-based side, review gated');
 // Exercise the actual bank-image uploader and local worker on an independently
 // rendered synthetic statement. Correct the OCR lines against the known image
 // before checking reconciliation; this is not an accuracy assertion.
 const sourceDocument=page.getByRole('combobox',{name:'Source document',exact:true});
 assert.equal(await advanced.isChecked(),false);
 assert.equal(await sourceDocument.inputValue(),'cashbook');
 await sourceDocument.selectOption('bank');
 assert.equal(await sourceDocument.inputValue(),'bank');
 assert.equal(await page.getByLabel('Upload ASRLM page and extract',{exact:true}).count(),0);
 const bank=page.getByRole('region',{name:'Bank statement extraction',exact:true});
 // A section with an accessible name has an implicit region role.
 const bankImage=Buffer.from(await page.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=1443;c.height=2048;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#000';ctx.font='22px Arial';
   ctx.fillText('TRAINING BANK STATEMENT',100,200);
   ctx.font='40px Arial';ctx.fillText('Opening Balance: 100.00 Cr',100,350);ctx.fillText('Closing Balance: 115.00 Cr',100,450);ctx.font='22px Arial';
   for(const [y,date,withdraw,deposit,balance,narrative] of [[1250,'20-03-','10.00 Dr','','115.00 Cr','TRAINING cheque'],[1450,'02-03-','','25.00 Cr','125.00 Cr','TRAINING deposit']]){
     ctx.fillText(date,40,y);ctx.fillText(date,258,y);ctx.fillText(withdraw,490,y);ctx.fillText(deposit,665,y);ctx.fillText(balance,835,y);ctx.fillText(narrative,1000,y);
     ctx.fillText('2024',40,y+30);ctx.fillText('2024',258,y+30);
   }
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
   return Array.from(new Uint8Array(await blob.arrayBuffer()));
 }));
 await sourceDocument.selectOption('cashbook');
 await page.getByLabel('Upload ASRLM page and extract',{exact:true}).setInputFiles({name:'training-bank-wrong-source.png',mimeType:'image/png',buffer:bankImage});
 const switchBank=page.getByRole('button',{name:'Use Finacle bank statement instead',exact:true});await switchBank.waitFor({timeout:120000});
 await switchBank.click();assert.equal(await sourceDocument.inputValue(),'bank');
 console.log('ACCOUNTING_BANK_SOURCE_GUIDANCE_PASS — wrong document warning and explicit one-click route');
 await bank.getByText('Extraction complete. Compare page order, column alignment, all fragments and both header balances.',{exact:true}).waitFor({timeout:120000});
 await bank.getByRole('heading',{name:'Source page 1 — training-bank-wrong-source.png',exact:true}).waitFor();
 const useScan=bank.getByTestId('bank-scan-match').getByRole('button');
 await useScan.click();
 const scanRegion=bank.getByRole('region',{name:'Reconciled bank statement',exact:true});
 await scanRegion.waitFor();
 assert.equal(await scanRegion.getByRole('button',{name:'Download bank draft CSV',exact:true}).isDisabled(),true);
 assert.equal(await bank.locator('#bank-opening').inputValue(),'100.00 Cr');
 assert.equal(await bank.locator('#bank-closing').inputValue(),'115.00 Cr');
 await bank.locator('#bank-opening').fill('');
 await bank.locator('#bank-closing').fill('');
 assert.equal(await scanRegion.count(),0);
 assert.equal(await useScan.count(),0);
 await bank.getByRole('img',{name:'Bank statement source page 1',exact:true}).waitFor();
 assert.ok(await bank.getByLabel('Bank line 1 Ledger date',{exact:true}).count());
 const originalList=bank.getByTestId('bank-initial-0');
 const originalText=await originalList.textContent();
 assert.ok(originalText.trim().length>0);
 const shortcuts=bank.getByRole('region',{name:'OCR review shortcuts'}).getByRole('button');
 assert.ok(await shortcuts.count()>=1&&await shortcuts.count()<=5);
 await shortcuts.first().click();
 assert.match(await page.evaluate(()=>document.activeElement.id),/^bank-line-\d+-[01345]$/);
 const scoredCell=bank.getByTestId('bank-confidence').first().locator('..');
 const scoreText=await scoredCell.getByTestId('bank-confidence').textContent();
 assert.match(scoreText,/^OCR \d{1,3}\.\d \/ 100$/);
 const cellId=await scoredCell.locator('input').getAttribute('id');
 const savedCell=bank.locator('#'+cellId).locator('..');
 const observedText=await savedCell.locator('input').inputValue();
 await savedCell.locator('input').fill('SYNTHETIC correction');
 assert.equal(await savedCell.getByTestId('bank-confidence').count(),0);
 assert.ok((await savedCell.getByTestId('bank-edited').textContent()).includes(observedText));
 assert.equal(await originalList.textContent(),originalText);
 await savedCell.getByRole('button',{name:/^Restore line/}).click();
 assert.equal(await savedCell.locator('input').inputValue(),observedText);
 assert.equal(await savedCell.getByTestId('bank-confidence').textContent(),scoreText);
 const boundaryDetails=bank.getByText('Adjust transaction-table boundaries',{exact:true});await boundaryDetails.click();
 const boundaryPanel=boundaryDetails.locator('..'),beforeEdges=await boundaryPanel.getByLabel('Eight column edges',{exact:true}).inputValue();
 await boundaryPanel.getByRole('button',{name:'Suggest header column boundaries',exact:true}).click();
 await bank.getByText('No unique safe header geometry found. Existing boundaries retained.',{exact:true}).waitFor();
 assert.equal(await boundaryPanel.getByLabel('Eight column edges',{exact:true}).inputValue(),beforeEdges);await boundaryDetails.click();
 const numericRetry=bank.getByRole('button',{name:/^Reread line \d+ (Withdrawal|Deposit|Balance)/}).first();await numericRetry.waitFor();
 const initialBankFields=await bank.locator('input[id^="bank-line-"]').evaluateAll(els=>els.map(e=>e.value));
 const initialBankImage=await bank.getByRole('img',{name:'Bank statement source page 1',exact:true}).getAttribute('src');
 await numericRetry.click();await bank.getByText(/No safe original numeric region|Numeric reread failed|No distinct valid numeric alternative|Compare the source and enter manually if correct/).waitFor({timeout:120000});
 assert.deepEqual(await bank.locator('input[id^="bank-line-"]').evaluateAll(els=>els.map(e=>e.value)),initialBankFields);
 assert.equal(await bank.getByRole('img',{name:'Bank statement source page 1',exact:true}).getAttribute('src'),initialBankImage);
 const inspectSource=n=>bank.getByRole('button',{name:'Inspect source line '+n,exact:true});
 const sourceDetail=bank.getByTestId('bank-detail');
 await inspectSource(1).click();
 await sourceDetail.waitFor();
 assert.equal(await sourceDetail.locator('svg image').getAttribute('href'),initialBankImage);
 const lens=sourceDetail.locator('svg'),fieldPicker=sourceDetail.getByRole('combobox');
 const cropBox=await lens.getAttribute('viewBox');
 assert.ok(cropBox&&Number(cropBox.split(' ')[2])<1443);
 const ink=await page.evaluate(async bytes=>{
   const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}));
   const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;
   const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);bitmap.close();
   const pixels=ctx.getImageData(0,0,c.width,c.height).data;
   let count=0;for(let i=0;i<pixels.length;i+=4)if(Math.max(pixels[i],pixels[i+1],pixels[i+2])<100)count++;
   return count;
 },[...await lens.screenshot()]);
 assert.ok(ink>20,'expected printed text in the original field view');
 await sourceDetail.getByRole('checkbox').check();
 assert.equal((await lens.getAttribute('viewBox')).split(' ')[2],'1443');
 const fieldRead=sourceDetail.getByRole('button',{name:'Reread this field',exact:true});
 await fieldRead.click();
 await sourceDetail.getByRole('button',{name:'Cancel field reread',exact:true}).click();
 await sourceDetail.getByRole('status').filter({hasText:'Retry cancelled. Previous lines retained.'}).waitFor();
 await page.waitForFunction(()=>!document.querySelector('[data-testid="bank-detail"] select').disabled);
 assert.deepEqual(await bank.locator('input[id^="bank-line-"]').evaluateAll(els=>els.map(e=>e.value)),initialBankFields);
 for(const column of ['0','6']){
   await fieldPicker.selectOption(column);
   await fieldRead.click();
   await sourceDetail.getByRole('status').filter({hasText:/No distinct valid field alternative|Compare the source and enter manually if correct/}).waitFor({timeout:90000});
   assert.equal(await fieldRead.isEnabled(),true);
 }
 await sourceDetail.getByRole('button',{name:'Go to editable field'}).click();
 const narrativeOne=bank.getByLabel('Bank line 1 Narrative',{exact:true});
 assert.equal(await narrativeOne.evaluate(el=>document.activeElement===el),true);
 assert.deepEqual(await bank.locator('input[id^="bank-line-"]').evaluateAll(els=>els.map(e=>e.value)),initialBankFields);
 await narrativeOne.fill('Synthetic edit');
 await inspectSource(1).click();await fieldPicker.selectOption('6');
 assert.deepEqual(await sourceDetail.locator('dd').allTextContents(),[initialBankFields[6],'Synthetic edit']);
 await fieldRead.click();
 await sourceDetail.getByRole('status').filter({hasText:'No safe original field region'}).waitFor();
 await page.keyboard.press('Escape');await sourceDetail.waitFor({state:'hidden'});
 // Check and correct all visible fragments from the independently known source.
 while(await bank.getByRole('button',{name:'Remove line 1',exact:true}).count())await bank.getByRole('button',{name:'Remove line 1',exact:true}).click();
 assert.equal(await originalList.textContent(),originalText);
 assert.equal(await bank.getByTestId('bank-confidence').count(),0);
 const bankTruth=[['20-03-2024','20-03-2024','','10.00 Dr','','115.00 Cr','TRAINING cheque'],['02-03-2024','02-03-2024','','','25.00 Cr','125.00 Cr','TRAINING deposit']];
 const bankColumns=['Ledger date','Value date','Instrument','Withdrawal (Dr)','Deposit (Cr)','Balance (Cr)','Narrative'];
 for(const [i,row] of bankTruth.entries()){
   await bank.getByRole('button',{name:'Add line to page 1',exact:true}).click();
   for(const [j,value] of row.entries())await bank.getByLabel('Bank line '+(i+1)+' '+bankColumns[j],{exact:true}).fill(value);
 }
 const openingHeader=bank.getByLabel('Opening bank balance (printed Cr amount)',{exact:true});
 const closingHeader=bank.getByLabel('Closing bank balance (printed Cr amount)',{exact:true});
 assert.equal(await openingHeader.inputValue(),'');assert.equal(await closingHeader.inputValue(),'');
 await bank.getByRole('button',{name:'Use suggested opening balance 100.00 Cr (page 1)',exact:true}).click();
 await bank.getByRole('button',{name:'Use suggested closing balance 115.00 Cr (page 1)',exact:true}).click();
 assert.equal(await openingHeader.inputValue(),'100.00 Cr');assert.equal(await closingHeader.inputValue(),'115.00 Cr');
 // Insert a missing fragment at its original position, not at page end.
 await bank.getByRole('button',{name:'Insert before line 2',exact:true}).click();
 assert.equal(await bank.getByLabel('Bank line 2 Ledger date',{exact:true}).inputValue(),'');
 assert.equal(await bank.getByLabel('Bank line 3 Ledger date',{exact:true}).inputValue(),'02-03-2024');
 await bank.getByRole('button',{name:'Remove line 2',exact:true}).click();
 await bank.getByLabel('Bank line 1 Balance (Cr)',{exact:true}).fill('116.00 Cr');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 await bank.getByRole('alert').filter({hasText:'FINACLE_RUNNING_BALANCE_1'}).waitFor();
 const issuePanel=bank.getByTestId('bank-problem');
 const focusIssue=async(name,field)=>{
   await issuePanel.getByRole('button',{name,exact:true}).click();
   assert.equal(await field.evaluate(el=>document.activeElement===el),true);
 };
 assert.match(await issuePanel.textContent(),/Balance differences · 2/);
 assert.match(await issuePanel.textContent(),/₹1.00 over/);
 assert.match(await issuePanel.textContent(),/₹1.00 short/);
 await focusIssue('Line 2',bank.getByLabel('Bank line 2 Balance (Cr)',{exact:true}));
 await bank.getByRole('button',{name:'Go to source line 1',exact:true}).click();
 assert.equal(await bank.getByLabel('Bank line 1 Ledger date',{exact:true}).evaluate(el=>document.activeElement===el),true);
 await bank.getByLabel('Bank line 1 Balance (Cr)',{exact:true}).fill('115.00 Cr');
 await bank.getByLabel('Closing bank balance (printed Cr amount)',{exact:true}).fill('116.00 Cr');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 await bank.getByRole('alert').filter({hasText:'FINACLE_CLOSING_BALANCE'}).waitFor();
 await focusIssue('Closing balance',closingHeader);
 await bank.getByLabel('Closing bank balance (printed Cr amount)',{exact:true}).fill('115.00 Cr');
 assert.equal(await issuePanel.count(),0);
 const invalidDebit=bank.getByLabel('Bank line 1 Withdrawal (Dr)',{exact:true});
 await invalidDebit.fill('10.00 Cr');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 await focusIssue('Line 1 · Withdrawal (Dr)',invalidDebit);
 await invalidDebit.fill('10.00 Dr');
 assert.equal(await issuePanel.count(),0);
 await openingHeader.fill('100.00 Dr');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 await focusIssue('Opening balance',openingHeader);
 await openingHeader.fill('100.00 Cr');
 assert.equal(await issuePanel.count(),0);
 console.log('ACCOUNTING_BANK_BALANCE_GAPS_PASS — adjacent differences, source focus, header and debit correction, stale warnings cleared');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 const reconciled=bank.getByRole('region',{name:'Reconciled bank statement',exact:true});
 await reconciled.waitFor();
 for(const name of ['Download bank draft CSV','Print bank draft / PDF','Prepare bank Receipts PNG','Prepare bank Payments JPG'])assert.equal(await reconciled.getByRole('button',{name,exact:true}).isDisabled(),true);
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 const register=bank.getByRole('region',{name:'Bank-only cash-book preview',exact:true});
 await register.waitFor();assert.equal(await register.locator('table').count(),2);
 assert.equal(await register.locator('table').first().locator('thead th').count(),9);
 const depositRow=register.locator('table').first().locator('tbody tr').nth(1);
 assert.deepEqual(await depositRow.locator('td').allTextContents(),['02/03/24','TRAINING deposit','','','','','25','00','25.00']);
 const bankNameField=reconciled.getByLabel('Organisation name (optional)',{exact:true});
 await bankNameField.fill('SYNTHETIC SHG');
 assert.ok((await register.textContent()).includes('Organisation (SHG): SYNTHETIC SHG'));
 assert.equal(await depositRow.locator('td').nth(1).evaluate(el=>getComputedStyle(el).color),'rgb(21, 58, 131)');
 assert.notEqual(await register.locator('table').first().locator('tbody tr').first().locator('td').nth(1).evaluate(el=>getComputedStyle(el).color),'rgb(21, 58, 131)');
 console.log('ACCOUNTING_BANK_PHYSICAL_REGISTER_PASS — reviewed nine-column receipt/payment preview, unknown cash/folio/voucher blank');
 const particulars=reconciled.locator('details[aria-label="Optional cash-book particulars"]');
 assert.equal(await particulars.evaluate(el=>el.open),true);
 assert.equal(await bank.getByTestId('bank-review-panel').count(),1);
 const particular=particulars.getByLabel('Particulars for source transaction 2',{exact:true});
 const neutralPurpose=particulars.getByTestId('purpose-1');
 assert.match(await neutralPurpose.textContent(),/Purpose unknown/);
 await neutralPurpose.getByRole('button',{name:'Dismiss suggestion'}).click();
 assert.equal(await particular.inputValue(),'');
 await neutralPurpose.getByRole('button',{name:'Show suggestion'}).click();
 await neutralPurpose.getByRole('button',{name:'বাছক বেংকত জমা'}).click();
 assert.equal(await particular.inputValue(),'বেংকত জমা');
 assert.equal(await reconciled.getByRole('button',{name:'Print bank draft / PDF',exact:true}).isDisabled(),true);
 await particular.fill('বেংকত জমা');await particular.press('Tab');
 assert.equal(await reconciled.getByRole('button',{name:'Print bank draft / PDF',exact:true}).isDisabled(),true);
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 assert.deepEqual(await depositRow.locator('td').allTextContents(),['02/03/24','বেংকত জমা — TRAINING deposit','','','','','25','00','25.00']);
 const labelledCsv=page.waitForEvent('download');await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).click();
 const labelledText=await readFile(await (await labelledCsv).path(),'utf8');assert.ok(labelledText.includes('বেংকত জমা — TRAINING deposit')&&labelledText.includes('Original bank movement evidence'));
 await particular.fill('');await particular.press('Tab');
 assert.equal(await reconciled.getByRole('button',{name:'Print bank draft / PDF',exact:true}).isDisabled(),true);
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 assert.equal(await depositRow.locator('td').nth(1).textContent(),'TRAINING deposit');
 await particulars.getByText('Optional: Assamese / English cash-book particulars',{exact:true}).click();
 console.log('ACCOUNTING_BANK_PARTICULARS_PASS — reviewed Assamese label, original narrative retained, unchanged amounts and review revocation');
 const downloadBank=page.waitForEvent('download');await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).click();
 const bankFile=await downloadBank;
 assert.equal(bankFile.suggestedFilename(),'training-bank-draft-2024-03.csv');
 const bankCsv=await readFile(await bankFile.path(),'utf8');
 assert.ok(bankCsv.includes('BANK-STATEMENT-DERIVED TRAINING DRAFT')&&bankCsv.includes('115.00')&&bankCsv.includes('TRAINING cheque'));
 await page.evaluate(()=>{window.__bankOriginalPrint=window.print;window.print=()=>{window.__bankPrintSnapshot={active:document.querySelector('main').classList.contains('bank-draft-print'),pages:Array.from(document.querySelectorAll('.bank-print-page')).map(e=>e.textContent)};};});
 await reconciled.getByRole('button',{name:'Print bank draft / PDF',exact:true}).click();
 const bankPrintSnapshot=await page.evaluate(()=>{const v=window.__bankPrintSnapshot;window.print=window.__bankOriginalPrint;delete window.__bankOriginalPrint;delete window.__bankPrintSnapshot;return v;});
 assert.equal(bankPrintSnapshot.active,true);assert.equal(bankPrintSnapshot.pages.length,2);assert.ok(bankPrintSnapshot.pages[1].includes('TRAINING cheque'));
 // Actual Chromium PDF output, not only the window.print DOM snapshot.
 // The test activates the same print class on the existing reviewed report.
 await page.evaluate(()=>document.querySelector('main').classList.add('bank-draft-print'));
 await page.emulateMedia({media:'print'});
 assert.equal(await page.locator('main > .accounting-summary-heading').isVisible(),false);
 assert.equal(await page.locator('main > .bank-workspace').isVisible(),true);
 let bankPdfBytes;
 try{bankPdfBytes=await page.pdf({preferCSSPageSize:true,printBackground:true});}
 finally{await page.emulateMedia({media:'screen'});await page.evaluate(()=>document.querySelector('main').classList.remove('bank-draft-print'));}
 assert.equal(bankPdfBytes.subarray(0,4).toString(),'%PDF');
 const bankPdfInspection=await page.evaluate(async bytes=>{
   const pdf=await import('/pdf/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.mjs';
   const task=pdf.getDocument({data:new Uint8Array(bytes),disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,isEvalSupported:false});
   try{
     const doc=await task.promise,pages=[];
     for(let i=1;i<=doc.numPages;i++){
       const p=await doc.getPage(i),v=p.getViewport({scale:1}),content=await p.getTextContent();
       pages.push({width:v.width,height:v.height,text:content.items.map(x=>x.str??'').join(' ').replace(/\s+/g,' ')});
     }
     return pages;
   }finally{await task.destroy();}
 },[...bankPdfBytes]);
 console.log('ACCOUNTING_BANK_PDF_DIAGNOSTIC '+JSON.stringify(bankPdfInspection.map(p=>({width:p.width,height:p.height,characters:p.text.length,hasDeposit:p.text.includes('TRAINING deposit'),hasCheque:p.text.includes('TRAINING cheque')}))));
 assert.equal(bankPdfInspection.length,2);
 assert.ok(bankPdfInspection.every(p=>Math.abs(p.width-595.28)<3&&Math.abs(p.height-841.89)<3),'A4 portrait pages required');
 assert.ok(bankPdfInspection[0].text.includes('TRAINING deposit')&&bankPdfInspection[1].text.includes('TRAINING cheque'));
 assert.ok(bankPdfInspection[0].text.includes('125.00')&&bankPdfInspection[1].text.includes('115.00'));
 assert.ok(bankPdfInspection.every(p=>p.text.includes('SYNTHETIC SHG')),'user-supplied organisation must appear on both print pages');
 console.log('ACCOUNTING_BANK_ACTUAL_PDF_PASS — generated Chromium PDF, parsed two A4 portrait pages, reviewed narrative and balances');

 const monthlyDirectDownload=page.waitForEvent('download',{timeout:120000});
 await reconciled.getByRole('button',{name:'Download monthly bank draft PDF',exact:true}).click();
 const monthlyDirectFile=await monthlyDirectDownload;
 assert.equal(monthlyDirectFile.suggestedFilename(),'training-bank-draft-2024-03.pdf');
 const monthlyDirectBytes=await readFile(await monthlyDirectFile.path());
 assert.equal(monthlyDirectBytes.subarray(0,4).toString(),'%PDF');
 const inspectRegisterPdf=async bytes=>page.evaluate(async base64=>{
   const data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
   const pdf=await import('/pdf/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.mjs';
   const task=pdf.getDocument({data,disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,isEvalSupported:false});
   try{
     const doc=await task.promise,pages=[];
     // Check the printed digits in the downloaded JPEGs, independently of the
     // page count in the PDF container. Compare only local synthetic footers.
     const strip=document.createElement('canvas');
     strip.width=128;strip.height=64;
     const ctx=strip.getContext('2d',{willReadFrequently:true});
     ctx.font='32px Accounting Assamese, sans-serif';
     const prefix='Training document · Page ';
     const left=Math.floor(100+ctx.measureText(prefix).width)-4;
     const mask=()=>{
       const rgba=ctx.getImageData(0,0,strip.width,strip.height).data;
       const ink=new Uint8Array(rgba.length/4);
       for(let j=0;j<ink.length;j++)ink[j]=Number(rgba[4*j]<160);
       return ink;
     };
     const references=Array.from({length:doc.numPages+1},(_,index)=>{
       ctx.fillStyle='#fff';ctx.fillRect(0,0,strip.width,strip.height);
       ctx.fillStyle='#333';ctx.fillText(prefix+(index+1),100-left,48);
       return mask();
     });
     for(let i=1;i<=doc.numPages;i++){
       const p=await doc.getPage(i),v=p.getViewport({scale:1});
       const ops=await p.getOperatorList();
       const canvas=document.createElement('canvas');canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);
       await p.render({canvas,viewport:v}).promise;
       const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
       let blue=0;
       for(let n=0;n<pixels.length;n+=4)if(pixels[n+2]>pixels[n]+35&&pixels[n+2]>pixels[n+1]+25)blue++;
       // Original 2480 x 3508 A4 raster. The footer baseline is at y=3408.
       await p.render({canvas:strip,viewport:v,transform:[2480/v.width,0,0,3508/v.height,-left,-3360]}).promise;
       const observed=mask();
       const errors=references.map(ref=>{
         let different=0;
         for(let j=0;j<ref.length;j++)different+=ref[j]^observed[j];
         return different;
       });
       const best=errors[i-1];
       if(!observed.some(Boolean)||best>=references[i-1].reduce((a,b)=>a+b,0)/3||
          errors.some((error,k)=>k!==i-1&&error<=best)){
         throw Error('Unexpected printed footer on page '+i+' of '+doc.numPages+' (pixel differences '+errors.join(',')+')');
       }
       canvas.width=canvas.height=0;p.cleanup();
       pages.push({width:v.width,height:v.height,hasImage:ops.fnArray.includes(pdf.OPS.paintImageXObject),blue});
     }
     return pages;
   }finally{await task.destroy();}
 },bytes.toString('base64'));
 const monthlyDirectPages=await inspectRegisterPdf(monthlyDirectBytes);
 assert.equal(monthlyDirectPages.length,2);
 assert.ok(monthlyDirectPages.every(p=>Math.abs(p.width-595.28)<3&&Math.abs(p.height-841.89)<3&&p.hasImage));
 assert.ok(monthlyDirectPages.every(p=>p.blue>20),'both receipt and payment PDF pages must contain blue entry pixels');
 console.log('ACCOUNTING_NAMED_BLUE_REGISTER_PASS '+JSON.stringify({pages:monthlyDirectPages.length,bluePixels:monthlyDirectPages.map(p=>p.blue),nameOnPrintPages:true,publicationAuthorized:false}));
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).uncheck();
 assert.equal(await reconciled.getByRole('button',{name:'Download monthly bank draft PDF',exact:true}).isDisabled(),true);
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 console.log('ACCOUNTING_BANK_MONTH_DIRECT_PDF_PASS — local two-sided raster PDF, review revocation, no print dialog');

 await bank.getByRole('button',{name:'Use suggested opening balance 100.00 Cr (page 1)',exact:true}).click();
 assert.equal(await reconciled.count(),0);
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();await reconciled.waitFor();
 assert.equal(await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).isDisabled(),true);
 console.log('ACCOUNTING_FINACLE_HEADER_EXPORT_PASS — explicit OCR header candidates, reviewed CSV and print handoff, review reset');
 // Use an explicit debit description, then remove it before the next fixture.
 await bank.getByLabel('Bank line 1 Narrative',{exact:true}).fill('SMS CHARGES');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();await reconciled.waitFor();
 const matchedPurpose=particulars.getByTestId('purpose-0');
 assert.match(await matchedPurpose.textContent(),/Matched statement wording and direction/);
 await matchedPurpose.getByRole('button',{name:'বাছক বেংকৰ মাচুল'}).click();
 const feeLabel=particulars.getByLabel('Particulars for source transaction 1',{exact:true});
 assert.equal(await feeLabel.inputValue(),'বেংকৰ মাচুল');
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 assert.ok((await register.textContent()).includes('বেংকৰ মাচুল — SMS CHARGES'));
 await feeLabel.fill('Reviewed fee');
 assert.equal(await register.count(),0);
 await bank.getByLabel('Bank line 1 Narrative',{exact:true}).fill('TRAINING corrected');
 assert.equal(await reconciled.count(),0);
 // Move the older synthetic deposit to a prior ledger month while
 // retaining the same amounts; check chronological monthly carry-through.
 await bank.getByLabel('Bank line 2 Ledger date',{exact:true}).fill('02-02-2024');
 await bank.getByLabel('Bank line 2 Value date',{exact:true}).fill('02-02-2024');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();await reconciled.waitFor();
 assert.equal(await feeLabel.inputValue(),'');
 assert.match(await matchedPurpose.textContent(),/Purpose unknown/);
 console.log('ACCOUNTING_BANK_PURPOSE_PASS — bilingual suggestions, explicit use, dismissal, editing, source reset and review revocation');
 const monthly=bank.getByRole('region',{name:'Monthly bank reconciliation summary'});
 const monthlyRows=await monthly.locator('tbody tr').evaluateAll(rows=>rows.map(row=>Array.from(row.cells,c=>c.textContent)));
 assert.deepEqual(monthlyRows,[['2024-02','1','100.00','25.00','0.00','125.00'],['2024-03','1','125.00','0.00','10.00','115.00']]);
 const allPrint=reconciled.getByRole('button',{name:'Print all activity months / PDF',exact:true});
 assert.equal(await allPrint.isDisabled(),true);
 const review=reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true});
 await review.check();
 await page.evaluate(()=>{window.__bankOriginalPrint=window.print;window.print=()=>{window.__bankPrintSnapshot=Array.from(document.querySelectorAll('.bank-print-page')).map(e=>({text:e.textContent,columns:e.querySelectorAll('thead th').length}));};});
 await allPrint.click();
 const allPages=await page.evaluate(()=>{const v=window.__bankPrintSnapshot;window.print=window.__bankOriginalPrint;delete window.__bankOriginalPrint;delete window.__bankPrintSnapshot;return v;});
 assert.equal(allPages.length,4);assert.ok(allPages.every(p=>p.columns===9));
 assert.ok(allPages.slice(0,2).every(p=>p.text.includes('2024-02'))&&allPages.slice(2).every(p=>p.text.includes('2024-03')));

 const annualBank=reconciled.getByRole('region',{name:'Annual bank-only cash-book draft',exact:true});
 const yearStart=annualBank.getByLabel('Reporting year start (YYYY-01 or YYYY-04)',{exact:true});
 await yearStart.fill('2024-04');
 await annualBank.getByLabel('Statement coverage start',{exact:true}).fill('2024-02-01');
 await annualBank.getByLabel('Statement coverage end',{exact:true}).fill('2024-03-31');
 await annualBank.getByLabel('I confirmed these dates against the complete supplied statement.',{exact:true}).check();
 await annualBank.getByText('Choose a reporting year that overlaps the statement dates.',{exact:true}).waitFor();
 assert.equal(await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).count(),0);
 await annualBank.getByLabel('Statement coverage end',{exact:true}).fill('2024-04-01');
 await annualBank.getByLabel('I confirmed these dates against the complete supplied statement.',{exact:true}).check();
 const annualScope=annualBank.getByTestId('annual-scope');
 assert.match(await annualScope.textContent(),/Transactions outside this year 2 \(Cr ₹25.00, Dr ₹10.00\)/);
 await annualBank.getByLabel('Reporting year start (YYYY-01 or YYYY-04)',{exact:true}).fill('2024-01');
 await annualBank.getByLabel('Statement coverage start',{exact:true}).fill('2024-02-01');
 await annualBank.getByLabel('Statement coverage end',{exact:true}).fill('2024-03-31');
 await annualBank.getByLabel('I confirmed these dates against the complete supplied statement.',{exact:true}).check();
 assert.ok((await annualBank.textContent()).includes('24 register pages'));
 assert.match(await annualScope.textContent(),/Full 2 · Partial 0 · Uncovered 10/);
 assert.doesNotMatch(await annualScope.textContent(),/outside this year/);
 const monthPicker=annualBank.getByLabel('Annual preview month',{exact:true});
 assert.equal(await monthPicker.locator('option').count(),12);
 assert.match(await monthPicker.locator('option[value="2024-01"]').textContent(),/uncovered/);
 assert.match(await monthPicker.locator('option[value="2024-02"]').textContent(),/covered/);
 await monthPicker.selectOption('2024-02');
 const previewTables=annualBank.locator('table');
 assert.equal(await previewTables.count(),2);
 assert.ok((await annualBank.textContent()).includes('Organisation (SHG): SYNTHETIC SHG'));
 assert.equal(await previewTables.first().locator('tbody tr').count(),19);
 assert.equal(await previewTables.first().locator('thead th').count(),9);
 assert.match(await previewTables.first().textContent(),/Fifth weekly receipts/);
 assert.equal(await previewTables.first().locator('tbody tr').last().locator('td').nth(1).textContent(),'Total bank available');
 assert.equal(await previewTables.last().locator('tbody tr').last().locator('td').nth(1).textContent(),'Grand bank total');
 const weeklyPanel=annualBank.locator('details[aria-label="Weekly reconciliation"]');
 await weeklyPanel.locator('summary').click();
 assert.equal(await weeklyPanel.locator('li').count(),5);
 assert.match(await weeklyPanel.locator('li').first().textContent(),/₹100.00 \+ ₹25.00 − ₹0.00 → ₹125.00/);
 const weekdayPicker=weeklyPanel.getByLabel('Planned meeting weekday',{exact:true});
 await weekdayPicker.selectOption({label:'Thursday'});
 assert.ok((await weeklyPanel.locator('li').last().textContent()).includes('Planned meeting · 29/02/24'));
 assert.doesNotMatch(await weeklyPanel.textContent(),/Recorded meetings/);
 await weekdayPicker.selectOption({label:'Friday'});
 assert.doesNotMatch(await weeklyPanel.locator('li').last().textContent(),/Planned meeting/);
 assert.doesNotMatch(await previewTables.first().textContent(),/Planned meeting/);
 const annualDownload=page.waitForEvent('download',{timeout:120000});
 await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).click();
 const annualFile=await annualDownload;
 assert.equal(annualFile.suggestedFilename(),'bank-derived-annual-2024-01-draft.pdf');
 const annualPdf=await readFile(await annualFile.path());
 assert.equal(annualPdf.subarray(0,4).toString(),'%PDF');
 const annualPdfPages=await page.evaluate(async base64=>{
   const data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
   const pdf=await import('/pdf/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.mjs';
   const task=pdf.getDocument({data,disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,isEvalSupported:false});
   try{
     const doc=await task.promise,first=await doc.getPage(1),last=await doc.getPage(doc.numPages),sizes=[first,last].map(p=>{const v=p.getViewport({scale:1});return [v.width,v.height]});
     return {count:doc.numPages,sizes};
   }finally{await task.destroy();}
 },annualPdf.toString('base64'));
 assert.equal(annualPdfPages.count,24);
 assert.ok(annualPdfPages.sizes.every(([w,h])=>Math.abs(w-595.28)<3&&Math.abs(h-841.89)<3));
 // Observe cancellation at the first progress update. The next successful
 // downloads also prove the busy state was released and review was retained.
 const sidePicker=annualBank.getByLabel('PDF sides',{exact:true});
 const numeralPicker=annualBank.getByLabel('Register dates and amounts',{exact:true});
 const cancelledDownloads=[];
 const collectDownload=file=>cancelledDownloads.push(file.suggestedFilename());
 page.on('download',collectDownload);
 await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).click();
 await annualBank.getByText(/Preparing PDF · \d+ \/ 24 register sheets/).waitFor();
 await annualBank.getByRole('button',{name:'Cancel PDF',exact:true}).click();
 await annualBank.getByRole('button',{name:'Cancel PDF',exact:true}).waitFor({state:'detached'});
 await annualBank.getByText('PDF cancelled. No file downloaded.',{exact:true}).waitFor();
 page.off('download',collectDownload);
 assert.deepEqual(cancelledDownloads,[]);
 await page.getByLabel('Field language').selectOption('as');
 await numeralPicker.selectOption('as');
 assert.match(await annualScope.textContent(),/সম্পূৰ্ণ ২ · আংশিক ০ · তথ্য নাই ১০/);
 console.log('ACCOUNTING_ANNUAL_SCOPE_PASS — disjoint year blocked, partial overlap, excluded movements, selected year and Assamese digits');
 const getBalancePdf=async(name,filename,expected)=>{
   const ready=page.waitForEvent('download',{timeout:120000});
   await annualBank.getByRole('button',{name,exact:true}).click();
   const file=await ready;
   assert.equal(file.suggestedFilename(),filename);
   const pages=await inspectRegisterPdf(await readFile(await file.path()));
   assert.equal(pages.length,expected);
   assert.ok(pages.every(p=>p.hasImage&&Math.abs(p.width-595.28)<3&&Math.abs(p.height-841.89)<3));
 };
 await getBalancePdf('মাহিলী হিচাপৰ PDF','reconciliation-annual-2024-01.pdf',1);
 assert.ok((await weeklyPanel.locator('li').first().textContent()).includes('₹১০০.০০ + ₹২৫.০০ − ₹০.০০ → ₹১২৫.০০'));
 assert.match(await register.textContent(),/ফেব্ৰুৱাৰী|মাৰ্চ/);
 assert.match(await register.textContent(),/২৫\.০০|১০\.০০/);
 assert.match(await monthPicker.locator('option[value="2024-02"]').textContent(),/ফেব্ৰুৱাৰী/);
 assert.equal(await previewTables.first().locator('thead th').nth(3).textContent(),'ৰচিদ নম্বৰ');
 assert.equal(await previewTables.last().locator('thead th').nth(3).textContent(),'ভাউচাৰ নম্বৰ');
 const asDeposit=previewTables.first().locator('tbody tr').filter({hasText:'TRAINING deposit'});
 assert.equal(await asDeposit.locator('td').first().textContent(),'০২/০২/২৪');
 assert.equal(await asDeposit.locator('td').last().textContent(),'২৫.০০');
 const sideInk=[];
 for(const [value,name,key] of [['receipt','জমা','2024-02'],['payment','খৰচ','2024-03']]){
   await monthPicker.selectOption(key);
   await sidePicker.selectOption(value);
   const waiting=page.waitForEvent('download',{timeout:120000});
   await annualBank.getByRole('button',{name:'Download selected month PDF · '+name,exact:true}).click();
   const file=await waiting;
   assert.equal(file.suggestedFilename(),'bank-derived-'+key+'-'+value+'-draft.pdf');
   const pages=await inspectRegisterPdf(await readFile(await file.path()));
   assert.equal(pages.length,1);
   assert.ok(pages[0].hasImage&&pages[0].blue>20&&Math.abs(pages[0].width-595.28)<3&&Math.abs(pages[0].height-841.89)<3);
   sideInk.push(pages[0].blue);
 }
 await sidePicker.selectOption('both');
 await numeralPicker.selectOption('latin');
 await page.getByLabel('Field language').selectOption('en');
 assert.equal(await previewTables.last().locator('thead th').nth(3).textContent(),'Voucher number');
 await monthPicker.selectOption('2024-02');
 assert.equal(await asDeposit.locator('td').last().textContent(),'25.00');
 await annualBank.getByLabel('Statement coverage end',{exact:true}).fill('2024-03-30');
 assert.equal(await weeklyPanel.count(),0);
 assert.equal(await sidePicker.count(),0);
 console.log('ACCOUNTING_REGISTER_SELECTION_PASS '+JSON.stringify({annualPages:annualPdfPages.count,sideInk,cancelledDownloads:cancelledDownloads.length,reviewRevoked:true,publicationAuthorized:false}));
 assert.equal(await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).count(),0);
 console.log('ACCOUNTING_BANK_ANNUAL_PASS — synthetic coverage, 12 months, 19 slots, actual 24-page local raster PDF and confirmation revocation');
 await annualBank.getByLabel('Statement coverage end',{exact:true}).fill('2024-03-31');
 await annualBank.getByLabel('I confirmed these dates against the complete supplied statement.',{exact:true}).check();
 const cashPanel=annualBank.locator('details[aria-label="Verified cash supplements"]');
 await cashPanel.locator('summary').click();
 await cashPanel.getByLabel('Include verified cash records in annual draft',{exact:true}).check();
 assert.equal(await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).count(),0);
 await cashPanel.getByLabel('Verified opening cash (₹)',{exact:true}).fill('100');
 await cashPanel.getByLabel('Opening cash evidence',{exact:true}).fill('SYN opening');
 await cashPanel.getByLabel('Verified closing cash (₹)',{exact:true}).fill('105');
 await cashPanel.getByLabel('Closing cash evidence',{exact:true}).fill('SYN closing');
 const meetings=cashPanel.locator('details[aria-label="Verified meeting records"]');
 await meetings.locator('summary').click();
 await meetings.getByRole('button',{name:'Add actual meeting',exact:true}).click();
 await meetings.getByLabel('Actual meeting date 1',{exact:true}).fill('2024-01-01');
 await meetings.getByLabel('Meeting evidence 1',{exact:true}).fill('SYN minutes 1');
 await meetings.getByLabel('Meeting attendance 1',{exact:true}).fill('12');
 await cashPanel.getByRole('button',{name:'Add cash record',exact:true}).click();
 await cashPanel.getByLabel('Cash date 1',{exact:true}).fill('2024-01-01');
 await cashPanel.getByLabel('Cash amount 1 (₹)',{exact:true}).fill('20');
 await cashPanel.getByLabel('Cash evidence reference 1',{exact:true}).fill('SYN-S1');
 await cashPanel.getByLabel('Cash participant ID 1',{exact:true}).fill('M01');
 await cashPanel.getByLabel('Cash meeting date 1',{exact:true}).selectOption('2024-01-01');
 await cashPanel.getByRole('button',{name:'Add confirmed contra',exact:true}).click();
 await cashPanel.getByLabel('Linked bank transaction 2',{exact:true}).selectOption('1');
 await cashPanel.getByLabel('Cash evidence reference 2',{exact:true}).fill('SYN-C1');
 await cashPanel.getByRole('button',{name:'Add confirmed contra',exact:true}).click();
 await cashPanel.getByLabel('Linked bank transaction 3',{exact:true}).selectOption('0');
 await cashPanel.getByLabel('Cash evidence reference 3',{exact:true}).fill('SYN-C2');
 const cashReview=cashPanel.getByLabel('I verified the opening and closing cash, every cash record, transfer purpose and full-year cash coverage.',{exact:true});
 await cashReview.check();
 const meetingActivity=annualBank.locator('details[aria-label="Reviewed meeting activity"]');
 await meetingActivity.locator('summary').click();
 assert.match(await meetingActivity.locator('tbody').textContent(),/SYN minutes 1/);
 assert.deepEqual(await meetingActivity.locator('tbody tr td').allTextContents(),['2024-01-01','SYN minutes 1','12','1','1','20.00']);
 const participantActivity=annualBank.locator('details[aria-label="Reviewed participant activity"]');
 await participantActivity.locator('summary').click();
 assert.deepEqual(await participantActivity.locator('tbody tr td').allTextContents(),['M01','20.00','0.00','0.00','0.00','0.00']);
 await meetings.getByLabel('Meeting attendance 1',{exact:true}).fill('0');
 assert.equal(await cashReview.isChecked(),false);
 assert.equal(await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).count(),0);
 await cashReview.check();
 assert.match(await annualBank.getByRole('alert').textContent(),/MEETING_FIELDS/);
 await meetings.getByLabel('Meeting attendance 1',{exact:true}).fill('12');
 await cashReview.check();
 await monthPicker.selectOption('2024-01');
 assert.match(await weeklyPanel.locator('li').first().textContent(),/Recorded meetings · 01\/01\/24/);
 assert.match(await weeklyPanel.locator('li').first().textContent(),/Cash · ₹100.00 \+ ₹20.00 − ₹0.00 → ₹120.00/);
 assert.match(await weeklyPanel.locator('li').first().textContent(),/Outside coverage/);
 console.log('ACCOUNTING_WEEKLY_REGISTER_PASS '+JSON.stringify({leapWeeks:5,actualMeeting:true,plannedOnly:true,assameseDigits:true,reviewRevoked:true,publicationAuthorized:false}));
 assert.ok((await previewTables.allTextContents()).some(t=>t.includes('M01')));
 console.log('ACCOUNTING_VERIFIED_MEETINGS_PASS — explicit meeting evidence and linked participant activity, review revocation and no inferred collection');
 await monthPicker.selectOption('2024-02');
 assert.match(await annualBank.textContent(),/confirmed contra pairs 2/);
 const pairedRows=await previewTables.locator('tbody tr').evaluateAll(rows=>rows.map(row=>Array.from(row.cells,c=>c.textContent)).filter(c=>c[1].includes('C [cash-2]')));
 assert.equal(pairedRows.length,2);
 assert.ok(pairedRows.some(c=>c.slice(3).join('|')==='SYN-C1|||25|00|25.00'));
 assert.ok(pairedRows.some(c=>c.slice(3).join('|')==='SYN-C1|25|00|||25.00'));
 await monthPicker.selectOption('2024-03');
 const cashDownload=page.waitForEvent('download',{timeout:120000});
 await annualBank.getByRole('button',{name:'Download selected month PDF',exact:true}).click();
 const cashFile=await cashDownload;
 assert.equal(cashFile.suggestedFilename(),'cash-supplemented-2024-03-draft.pdf');
 const cashPdf=await readFile(await cashFile.path());
 assert.equal(cashPdf.subarray(0,4).toString(),'%PDF');
 const cashPageCount=await page.evaluate(async base64=>{
   const pdf=await import('/pdf/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.mjs';
   const task=pdf.getDocument({data:Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,isEvalSupported:false});
   try{return (await task.promise).numPages}finally{await task.destroy()}
 },cashPdf.toString('base64'));
 assert.equal(cashPageCount,2);
 await getBalancePdf('Download selected month weekly reconciliation PDF','reconciliation-2024-03.pdf',3);
 await getBalancePdf('Download monthly reconciliation PDF','reconciliation-annual-2024-01.pdf',3);
 await cashPanel.getByLabel('Verified closing cash (₹)',{exact:true}).fill('106');
 assert.equal(await cashReview.isChecked(),false);
 assert.equal(await annualBank.getByRole('button',{name:/reconciliation PDF/}).count(),0);
 console.log('ACCOUNTING_RECONCILIATION_PDF_PASS — Assamese bank only, monthly and weekly cash with transfers, independent A4 image checks and revocation');
 assert.equal(await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).count(),0);
 await cashReview.check();
 assert.match(await annualBank.getByRole('alert').textContent(),/CASH_CLOSING_BALANCE/);
 await cashPanel.getByLabel('Include verified cash records in annual draft',{exact:true}).uncheck();
 assert.equal(await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).count(),1);
 console.log('ACCOUNTING_BANK_CASH_CONTRA_PASS — reviewed cash, linked contra sides, actual month PDF, mismatch rejection and bank-only isolation');
 await annualBank.getByLabel('Statement coverage start',{exact:true}).fill('2024-01-01');
 await annualBank.getByLabel('Statement coverage end',{exact:true}).fill('2024-12-31');
 await annualBank.getByLabel('I confirmed these dates against the complete supplied statement.',{exact:true}).check();
 await cashPanel.getByLabel('Include verified cash records in annual draft',{exact:true}).check();
 await cashPanel.getByLabel('Verified closing cash (₹)',{exact:true}).fill('105');
 const ledgerPanel=cashPanel.locator('details[aria-label="Optional reconciled participant ledger"]');
 await ledgerPanel.locator('summary').click();
 await ledgerPanel.getByLabel('Include reviewed participant ledger',{exact:true}).check();
 await ledgerPanel.getByRole('button',{name:'Add participant balance',exact:true}).click();
 for(const [label,value] of [['Ledger participant ID 1','M01'],['Opening participant savings 1 (₹)','0'],['Opening participant loan 1 (₹)','0'],['Closing participant savings 1 (₹)','20'],['Closing participant loan 1 (₹)','0'],['Participant opening evidence 1','SYN ledger opening'],['Participant closing evidence 1','SYN ledger closing']])await ledgerPanel.getByLabel(label,{exact:true}).fill(value);
 await cashReview.check();
 const partyLedger=annualBank.locator('details[aria-label="Reconciled participant balances"]');
 assert.deepEqual(await partyLedger.locator('tbody tr td').allTextContents(),['M01','0.00','20.00','0.00','20.00','0.00','0.00','0.00','0.00','0.00','SYN ledger opening','SYN ledger closing']);
 await ledgerPanel.getByRole('button',{name:'Add bank classification',exact:true}).click();
 await ledgerPanel.getByLabel('Ledger bank source 1',{exact:true}).selectOption('0');
 await ledgerPanel.getByLabel('Ledger bank classification 1',{exact:true}).selectOption('non-party');
 await ledgerPanel.getByLabel('Ledger bank evidence 1',{exact:true}).fill('SYN duplicate contra');
 assert.equal(await cashReview.isChecked(),false);
 await cashReview.check();
 assert.match(await annualBank.getByRole('alert').textContent(),/PARTY_BANK_LINK/);
 await ledgerPanel.getByRole('button',{name:'Remove bank classification 1',exact:true}).click();
 await cashReview.check();
 await ledgerPanel.getByLabel('Closing participant savings 1 (₹)',{exact:true}).fill('21');
 assert.equal(await cashReview.isChecked(),false);
 assert.equal(await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).count(),0);
 await cashReview.check();
 assert.match(await annualBank.getByRole('alert').textContent(),/PARTY_CLOSING_MISMATCH/);
 await ledgerPanel.getByLabel('Closing participant savings 1 (₹)',{exact:true}).fill('20');
 await cashReview.check();
 assert.equal(await partyLedger.count(),1);
 await partyLedger.getByLabel('Participant report',{exact:true}).selectOption('M01');
 const reportDownload=page.waitForEvent('download',{timeout:120000});
 await partyLedger.getByRole('button',{name:'Download participant ledger PDF',exact:true}).click();
 const reportFile=await reportDownload;
 assert.equal(reportFile.suggestedFilename(),'reviewed-participant-M01-2024-01.pdf');
 const participantPdf=await readFile(await reportFile.path());
 assert.equal(participantPdf.subarray(0,4).toString(),'%PDF');
 const reportPages=await page.evaluate(async base64=>{
   const pdf=await import('/pdf/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.mjs';
   const task=pdf.getDocument({data:Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,isEvalSupported:false});
   try{return (await task.promise).numPages}finally{await task.destroy()}
 },participantPdf.toString('base64'));
 assert.equal(reportPages,2);
 await partyLedger.getByRole('button',{name:'Prepare participant summary PNG',exact:true}).click();
 const reportPng=page.getByRole('button',{name:/Download reviewed-participant-M01-2024-01-summary-page-1\.png/});
 await reportPng.waitFor();
 const pngDownload=page.waitForEvent('download');await reportPng.click();
 assert.equal((await readFile(await (await pngDownload).path())).subarray(1,4).toString(),'PNG');
 await cashPanel.getByLabel('Include verified cash records in annual draft',{exact:true}).uncheck();
 assert.equal(await reportPng.count(),0);
 console.log('ACCOUNTING_PARTY_REPORT_PASS — selected participant PDF and PNG, source-bound report and review revocation');

 assert.equal(await partyLedger.count(),0);
 console.log('ACCOUNTING_PARTY_LEDGER_PASS — full-year participant opening/closing evidence, contra exclusion, closing mismatch and review revocation');


 await review.uncheck();assert.equal(await allPrint.isDisabled(),true);
 assert.equal(await bank.locator('.bank-print-page').count(),0);
 console.log('ACCOUNTING_BANK_MONTH_BATCH_PASS — exact monthly balances, four nine-column print sections and revocation');
 // A missing equal debit/credit pair is invisible in the ending balance.
 const controlsPanel=reconciled.getByTestId('bank-controls');
 const printedInput=key=>controlsPanel.locator('#printed-'+key);
 await review.check();
 assert.equal(await allPrint.isEnabled(),true);
 for(const [key,value] of Object.entries({depositPaise:'৫০.০০',withdrawalPaise:'35.00',transactionCount:'4',depositCount:'২',withdrawalCount:'2'}))await printedInput(key).fill(value);
 assert.equal(await review.isChecked(),false);
 assert.equal(await review.isDisabled(),true);
 assert.equal(await allPrint.isDisabled(),true);
 assert.equal(await controlsPanel.locator('input[aria-invalid="true"]').count(),5);
 assert.match(await controlsPanel.locator('#result-depositPaise').textContent(),/₹25.00 short/);
 await printedInput('transactionCount').fill('4.0');
 assert.match(await controlsPanel.locator('#result-transactionCount').textContent(),/Use whole digits/);
 await printedInput('transactionCount').fill('4');
 const missingMovements=[['02-02-2024','02-02-2024','','25.00 Dr','','100.00 Cr','TRAINING debit'],['02-02-2024','02-02-2024','','','25.00 Cr','125.00 Cr','TRAINING deposit']];
 for(const [i,row] of missingMovements.entries()){
   await bank.getByRole('button',{name:'Add line to page 1',exact:true}).click();
   for(const [j,value] of row.entries())await bank.getByLabel('Bank line '+(i+3)+' '+bankColumns[j],{exact:true}).fill(value);
 }
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();await reconciled.waitFor();
 assert.equal(await printedInput('depositPaise').inputValue(),'৫০.০০');
 assert.match(await controlsPanel.textContent(),/Printed figures matched 5 \/ 5/);
 const repeatedGroups=reconciled.getByRole('region',{name:'Possible repeated bank transactions'});
 assert.equal(await repeatedGroups.getByRole('button').count(),2);
 const repeatedCheck=repeatedGroups.getByRole('checkbox');
 assert.equal(await review.isDisabled(),true);
 await repeatedCheck.check();
 assert.equal(await review.isChecked(),false);
 await review.check();
 assert.equal(await allPrint.isEnabled(),true);
 await repeatedCheck.uncheck();
 assert.equal(await allPrint.isDisabled(),true);
 assert.equal(await review.isChecked(),false);
 await repeatedCheck.check();await review.check();
 await printedInput('depositCount').fill('');
 assert.equal(await review.isChecked(),false);
 assert.equal(await allPrint.isDisabled(),true);
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 assert.equal(await repeatedCheck.isChecked(),false);
 assert.equal(await review.isDisabled(),true);
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();

 // Build a synthetic raster-only PDF independently from the existing training
 // image. JPEG embedding avoids a text-layer shortcut; actual local OCR runs.
 const jpeg=Buffer.from(await page.evaluate(async data=>{
   const bmp=await createImageBitmap(new Blob([new Uint8Array(data)],{type:'image/png'}));
   const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;c.getContext('2d').drawImage(bmp,0,0);bmp.close();
   const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',0.98));return [...new Uint8Array(await b.arrayBuffer())];
 },[...bankImage]));
 function rasterPdf(images,sizes=images.map(()=>({width:1443,height:2048,pageWidth:721.5,pageHeight:1024}))){
   const kids=images.map((_,i)=>(3+i*3)+' 0 R').join(' ');
   const objs=[Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),Buffer.from('<< /Type /Pages /Count '+images.length+' /Kids ['+kids+'] >>')];
   for(const [i,image] of images.entries()){
     const {width,height,pageWidth,pageHeight}=sizes[i];
     const base=3+i*3,command='q '+pageWidth+' 0 0 '+pageHeight+' 0 0 cm /Im0 Do Q';
     objs.push(Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pageWidth+' '+pageHeight+'] /Resources << /XObject << /Im0 '+(base+2)+' 0 R >> >> /Contents '+(base+1)+' 0 R >>'),Buffer.from('<< /Length '+command.length+' >>\nstream\n'+command+'\nendstream'),Buffer.concat([Buffer.from('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n'),image,Buffer.from('\nendstream')]));
   }
   const chunks=[Buffer.from('%PDF-1.7\n')],offsets=[0];let length=chunks[0].length;
   for(const [i,obj] of objs.entries()){offsets.push(length);const b=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),obj,Buffer.from('\nendobj\n')]);chunks.push(b);length+=b.length;}
   chunks.push(Buffer.from('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+length+'\n%%EOF\n'));
   return Buffer.concat(chunks);
 }
 const pdfBytes=rasterPdf([jpeg]),pdfHash=createHash('sha256').update(pdfBytes).digest('hex');
 const bankUpload=bank.getByLabel('Upload bank statement PDF or images',{exact:true});
 await bankUpload.setInputFiles({name:'bad.pdf',mimeType:'application/pdf',buffer:Buffer.from('not a PDF')});
 await bank.getByRole('alert').filter({hasText:'PDF_SIGNATURE'}).waitFor();
 assert.equal(await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).count(),0);
 await bankUpload.setInputFiles({name:'training-bank.pdf',mimeType:'application/pdf',buffer:pdfBytes});
 await bank.getByText('Extraction complete. Compare page order, column alignment, all fragments and both header balances.',{exact:true}).waitFor({timeout:120000});
 await bank.getByRole('img',{name:'Bank statement source page 1',exact:true}).waitFor();
 await bank.getByText('Original PDF source evidence',{exact:true}).click();
 assert.equal(await bank.getByTestId('bank-pdf-parent').textContent(),pdfHash);
 assert.match(await bank.getByTestId('bank-pdf-page-1').textContent(),/PDF page 1\/1 · [a-f0-9]{64} · 1443 × 2048/);
 assert.ok(await bank.getByLabel('Bank line 1 Ledger date',{exact:true}).count(),'PDF-derived image must undergo OCR');
 assert.ok(requested.has('/pdf/pdf.mjs')&&requested.has('/pdf/pdf.worker.mjs'));
 while(await bank.getByRole('button',{name:'Remove line 1',exact:true}).count())await bank.getByRole('button',{name:'Remove line 1',exact:true}).click();
 for(const [i,row] of bankTruth.entries()){
   await bank.getByRole('button',{name:'Add line to page 1',exact:true}).click();
   for(const [j,value] of row.entries())await bank.getByLabel('Bank line '+(i+1)+' '+bankColumns[j],{exact:true}).fill(value);
 }
 await bank.getByLabel('Opening bank balance (printed Cr amount)',{exact:true}).fill('100.00 Cr');
 await bank.getByLabel('Closing bank balance (printed Cr amount)',{exact:true}).fill('115.00 Cr');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();await reconciled.waitFor();
 assert.deepEqual(await controlsPanel.locator('input').evaluateAll(fields=>fields.map(field=>field.value)),['','','','','']);
 console.log('ACCOUNTING_BANK_CONTROLS_PASS — gross totals, counts, balanced omissions, repeated row review, edit invalidation and replacement reset');
 assert.equal(await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).isDisabled(),true);
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 const pdfDownload=page.waitForEvent('download');await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).click();
 const pdfCsv=await readFile(await (await pdfDownload).path(),'utf8');
 assert.ok(pdfCsv.includes('Parent PDF SHA-256: '+pdfHash)&&pdfCsv.includes('PDF page 1/1 | Raster PNG SHA-256:')&&pdfCsv.includes('TRAINING cheque'));
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 console.log('ACCOUNTING_FINACLE_PDF_INPUT_PASS — original PDF and raster lineage, actual local OCR, reconciliation and reviewed CSV');
 // Independent vector PDF fixture, positioned cells rather than a canvas
 // image. Do not use PDF text generated from the application itself.
 function digitalBankPdf(bad=false,year=false){
   const cells=year?[
     [40,966,'SHG / VO     |     TRAINING STATEMENT     /     SYNTHETIC DATA'],
     [70,930,'Opening balance: 100.00 Cr'],[70,880,'Closing balance: 172.00 Cr'],
     [70,850,'Statement period: 01-04-2024 to 31-03-2025'],
     [70,825,'Total deposits: 120.00 Cr'],[70,800,'Total withdrawals: 48.00 Dr'],[70,775,'Transaction count: 24'],
     ...['Ledger date','Value date','Instrument','Withdrawal','Deposit','Balance','Narrative'].map((t,i)=>[[40,180,320,430,560,690,820][i],750,t]),
     ...Array.from({length:24},(_,n)=>{
       const k=Math.floor(n/2),payment=n%2===1;
       const date=(payment?'16':'02')+'-'+String((k+3)%12+1).padStart(2,'0')+'-'+(k<9?'2024':'2025');
       return [date,date,'TEST-'+n,payment?'4.00 Dr':'',payment?'':'10.00 Cr',(100+k*6+(payment?6:10))+'.00 Cr',(payment?'Payment ':'Receipt ')+String(k+1).padStart(2,'0')].flatMap((t,i)=>t?[[[40,180,320,430,560,690,820][i],710-n*27,t]]:[]);
     }).flat()
   ]:[
     [70,930,'Opening balance: 100.00 Cr'],[70,880,'Closing balance: 125.00 Cr'],
     [70,850,'Statement period: 01-02-2024 to 31-03-2024'],
     [70,825,'Total deposits: 50.00 Cr'],[70,800,'Total withdrawals: 25.00 Dr'],[70,775,'Transaction count: 2'],
     ...['Ledger date','Value date','Instrument','Withdrawal','Deposit','Balance','Narrative'].map((t,i)=>[[40,180,320,430,560,690,820][i],750,t]),
     ...['01-02-2024','01-02-2024','SYN-1','','50.00 Cr','150.00 Cr','Synthetic receipt'].flatMap((t,i)=>t?[[[40,180,320,430,560,690,820][i],680,t]]:[]),
     ...['02-03-2024','02-03-2024','SYN-2','25.00 Dr','',bad?'126.00 Cr':'125.00 Cr','Synthetic payment'].flatMap((t,i)=>t?[[[40,180,320,430,560,690,820][i],630,t]]:[])
   ];
   const paper=year?['0.04 0.38 0.36 rg 0 991 1000 9 re f','0.85 0.94 0.92 rg 25 739 950 34 re f',
     ...Array.from({length:12},(_,k)=>'0.95 0.97 0.98 rg 25 '+(674-k*54)+' 950 27 re f'),'0.08 0.17 0.23 rg'].join('\n')+'\n':'';
   const content=paper+cells.map(([x,y,t])=>'BT /F1 14 Tf 1 0 0 1 '+x+' '+y+' Tm ('+t+') Tj ET').join('\n');
   const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1000 1000] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>','<< /Length '+Buffer.byteLength(content)+' >>\nstream\n'+content+'\nendstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
   const chunks=[Buffer.from('%PDF-1.7\n')],offsets=[0];let size=chunks[0].length;
   for(const [i,obj] of objs.entries()){offsets.push(size);const next=Buffer.from((i+1)+' 0 obj\n'+obj+'\nendobj\n');chunks.push(next);size+=next.length;}
   chunks.push(Buffer.from('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+size+'\n%%EOF\n'));
   return Buffer.concat(chunks);
 }
 const digitalPdf=digitalBankPdf(),digitalHash=createHash('sha256').update(digitalPdf).digest('hex');
 await bankUpload.setInputFiles({name:'synthetic-positioned.pdf',mimeType:'application/pdf',buffer:digitalPdf});
 await bank.getByText('Digital PDF text extracted locally — 2 candidate transactions reconcile. OCR skipped; compare every field and all source pages before reviewing.',{exact:true}).waitFor({timeout:60000});
 assert.equal(await bank.getByLabel('Bank line 1 Ledger date',{exact:true}).inputValue(),'01-02-2024');
 assert.equal(await bank.getByLabel('Bank line 2 Narrative',{exact:true}).inputValue(),'Synthetic payment');
 assert.equal(await bank.getByLabel('Opening bank balance (printed Cr amount)',{exact:true}).inputValue(),'100.00 Cr');
 assert.equal(await bank.getByLabel('Closing bank balance (printed Cr amount)',{exact:true}).inputValue(),'125.00 Cr');
 await bank.getByText('Original PDF source evidence',{exact:true}).click();
 assert.equal(await bank.getByTestId('bank-pdf-parent').textContent(),digitalHash);
 assert.equal(await bank.getByTestId('bank-confidence').count(),0);
 await inspectSource(1).click();
 await sourceDetail.waitFor();
 assert.equal(await fieldRead.count(),0);
 assert.equal(await sourceDetail.locator('svg image').getAttribute('href'),await bank.getByRole('img',{name:'Bank statement source page 1',exact:true,includeHidden:true}).getAttribute('src'));
 await sourceDetail.getByRole('button',{name:'Close',exact:true}).click();
 console.log('ACCOUNTING_BANK_SOURCE_DETAIL_PASS — original OCR pixels, field and row view, date and narrative rereads, edit guard, keyboard return and PDF inspection');
 assert.match(await originalList.textContent(),/Synthetic receipt/);
 // A fully reconciled positioned PDF enters review without a second action.
 await reconciled.waitFor({timeout:10000});
 assert.equal(await review.isChecked(),false);
 assert.equal(await review.isDisabled(),true);
 assert.equal(await printedInput('depositPaise').inputValue(),'');
 const headerCredit=controlsPanel.getByTestId('hint-depositPaise');
 assert.match(await headerCredit.textContent(),/Page 1 · Total deposits/);
 await headerCredit.getByRole('button',{name:'Use 50.00',exact:true}).click();
 assert.equal(await printedInput('depositPaise').inputValue(),'50.00');
 await controlsPanel.getByTestId('hint-withdrawalPaise').getByRole('button',{name:'Use 25.00'}).click();
 const countHint=controlsPanel.getByTestId('hint-transactionCount');
 await countHint.getByRole('button',{name:'Dismiss figure'}).click();
 await review.check();
 await countHint.getByRole('button',{name:'Recheck figure'}).click();
 assert.equal(await review.isChecked(),false);
 assert.equal(await review.isDisabled(),true);
 await countHint.getByRole('button',{name:'Use 2',exact:true}).click();
 await review.check();
 await annualBank.getByRole('button',{name:/Use printed period 2024-02-01/}).click();
 assert.equal(await annualBank.getByLabel('Statement coverage start',{exact:true}).inputValue(),'2024-02-01');
 assert.equal(await annualBank.getByLabel('Statement coverage end',{exact:true}).inputValue(),'2024-03-31');
 const confirmPrinted=annualBank.getByLabel('I confirmed these dates against the complete supplied statement.',{exact:true});
 assert.equal(await confirmPrinted.isChecked(),false);
 await confirmPrinted.check();
 assert.match(await annualScope.textContent(),/Full 2 · Partial 0 · Uncovered 10/);
 await annualBank.getByRole('button',{name:/Use printed period 2024-02-01/}).click();
 assert.equal(await annualScope.count(),0);
 console.log('ACCOUNTING_BANK_HEADER_REVIEW_PASS — automatic digital review, original printed figures, dismissal, revocation, independent period confirmation');
 const orderChoice=bank.getByLabel('Statement row order',{exact:true});
 await orderChoice.selectOption('newest-first');
 assert.equal(await reconciled.count(),0);
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 const orderHint=bank.getByRole('button',{name:/Balances reconcile in the opposite order/});
 await orderHint.waitFor();
 assert.equal(await orderChoice.inputValue(),'newest-first');
 await closingHeader.fill('126.00 Cr');
 assert.equal(await orderHint.count(),0);
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 assert.equal(await orderHint.count(),0);
 await closingHeader.fill('125.00 Cr');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 await orderHint.click();
 await reconciled.waitFor();
 assert.equal(await orderChoice.inputValue(),'oldest-first');
 assert.equal(await printedInput('transactionCount').inputValue(),'2');
 assert.equal(await review.isChecked(),false);
 assert.equal(await orderHint.count(),0);
 console.log('ACCOUNTING_BANK_ORDER_ASSIST_PASS — fully checked alternative only, source edit invalidation and explicit correction');
 assert.equal(await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).isDisabled(),true);
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 const digitalDownload=page.waitForEvent('download');
 await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).click();
 const digitalCsv=await readFile(await (await digitalDownload).path(),'utf8');
 assert.ok(digitalCsv.includes('Synthetic receipt')&&digitalCsv.includes(digitalHash));
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 await bankUpload.setInputFiles({name:'synthetic-corrupt-text.pdf',mimeType:'application/pdf',buffer:digitalBankPdf(true)});
 await bank.getByText('Extraction complete. Compare page order, column alignment, all fragments and both header balances.',{exact:true}).waitFor({timeout:120000});
 assert.equal(await bank.getByText('Recognition: Local OCR',{exact:true}).count(),1);
 assert.equal(await reconciled.count(),0);
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 console.log('ACCOUNTING_FINACLE_DIGITAL_PDF_PASS — positioned digital text, explicit source lineage, review gate and corrupt layer OCR fallback');
 // Six-page bounded bank-only PDF: independent vector fixture with one
 // transaction per page, exact running balances and unique raster evidence.
 function multiDigitalBankPdf(count,pageHeight=1200,perPage=1){
   const objs=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'],kids=[];
   for(let i=0;i<count;i++){
     const id=objs.length+1;kids.push(id+' 0 R');
     const xs=[40,180,320,430,560,690,820],date='01-0'+(i+1)+'-2024';
     const cells=[
       ...(i===0?[[70,1120,'Opening balance: 100.00 Cr'],[70,1070,'Closing balance: '+(100+count*perPage*10)+'.00 Cr']]:[]),
       ...['Ledger date','Value date','Instrument','Withdrawal','Deposit','Balance','Narrative'].map((t,j)=>[xs[j],900,t]),
       ...Array.from({length:perPage},(_,k)=>i*perPage+k+1).flatMap((n,k)=>
         [date,date,'SYN-'+n,'','10.00 Cr',(100+n*10)+'.00 Cr','Synthetic receipt '+n].flatMap((t,j)=>t?[[xs[j],760-k*26,t]]:[]))
     ];
     const content=cells.map(([x,y,t])=>'BT /F1 14 Tf 1 0 0 1 '+x+' '+y+' Tm ('+t+') Tj ET').join('\n');
     objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1000 '+pageHeight+'] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+Buffer.byteLength(content)+' >>\nstream\n'+content+'\nendstream');
   }
   objs[1]='<< /Type /Pages /Count '+count+' /Kids ['+kids.join(' ')+'] >>';
   const chunks=[Buffer.from('%PDF-1.7\n')],offsets=[0];let size=chunks[0].length;
   for(const [i,obj] of objs.entries()){offsets.push(size);const next=Buffer.from((i+1)+' 0 obj\n'+obj+'\nendobj\n');chunks.push(next);size+=next.length;}
   chunks.push(Buffer.from('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+size+'\n%%EOF\n'));
   return Buffer.concat(chunks);
 }
 await bankUpload.setInputFiles({name:'synthetic-nine-pages.pdf',mimeType:'application/pdf',buffer:multiDigitalBankPdf(9)});
 await bank.getByRole('alert').filter({hasText:'PDF_PAGE_LIMIT'}).waitFor();
 assert.equal(await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).count(),0);
 const handoffFile=multiDigitalBankPdf(3),handoffHash=createHash('sha256').update(handoffFile).digest('hex');
 const offerTransfer=async()=>{
   await sourceDocument.selectOption('cashbook');
   await page.getByLabel('Upload ASRLM page and extract',{exact:true}).setInputFiles({name:'three-original-pages.pdf',mimeType:'application/pdf',buffer:handoffFile});
   await switchBank.waitFor();
 };
 await offerTransfer();
 await switchBank.click();
 await bank.getByText(/Digital PDF text extracted locally — 3 candidate transactions/).waitFor({timeout:90000});
 assert.equal(await bank.getByTestId('bank-pdf-parent').textContent(),handoffHash);
 assert.equal(await bank.getByRole('img',{name:/Bank statement source page/}).count(),3);
 assert.equal(await review.isChecked(),false);
 await offerTransfer();
 assert.equal(await switchBank.isDisabled(),true);
 await page.getByTestId('bank-transfer').getByRole('button',{name:'Dismiss transfer'}).click();
 assert.equal(await switchBank.count(),0);
 await sourceDocument.selectOption('bank');
 assert.equal(await bank.getByTestId('bank-pdf-parent').textContent(),handoffHash);
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 console.log('ACCOUNTING_BANK_SINGLE_SELECTION_PASS — PNG to matched scan review, original three-page PDF hash, no second upload and occupied draft protection');

 // Full April–March conversion. The reviewer accepts only labelled evidence,
 // without manually entering dates, balances, descriptions or movements.
 const yearBytes=digitalBankPdf(false,true);
 await bankUpload.setInputFiles({name:'annual-training.pdf',mimeType:'application/pdf',buffer:yearBytes});
 await bank.getByText(/Digital PDF text extracted locally — 24 candidate transactions/).waitFor({timeout:60000});
 assert.equal(await bank.getByTestId('bank-pdf-parent').textContent(),createHash('sha256').update(yearBytes).digest('hex'));
 for(const [key,value] of [['depositPaise','120.00'],['withdrawalPaise','48.00'],['transactionCount','24']]){
   await controlsPanel.getByTestId('hint-'+key).getByRole('button',{name:'Use '+value,exact:true}).click();
 }
 await review.check();
 await annualBank.getByRole('button',{name:/Use printed period 2024-04-01.*Set reporting year start 2024-04/}).click();
 assert.equal(await annualBank.getByLabel('Reporting year start (YYYY-01 or YYYY-04)',{exact:true}).inputValue(),'2024-04');
 assert.equal(await confirmPrinted.isChecked(),false);
 assert.equal(await annualScope.count(),0);
 await confirmPrinted.check();
 assert.match(await annualScope.textContent(),/Full 12 · Partial 0 · Uncovered 0.*24 \(Cr ₹120.00, Dr ₹48.00\)/);
 const sheetIndex=annualBank.getByTestId('annual-sheet-range');
 for(let k=0;k<12;k++){
   const month=new Date(Date.UTC(2024,3+k,1)).toISOString().slice(0,7);
   await monthPicker.selectOption(month);
   assert.equal(await sheetIndex.textContent(),month+' · Annual PDF · register sheets '+(k*2+1)+'–'+(k*2+2)+' / 24');
   const suffix=String(k+1).padStart(2,'0');
   assert.ok((await previewTables.first().textContent()).includes('Receipt '+suffix));
   assert.ok((await previewTables.last().textContent()).includes('Payment '+suffix));
   const weeks=weeklyPanel.locator('li');
   assert.equal(await weeks.count(),k===10?4:5);
   assert.ok((await weeks.first().textContent()).includes('₹'+(100+6*k)+'.00 + ₹10.00 − ₹0.00 → ₹'+(110+6*k)+'.00'));
   assert.ok((await weeks.nth(2).textContent()).includes('₹'+(110+6*k)+'.00 + ₹0.00 − ₹4.00 → ₹'+(106+6*k)+'.00'));
 }
 await sidePicker.selectOption('payment');
 assert.match(await sheetIndex.textContent(),/12 \/ 12$/);
 await sidePicker.selectOption('both');
 await page.getByLabel('Field language').selectOption('as');
 await numeralPicker.selectOption('as');
 assert.match(await sheetIndex.textContent(),/২৩–২৪ \/ ২৪$/);
 const annualOutput=page.waitForEvent('download',{timeout:120000});
 await annualBank.getByRole('button',{name:'Download annual draft PDF',exact:true}).click();
 const yearFile=await annualOutput;
 assert.equal(yearFile.suggestedFilename(),'bank-derived-annual-2024-04-draft.pdf');
 const yearDraft=await readFile(await yearFile.path()),yearPages=await inspectRegisterPdf(yearDraft);
 assert.equal(yearPages.length,24);
 assert.ok(yearPages.every(p=>p.hasImage&&p.blue>20&&Math.abs(p.width-595.28)<3&&Math.abs(p.height-841.89)<3));
 console.log('ACCOUNTING_PDF_NUMBERING_PASS — verified printed numbers on reopened monthly, single-side, summary and 24-page annual downloads');
 // Only this fixed, in-process synthetic fixture and its inspected download.
 // Use exclusive files in the temporary git archive, outside the static app.
 if(process.env.ACCOUNTING_CANDIDATE_EVIDENCE_DIR){
   const samples={};
   for(const [name,data] of [['Training-bank-statement.pdf',yearBytes],['Training-Assamese-cash-book.pdf',yearDraft]]){
     assert.ok(data.length<=32*1024*1024&&data.subarray(0,5).toString()==='%PDF-');
     await writeFile(name,data,{flag:'wx',mode:0o600});
     samples[name]=createHash('sha256').update(data).digest('hex');
   }
   console.log('ACCOUNTING_SYNTHETIC_PAIR_PASS '+JSON.stringify(samples));
 }
 await page.getByLabel('Field language').selectOption('en');
 await confirmPrinted.uncheck();
 assert.equal(await sheetIndex.count(),0);
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 console.log('ACCOUNTING_BANK_PRINTED_YEAR_PASS — one April–March PDF, 24 movements, 12 monthly pairs, weekly carry, 24 Assamese A4 pages with blue entries');

 // Linux CI-only sampled Chromium process RSS, not a true peak or unique
 // physical memory. CDP identifies this browser's process set; RSS can
 // double-count shared pages. A process disappearing mid-sample is skipped.
 async function observeChromiumRss(action){
   let session=null,first=null,last=null,max=null,samples=0,skipped=0,done=false,reason=null;
   const sample=async()=>{
     if(!session)return;
     try{
       const {processInfo}=await session.send('SystemInfo.getProcessInfo');
       const ids=[...new Set(processInfo.map(p=>p.id))];
       if(!ids.length||ids.length>100||ids.some(id=>!Number.isSafeInteger(id)||id<=0))throw Error('PROCESS_SET');
       const values=await Promise.all(ids.map(async id=>{
         const status=await readFile('/proc/'+id+'/status','utf8');
         const match=/^VmRSS:\s+(\d+)\s+kB$/m.exec(status);
         if(!match)throw Error('RSS_UNAVAILABLE');
         return Number(match[1])*1024;
       }));
       const total=values.reduce((n,v)=>n+v,0);
       if(!Number.isSafeInteger(total)||total<=0)throw Error('RSS_VALUE');
       if(first===null)first=total;
       last=total;max=max===null?total:Math.max(max,total);samples++;
     }catch{skipped++;}
   };
   try{if(process.platform==='linux')session=await browser.newBrowserCDPSession();else reason='LINUX_PROC_REQUIRED';}
   catch{reason='CDP_UNAVAILABLE';}
   await sample();
   const loop=session?(async()=>{while(!done){await new Promise(ok=>setTimeout(ok,250));if(!done)await sample()}})():Promise.resolve();
   try{await action();}
   finally{done=true;await loop;await sample();if(session)await session.detach();}
   return {status:samples>=2?'sampled':'unavailable',scope:'sum-of-reported-chromium-process-rss',intervalMs:250,samples,skipped,firstRssBytes:first,lastRssBytes:last,maxSampledRssBytes:max,reason:samples>=2?null:reason??'INSUFFICIENT_COMPLETE_SAMPLES'};
 }
 const readPdfTiming=async()=>{
   const details=bank.getByText('Local PDF processing diagnostics',{exact:true});await details.click();
   const timing=JSON.parse(await bank.getByTestId('bank-pdf-timing').textContent());await details.click();return timing;
 };
 const sixPdf=multiDigitalBankPdf(6),sixHash=createHash('sha256').update(sixPdf).digest('hex');
 const sixMemory=await observeChromiumRss(async()=>{
 await bankUpload.setInputFiles({name:'synthetic-six-pages.pdf',mimeType:'application/pdf',buffer:sixPdf});
 await bank.getByText('Digital PDF text extracted locally — 6 candidate transactions reconcile. OCR skipped; compare every field and all source pages before reviewing.',{exact:true}).waitFor({timeout:90000});
 });
 const sixTiming=await readPdfTiming();assert.equal(sixTiming.inputBytes,sixPdf.length);
 await bank.getByText('Original PDF source evidence',{exact:true}).click();
 assert.equal(await bank.getByTestId('bank-pdf-parent').textContent(),sixHash);
 const sixRasterHashes=[];
 for(let i=1;i<=6;i++){
   const evidence=await bank.getByTestId('bank-pdf-page-'+i).textContent();
   assert.match(evidence,new RegExp('PDF page '+i+'/6 · [a-f0-9]{64}'));
   sixRasterHashes.push(evidence.match(/[a-f0-9]{64}/)[0]);
   await bank.getByRole('img',{name:'Bank statement source page '+i,exact:true}).waitFor();
 }
 assert.equal(new Set(sixRasterHashes).size,6);
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();await reconciled.waitFor();
 assert.equal(await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).isDisabled(),true);
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 const sixDownload=page.waitForEvent('download');
 await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).click();
 const sixCsv=await readFile(await (await sixDownload).path(),'utf8');
 assert.ok(sixCsv.includes(sixHash)&&sixRasterHashes.every(h=>sixCsv.includes(h))&&sixCsv.includes('Synthetic receipt 1'));
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 const threeScans=[];
 for(let i=0;i<3;i++)threeScans.push(Buffer.from(await page.evaluate(async index=>{
   const c=document.createElement('canvas');c.width=1443;c.height=2048;const ctx=c.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#000';ctx.font='34px Arial';
   ctx.fillText('SYNTHETIC BANK PAGE '+(index+1),70,270);
   ctx.fillText('Opening Balance',70,390);ctx.fillText('100.00 Cr',415,390);
   ctx.fillText('01-0'+(index+1)+'-2024',40,960);ctx.fillText('01-0'+(index+1)+'-2024',258,960);
   ctx.fillText('10.00 Cr',660,960);ctx.fillText((110+index*10)+'.00 Cr',835,960);ctx.fillText('TRAINING receipt '+(index+1),1000,960);
   return [...new Uint8Array(await (await new Promise(ok=>c.toBlob(ok,'image/jpeg',.95))).arrayBuffer())];
 },i)));
 const threePdf=rasterPdf(threeScans);
 // Click the real cancel control as the second page starts. A page render
 // may finish before Playwright can perform a round trip to the browser.
 for(const stage of ['pdf','scan']){
   await page.evaluate(stage=>{
     const watcher=new MutationObserver(()=>{
       const panel=document.querySelector('[data-testid="bank-progress"][data-stage="'+stage+'"][data-page="2"]');
       if(panel&&panel.textContent.includes('2 / 3')){
         watcher.disconnect();
         panel.querySelector('button').click();
       }
     });
     watcher.observe(document.body,{subtree:true,attributes:true,childList:true,characterData:true});
   },stage);
   await bankUpload.setInputFiles({name:'cancel-'+stage+'.pdf',mimeType:'application/pdf',buffer:threePdf});
   await bank.getByText('Extraction cancelled. Partial pages cleared.',{exact:true}).waitFor({timeout:90000});
   await page.waitForFunction(()=>!document.querySelector('#bank-upload-input').disabled);
   assert.equal(await bank.getByTestId('bank-progress').count(),0);
   assert.equal(await bank.getByRole('img',{name:/Bank statement source page/}).count(),0);
   assert.equal(await bank.getByTestId('source-editor').count(),0);
   assert.equal(await reconciled.count(),0);
 }
 const scanMemory=await observeChromiumRss(async()=>{
 await bankUpload.setInputFiles({name:'synthetic-three-scans.pdf',mimeType:'application/pdf',buffer:threePdf});
 await bank.getByText('Extraction complete. Compare page order, column alignment, all fragments and both header balances.',{exact:true}).waitFor({timeout:180000});
 });
 const threeTiming=await readPdfTiming();assert.equal(threeTiming.inputBytes,threePdf.length);
 assert.equal(await bank.getByText('Recognition: Local OCR',{exact:true}).count(),3);
 assert.equal(await bankUpload.isDisabled(),true);
 for(let i=1;i<=3;i++)await bank.getByRole('img',{name:'Bank statement source page '+i,exact:true}).waitFor();
 console.log('ACCOUNTING_BANK_CANCEL_PASS — field retry preserved, PDF and OCR batch cancelled on page 2, no partial rows, clean three-page restart');
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 assert.equal(await bankUpload.isEnabled(),true);
 assert.equal(await bank.getByTestId('bank-pdf-timing').count(),0);
 console.log('ACCOUNTING_PDF_STAGE_TIMING '+JSON.stringify({sixDigital:sixTiming,threeScanned:threeTiming,publicationAuthorized:false}));
 const overBudget=multiDigitalBankPdf(8);
 await bankUpload.setInputFiles({name:'synthetic-eight-overbudget.pdf',mimeType:'application/pdf',buffer:overBudget});
 await bank.getByRole('alert').filter({hasText:'PDF_BATCH_RASTER_LIMIT'}).waitFor({timeout:90000});
 assert.equal(await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).count(),0);
 const eightPdf=multiDigitalBankPdf(8,1500),eightHash=createHash('sha256').update(eightPdf).digest('hex');
 await bankUpload.setInputFiles({name:'synthetic-eight-pages.pdf',mimeType:'application/pdf',buffer:eightPdf});
 await bank.getByText('Digital PDF text extracted locally — 8 candidate transactions reconcile. OCR skipped; compare every field and all source pages before reviewing.',{exact:true}).waitFor({timeout:90000});
 const eightTiming=await readPdfTiming();assert.equal(eightTiming.pages.length,8);assert.equal(eightTiming.inputBytes,eightPdf.length);
 await bank.getByText('Original PDF source evidence',{exact:true}).click();
 assert.equal(await bank.getByTestId('bank-pdf-parent').textContent(),eightHash);
 const eightRasterHashes=[];
 for(let i=1;i<=8;i++){
   const evidence=await bank.getByTestId('bank-pdf-page-'+i).textContent();
   assert.match(evidence,new RegExp('PDF page '+i+'/8 · [a-f0-9]{64}'));
   eightRasterHashes.push(evidence.match(/[a-f0-9]{64}/)[0]);
   await bank.getByRole('img',{name:'Bank statement source page '+i,exact:true}).waitFor();
 }
 assert.equal(new Set(eightRasterHashes).size,8);
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();await reconciled.waitFor();
 assert.equal(await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).isDisabled(),true);
 await reconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 // The bank draft CSV is scoped to the selected activity month, not the whole statement.
 // Verify every month independently, preserving the full parent/raster lineage in each export.
 assert.equal(await reconciled.getByLabel('Organisation name (optional)',{exact:true}).inputValue(),'','new bank source must not retain the previous organisation');
 const eightMonthPicker=reconciled.getByRole('combobox',{name:'Activity month',exact:true});
 await eightMonthPicker.waitFor();
 assert.equal(await eightMonthPicker.isEnabled(),true);
 assert.deepEqual(await eightMonthPicker.locator('option').evaluateAll(options=>options.map(option=>option.value)),Array.from({length:8},(_,i)=>'2024-0'+(i+1)));
 for(let i=1;i<=8;i++){
   await eightMonthPicker.selectOption('2024-0'+i);
   const eightDownload=page.waitForEvent('download');
   await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).click();
   const downloaded=await eightDownload;
   assert.equal(downloaded.suggestedFilename(),'training-bank-draft-2024-0'+i+'.csv');
   const eightCsv=await readFile(await downloaded.path(),'utf8');
   assert.ok(eightCsv.includes(eightHash),'missing parent PDF digest in month '+i);
   for(const [index,hash] of eightRasterHashes.entries())assert.ok(eightCsv.includes(hash),'missing source page '+(index+1)+' digest in month '+i);
   for(let j=1;j<=8;j++)assert.equal(eightCsv.includes('Synthetic receipt '+j),j===i,'unexpected monthly narrative membership: month '+i+', receipt '+j);
 }
 // Eight-page PDF + reviewed opening/closing cash evidence previously exceeded the
 // renderer's 12-note cap. Keep the full lineage and boundary evidence.
 const eightAnnual=reconciled.getByRole('region',{name:'Annual bank-only cash-book draft',exact:true});
 await eightAnnual.getByLabel('Reporting year start (YYYY-01 or YYYY-04)',{exact:true}).fill('2024-01');
 await eightAnnual.getByLabel('Statement coverage start',{exact:true}).fill('2024-01-01');
 await eightAnnual.getByLabel('Statement coverage end',{exact:true}).fill('2024-12-31');
 await eightAnnual.getByLabel('I confirmed these dates against the complete supplied statement.',{exact:true}).check();
 const eightCash=eightAnnual.locator('details[aria-label="Verified cash supplements"]');
 await eightCash.locator('summary').click();
 await eightCash.getByLabel('Include verified cash records in annual draft',{exact:true}).check();
 await eightCash.getByLabel('Verified opening cash (₹)',{exact:true}).fill('100');
 await eightCash.getByLabel('Opening cash evidence',{exact:true}).fill('SYN eight page opening');
 await eightCash.getByLabel('Verified closing cash (₹)',{exact:true}).fill('100');
 await eightCash.getByLabel('Closing cash evidence',{exact:true}).fill('SYN eight page closing');
 const eightCashReview=eightCash.getByLabel('I verified the opening and closing cash, every cash record, transfer purpose and full-year cash coverage.',{exact:true});
 await eightCashReview.check();
 const eightAnnualMonth=eightAnnual.getByRole('combobox',{name:'Annual preview month',exact:true});
 await eightAnnualMonth.waitFor();
 assert.match(await eightAnnual.textContent(),/24 register pages/);
 await page.evaluate(()=>{window.__eightOriginalPrint=window.print;window.print=()=>{window.__eightPrint=Array.from(document.querySelectorAll('.annual-bank-page')).map(el=>el.textContent)};});
 await eightAnnual.getByRole('button',{name:'Print annual draft / Save as PDF',exact:true}).click();
 const eightPrint=await page.evaluate(()=>{const v=window.__eightPrint;window.print=window.__eightOriginalPrint;delete window.__eightOriginalPrint;delete window.__eightPrint;return v;});
 assert.equal(eightPrint.length,24);
 assert.ok(eightPrint.every(t=>t.includes(eightHash)&&eightRasterHashes.every(h=>t.includes(h))));
 assert.ok(eightPrint.slice(0,2).every(t=>t.includes('Opening cash evidence: SYN eight page opening')));
 assert.ok(eightPrint.slice(-2).every(t=>t.includes('Closing cash evidence: SYN eight page closing')));
 assert.ok(eightPrint.slice(2,-2).every(t=>!t.includes('SYN eight page opening')&&!t.includes('SYN eight page closing')));
 const eightBoundaryCounts=[];
 for(const month of ['2024-01','2024-12']){
   await eightAnnualMonth.selectOption(month);
   const download=page.waitForEvent('download',{timeout:120000});
   await eightAnnual.getByRole('button',{name:'Download selected month PDF',exact:true}).click();
   const file=await download;
   assert.equal(file.suggestedFilename(),'cash-supplemented-'+month+'-draft.pdf');
   const bytes=await readFile(await file.path());
   assert.equal(bytes.subarray(0,4).toString(),'%PDF');
   const pages=await page.evaluate(async base64=>{
     const data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
     const pdf=await import('/pdf/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.mjs';
     const task=pdf.getDocument({data,disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,isEvalSupported:false});
     try{const doc=await task.promise,dimensions=[];for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i),v=p.getViewport({scale:1});dimensions.push([v.width,v.height]);p.cleanup();}return dimensions;}
     finally{await task.destroy();}
   },bytes.toString('base64'));
   assert.ok(pages.length>=2&&pages.length<=40&&pages.every(([w,h])=>Math.abs(w-595.28)<3&&Math.abs(h-841.89)<3));
   assert.equal(pages.length,2,'ordinary eight-page fixture must retain a single A4 sheet per side');
   eightBoundaryCounts.push(pages.length);
 }
 await eightCashReview.uncheck();
 assert.equal(await eightAnnual.getByRole('button',{name:'Download selected month PDF',exact:true}).count(),0);
 // Simulate a dropped final page and a correspondingly misread closing
 // balance. Arithmetic alone must not let this draft through final review.
 await bank.getByRole('button',{name:'Remove line 8',exact:true}).click();
 await bank.getByLabel('Closing bank balance (printed Cr amount)',{exact:true}).fill('170.00 Cr');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 const pageGap=reconciled.getByRole('region',{name:'Source pages without transactions'});
 await pageGap.waitFor();
 assert.match(await pageGap.textContent(),/page\(s\) 8\./);
 assert.equal(await review.isDisabled(),true);
 assert.equal(await reconciled.getByRole('button',{name:'Download monthly bank draft PDF',exact:true}).isDisabled(),true);
 await pageGap.getByRole('checkbox').check();
 assert.equal(await review.isEnabled(),true);
 assert.equal(await review.isChecked(),false);
 await review.check();
 await pageGap.getByRole('checkbox').uncheck();
 assert.equal(await review.isChecked(),false);
 assert.equal(await review.isDisabled(),true);
 assert.equal(await reconciled.getByRole('button',{name:'Download monthly bank draft PDF',exact:true}).isDisabled(),true);
 assert.match(await bank.getByTestId('bank-initial-7').textContent(),/Synthetic receipt 8/);
 console.log('ACCOUNTING_BANK_OBSERVATIONS_PASS — OCR scores, immutable observations, restore, PDF abstention and page-gap review revocation');
 console.log('ACCOUNTING_EIGHT_CASH_EXPORT_PASS '+JSON.stringify({sourcePages:8,registerPages:eightPrint.length,boundaryPdfPages:eightBoundaryCounts,fullLineageOnPrint:true,reviewRevoked:true,publicationAuthorized:false}));
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 console.log('ACCOUNTING_BANK_EIGHT_PAGE_PASS '+JSON.stringify({pageCount:8,sourceSha256:eightHash,uniqueRasterHashes:eightRasterHashes.length,totalPixels:eightTiming.pages.reduce((n,p)=>n+p.pixels,0),totalPngBytes:eightTiming.pages.reduce((n,p)=>n+p.pngBytes,0),overBudgetRejected:true,nineRejected:true,publicationAuthorized:false}));
 console.log('ACCOUNTING_BANK_BOUNDED_PDF_PASS — six and eight digital pages, three actual scanned OCR pages, nine-page and aggregate raster rejection, complete reviewed source hashes');
 // Force both review windows to turn a page. Search changes the view only.
 await bankUpload.setInputFiles({name:'long-statement.pdf',mimeType:'application/pdf',buffer:multiDigitalBankPdf(2,1200,26)});
 await reconciled.waitFor({timeout:60000});
 const nav=bank.getByTestId('source-navigation'),find=bank.getByTestId('bank-find');
 const sourceInputs=bank.getByTestId('source-editor').locator('input');
 const foundRows=reconciled.getByTestId('bank-find-results').locator('tbody tr');
 const sourceQuery=nav.getByLabel('Cell text',{exact:true});
 const narrativeSearch=find.getByLabel('Narrative, instrument or date',{exact:true});
 const amountSearch=find.getByLabel('Exact amount (₹)',{exact:true});
 const lastLine=bank.getByLabel('Bank line 52 Narrative',{exact:true});
 assert.equal(await sourceInputs.count(),350);
 assert.equal(await foundRows.count(),50);
 await find.getByRole('button',{name:'Next transactions'}).click();
 assert.equal(await foundRows.count(),2);
 await foundRows.last().getByRole('button',{name:'Lines 52–52'}).click();
 await lastLine.waitFor();
 assert.equal(await sourceInputs.count(),14);
 assert.equal(await lastLine.inputValue(),'Synthetic receipt 52');
 await nav.getByRole('button',{name:'Previous lines'}).click();
 assert.equal(await lastLine.count(),0);
 await sourceQuery.fill('receipt ৫২');
 await nav.getByRole('button',{name:'Next match'}).click();
 await lastLine.waitFor();
 assert.equal(await lastLine.evaluate(el=>el===document.activeElement),true);
 await amountSearch.fill('10.0');
 assert.equal(await foundRows.count(),0);
 assert.equal(await review.isDisabled(),true);
 await amountSearch.fill('১০.০০');
 await find.getByLabel('Ledger month',{exact:true}).selectOption('2024-02');
 assert.match(await find.getByTestId('bank-find-subtotal').textContent(),/26 \/ 52 · Cr ₹260.00 · Dr ₹0.00/);
 await narrativeSearch.fill('syn-৫২');
 assert.equal(await foundRows.count(),1);
 assert.equal(await particulars.getByLabel('Particulars for source transaction 52',{exact:true}).count(),1);
 await find.getByRole('button',{name:'Show all transactions'}).click();
 await review.check();
 await narrativeSearch.fill('syn-52');
 assert.equal(await review.isChecked(),true);
 await reconciled.getByLabel('Activity month',{exact:true}).selectOption('2024-02');
 const longDownload=page.waitForEvent('download');
 await reconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).click();
 const longCsv=await readFile(await (await longDownload).path(),'utf8');
 assert.ok(longCsv.includes('Synthetic receipt 27')&&longCsv.includes('Synthetic receipt 52')&&!longCsv.includes('Synthetic receipt 26'));
 await bank.getByRole('button',{name:'Remove line 52',exact:true}).click();
 assert.equal(await reconciled.count(),0);
 await nav.getByRole('button',{name:'Undo removal of line 52'}).click();
 assert.equal(await lastLine.inputValue(),'Synthetic receipt 52');
 await lastLine.fill('Edited receipt 52');
 const changes=nav.getByTestId('bank-changes'),counts=changes.getByTestId('edit-counts');
 await changes.locator('summary').click();
 await counts.waitFor();
 assert.equal(await counts.textContent(),'Edited cells 1 · Edited lines 1 · Manual lines 0');
 const changedDeposit=bank.getByLabel('Bank line 52 Deposit (Cr)',{exact:true});
 await changedDeposit.fill('10.01 Cr');
 assert.equal(await counts.textContent(),'Edited cells 2 · Edited lines 1 · Manual lines 0');
 assert.equal(await changes.getByTestId('change-date').isDisabled(),true);
 await nav.getByRole('button',{name:'Previous lines'}).click();
 await changes.getByTestId('change-amount').click();
 await changedDeposit.waitFor();
 assert.equal(await changedDeposit.evaluate(el=>el===document.activeElement),true);
 assert.equal(await reconciled.count(),0);
 await bank.getByRole('button',{name:'Restore line 52 Deposit (Cr)',exact:true}).click();
 assert.equal(await changes.getByTestId('change-amount').isDisabled(),true);
 assert.equal(await counts.textContent(),'Edited cells 1 · Edited lines 1 · Manual lines 0');
 await sourceQuery.fill('');
 await nav.getByLabel('Edited or manual cells only').check();
 await nav.getByRole('button',{name:'Previous lines'}).click();
 await nav.getByRole('button',{name:'Next match'}).click();
 await lastLine.waitFor();
 await bank.getByRole('button',{name:'Restore line 52 Narrative',exact:true}).click();
 assert.equal(await counts.textContent(),'Edited cells 0 · Edited lines 0 · Manual lines 0');
 assert.equal(await changes.getByTestId('change-other').isDisabled(),true);
 assert.equal((await changes.textContent()).includes('Synthetic receipt'),false);
 console.log('ACCOUNTING_BANK_EDIT_SUMMARY_PASS — whole-draft counts, amount focus on line 52, review revoked, restore to zero');
 await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 assert.equal(await review.isChecked(),false);
 assert.equal(await foundRows.count(),50);
 assert.equal(await narrativeSearch.inputValue(),'');
 await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 console.log('ACCOUNTING_BANK_LARGE_REVIEW_PASS — 52 entries, bounded inputs, source jumps, Assamese search, undo, restore and unchanged full-month export');
 console.log('ACCOUNTING_BROWSER_MEMORY_DIAGNOSTIC '+JSON.stringify({sixDigital:sixMemory,threeScanned:scanMemory,publicationAuthorized:false,limitations:'sampled aggregate RSS may double-count shared pages; not a true peak, device guarantee or memory optimization claim'}));



 // High-resolution scanner regression: embedded JPEG dimensions exceed the
 // normalized 8M limit, but both output pages stay bounded. No owner data.
 const scanSizes=[{width:3000,height:4200,pageWidth:721.5,pageHeight:1024},{width:3200,height:3100,pageWidth:1024,pageHeight:721.5}];
 const scanJpegs=[];
 for(const [index,size] of scanSizes.entries())scanJpegs.push(Buffer.from(await page.evaluate(async({size,index})=>{
   const c=document.createElement('canvas');c.width=size.width;c.height=size.height;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
   ctx.scale(c.width/(index?2048:1443),c.height/(index?1443:2048));ctx.fillStyle='#000';ctx.font='34px Arial';
   if(index===0){
     ctx.font='30px Arial';ctx.fillText('Opening Balance',100,350);ctx.fillText('100.00 Cr',415,350);ctx.fillText('Closing Balance',790,350);ctx.fillText('115.00 Cr',1090,350);ctx.font='34px Arial';
     ctx.fillText('20-03-2024',40,1250);ctx.fillText('20-03-2024',258,1250);ctx.fillText('10.00 Dr',490,1250);ctx.fillText('115.00 Cr',835,1250);ctx.fillText('TRAINING cheque',1000,1250);
   }else{ctx.font='22px Arial';ctx.fillText('2024',360,180);ctx.fillText('03-',470,180);ctx.fillText('25.00 Cr',930,180);ctx.fillText('125.00 Cr',1130,180);ctx.fillText('TRAINING deposit',1360,180);ctx.fillText('02-03-',360,330);ctx.fillText('02-',470,330);ctx.fillText('TRAINING CONTINUATION',1360,330);}
   return [...new Uint8Array(await (await new Promise(ok=>c.toBlob(ok,'image/jpeg',.95))).arrayBuffer())];
 },{size,index})));
 const scanPdf=rasterPdf(scanJpegs,scanSizes);
 await bankUpload.setInputFiles({name:'synthetic-high-resolution-scan.pdf',mimeType:'application/pdf',buffer:scanPdf});
 await bank.getByText('Extraction complete. Compare page order, column alignment, all fragments and both header balances.',{exact:true}).waitFor({timeout:180000});
 for(const i of [1,2]){
   const preview=bank.getByRole('img',{name:'Bank statement source page '+i,exact:true});
   const pixels=await preview.evaluate(async img=>{await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const d=ctx.getImageData(0,0,c.width,c.height).data;let dark=0;for(let j=0;j<d.length;j+=16)if(d[j]<160)dark++;return {dark,width:c.width,height:c.height};});
   assert.ok(pixels.dark>100&&pixels.width*pixels.height<=8_000_000,'scan must retain visible content within output budget');
 }
 assert.ok(await bank.locator('tbody tr').count()>0);
 const openingSpatial=bank.getByRole('button',{name:'Use suggested opening balance 100.00 Cr (page 1)',exact:true});
 const closingSpatial=bank.getByRole('button',{name:'Use suggested closing balance 115.00 Cr (page 1)',exact:true});
 await openingSpatial.waitFor();await closingSpatial.waitFor();
 assert.equal(await bank.getByLabel('Opening bank balance (printed Cr amount)',{exact:true}).inputValue(),'');
 assert.equal(await bank.getByLabel('Closing bank balance (printed Cr amount)',{exact:true}).inputValue(),'');
 await openingSpatial.click();await closingSpatial.click();
 assert.equal(await bank.getByLabel('Opening bank balance (printed Cr amount)',{exact:true}).inputValue(),'100.00 Cr');
 assert.equal(await bank.getByLabel('Closing bank balance (printed Cr amount)',{exact:true}).inputValue(),'115.00 Cr');
 console.log('ACCOUNTING_BANK_SPATIAL_HEADER_PASS — actual two-column scanned labels and explicit credit balance selection');
 const firstLayout=bank.getByText('Adjust transaction-table boundaries',{exact:true}).first();await firstLayout.click();
 const firstPanel=firstLayout.locator('..');
 await firstPanel.getByRole('button',{name:'Use scanned first-page layout'}).click();
 assert.equal(await firstPanel.getByLabel('Top',{exact:true}).inputValue(),'428');
 await firstPanel.getByRole('button',{name:'Reproject page 1'}).click();
 const secondLayout=bank.getByText('Adjust transaction-table boundaries',{exact:true}).nth(1);await secondLayout.click();
 const secondPanel=secondLayout.locator('..');
 await secondPanel.getByRole('button',{name:'Use scanned continuation layout'}).click();
 assert.equal(await secondPanel.getByLabel('Top',{exact:true}).inputValue(),'80');
 await secondPanel.getByRole('button',{name:'Reproject page 2'}).click();
 assert.ok(await bank.locator('tbody tr').count()>0);
 assert.equal(await reconciled.count(),0);await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 const sparseJpeg=Buffer.from(await page.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=1443;c.height=2048;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#000';ctx.font='24px Arial';ctx.fillText('TRAINING SCANNER FOOTER',100,2010);
   return [...new Uint8Array(await (await new Promise(ok=>c.toBlob(ok,'image/jpeg'))).arrayBuffer())];
 }));
 await bankUpload.setInputFiles({name:'synthetic-sparse.pdf',mimeType:'application/pdf',buffer:rasterPdf([sparseJpeg])});
 await bank.getByRole('alert').filter({hasText:'PDF_RASTER_SPARSE'}).waitFor();
 assert.equal(await bank.getByRole('button',{name:'Reconcile bank statement',exact:true}).count(),0);
 console.log('ACCOUNTING_HIGH_RES_SCAN_PASS — portrait and landscape large embedded JPEGs, bounded visible output, sparse scan refused');
 // Independently known financial fields, not a reviewed transcription.
 // Compare the actual app OCR on the same table under deterministic scan
 // degradation. No correction, source approval or financial posting here.
 const bankReference=[
   {ledgerDate:'2024-03-20',valueDate:'2024-03-20',instrument:null,narrative:'TRAINING cheque',withdrawalPaise:1000,depositPaise:0,balancePaise:11500,sourcePageStart:1,sourcePageEnd:1},
   {ledgerDate:'2024-03-02',valueDate:'2024-03-02',instrument:null,narrative:'TRAINING deposit',withdrawalPaise:0,depositPaise:2500,balancePaise:12500,sourcePageStart:1,sourcePageEnd:1}
 ];
 const bankFixtureHash=createHash('sha256').update(bankImage).digest('hex');
 const bankBenchmark=[],tiltBenchmark=[],preprocessBenchmark=[],deskewBenchmark=[];
 for(const variant of ['original','low-contrast-jpeg','tilted-noisy-jpeg','uneven-light-jpeg']){
   const original=variant==='original',shadow=variant==='uneven-light-jpeg';
   const bytes=original?bankImage:Buffer.from(await page.evaluate(async({source,variant})=>{
     const image=await createImageBitmap(new Blob([new Uint8Array(source)],{type:'image/png'}));
     const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
     const ctx=c.getContext('2d',{willReadFrequently:true});
     try{
       ctx.fillStyle='#eee';ctx.fillRect(0,0,c.width,c.height);
       ctx.save();ctx.translate(c.width/2,c.height/2);
       if(variant==='tilted-noisy-jpeg')ctx.rotate(1.2*Math.PI/180);
       ctx.filter=variant==='low-contrast-jpeg'?'contrast(0.55) brightness(1.10)':'blur(0.45px)';
       ctx.drawImage(image,-c.width/2,-c.height/2);ctx.restore();
       if(variant==='uneven-light-jpeg'){
         // A smooth falloff over the dates and first money column.
         const shade=ctx.createLinearGradient(0,0,c.width,0);
         shade.addColorStop(0,'rgba(0,0,0,.60)');shade.addColorStop(1,'rgba(0,0,0,0)');
         ctx.fillStyle=shade;ctx.fillRect(0,0,c.width,c.height);
       }
       if(variant==='tilted-noisy-jpeg'){
         const pixels=ctx.getImageData(0,0,c.width,c.height);let seed=12345;
         for(let i=0;i<pixels.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;if(seed%997===0){const n=seed&256?50:240;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=n}}
         ctx.putImageData(pixels,0,0);
       }
       const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',variant==='low-contrast-jpeg'?0.55:0.72));
       return [...new Uint8Array(await blob.arrayBuffer())];
     }finally{image.close();c.width=c.height=0;}
   },{source:[...bankImage],variant}));
   const sourceSha256=createHash('sha256').update(bytes).digest('hex'),started=performance.now();
   await bankUpload.setInputFiles({name:'synthetic-benchmark-'+variant+(original?'.png':'.jpg'),mimeType:original?'image/png':'image/jpeg',buffer:bytes});
   await bank.getByText('Extraction complete. Compare page order, column alignment, all fragments and both header balances.',{exact:true}).waitFor({timeout:120000});
   const elapsedMs=Math.round(performance.now()-started);
   assert.equal(await reconciled.count(),0);
   const fragmentCount=await bank.getByLabel(/^Bank line \d+ Ledger date$/).count();
   assert.ok(fragmentCount<=100,'bounded independent synthetic benchmark');
   const fragments=[];
   for(let i=1;i<=fragmentCount;i++){
     const cells=[];for(const col of bankColumns)cells.push(await bank.getByLabel('Bank line '+i+' '+col,{exact:true}).inputValue());
     fragments.push({page:1,cells});
   }
   let rows=null,assemblyError=null,reconcilesWithReferenceBalances=false;
   try{rows=assembleFinacleLineReview(fragments,1).rows}catch(e){assemblyError=String(e.message).slice(0,120)}
   if(rows)try{projectFinacleBankDraft({sourceSha256,pageCount:1,order:'newest-first',openingBankPaise:10000,closingBankPaise:11500,rows});reconcilesWithReferenceBalances=true}catch{}
   // Positional exact-match metrics: reordered, missing or extra rows
   // cannot artificially increase accuracy. No digit repair or fuzzy match.
   const fields=['ledgerDate','valueDate','instrument','narrative','withdrawalPaise','depositPaise','balancePaise'];
   const numeric=['withdrawalPaise','depositPaise','balancePaise'];
   const comparedRows=Math.max(bankReference.length,rows?.length??0);
   let exactFields=0,exactNumeric=0,exactRows=0;
   for(let i=0;i<comparedRows;i++){
     const expected=bankReference[i],actual=rows?.[i];
     if(!expected||!actual)continue;
     let exact=0;for(const field of fields)if(expected[field]===actual[field]){exact++;if(numeric.includes(field))exactNumeric++}
     exactFields+=exact;if(exact===fields.length)exactRows++;
   }
   const result={variant,sourceSha256,referenceSha256:bankFixtureHash,elapsedMs,fragmentCount,assembledRows:rows?.length??null,assemblyError,exactFields,comparedFields:comparedRows*fields.length,exactNumeric,comparedNumeric:comparedRows*numeric.length,exactRows,comparedRows,reconcilesWithReferenceBalances,reviewAuthorized:false};
   assert.ok(exactFields<=result.comparedFields&&exactNumeric<=result.comparedNumeric&&exactRows<=comparedRows);
   bankBenchmark.push(result);
   // Explicit known synthetic angle, not estimated from the expected amounts.
   // Keep the original measured scores; never turn the trial into review.
   if(variant==='tilted-noisy-jpeg'){
     const adjust=bank.getByText('Adjust transaction-table boundaries',{exact:true});
     await adjust.click();
     const panel=adjust.locator('..'),angle=panel.getByLabel('Row tilt (degrees)',{exact:true});
     await angle.fill('1.2');
     await panel.getByRole('button',{name:'Reproject page 1',exact:true}).click();
     assert.equal(await reconciled.count(),0);
     const n=await bank.getByLabel(/^Bank line \d+ Ledger date$/).count(),trial=[];
     assert.ok(n<=100);
     for(let i=1;i<=n;i++){
       const cells=[];for(const col of bankColumns)cells.push(await bank.getByLabel('Bank line '+i+' '+col,{exact:true}).inputValue());
       trial.push({page:1,cells});
     }
     let trialRows=null,trialError=null,trialReconciles=false;
     try{trialRows=assembleFinacleLineReview(trial,1).rows}catch(e){trialError=String(e.message).slice(0,120)}
     if(trialRows)try{projectFinacleBankDraft({sourceSha256,pageCount:1,order:'newest-first',openingBankPaise:10000,closingBankPaise:11500,rows:trialRows});trialReconciles=true}catch{}
     let exact=0,exactAmounts=0;
     const compared=Math.max(bankReference.length,trialRows?.length??0);
     for(let i=0;i<compared;i++)if(bankReference[i]&&trialRows?.[i])for(const field of fields)if(bankReference[i][field]===trialRows[i][field]){exact++;if(numeric.includes(field))exactAmounts++}
     tiltBenchmark.push({variant,sourceSha256,angleDegrees:1.2,baselineExactFields:result.exactFields,exactFields:exact,comparedFields:compared*7,exactNumeric:exactAmounts,comparedNumeric:compared*3,assembledRows:trialRows?.length??null,assemblyError:trialError,reconciles:trialReconciles,reviewAuthorized:false});
     // Returning to zero reproduces the raw initial projection.
     await angle.fill('0');
     await panel.getByRole('button',{name:'Reproject page 1',exact:true}).click();
     assert.equal(await bank.getByLabel(/^Bank line \d+ Ledger date$/).count(),fragments.length);
     for(let i=0;i<fragments.length;i++)for(const [j,col] of bankColumns.entries())assert.equal(await bank.getByLabel('Bank line '+(i+1)+' '+col,{exact:true}).inputValue(),fragments[i].cells[j]);
   }
   if(!original){
     const preview=bank.getByRole('img',{name:'Bank statement source page 1',exact:true}),originalUrl=await preview.getAttribute('src');
     const panel=bank.locator('details[aria-label="Optional local OCR preprocessing"]');
     await panel.locator('summary').click();
     await panel.getByRole('button',{name:'Estimate page tilt',exact:true}).click();
     await bank.getByText('Page angle checked. Source and fields unchanged.',{exact:true}).waitFor();
     const measured=await panel.getByTestId('bank-tilt').count()?Number((await panel.getByTestId('bank-tilt').textContent()).replace('°','')):null;
     assert.equal(await preview.getAttribute('src'),originalUrl);
     if(shadow)assert.ok(measured===null||Math.abs(measured)<=.2);
     else if(variant==='low-contrast-jpeg')assert.equal(measured,null);
     else assert.ok(measured!==null&&Math.abs(measured-1.2)<=.11,'observed signed page tilt '+measured);
     for(const mode of shadow?['shadow']:variant==='low-contrast-jpeg'?['contrast']:['median-contrast','deskew-contrast','estimated']){
     if(mode==='deskew-contrast')await bank.getByLabel('Row tilt (degrees)',{exact:true}).fill('1.2');
     const workingField=bank.getByLabel('Bank line 1 Narrative',{exact:true});
     if(mode==='estimated')await workingField.fill('Manual test change');
     const startedRetry=performance.now();
     await panel.getByRole('button',{name:shadow?'Retry OCR with shadow correction':mode==='contrast'?'Retry contrast OCR':mode==='median-contrast'?'Retry noise and contrast OCR':mode==='estimated'?'Retry OCR with estimated tilt':'Retry deskew and contrast OCR',exact:true}).click();
     await bank.getByText('OCR retry complete. Compare every candidate field against the unchanged source.',{exact:true}).waitFor({timeout:120000});
     const elapsedRetryMs=Math.round(performance.now()-startedRetry);
     assert.equal(await preview.getAttribute('src'),originalUrl);
     assert.equal(await reconciled.count(),0);
     const retryDigest=(await panel.getByTestId('bank-retry-digest').textContent()).match(/[a-f0-9]{64}/)?.[0];
     assert.match(retryDigest,/^[a-f0-9]{64}$/);
     assert.match(await panel.getByTestId('bank-retry-digest').textContent(),/Previous → retry: \d+ → \d+ fragments; syntactically valid money fields \d+\/\d+ → \d+\/\d+/);
     assert.match(await panel.getByTestId('bank-retry-digest').textContent(),/Syntax is not accuracy/);
     const n=await bank.getByLabel(/^Bank line \d+ Ledger date$/).count(),retry=[];
     assert.ok(n<=100);
     for(let i=1;i<=n;i++){const cells=[];for(const col of bankColumns)cells.push(await bank.getByLabel('Bank line '+i+' '+col,{exact:true}).inputValue());retry.push({page:1,cells})}
     let retryRows=null,retryError=null,retryReconciles=false;
     try{retryRows=assembleFinacleLineReview(retry,1).rows}catch(e){retryError=String(e.message).slice(0,120)}
     if(retryRows)try{projectFinacleBankDraft({sourceSha256,pageCount:1,order:'newest-first',openingBankPaise:10000,closingBankPaise:11500,rows:retryRows});retryReconciles=true}catch{}
     let exact=0,exactAmounts=0;const compared=Math.max(bankReference.length,retryRows?.length??0);
     for(let i=0;i<compared;i++)if(bankReference[i]&&retryRows?.[i])for(const field of fields)if(bankReference[i][field]===retryRows[i][field]){exact++;if(numeric.includes(field))exactAmounts++}
     if(shadow){
       const exactDates=bankReference.reduce((n,row,i)=>n+Number(row.ledgerDate===retryRows?.[i]?.ledgerDate)+Number(row.valueDate===retryRows?.[i]?.valueDate),0);
       const summary={variant,sourceSha256,processedSha256:retryDigest,baselineExact:result.exactFields,baselineAmounts:result.exactNumeric,exact,exactDates,exactAmounts,elapsedRetryMs,rows:retryRows?.length??0,reconciles:retryReconciles,reviewAuthorized:false};
       assert.notEqual(retryDigest,sourceSha256);
       assert.equal(exactDates,4,JSON.stringify(summary));assert.equal(exactAmounts,6,JSON.stringify(summary));
       assert.equal(retryRows?.length,2);assert.equal(retryReconciles,true);
       await panel.getByRole('button',{name:'Undo OCR retry',exact:true}).click();
       assert.equal(await panel.getByTestId('bank-retry-digest').count(),0);
       assert.equal(await bank.getByLabel(/^Bank line \d+ Ledger date$/).count(),fragments.length);
       for(let i=0;i<fragments.length;i++)for(const [j,col] of bankColumns.entries())assert.equal(await bank.getByLabel('Bank line '+(i+1)+' '+col,{exact:true}).inputValue(),fragments[i].cells[j]);
       assert.equal(await reconciled.count(),0);
       console.log('ACCOUNTING_BANK_SHADOW_PASS '+JSON.stringify(summary));
       continue;
     }
     if(mode==='estimated'){
       await panel.getByRole('button',{name:'Undo OCR retry',exact:true}).click();
       assert.equal(await workingField.inputValue(),'Manual test change');
       assert.equal(await panel.getByTestId('bank-retry-digest').count(),0);
       assert.equal(await reconciled.count(),0);
       console.log('ACCOUNTING_BANK_ESTIMATED_TILT_PASS '+JSON.stringify({measured,actual:1.2,exact,exactAmounts,rows:retryRows?.length??0,reconciles:retryReconciles,elapsedRetryMs,reviewAuthorized:false,sourceSha256,processedSha256:retryDigest}));
       assert.equal(exact,14);assert.equal(exactAmounts,6);assert.equal(retryReconciles,true);
       continue;
     }
     (mode==='deskew-contrast'?deskewBenchmark:preprocessBenchmark).push({variant,mode,sourceSha256,processedSha256:retryDigest,elapsedMs:elapsedRetryMs,baselineExactFields:result.exactFields,exactFields:exact,comparedFields:compared*7,exactNumeric:exactAmounts,comparedNumeric:compared*3,assembledRows:retryRows?.length??null,assemblyError:retryError,reconciles:retryReconciles,reviewAuthorized:false});
     await panel.getByRole('button',{name:'Restore original OCR words',exact:true}).click();
     assert.equal(await panel.getByTestId('bank-retry-digest').count(),0);
     assert.equal(await bank.getByLabel(/^Bank line \d+ Ledger date$/).count(),fragments.length);
     for(let i=0;i<fragments.length;i++)for(const [j,col] of bankColumns.entries())assert.equal(await bank.getByLabel('Bank line '+(i+1)+' '+col,{exact:true}).inputValue(),fragments[i].cells[j]);
     assert.equal(await preview.getAttribute('src'),originalUrl);
     if(mode==='deskew-contrast')assert.equal(await bank.getByLabel('Row tilt (degrees)',{exact:true}).inputValue(),'0');
     }
   }
   await bank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 }
 assert.equal(bankBenchmark.length,4);assert.equal(new Set(bankBenchmark.map(t=>t.sourceSha256)).size,4);
 assert.equal(bankBenchmark[0].sourceSha256,bankFixtureHash);
 console.log('ACCOUNTING_BANK_OCR_BENCHMARK_PASS '+JSON.stringify({fixture:'synthetic-printed-bank-v1',results:bankBenchmark,publicationAuthorized:false}));
 assert.equal(tiltBenchmark.length,1);
 console.log('ACCOUNTING_BANK_ROW_TILT_PASS '+JSON.stringify({results:tiltBenchmark,publicationAuthorized:false}));
 assert.equal(preprocessBenchmark.length,2);
 console.log('ACCOUNTING_BANK_PREPROCESS_PASS '+JSON.stringify({results:preprocessBenchmark,publicationAuthorized:false}));
 assert.equal(deskewBenchmark.length,1);
 console.log('ACCOUNTING_BANK_IMAGE_DESKEW_PASS '+JSON.stringify({results:deskewBenchmark,publicationAuthorized:false}));


 await sourceDocument.selectOption('cashbook');
 assert.equal(await sourceDocument.inputValue(),'cashbook');
 assert.equal(await bank.count(),0);
 assert.equal(await page.getByText('No posted transactions.',{exact:true}).count(),1);
 console.log('ACCOUNTING_FINACLE_IMAGE_DRAFT_PASS — local image OCR, explicit source correction, balance mismatch rejected and reviewed bank-only CSV');

 await page.getByLabel('Upload ASRLM page and extract',{exact:true}).setInputFiles([
   {name:'first.png',mimeType:'image/png',buffer:await fullAsrlm('payment')},
   {name:'second.png',mimeType:'image/png',buffer:await fullAsrlm('receipt')}
 ]);
 const paymentDraft=page.getByRole('region',{name:'Extracted payment page',exact:true}),receiptDraft=page.getByRole('region',{name:'Extracted receipt page',exact:true});
 await page.getByText('Extraction finished. Check both pages and correct any unclear fields.',{exact:true}).waitFor({timeout:240000});
 for(const [grid,ref] of [[paymentDraft,'V101'],[receiptDraft,'R101']]){
   await grid.waitFor();assert.equal(await grid.getByTestId('asrlm-ocr-runs').textContent(),'OCR runs: 1');assert.equal(await grid.locator('tbody tr').count(),19);
   assert.equal(await grid.getByLabel('ASRLM source row 1 ৰচিদ নং',{exact:true}).inputValue(),ref);
   assert.equal(await grid.getByLabel('ASRLM source row 1 নগদ (rupees)',{exact:true}).inputValue(),'450');
   assert.equal(await grid.getByRole('button',{name:'Retain reviewed ASRLM source page'}).isDisabled(),true);
   for(const name of ['Save & download CSV','Save & print / PDF','Save & prepare PNG','Save & prepare JPG']){
     const action=grid.getByRole('button',{name,exact:true});assert.equal(await action.isVisible(),true);assert.equal(await action.isDisabled(),true);
   }
 }
 await benchmarkPage(paymentDraft,'payment','separate');const receiptMetrics=await benchmarkPage(receiptDraft,'receipt','separate');
 const referencePanel=receiptDraft.locator('details[aria-label="Independent OCR reference benchmark"]');
 await referencePanel.getByText('Optional: independent dummy-page OCR benchmark',{exact:true}).click();
 const referenceTemplate=JSON.parse(await referencePanel.getByLabel('Blank reference JSON template').inputValue());
 assert.deepEqual(referenceTemplate.slice(0,2),['asrlm-reference-v1','receipt']);
 assert.equal(referenceTemplate[3].length,19);assert.ok(referenceTemplate[3].every(row=>row.length===9&&row.every(cell=>cell==='')));
 const referenceInput=referencePanel.getByLabel('Paste independent reference JSON');
 const referenceConfirm=referencePanel.getByLabel('I independently transcribed this exact dummy page');
 const measureReference=referencePanel.getByRole('button',{name:'Measure independent OCR reference'});
 const gridBeforeReference=await receiptDraft.locator('tbody tr').evaluateAll(rows=>rows.map(row=>[...row.querySelectorAll('input')].map(input=>input.value)));
 await referenceInput.fill(JSON.stringify(['asrlm-reference-v1','receipt','f'.repeat(64),printedReference('receipt')]));
 assert.equal(await measureReference.isDisabled(),true);await referenceConfirm.check();await measureReference.click();
 await referencePanel.getByRole('alert').filter({hasText:'ASRLM_REFERENCE_IDENTITY'}).waitFor();
 await referenceInput.fill(JSON.stringify([...referenceTemplate.slice(0,3),printedReference('receipt')]));
 await referenceConfirm.check();await measureReference.click();
 const referenceResults=referencePanel.getByRole('region',{name:'Independent reference results'});
 await referenceResults.waitFor();
 assert.equal(await referenceResults.getByTestId('independent-reference-cells').textContent(),'Exact occupied cells: '+receiptMetrics.cells.exact+' / '+receiptMetrics.cells.compared);
 assert.equal(await referenceInput.inputValue(),'');assert.equal(await referenceConfirm.isChecked(),false);
 assert.deepEqual(await receiptDraft.locator('tbody tr').evaluateAll(rows=>rows.map(row=>[...row.querySelectorAll('input')].map(input=>input.value))),gridBeforeReference);
 assert.equal(await receiptDraft.getByRole('button',{name:'Retain reviewed ASRLM source page'}).isDisabled(),true);
 await referencePanel.getByRole('button',{name:'Clear independent benchmark'}).click();assert.equal(await referenceResults.count(),0);
 await referencePanel.getByText('Optional: independent dummy-page OCR benchmark',{exact:true}).click();
 console.log('ACCOUNTING_INDEPENDENT_REFERENCE_PASS — source-bound reference, exact aggregate, transient text and no review authorization');
 const malformed=paymentDraft.locator('tbody tr').nth(1).locator('input').nth(4);
 assert.equal(await malformed.inputValue(),'450.00');
 await paymentDraft.getByTestId('asrlm-numeric-attempts').filter({hasText:'Targeted numeric rereads: 1'}).waitFor();
 assert.equal(await malformed.inputValue(),'450.00');
 assert.equal(await paymentDraft.getByRole('button',{name:'Retain reviewed ASRLM source page'}).isDisabled(),true);
 assert.equal(await paymentDraft.getByTestId('asrlm-ocr-runs').textContent(),'OCR runs: 1');
 console.log('ACCOUNTING_TARGETED_NUMERIC_PASS — actual cell reread, unchanged first-pass value and existing review gate');
 const suspectParticular=paymentDraft.locator('tbody tr').nth(1).locator('input').nth(1);
 assert.equal(await suspectParticular.inputValue(),'Summary');
 await paymentDraft.getByTestId('asrlm-text-attempts').filter({hasText:'Targeted particulars rereads: 1'}).waitFor();
 assert.equal(await suspectParticular.inputValue(),'Summary');
 assert.equal(await paymentDraft.getByRole('button',{name:'Retain reviewed ASRLM source page'}).isDisabled(),true);
 console.log('ACCOUNTING_TARGETED_PARTICULARS_PASS — actual suspicious cell reread, original value retained');

 await receiptDraft.getByTestId('asrlm-grid-preprocessing').filter({hasText:'Grid preprocessing applied'}).waitFor();
 await paymentDraft.getByTestId('asrlm-grid-preprocessing').filter({hasText:'Original prepared image used'}).waitFor();
 await receiptDraft.getByText('Compare OCR-only grid-suppressed image',{exact:true}).click();
 await receiptDraft.getByRole('img',{name:'Grid-suppressed recognition input',exact:true}).waitFor();
 assert.match(await receiptDraft.getByTestId('asrlm-ocr-input-digest').textContent(),/^[a-f0-9]{64}$/);
 await receiptDraft.getByText('Compare OCR-only grid-suppressed image',{exact:true}).click();
 console.log('ACCOUNTING_GRID_PREPROCESSING_PASS — calibrated ruling suppression, original fallback and actual local recognition');
 const sourceCell=receiptDraft.locator('tbody tr').first().locator('input').nth(3);
 const originalSourceCell=await sourceCell.inputValue();
 await page.getByLabel('Field language').selectOption('as');
 await receiptDraft.getByRole('columnheader',{name:'তাৰিখ',exact:true}).waitFor();
 await page.getByLabel('Field language').selectOption('en');
 await receiptDraft.getByRole('columnheader',{name:'Date',exact:true}).waitFor();
 assert.equal(await sourceCell.inputValue(),originalSourceCell);
 assert.equal(await receiptDraft.getByTestId('asrlm-ocr-runs').textContent(),'OCR runs: 1');
 assert.equal(await page.getByText('No posted transactions.').count(),1);
 assert.equal(await page.getByLabel('OCR language').isVisible(),false);
 assert.equal(await page.getByLabel('Crop X').isVisible(),false);
 assert.equal(await page.getByRole('heading',{name:'Record verified transaction'}).isVisible(),false);
 assert.equal(await page.locator('input[type=file][accept="application/pdf,.pdf,image/png,image/jpeg"]').count(),1);
 // The synthetic full-page OCR fixture intentionally contains only four
 // body tokens. Complete its known test transcription in the same editable
 // grids, not by mutating the journal or injecting a retained source object.
 const completePairDraft=async(grid,rows)=>{
   const cells=grid.locator('tbody tr');
   const baseline=await cells.evaluateAll(trs=>trs.map(tr=>Array.from(tr.querySelectorAll('input'),input=>input.value)));
   // The rendered fixture has independently known printed values. This is a
   // narrow synthetic check, not a representative handwriting benchmark.
   const printed=grid===paymentDraft
     ? [[3,'V101'],[4,'450'],[5,'00'],[8,'450']]
     : [[3,'R101'],[4,'450'],[5,'00'],[8,'450']];
   const exactPrinted=printed.filter(([column,value])=>baseline[0][column]===value).length;
   console.log('ACCOUNTING_SYNTHETIC_PRINTED_FIELDS '+JSON.stringify({side:grid===paymentDraft?'payment':'receipt',exact:exactPrinted,compared:printed.length}));
   assert.equal(exactPrinted,printed.length);
   assert.equal(await grid.getByRole('region',{name:'Reviewed OCR accuracy',exact:true}).count(),0);

   if(grid===receiptDraft){
     await grid.getByText('Optional: paste ChatGPT / Gemini transcription',{exact:true}).click();
     const prompt=await grid.getByLabel('Prompt to copy',{exact:true}).inputValue();
     const digest=prompt.match(/[a-f0-9]{64}/)?.[0];assert.ok(digest);
     const paste=grid.getByLabel('Paste AI JSON',{exact:true});
     const confirm=grid.getByLabel('I matched this dummy source image and want to replace its editable draft',{exact:true});
     const apply=grid.getByRole('button',{name:'Import into review table',exact:true});
     const oldRef=await cells.first().locator('input').nth(3).inputValue();
     await paste.fill('invalid JSON');assert.equal(await apply.isDisabled(),true);
     await confirm.check();await apply.click();
     await grid.getByText(/ASRLM_AI_JSON — existing cells were not replaced/).waitFor();
     assert.equal(await cells.first().locator('input').nth(3).inputValue(),oldRef);
     const aiRows=Array.from({length:19},(_,i)=>rows[i]?[...rows[i]]:Array(9).fill(''));
     aiRows[1][1]='[unclear]';
     await paste.fill(JSON.stringify(['asrlm-draft-v1','receipt',digest,aiRows]));assert.equal(await confirm.isChecked(),false);
     await confirm.check();await apply.click();
     await grid.getByText(/AI-assisted draft imported locally/).waitFor();
     assert.equal(await grid.getByTestId('asrlm-ocr-runs').textContent(),'OCR runs: 1');
     assert.equal(await cells.nth(1).locator('input').nth(1).inputValue(),'[unclear]');
     await grid.getByRole('button',{name:'Check source totals'}).click();
     await grid.getByRole('alert').filter({hasText:'Resolve every [unclear] cell against the source image before checking totals.'}).waitFor();
     await grid.getByRole('status').filter({hasText:'Downloads locked: Resolve every [unclear] cell'}).waitFor();
     assert.equal(await grid.getByRole('button',{name:'Retain reviewed ASRLM source page'}).isDisabled(),true);
     await grid.getByText('Optional: paste ChatGPT / Gemini transcription',{exact:true}).click();
     console.log('ACCOUNTING_AI_MANUAL_IMPORT_PASS — local JSON, invalid input atomic, review reset, unclear blocks retention');
   }
   for(const [i,row] of rows.entries())for(const [j,value] of row.entries()){
     const cell=cells.nth(i).locator('input').nth(j);
     if(await cell.inputValue()!==value)await cell.fill(value);
   }
   if(grid===paymentDraft){
     const total=cells.first().locator('input').nth(8);
     const original=await total.inputValue();
     await total.fill('22.350');
     const corrections=grid.getByRole('region',{name:'OCR correction checklist'});
     await corrections.getByRole('button',{name:'Confirm 22,350 from source',exact:true}).waitFor();
     assert.equal(await total.inputValue(),'22.350');
     assert.equal(await total.getAttribute('aria-invalid'),'true');
     await corrections.getByRole('button',{name:'Confirm 22,350 from source',exact:true}).click();
     assert.equal(await total.inputValue(),'22,350');
     await total.fill(original);
     const summary=cells.nth(1).locator('input').nth(1);
     await summary.fill('I খৰচ');
     await corrections.getByLabel('Printed summary label',{exact:true}).selectOption('মুঠ খৰচ');
     assert.equal(await summary.inputValue(),'মুঠ খৰচ');
     // Reproduce a missing earlier summary while keeping the correct later summary.
     const earlier=await cells.nth(1).locator('input').evaluateAll(inputs=>inputs.map(input=>input.value));
     for(const input of await cells.nth(1).locator('input').all())await input.fill('');
     await grid.getByRole('button',{name:'Check source totals'}).click();
     await grid.getByRole('status').filter({hasText:'Downloads locked: Row 3: ASRLM_SUMMARY_ORDER'}).waitFor();
     const sequence=grid.getByRole('region',{name:'Required summary sequence',exact:true});
     await sequence.getByText('Row 3: হাতত থকা জমা appears before required মুঠ খৰচ. Inspect earlier rows and the source image.',{exact:true}).waitFor();
     await sequence.getByRole('button',{name:'Go to summary row 3',exact:true}).click();
     assert.equal(await cells.nth(2).locator('input').nth(1).evaluate(el=>el===document.activeElement),true);
     assert.equal(await cells.nth(2).locator('input').nth(1).inputValue(),'হাতত থকা জমা');
     assert.equal(await grid.getByRole('button',{name:'Save & download CSV',exact:true}).isDisabled(),true);
     for(const [j,value] of earlier.entries())await cells.nth(1).locator('input').nth(j).fill(value);
     assert.equal(await sequence.count(),0);
     console.log('ACCOUNTING_SUMMARY_ORDER_PASS — missing earlier label explained, focus navigates, verified export still gated');
     console.log('ACCOUNTING_OCR_CORRECTION_PASS — explicit separator and summary confirmation, no automatic mutation');
   }
   const consent=grid.getByLabel('I checked every source cell against the image',{exact:true});
   const save=grid.getByRole('button',{name:'Retain reviewed ASRLM source page'});
   await grid.getByRole('button',{name:'Check source totals'}).click();
   await grid.getByText('Arithmetic matched. Confirm every cell against the source.',{exact:true}).waitFor();
   await consent.check();
   const amount=cells.first().locator('input').nth(4),old=await amount.inputValue();
   await amount.fill('999');assert.equal(await consent.isChecked(),false);assert.equal(await save.isDisabled(),true);
   await amount.fill(old);await grid.getByRole('button',{name:'Check source totals'}).click();await consent.check();
   const metricRegion=grid.getByRole('region',{name:'Reviewed OCR accuracy',exact:true});
   await metricRegion.waitFor();
   const reviewed=await cells.evaluateAll(trs=>trs.map(tr=>Array.from(tr.querySelectorAll('input'),input=>input.value)));
   let compared=0,exact=0;
   for(let i=0;i<reviewed.length;i++)for(let j=0;j<reviewed[i].length;j++){
     const a=baseline[i][j].normalize('NFC').trim(),b=reviewed[i][j].normalize('NFC').trim();
     if(a||b){compared++;if(a===b)exact++;}
   }
   assert.equal(await metricRegion.getByTestId('asrlm-reviewed-accuracy').textContent(),'Exact occupied cells: '+exact+' / '+compared);
   if(grid===paymentDraft){
     await page.waitForTimeout(1100);
     const pending=page.waitForEvent('download');
     await metricRegion.getByRole('button',{name:'Download OCR metrics JSON',exact:true}).click();
     const file=await pending;assert.equal(file.suggestedFilename(),'training-asrlm-ocr-metrics-payment.json');
     const raw=await readFile(await file.path(),'utf8'),report=JSON.parse(raw);
     assert.equal(report.reference,'user-reviewed-transcription');assert.equal(report.metrics.cells.compared,compared);assert.equal(report.metrics.cells.exact,exact);
     assert.equal(report.aiAssistedReview,false);assert.equal(report.pageOcrRuns,1);
     assert.deepEqual(Object.keys(report.timing).sort(),['activePageMs','layoutMs','preparationMs','preprocessMs','recognitionMs']);
     for(const ms of Object.values(report.timing))assert.ok(Number.isSafeInteger(ms)&&ms>=0);
     assert.equal(report.timing.layoutMs,0);assert.ok(report.timing.recognitionMs>0&&report.timing.activePageMs>=report.timing.recognitionMs);
     assert.ok(report.timing.activePageMs+3>=report.timing.preparationMs+report.timing.preprocessMs+report.timing.recognitionMs);
     console.log('ACCOUNTING_EXTRACTION_TIMING_PASS '+JSON.stringify(report.timing));
     assert.ok(!raw.includes('V101')&&!raw.includes('first.png')&&!raw.includes('450.00'));
     console.log('ACCOUNTING_OCR_METRICS_PASS — aggregate-only reviewed comparison, independent DOM counts');
   }
   const download=grid.getByRole('button',{name:'Save & download CSV',exact:true});assert.equal(await download.isEnabled(),true);
   if(grid===receiptDraft){await page.waitForTimeout(1100);const pending=page.waitForEvent('download');await download.click();const file=await pending;assert.equal(file.suggestedFilename(),'training-asrlm-source-receipt.csv');assert.ok((await readFile(await file.path(),'utf8')).includes('R101'));}
   else await save.click();
   await grid.waitFor({state:'detached'});
 };
 await completePairDraft(paymentDraft,[
   ['02/04/25','Expense','8','V101','450','00','','','450'],
   ['','মুঠ খৰচ','','','450','00','','','450'],
   ['03/04/25','হাতত থকা জমা','','','100','00','','','100'],
   ['','সৰ্বমুঠ','','','550','00','','','550']
 ]);
 await completePairDraft(receiptDraft,[
   ['01/04/25','আগৰ জমা','','','100','00','','','100'],
   ['02/04/25','Savings','2','R101','450','00','','','450'],
   ['','মুঠ জমা','','','550','00','','','550']
 ]);
 const reviewedPair=page.getByRole('region',{name:'Reviewed ASRLM source pages',exact:true});
 await reviewedPair.getByText(/Paired source arithmetic matched/).waitFor();
 await page.waitForTimeout(1100);
 const combinedCsvPending=page.waitForEvent('download');
 await reviewedPair.getByRole('button',{name:'Download both pages CSV',exact:true}).click();
 const combinedCsv=await combinedCsvPending;
 assert.equal(combinedCsv.suggestedFilename(),'training-asrlm-source-both.csv');
 const pairCsvText=await readFile(await combinedCsv.path(),'utf8');
 assert.ok(pairCsvText.includes('"02/04/25","Savings","2","R101","450","00","","","450"'));
 assert.ok(pairCsvText.includes('"02/04/25","Expense","8","V101","450","00","","","450"'));
 assert.ok(pairCsvText.includes('"03/04/25","হাতত থকা জমা","","","100","00","","","100"'));
 const pairCsvLines=pairCsvText.replace(/^\uFEFF/,'').trimEnd().split('\r\n');
 assert.equal(pairCsvLines.length,51);
 assert.ok(pairCsvText.indexOf('"R101"')<pairCsvText.indexOf('"V101"'));
 // Print selects both original source sheets. Do not claim physical page
 // fidelity from this DOM check; retain the separate actual PDF regression.
 await page.evaluate(()=>{window.__pairPrintOriginal=window.print;window.print=()=>{window.__pairPrintText=Array.from(document.querySelectorAll('.asrlm-print-sheet')).map(e=>e.textContent);};});
 await reviewedPair.getByRole('button',{name:'Print both reviewed source pages / Save as PDF'}).click();
 const pairPrint=await page.evaluate(()=>{const v=window.__pairPrintText;window.print=window.__pairPrintOriginal;delete window.__pairPrintOriginal;delete window.__pairPrintText;return v;});
 assert.equal(pairPrint.length,2);assert.ok(pairPrint[0].includes('R101'));assert.ok(pairPrint[1].includes('V101'));
 console.log('ACCOUNTING_ASRLM_PAIRED_EXPORT_PASS — actual paired OCR, corrected reviewed drafts, combined CSV, two-sheet print selection');

 // Primary image downloads are real Canvas output, not source images.
 await dataExports.uncheck();
 assert.equal(await reviewedPair.getByRole('button',{name:'Download both pages CSV',exact:true}).count(),0);
 assert.equal(await reviewedPair.getByRole('button',{name:'Download both pages Excel',exact:true}).count(),0);
 const preparedImages=page.getByRole('region',{name:'Prepared document images',exact:true});
 for(const [side,format,ext,mime] of [['Receipts','PNG','png','image/png'],['Payments','JPG','jpg','image/jpeg']]){
   await reviewedPair.getByRole('button',{name:'Prepare '+side+' '+format,exact:true}).click();
   const name='training-asrlm-source-'+(side==='Receipts'?'receipt':'payment')+'-page-1.'+ext;
   const button=preparedImages.getByRole('button',{name:'Download '+name,exact:true});await button.waitFor({timeout:60000});
   const pending=page.waitForEvent('download');await button.click();const file=await pending;assert.equal(file.suggestedFilename(),name);
   const bytes=await readFile(await file.path());assert.ok(bytes.length>1024);
   if(ext==='png')assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');else assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
   const dimensions=await page.evaluate(async({bytes,mime})=>{const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:mime}));const result=[bitmap.width,bitmap.height];bitmap.close();return result;},{bytes:[...bytes],mime});
   assert.deepEqual(dimensions,[2480,3508]);
   await preparedImages.getByRole('button',{name:'Clear prepared images',exact:true}).click();
 }
 await dataExports.check();
 assert.equal(await page.getByRole('button',{name:/Excel|XLSX/i}).count(),0);
 console.log('ACCOUNTING_EXCEL_RETIREMENT_PASS — advanced CSV remains, no spreadsheet download controls');
 console.log('ACCOUNTING_DOCUMENT_IMAGE_EXPORT_PASS — actual reviewed PNG/JPEG, A4 pixels, local font, data formats hidden by default');


 // The existing two-image test above remains unchanged. Exercise the same
 // review and retained pair using an independently constructed two-page PDF.
 await reviewedPair.getByRole('button',{name:'Remove Receipts source page',exact:true}).click();
 await reviewedPair.getByRole('button',{name:'Remove Payments source page',exact:true}).click();
 await reviewedPair.getByText('Receipts — No retained source page',{exact:true}).waitFor();
 await reviewedPair.getByText('Payments — No retained source page',{exact:true}).waitFor();
 const asrlmJpegs=[];
 for(const side of ['payment','receipt']){
   const png=await fullAsrlm(side);
   asrlmJpegs.push(Buffer.from(await page.evaluate(async data=>{
     const bmp=await createImageBitmap(new Blob([new Uint8Array(data)],{type:'image/png'}));
     const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;c.getContext('2d').drawImage(bmp,0,0);bmp.close();
     const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',0.98));return [...new Uint8Array(await b.arrayBuffer())];
   },[...png])));
 }
 const pairPdf=rasterPdf(asrlmJpegs),pairPdfHash=createHash('sha256').update(pairPdf).digest('hex');
 const cashUpload=page.getByLabel('Upload ASRLM page and extract',{exact:true});
 await cashUpload.setInputFiles({name:'too-many.pdf',mimeType:'application/pdf',buffer:rasterPdf([...asrlmJpegs,asrlmJpegs[0]])});
 await page.getByText('PDF_PAGE_LIMIT',{exact:true}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Extracted cash-book pages',exact:true}).count(),0);
 await cashUpload.setInputFiles({name:'training-cashbook.pdf',mimeType:'application/pdf',buffer:pairPdf});
 await page.getByText('Extraction finished. Check both pages and correct any unclear fields.',{exact:true}).waitFor({timeout:240000});
 const rasterHashes=[];
 for(const [grid,index,token,rows] of [
   [paymentDraft,1,'V101',[['02/04/25','Expense','8','V101','450','00','','','450'],['','মুঠ খৰচ','','','450','00','','','450'],['03/04/25','হাতত থকা জমা','','','100','00','','','100'],['','সৰ্বমুঠ','','','550','00','','','550']]],
   [receiptDraft,2,'R101',[['01/04/25','আগৰ জমা','','','100','00','','','100'],['02/04/25','Savings','2','R101','450','00','','','450'],['','মুঠ জমা','','','550','00','','','550']]]
 ]){
   await grid.waitFor();assert.equal(await grid.getByTestId('asrlm-ocr-runs').textContent(),'OCR runs: 1');
   await grid.getByText('Original PDF source — page '+index+'/2',{exact:true}).click();
   assert.equal(await grid.getByTestId('asrlm-pdf-parent').textContent(),pairPdfHash);
   const raster=await grid.getByTestId('asrlm-pdf-raster').textContent();assert.match(raster,/^[a-f0-9]{64}$/);rasterHashes.push(raster);
   assert.equal(await grid.getByLabel('ASRLM source row 1 ৰচিদ নং',{exact:true}).inputValue(),token);
   const save=grid.getByRole('button',{name:'Retain reviewed ASRLM source page'});assert.equal(await save.isDisabled(),true);
   const cells=grid.locator('tbody tr');
   for(let i=0;i<19;i++)for(let j=0;j<9;j++)await cells.nth(i).locator('input').nth(j).fill(rows[i]?.[j]??'');
   await grid.getByRole('button',{name:'Check source totals'}).click();
   await grid.getByText('Arithmetic matched. Confirm every cell against the source.',{exact:true}).waitFor();
   await grid.getByLabel('I checked every source cell against the image',{exact:true}).check();await save.click();await grid.waitFor({state:'detached'});
 }
 assert.notEqual(rasterHashes[0],rasterHashes[1]);await reviewedPair.getByText(/Paired source arithmetic matched/).waitFor();
 const pdfPairCsvPending=page.waitForEvent('download');await reviewedPair.getByRole('button',{name:'Download both pages CSV',exact:true}).click();
 const pdfPairCsv=await readFile(await (await pdfPairCsvPending).path(),'utf8');
 assert.ok(pdfPairCsv.includes(pairPdfHash)&&pdfPairCsv.includes('PDF page 1/2')&&pdfPairCsv.includes('PDF page 2/2')&&rasterHashes.every(h=>pdfPairCsv.includes(h)));
 await page.evaluate(()=>{window.__pdfOriginalPrint=window.print;window.print=()=>{window.__pdfPrintText=Array.from(document.querySelectorAll('.asrlm-print-sheet')).map(e=>e.textContent);};});
 await reviewedPair.getByRole('button',{name:'Print both reviewed source pages / Save as PDF'}).click();
 const pdfPrint=await page.evaluate(()=>{const v=window.__pdfPrintText;window.print=window.__pdfOriginalPrint;delete window.__pdfOriginalPrint;delete window.__pdfPrintText;return v;});
 assert.equal(pdfPrint.length,2);assert.ok(pdfPrint.every(x=>x.includes(pairPdfHash)));assert.ok(pdfPrint[0].includes(rasterHashes[1])&&pdfPrint[1].includes(rasterHashes[0]));
 assert.equal(await page.getByText('No posted transactions.',{exact:true}).count(),1);
 await reviewedPair.getByRole('button',{name:'Remove Receipts source page',exact:true}).click();
 await reviewedPair.getByRole('button',{name:'Remove Payments source page',exact:true}).click();
 await reviewedPair.getByText('Receipts — No retained source page',{exact:true}).waitFor();
 await reviewedPair.getByText('Payments — No retained source page',{exact:true}).waitFor();
 console.log('ACCOUNTING_ASRLM_PDF_PAIR_PASS — two raster pages, actual OCR, parent/raster evidence, reviewed CSV and print handoff');

 await advanced.check();
 await page.getByText('No posted transactions.').waitFor();
 console.log('ACCOUNTING_ASRLM_SIMPLE_WORKSPACE_PASS — one picker, default automatic extraction, advanced tools opt-in');
 console.log('ACCOUNTING_ASRLM_DIRECT_UPLOAD_PASS — actual synthetic full-page OCR into configured cells, no automatic posting');
 // Manual source-copy fallback works without OCR and does not mutate journal.
 await page.getByRole('button',{name:'Clear training project'}).click();
 const sourceImage=async(side)=>Buffer.from(await page.evaluate(async side=>{
   const c=document.createElement('canvas');c.width=1000;c.height=950;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,950);
   ctx.fillStyle='#000';ctx.font='22px Arial';
   const rows=side==='receipt'?['01/04/25 | আগৰ জমা | 100 00 | 100','মুঠ জমা | 100 00 | 100']:['মুঠ খৰচ | 0 00 | 0','02/04/25 | হাতত থকা জমা | 100 00 | 100','সৰ্বমুঠ | 100 00 | 100'];
   rows.forEach((row,i)=>ctx.fillText(row,20,35+i*50));
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));return Array.from(new Uint8Array(await blob.arrayBuffer()));
 },side));
 const sourceReview=page.getByText('ASRLM cash-book source review (cropped body)',{exact:true});
 const fillSource=async(side,rows)=>{
   await page.getByLabel('Select document image').setInputFiles({name:side+'-review.png',mimeType:'image/png',buffer:await sourceImage(side)});
   await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
   await sourceReview.waitFor();
   if(!await page.getByRole('button',{name:'Start blank ASRLM source draft'}).isVisible())await sourceReview.click();
   const sideControl=page.getByRole('combobox',{name:'ASRLM source side',exact:true});
   await sideControl.waitFor();
   await sideControl.selectOption(side);
   assert.equal(await sideControl.inputValue(),side);
   await page.getByRole('button',{name:'Start blank ASRLM source draft'}).click();
   const draftGrid=page.getByRole('region',{name:'ASRLM unposted source draft',exact:true});
   assert.equal(await draftGrid.locator('tbody tr').count(),19);
   for(const [i,row] of rows.entries())for(const [j,value] of row.entries())if(value)await draftGrid.locator('tbody tr').nth(i).locator('input').nth(j).fill(value);
   await draftGrid.getByRole('button',{name:'Check source totals'}).click();
   await draftGrid.getByText(/Arithmetic matched/).waitFor();
   const consent=draftGrid.getByLabel('I checked every source cell, including blanks, against the image');
   await consent.check();
   const field=draftGrid.locator('tbody tr').first().locator('input').nth(1);
   const old=await field.inputValue();await field.fill(old+' ');assert.equal(await consent.isChecked(),false);
   await field.fill(old);await draftGrid.getByRole('button',{name:'Check source totals'}).click();await consent.check();
   await draftGrid.getByRole('button',{name:'Retain reviewed ASRLM source page'}).click();
   await page.getByRole('region',{name:'Reviewed ASRLM source pages'}).getByText(new RegExp(side==='receipt'?'Receipts — Source copy retained':'Payments — Source copy retained')).waitFor();
 };
 await fillSource('receipt',[['01/04/25','আগৰ জমা','','','100','00','','','100'],['','মুঠ জমা','','','100','00','','','100']]);
 await fillSource('payment',[['','মুঠ খৰচ','','','0','00','','','0'],['02/04/25','হাতত থকা জমা','','','100','00','','','100'],['','সৰ্বমুঠ','','','100','00','','','100']]);
 const retained=page.getByRole('region',{name:'Reviewed ASRLM source pages',exact:true});
 await retained.getByText(/Paired source arithmetic matched/).waitFor();
 await page.waitForTimeout(1100);
 const sourceCsvPending=page.waitForEvent('download');await retained.getByRole('button',{name:'Download Receipts source CSV',exact:true}).click();
 const sourceCsv=await sourceCsvPending;assert.equal(sourceCsv.suggestedFilename(),'training-asrlm-source-receipt.csv');assert.ok((await readFile(await sourceCsv.path(),'utf8')).includes('আগৰ জমা'));
 await page.getByText('No posted transactions.').waitFor();
 // Verify print selection and exact source text; physical PDF/print acceptance remains separate.
 await page.evaluate(()=>{window.__asrlmOriginalPrint=window.print;window.print=()=>{
   window.__asrlmPrintSnapshot=Array.from(document.querySelectorAll('.asrlm-print-sheet')).map(el=>el.textContent);
 };});
 await retained.getByRole('button',{name:'Print both reviewed source pages / Save as PDF'}).click();
 const printSnapshot=await page.evaluate(()=>{const v=window.__asrlmPrintSnapshot;window.print=window.__asrlmOriginalPrint;delete window.__asrlmOriginalPrint;delete window.__asrlmPrintSnapshot;return v;});
 assert.equal(printSnapshot.length,2);assert.ok(printSnapshot[0].includes('আগৰ জমা'));assert.ok(printSnapshot[1].includes('হাতত থকা জমা'));
 await page.getByRole('button',{name:'Clear training project'}).click();
 await retained.getByText('Receipts — No retained source page',{exact:true}).waitFor();
 await retained.getByText('Payments — No retained source page',{exact:true}).waitFor();
 console.log('ACCOUNTING_ASRLM_SOURCE_PAIR_PASS — manual fallback, explicit review, retained pair, print selection and project reset');
 // Actual printed table image, independent of manually edited TSV tests above.
 await page.getByRole('button',{name:'Clear training project'}).click();
 await page.getByText('No posted transactions.').waitFor();
 const tableImage=await page.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=1400;c.height=280;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
   ctx.fillStyle='#000';ctx.font='40px Arial, sans-serif';
   const xs=[30,330,650,880,1150],rows=[['Date','Type','Amount','Party','Receipt'],['2025-04-05','Savings','1000','M01','R101'],['2025-04-06','Expense','20','','V102']];
   rows.forEach((row,i)=>row.forEach((cell,j)=>ctx.fillText(cell,xs[j],65+i*80)));
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
   return Array.from(new Uint8Array(await blob.arrayBuffer()));
 });
 await page.getByLabel('Select document image').setInputFiles({name:'printed-table.png',mimeType:'image/png',buffer:Buffer.from(tableImage)});
 await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
 await page.getByLabel('OCR language').selectOption('eng');
 await page.getByRole('button',{name:'Extract image into accounting fields'}).click();
 await draft.waitFor({timeout:70000});
 const imageRegion=page.getByRole('region',{name:'Image preparation'});
 const geometryResult=imageRegion.getByRole('status').filter({hasText:/Extracted \d+ candidate rows/}).or(imageRegion.getByRole('alert'));
 await geometryResult.waitFor();
 const geometryMessage=await geometryResult.textContent();
 assert.match(geometryMessage??'',/Extracted 2 candidate rows/,'synthetic table geometry result: '+geometryMessage);
 const extracted=await draft.inputValue();
 assert.match(extracted,/2025-04-05\tSavings\t1000\tM01\tR101/);
 assert.match(extracted,/2025-04-06\tExpense\t20\t\tV102/);
 const grid=page.getByRole('region',{name:'Extracted accounting fields',exact:true});
 await grid.waitFor();
 assert.equal(await grid.getByLabel('Extracted row 1 Date',{exact:true}).inputValue(),'2025-04-05');
 assert.equal(await grid.getByLabel('Extracted row 1 Member / SHG ID',{exact:true}).inputValue(),'M01');
 assert.equal(await grid.getByLabel('Extracted row 2 Receipt / voucher',{exact:true}).inputValue(),'V102');
 const amountField=grid.getByLabel('Extracted row 1 Amount',{exact:true});
 assert.equal(await amountField.inputValue(),'1000');
 await page.getByText('I checked this text against the source image').click();
 await amountField.fill('1001');
 assert.match(await draft.inputValue(),/Savings\t1001\tM01/);
 assert.equal(await page.getByText('I checked this text against the source image').isChecked(),false);
 await amountField.fill('1000');
 assert.equal(await page.getByRole('button',{name:'Map reviewed table'}).isDisabled(),true);
 await page.getByText('No posted transactions.').waitFor();
 console.log('ACCOUNTING_IMAGE_FIELDS_PASS — actual image to editable fields; edits revoke review, no automatic posting');
 assert.equal(await page.getByText('I checked this text against the source image').isChecked(),false);
 await page.getByText('I checked this text against the source image').click();
 await page.getByRole('button',{name:'Map reviewed table'}).click();
 await page.getByRole('region',{name:'Batch transaction preview'}).waitFor();
 await page.getByText('No posted transactions.').waitFor();
 await page.getByText('I verified every mapped transaction against the source').click();
 await page.getByRole('button',{name:'Post reviewed batch'}).click();
 await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('cell',{name:/V102 · OCR source/}).waitFor();
 assert.ok(await page.getByRole('cell',{name:'980.00',exact:true}).count()>=1);
 const basic=page.getByRole('region',{name:'Basic Assamese cash book',exact:true});
 await basic.getByRole('button',{name:'Open basic cash book'}).click();
 const receiptPage=basic.getByRole('region',{name:'Basic receipt page 1',exact:true});
 await receiptPage.getByRole('columnheader',{name:'Date',exact:true}).waitFor();
 await receiptPage.getByRole('heading',{name:'Assam State Rural Livelihoods Mission (ASRLM)',exact:true}).waitFor();
 await receiptPage.getByText('Total receipts',{exact:true}).waitFor();
 await page.getByLabel('Field language').selectOption('as');
 await receiptPage.getByRole('columnheader',{name:'তাৰিখ',exact:true}).waitFor();
 await receiptPage.getByText('মুঠ জমা',{exact:true}).waitFor();
 await page.getByLabel('Field language').selectOption('en');
 await receiptPage.getByRole('columnheader',{name:'Date',exact:true}).waitFor();
 assert.equal(await receiptPage.locator('tbody tr').count(),19);
 const receiptRow=receiptPage.locator('tbody tr').filter({hasText:'R101'});
 assert.deepEqual(await receiptRow.locator('td').allTextContents(),['05/04/25','Savings · M01','','R101','1,000','00','0','00','1,000.00']);
 await basic.getByRole('button',{name:'Payments',exact:true}).click();
 const paymentPage=basic.getByRole('region',{name:'Basic payment page 1',exact:true});
 const paymentRow=paymentPage.locator('tbody tr').filter({hasText:'V102'});
 assert.deepEqual(await paymentRow.locator('td').allTextContents(),['06/04/25','Expense','','V102','20','00','0','00','20.00']);
 assert.equal(await paymentPage.locator('tbody tr').count(),19);
 for(const label of ['Total payments','Closing balance','Grand total'])await paymentPage.getByText(label,{exact:true}).waitFor();
 // Actual CSV export for the payment page; let Chromium download burst counter reset.
 await page.waitForTimeout(1100);
 const basicDownload=page.waitForEvent('download');
 await basic.getByRole('button',{name:'Download selected basic register CSV',exact:true}).click();
 const basicFile=await basicDownload;
 const basicCsv=await readFile(await basicFile.path(),'utf8');
 assert.match(basicCsv,/"Date","Particulars","General ledger folio no\.","Receipt no\.","Cash","Bank","Total"/);
 assert.match(basicCsv,/"06\/04\/25","Expense","","V102",20\.00,0\.00,20\.00/);
 await basic.getByRole('button',{name:'Hide basic cash book'}).click();
 console.log('ACCOUNTING_BASIC_ASSAMESE_REGISTER_PASS — actual reviewed image postings to respective receipt/payment pages and CSV');
 console.log('ACCOUNTING_IMAGE_TABLE_PASS — actual image to reviewed two-row journal');


 await page.getByRole('button',{name:'Clear training project'}).click();
 await page.getByText('No posted transactions.').waitFor();
 assert.equal(await draft.count(),0);
 console.log('ACCOUNTING_OCR_MAPPING_PASS — reviewed labeled draft, explicit posting and duplicate rejection');
 console.log('ACCOUNTING_LOCAL_OCR_PASS — printed English, both local models loaded, draft-only');
 await page.getByLabel('Receipt / voucher').fill('R1');
 await page.getByLabel('Meeting date').fill('2025-04-05');
 await page.getByLabel('Ledger folio').fill('L1');
 await page.getByLabel('Amount (₹)',{exact:true}).fill('1000');
 await page.getByText('I verified the source and amount').click();
 await page.getByRole('button',{name:'Post transaction'}).click();
 await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('cell',{name:'R1'}).waitFor();
 assert.ok(await page.getByRole('cell',{name:'1,000.00',exact:true}).count()>=1);
 await page.getByRole('region',{name:'Receipt register'}).getByRole('cell',{name:'L1',exact:true}).waitFor();
 await page.getByLabel('Receipt / voucher').fill('R1');
 await page.getByLabel('Amount (₹)',{exact:true}).fill('1000');
 await page.getByText('Possible duplicate transaction: T1. Compare the original source.').waitFor();
 await page.getByText('I verified the source and amount').click();
 assert.equal(await page.getByRole('button',{name:'Post transaction'}).isDisabled(),true);
 const duplicateReview=page.getByText('I checked the possible duplicate and confirm this is a distinct transaction');
 await duplicateReview.click();
 assert.equal(await page.getByRole('button',{name:'Post transaction'}).isDisabled(),false);
 await page.getByLabel('Amount (₹)',{exact:true}).fill('1001');
 await page.getByLabel('Amount (₹)',{exact:true}).fill('1000');
 assert.equal(await duplicateReview.isChecked(),false);
 assert.equal(await page.getByRole('button',{name:'Post transaction'}).isDisabled(),true);
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('cell',{name:'R1',exact:true}).count(),1);
 console.log('ACCOUNTING_DUPLICATE_REVIEW_PASS — additional review required and invalidated on edits');
 await page.getByLabel('Original posting').selectOption('T1');
 await page.getByLabel('Reversal date').fill('2025-04-06');
 await page.getByLabel('Correction voucher').fill('REV1');
 await page.getByLabel('Correction reason').fill('Training amount correction');
 await page.getByText('Reverse and replace amount / voucher').click();
 await page.getByLabel('Replacement amount (₹)').fill('0');
 await page.getByLabel('Replacement voucher').fill('R1-C');
 await page.getByText('I reviewed the correction').click();
 await page.getByRole('button',{name:'Post reversal and replacement'}).click();
 await page.getByRole('region',{name:'Corrections'}).getByRole('alert').filter({hasText:'INVALID_AMOUNT'}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),2);
 await page.getByLabel('Replacement amount (₹)').fill('1250');
 await page.getByText('I reviewed the correction').click();
 await page.getByRole('button',{name:'Post reversal and replacement'}).click();
 await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('cell',{name:'R1-C',exact:true}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),4);
 await page.getByRole('table',{name:'Party balances'}).getByRole('cell',{name:'1,250.00',exact:true}).waitFor();
 console.log('ACCOUNTING_ATOMIC_CORRECTION_PASS — invalid replacement leaves original only; reviewed correction posts two entries');
 await page.getByLabel('Field language').selectOption('as');
 await page.getByRole('columnheader',{name:'জমা',exact:true}).waitFor();
 await page.getByRole('region',{name:'General journal',exact:true}).getByRole('cell',{name:'সঞ্চয়',exact:true}).first().waitFor();
 await page.getByRole('table',{name:'Trial balance',exact:true}).getByRole('rowheader',{name:'নগদ ধন',exact:true}).waitFor();
 await page.getByLabel('Report to export').selectOption('journal');
 const localizedPending=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const localized=await localizedPending,localizedCsv=await readFile(await localized.path(),'utf8');
 assert.ok(localizedCsv.includes('"সঞ্চয়"'));assert.ok(localizedCsv.includes('"নগদ ধন"'));
 console.log('ACCOUNTING_CONFIG_V2_PASS — localized transaction and account labels in UI and CSV');
 await page.getByRole('button',{name:'Clear training project'}).click();
 await page.getByText('No posted transactions.').waitFor();
 await page.getByLabel('Organisation type').selectOption('VO');
 await page.getByLabel('SHG ID').fill('SHG01');
 await page.getByLabel('Field language').selectOption('en');
 await page.getByLabel('Financial year start year').fill('2026');
 await page.getByLabel('Opening cash (₹)').fill('1000');
 await page.getByLabel('Opening bank (₹)').fill('2000');
 await page.getByRole('button',{name:'Add opening party'}).click();
 await page.getByLabel('Opening party 1 ID').fill('SHG01');
 await page.getByLabel('Opening party 1 loan (₹)').fill('4000');
 await page.getByLabel('Opening party 1 savings (₹)').fill('5000');
 await page.getByText('I verified the opening balances').click();
 await page.getByRole('button',{name:'Apply opening balances'}).click();
 await page.getByRole('alert').filter({hasText:'UNBALANCED_OPENING'}).waitFor();
 await page.getByLabel('Opening own fund (₹)').fill('2000');
 await page.getByText('I verified the opening balances').click();
 await page.getByRole('button',{name:'Apply opening balances'}).click();
 await page.getByRole('heading',{name:/FY 2026–2027/}).waitFor();
 await page.getByRole('table',{name:'Party balances'}).getByRole('cell',{name:'4,000.00',exact:true}).waitFor();
 await page.getByLabel('Particulars').selectOption('principal');
 await page.getByLabel('SHG ID').fill('SHG01');
 await page.getByLabel('Receipt / voucher').fill('R2');
 await page.getByLabel('Amount (₹)',{exact:true}).fill('500');
 await page.getByText('I verified the source and amount').click();
 await page.getByRole('button',{name:'Post transaction'}).click();
 await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('cell',{name:'R2',exact:true}).waitFor();
 await page.getByRole('table',{name:'Party balances'}).getByRole('cell',{name:'3,500.00',exact:true}).waitFor();
 const april=page.getByRole('region',{name:'Monthly summary'}).getByRole('row').filter({hasText:'2026-04'});
 assert.equal(await april.getByRole('cell',{name:'1,500.00',exact:true}).count(),1);
 assert.equal(await page.getByLabel('Opening cash (₹)').isDisabled(),true);
 assert.equal(await page.getByRole('table',{name:'Trial balance',exact:true}).getByRole('cell',{name:'7,000.00',exact:true}).count(),2);
 await page.getByLabel('Original posting').selectOption('T1');
 await page.getByLabel('Reversal date').fill('2026-04-02');
 await page.getByLabel('Correction voucher').fill('V3');
 await page.getByLabel('Correction reason').fill('Training correction');
 await page.getByText('I reviewed the correction').click();
 await page.getByRole('button',{name:'Post reversal'}).click();
 await page.getByRole('cell',{name:'Reversal of T1: Loan principal recovery',exact:true}).waitFor();
 await page.getByRole('table',{name:'Party balances'}).getByRole('cell',{name:'4,000.00',exact:true}).waitFor();
 await page.getByLabel('Reconciliation date').fill('2026-04-01');
 await page.getByLabel('Observed cash (₹)').fill('1499');
 await page.getByLabel('Observed bank (₹)').fill('2000');
 await page.getByLabel('Reconciliation evidence reference').fill('Training interim count');
 await page.getByRole('button',{name:'Calculate reconciliation'}).click();
 const interim=page.getByRole('region',{name:'Interim reconciliation'});
 await interim.getByRole('status').filter({hasText:'2026-04-01 · 1 posted records · Mismatch'}).waitFor();
 await interim.getByRole('cell',{name:'-1.00',exact:true}).waitFor();
 await page.getByLabel('Report to export').selectOption('reconciliation');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 await page.getByRole('region',{name:'Report exports'}).getByRole('alert').filter({hasText:'RECONCILIATION_REVIEW_REQUIRED'}).waitFor();
 await interim.getByText('I reviewed the observed balances and differences for worksheet export').click();
 const interimDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const interimFile=await interimDownload;
 assert.equal(interimFile.suggestedFilename(),'training-VO-2026-04-01-reconciliation.csv');
 const interimCsv=await readFile(await interimFile.path(),'utf8');
 assert.ok(interimCsv.includes('"Cash",1500.00,1499.00,-1.00,"Mismatch","1"'));
 await page.getByLabel('Observed cash (₹)').fill('1500');
 assert.equal(await interim.getByRole('status').count(),0);
 await page.getByRole('button',{name:'Calculate reconciliation'}).click();
 await interim.getByRole('status').filter({hasText:'2026-04-01 · 1 posted records · Matched'}).waitFor();
 assert.equal(await interim.getByText('I reviewed the observed balances and differences for worksheet export').isChecked(),false);
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),3);
 console.log('ACCOUNTING_INTERIM_RECONCILIATION_PASS — inclusive date cutoff, mismatch export, review invalidation, unchanged journal');
 await page.getByLabel('Physical cash (₹)').fill('999');
 await page.getByLabel('Statement bank balance (₹)').fill('2000');
 await page.getByLabel('Closing evidence reference').fill('Training count and statement');
 const reviewClose=async()=>{
   await page.getByText('I reviewed all period source records').click();
   await page.getByText('I reconciled member / SHG ledgers').click();
   await page.getByText('I confirm independent closing balances').click();
 };
 await reviewClose();
 await page.getByRole('button',{name:'Close training period'}).click();
 await page.getByRole('alert').filter({hasText:'RECONCILIATION_MISMATCH'}).waitFor();
 await page.getByLabel('Physical cash (₹)').fill('1000');
 await reviewClose();
 await page.getByRole('button',{name:'Close training period'}).click();
 await page.getByRole('status').filter({hasText:'Period closed on 2027-03-31'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Post transaction'}).isDisabled(),true);
 assert.equal(await page.getByRole('button',{name:'Post reversal'}).isDisabled(),true);
 const backupDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download project backup'}).click();
 const backupFile=await backupDownload;
 const backupBytes=await readFile(await backupFile.path());
 assert.equal(backupFile.suggestedFilename(),'training-VO-2026-04-01-backup.json');
 const backupData=JSON.parse(backupBytes.toString('utf8'));
 assert.equal(backupData.entries.length,2);assert.equal(backupData.closure.date,'2027-03-31');
 await page.getByRole('button',{name:'Clear training project'}).click();
 await page.getByLabel('Select project backup').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
 await page.getByRole('region',{name:'Project backup'}).getByRole('alert').filter({hasText:'BACKUP_SCHEMA'}).waitFor();
 await page.getByText('No posted transactions.').waitFor();
 await page.getByLabel('Select project backup').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:backupBytes});
 await page.getByRole('heading',{name:'Validated backup preview'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Restore reviewed backup'}).isDisabled(),true);
 await page.getByText('No posted transactions.').waitFor();
 await page.getByText('I reviewed the backup and agree to replace this project').click();
 await page.getByRole('button',{name:'Restore reviewed backup'}).click();
 await page.getByRole('status').filter({hasText:'Backup restored locally'}).waitFor();
 await page.getByRole('status').filter({hasText:'Period closed on 2027-03-31'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Post transaction'}).isDisabled(),true);
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),3);
 console.log('ACCOUNTING_BACKUP_PASS — actual download, rejection, review, replay and closed-period restoration');
 await page.getByRole('button',{name:'Preview next financial year'}).click();
 const carry=page.getByRole('region',{name:'Financial year carry-forward'});
 await carry.getByText('2027-04-01 to 2028-03-31 · No new-year postings').waitFor();
 assert.equal(await carry.getByRole('button',{name:'Download next-year opening backup'}).isDisabled(),true);
 assert.equal(await carry.getByRole('button',{name:'Download year-end recovery package'}).isDisabled(),true);
 await carry.getByText('I reviewed the next-year opening balances').click();
 const openingDownload=page.waitForEvent('download');
 await carry.getByRole('button',{name:'Download next-year opening backup'}).click();
 const openingFile=await openingDownload;
 assert.equal(openingFile.suggestedFilename(),'training-VO-2027-04-01-opening.json');
 const openingData=JSON.parse(await readFile(await openingFile.path(),'utf8'));
 assert.equal(openingData.start,'2027-04-01');assert.equal(openingData.end,'2028-03-31');
 assert.equal(openingData.opening.cash,100000);assert.equal(openingData.opening.bank,200000);
 assert.equal(openingData.entries.length,0);assert.equal(openingData.closure,undefined);
 await page.getByRole('status').filter({hasText:'Period closed on 2027-03-31'}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),3);
 console.log('ACCOUNTING_CARRY_FORWARD_PASS — reviewed opening backup, closed period unchanged');
 const packageDownload=page.waitForEvent('download');
 await carry.getByRole('button',{name:'Download year-end recovery package'}).click();
 const packageFile=await packageDownload;
 assert.equal(packageFile.suggestedFilename(),'training-VO-2026-04-01-year-end.json');
 const packageBytes=await readFile(await packageFile.path());
 const archive=JSON.parse(packageBytes.toString('utf8'));
 assert.deepEqual(JSON.parse(archive.closedBackup),backupData);
 assert.deepEqual(JSON.parse(archive.openingBackup),openingData);
 const badOpening=JSON.parse(archive.openingBackup);badOpening.opening.cash++;badOpening.opening.fund++;
 await page.getByLabel('Select year-end recovery package').setInputFiles({name:'wrong.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...archive,openingBackup:JSON.stringify(badOpening)}))});
 await page.getByRole('region',{name:'Project backup'}).getByRole('alert').filter({hasText:'YEAR_END_OPENING_MISMATCH'}).waitFor();
 await page.getByRole('status').filter({hasText:'Period closed on 2027-03-31'}).waitFor();
 await page.getByLabel('Select year-end recovery package').setInputFiles({name:'year-end.json',mimeType:'application/json',buffer:packageBytes});
 await page.getByRole('heading',{name:'Validated year-end package'}).waitFor();
 await page.getByRole('button',{name:'Preview next-year opening'}).click();
 assert.equal(await page.getByRole('button',{name:'Restore reviewed backup'}).isDisabled(),true);
 await page.getByText('I reviewed the backup and agree to replace this project').click();
 await page.getByRole('button',{name:'Preview closed year'}).click();
 assert.equal(await page.getByRole('button',{name:'Restore reviewed backup'}).isDisabled(),true);
 await page.getByText('I reviewed the backup and agree to replace this project').click();
 await page.getByRole('button',{name:'Restore reviewed backup'}).click();
 await page.getByRole('status').filter({hasText:'Backup restored locally'}).waitFor();
 await page.getByRole('status').filter({hasText:'Period closed on 2027-03-31'}).waitFor();
 console.log('ACCOUNTING_YEAR_END_PACKAGE_PASS — paired download, mismatch rejection, explicit selection and reviewed restore');



 const storage=page.getByRole('region',{name:'Browser local storage'});
 const consent='Allow access to accounting storage on this browser';
 const reviewStorage='I reviewed the current and saved project and approve the selected save or delete action';
 const inspect=async(p)=>{await p.getByText(consent).click();await p.getByRole('button',{name:'Inspect saved project'}).click();};
 assert.equal(await page.getByRole('button',{name:'Inspect saved project'}).isDisabled(),true);
 assert.equal(await page.evaluate(async()=> (await indexedDB.databases()).some(d=>d.name==='product-platform:accounting-platform')),false);
 await inspect(page);
 await storage.getByRole('status').filter({hasText:'No saved project on this browser'}).waitFor();
 const second=await page.context().newPage();
 second.on('pageerror',e=>errors.push(e.message));
 await second.goto(origin);
 await second.getByRole('heading',{name:'Accounting Platform',exact:true}).waitFor();
 await second.getByRole('checkbox',{name:'Advanced tools',exact:true}).check();
 await inspect(second);
 await second.getByRole('status').filter({hasText:'No saved project on this browser'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Save current project locally'}).isDisabled(),true);
 await page.getByText(reviewStorage).click();
 await page.getByRole('button',{name:'Save current project locally'}).click();
 await storage.getByRole('status').filter({hasText:'Current project saved on this browser'}).waitFor();
 await second.getByText(reviewStorage).click();
 await second.getByRole('button',{name:'Save current project locally'}).click();
 await second.getByRole('region',{name:'Browser local storage'}).getByRole('alert').filter({hasText:'CONFLICT'}).waitFor();
 await second.close();
 await page.reload();await advanced.check();
 await page.getByText('No posted transactions.').waitFor();
 assert.equal(await page.getByRole('button',{name:'Inspect saved project'}).isDisabled(),true);
 await inspect(page);
 await storage.getByRole('status').filter({hasText:'Saved snapshot inspected'}).waitFor();
 await page.getByRole('button',{name:'Preview saved project for restore'}).click();
 await page.getByRole('heading',{name:'Validated backup preview'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Restore reviewed backup'}).isDisabled(),true);
 await page.getByText('No posted transactions.').waitFor();
 await page.getByText('I reviewed the backup and agree to replace this project').click();
 await page.getByRole('button',{name:'Restore reviewed backup'}).click();
 await page.getByRole('status').filter({hasText:'Period closed on 2027-03-31'}).waitFor();
 await page.getByText(reviewStorage).click();
 await page.getByRole('button',{name:'Delete saved project'}).click();
 await storage.getByRole('status').filter({hasText:'Saved project deleted from this browser'}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),3);
 await page.getByText(consent).click();
 await inspect(page);
 await storage.getByRole('status').filter({hasText:'No saved project on this browser'}).waitFor();
 await page.getByText(consent).click();
 console.log('ACCOUNTING_STORAGE_PASS — consent, explicit save, concurrent conflict, reload, reviewed restore and deletion');



 await page.getByRole('button',{name:'Clear training project'}).click();
 await page.getByText('No posted transactions.').waitFor();


 const offline=page.getByRole('region',{name:'Offline static assets'});
 const offlineConsent='Allow accounting offline asset management on this browser';
 assert.equal(await page.getByRole('button',{name:'Prepare offline assets'}).isDisabled(),true);
 assert.equal(await page.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).length),0);
 assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
 await page.evaluate(()=>caches.open('test-unrelated-cache').then(()=>{}));
 await page.getByText(offlineConsent).click();
 const offlineMark=mark();
 await page.getByRole('button',{name:'Prepare offline assets'}).click();
 await offline.getByRole('status').filter({hasText:'Offline static assets prepared:'}).waitFor({timeout:125000});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const cacheInventory=await page.evaluate(async()=>{
   const names=(await caches.keys()).filter(k=>k.startsWith('accounting-static-v1-'));
   const keys=[];let bytes=0;
   for(const name of names){const cache=await caches.open(name);for(const request of await cache.keys()){const response=await cache.match(request);if(!response)throw Error('Missing cache response');keys.push(request.url);bytes+=(await response.arrayBuffer()).byteLength;}}
   return {names,keys,bytes};
 });
 const offlinePreparation=measure(offlineMark);
 assert.equal(cacheInventory.names.length,1);
 assert.ok(cacheInventory.bytes>0);assert.ok(offlinePreparation.ocrBytes>0&&offlinePreparation.pdfRequests>0);
 const statusText=await offline.getByRole('status').filter({hasText:'Offline static assets prepared:'}).textContent();
 assert.ok(statusText.includes((cacheInventory.bytes/1048576).toFixed(2)+' MiB'));
 console.log('ACCOUNTING_DEMAND_LOADING_PASS '+JSON.stringify({scope:'loopback Chromium, HTTP cache disabled by routing; body bytes not wire bytes; repeat new worker',startup,firstOcr,repeatOcr,offlinePreparation,offlineCacheBytes:cacheInventory.bytes,offlineCacheFiles:cacheInventory.keys.length}));
 assert.ok(cacheInventory.keys.includes(origin+'/index.html'));
 assert.ok(cacheInventory.keys.includes(origin+'/ocr/eng.traineddata.gz'));
 assert.ok(cacheInventory.keys.includes(origin+'/ocr/asm.traineddata.gz'));
 assert.ok(cacheInventory.keys.every(x=>{const u=new URL(x);return u.origin===origin&&!u.search&&!u.hash;}));
 await page.context().setOffline(true);
 await page.reload({waitUntil:'load'});await advanced.check();
 await page.getByRole('heading',{name:'Accounting Platform',exact:true}).waitFor();
 await page.getByText('No posted transactions.').waitFor();
 assert.equal(await page.getByRole('button',{name:'Inspect saved project'}).isDisabled(),true);
 await page.getByLabel('Select document image').setInputFiles({name:'offline-printed-english.png',mimeType:'image/png',buffer:Buffer.from(textImage)});
 await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
 await page.getByLabel('OCR language').selectOption('both');
 await page.getByRole('button',{name:'Recognize text locally'}).click();
 await draft.waitFor({timeout:70000});
 assert.match(await draft.inputValue(),/SAVINGS\s+1000/i);
 await page.getByText('No posted transactions.').waitFor();

 // Reuse the exact raster-PDF constructor with two distinct synthetic pages.
 // Page 1 ends with wrapped dates; page 2 completes them before the older row.
 // Build the fixture while offline; no external network or private data.
 await page.getByRole('button',{name:'Clear document image'}).click();
 await advanced.uncheck();
 await page.getByRole('combobox',{name:'Source document',exact:true}).selectOption('bank');
 await dataExports.check();
 const offlineBankJpegs=[];
 for(const index of [1,2]){
   offlineBankJpegs.push(Buffer.from(await page.evaluate(async index=>{
     const c=document.createElement('canvas');c.width=1443;c.height=2048;
     const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#000';
     ctx.font='36px Arial';ctx.fillText('TRAINING BANK STATEMENT PAGE '+index,100,90);
     if(index===1){
       ctx.fillText('Closing Balance: 115.00 Cr',100,300);ctx.font='22px Arial';
       for(const [x,text] of [[40,'20-03-'],[258,'20-03-'],[490,'10.00 Dr'],[835,'115.00 Cr'],[1000,'TRAINING cheque']])ctx.fillText(text,x,1780);
     }else{
       ctx.font='22px Arial';ctx.fillText('2024',40,230);ctx.fillText('2024',160,230);
       for(const [x,text] of [[40,'02-03-2024'],[160,'02-03-2024'],[510,'25.00 Cr'],[680,'125.00 Cr'],[850,'TRAINING deposit']])ctx.fillText(text,x,430);
       ctx.font='36px Arial';ctx.fillText('Opening Balance: 100.00 Cr',100,1500);
     }
     const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',0.98));return [...new Uint8Array(await blob.arrayBuffer())];
   },index)));
 }
 const offlineBankPdf=rasterPdf(offlineBankJpegs),offlinePdfHash=createHash('sha256').update(offlineBankPdf).digest('hex');
 const offlineBank=page.getByRole('region',{name:'Bank statement extraction',exact:true});
 const offlineBankUpload=offlineBank.getByLabel('Upload bank statement PDF or images',{exact:true});
 assert.ok(cacheInventory.keys.includes(origin+'/pdf/pdf.mjs')&&cacheInventory.keys.includes(origin+'/pdf/pdf.worker.mjs'));
 assert.ok(cacheInventory.keys.includes(origin+'/document-fonts/noto-sans-bengali.woff2'));
 await offlineBankUpload.setInputFiles([{name:'mixed.pdf',mimeType:'application/pdf',buffer:offlineBankPdf},{name:'mixed.png',mimeType:'image/png',buffer:bankImage}]);
 await offlineBank.getByRole('alert').filter({hasText:'never mixed'}).waitFor();
 assert.equal(await offlineBank.getByRole('button',{name:'Reconcile bank statement',exact:true}).count(),0);
 await offlineBankUpload.setInputFiles({name:'training-two-pages.pdf',mimeType:'application/pdf',buffer:offlineBankPdf});
 await offlineBank.getByText('Extraction complete. Compare page order, column alignment, all fragments and both header balances.',{exact:true}).waitFor({timeout:180000});
 await offlineBank.getByRole('img',{name:'Bank statement source page 1',exact:true}).waitFor();
 await offlineBank.getByRole('img',{name:'Bank statement source page 2',exact:true}).waitFor();
 await offlineBank.getByText('Original PDF source evidence',{exact:true}).click();
 assert.equal(await offlineBank.getByTestId('bank-pdf-parent').textContent(),offlinePdfHash);
 const offlineRasterHashes=[];
 for(const index of [1,2]){
   const identity=await offlineBank.getByTestId('bank-pdf-page-'+index).textContent();
   const match=identity.match(/^PDF page [12]\/2 · ([a-f0-9]{64}) · 1443 × 2048$/);
   assert.ok(match);offlineRasterHashes.push(match[1]);
 }
 assert.notEqual(offlineRasterHashes[0],offlineRasterHashes[1]);
 const rawLines=await offlineBank.locator('tbody tr').evaluateAll(rows=>rows.map(row=>({page:row.cells[0].textContent.split(' · ')[0].trim(),cells:[...row.querySelectorAll('input')].map(i=>i.value)})));
 assert.ok(rawLines.some(r=>r.page==='1'&&r.cells.some(Boolean))&&rawLines.some(r=>r.page==='2'&&r.cells.some(Boolean)),'actual OCR fragments required for both pages');
 // Manually correct the printed source, preserving the cross-page continuation.
 while(await offlineBank.getByRole('button',{name:'Remove line 1',exact:true}).count())await offlineBank.getByRole('button',{name:'Remove line 1',exact:true}).click();
 const fragments=[[1,['20-03-','20-03-','','10.00 Dr','','115.00 Cr','TRAINING cheque']],[2,['2024','2024','','','','','']],[2,['02-03-2024','02-03-2024','','','25.00 Cr','125.00 Cr','TRAINING deposit']]];
 for(const [i,[index,cells]] of fragments.entries()){
   await offlineBank.getByRole('button',{name:'Add line to page '+index,exact:true}).click();
   for(const [j,value] of cells.entries())await offlineBank.getByLabel('Bank line '+(i+1)+' '+bankColumns[j],{exact:true}).fill(value);
 }
 await offlineBank.getByLabel('Opening bank balance (printed Cr amount)',{exact:true}).fill('100.00 Cr');
 await offlineBank.getByLabel('Closing bank balance (printed Cr amount)',{exact:true}).fill('115.00 Cr');
 await offlineBank.getByRole('button',{name:'Reconcile bank statement',exact:true}).click();
 const offlineReconciled=offlineBank.getByRole('region',{name:'Reconciled bank statement',exact:true});await offlineReconciled.waitFor();
 assert.match(await offlineReconciled.getByText(/Bank balances reconcile:/).textContent(),/2 transactions/);
 const crossPageRow=offlineReconciled.getByRole('row').filter({hasText:'TRAINING cheque'});assert.match(await crossPageRow.textContent(),/1–2/);
 await crossPageRow.getByRole('button',{name:'Lines 1–2',exact:true}).click();
 assert.equal(await offlineBank.getByLabel('Bank line 1 Ledger date',{exact:true}).evaluate(el=>document.activeElement===el),true);
 console.log('ACCOUNTING_BANK_LINE_REVIEW_PASS — insert in source order, balance error focus and cross-page line navigation');
 for(const name of ['Download bank draft CSV','Print bank draft / PDF','Prepare bank Receipts PNG','Prepare bank Payments JPG'])assert.equal(await offlineReconciled.getByRole('button',{name,exact:true}).isDisabled(),true);
 await offlineReconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true}).check();
 const offlineCsvPending=page.waitForEvent('download');await offlineReconciled.getByRole('button',{name:'Download bank draft CSV',exact:true}).click();
 const offlineCsv=await readFile(await (await offlineCsvPending).path(),'utf8');
 assert.ok(offlineCsv.includes(offlinePdfHash)&&offlineRasterHashes.every(h=>offlineCsv.includes(h))&&offlineCsv.includes('1–2')&&offlineCsv.includes('TRAINING cheque'));
 await page.evaluate(()=>{window.__offlinePrint=window.print;window.print=()=>{window.__offlinePrintText=Array.from(document.querySelectorAll('.bank-print-page')).map(e=>e.textContent);};});
 await offlineReconciled.getByRole('button',{name:'Print bank draft / PDF',exact:true}).click();
 const offlinePrint=await page.evaluate(()=>{const v=window.__offlinePrintText;window.print=window.__offlinePrint;delete window.__offlinePrint;delete window.__offlinePrintText;return v;});
 assert.equal(offlinePrint.length,2);assert.ok(offlinePrint.every(x=>x.includes(offlinePdfHash)&&offlineRasterHashes.every(h=>x.includes(h))));
 // Verify actual downloaded bank document images while disconnected, not only
 // the existing ASRLM image tests. Revoking review must remove prepared blobs.
 const bankImages=page.getByRole('region',{name:'Prepared document images',exact:true});
 const bankReview=offlineReconciled.getByLabel('I compared every transaction, page, date, balance and narrative with the source.',{exact:true});
 for(const [side,format,ext,mime] of [['Receipts','PNG','png','image/png'],['Payments','JPG','jpg','image/jpeg']]){
   await offlineReconciled.getByRole('button',{name:'Prepare bank '+side+' '+format,exact:true}).click();
   const name='training-bank-2024-03-'+(side==='Receipts'?'receipt':'payment')+'-page-1.'+ext;
   const button=bankImages.getByRole('button',{name:'Download '+name,exact:true});await button.waitFor({timeout:60000});
   const pending=page.waitForEvent('download');await button.click();const file=await pending;assert.equal(file.suggestedFilename(),name);
   const bytes=await readFile(await file.path());assert.ok(bytes.length>1024);
   if(ext==='png')assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');else assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
   const dimensions=await page.evaluate(async({bytes,mime})=>{const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:mime}));const result=[bitmap.width,bitmap.height];bitmap.close();return result;},{bytes:[...bytes],mime});
   assert.deepEqual(dimensions,[2480,3508]);
   await bankReview.uncheck();
   assert.equal(await button.count(),0,'revoked review must remove prior image download');
   assert.equal(await offlineReconciled.getByRole('button',{name:'Prepare bank '+side+' '+format,exact:true}).isDisabled(),true);
   await bankReview.check();
 }
 console.log('ACCOUNTING_BANK_OFFLINE_IMAGE_PASS — actual reviewed bank PNG/JPEG offline, A4 pixels, review revocation invalidates downloads');
 await offlineBank.getByRole('button',{name:'Remove bank draft',exact:true}).click();
 assert.equal(await offlineReconciled.count(),0);
 await page.getByRole('combobox',{name:'Source document',exact:true}).selectOption('cashbook');await advanced.check();
 await page.getByText('No posted transactions.').waitFor();
 const offlineKeysAfter=await page.evaluate(async()=>{const name=(await caches.keys()).find(k=>k.startsWith('accounting-static-v1-'));return (await (await caches.open(name)).keys()).map(r=>r.url).sort();});
 assert.deepEqual(offlineKeysAfter,[...cacheInventory.keys].sort(),'PDF inputs and derived financial data must not enter asset cache');
 console.log('ACCOUNTING_FINACLE_OFFLINE_PDF_PASS — two-page local OCR offline, cross-page reconciliation, reviewed CSV and print lineage, unchanged cache');

 await page.context().setOffline(false);
 await page.getByText(offlineConsent).click();
 await page.getByRole('button',{name:'Inspect offline assets'}).click();
 await offline.getByRole('status').filter({hasText:'Offline static assets prepared:'}).waitFor();
 await page.getByRole('button',{name:'Remove offline assets'}).click();
 await offline.getByRole('status').filter({hasText:'Accounting offline cache removed'}).waitFor();
 assert.deepEqual(await page.evaluate(()=>caches.keys()),['test-unrelated-cache']);
 await page.evaluate(()=>caches.delete('test-unrelated-cache'));
 assert.equal(await page.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).length),0);
 await page.reload();await advanced.check();
 await page.getByRole('heading',{name:'Accounting Platform',exact:true}).waitFor();
 console.log('ACCOUNTING_OFFLINE_PASS — actual offline reload and OCR, explicit removal, unrelated cache preserved');
 // Test-only licensed font, loaded from the frozen candidate install. Not
 // shipped in the app or downloaded by the browser from a third party.
 const fontDir=resolve('apps/accounting-platform/node_modules/@fontsource/noto-sans-bengali');
 const fontMeta=JSON.parse(await readFile(resolve(fontDir,'package.json'),'utf8'));
 assert.equal(fontMeta.version,'5.2.11');
 assert.equal(fontMeta.license,'OFL-1.1');
 const font=await readFile(resolve(fontDir,'files/noto-sans-bengali-bengali-400-normal.woff2'));
 const fontHash=createHash('sha256').update(font).digest('hex');
 await page.evaluate(async bytes=>{
   const face=new FontFace('AccountingBenchmark',new Uint8Array(bytes).buffer);
   await face.load();document.fonts.add(face);
   if(face.status!=='loaded')throw Error('BENCHMARK_FONT_LOAD');
 },Array.from(font));
 const normalize=text=>text.normalize('NFC').replace(/\s+/gu,' ').trim();
 function edits(a,b){
   let previous=Array.from({length:b.length+1},(_,i)=>i);
   for(let i=0;i<a.length;i++){
     const current=[i+1];
     for(let j=0;j<b.length;j++)current.push(Math.min(current[j]+1,previous[j+1]+1,previous[j]+(a[i]===b[j]?0:1)));
     previous=current;
   }
   return previous[b.length];
 }
 const tokens=t=>normalize(t).split(' ').filter(Boolean);
 const digits=t=>(normalize(t).replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c))).match(/[0-9]+/g)??[]);
 assert.equal(edits(Array.from('abc'),Array.from('axc')),1);
 assert.deepEqual(digits('জমা ১০০০'),['1000']);
 const measurements=[];
 for(const expected of ['জমা ১০০০','খৰচ ২৫০','নগদ ৭৫০','সঞ্চয় ১২৩৪']){
   const bytes=await page.evaluate(async text=>{
     const c=document.createElement('canvas');c.width=1000;c.height=250;
     const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
     ctx.fillStyle='#000';ctx.font='80px AccountingBenchmark';ctx.fillText(text,50,150);
     const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
     return Array.from(new Uint8Array(await blob.arrayBuffer()));
   },expected);
   await page.getByLabel('Select document image').setInputFiles({name:'synthetic-assamese.png',mimeType:'image/png',buffer:Buffer.from(bytes)});
   await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
   await page.getByLabel('OCR language').selectOption('asm');
   const started=performance.now();
   await page.getByRole('button',{name:'Recognize text locally'}).click();
   await draft.waitFor({timeout:70000});
   const actual=normalize(await draft.inputValue()),reference=normalize(expected);
   const chars=Array.from(reference),words=tokens(reference);
   const characterEdits=edits(chars,Array.from(actual)),wordEdits=edits(words,tokens(actual));
   const numericExact=JSON.stringify(digits(reference))===JSON.stringify(digits(actual));
   measurements.push({expected:reference,recognized:actual,characterEdits,referenceCharacters:chars.length,wordEdits,referenceWords:words.length,numericExact,elapsedMs:Math.round(performance.now()-started),imageSha256:createHash('sha256').update(Buffer.from(bytes)).digest('hex')});
   await page.getByText('No posted transactions.').waitFor();
   await page.getByRole('button',{name:'Clear document image'}).click();
 }
 const sumMetric=key=>measurements.reduce((sum,m)=>sum+m[key],0);
 const summary={scope:'synthetic printed Assamese only; no accuracy acceptance threshold',fontVersion:fontMeta.version,fontSha256:fontHash,samples:measurements,characterErrorRate:sumMetric('characterEdits')/sumMetric('referenceCharacters'),wordErrorRate:sumMetric('wordEdits')/sumMetric('referenceWords'),numericExactCount:measurements.filter(m=>m.numericExact).length};
 console.log('ACCOUNTING_ASSAMESE_BENCHMARK '+JSON.stringify(summary));
 assert.equal(measurements.length,4);
 assert.ok(measurements.some(m=>/[\u0980-\u09FF]/u.test(m.recognized)),'no Assamese-script recognition observed in any sample');
 console.log('ACCOUNTING_ASSAMESE_BENCHMARK_PASS — measured synthetic printed recognition; no handwriting or release acceptance claim');
 // Paired measurements on the same degraded printed source, no automatic
 // financial correction and no claim that enhancement always improves OCR.
 const degradedAssamese=[];
 for(const [id,expected,angle] of [['receipts','জমা ১০০০',6],['payments','খৰচ ২৫০',-5]]){
   const bytes=await page.evaluate(async({text,angle})=>{
     const c=document.createElement('canvas');c.width=1000;c.height=360;
     const ctx=c.getContext('2d');ctx.fillStyle='#d8d2c8';ctx.fillRect(0,0,c.width,c.height);
     ctx.translate(500,180);ctx.rotate(angle*Math.PI/180);ctx.font='80px AccountingBenchmark';ctx.fillStyle='#7b756e';ctx.textAlign='center';ctx.fillText(text,0,20);
     return Array.from(new Uint8Array(await (await new Promise(resolve=>c.toBlob(resolve,'image/png'))).arrayBuffer()));
   },{text:expected,angle});
   await page.getByLabel('Select document image').setInputFiles({name:'synthetic-degraded-assamese.png',mimeType:'image/png',buffer:Buffer.from(bytes)});
   await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
   await page.getByLabel('OCR language').selectOption('asm');
   const original=await page.getByTestId('source-digest').textContent(),initial=await page.getByTestId('preview-digest').textContent();
   const readMetrics=async()=>{
     const start=performance.now();
     await page.getByRole('button',{name:'Recognize text locally'}).click();
     await draft.waitFor({timeout:70000});
     const actual=normalize(await draft.inputValue()),reference=normalize(expected);
     const result={characterEdits:edits(Array.from(reference),Array.from(actual)),referenceCharacters:Array.from(reference).length,wordEdits:edits(tokens(reference),tokens(actual)),referenceWords:tokens(reference).length,numericExact:JSON.stringify(digits(reference))===JSON.stringify(digits(actual)),elapsedMs:Math.round(performance.now()-start)};
     await page.waitForFunction(()=>!Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Recognize text locally')?.disabled);
     return result;
   };
   const before=await readMetrics();
   await page.getByLabel('Manual deskew (degrees clockwise)').fill(String(-angle));
   await page.getByLabel('Contrast (%)').fill('150');
   await page.getByText('Convert to grayscale').click();
   await page.getByLabel('Black and white threshold (0 disables)').fill('155');
   await page.getByRole('button',{name:'Apply image preparation'}).click();
   await page.waitForFunction(old=>{const value=document.querySelector('[data-testid="preview-digest"]')?.textContent;return !!value&&value!==old;},initial);
   assert.equal(await page.getByTestId('source-digest').textContent(),original);
   const after=await readMetrics();
   degradedAssamese.push({id,angle,before,after});
   await page.getByText('No posted transactions.').waitFor();
   await page.getByRole('button',{name:'Clear document image'}).click();
 }
 console.log('ACCOUNTING_ASSAMESE_DEGRADED_PASS '+JSON.stringify({scope:'paired synthetic printed Assamese; known skew correction and contrast/threshold; not handwriting',samples:degradedAssamese}));
 // Actual Assamese-header table: mixed-script identifiers remain explicit,
 // never guessed; all values must match ground truth before the test posts.
 await page.reload();await advanced.check();
 await page.getByText('No posted transactions.').waitFor();
 await page.evaluate(async bytes=>{
   const face=new FontFace('AccountingBenchmark',new Uint8Array(bytes).buffer);
   await face.load();document.fonts.add(face);
 },Array.from(font));
 const expectedTable=[
   ['তাৰিখ','প্ৰকাৰ','টকা','সদস্য','ৰচিদ'],
   ['২০২৫-০৪-০৫','সঞ্চয়','১০০০','M01','R101'],
   ['২০২৫-০৪-০৬','খৰচ','২৫০','','V102']
 ];
 const assameseTable=await page.evaluate(async rows=>{
   const c=document.createElement('canvas');c.width=2000;c.height=360;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
   ctx.fillStyle='#000';ctx.font='48px AccountingBenchmark, Arial, sans-serif';
   const xs=[30,470,910,1250,1630];
   rows.forEach((row,i)=>row.forEach((cell,j)=>ctx.fillText(cell,xs[j],85+i*110)));
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
   return Array.from(new Uint8Array(await blob.arrayBuffer()));
 },expectedTable);
 await page.getByLabel('Select document image').setInputFiles({name:'synthetic-assamese-table.png',mimeType:'image/png',buffer:Buffer.from(assameseTable)});
 await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
 await page.getByLabel('OCR language').selectOption('asm-first');
 await page.getByRole('button',{name:'Recognize text locally'}).click();
 await draft.waitFor({timeout:70000});
 await page.getByRole('button',{name:'Extract configured table from image'}).click();
 const asRegion=page.getByRole('region',{name:'Image preparation'});
 const asResult=asRegion.getByRole('status').filter({hasText:/Extracted \d+ candidate rows/}).or(asRegion.getByRole('alert'));
 await asResult.waitFor();
 const assameseGeometryMessage=await asResult.textContent();
 const actualTable=(await draft.inputValue()).normalize('NFC');
 console.log('ACCOUNTING_ASSAMESE_TABLE_RESULT '+JSON.stringify({expected:expectedTable,recognized:actualTable,assameseGeometryMessage,imageSha256:createHash('sha256').update(Buffer.from(assameseTable)).digest('hex')}));
 assert.match(assameseGeometryMessage??'',/Extracted 2 candidate rows/);
 // Do not guess corrections; rerun actual OCR on the two explicitly selected cells.
 const expectedText=expectedTable.map(row=>row.join('\t')).join('\n').normalize('NFC');
 const normalizeDigits=t=>t.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
 if(normalizeDigits(actualTable)!==normalizeDigits(expectedText)){
   const retry=async field=>{
     await page.getByLabel('Retry table row').selectOption('2');
     await page.getByLabel('Retry table field').selectOption(field);
     await page.getByRole('button',{name:'Recognize selected cell locally'}).click();
     await page.getByText('Cell recognition complete — review the changed value',{exact:true}).waitFor({timeout:70000});
     const raw=await page.getByText(/^Last raw cell OCR:/).textContent();
     console.log('ACCOUNTING_CELL_RAW '+JSON.stringify({field,raw}));
     await page.getByRole('button',{name:'Recognize selected cell locally'}).waitFor({state:'visible'});
   };
   await retry('date');await retry('reference');
 }
 const retried=(await draft.inputValue()).normalize('NFC');
 console.log('ACCOUNTING_ASSAMESE_CELL_RETRY '+JSON.stringify({before:actualTable,after:retried,expected:expectedText}));
 assert.equal(normalizeDigits(retried),normalizeDigits(expectedText));
 assert.equal(await page.getByText('I checked this text against the source image').isChecked(),false);
 await page.getByText('I checked this text against the source image').click();
 await page.getByRole('button',{name:'Map reviewed table'}).click();
 const asBatch=page.getByRole('region',{name:'Batch transaction preview'});
 await asBatch.waitFor();
 assert.equal(await asBatch.getByRole('row').count(),3);
 await page.getByText('No posted transactions.').waitFor();
 await page.getByText('I verified every mapped transaction against the source').click();
 await page.getByRole('button',{name:'Post reviewed batch'}).click();
 await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('cell',{name:/V102 · OCR source/}).waitFor();
 assert.ok(await page.getByRole('cell',{name:'750.00',exact:true}).count()>=1);
 console.log('ACCOUNTING_ASSAMESE_TABLE_PASS — actual two-row mixed-script printed image to reviewed journal');
 // Separate synthetic VO backup with actual bank deposit facts; import through reviewed restore.
 const timingBackup={format:'accounting-training-backup',version:1,profile:'VO',organisationId:'TRAINING',start:'2026-04-01',end:'2027-03-31',opening:{cash:100000,bank:0,loans:{},savings:{},fund:100000},entries:[{id:'D1',date:'2026-04-01',kind:'deposit',amount:20000,reference:'DEP1'}]};
 await page.getByLabel('Select project backup').setInputFiles({name:'timing.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(timingBackup))});
 await page.getByRole('heading',{name:'Validated backup preview'}).waitFor();
 await page.getByText('I reviewed the backup and agree to replace this project').click();
 await page.getByRole('button',{name:'Restore reviewed backup'}).click();
 await page.getByRole('status').filter({hasText:'Backup restored locally'}).waitFor();
 const timing=page.getByRole('region',{name:'Bank timing reconciliation'});
 await timing.getByLabel('Bank timing statement balance (₹)').fill('0');
 await timing.getByLabel('Bank statement evidence reference').fill('Statement cutoff');
 await timing.getByLabel('Uncleared bank posting').selectOption('D1');
 await timing.getByLabel('Timing evidence').fill('Deposit slip pending credit');
 await timing.getByRole('button',{name:'Add timing item'}).click();
 await timing.getByRole('button',{name:'Calculate bank timing reconciliation'}).click();
 await timing.getByRole('status').filter({hasText:'Adjusted balance matched'}).waitFor();
 await page.getByLabel('Report to export').selectOption('bank-timing');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 await page.getByRole('region',{name:'Report exports'}).getByRole('alert').filter({hasText:'BANK_TIMING_REVIEW_REQUIRED'}).waitFor();
 await timing.getByText('I reviewed the statement and each outstanding amount for worksheet export').click();
 const timingDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const timingFile=await timingDownload;
 assert.equal(timingFile.suggestedFilename(),'training-VO-2026-04-01-bank-timing.csv');
 const timingCsv=await readFile(await timingFile.path(),'utf8');
 assert.ok(timingCsv.includes('"Deposit in transit","D1","2026-04-01","DEP1","Deposit slip pending credit",200.00'));
 assert.ok(timingCsv.includes('"Remaining difference — matched","","","","",0.00'));
 await timing.getByRole('button',{name:'Remove timing item D1'}).click();
 assert.equal(await timing.getByRole('status').count(),0);
 await timing.getByRole('button',{name:'Calculate bank timing reconciliation'}).click();
 await timing.getByRole('status').filter({hasText:'Adjusted balance mismatch'}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('row').count(),2);
 console.log('ACCOUNTING_BANK_TIMING_PASS — evidence-backed posted deposit, reviewed export, stale result invalidation and unchanged journal');
 const sparseBackup={format:'accounting-training-backup',version:1,profile:'VO',organisationId:'SYNTHETIC-VO',start:'2026-04-01',end:'2027-03-31',opening:{cash:100000,bank:0,loans:{SHG1:100,SHG3:0},savings:{SHG2:100},fund:100000},entries:[]};
 await page.getByLabel('Select project backup').setInputFiles({name:'sparse.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(sparseBackup))});
 await page.getByRole('heading',{name:'Validated backup preview'}).waitFor();
 await page.getByText('I reviewed the backup and agree to replace this project').click();
 await page.getByRole('button',{name:'Restore reviewed backup'}).click();
 await page.getByRole('status').filter({hasText:'Backup restored locally'}).waitFor();
 await page.getByText('I verified the opening balances').click();
 await page.getByRole('button',{name:'Apply opening balances'}).click();
 const sparseDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download project backup'}).click();
 const sparseFile=await sparseDownload;
 const sparseRestored=JSON.parse(await readFile(await sparseFile.path(),'utf8'));
 assert.deepEqual(sparseRestored.opening,sparseBackup.opening);
 assert.equal(sparseRestored.organisationId,sparseBackup.organisationId);
 console.log('ACCOUNTING_SPARSE_OPENING_PASS — absent keys, explicit zero and organisation identity preserved');
 // Explicit manual banking classifications on the restored VO opening.
 const bankPost=async(kind,amount,reference)=>{
   await page.getByLabel('Particulars').selectOption(kind);
   await page.getByLabel('Amount (₹)',{exact:true}).fill(amount);
   await page.getByLabel('Receipt / voucher').fill(reference);
   await page.getByText('I verified the source and amount').click();
   await page.getByRole('button',{name:'Post transaction'}).click();
   await page.getByRole('region',{name:'Cash and bank book table'}).getByRole('cell',{name:reference,exact:true}).waitFor();
 };
 await bankPost('deposit','200','BANK-D');
 await bankPost('withdrawal','50','BANK-W');
 await bankPost('bank-expense','20','BANK-E');
 const bankingDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download project backup'}).click();
 const bankingFile=await bankingDownload;
 const bankingBackup=JSON.parse(await readFile(await bankingFile.path(),'utf8'));
 assert.deepEqual(bankingBackup.entries.map(({kind,amount,reference})=>({kind,amount,reference})),[
   {kind:'deposit',amount:20000,reference:'BANK-D'},
   {kind:'withdrawal',amount:5000,reference:'BANK-W'},
   {kind:'bank-expense',amount:2000,reference:'BANK-E'}
 ]);
 const cashBook=page.getByRole('region',{name:'Cash and bank book table'});
 const withdrawalRow=cashBook.getByRole('row').filter({hasText:'BANK-W'});
 const expenseRow=cashBook.getByRole('row').filter({hasText:'BANK-E'});
 assert.match(await withdrawalRow.textContent(),/Cash withdrawn from bank/);
 assert.match(await expenseRow.textContent(),/Bank-paid expense/);
 assert.equal(await cashBook.getByRole('row').count(),4);
 console.log('ACCOUNTING_BANK_CLASSIFICATIONS_PASS — explicit contra withdrawal and bank expense posted and backed up');
 await timing.getByLabel('Bank timing statement balance (₹)').fill('150');
 await timing.getByLabel('Bank statement evidence reference').fill('Independent statement');
 const bankOptions=await timing.getByLabel('Uncleared bank posting').locator('option').evaluateAll(options=>options.map(o=>({value:o.value,text:o.textContent})));
 const addBankTiming=async(reference,amount,evidence)=>{
   const option=bankOptions.find(o=>o.text.includes(reference));assert.ok(option);
   await timing.getByLabel('Uncleared bank posting').selectOption(option.value);
   await timing.getByLabel('Outstanding amount (₹), blank for full posting').fill(amount);
   await timing.getByLabel('Timing evidence').fill(evidence);
   await timing.getByRole('button',{name:'Add timing item'}).click();
 };
 await addBankTiming('BANK-D','201','Invalid excessive amount');
 await timing.getByRole('alert').filter({hasText:'INVALID_TIMING_AMOUNT'}).waitFor();
 await timing.getByLabel('Outstanding amount (₹), blank for full posting').fill('40');
 await timing.getByLabel('Timing evidence').fill('Partial credit evidence');
 await timing.getByRole('button',{name:'Add timing item'}).click();
 await addBankTiming('BANK-W','','Withdrawal pending debit');
 await addBankTiming('BANK-E','10','Partial expense pending');
 await timing.getByRole('button',{name:'Calculate bank timing reconciliation'}).click();
 await timing.getByRole('status').filter({hasText:'Adjusted balance matched'}).waitFor();
 const worksheet=timing.getByRole('table',{name:'Bank timing worksheet'});
 assert.match(await worksheet.getByRole('row').filter({hasText:'Outstanding payments'}).textContent(),/60\.00/);
 assert.match(await worksheet.getByRole('row').filter({hasText:'Adjusted statement balance'}).textContent(),/130\.00/);
 await page.getByLabel('Report to export').selectOption('bank-timing');
 await timing.getByText('I reviewed the statement and each outstanding amount for worksheet export').click();
 const mixedTimingDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download report CSV'}).click();
 const mixedTimingFile=await mixedTimingDownload;
 const mixedTimingCsv=await readFile(await mixedTimingFile.path(),'utf8');
 assert.ok(mixedTimingCsv.includes('Partial credit evidence",40.00,200.00'));
 assert.ok(mixedTimingCsv.includes('Partial expense pending",10.00,20.00'));
 await timing.getByLabel('Bank timing statement balance (₹)').fill('149');
 assert.equal(await timing.getByRole('status').count(),0);
 assert.equal(await cashBook.getByRole('row').count(),4);
 console.log('ACCOUNTING_BANK_PARTIAL_TIMING_PASS — independently evidenced partial credit and outstanding payments, reviewed export and no journal mutation');
 // Explicit party-scoped savings repayment: the cash/bank funding channel is never inferred.
 const savingsPost=async(kind,amount,reference,party)=>{
   await page.getByLabel('Particulars').selectOption(kind);
   await page.getByLabel('SHG ID',{exact:true}).fill(party);
   await page.getByLabel('Amount (₹)',{exact:true}).fill(amount);
   await page.getByLabel('Receipt / voucher').fill(reference);
   await page.getByText('I verified the source and amount').click();
   await page.getByRole('button',{name:'Post transaction'}).click();
 };
 await savingsPost('savings','100','SAVE1','SHG1');
 await cashBook.getByRole('cell',{name:'SAVE1',exact:true}).waitFor();
 await savingsPost('savings-refund','101','INVALID-SAVE','SHG1');
 await page.getByRole('alert').filter({hasText:'INSUFFICIENT_BALANCE'}).waitFor();
 assert.equal(await cashBook.getByRole('row').count(),5);
 await savingsPost('savings-refund','20','SAVE-C','SHG1');
 await cashBook.getByRole('cell',{name:'SAVE-C',exact:true}).waitFor();
 await savingsPost('bank-savings-refund','30','SAVE-B','SHG1');
 await cashBook.getByRole('cell',{name:'SAVE-B',exact:true}).waitFor();
 const savingsDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download project backup'}).click();
 const savingsFile=await savingsDownload;
 const savingsBackup=JSON.parse(await readFile(await savingsFile.path(),'utf8'));
 assert.deepEqual(savingsBackup.entries.slice(-3).map(({kind,amount,party})=>({kind,amount,party})),[
  {kind:'savings',amount:10000,party:'SHG1'},
  {kind:'savings-refund',amount:2000,party:'SHG1'},
  {kind:'bank-savings-refund',amount:3000,party:'SHG1'}
 ]);
 assert.equal(await cashBook.getByRole('row').count(),7);
 console.log('ACCOUNTING_SAVINGS_REPAYMENT_PASS — explicit party/channel, excessive repayment rejected, valid repayment backed up');
 await savingsPost('bank-savings','100','BANK-SAVE','SHG1');
 await cashBook.getByRole('cell',{name:'BANK-SAVE',exact:true}).waitFor();
 await savingsPost('bank-loan','50','BANK-LOAN','SHG1');
 await cashBook.getByRole('cell',{name:'BANK-LOAN',exact:true}).waitFor();
 await savingsPost('bank-principal','20','BANK-PRINCIPAL','SHG1');
 await cashBook.getByRole('cell',{name:'BANK-PRINCIPAL',exact:true}).waitFor();
 await savingsPost('bank-interest','5','BANK-INTEREST','SHG1');
 await cashBook.getByRole('cell',{name:'BANK-INTEREST',exact:true}).waitFor();
 const channelDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download project backup'}).click();
 const channelFile=await channelDownload;
 const channelBackup=JSON.parse(await readFile(await channelFile.path(),'utf8'));
 assert.deepEqual(channelBackup.entries.slice(-4).map(({kind,amount,party})=>({kind,amount,party})),[
  {kind:'bank-savings',amount:10000,party:'SHG1'},
  {kind:'bank-loan',amount:5000,party:'SHG1'},
  {kind:'bank-principal',amount:2000,party:'SHG1'},
  {kind:'bank-interest',amount:500,party:'SHG1'}
 ]);
 assert.equal(await cashBook.getByRole('row').count(),11);
 console.log('ACCOUNTING_BANK_PARTY_CHANNELS_PASS — four explicit bank party kinds posted and backed up');
 // Practice mode must not mutate the existing journal, even with a different
 // organisation and separate scenario settings. No source upload is needed.
 await page.getByRole('button',{name:'Open isolated practice generator',exact:true}).click();
 const practice=page.getByRole('region',{name:'Isolated practice generator',exact:true});
 await practice.waitFor();
 assert.equal(await page.getByRole('region',{name:'Project settings',exact:true}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Download project backup',exact:true}).count(),0);
 await practice.getByRole('button',{name:'Generate sample cash book',exact:true}).click();
 const totals=practice.getByLabel('Practice totals',{exact:true});
 assert.match(await totals.textContent(),/18,720\.00|18720\.00/);
 assert.match(await practice.textContent(),/52 scheduled meetings/);
 assert.match(await practice.textContent(),/24 register pages/);
 const sampleTables=practice.locator('.bank-register-preview table');
 assert.equal(await sampleTables.count(),2);
 assert.equal(await sampleTables.first().locator('tbody tr').count(),19);
 assert.equal(await sampleTables.first().locator('thead th').count(),9);
 assert.match(await sampleTables.first().textContent(),/প্ৰথম সাপ্তাহিক জমা/);
 assert.equal(await sampleTables.first().locator('tbody tr').last().locator('td').nth(1).textContent(),'মুঠ জমা');
 assert.equal(await sampleTables.last().locator('tbody tr').last().locator('td').nth(1).textContent(),'সৰ্বমুঠ');
 assert.equal(await sampleTables.last().locator('thead th').nth(3).textContent(),'ভাউচাৰ নম্বৰ');
 const month=practice.getByLabel('Practice preview month',{exact:true});
 assert.equal(await month.locator('option').count(),12);
 await month.selectOption('2025-05');
 const sampleDownload=page.waitForEvent('download',{timeout:120000});
 await practice.getByRole('button',{name:'Download sample annual PDF',exact:true}).click();
 const sampleFile=await sampleDownload;
 assert.equal(sampleFile.suggestedFilename(),'SAMPLE-practice-SHG-2025-04.pdf');
 const samplePdf=await readFile(await sampleFile.path());
 assert.equal(samplePdf.subarray(0,4).toString(),'%PDF');
 const sampleCount=await page.evaluate(async base64=>{
   const pdf=await import('/pdf/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.mjs';
   const task=pdf.getDocument({data:Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,isEvalSupported:false});
   try{const doc=await task.promise,v=(await doc.getPage(1)).getViewport({scale:1});return {count:doc.numPages,width:v.width,height:v.height}}finally{await task.destroy()}
 },samplePdf.toString('base64'));
 assert.equal(sampleCount.count,24);assert.ok(Math.abs(sampleCount.width-595.28)<3&&Math.abs(sampleCount.height-841.89)<3);
 await practice.getByRole('button',{name:'Prepare sample PNG',exact:true}).first().click();
 const imageButton=practice.getByRole('button',{name:/^Download SAMPLE-practice-2025-05-receipt-1-1\.png$/});
 await imageButton.waitFor();
 const practiceImageDownload=page.waitForEvent('download');
 await imageButton.click();
 const imageFile=await practiceImageDownload;
 const png=await readFile(await imageFile.path());assert.equal(png.subarray(1,4).toString(),'PNG');
 // Check the downloaded PNG itself. A full-width top border, header
 // baseline and 19 ruled rows should enclose the two money subdivisions.
 const ruledForm=await page.evaluate(async base64=>{
   const png=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
   const bitmap=await createImageBitmap(new Blob([png],{type:'image/png'}));
   const canvas=document.createElement('canvas'),w=canvas.width=bitmap.width,h=canvas.height=bitmap.height;
   try{
     const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
     const pixels=ctx.getImageData(0,0,w,h).data;
     const black=(x,y)=>pixels[(y*w+x)*4]<60;
     const edges=[];let last=-5;
     for(let y=0;y<h;y++){
       let hits=0;
       for(let x=105;x<2375;x+=5)if(black(x,y))hits++;
       if(hits>=440){if(y-last>2)edges.push(y);last=y;}
     }
     const split=[652,829].map(offset=>{
       const x=Math.round(100+2280*offset/1000);
       let upper=0,lower=0;
       for(let y=edges[0]+5;y<edges[1]-5;y++){
         if(black(x-1,y)||black(x,y)){
           if(y<edges[0]+50)upper++;
           else lower++;
         }
       }
       return {upper,lower};
     });
     return {w,h,borders:edges.length,bottom:edges.at(-1),split};
   }finally{bitmap.close();canvas.width=canvas.height=0;}
 },png.toString('base64'));
 assert.equal(ruledForm.w,2480);assert.equal(ruledForm.h,3508);
 assert.equal(ruledForm.borders,21);assert.ok(ruledForm.bottom>3280&&ruledForm.bottom<=3328);
 assert.ok(ruledForm.split.every(s=>s.upper<25&&s.lower>=40));
 console.log('ACCOUNTING_RULED_REGISTER_PASS '+JSON.stringify(ruledForm));
 await practice.getByLabel('Weekly savings per participant (₹)',{exact:true}).fill('40');
 assert.equal(await practice.getByRole('button',{name:'Download sample annual PDF',exact:true}).count(),0);
 await page.getByRole('button',{name:'Return to bookkeeping',exact:true}).click();
 assert.equal(await practice.count(),0);
 await page.getByRole('button',{name:'Open isolated practice generator',exact:true}).click();
 await practice.waitFor();
 assert.equal(await practice.getByLabel('Weekly savings per participant (₹)',{exact:true}).inputValue(),'40');
 assert.equal(await practice.getByRole('button',{name:'Download sample annual PDF',exact:true}).count(),0);
 assert.equal(await practice.getByRole('button',{name:/^Download SAMPLE-practice-/}).count(),0);
 await page.getByRole('button',{name:'Return to bookkeeping',exact:true}).click();
 assert.equal(await practice.count(),0);
 console.log('ACCOUNTING_PRACTICE_COMPONENT_PASS — reopen preserves settings, discards generated report and images, bookkeeping remains separate');
 const afterPractice=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download project backup',exact:true}).click();
 const afterPracticeBackup=JSON.parse(await readFile(await (await afterPractice).path(),'utf8'));
 assert.deepEqual(afterPracticeBackup,channelBackup);
 console.log('ACCOUNTING_PRACTICE_ISOLATION_PASS — actual synthetic annual PDF and PNG, editable settings revoke exports, original journal backup unchanged');





 // Strong synthetic grid evidence produces a suggestion, never an automatic edit.
 await page.reload();await advanced.check();await page.getByText('No posted transactions.').waitFor();
 const tiltedGrid=await page.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=800;c.height=1000;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,800,1000);ctx.fillStyle='#000';
   for(let x=80;x<720;x++)for(let n=0;n<7;n++){const y=Math.round(200+n*100+(x-399.5)*Math.tan(6*Math.PI/180));ctx.fillRect(x,y-1,1,3);}
   return Array.from(new Uint8Array(await (await new Promise(resolve=>c.toBlob(resolve,'image/png'))).arrayBuffer()));
 });
 await page.getByLabel('Select document image').setInputFiles({name:'synthetic-grid-skew.png',mimeType:'image/png',buffer:Buffer.from(tiltedGrid)});
 await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
 const gridSource=await page.getByTestId('source-digest').textContent(),gridPreview=await page.getByTestId('preview-digest').textContent();
 await page.getByRole('button',{name:'Suggest deskew from grid'}).click();
 await page.getByText(/Suggested correction: -6° from 7 thin ruling groups/).waitFor();
 assert.equal(await page.getByLabel('Manual deskew (degrees clockwise)').inputValue(),'-6');
 assert.equal(await page.getByTestId('source-digest').textContent(),gridSource);assert.equal(await page.getByTestId('preview-digest').textContent(),gridPreview);
 await page.getByRole('button',{name:'Apply image preparation'}).click();
 await page.waitForFunction(old=>document.querySelector('[data-testid="preview-digest"]')?.textContent!==old,gridPreview);
 assert.equal(await page.getByTestId('source-digest').textContent(),gridSource);
 await page.getByRole('button',{name:'Clear document image'}).click();
 console.log('ACCOUNTING_GRID_DESKEW_PASS — synthetic ruled page, explicit suggestion and apply, unchanged original identity');

 // Separate degraded printed fixture: faint text and known +6 degree skew.
 // Report both outcomes; no claim of representative photograph/handwriting accuracy.
 await page.reload();await advanced.check();await page.getByText('No posted transactions.').waitFor();
 const degraded=await page.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=1000;c.height=340;
   const ctx=c.getContext('2d');ctx.fillStyle='#d8d2c8';ctx.fillRect(0,0,c.width,c.height);
   ctx.translate(500,170);ctx.rotate(6*Math.PI/180);ctx.font='66px Arial, sans-serif';ctx.fillStyle='#7b756e';ctx.textAlign='center';ctx.fillText('SAVINGS 1000',0,20);
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
   return Array.from(new Uint8Array(await blob.arrayBuffer()));
 });
 await page.getByLabel('Select document image').setInputFiles({name:'synthetic-degraded-printed.png',mimeType:'image/png',buffer:Buffer.from(degraded)});
 await page.getByRole('img',{name:'Prepared document preview'}).waitFor();
 await page.getByLabel('OCR language').selectOption('eng');
 const readPrinted=async()=>{
   await page.getByRole('button',{name:'Recognize text locally'}).click();
   await draft.waitFor({timeout:70000});
   return (await draft.inputValue()).replace(/\s+/g,' ').trim();
 };
 const beforeEnhancement=await readPrinted();
 await page.getByLabel('Manual deskew (degrees clockwise)').fill('-6');
 await page.getByLabel('Contrast (%)').fill('150');
 await page.getByText('Convert to grayscale').click();
 await page.getByLabel('Black and white threshold (0 disables)').fill('155');
 await page.getByRole('button',{name:'Apply image preparation'}).click();
 await page.getByText('Source: 1000 × 340 pixels · Preview: 1031 × 443 pixels').waitFor();
 const afterEnhancement=await readPrinted();
 console.log('ACCOUNTING_DEGRADED_PRINT_BENCHMARK '+JSON.stringify({expected:'SAVINGS 1000',before:beforeEnhancement,after:afterEnhancement,exactBefore:beforeEnhancement==='SAVINGS 1000',exactAfter:afterEnhancement==='SAVINGS 1000',imageSha256:createHash('sha256').update(Buffer.from(degraded)).digest('hex'),scope:'one synthetic low-contrast tilted printed sample'}));
 await page.getByText('No posted transactions.').waitFor();
 await page.getByRole('button',{name:'Clear document image'}).click();



 assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0,'unexpected browser storage');
 for(const p of runtimeProof)if(p.status==='exact-embedded-binary-omitted')assert.ok(!requested.has('/ocr/'+p.binaryPath),'browser requested omitted external WASM');
 assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);assert.deepEqual(violations,[],'CSP violations in actual browser acceptance');
 console.log('ACCOUNTING_STATIC_HEADERS_BROWSER_PASS — enforced candidate CSP with OCR, exports and offline tests');
 console.log('ACCOUNTING_CANDIDATE_BROWSER_PASS');
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
