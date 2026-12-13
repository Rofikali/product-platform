import {createWorkerExecutor} from '@product-platform/web-workers';
import {ImageToolError} from './index.mjs';
import {pack,unpack} from './worker-protocol.mjs';
const LIMIT=16*1024*1024, OVERHEAD=2052;
const MIMES=['image/png','image/jpeg','image/webp'];
const ERRORS=['INVALID_OPTIONS','INVALID_HEADER','UNSUPPORTED_JPEG','DIMENSION_LIMIT','PIXEL_LIMIT','UNAVAILABLE','INPUT_REJECTED','DECODE_FAILED','DIMENSION_MISMATCH','ENCODE_FAILED','OUTPUT_TOO_LARGE','PROCESS_FAILED'];
const KEYS=['maxPixels','maxSide','maxInputBytes','maxOutputBytes','crop','width','height','rotation','format','quality','deskew','contrast','threshold','grayscale'];
function optionsSnapshot(options){
 if(!options||typeof options!=='object'||Array.isArray(options)||Object.keys(options).some(k=>!KEYS.includes(k)))throw new ImageToolError('INVALID_OPTIONS');
 const copy={};
 for(const k of KEYS){
  const v=options[k];if(v===undefined)continue;
  if(k==='crop'){
   if(!v||typeof v!=='object'||Object.keys(v).some(x=>!['x','y','width','height'].includes(x)))throw new ImageToolError('INVALID_OPTIONS');
   copy.crop={};for(const x of ['x','y','width','height']){if(!Number.isSafeInteger(v[x]))throw new ImageToolError('INVALID_OPTIONS');copy.crop[x]=v[x];}
  }else if(k==='format'){if(!MIMES.includes(v))throw new ImageToolError('INVALID_OPTIONS');copy[k]=v;}
  else if(k==='grayscale'){if(typeof v!=='boolean')throw new ImageToolError('INVALID_OPTIONS');copy[k]=v;}
  else{if(typeof v!=='number'||!Number.isFinite(v))throw new ImageToolError('INVALID_OPTIONS');copy[k]=v;}
 }
 for(const k of ['maxInputBytes','maxOutputBytes']){
  if(copy[k]!==undefined&&(!Number.isSafeInteger(copy[k])||copy[k]<1||copy[k]>LIMIT))throw new ImageToolError('INVALID_OPTIONS');
  copy[k]=Math.min(copy[k]??LIMIT,LIMIT-OVERHEAD);
 }
 return copy;
}
/** Caller supplies a trusted, statically bundled worker module URL. */
export function createImageWorker(workerPath,{concurrency=1,timeoutMs=15000}={}){
 const executor=createWorkerExecutor(workerPath,{concurrency,timeoutMs});
 let preparing=0;
 return Object.freeze({
  async transform(blob,options={}, {signal}={}){
   if(executor.closed)throw new ImageToolError('PROCESS_FAILED');
   if(signal?.aborted)throw new DOMException('Aborted','AbortError');
   const snapshot=optionsSnapshot(options);
   if(!(blob instanceof Blob)||!blob.size||blob.size>snapshot.maxInputBytes)throw new ImageToolError('INPUT_REJECTED');
   if(preparing+executor.activeCount>=concurrency)throw new ImageToolError('PROCESS_FAILED');
   preparing++;
   let input;
   try{input=pack({version:1,mime:blob.type,options:snapshot},await blob.arrayBuffer());}
   finally{preparing--;}
   const response=await executor.run(input,{signal});
   let parsed;
   try{parsed=unpack(response);}catch{throw new ImageToolError('PROCESS_FAILED');}
   const {meta,payload}=parsed;
   if(meta.version!==1)throw new ImageToolError('PROCESS_FAILED');
   if(meta.ok===false&&ERRORS.includes(meta.code)&&payload.byteLength===0)throw new ImageToolError(meta.code);
   if(meta.ok!==true||!MIMES.includes(meta.mime)||meta.mime!==(snapshot.format??'image/png')||
     !Number.isSafeInteger(meta.width)||!Number.isSafeInteger(meta.height)||meta.width<1||meta.height<1||
     Math.max(meta.width,meta.height)>(snapshot.maxSide??4096)||meta.width*meta.height>(snapshot.maxPixels??8000000)||
     !payload.byteLength||payload.byteLength>snapshot.maxOutputBytes)throw new ImageToolError('PROCESS_FAILED');
   return Object.freeze({blob:new Blob([payload],{type:meta.mime}),width:meta.width,height:meta.height,mime:meta.mime});
  },
  close(){executor.close();},
  get activeCount(){return preparing+executor.activeCount;}
 });
}
