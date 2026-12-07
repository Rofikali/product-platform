import {transformImage,ImageToolError} from './index.mjs';
import {pack,unpack} from './worker-protocol.mjs';
let started=false;
self.onmessage=async ({data})=>{
 if(started)return;started=true;
 try{
  const {meta,payload}=unpack(data.input);
  if(meta.version!==1||typeof meta.mime!=='string'||!meta.options||typeof meta.options!=='object')throw Error('INVALID_PROTOCOL');
  const result=await transformImage(new Blob([payload],{type:meta.mime}),meta.options);
  const response=pack({version:1,ok:true,width:result.width,height:result.height,mime:result.mime},await result.blob.arrayBuffer());
  self.postMessage({ok:true,output:response},[response]);
 }catch(e){
  if(e instanceof ImageToolError){
   const response=pack({version:1,ok:false,code:e.code},new ArrayBuffer(0));
   self.postMessage({ok:true,output:response},[response]);
  }else self.postMessage({ok:false});
 }
};
