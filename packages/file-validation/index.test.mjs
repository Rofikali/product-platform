import {test} from 'node:test';
import assert from 'node:assert/strict';
import {screenFiles,FileValidationError} from './index.mjs';
const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1]);
const jpeg=Uint8Array.from([255,216,255,224]);
const webp=Uint8Array.from([82,73,70,70,14,0,0,0,87,69,66,80,86,80,56,32,2,0,0,0,0,0]);
const gif=Uint8Array.from([71,73,70,56,57,97,1,0,1,0,0,0,0]);
const pdf='%PDF-1.7\n';
const blob=(x,type='')=>new Blob([x],{type});
const p={allowed:['png','jpeg','webp','gif','pdf']};
const reject=(files,policy,code,index=null)=>assert.rejects(screenFiles(files,policy),e=>e instanceof FileValidationError&&e.code===code&&e.index===index);
test('detect five explicitly allowed header formats',async()=>{
 const result=await screenFiles([blob(png),blob(jpeg,'image/jpeg'),blob(webp),blob(gif),blob(pdf,'application/octet-stream')],p);
 assert.deepEqual(result.map(x=>x.kind),p.allowed);assert.ok(Object.isFrozen(result)&&Object.isFrozen(result[0]));
});
test('reject empty, oversized, total and count before reading',async()=>{
 let reads=0;class Probe extends Blob {slice(...args){reads++;return super.slice(...args);}}
 const a=new Probe([png]);
 await reject([a,blob('')],p,'EMPTY_FILE',1);
 await reject([a],{...p,maxFileBytes:23},'FILE_TOO_LARGE',0);
 await reject([a,a],{...p,maxTotalBytes:47},'TOTAL_TOO_LARGE',1);
 await reject([a,a],{...p,maxFiles:1},'FILE_COUNT');
 await reject([],p,'FILE_COUNT');assert.equal(reads,0);
});
test('reject spoofed metadata, unsupported formats and excluded kinds',async()=>{
 await reject([blob(png,'application/pdf')],p,'MIME_MISMATCH',0);
 await reject([new File(['not an image'],'fake.png',{type:'image/png'})],p,'FORMAT_NOT_ALLOWED',0);
 await reject([blob(pdf)],{allowed:['png']},'FORMAT_NOT_ALLOWED',0);
 for(const x of ['<svg xmlns="http://www.w3.org/2000/svg"/>','PK\u0003\u0004','%PDF-9.9\n'])await reject([blob(x)],p,'FORMAT_NOT_ALLOWED',0);
});
test('reject truncated or malformed supported headers',async()=>{
 for(const x of [png.slice(0,23),jpeg.slice(0,3),webp.slice(0,20),gif.slice(0,12),'%PDF-1.7'])await reject([blob(x)],p,'FORMAT_NOT_ALLOWED',0);
});
test('reject invalid policy and non-Blob inputs',async()=>{
 for(const policy of [{allowed:[]},{allowed:['svg']},{allowed:['png','png']},{allowed:['png'],maxFileBytes:Infinity},{allowed:['png'],maxTotalBytes:65*1024*1024}])await reject([blob(png)],policy,'INVALID_POLICY');
 await reject([{size:24}],p,'INVALID_FILE',0);
});
test('bounded header reads and read failure',async()=>{
 const reads=[];class Probe extends Blob {slice(a,b){reads.push([a,b]);return super.slice(a,b);}}
 const data=new Uint8Array(100);data.set(png);
 await screenFiles([new Probe([data])],p);assert.deepEqual(reads,[[0,32]]);
 class Broken extends Blob {slice(){throw Error('private synthetic details');}}
 await reject([new Broken([png])],p,'READ_FAILED',0);
});
test('filename never participates in screening or returned metadata',async()=>{
 const file=new File([png],'private-name.pdf',{type:'image/png'});
 const [r]=await screenFiles([file],p);assert.deepEqual(r,{index:0,kind:'png',mime:'image/png',size:24});
});
