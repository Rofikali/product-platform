import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,isAbsolute,relative} from 'node:path';
import {pathToFileURL} from 'node:url';

const pdfVersion='6.5.438',playwrightVersion='1.65.2',maxBytes=12*1024*1024;
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out=process.argv[2];
assert.equal(process.argv.length,3);
assert.ok(isAbsolute(out)&&resolve(out)===out&&relative(root,out).startsWith('../'),'evidence must be outside checkout');
assert.equal(process.version,'v24.23.0');
assert.equal(execFileSync('pnpm',['--version'],{encoding:'utf8'}).trim(),'12.26.0');
const guarded=['pnpm-lock.yaml','pnpm-workspace.yaml','apps/accounting-platform/package.json','migration/accounting-workspace-verified/pin.json','migration/accounting-workspace-verified/pnpm-lock.yaml','migration/accounting-workspace-verified/pnpm-workspace.yaml'];
const before=guarded.map(p=>hash(readFileSync(p)));
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.match(checkout,/^[a-f0-9]{40}$/);
const work=mkdtempSync(join(tmpdir(),'accounting-pdf-eval-'));
const run=args=>execFileSync('pnpm',args,{cwd:work,stdio:'inherit',timeout:240000});
const manifest={name:'accounting-pdf-evaluation',private:true,type:'module',packageManager:'pnpm@12.26.0',dependencies:{'pdfjs-dist':pdfVersion},devDependencies:{playwright:playwrightVersion}};
let browser,server;
function readBounded(path,limit){
 const st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=limit);
 const bytes=readFileSync(path);assert.equal(bytes.length,st.size);return bytes;
}
// Independent synthetic image-only PDF with one RGB image per page.
function fixture(colors){
 const objects=['<< /Type /Catalog /Pages 2 0 R >>',''];
 const kids=[];
 for(const rgb of colors){
   const id=objects.length+1;kids.push(id+' 0 R');
   const stream='q 200 0 0 300 0 0 cm /Im0 Do Q',pixels=rgb+'>';
   objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 300] /Resources << /XObject << /Im0 '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>',
    '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream',
    '<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /ASCIIHexDecode /Length '+pixels.length+' >>\nstream\n'+pixels+'\nendstream');
 }
 objects[1]='<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>';
 let pdf='%PDF-1.7\n';const offsets=[0];
 for(const [i,obj] of objects.entries()){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';}
 const xref=pdf.length;
 pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return [...Buffer.from(pdf,'ascii')];
}

const probe="import * as pdf from '/pdf.mjs';\n(function browserProbe({getDocument,GlobalWorkerOptions,AnnotationMode,version}){\n GlobalWorkerOptions.workerSrc='/pdf.worker.mjs';\n window.pdfVersion=version;\n window.renderEvaluation=async(bytes)=>{\n  if(!(bytes instanceof Uint8Array)||bytes.byteLength<8||bytes.byteLength>12*1024*1024)throw Error('PDF_INPUT_LIMIT');\n  if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('PDF_SIGNATURE');\n  const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');\n  const parentSha256=await digest(bytes);\n  const task=getDocument({data:bytes,disableAutoFetch:true,disableRange:true,disableStream:true,enableXfa:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true,maxImageSize:8000000,canvasMaxAreaInBytes:32000000,isOffscreenCanvasSupported:false,isImageDecoderSupported:false,disableWorkerRendering:true,isEvalSupported:false});\n  let timer,render,canvas;\n  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('PDF_TIMEOUT')),15000)});\n  task.onPassword=()=>{void task.destroy().catch(()=>{});};\n  const bounded=p=>Promise.race([p,timeout]);\n  try{\n   const doc=await bounded(task.promise);\n   if(!Number.isInteger(doc.numPages)||doc.numPages<1||doc.numPages>2)throw Error('PDF_PAGE_LIMIT');\n   const pages=[];\n   for(let index=1;index<=doc.numPages;index++){\n    const page=await bounded(doc.getPage(index)),viewport=page.getViewport({scale:2});\n    const width=Math.ceil(viewport.width),height=Math.ceil(viewport.height);\n    if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>4096||height>4096||width*height>8000000)throw Error('PDF_RASTER_LIMIT');\n    canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;\n    render=page.render({canvas,viewport,annotationMode:AnnotationMode.DISABLE});\n    await bounded(render.promise);\n    const rgba=[...canvas.getContext('2d').getImageData(width>>1,height>>1,1,1).data];\n    const png=await bounded(new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('PDF_PNG')),'image/png')));\n    if(png.size<8||png.size>12*1024*1024)throw Error('PDF_PNG_LIMIT');\n    pages.push({index,width,height,rgba,pngSha256:await digest(await png.arrayBuffer()),bytes:png.size});\n    render=null;page.cleanup();canvas.width=canvas.height=0;canvas=null;\n   }\n   return {parentSha256,pages};\n  }finally{clearTimeout(timer);if(render)render.cancel();if(canvas)canvas.width=canvas.height=0;await task.destroy();}\n };\n})(pdf);\n";

try{
 writeFileSync(join(work,'package.json'),JSON.stringify(manifest,null,2)+'\n');
 writeFileSync(join(work,'pnpm-workspace.yaml'),JSON.stringify({packages:[],ignoreScripts:true,strictPeerDependencies:true,allowBuilds:{},minimumReleaseAgeStrict:true})+'\n');
 run(['install','--lockfile-only','--ignore-scripts','--strict-peer-dependencies']);
 const lock=readBounded(join(work,'pnpm-lock.yaml'),1024*1024);
 run(['install','--frozen-lockfile','--ignore-scripts','--strict-peer-dependencies']);
 assert.equal(hash(readFileSync(join(work,'pnpm-lock.yaml'))),hash(lock));
 run(['audit','--audit-level','low']);
 run(['exec','playwright','install','chromium']);
 const pkg=join(work,'node_modules','pdfjs-dist');
 const meta=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8'));
 assert.equal(meta.name,'pdfjs-dist');assert.equal(meta.version,pdfVersion);assert.equal(meta.license,'Apache-2.0');
 const assets=new Map();
 for(const name of ['pdf.mjs','pdf.worker.mjs'])assets.set('/'+name,readBounded(join(pkg,'build',name),25*1024*1024));
 const license=readBounded(join(pkg,'LICENSE'),65536);
 assert.match(license.toString('utf8'),/Apache License/);
 const inventory=[...assets].map(([path,bytes])=>({path,bytes:bytes.length,sha256:hash(bytes)}));
 const total=inventory.reduce((n,a)=>n+a.bytes,0);assert.ok(total<=25*1024*1024);
 assets.set('/',Buffer.from('<!doctype html><meta charset="utf-8"><title>Isolated PDF evaluation</title><script type="module" src="/probe.mjs"></script>'));
 assets.set('/probe.mjs',Buffer.from(probe));
 const seen=new Set(),unknown=[];
 const csp="default-src 'none'; script-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; font-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
 server=createServer((req,res)=>{
   const path=req.url;seen.add(path);
   if(req.method!=='GET'||!assets.has(path)){unknown.push(path);res.writeHead(404);res.end();return;}
   res.writeHead(200,{'Content-Type':path==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8','Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(assets.get(path));
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 const origin='http://127.0.0.1:'+server.address().port;
 const {chromium}=await import(pathToFileURL(join(work,'node_modules/playwright/index.mjs')).href);
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({serviceWorkers:'block'}),external=[],violations=[];
 await context.route('**/*',route=>{if(new URL(route.request().url()).origin===origin)return route.continue();external.push(route.request().url());return route.abort()});
 await context.exposeBinding('recordViolation',(_,v)=>violations.push(v));
 await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.recordViolation(e.violatedDirective)));
 const page=await context.newPage();
 await page.goto(origin);
 await page.waitForFunction(()=>typeof window.renderEvaluation==='function');
 assert.equal(await page.evaluate(()=>window.pdfVersion),pdfVersion);
 const render=bytes=>page.evaluate(data=>window.renderEvaluation(new Uint8Array(data)),bytes);
 const source=fixture(['ff0000','0000ff']);
 const result=await render(source);
 assert.equal(result.parentSha256,hash(Buffer.from(source)));
 assert.deepEqual(result.pages.map(p=>[p.index,p.width,p.height,p.rgba]),[[1,400,600,[255,0,0,255]],[2,400,600,[0,0,255,255]]]);
 assert.notEqual(result.pages[0].pngSha256,result.pages[1].pngSha256);
 await assert.rejects(render(fixture(['ff0000','00ff00','0000ff'])),/PDF_PAGE_LIMIT/);
 await assert.rejects(render([...Buffer.from('not a PDF')]),/PDF_SIGNATURE/);
 await assert.rejects(render([...Buffer.from('%PDF-1.7\nbroken\n')]));
 await assert.rejects(page.evaluate(n=>window.renderEvaluation(new Uint8Array(n)),maxBytes+1),/PDF_INPUT_LIMIT/);
 assert.ok(seen.has('/pdf.worker.mjs'),'local worker not requested');
 assert.deepEqual(external,[]);assert.deepEqual(violations,[]);assert.deepEqual(unknown.filter(p=>p!=='/favicon.ico'),[]);
 await context.close();
 assert.deepEqual(guarded.map(p=>hash(readFileSync(p))),before,'accepted workspace changed');
 mkdirSync(out,{mode:0o700});
 writeFileSync(join(out,'pnpm-lock.yaml'),lock,{flag:'wx'});
 writeFileSync(join(out,'package.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
 writeFileSync(join(out,'pnpm-workspace.yaml'),readFileSync(join(work,'pnpm-workspace.yaml')),{flag:'wx'});
 writeFileSync(join(out,'pdfjs-LICENSE.txt'),license,{flag:'wx'});
 const evidence={schema:1,status:'isolated-evaluation-not-runtime-admission',checkout,pdfVersion,playwrightVersion,node:process.version,lockSha256:hash(lock),licenseSha256:hash(license),inventory,totalBytes:total,syntheticRasterPages:result.pages,syntheticParentSha256:result.parentSha256,checks:['frozen-install','audit-low','local-worker','strict-csp','two-page-raster-order','page-limit','malformed-and-signature-rejection','input-byte-limit','accepted-workspace-unchanged'],limitations:['No real scanned document or production OCR integration.','No complex codec, encrypted-file, hostile corpus, cross-browser or physical-device acceptance.','Standalone lock is not the Accounting workspace lock.'],publicationAuthorized:false};
 writeFileSync(join(out,'receipt.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
 console.log('ACCOUNTING_PDF_ISOLATED_EVALUATION_PASS '+JSON.stringify({checkout,pdfVersion,lockSha256:evidence.lockSha256,totalBytes:total,publicationAuthorized:false}));
}finally{if(browser)await browser.close();if(server)await new Promise(ok=>server.close(ok));rmSync(work,{recursive:true,force:true});}
