// Bounded PCM input and greedy CTC decoding. No microphone, network or DOM.
export const RATE=16000,SECONDS=30,MAX_SAMPLES=RATE*SECONDS;
export const MAX_FILE=48000*SECONDS*4+65536;
export const ASSAMESE=Object.freeze({tag:'as-IN',rate:RATE,first:0,count:256,blank:5632,classes:5633});
function requireAudio(valid){
 if(!valid)throw new Error('audio');
}

// Accept ordinary RIFF PCM16, not compressed containers, float or extensible WAV.
// Check bounds and duration before allocating the channel buffer.
export function wavMono(buffer){
 requireAudio(buffer instanceof ArrayBuffer&&buffer.byteLength>=44&&buffer.byteLength<=MAX_FILE);
 const view=new DataView(buffer);
 const u32=i=>view.getUint32(i,true),u16=i=>view.getUint16(i,true);
 const tag=i=>String.fromCharCode(...new Uint8Array(buffer,i,4));
 requireAudio(tag(0)==='RIFF'&&tag(8)==='WAVE'&&u32(4)+8===buffer.byteLength);
 let at=12,rate,channels,start,length;
 while(at<buffer.byteLength){
  requireAudio(at+8<=buffer.byteLength);
  const kind=tag(at),size=u32(at+4);at+=8;
  requireAudio(at+size+(size%2)<=buffer.byteLength);
  if(kind==='fmt '){
   requireAudio(!rate&&size>=16&&u16(at)===1&&u16(at+14)===16);
   channels=u16(at+2);rate=u32(at+4);
   requireAudio([1,2].includes(channels)&&rate>=8000&&rate<=48000&&
    u16(at+12)===channels*2&&u32(at+8)===rate*channels*2);
  }else if(kind==='data'){
   requireAudio(rate&&!start);start=at;length=size;
  }
  at+=size+(size%2);
 }
 const frames=length/(2*channels);
 requireAudio(Number.isInteger(frames)&&frames>=rate/4&&frames<=rate*SECONDS);
 const mono=new Float32Array(frames);
 for(let i=0;i<frames;i++){
  const j=start+i*channels*2;
  mono[i]=channels===1?view.getInt16(j,true)/32768:
   (view.getInt16(j,true)+view.getInt16(j+2,true))/65536;
 }
 return {mono,rate};
}

export async function to16k({mono,rate}){
 requireAudio(mono instanceof Float32Array&&Number.isInteger(rate)&&rate>=8000&&rate<=192000&&
  mono.length>=rate/4&&mono.length<=rate*SECONDS);
 let signal=mono;
 if(rate!==RATE){
  const context=new OfflineAudioContext(1,Math.round(mono.length*RATE/rate),RATE);
  const audio=context.createBuffer(1,mono.length,rate);audio.copyToChannel(mono,0);
  const source=context.createBufferSource();source.buffer=audio;source.connect(context.destination);source.start();
  signal=(await context.startRendering()).getChannelData(0).slice();
 }
 let power=0;
 for(const x of signal)power+=x*x;
 if(!Number.isFinite(power)||power<signal.length*1e-8)throw new Error('quiet');
 return signal;
}

// Select only the Assamese slice and the global blank. Collapse repeats before
// removing blank frames. A blank between two identical pieces preserves both.
export function decode(scores,dims,length,tokens){
 const {classes,first,count,blank}=ASSAMESE;
 if(!(scores instanceof Float32Array)||dims.length!==3||dims[0]!==1||dims[2]!==classes||
  !Number.isSafeInteger(dims[1])||dims[1]<1||dims[1]>1600||
  scores.length!==dims[1]*classes||!Number.isInteger(length)||length<1||length>dims[1])
  throw new Error('shape');
 let previous=-1,text='';
 for(let frame=0;frame<length;frame++){
  const base=frame*classes;
  let best=blank,max=scores[base+blank];
  if(!Number.isFinite(max))throw new Error('score');
  for(let id=first;id<first+count;id++){
   const score=scores[base+id];
   if(!Number.isFinite(score))throw new Error('score');
   if(score>max){max=score;best=id;}
  }
  if(best!==previous&&best!==blank){
   const piece=tokens[best];
   if(typeof piece!=='string'||!piece||piece.length>64)throw new Error('vocabulary');
   text+=piece==='<unk>'?'�':piece;
  }
  previous=best;
 }
 return text.replaceAll('▁',' ').trim();
}
