const LIMIT=16*1024*1024, HEADER=2048;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
export function pack(meta,payload){
 if(!(payload instanceof ArrayBuffer))throw Error('INVALID_PROTOCOL');
 const json=encoder.encode(JSON.stringify(meta));
 if(!json.length||json.length>HEADER||4+json.length+payload.byteLength>LIMIT)throw Error('INVALID_PROTOCOL');
 const result=new Uint8Array(4+json.length+payload.byteLength);
 new DataView(result.buffer).setUint32(0,json.length);
 result.set(json,4);result.set(new Uint8Array(payload),4+json.length);
 return result.buffer;
}
export function unpack(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<5||buffer.byteLength>LIMIT)throw Error('INVALID_PROTOCOL');
 const size=new DataView(buffer).getUint32(0);
 if(!size||size>HEADER||4+size>buffer.byteLength)throw Error('INVALID_PROTOCOL');
 const meta=JSON.parse(decoder.decode(new Uint8Array(buffer,4,size)));
 if(!meta||typeof meta!=='object'||Array.isArray(meta))throw Error('INVALID_PROTOCOL');
 return {meta,payload:buffer.slice(4+size)};
}
