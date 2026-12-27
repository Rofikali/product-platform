import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {ASSAMESE,decode,to16k,wavMono} from './audio.mjs';
import {score} from './measure.mjs';
import {edition,server} from './edition.mjs';
import {files,verify} from './assets.mjs';
import {PAUSE_VAD,PauseDetector} from './voice-activity.mjs';

function wav(channels=1,rate=16000,seconds=1){
 const bytes=channels*2*rate*seconds,b=Buffer.alloc(44+bytes);
 b.write('RIFF');b.writeUInt32LE(36+bytes,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(channels,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2*channels,28);
 b.writeUInt16LE(2*channels,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(bytes,40);
 return b;
}
test('PCM scale, sign and stereo mix with exact duration',async()=>{
 const b=wav(2);b.writeInt16LE(16384,44);b.writeInt16LE(-8192,46);
 const audio=wavMono(b.buffer);assert.equal(audio.mono[0],0.125);assert.equal(audio.mono.length,16000);
 assert.equal(await to16k(audio),audio.mono);
 assert.equal(wavMono(wav(1,48000,30).buffer).mono.length,1440000);
});
test('reject compressed, short, overlong, malformed or truncated RIFF and silent audio',async()=>{
 for(const [index,n] of [[20,3],[22,3],[24,0],[28,4],[34,24],[36,0],[40,0xffff]]){
  const b=wav();b.writeUInt16LE(n,index);assert.throws(()=>wavMono(b.buffer),/audio/);
 }
 for(const b of [wav(1,16000,0.1),wav(1,8000,31),wav(1,7600),Buffer.alloc(10)])
  assert.throws(()=>wavMono(b.buffer),/audio/);
 assert.throws(()=>wavMono(wav().buffer.slice(0,-1)),/audio/);
 await assert.rejects(to16k(wavMono(wav().buffer)),/quiet/);
});
test('local pause detector emits phrase boundaries, ignores quiet, and honors split audio frames',()=>{
 const rate=16000,detector=new PauseDetector(rate),window=rate*PAUSE_VAD.windowMs/1000;
 assert.deepEqual(detector.push(new Float32Array(rate)),[]);
 const speech=new Float32Array(rate*0.4).fill(0.04);
 const start=[];
 for(let at=0;at<speech.length;at+=257)start.push(...detector.push(speech.subarray(at,Math.min(speech.length,at+257))));
 assert.deepEqual(start,[{type:'start',sample:rate}]);
 const silence=new Float32Array(rate*PAUSE_VAD.pauseMs/1000);
 const end=[];
 for(let at=0;at<silence.length;at+=311)end.push(...detector.push(silence.subarray(at,Math.min(silence.length,at+311))));
 assert.deepEqual(end,[{type:'end',sample:rate+speech.length}]);
 assert.equal(detector.speaking,false);
 const quiet=new PauseDetector(rate);
 assert.deepEqual(quiet.push(new Float32Array(window*4).fill(0.004)),[]);
 const soft=new PauseDetector(rate);
 assert.deepEqual(soft.push(new Float32Array(rate*0.4).fill(0.008)),[{type:'start',sample:0}]);
});
const tokens={0:'<unk>',1:'▁আ',2:'মি',3:'▁ক',4:'থা',5:'া'};
test('stop submits bounded quiet mic audio when the live detector found no phrase',async()=>{
 const previous=new Map(['AudioWorkletProcessor','sampleRate','registerProcessor'].map(name=>[name,Object.getOwnPropertyDescriptor(globalThis,name)]));
 const messages=[];let Recorder;
 class TestProcessor{constructor(){this.port={onmessage:null,postMessage:data=>messages.push(data)};}}
 Object.defineProperty(globalThis,'AudioWorkletProcessor',{configurable:true,writable:true,value:TestProcessor});
 Object.defineProperty(globalThis,'sampleRate',{configurable:true,writable:true,value:16000});
 globalThis.registerProcessor=(name,processor)=>{if(name==='phrase-recorder')Recorder=processor;};
 try{
  await import('./recorder.mjs?quiet-stop-test');
  const recorder=new Recorder({processorOptions:{seconds:2}});
  recorder.process([[new Float32Array(16000).fill(0.001)]]);
  recorder.port.onmessage({data:'stop'});
  assert.deepEqual(messages.map(x=>x.type),['phrase','done']);
  assert.equal(messages[0].audio.length,16000);
  messages.length=0;
  const silent=new Recorder({processorOptions:{seconds:2}});
  silent.process([[new Float32Array(16000)]]);
  silent.port.onmessage({data:'stop'});
  assert.deepEqual(messages.map(x=>x.type),['done']);
 }finally{
  for(const [name,descriptor] of previous){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}
 }
});

function logits(ids){
 const data=new Float32Array(ids.length*ASSAMESE.classes).fill(-30);
 ids.forEach((id,i)=>{const base=i*ASSAMESE.classes;data[base+ASSAMESE.blank]=-2;data[base+id]=0;data[base+300]=1;});
 return [data,[1,ids.length,ASSAMESE.classes],ids.length,tokens];
}
test('restrict scores to Assamese, collapse repeats, preserve word boundaries and combining marks',()=>{
 assert.equal(decode(...logits([1,1,2,2,5632,3,4])),'আমি কথা');
 assert.equal(decode(...logits([3,5,5632,3,5])),'কা কা');
 assert.equal(decode(...logits([3,5632,3])),'ক ক');
 assert.equal(decode(...logits([0,0])),'�');
 assert.equal(decode(...logits([5632,5632])),'');
});
test('respect the output length and reject unexpected or corrupt model data',()=>{
 const parts=logits([1,2,3]);parts[2]=2;
 assert.equal(decode(...parts),'আমি');
 parts[0][2]=NaN;assert.throws(()=>decode(...parts),/score/);
 parts[2]=4;assert.throws(()=>decode(...parts),/shape/);
 assert.throws(()=>decode(...logits([7])),/vocabulary/);
 assert.throws(()=>decode(new Float32Array(10),[1,2,5],2,tokens),/shape/);
});
test('raw word and code point edits retain reference denominators and handle empty references',()=>{
 assert.equal(score('  ','অসমীয়া'),null);
 assert.deepEqual(score('মই কাম','মই নাম'),{word:{errors:1,total:2},character:{errors:1,total:6}});
 assert.equal(score('মই','মই মই মই').word.errors,2);
 assert.equal(score('কি','ক').character.errors,1);
 assert.throws(()=>score('x'.repeat(1025),'x'));
});
test('model, vocabulary and runtime fail closed if bytes are substituted',()=>{
 for(const f of files)assert.throws(()=>verify(Buffer.from('invalid'),f),/Invalid/);
});
test('separate loopback edition has local-only assets and no accept endpoint',async t=>{
 const assets=await edition(),app=server(assets);
 app.listen(0,'127.0.0.1');await once(app,'listening');t.after(()=>app.close());
 const url='http://127.0.0.1:'+app.address().port;
 const r=await fetch(url);
 assert.equal(r.status,200);assert.match(r.headers.get('permissions-policy'),/microphone=\(self\)/);
 assert.equal(r.headers.get('cache-control'),'no-store');
 assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);
 const html=await r.text();
 assert.match(html,/speech-start/);assert.match(html,/speech-draft/);assert.match(html,/id="editor"/);
 assert.doesNotMatch(html,/offline\.js|release-notices|no speech recognition/i);
 for(const route of ['/sw.js','/offline.js','/assets.mjs','/runtime.tgz','/preview.mjs','/?q=bad','/dictation.mjs?test'])
  assert.equal((await fetch(url+route)).status,404);
 assert.equal((await fetch(url,{method:'POST',body:'synthetic'})).status,405);
});
