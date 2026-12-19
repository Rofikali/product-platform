// Only explicit preparation uses the network. No downloads at startup or from the UI.
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createReadStream,createWriteStream} from 'node:fs';
import {mkdir,readFile,rename,rm} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {pathToFileURL} from 'node:url';

const model='https://huggingface.co/aaiiaxom/indicconformer-assamese-onnx-int8/resolve/171389d94c147c2af165ba2e34e52c1d6457e0c0/';
export const directory=join(homedir(),'.cache','language-platform','assamese-v1');
export const files=Object.freeze([
 {name:'model_cpu_int8.onnx',url:model+'model_cpu_int8.onnx',max:198777538,
  sha:'2357d51e3fc52757f6a4eeea9937279761b9a4aee3a015ff4e26d9c376564865'},
 {name:'id2token.json',url:model+'id2token.json',max:4812,
  sha:'f7e09798ed8c4ba88288acbf2ba58f5b3d448081a9b033bd388ab42bd4d02008'},
 {name:'runtime.tgz',url:'https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.24.3.tgz',
  max:64*1024*1024,sha:'d521349a11a1f6012ce6b21fcdafce310b3111bbb7552a1d1f7dcb2714b76d78'}
]);
const digest=b=>createHash('sha256').update(b).digest('hex');
export function verify(bytes,file){
 if(bytes.length>file.max||digest(bytes)!==file.sha)throw new Error('Invalid '+file.name);
 return bytes;
}
export async function prepare(){
 await mkdir(directory,{mode:0o700,recursive:true});
 for(const file of files){
  const path=join(directory,file.name);
  try{
   const hash=createHash('sha256');
   for await(const chunk of createReadStream(path))hash.update(chunk);
   if(hash.digest('hex')===file.sha){console.log('Verified existing',file.name);continue;}
  }catch(e){if(e.code!=='ENOENT')throw e;}
  console.log('Preparing',file.name);
  let ok=false;
  for(let attempt=0;attempt<3&&!ok;attempt++){
   const tmp=path+'.'+randomUUID(),hash=createHash('sha256');
   let bytes=0;
   try{
    const response=await fetch(file.url,{signal:AbortSignal.timeout(180000)});
    if(!response.ok||!response.url.startsWith('https:'))throw new Error('Download failed');
    await pipeline(response.body,new Transform({transform(chunk,enc,next){
     bytes+=chunk.length;
     if(bytes>file.max)return next(new Error('Unexpected size'));
     hash.update(chunk);next(null,chunk);
    }}),createWriteStream(tmp,{flags:'wx',mode:0o600}));
    if(hash.digest('hex')!==file.sha)throw new Error('Checksum mismatch');
    await rename(tmp,path);ok=true;console.log('Verified',file.name,bytes);
   }catch{
    if(attempt===2)throw new Error('Could not prepare verified '+file.name+'. Check connectivity and free disk space.');
    await new Promise(r=>setTimeout(r,1000*(attempt+1)));
   }finally{await rm(tmp,{force:true});}
  }
 }
}

// Keep verified bytes in memory so a later cache change cannot affect this server.
// Extract just three regular distribution members from the pinned npm archive.
export async function readAssets(){
 const result=new Map();
 for(const file of files){
  const bytes=verify(await readFile(join(directory,file.name)),file);
  if(file.name!=='runtime.tgz'){result.set('/'+file.name,bytes);continue;}
  for(const name of ['ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm']){
   const data=execFileSync('tar',['-xzOf','-','package/dist/'+name],
    {input:bytes,maxBuffer:20*1024*1024,timeout:30000});
   if(!data.length)throw new Error('Runtime file is empty');
   result.set('/'+name,data);
  }
 }
 return result;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(process.argv.length!==3||process.argv[2]!=='--prepare')throw new Error('Use node assets.mjs --prepare to download the verified speech files.');
 await prepare();
}
