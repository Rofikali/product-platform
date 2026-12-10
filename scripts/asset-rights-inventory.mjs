import assert from 'node:assert/strict';
import {lstatSync,readFileSync,writeFileSync} from 'node:fs';
import {join,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
import {buildReleaseReview} from './consolidated-release-review.mjs';
import {buildProvenance} from './release-asset-provenance.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const encode=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
const hex=(b,n)=>b.subarray(0,n).toString('hex');
const ascii=(b,a,z)=>b.subarray(a,z).toString('ascii');
export function identifyFormat(path,bytes){
 const ext=extname(path).toLowerCase();
 const expected={'.woff':'woff','.woff2':'woff2','.ttf':'truetype','.otf':'opentype','.ttc':'font-collection','.wasm':'wasm','.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.gif':'gif','.webp':'webp','.ico':'ico','.pdf':'pdf','.zip':'zip'}[ext]??null;
 let signature=null;
 if(hex(bytes,8)==='89504e470d0a1a0a')signature='png';
 else if(hex(bytes,3)==='ffd8ff')signature='jpeg';
 else if(['GIF87a','GIF89a'].includes(ascii(bytes,0,6)))signature='gif';
 else if(ascii(bytes,0,4)==='RIFF'&&ascii(bytes,8,12)==='WEBP')signature='webp';
 else if(hex(bytes,4)==='00000100')signature='ico';
 else if(ascii(bytes,0,4)==='wOFF')signature='woff';
 else if(ascii(bytes,0,4)==='wOF2')signature='woff2';
 else if(hex(bytes,4)==='00010000'||ascii(bytes,0,4)==='true')signature='truetype';
 else if(ascii(bytes,0,4)==='OTTO')signature='opentype';
 else if(ascii(bytes,0,4)==='ttcf')signature='font-collection';
 else if(hex(bytes,4)==='0061736d')signature='wasm';
 else if(ascii(bytes,0,5)==='%PDF-')signature='pdf';
 else if(['504b0304','504b0506','504b0708'].includes(hex(bytes,4)))signature='zip';
 let category;
 if(['woff','woff2','truetype','opentype','font-collection'].includes(signature??expected))category='font';
 else if((signature??expected)==='wasm')category='wasm';
 else if(['png','jpeg','gif','webp','ico'].includes(signature??expected)||['.svg','.avif','.bmp'].includes(ext))category='image';
 else if(['pdf','zip'].includes(signature??expected)||['.docx','.xlsx','.odt'].includes(ext))category='document-or-archive';
 else if(['.js','.mjs','.cjs','.css','.html','.htm'].includes(ext))category='web-code-or-markup';
 else if(['.json','.csv','.tsv','.xml','.txt','.md','.webmanifest'].includes(ext))category='data-or-text';
 else if(path==='_headers'||path==='_redirects')category='provider-policy';
 else category='unclassified';
 return {category,extension:ext||null,signature,signatureStatus:expected?(expected===signature?'matches-extension':'extension-signature-mismatch'):(signature?'signature-without-matching-extension':'not-signature-checked')};
}
export function makeRow(row,bytes){
 assert.equal(bytes.length,row.bytes);assert.equal(digest(bytes),row.sha256,'asset content changed: '+row.path);
 const format=identifyFormat(row.path,bytes);
 const obligation=row.classification==='generated-license-report'?'review-license-text-and-distribution':row.classification==='generated-security-policy'?'review-provider-policy':({font:'verify-font-redistribution-and-notices',wasm:'verify-wasm-provenance-and-license',image:'verify-image-origin-and-rights','document-or-archive':'verify-contained-content-and-rights','data-or-text':'verify-data-text-and-embedded-content-rights','web-code-or-markup':'verify-source-bundle-and-embedded-content-rights','provider-policy':'review-provider-policy',unclassified:'identify-format-and-rights'}[format.category]);
 return {path:row.path,bytes:row.bytes,sha256:row.sha256,sourcePath:row.sourcePath,classification:row.classification,...format,reviewTask:obligation,reviewStatus:'pending-review'};
}
function read(path,max=25*1024*1024){const s=lstatSync(path);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size<=max);const b=readFileSync(path);assert.equal(b.length,s.size);return b;}
export function buildRightsInventory(base=root){
 const release=buildReleaseReview(base),dist=join(base,'dist'),source=join(dist,'unified-products'),provider=join(dist,'cloudflare-review');
 const releaseBytes=read(join(dist,'release-review.json'),1024*1024);assert.deepEqual(releaseBytes,encode(release));
 const provenance=buildProvenance(source,provider,base),products={};
 for(const [id,product] of Object.entries(provenance.products)){
  const rows=product.rows.map(row=>makeRow(row,read(join(source,id,'public',row.path))));
  const categories={},reviewTasks={};
  for(const row of rows){categories[row.category]=(categories[row.category]??0)+1;reviewTasks[row.reviewTask]=(reviewTasks[row.reviewTask]??0)+1;}
  assert.equal(rows.length,release.products[id].unified.files);
  products[id]={staticSha256:product.unifiedStaticSha256,files:rows.length,categories,reviewTasks,signatureMismatches:rows.filter(r=>r.signatureStatus==='extension-signature-mismatch').length,rows};
 }
 return {schema:1,status:'asset-rights-review-pending',checkoutCommit:release.checkoutCommit,lockSha256:release.lockSha256,releaseReviewSha256:digest(releaseBytes),publicationAuthorized:false,products,limitations:['Signature checks identify selected formats only, not full parsing, security or rights clearance.','All rows remain pending including exact imported files; no authorship, permission or absence of embedded assets is inferred.','Generated provider-only configuration and detached headers are covered by the bound release review, not by the unified static asset inventory.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,3);assert.ok(['write','verify'].includes(process.argv[2]));
 const out=join(root,'dist','asset-rights-inventory.json'),record=buildRightsInventory(),bytes=encode(record);assert.ok(bytes.length<=1024*1024);
 if(process.argv[2]==='write')writeFileSync(out,bytes,{flag:'wx'});else assert.deepEqual(read(out,1024*1024),bytes);
 console.log('ASSET_RIGHTS_INVENTORY '+JSON.stringify({sha256:digest(bytes),products:Object.fromEntries(Object.entries(record.products).map(([id,p])=>[id,{files:p.files,categories:p.categories,signatureMismatches:p.signatureMismatches}])),publicationAuthorized:false}));
}
