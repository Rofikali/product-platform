// The capture thread emits one bounded buffer and never feeds audio to speakers.
class PhraseRecorder extends AudioWorkletProcessor{
 constructor({processorOptions}){
  super();
  this.limit=Math.round(sampleRate*processorOptions.seconds);
  this.pcm=new Float32Array(this.limit);this.used=0;
  this.port.onmessage=({data})=>{if(data==='stop')this.finish();};
 }
 finish(){
  if(!this.pcm)return;
  const pcm=this.pcm;this.pcm=null;
  this.port.postMessage(pcm.subarray(0,this.used),[pcm.buffer]);
 }
 process(inputs){
  if(!this.pcm)return false;
  const channel=inputs[0]?.[0];
  if(!channel)return true;
  const count=Math.min(channel.length,this.limit-this.used);
  this.pcm.set(channel.subarray(0,count),this.used);this.used+=count;
  if(this.used>=this.limit)this.finish();
  return !!this.pcm;
 }
}
registerProcessor('phrase-recorder',PhraseRecorder);
