import {modelSource} from './model-source.mjs';
import * as ort from './ort.wasm.min.mjs';
import {RATE,MAX_SAMPLES,decode} from './audio.mjs';
ort.env.wasm.numThreads=1;
ort.env.wasm.proxy=false;
ort.env.wasm.wasmPaths=new URL('./',import.meta.url).href;
ort.env.logLevel='error';

let session,tokens,queue=Promise.resolve();
async function load(remember){
 const response=await fetch('./id2token.json');
 if(!response.ok)throw new Error();
 tokens=await response.json();
 if(tokens[5632]!=='<blank>'||tokens[1]!=='▁ক')throw new Error();
 const source=await modelSource(remember,value=>self.postMessage({type:'progress',...value}));
 session=await ort.InferenceSession.create(source,
  {executionProviders:['wasm'],graphOptimizationLevel:'all'});
 if(!['audio_signal','audio_length'].every(n=>session.inputNames.includes(n))||
    !['log_probs','encoded_length'].every(n=>session.outputNames.includes(n)))throw new Error();
}

async function recognize(signal){
 if(!(signal instanceof Float32Array)||signal.length<RATE/4||signal.length>MAX_SAMPLES)throw new Error();
 const audio=new ort.Tensor('float32',signal,[1,signal.length]);
 const size=new ort.Tensor('int64',BigInt64Array.of(BigInt(signal.length)),[1]);
 let result;
 try{
  result=await session.run({audio_signal:audio,audio_length:size});
  const out=result.log_probs;
  return decode(out.data,out.dims,Number(result.encoded_length.data[0]),tokens);
 }finally{
  signal.fill(0);audio.dispose();size.dispose();
  if(result)for(const value of Object.values(result))value.dispose();
 }
}

async function run(data){
 const stage=session?'recognition':'model';
 try{
  if(!session&&data.type==='load'){
   await load(data.remember===true);self.postMessage({type:'ready'});
  }else if(session&&data.type==='transcribe'&&
   (data.kind==='live'||data.kind==='final')&&Number.isSafeInteger(data.requestId)&&
   Number.isSafeInteger(data.generation)){
   const text=await recognize(data.signal);
   self.postMessage({type:'result',text,kind:data.kind,requestId:data.requestId,generation:data.generation});
  }else throw new Error();
 }catch{
  self.postMessage({type:'error',stage,kind:data.kind,requestId:data.requestId,generation:data.generation});
 }
}
self.onmessage=({data})=>{queue=queue.then(()=>run(data));};
