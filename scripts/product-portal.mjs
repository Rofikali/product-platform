import assert from 'node:assert/strict';
import {existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,writeFileSync,rmSync,mkdtempSync,renameSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {inventory} from './product-workspace.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const products=Object.freeze([
 {id:'imgengine-free',name:'IMGENGINE Free',description:'Resize, crop, compress and convert images, make photo sheets and PDFs.',dataBehavior:'Selected images are processed in your browser; use downloads to keep results.',port:4101},
 {id:'language-platform',name:'Language Platform',description:'Write in Assamese and English, use document tools and export your text.',dataBehavior:'Documents and custom dictionaries are not automatically saved. Optional offline tools cache application files only.',port:4102},
 {id:'design-platform',name:'Design Platform',description:'Create exam papers and shop banners with a template-driven editor.',dataBehavior:'The current design can remain in this browser after closing the tab. Export a copy before clearing site data.',port:4103}
]);
export const headers="/*\n  Content-Security-Policy: default-src 'none'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; object-src 'none'\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Robots-Tag: noindex, nofollow\n";
export function validateHostedOrigins(origins){
 assert.ok(origins&&Object.getPrototypeOf(origins)===Object.prototype,'expected origin object');
 const keys=['design-platform','imgengine-free','language-platform','product-portal'];
 assert.deepEqual(Object.keys(origins).sort(),keys);
 const seen=new Set();
 for(const key of keys){
  const raw=origins[key];assert.ok(typeof raw==='string'&&raw.length<=253);
  const u=new URL(raw);
  assert.equal(u.protocol,'https:');assert.equal(u.origin,raw,'canonical HTTPS origin without path, query, credentials or port required');
  assert.ok(!u.port&&!u.username&&!u.password&&!u.search&&!u.hash);
  const labels=u.hostname.split('.');
  assert.ok(labels.length>=2&&labels.every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))&&/^[a-z][a-z0-9-]*$/.test(labels.at(-1))&&!['localhost','local','internal','test'].includes(labels.at(-1)),'expected DNS hostname');
  assert.ok(!seen.has(raw),'product origins must be distinct');seen.add(raw);
 }
 return origins;
}
export function renderPortal(origins=null){
 const hosted=origins!==null;
 if(hosted)validateHostedOrigins(origins);
 // Only the four Workers Static Assets targets use the visitor-facing launcher.
 const workers=hosted&&Object.values(origins).every(url=>new URL(url).hostname.endsWith('.workers.dev'));
 const cards=products.map(p=>`<article class="pp-card pp-stack"><h2>${p.name}</h2><p>${p.description}</p><p class="pp-muted">${p.dataBehavior}</p><a class="pp-link pp-button" href="${hosted?origins[p.id]:`http://127.0.0.1:${p.port}`}/" rel="noreferrer">Open ${p.name}</a></article>`).join('\n');
 const title=workers?'Free tools for images, writing and design':hosted?'hosted review':'local review';
 const label=workers?'Free browser tools':hosted?'HOSTED CANDIDATE · NOT AUTHORIZED':'LOCAL REVIEW · NOT PUBLISHED';
 const intro=workers?'Choose a tool to work with files on this device. No sign-in required.':
  hosted?'Review configuration only. Confirm the destinations before publication.':'Start the corresponding local product preview before opening it.';
 return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Product Platform — ${title}</title><link rel="stylesheet" href="./styles.css"><link rel="stylesheet" href="./portal.css"></head><body class="pp-ui"><main class="pp-container pp-stack"><header class="pp-stack">
<p class="pp-muted eyebrow">${label}</p>
<h1>Product Platform</h1>
<p>${intro}</p>
</header>
<nav class="pp-grid" aria-label="Products">${cards}</nav>
<footer class="pp-muted">Each tool opens on its own site. This page does not collect or share your files.</footer></main></body></html>\n`;
}
export function buildPortal(out,source=root,origins=null){
 assert.ok(!existsSync(out),'portal output already exists');
 const parent=resolve(out,'..'),s=lstatSync(parent);assert.ok(s.isDirectory()&&!s.isSymbolicLink());
 const pending=mkdtempSync(join(parent,'.portal-'));
 try{
  const write=(name,bytes)=>writeFileSync(join(pending,name),bytes,{flag:'wx'});
  for(const name of ['tokens.css','styles.css']){
   const path=join(source,'packages/design-system',name),st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size<=65536);
   write(name,readFileSync(path));
  }
  write('index.html',renderPortal(origins));write('_headers',headers);
  write('portal.css',`body{margin:0;min-height:100vh}
main{padding-block:clamp(1.5rem,7vw,5rem);gap:2rem}
header{gap:.5rem}
h1,h2,p{margin:0}
h1{font-size:clamp(2rem,6vw,3.75rem);letter-spacing:-.04em;line-height:1.1}
h2{font-size:1.3rem;line-height:1.3}
.eyebrow{font-weight:700;font-size:.85rem;letter-spacing:.1em;text-transform:uppercase;color:var(--pp-accent)}
article{grid-template-rows:auto auto 1fr auto;border-top:4px solid var(--pp-accent);padding:1.25rem}
article .pp-muted,footer{font-size:var(--pp-text-sm)}
nav a{min-height:44px;text-decoration:none}
footer{padding-block:1rem;border-top:1px solid var(--pp-border)}
`);
  const summary=inventory(pending);assert.equal(summary.files,5);
  assert.ok(!existsSync(out));renameSync(pending,out);assert.deepEqual(inventory(out),summary);return summary;
 }finally{if(existsSync(pending))rmSync(pending,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,2);const dist=join(root,'dist');if(!existsSync(dist))mkdirSync(dist);const summary=buildPortal(join(dist,'product-portal'));
 console.log('PRODUCT_PORTAL '+JSON.stringify({...summary,status:'local-review-not-release-approved'}));
}
