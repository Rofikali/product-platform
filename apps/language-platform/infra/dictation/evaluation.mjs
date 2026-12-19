// Development evaluation only. Google FLEURS as_in dev, CC BY 4.0.
// Read the pinned archive in the temporary runner directory. Emit counts only.
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {score} from './measure.mjs';

export async function evaluate(page,dir,synthetic,prompt){
 const rows=(await readFile(join(dir,'dev.tsv'),'utf8')).trim().split(/\r?\n/u);
 const clips=new Map(),chosen=new Set();
 for(const line of rows){
  const [id,name,,text,,frames]=line.split('\t');
  if(!/^\d+\.wav$/.test(name)||!text||chosen.has(id)||Number(frames)>16*16000)continue;
  clips.set(name,text);chosen.add(id);
  if(clips.size===12)break;
 }
 if(clips.size!==12)throw new Error('Check reference schema');
 const archive=join(dir,'as-dev.tar.gz');
 const paths=execFileSync('tar',['-tzf',archive],{encoding:'utf8'}).split('\n')
  .filter(p=>/^(?:\.\/)?(?:dev\/)?\d+\.wav$/.test(p)&&clips.has(p.split('/').at(-1)));
 if(paths.length!==12)throw new Error('Unexpected speech archive layout');
 await page.evaluate(async()=>{
  const ort=await import('/ort.wasm.min.mjs');
  ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
  ort.env.wasm.wasmPaths=location.origin+'/';
  const net=await ort.InferenceSession.create('/model_cpu_int8.onnx',{executionProviders:['wasm']});
  const tokens=await (await fetch('/id2token.json')).json();
  const {decode,to16k,wavMono}=await import('/audio.mjs');
  window.evaluateClip=async(encoded)=>{
   const pcm=await to16k(wavMono(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer));
   const variants=[];
   for(const [pre,scale] of [[0,1],[0.97,1],[0.97,10],[0,32768]]){
    const audio=pcm.map((v,i)=>scale*(v-pre*(pcm[i-1]||0)));
    const input=new ort.Tensor('float32',audio,[1,audio.length]);
    const length=new ort.Tensor('int64',BigInt64Array.of(BigInt(audio.length)),[1]);
    const {log_probs:out,encoded_length:len}=await net.run({audio_signal:input,audio_length:length});
    const text=decode(out.data,out.dims,Number(len.data[0]),tokens);
    variants.push({pre,scale,text});
    out.dispose();len.dispose();input.dispose();length.dispose();
   }
   return variants;
  };
  window.closeEvaluation=()=>net.release();
 });
 const counts={};
 async function compare(wav,reference,isSynthetic=false){
  const variants=await page.evaluate(x=>window.evaluateClip(x),wav.toString('base64'));
  for(const {pre,scale,text} of variants){
   const result=score(reference,text);
   if(isSynthetic){
    console.log('AS_GENERATED_VARIANT',JSON.stringify({pre,scale,...result,generatedOnly:text.slice(0,96)}));continue;
   }
   const row=counts[pre+'-'+scale]??={utterances:0,wordErrors:0,words:0,characterErrors:0,characters:0,empty:0};
   row.utterances++;row.wordErrors+=result.word.errors;row.words+=result.word.total;
   row.characterErrors+=result.character.errors;row.characters+=result.character.total;
   if(!text)row.empty++;
  }
 }
 await compare(synthetic,prompt,true);
 execFileSync('tar',['-xzf',archive,'--directory',dir,'--no-same-owner','--no-same-permissions','--',...paths]);
 for(const path of paths){
  const wav=join(dir,'converted.wav');
  execFileSync('sox',[join(dir,path),'-b','16','-e','signed-integer',wav,'channels','1','rate','16000'],{stdio:'pipe'});
  await compare(await readFile(wav),clips.get(path.split('/').at(-1)));
 }
 await page.evaluate(()=>window.closeEvaluation());
 console.log('AS_FLEURS_DEV',JSON.stringify(counts));
}
