import assert from 'node:assert/strict';
import {existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,writeFileSync,rmSync,mkdtempSync,renameSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {inventory} from './product-workspace.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const products=Object.freeze([
 {id:'imgengine-free',name:'IMGENGINE Free',description:'Resize, crop, compress and convert images, make photo sheets and PDFs.',port:4101},
 {id:'language-platform',name:'Language Platform',description:'Write in Assamese and English, use document tools and export your text.',port:4102},
 {id:'design-platform',name:'Design Platform',description:'Create exam papers and shop banners with a template-driven editor.',port:4103}
]);
export const headers="/*\n  Content-Security-Policy: default-src 'none'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; object-src 'none'\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Robots-Tag: noindex, nofollow\n";
export function renderPortal(){
 const cards=products.map(p=>`<article class="pp-card pp-stack"><h2>${p.name}</h2><p>${p.description}</p><a class="pp-link" href="http://127.0.0.1:${p.port}/" rel="noreferrer">Open ${p.name}</a></article>`).join('\n');
 return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Product Platform — local review</title><link rel="stylesheet" href="./styles.css"><link rel="stylesheet" href="./portal.css"></head><body class="pp-ui"><main class="pp-container pp-stack"><header><p class="pp-muted">LOCAL REVIEW · NOT PUBLISHED</p><h1>Product Platform</h1><p>Three independent, browser-local products.</p></header><p>Start the corresponding local product preview before opening it. Each product has a separate origin; this directory does not embed or share document or image data.</p><nav class="pp-grid" aria-label="Products">${cards}</nav><footer class="pp-muted">Development candidate. No account, analytics or shared storage in this launcher.</footer></main></body></html>\n`;
}
export function buildPortal(out,source=root){
 assert.ok(!existsSync(out),'portal output already exists');
 const parent=resolve(out,'..'),s=lstatSync(parent);assert.ok(s.isDirectory()&&!s.isSymbolicLink());
 const pending=mkdtempSync(join(parent,'.portal-'));
 try{
  const write=(name,bytes)=>writeFileSync(join(pending,name),bytes,{flag:'wx'});
  for(const name of ['tokens.css','styles.css']){
   const path=join(source,'packages/design-system',name),st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size<=65536);
   write(name,readFileSync(path));
  }
  write('index.html',renderPortal());write('_headers',headers);
  write('portal.css','body{margin:0;min-height:100vh}main{padding-block:2rem}h1,h2,p{margin:0}h1{font-size:clamp(2rem,5vw,3rem)}nav a{display:inline-flex;align-items:center;min-height:44px}footer{padding-block:1rem}\n');
  const summary=inventory(pending);assert.equal(summary.files,5);
  assert.ok(!existsSync(out));renameSync(pending,out);assert.deepEqual(inventory(out),summary);return summary;
 }finally{if(existsSync(pending))rmSync(pending,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,2);const dist=join(root,'dist');if(!existsSync(dist))mkdirSync(dist);const summary=buildPortal(join(dist,'product-portal'));
 console.log('PRODUCT_PORTAL '+JSON.stringify({...summary,status:'local-review-not-release-approved'}));
}
