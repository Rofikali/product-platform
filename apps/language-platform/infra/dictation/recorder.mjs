import {SECONDS} from './audio.mjs';
import {PAUSE_VAD,PauseDetector} from './voice-activity.mjs';

class PhraseRecorder extends AudioWorkletProcessor{
 constructor({processorOptions}){
  super();
  this.limit=Math.round(sampleRate*processorOptions.seconds);
  this.pcm=new Float32Array(this.limit);this.used=0;
  this.vad=new PauseDetector(sampleRate);this.phraseStart=-1;this.sent=0;
  this.port.onmessage=({data})=>{if(data==='stop')this.finish();};
 }
 emit(end){
  if(!this.pcm||this.phraseStart<0)return;
  const start=Math.max(0,this.phraseStart),stop=Math.min(this.used,end);
  this.phraseStart=-1;
  if(stop-start>=sampleRate*PAUSE_VAD.minimumSeconds){
   const audio=this.pcm.slice(start,stop);
   this.sent++;
   this.port.postMessage({type:'phrase',audio,rate:sampleRate},[audio.buffer]);
   this.pcm.fill(0,start,stop);
  }
 }
 finish(){
  if(!this.pcm)return;
  if(this.vad.speaking)this.emit(this.used);
  if(!this.sent&&this.used>=sampleRate*PAUSE_VAD.minimumSeconds){
   const audio=this.pcm.slice(0,this.used);
   let power=0;for(const value of audio)power+=value*value;
   if(power>=audio.length*1e-8){
    this.sent++;
    this.port.postMessage({type:'phrase',audio,rate:sampleRate},[audio.buffer]);
   }
  }
  const pcm=this.pcm;this.pcm=null;pcm.fill(0);
  this.port.postMessage({type:'done'});
 }
 process(inputs){
  if(!this.pcm)return false;
  const channel=inputs[0]?.[0];
  if(!channel)return true;
  const count=Math.min(channel.length,this.limit-this.used);
  const samples=channel.subarray(0,count);
  this.pcm.set(samples,this.used);this.used+=count;
  for(const event of this.vad.push(samples)){
   if(event.type==='start')this.phraseStart=event.sample;
   else this.emit(event.sample);
  }
  if(this.used>=this.limit)this.finish();
  return !!this.pcm;
 }
}
registerProcessor('phrase-recorder',PhraseRecorder);
