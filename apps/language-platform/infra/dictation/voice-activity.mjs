export const PAUSE_VAD=Object.freeze({
 windowMs:100,
 pauseMs:900,
 minimumSeconds:0.25,
 startRms:0.006,
 continueRms:0.003,
 startWindows:2
});

export class PauseDetector{
 constructor(rate){
  if(!Number.isInteger(rate)||rate<8000||rate>192000)throw new Error('rate');
  this.rate=rate;
  this.windowSize=Math.max(1,Math.round(rate*PAUSE_VAD.windowMs/1000));
  this.pauseWindows=Math.ceil(PAUSE_VAD.pauseMs/PAUSE_VAD.windowMs);
  this.total=0;this.used=0;this.power=0;
  this.activeWindows=0;this.silenceWindows=0;this.speaking=false;
 }
 push(samples){
  if(!(samples instanceof Float32Array))throw new Error('samples');
  const events=[];
  for(const value of samples){
   this.total++;this.used++;this.power+=value*value;
   if(this.used!==this.windowSize)continue;
   const rms=Math.sqrt(this.power/this.windowSize);
   this.used=0;this.power=0;
   if(this.speaking){
    if(rms>=PAUSE_VAD.continueRms)this.silenceWindows=0;
    else if(++this.silenceWindows>=this.pauseWindows){
     events.push({type:'end',sample:this.total-this.silenceWindows*this.windowSize});
     this.speaking=false;this.activeWindows=0;this.silenceWindows=0;
    }
   }else if(rms>=PAUSE_VAD.startRms){
    if(++this.activeWindows>=PAUSE_VAD.startWindows){
     this.speaking=true;
     events.push({type:'start',sample:Math.max(0,this.total-PAUSE_VAD.startWindows*this.windowSize)});
     this.silenceWindows=0;
    }
   }else this.activeWindows=0;
  }
  return events;
 }
}
