// Header screening only. Callers must validate decoded content separately.
const TYPES = Object.freeze({
 png:'image/png', jpeg:'image/jpeg', webp:'image/webp', gif:'image/gif', pdf:'application/pdf'
});
const LIMIT = 64 * 1024 * 1024;
const HEADER_BYTES = 32;
export class FileValidationError extends Error {
 constructor(code,index=null) {
  super('File screening rejected: '+code);
  this.name='FileValidationError'; this.code=code; this.index=index;
 }
}
const fail=(code,index=null)=>{throw new FileValidationError(code,index);};
const prefix=(bytes,signature,offset=0)=>signature.every((x,i)=>bytes[offset+i]===x);
const ascii=(bytes,offset,count)=>String.fromCharCode(...bytes.subarray(offset,offset+count));
function integer(value,min,max) {
 if(!Number.isSafeInteger(value)||value<min||value>max)fail('INVALID_POLICY');
 return value;
}
function normalize(options) {
 if(!options||!Array.isArray(options.allowed)||options.allowed.length===0||
  options.allowed.some(x=>!Object.hasOwn(TYPES,x))||new Set(options.allowed).size!==options.allowed.length)fail('INVALID_POLICY');
 return {allowed:new Set(options.allowed),maxFiles:integer(options.maxFiles??16,1,64),
  maxFileBytes:integer(options.maxFileBytes??16*1024*1024,1,LIMIT),
  maxTotalBytes:integer(options.maxTotalBytes??32*1024*1024,1,LIMIT)};
}
function identify(b,size) {
 if(b.length>=24&&prefix(b,[137,80,78,71,13,10,26,10])&&prefix(b,[0,0,0,13],8)&&ascii(b,12,4)==='IHDR'){
  const view=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(view.getUint32(16)>0&&view.getUint32(20)>0)return 'png';
 }
 if(b.length>=4&&prefix(b,[255,216,255])&&b[3]!==0&&b[3]!==255)return 'jpeg';
 if(b.length>=20&&ascii(b,0,4)==='RIFF'&&ascii(b,8,4)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(ascii(b,12,4))){
  const view=new DataView(b.buffer,b.byteOffset,b.byteLength),length=view.getUint32(16,true);
  if(view.getUint32(4,true)+8===size&&length>0&&20+length+(length%2)<=size)return 'webp';
 }
 if(b.length>=13&&['GIF87a','GIF89a'].includes(ascii(b,0,6))){
  const view=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(view.getUint16(6,true)>0&&view.getUint16(8,true)>0)return 'gif';
 }
 if(b.length>=9&&/^%PDF-(?:1\.[0-7]|2\.0)[\r\n]$/.test(ascii(b,0,9)))return 'pdf';
 return null;
}
/** All-or-nothing screening: count and byte limits checked before any header read. */
export async function screenFiles(files,options) {
 const p=normalize(options);
 if(!Array.isArray(files)||files.length===0||files.length>p.maxFiles)fail('FILE_COUNT');
 const snapshot=Array.from(files);
 let total=0;
 for(let i=0;i<snapshot.length;i++){
  const file=snapshot[i];
  if(!(file instanceof Blob))fail('INVALID_FILE',i);
  if(file.size===0)fail('EMPTY_FILE',i);
  if(file.size>p.maxFileBytes)fail('FILE_TOO_LARGE',i);
  total+=file.size;
  if(total>p.maxTotalBytes)fail('TOTAL_TOO_LARGE',i);
 }
 const results=[];
 for(let i=0;i<snapshot.length;i++){
  const file=snapshot[i];
  let bytes;
  try{bytes=new Uint8Array(await file.slice(0,HEADER_BYTES).arrayBuffer());}
  catch{fail('READ_FAILED',i);}
  const kind=identify(bytes,file.size);
  if(!kind||!p.allowed.has(kind))fail('FORMAT_NOT_ALLOWED',i);
  if(file.type&&file.type!=='application/octet-stream'&&file.type!==TYPES[kind])fail('MIME_MISMATCH',i);
  results.push(Object.freeze({index:i,kind,mime:TYPES[kind],size:file.size}));
 }
 return Object.freeze(results);
}
