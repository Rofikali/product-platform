import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectImageHeader,planTransform,ImageToolError} from './index.mjs';
const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,4,0,0,0,3]);
const jpeg=Uint8Array.from([255,216,255,224,0,4,0,0,255,192,0,11,8,0,3,0,4,1,1,17,0]);
test('bounded PNG and JPEG dimensions',()=>{
 for(const [b,k] of [[png,'png'],[jpeg,'jpeg']])assert.deepEqual(inspectImageHeader(b,k),{width:4,height:3});
 for(const [b,k] of [[png.slice(0,23),'png'],[jpeg.slice(0,15),'jpeg'],[jpeg,'webp']])assert.throws(()=>inspectImageHeader(b,k),e=>e instanceof ImageToolError);
});
test('crop, resize and clockwise rotation geometry',()=>{
 const p=planTransform({width:4,height:3},{crop:{x:1,y:0,width:2,height:3},width:6,height:9,rotation:90});
 assert.deepEqual([p.outputWidth,p.outputHeight],[9,6]);assert.deepEqual(p.crop,{x:1,y:0,width:2,height:3});
});
test('deny dimensions, pixel budgets, invalid crop/rotation/quality',()=>{
 for(const o of [{maxPixels:11},{maxSide:3},{width:0},{width:5000},{crop:{x:3,y:0,width:2,height:1}},{rotation:45},{quality:NaN},{format:'image/gif'},{maxInputBytes:Infinity}])
 assert.throws(()=>planTransform({width:4,height:3},o),e=>e instanceof ImageToolError);
});
