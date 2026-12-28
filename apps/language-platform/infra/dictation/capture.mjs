import {SECONDS} from './audio.mjs';
const closeTracks=stream=>stream?.getTracks().forEach(track=>track.stop());

// A pending browser permission dialog cannot be dismissed by the page. Keep
// the lease until its result drains, and close any stream arriving after cancel.
export function capture({onStart,onTick,onPhrase,onLevel}){
 let stream,context,node,source,analyser,levelSamples,timer,deadline,bail,resolve,reject,stopped=false,cancelled=false;
 function release(){
  clearInterval(timer);clearTimeout(deadline);clearTimeout(bail);
  if(node){node.port.onmessage=null;node.port.close();node.disconnect();}
  source?.disconnect();analyser?.disconnect();closeTracks(stream);stream=null;
  if(context&&context.state!=='closed')context.close().catch(()=>{});
 }
 function cancel(code='cancelled'){
  if(cancelled)return;
  cancelled=true;release();reject?.(new Error(code));
 }
 function stop(){
  if(stopped||cancelled||!node)return;
  stopped=true;clearInterval(timer);
  node.port.postMessage('stop');
  closeTracks(stream);stream=null;
  bail=setTimeout(()=>cancel('microphone'),2500);
 }
 async function listen(lock){
  if(!lock)throw new Error('busy');
  if(cancelled||document.hidden)throw new Error('cancelled');
  try{
   context=new AudioContext();
   const resumed=context.resume();
   resumed.catch(()=>{});
   stream=await navigator.mediaDevices.getUserMedia({
    audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false
   });
   if(cancelled||document.hidden)throw new Error('cancelled');
   for(const track of stream.getAudioTracks())track.onended=()=>{if(!stopped)cancel('microphone');};
   await resumed;
   if(cancelled)throw new Error('cancelled');
   await context.audioWorklet.addModule('./recorder.mjs');
   if(cancelled||document.hidden||!stream?.active)throw new Error('cancelled');
   const rate=context.sampleRate;
   if(rate<8000||rate>192000)throw new Error('microphone');
   source=context.createMediaStreamSource(stream);
   analyser=context.createAnalyser();analyser.fftSize=128;analyser.smoothingTimeConstant=.45;
   levelSamples=new Uint8Array(analyser.fftSize);source.connect(analyser);
   node=new AudioWorkletNode(context,'phrase-recorder',{
    channelCount:1,channelCountMode:'explicit',numberOfOutputs:1,outputChannelCount:[1],
    processorOptions:{seconds:SECONDS}
   });
   const result=new Promise((yes,no)=>{resolve=yes;reject=no;});
   node.port.onmessage=({data})=>{
    if(cancelled)return;
    if(data?.type==='phrase'&&data.audio instanceof Float32Array&&
       data.audio.length<=rate*SECONDS){
     try{onPhrase(data.audio,data.rate);}catch{cancel('microphone');}
    }else if(data?.type==='done')resolve();
   };
   node.onprocessorerror=()=>cancel('microphone');
   source.connect(node);node.connect(context.destination);
   const start=performance.now();onStart();
   timer=setInterval(()=>{
    onTick(Math.min(SECONDS,Math.floor((performance.now()-start)/1000)));
    if(onLevel&&analyser&&levelSamples){
     analyser.getByteTimeDomainData(levelSamples);
     const levels=Array.from({length:24},(_,bar)=>{
      const from=Math.floor(bar*levelSamples.length/24),to=Math.max(from+1,Math.floor((bar+1)*levelSamples.length/24));
      let power=0;for(let i=from;i<to;i++){const delta=levelSamples[i]-128;power+=delta*delta;}
      return Math.min(1,Math.sqrt(power/(to-from))/28);
     });
     onLevel(levels);
    }
   },100);
   deadline=setTimeout(stop,SECONDS*1000+250);
   await result;
  }finally{release();}
 }
 const result=navigator.locks?.request?
  navigator.locks.request('language-assamese-microphone',{ifAvailable:true},listen):listen(true);
 return {result,cancel,stop};
}
