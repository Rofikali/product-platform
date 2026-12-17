import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,lstatSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,isAbsolute,relative} from 'node:path';
import {pathToFileURL} from 'node:url';

const version='5.0.0-release.1',playwrightVersion='1.65.2';
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out=process.argv[2];
assert.equal(process.argv.length,3);
assert.ok(isAbsolute(out)&&resolve(out)===out&&relative(root,out).startsWith('../'),'evidence must be outside checkout');
assert.equal(process.version,'v24.23.0');
assert.equal(execFileSync('pnpm',['--version'],{encoding:'utf8'}).trim(),'12.26.0');
const guarded=['pnpm-lock.yaml','pnpm-workspace.yaml','apps/accounting-platform/package.json','migration/accounting-workspace-verified/pin.json','migration/accounting-workspace-verified/pnpm-lock.yaml','migration/accounting-workspace-verified/pnpm-workspace.yaml'];
const before=guarded.map(p=>hash(readFileSync(p))),checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.match(checkout,/^[a-f0-9]{40}$/);
const work=mkdtempSync(join(tmpdir(),'accounting-opencv-eval-'));
const run=args=>execFileSync('pnpm',args,{cwd:work,stdio:'inherit',timeout:240000});
const manifest={name:'accounting-opencv-evaluation',private:true,type:'module',packageManager:'pnpm@12.26.0',dependencies:{'@techstark/opencv-js':version,'tesseract.js':'7.0.0','tesseract.js-core':'7.0.0','@tesseract.js-data/eng':'1.0.0','@tesseract.js-data/asm':'1.0.0','@fontsource/noto-sans-bengali':'5.2.11'},devDependencies:{playwright:playwrightVersion}};
let browser,server;
function readBounded(path,limit){
 const st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=limit);
 const bytes=readFileSync(path);assert.equal(bytes.length,st.size);return bytes;
}
function probe(){
 const deadline=(p,ms,label)=>{let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label)),ms)})]).finally(()=>clearTimeout(timer));};
 const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 const normalize=s=>s.normalize('NFC').replace(/\s+/gu,' ').trim();
 const digits=s=>normalize(s).replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c))).match(/\d+(?:\.\d+)?/g)??[];
 function edits(a,b){
   const x=Array.from(a),y=Array.from(b);let row=Array.from({length:y.length+1},(_,i)=>i);
   for(const [i,c] of x.entries()){const next=[i+1];for(let j=0;j<y.length;j++)next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+(c===y[j]?0:1)));row=next;}
   return row[y.length];
 }
 const modes=['original','grayscale','median-otsu','gaussian-adaptive','morph-open'];
 const samples=[
   {id:'eng-clean',lang:'eng',truth:'SAVINGS 1000',degraded:false},
   {id:'eng-degraded',lang:'eng',truth:'BALANCE 125.00',degraded:true},
   {id:'asm-clean',lang:'asm',truth:'জমা ১০০০',degraded:false},
   {id:'asm-degraded',lang:'asm',truth:'খৰচ ২৫০',degraded:true}
 ];
 function makeSample(sample){
   const c=document.createElement('canvas');c.width=1000;c.height=340;const ctx=c.getContext('2d',{willReadFrequently:true});
   ctx.fillStyle=sample.degraded?'#d8d2c8':'#fff';ctx.fillRect(0,0,c.width,c.height);
   ctx.fillStyle=sample.degraded?'#77716a':'#111';ctx.font=sample.lang==='asm'?'68px Evaluation Assamese':'66px Arial';ctx.textAlign='center';
   ctx.save();ctx.translate(500,170);if(sample.degraded)ctx.rotate(3*Math.PI/180);ctx.fillText(sample.truth,0,20);ctx.restore();
   const img=ctx.getImageData(0,0,c.width,c.height);
   if(sample.degraded){let seed=12345;for(let i=0;i<img.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;if(seed%233===0){const color=seed&256?50:245;img.data[i]=img.data[i+1]=img.data[i+2]=color;}}}
   return img;
 }
 function transform(cv,input,mode){
   if(mode==='original')return input;
   const mats=[];const keep=m=>{mats.push(m);return m;};
   try{
     const src=keep(cv.matFromImageData(input)),gray=keep(new cv.Mat()),dst=keep(new cv.Mat());
     cv.cvtColor(src,gray,cv.COLOR_RGBA2GRAY);
     let output=gray;
     if(mode==='median-otsu'){
       const clean=keep(new cv.Mat());cv.medianBlur(gray,clean,3);cv.threshold(clean,dst,0,255,cv.THRESH_BINARY|cv.THRESH_OTSU);output=dst;
     }else if(mode==='gaussian-adaptive'){
       const clean=keep(new cv.Mat());cv.GaussianBlur(gray,clean,new cv.Size(3,3),0);cv.adaptiveThreshold(clean,dst,255,cv.ADAPTIVE_THRESH_GAUSSIAN_C,cv.THRESH_BINARY,31,8);output=dst;
     }else if(mode==='morph-open'){
       const binary=keep(new cv.Mat()),kernel=keep(cv.getStructuringElement(cv.MORPH_RECT,new cv.Size(2,2)));
       cv.threshold(gray,binary,0,255,cv.THRESH_BINARY_INV|cv.THRESH_OTSU);
       cv.morphologyEx(binary,dst,cv.MORPH_OPEN,kernel);
       cv.bitwise_not(dst,dst);output=dst;
     }
     if(output.rows!==input.height||output.cols!==input.width||output.data.length!==input.width*input.height)throw Error('CV_OUTPUT_SHAPE');
     const rgba=new Uint8ClampedArray(input.width*input.height*4);
     for(let i=0;i<output.data.length;i++){rgba[i*4]=rgba[i*4+1]=rgba[i*4+2]=output.data[i];rgba[i*4+3]=255;}
     return new ImageData(rgba,input.width,input.height);
   }finally{for(const mat of mats.reverse())mat.delete();}
 }
 window.runOpenCvEvaluation=async()=>{
   const t0=performance.now();let cv=window.cv;
   if(cv instanceof Promise)cv=await deadline(cv,30000,'CV_INIT_TIMEOUT');
   else if(!cv?.Mat){await deadline(new Promise(ok=>{if(!cv)throw Error('CV_MODULE');cv.onRuntimeInitialized=ok;}),30000,'CV_INIT_TIMEOUT');}
   if(typeof cv?.Mat!=='function')throw Error('CV_MODULE');
   const build=cv.getBuildInformation(),loadMs=performance.now()-t0;
   const font=new FontFace('Evaluation Assamese','url(/font.woff2)');document.fonts.add(await font.load());
   const results=[];
   for(const lang of ['eng','asm']){
     const worker=await deadline(Tesseract.createWorker(lang,1,{workerPath:location.origin+'/ocr/worker.min.js',corePath:location.origin+'/ocr/',langPath:location.origin+'/ocr',workerBlobURL:false,cacheMethod:'none',gzip:true}),30000,'OCR_INIT_TIMEOUT');
     try{
       await worker.setParameters({tessedit_pageseg_mode:'7'});
       for(const sample of samples.filter(s=>s.lang===lang)){
         const input=makeSample(sample),sourceSha256=await sha(input.data.buffer),items=[];
         for(const mode of modes){
           const t1=performance.now(),processed=transform(cv,input,mode),preprocessMs=performance.now()-t1;
           const outputSha256=await sha(processed.data.buffer);
           const canvas=document.createElement('canvas');canvas.width=processed.width;canvas.height=processed.height;
           canvas.getContext('2d').putImageData(processed,0,0);
           const t2=performance.now();
           try{
             const value=await deadline(worker.recognize(canvas,{}, {text:true}),30000,'OCR_RECOGNITION_TIMEOUT'),text=normalize(value.data.text);
             items.push({mode,recognized:text,characterEdits:edits(normalize(sample.truth),text),referenceCharacters:Array.from(normalize(sample.truth)).length,numericExact:JSON.stringify(digits(sample.truth))===JSON.stringify(digits(text)),preprocessMs,recognitionMs:performance.now()-t2,outputSha256});
           }finally{canvas.width=canvas.height=0;}
         }
         if(await sha(input.data.buffer)!==sourceSha256)throw Error('CV_SOURCE_MUTATION');
         results.push({id:sample.id,lang,expected:sample.truth,sourceSha256,items});
       }
     }finally{await worker.terminate();}
   }
   return {build,loadMs,results};
 };
}
try{
 writeFileSync(join(work,'package.json'),JSON.stringify(manifest,null,2)+'\n');
 writeFileSync(join(work,'pnpm-workspace.yaml'),JSON.stringify({packages:[],ignoreScripts:true,strictPeerDependencies:true,allowBuilds:{},minimumReleaseAgeStrict:true})+'\n');
 run(['install','--lockfile-only','--ignore-scripts','--strict-peer-dependencies']);
 const lock=readBounded(join(work,'pnpm-lock.yaml'),1024*1024);
 run(['install','--frozen-lockfile','--ignore-scripts','--strict-peer-dependencies']);
 assert.equal(hash(readFileSync(join(work,'pnpm-lock.yaml'))),hash(lock));
 run(['audit','--audit-level','low']);run(['exec','playwright','install','chromium']);
 const pkg=join(work,'node_modules','@techstark/opencv-js'),meta=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8'));
 assert.equal(meta.name,'@techstark/opencv-js');assert.equal(meta.version,version);assert.equal(meta.license,'Apache-2.0');
 const license=readBounded(join(pkg,'LICENSE'),65536);assert.match(license.toString('utf8'),/Apache License/);
 const assets=new Map(),m=join(work,'node_modules');
 const add=(url,pkg,path,limit=25*1024*1024)=>assets.set(url,readBounded(join(m,pkg,path),limit));
 add('/opencv.js','@techstark/opencv-js','dist/opencv.js');
 add('/tesseract.min.js','tesseract.js','dist/tesseract.min.js');
 add('/ocr/worker.min.js','tesseract.js','dist/worker.min.js');
 for(const variant of ['tesseract-core-lstm','tesseract-core-simd-lstm','tesseract-core-relaxedsimd-lstm'])for(const extension of ['.wasm.js','.wasm'])add('/ocr/'+variant+extension,'tesseract.js-core',variant+extension);
 for(const lang of ['eng','asm'])add('/ocr/'+lang+'.traineddata.gz','@tesseract.js-data/'+lang,'4.0.0_best_int/'+lang+'.traineddata.gz');
 add('/font.woff2','@fontsource/noto-sans-bengali','files/noto-sans-bengali-bengali-400-normal.woff2');
 const inventory=[...assets].map(([path,bytes])=>({path,bytes:bytes.length,sha256:hash(bytes)}));
 const cvAsset=inventory.find(a=>a.path==='/opencv.js');assert.ok(cvAsset.bytes<=25*1024*1024);
 assets.set('/',Buffer.from('<!doctype html><meta charset="utf-8"><title>Isolated OpenCV evaluation</title><script src="/opencv.js"></script><script src="/tesseract.min.js"></script><script src="/probe.js"></script>'));
 assets.set('/probe.js',Buffer.from('('+probe.toString()+')();'));
 const unknown=[],external=[],violations=[],errors=[];
 const csp="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; img-src 'self' blob: data:; font-src 'self'; style-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
 server=createServer((req,res)=>{
   const p=req.url;if(req.method!=='GET'||!assets.has(p)){unknown.push(p);res.writeHead(404);res.end();return;}
   const type=p==='/'?'text/html; charset=utf-8':p.endsWith('.wasm')?'application/wasm':p.endsWith('.js')?'text/javascript; charset=utf-8':p.endsWith('.woff2')?'font/woff2':'application/octet-stream';
   res.writeHead(200,{'Content-Type':type,'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(assets.get(p));
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 const origin='http://127.0.0.1:'+server.address().port,{chromium}=await import(pathToFileURL(join(work,'node_modules/playwright/index.mjs')).href);
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({serviceWorkers:'block'});
 await context.route('**/*',route=>{if(new URL(route.request().url()).origin===origin)return route.continue();external.push(route.request().url());return route.abort()});
 await context.exposeBinding('recordViolation',(_,v)=>violations.push(v));
 await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.recordViolation(e.violatedDirective)));
 const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));await page.goto(origin);
 await page.waitForFunction(()=>typeof window.runOpenCvEvaluation==='function');
 let result;
 try{result=await page.evaluate(()=>window.runOpenCvEvaluation());}
 catch(error){
   // Preserve negative evaluation evidence without accepting the dependency,
   // relaxing CSP, or changing the nonzero workflow exit.
   const dynamicExecutionBlocked=String(error).includes('unsafe-eval')&&/Content Security Policy/i.test(String(error));
   assert.deepEqual(guarded.map(p=>hash(readFileSync(p))),before,'accepted workspace changed');
   mkdirSync(out,{mode:0o700});
   for(const [name,bytes] of [['pnpm-lock.yaml',lock],['package.json',JSON.stringify(manifest,null,2)+'\n'],['pnpm-workspace.yaml',readFileSync(join(work,'pnpm-workspace.yaml'))],['opencv-LICENSE.txt',license]])writeFileSync(join(out,name),bytes,{flag:'wx'});
   const patch=join(pkg,'dist','opencv.js.patch');if(existsSync(patch))writeFileSync(join(out,'opencv.js.patch'),readBounded(patch,65536),{flag:'wx'});
   const blocked={schema:1,status:'blocked-not-runtime-admitted',checkout,version,node:process.version,lockSha256:hash(lock),licenseSha256:hash(license),opencvAssetBytes:cvAsset.bytes,inventory,reason:dynamicExecutionBlocked?'CV_DYNAMIC_EXECUTION_BLOCKED_BY_CSP':'CV_BROWSER_EVALUATION_FAILED',violatedDirectives:[...new Set(violations)],ocrComparisonsCompleted:false,publicationAuthorized:false};
   writeFileSync(join(out,'receipt.json'),JSON.stringify(blocked,null,2)+'\n',{flag:'wx'});
   console.log('ACCOUNTING_OPENCV_ISOLATED_EVALUATION_BLOCKED '+JSON.stringify({checkout,version,opencvAssetBytes:cvAsset.bytes,reason:blocked.reason,publicationAuthorized:false}));
   throw error;
 }
 assert.match(result.build,/5\.0\.0/);assert.equal(result.results.length,4);
 for(const sample of result.results){
   assert.equal(sample.items.length,5);assert.equal(sample.items[0].outputSha256,sample.sourceSha256);
   assert.ok(sample.items.every(x=>Number.isSafeInteger(x.characterEdits)&&x.characterEdits>=0&&Number.isFinite(x.preprocessMs)&&Number.isFinite(x.recognitionMs)));
 }
 assert.deepEqual(external,[]);assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);assert.deepEqual(unknown.filter(p=>p!=='/favicon.ico'),[]);
 await context.close();
 assert.deepEqual(guarded.map(p=>hash(readFileSync(p))),before,'accepted workspace changed');
 mkdirSync(out,{mode:0o700});
 for(const [name,bytes] of [['pnpm-lock.yaml',lock],['package.json',JSON.stringify(manifest,null,2)+'\n'],['pnpm-workspace.yaml',readFileSync(join(work,'pnpm-workspace.yaml'))],['opencv-LICENSE.txt',license]])writeFileSync(join(out,name),bytes,{flag:'wx'});
 const patch=join(pkg,'dist','opencv.js.patch');if(existsSync(patch))writeFileSync(join(out,'opencv.js.patch'),readBounded(patch,65536),{flag:'wx'});
 const evidence={schema:1,status:'isolated-evaluation-not-runtime-admission',checkout,version,playwrightVersion,node:process.version,lockSha256:hash(lock),licenseSha256:hash(license),inventory,opencvAssetBytes:cvAsset.bytes,scope:'Four synthetic printed lines, two English/two Assamese, original and four independent preprocessing candidates; no private document.',build:result.build,loadMs:result.loadMs,results:result.results,checks:['frozen-install','audit-low','local-browser','strict-csp','source-immutability','matrix-delete-finally','bounded-fixtures','accepted-workspace-unchanged'],limitations:['Third-party prebuilt wrapper; complete upstream byte/rebuild, transitive component license, CVE and candidate dependency admission not established.','Four synthetic printed lines are not representative bank statements or handwriting.','No automatic filter adoption, peak-memory claim or runtime admission.'],publicationAuthorized:false};
 writeFileSync(join(out,'receipt.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
 console.log('ACCOUNTING_OPENCV_ISOLATED_EVALUATION_PASS '+JSON.stringify({checkout,version,opencvAssetBytes:cvAsset.bytes,lockSha256:evidence.lockSha256,results:result.results,publicationAuthorized:false}));
}finally{if(browser)await browser.close();if(server)await new Promise(ok=>server.close(ok));rmSync(work,{recursive:true,force:true});}
