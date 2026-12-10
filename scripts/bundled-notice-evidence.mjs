import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './scoped-transfer-lib.mjs';
import {mainViteSection,parsePdfWorkerReport} from './pdf-worker-notice-evidence.mjs';
import {verifyUnifiedProducts} from './unified-product-export.mjs';
const namePattern=/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i;
const versionPattern=/^[0-9][a-z0-9.+-]{0,127}$/i;
const key=r=>r.name+'@'+r.version;
export function transformDesignNoticeReport(text){
 const marker='export default defineNuxtConfig({';
 assert.equal(text.split(marker).length,2);assert.ok(!/\bbuild:\s*\{\s*license:/.test(text));
 return text.replace(marker,marker+"\n  // Emit the browser-bundled license report in the canonical static build.\n  vite: { build: { license: { fileName: '_nuxt/third-party-licenses.json' } } },");
}
export function enableDesignNoticeReport(path){
 const st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size<=65536);
 writeFileSync(path,transformDesignNoticeReport(readFileSync(path,'utf8')));
}
function normalize(rows){
 assert.ok(Array.isArray(rows)&&rows.length>0&&rows.length<=1000);
 const ids=new Set();
 return rows.map(r=>{
  assert.ok(r&&namePattern.test(r.name)&&versionPattern.test(r.version)&&typeof r.name==='string'&&typeof r.version==='string');
  assert.ok(!ids.has(key(r)));ids.add(key(r));
  assert.ok(r.identifier===undefined||typeof r.identifier==='string'&&r.identifier.length<=256);
  assert.ok(r.text===undefined||typeof r.text==='string'&&Buffer.byteLength(r.text)<=1024*1024);
  const notice=r.text?.trim()??'';
  return {name:r.name,version:r.version,identifier:r.identifier??null,noticeTextPresent:notice.length>0,noticeTextSha256:notice?digest(Buffer.from(notice)):null};
 }).sort((a,b)=>key(a).localeCompare(key(b),'en'));
}
export function parseViteJson(bytes){assert.ok(bytes.length>0&&bytes.length<=4*1024*1024);return normalize(JSON.parse(bytes));}
export function parseViteMarkdown(bytes){
 assert.ok(bytes.length>0&&bytes.length<=4*1024*1024);
 const text=mainViteSection(bytes).toString('utf8'),prefix='# Licenses\n\nThe app bundles dependencies which contain the following licenses:\n';
 assert.ok(text.startsWith(prefix),'unexpected Vite license report format');
 const body=text.slice(prefix.length);
 const matches=[...body.matchAll(/^## ((?:@[a-z0-9._-]+\/)?[a-z0-9._-]+) - ([0-9][a-z0-9.+-]{0,127})(?: \(([^\r\n]{1,256})\))?$/gmi)];
 assert.ok(matches.length>0&&body.slice(0,matches[0].index).trim()==='');
 return normalize(matches.map((m,i)=>({name:m[1],version:m[2],identifier:m[3],text:body.slice(m.index+m[0].length,matches[i+1]?.index??body.length).trim()})));
}
export function reconcileBundle(rows,installed){
 const byId=new Map(installed.map(r=>[key(r),r]));
 assert.equal(byId.size,installed.length);
 return rows.map(r=>{
  const item=byId.get(key(r));assert.ok(item,'bundle identity missing from installed census: '+key(r));
  const hasInstalledNotice=item.notices.length>0;
  return {...r,installedLicense:item.license,installedConventionalNotice:hasInstalledNotice,reviewStatus:r.noticeTextPresent&&hasInstalledNotice?'text-present-review-required':'notice-gap-review-required'};
 });
}
function regular(path){const st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=4*1024*1024);return readFileSync(path);}
export function writeBundleEvidence(dir,installed,out){
 const original=verifyUnifiedProducts(dir);
 const products={};
 for(const [id,path,parser] of [['imgengine-free','_nuxt/third-party-licenses.txt',parseViteMarkdown],['design-platform','_nuxt/third-party-licenses.json',parseViteJson]]){
  const bytes=regular(join(dir,id,'public',path)),rows=reconcileBundle(parser(bytes),installed);
  products[id]={staticSha256:original.products[id].static.sha256,reportPath:path,reportSha256:digest(bytes),reportedIdentities:rows.length,reportedNoticeGaps:rows.filter(r=>r.reviewStatus==='notice-gap-review-required').length,rows};
  if(id==='imgengine-free'){
   const pdf=parsePdfWorkerReport(bytes,regular(join(dir,id,'public','_nuxt/Adobe-Core14-MustRead.html.txt')));
   const workerRows=reconcileBundle(pdf.rows,installed);
   for(const row of workerRows)assert.equal(row.installedLicense,row.identifier);
   products[id].pdfWorker={...pdf,rows:workerRows};
   console.log('PDF_WORKER_NOTICE_CENSUS '+JSON.stringify({identities:workerRows.length,fontMetrics:pdf.fontMetricNames.length,gaps:workerRows.filter(r=>r.reviewStatus==='notice-gap-review-required').length,status:'review-required'}));
  }
  console.log('BUNDLED_NOTICE_CENSUS '+JSON.stringify({product:id,identities:rows.length,gaps:products[id].reportedNoticeGaps,status:'vite-reported-not-clearance'}));
  for(const row of rows.filter(r=>r.reviewStatus==='notice-gap-review-required'))console.log('BUNDLED_NOTICE_GAP '+JSON.stringify({product:id,name:row.name,version:row.version,identifier:row.identifier,noticeTextPresent:row.noticeTextPresent,installedConventionalNotice:row.installedConventionalNotice}));
 }
 products['language-platform']={staticSha256:original.products['language-platform'].static.sha256,status:'direct-static-source-and-asset-review-required'};
 assert.deepEqual(verifyUnifiedProducts(dir),original);
 const report={schema:1,status:'bundle-evidence-not-redistribution-clearance',checkoutCommit:original.checkoutCommit,lockSha256:original.lockSha256,sourceReceiptSha256:digest(regular(join(dir,'receipt.json'))),limitations:['Vite chunk-module license report only; does not prove full shipped dependency attribution.','CSS imports, copied assets, generated code, vendored source, embedded data and fonts require separate review.','No missing identity may be declared build-only solely because it is absent from a Vite report.'],products};
 const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n');assert.ok(bytes.length<=1024*1024);writeFileSync(out,bytes,{flag:'wx'});
 console.log('BUNDLED_NOTICE_EVIDENCE '+JSON.stringify({sha256:digest(bytes),bytes:bytes.length,status:report.status}));return report;
}
