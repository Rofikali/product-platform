import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const hash=b=>createHash('sha256').update(b).digest('hex');
const required=['index.html','_headers','accounting-offline-worker.js','ocr/manifest.json','ocr/eng.traineddata.gz','ocr/asm.traineddata.gz'];
const regular=(path,limit)=>{
 const st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=limit,'invalid package file');
 const data=readFileSync(path);assert.equal(data.length,st.size);return data;
};
const keys=(x,wanted)=>{assert.ok(x&&typeof x==='object'&&!Array.isArray(x));assert.deepEqual(Object.keys(x).sort(),[...wanted].sort());};
export function verifyStaticCandidate(directory,expectedCommit,expectedInventorySha256){
 assert.match(expectedCommit,/^[a-f0-9]{40}$/);
 assert.match(expectedInventorySha256,/^[a-f0-9]{64}$/);
 const root=resolve(directory),st=lstatSync(root);
 assert.ok(st.isDirectory()&&!st.isSymbolicLink(),'candidate must be a regular directory');
 assert.deepEqual(readdirSync(root).sort(),['public','static-inventory.json','wrangler.candidate.json']);
 const publicDir=join(root,'public'),pub=lstatSync(publicDir);
 assert.ok(pub.isDirectory()&&!pub.isSymbolicLink(),'invalid public directory');
 const meta=JSON.parse(regular(join(root,'static-inventory.json'),1024*1024).toString('utf8'));
 keys(meta,['schema','status','checkoutCommit','publicationAuthorized','assetCount','totalBytes','largestAsset','inventorySha256','files']);
 assert.equal(meta.schema,1);
 assert.equal(meta.status,'local-static-development-candidate-not-release-approved');
 assert.equal(meta.publicationAuthorized,false);
 assert.equal(meta.checkoutCommit,expectedCommit,'checkout mismatch');
 assert.equal(meta.inventorySha256,expectedInventorySha256,'independently supplied digest mismatch');
 assert.ok(Array.isArray(meta.files)&&meta.files.length>0&&meta.files.length<=2000);
 assert.equal(meta.assetCount,meta.files.length);
 const files=[];let totalBytes=0,largest={path:'',bytes:0};
 function walk(dir,prefix=''){
   for(const name of readdirSync(dir).sort()){
     assert.match(name,/^[A-Za-z0-9_.-]+$/);assert.ok(!name.startsWith('.'));
     const file=join(dir,name),path=prefix+name,stat=lstatSync(file);
     assert.ok(!stat.isSymbolicLink(),'symlink in candidate');
     if(stat.isDirectory()){assert.ok(readdirSync(file).length>0,'empty directory in candidate');walk(file,path+'/');}
     else{
       assert.ok(!path.endsWith('.map'),'source map in candidate');
       const data=regular(file,25*1024*1024);
       const row={path,bytes:data.length,sha256:hash(data)};
       files.push(row);totalBytes+=row.bytes;
       assert.ok(files.length<=2000&&totalBytes<=80*1024*1024,'candidate budget exceeded');
       if(row.bytes>largest.bytes)largest=row;
     }
   }
 }
 walk(publicDir);
 for(const name of required)assert.ok(files.some(x=>x.path===name),'missing required asset');
 assert.deepEqual(files,meta.files,'static file inventory mismatch');
 assert.equal(totalBytes,meta.totalBytes);assert.deepEqual(largest,meta.largestAsset);
 assert.equal(hash(JSON.stringify(files)),expectedInventorySha256,'asset digest mismatch');
 const template=JSON.parse(regular(join(root,'wrangler.candidate.json'),16384).toString('utf8'));
 assert.deepEqual(template,{name:'accounting-platform-candidate',compatibility_date:'2026-12-14',workers_dev:false,preview_urls:false,assets:{directory:'./public',not_found_handling:'none'}},'unsafe or changed provider template');
 const headerText=regular(join(publicDir,'_headers'),16384).toString('utf8').trimEnd().split('\n');
 assert.equal(headerText.shift(),'/*');assert.equal(headerText.length,7);
 const headers=Object.fromEntries(headerText.map(line=>{
   const m=/^  ([A-Za-z-]+): (.+)$/.exec(line);
   assert.ok(m&&line.length<=2000,'invalid header');return [m[1],m[2]];
 }));
 keys(headers,['Content-Security-Policy','X-Content-Type-Options','X-Frame-Options','Referrer-Policy','Permissions-Policy','X-Robots-Tag','Cache-Control']);
 assert.equal(headers['X-Content-Type-Options'],'nosniff');
 assert.equal(headers['X-Frame-Options'],'DENY');
 assert.equal(headers['Referrer-Policy'],'no-referrer');
 assert.equal(headers['Permissions-Policy'],'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
 assert.equal(headers['X-Robots-Tag'],'noindex, nofollow');assert.equal(headers['Cache-Control'],'no-cache');
 // Reconstruct the exact generated script hash allowlist from the exported HTML.
 const hashes=new Set();
 for(const file of files.filter(x=>x.path.endsWith('.html'))){
   const html=regular(join(publicDir,file.path),25*1024*1024).toString('utf8').replace(/\r\n?/g,'\n');
   for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
     if(!/\bsrc\s*=/i.test(m[1])&&m[2].trim())hashes.add("'sha256-"+createHash('sha256').update(m[2]).digest('base64')+"'");
   }
 }
 const csp=["default-src 'none'","script-src 'self' 'wasm-unsafe-eval' "+[...hashes].sort().join(' '),"style-src 'self' 'unsafe-inline'","img-src 'self' blob: data:","font-src 'self' data:","connect-src 'self' blob:","worker-src 'self'","object-src 'none'","base-uri 'none'","form-action 'none'","frame-ancestors 'none'"].map(x=>x.trim()).join('; ');
 assert.equal(headers['Content-Security-Policy'],csp,'CSP does not match exact exported HTML');
 // The provider consumes _headers; the service worker must not fetch it.
 const worker=regular(join(publicDir,'accounting-offline-worker.js'),1024*1024).toString('utf8');
 const manifestLine=worker.split('\n')[1];
 assert.ok(manifestLine?.startsWith('const OFFLINE_ASSETS=')&&manifestLine.endsWith(';'),'missing offline manifest');
 const offline=JSON.parse(manifestLine.slice('const OFFLINE_ASSETS='.length,-1));
 assert.deepEqual(offline,files.filter(x=>x.path!=='_headers'&&x.path!=='accounting-offline-worker.js').map(x=>({...x,path:'/'+x.path})),'offline manifest differs from verified public assets');
 return {schema:1,status:'verified-local-candidate-not-release-approved',checkoutCommit:expectedCommit,inventorySha256:expectedInventorySha256,assetCount:files.length,totalBytes,largestAsset:largest,templateSha256:hash(regular(join(root,'wrangler.candidate.json'),16384)),publicationAuthorized:false};
}
// Reopen only an existing private export with the independently recorded
// evidence packet hash and exact current checkout. Never infer trust from the
// candidate inventory alone; this is local integrity, not a signed approval.
export function verifyReusableCandidate(work,expectedCommit,expectedPacketSha256){
 assert.match(expectedCommit,/^[a-f0-9]{40}$/);
 assert.match(expectedPacketSha256,/^[a-f0-9]{64}$/);
 assert.equal(resolve(work),work,'reuse requires normalized absolute run directory');
 const root=lstatSync(work);assert.ok(root.isDirectory()&&!root.isSymbolicLink(),'invalid run directory');
 const evidence=join(work,'evidence'),ev=lstatSync(evidence);
 assert.ok(ev.isDirectory()&&!ev.isSymbolicLink(),'invalid evidence directory');
 const packetBytes=regular(join(evidence,'accounting-release-evidence.json'),65536);
 assert.equal(hash(packetBytes),expectedPacketSha256,'recorded evidence packet hash mismatch');
 const packet=JSON.parse(packetBytes.toString('utf8'));
 assert.equal(packet.schema,1);
 assert.equal(packet.status,'technical-candidate-evidence-not-release-approval');
 assert.equal(packet.publicationAuthorized,false);
 assert.equal(packet.checkoutCommit,expectedCommit,'reuse requires exact checkout; rebuild after changing main');
 assert.match(packet.inventorySha256,/^[a-f0-9]{64}$/);
 assert.ok(Array.isArray(packet.observations?.checks)&&packet.observations.checks.includes('ACCOUNTING_CANDIDATE_BROWSER_PASS'),'missing browser acceptance');
 const candidate=join(work,'candidate');
 for(const name of ['static-inventory.json','wrangler.candidate.json']){
   const expected=packet.evidenceSha256?.[name];assert.match(expected,/^[a-f0-9]{64}$/);
   const evidenceBytes=regular(join(evidence,name),1024*1024),candidateBytes=regular(join(candidate,name),1024*1024);
   assert.equal(hash(evidenceBytes),expected,'separate evidence mismatch');
   assert.deepEqual(candidateBytes,evidenceBytes,'candidate metadata differs from separate evidence');
 }
 const receipt=verifyStaticCandidate(candidate,expectedCommit,packet.inventorySha256);
 assert.equal(receipt.assetCount,packet.assetCount);assert.equal(receipt.totalBytes,packet.totalBytes);
 assert.deepEqual(receipt.largestAsset,packet.largestAsset);
 return {...receipt,evidencePacketSha256:expectedPacketSha256};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);
 if(args[0]==='--reuse'){
   assert.equal(args.length,4,'usage: verify --reuse WORK EXPECTED_COMMIT EXPECTED_PACKET_SHA256');
   console.log('ACCOUNTING_REUSABLE_CANDIDATE_PASS '+JSON.stringify(verifyReusableCandidate(...args.slice(1))));
 }else{
   assert.equal(args.length,3,'usage: verify DIR EXPECTED_COMMIT EXPECTED_INVENTORY_SHA256');
   console.log('ACCOUNTING_PORTABLE_CANDIDATE_PASS '+JSON.stringify(verifyStaticCandidate(...args)));
 }
}
