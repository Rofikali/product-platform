import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {safePath} from './scoped-transfer-lib.mjs';
const sha=/^[0-9a-f]{40}$/;
const names=['_headers','app.js','document-search.js','document-templates.js','documents.js','docx-export.js','icon.svg','index.html','keyboard.js','manifest.webmanifest','offline-policy.js','offline.js','shell-integrity.js','static-assets.js','style.css','sw.js','text.js','transliteration.js'];
const gates=['selectedContentScanner','rightsAndNotices','dependencyAndTestClosure','publicTransferImplementation','exactPublicationApproval'];
export function verifyReview(m,inventory,closure){
 assert.equal(m.schema,1);assert.equal(m.status,'owner-authorized-direction-review-pending-no-import');
 assert.equal(m.destination,'Rofikali/product-platform');assert.equal(m.visibility,'public');
 for(const k of ['paidServicesAuthorized','sourceHistoryAuthorized','productionDeploymentAuthorized'])assert.equal(m[k],false);
 assert.equal(m.source,'language-platform');assert.equal(inventory.name,m.source);assert.equal(closure.source,m.source);
 for(const k of ['commit','tree']){assert.match(m[k],sha);assert.equal(m[k],inventory[k]);assert.equal(m[k],closure[k]);}
 assert.deepEqual(Object.keys(m.gates).sort(),[...gates].sort());
 for(const k of gates)assert.equal(m.gates[k],'pending','review manifest cannot authorize publication');
 const expected=['SOURCE-LICENSE.md',...names.map(n=>'public/'+n)].sort();
 assert.deepEqual(m.files.map(f=>safePath(f.path)).sort(),expected);
 const inv=new Map(inventory.entries.map(x=>[x[0],x]));
 const reviewed=new Map(closure.records.map(x=>[x.path,x]));
 for(const f of m.files){
  const i=inv.get(f.path),c=reviewed.get(f.path);
  assert.ok(i&&c);assert.equal(i[3],'candidate:web');
  assert.equal(f.mode,'100644');assert.equal(i[1],f.mode);assert.equal(c.mode,f.mode);
  assert.match(f.sha,sha);assert.equal(i[2],f.sha);assert.equal(c.blob,f.sha);
  assert.ok(Number.isSafeInteger(f.size)&&f.size>0&&f.size<=1024*1024);
 }
 assert.ok(m.files.reduce((n,f)=>n+f.size,0)<=4*1024*1024);
 return {sources:[{name:m.source,files:m.files.map(f=>({path:f.path}))}]};
}
function main(){
 const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
 const selection=verifyReview(read('migration/public-language-review.json'),read('migration/scope/language-platform.json'),read('migration/scope/language-writing-closure.json'));
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--selection');
 if(args.length)console.log(JSON.stringify(selection,null,2));
 else console.log('Language public review set: 19 exact metadata paths; no source transfer or approval.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
