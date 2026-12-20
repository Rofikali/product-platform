// Local review packages. No platform calls, provider credentials or uploads.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstat,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {PUBLIC_FILES,SHELL_PATHS} from '../../public/static-assets.js';
import {checkIntegrity} from '../shell-integrity.mjs';
import {files,readAssets,verify} from './assets.mjs';
import {edition,policy,server} from './edition.mjs';
import {partName,PART_BYTES} from './model-parts.mjs';

const publicDir=fileURLToPath(new URL('../../public/',import.meta.url));
const digest=b=>createHash('sha256').update(b).digest('hex');
const json=value=>JSON.stringify(value,null,2)+'\n';
const limit=25*1024*1024;
const speechHeaders={...policy,'X-Robots-Tag':'noindex, nofollow'};
const headers='/*\n'+Object.entries(speechHeaders).map(([k,v])=>'  '+k+': '+v+'\n').join('');
const stages=['writing','speech'];

export async function writingFiles(){
 await checkIntegrity();
 assert.equal(PUBLIC_FILES.length,18);
 assert.equal(SHELL_PATHS.length,15);
 assert.deepEqual((await readdir(publicDir)).sort(),[...PUBLIC_FILES].sort());
 const result=new Map();
 for(const name of PUBLIC_FILES){
  const path=join(publicDir,name);
  assert.ok((await lstat(path)).isFile());
  result.set(name,await readFile(path));
 }
 const rules=result.get('_headers').toString();
 assert.match(rules,/^  Permissions-Policy: microphone=\(\),/m);
 assert.match(rules,/^  X-Robots-Tag: noindex, nofollow$/m);
 assert.doesNotMatch(rules,/wasm-unsafe-eval/);
 return result;
}

export function splitModel(bytes){
 const parts=new Map(),digests=[];
 for(let start=0;start<bytes.length;start+=PART_BYTES){
  const data=bytes.subarray(start,start+PART_BYTES),sha=digest(data);
  parts.set(partName(digests.length,sha),data);
  digests.push(sha);
 }
 return {parts,layout:{bytes:bytes.length,digests}};
}

export async function speechFiles(){
 const binary=await readAssets();
 const model=verify(binary.get('/model_cpu_int8.onnx'),files[0]);
 const {parts,layout}=splitModel(model);
 const downloadMB=Math.ceil([...binary.values()].reduce((n,b)=>n+b.length,0)/1e6);
 const app=await edition({downloadMB});
 const result=new Map([['_headers',headers]]);
 for(const [route,data] of app)result.set(route==='/'?'index.html':route.slice(1),data);
 for(const file of ['id2token.json','ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm'])
  result.set(file,binary.get('/'+file));
 result.set('model-source.mjs',"import {loadParts} from './model-parts.mjs';\n"+
  'const layout='+JSON.stringify(layout)+';\n'+
  'export const modelSource=(remember,progress)=>loadParts(layout,remember,progress);\n');
 for(const [path,bytes] of parts)result.set(path,bytes);
 return result;
}

export function inventory(assets){
 assert.ok(assets.size>0&&assets.size<=20000);
 const records=[];
 for(const name of [...assets.keys()].sort()){
  assert.match(name,/^(?:_headers|[a-z0-9][a-z0-9.-]*\.(?:html|js|mjs|webmanifest|json|svg|css|bin|wasm))$/);
  const data=assets.get(name),bytes=Buffer.byteLength(data);
  assert.ok(bytes>0&&bytes<=limit,'Static asset outside Cloudflare limits: '+name);
  records.push({name,bytes,sha256:digest(data)});
 }
 return records;
}

export async function build(stage,target){
 assert.ok(stages.includes(stage));
 const assets=stage==='writing'?await writingFiles():await speechFiles();
 const records=inventory(assets);
 const config={name:'pp-review-language-'+stage,compatibility_date:'2026-12-01',
  workers_dev:false,preview_urls:false,
  assets:{directory:'./public',html_handling:'auto-trailing-slash',not_found_handling:'none'}};
 // Refuse existing targets including symlinks. Never delete a caller's directory.
 await mkdir(target,{mode:0o700});
 const dir=join(target,'public');
 await mkdir(dir);
 const write=(file,data)=>writeFile(file,data,{flag:'wx'});
 await write(join(target,'wrangler.json'),json(config));
 for(const [name,bytes] of assets)await write(join(dir,name),bytes);
 const receipt={stage,publicationAuthorized:false,configSha256:digest(json(config)),records};
 await write(join(target,'review.json'),json(receipt));
 const snapshot=await readBack(target,receipt);
 console.log('LANGUAGE_STATIC_PASS',JSON.stringify({stage,files:records.length,
  bytes:records.reduce((n,r)=>n+r.bytes,0),largest:Math.max(...records.map(r=>r.bytes)),
  parts:records.filter(r=>r.name.endsWith('.bin')).length,receipt:digest(json(receipt))}));
 return snapshot;
}

export async function readBack(target,receipt){
 const dir=join(target,'public');
 assert.equal(await readFile(join(target,'review.json'),'utf8'),json(receipt));
 assert.equal(digest(await readFile(join(target,'wrangler.json'))),receipt.configSha256);
 assert.deepEqual((await readdir(dir)).sort(),receipt.records.map(r=>r.name));
 const data=new Map(),model=createHash('sha256');
 for(const {name,bytes,sha256} of receipt.records){
  const path=join(dir,name),stat=await lstat(path);
  assert.ok(stat.isFile()&&stat.size===bytes&&bytes<=limit);
  const buffer=await readFile(path);
  assert.equal(digest(buffer),sha256);
  if(name.endsWith('.bin'))model.update(buffer);
  if(name!=='_headers')data.set(name==='index.html'?'/':'/'+name,buffer);
  else if(receipt.stage==='speech')assert.equal(buffer.toString(),headers);
 }
 if(receipt.stage==='speech')assert.equal(model.digest('hex'),files[0].sha);
 return data;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [stage,directory,mode,...extra]=process.argv.slice(2);
 if(!stages.includes(stage)||!directory||extra.length||
   (mode!==undefined&&(stage!=='speech'||mode!=='--preview')))
  throw Error('Use build-static.mjs writing NEW_DIR or build-static.mjs speech NEW_DIR [--preview]');
 const data=await build(stage,resolve(directory));
 if(mode){
  server(data,speechHeaders).listen(8092,'127.0.0.1',()=>console.log('Static speech · http://127.0.0.1:8092/'));
 }
}
