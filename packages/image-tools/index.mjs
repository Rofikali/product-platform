import {screenFiles} from '@product-platform/file-validation';
const HARD_PIXELS=16_000_000, HARD_SIDE=8192, HARD_BYTES=16*1024*1024, JPEG_HEADER=256*1024;
export class ImageToolError extends Error {
 constructor(code){super('Image processing failed: '+code);this.name='ImageToolError';this.code=code;}
}
const fail=code=>{throw new ImageToolError(code);};
function integer(v,min,max,code='INVALID_OPTIONS'){
 if(!Number.isSafeInteger(v)||v<min||v>max)fail(code);return v;
}
function dimensions(width,height,maxPixels,maxSide){
 integer(width,1,maxSide,'DIMENSION_LIMIT');integer(height,1,maxSide,'DIMENSION_LIMIT');
 if(width*height>maxPixels)fail('PIXEL_LIMIT');
 return {width,height};
}
function policy(options){
 return {maxPixels:integer(options.maxPixels??8_000_000,1,HARD_PIXELS),
  maxSide:integer(options.maxSide??4096,1,HARD_SIDE),
  maxInputBytes:integer(options.maxInputBytes??HARD_BYTES,1,HARD_BYTES),
  maxOutputBytes:integer(options.maxOutputBytes??HARD_BYTES,1,HARD_BYTES)};
}
export function inspectImageHeader(bytes,kind){
 if(!(bytes instanceof Uint8Array))fail('INVALID_HEADER');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(kind==='png'){
  if(bytes.length<24||![137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82].every((x,i)=>bytes[i]===x))fail('INVALID_HEADER');
  return {width:v.getUint32(16),height:v.getUint32(20)};
 }
 if(kind!=='jpeg'||bytes.length<4||bytes[0]!==255||bytes[1]!==216)fail('INVALID_HEADER');
 const limit=Math.min(bytes.length,JPEG_HEADER);
 let i=2;
 while(i<limit){
  if(bytes[i++]!==255)fail('INVALID_HEADER');
  while(i<limit&&bytes[i]===255)i++;
  if(i>=limit)break;
  const marker=bytes[i++];
  if(marker===0||marker===216||marker===217||marker===218||marker===1||(marker>=208&&marker<=215))fail('INVALID_HEADER');
  if(i+2>limit)break;
  const length=v.getUint16(i);
  if(length<2||i+length>limit)fail('INVALID_HEADER');
  if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){
   if(![192,194].includes(marker)||length<8||bytes[i+2]!==8)fail('UNSUPPORTED_JPEG');
   const components=bytes[i+7];
   if(![1,3].includes(components)||length!==8+3*components)fail('UNSUPPORTED_JPEG');
   return {width:v.getUint16(i+5),height:v.getUint16(i+3)};
  }
  i+=length;
 }
 fail('INVALID_HEADER');
}
/** Crop in decoded orientation, resize, then rotate clockwise in 90-degree increments. */
export function planTransform(source,options={}){
 const p=policy(options);
 dimensions(source.width,source.height,p.maxPixels,p.maxSide);
 const c=options.crop??{x:0,y:0,width:source.width,height:source.height};
 if(!c||typeof c!=='object')fail('INVALID_OPTIONS');
 const x=integer(c.x,0,source.width-1),y=integer(c.y,0,source.height-1);
 const cw=integer(c.width,1,source.width-x),ch=integer(c.height,1,source.height-y);
 const width=integer(options.width??cw,1,p.maxSide),height=integer(options.height??ch,1,p.maxSide);
 dimensions(width,height,p.maxPixels,p.maxSide);
 const rotation=options.rotation??0;
 if(![0,90,180,270].includes(rotation))fail('INVALID_OPTIONS');
 const format=options.format??'image/png';
 if(!['image/png','image/jpeg','image/webp'].includes(format))fail('INVALID_OPTIONS');
 const quality=options.quality??0.9;
 if(typeof quality!=='number'||!Number.isFinite(quality)||quality<0||quality>1)fail('INVALID_OPTIONS');
 return Object.freeze({crop:Object.freeze({x,y,width:cw,height:ch}),width,height,rotation,format,quality,
  outputWidth:rotation%180?height:width,outputHeight:rotation%180?width:height});
}
export async function transformImage(blob,options={}){
 // Capture resource limits and geometry before any asynchronous file reads.
 // A caller may reuse or mutate its options object while decoding is pending.
 const p=policy(options);
 const crop=options.crop;
 const snapshot={...p,
  crop:crop&&typeof crop==='object'?{x:crop.x,y:crop.y,width:crop.width,height:crop.height}:crop,
  width:options.width,height:options.height,rotation:options.rotation,
  format:options.format,quality:options.quality};
 if(typeof globalThis.createImageBitmap!=='function'||typeof globalThis.OffscreenCanvas!=='function')fail('UNAVAILABLE');
 let kind,mime;
 try{[{kind,mime}]=await screenFiles([blob],{allowed:['png','jpeg'],maxFiles:1,maxFileBytes:p.maxInputBytes,maxTotalBytes:p.maxInputBytes});}
 catch{fail('INPUT_REJECTED');}
 let raw;
 try{raw=await blob.slice(0,kind==='png'?24:JPEG_HEADER).arrayBuffer();}
 catch{fail('INPUT_REJECTED');}
 const header=inspectImageHeader(new Uint8Array(raw),kind);
 dimensions(header.width,header.height,p.maxPixels,p.maxSide);
 let bitmap,canvas;
 try{
  try{bitmap=await createImageBitmap(blob.slice(0,blob.size,mime),{imageOrientation:'from-image'});}
  catch{fail('DECODE_FAILED');}
  dimensions(bitmap.width,bitmap.height,p.maxPixels,p.maxSide);
  // EXIF can exchange axes. Reject other header/decoder disagreements.
  if(!((bitmap.width===header.width&&bitmap.height===header.height)||(kind==='jpeg'&&bitmap.width===header.height&&bitmap.height===header.width)))fail('DIMENSION_MISMATCH');
  const plan=planTransform(bitmap,snapshot);
  canvas=new OffscreenCanvas(plan.outputWidth,plan.outputHeight);
  const ctx=canvas.getContext('2d');
  if(!ctx)fail('UNAVAILABLE');
  if(plan.format==='image/jpeg'){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);}
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(plan.rotation===90){ctx.translate(canvas.width,0);ctx.rotate(Math.PI/2);}
  else if(plan.rotation===180){ctx.translate(canvas.width,canvas.height);ctx.rotate(Math.PI);}
  else if(plan.rotation===270){ctx.translate(0,canvas.height);ctx.rotate(-Math.PI/2);}
  const c=plan.crop;
  ctx.drawImage(bitmap,c.x,c.y,c.width,c.height,0,0,plan.width,plan.height);
  let output;
  try{output=await canvas.convertToBlob({type:plan.format,quality:plan.quality});}
  catch{fail('ENCODE_FAILED');}
  if(output.type!==plan.format||output.size===0)fail('ENCODE_FAILED');
  if(output.size>p.maxOutputBytes)fail('OUTPUT_TOO_LARGE');
  return Object.freeze({blob:output,width:plan.outputWidth,height:plan.outputHeight,mime:output.type});
 }catch(e){if(e instanceof ImageToolError)throw e;fail('PROCESS_FAILED');}
 finally{bitmap?.close();if(canvas){canvas.width=1;canvas.height=1;}}
}
