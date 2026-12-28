import {MAX_FILE,SECONDS,to16k,wavMono} from './audio.mjs';
import {MODEL_CACHE} from './model-parts.mjs';
import {capture} from './capture.mjs';
import {score} from './measure.mjs';

const messages={
 off:['Load the model to start.','আৰম্ভ কৰিবলৈ মডেল সাজু কৰক।'],
 loading:['Loading the model from this computer…','এই কম্পিউটাৰৰ পৰা মডেল লোড কৰা হৈছে…'],
 download:['Loading and checking the Assamese model…','অসমীয়া মডেল লোড আৰু পৰীক্ষা কৰা হৈছে…'],
 initializing:['Starting speech recognition…','কথাৰ পৰা লিখনী প্ৰস্তুত কৰাৰ সঁজুলি আৰম্ভ কৰা হৈছে…'],
 partial:['Ready. Some parts could not be saved. Record only with permission.','সাজু। কিছুমান অংশ সংৰক্ষণ কৰিব পৰা নগ’ল। অনুমতি লৈহে ৰেকৰ্ড কৰক।'],
 removed:['No saved model remains in this browser for this site.','এই ছাইটৰ সংৰক্ষিত মডেল এই ব্ৰাউজাৰত নাই।'],
 storage:['Could not clear the model. Check browser site data.','মডেল আঁতৰাব পৰা নগ’ল। ব্ৰাউজাৰত ছাইটৰ ডেটা পৰীক্ষা কৰক।'],
 ready:['Ready. Record with this device’s microphone.','সাজু। এই ডিভাইচৰ মাইকেৰে ৰেকৰ্ড কৰক।'],
 asking:['Waiting for this device’s microphone permission…','এই ডিভাইচৰ মাইকৰ অনুমতিৰ বাবে অপেক্ষা কৰা হৈছে…'],
 recording:['Listening. Text appears after a brief pause.','শুনি থকা হৈছে। অলপ বিৰতিৰ পিছত লিখনী দেখা যাব।'],
 live:['Draft updated on this device. Keep speaking; review it after Stop.','এই ডিভাইচতে খচৰা সলনি হ’ল। কথা কৈ থাকক; Stop কৰাৰ পিছত পৰীক্ষা কৰক।'],
 finishing:['Transcribing the last phrase on this device…','শেষৰ কথাখিনি এই ডিভাইচতে লিখনী কৰা হৈছে…'],
 reading:['Preparing audio…','অডিঅ’ সাজু কৰা হৈছে…'],
 working:['Transcribing on this device…','এই ডিভাইচতে লিখনী প্ৰস্তুত কৰা হৈছে…'],
 review:['Check this draft. Your document has not changed.','খচৰাখন চাওক। মূল লিখনী সলনি হোৱা নাই।'],
 inserted:['Inserted. Use Undo to reverse it.','সুমুওৱা হ’ল। পূৰ্বৰ অৱস্থালৈ ঘূৰিবলৈ Undo ব্যৱহাৰ কৰক।'],
 cancelled:['Cancelled. No text inserted.','বাতিল কৰা হ’ল। লিখনীত একো সুমুৱাই নাই।'],
 microphone:['Cannot use the microphone. Check permission or use WAV.','মাইক ব্যৱহাৰ কৰিব পৰা নাই। অনুমতি পৰীক্ষা কৰক বা WAV ব্যৱহাৰ কৰক।'],
 busy:['Another tab is using the microphone.','আন এটা টেবে মাইক ব্যৱহাৰ কৰি আছে।'],
 quiet:['No clear speech detected. Try a short phrase in a quieter place.','স্পষ্ট মাত পোৱা নগ’ল। শান্ত ঠাইত আকৌ এবাৰ কওক।'],
 phraseError:['One phrase could not be transcribed. Keep speaking or stop and review.','এটা কথাখিনি লিখিব পৰা নগ’ল। কথা কৈ থাকক বা Stop কৰি পৰীক্ষা কৰক।'],
 limit:['Draft reached its text limit. Stop and review it before continuing.','খচৰাৰ লিখনীৰ সীমা হ’ল। Stop কৰি পৰীক্ষা কৰক।'],
 audio:['Choose a 16-bit PCM WAV lasting 0.25 to 30 seconds.','০.২৫ৰ পৰা ৩০ ছেকেণ্ডৰ ১৬-বিট PCM WAV ফাইল বাছক।'],
 model:['Could not load the model. Check your connection, available memory and model files.','মডেল লোড নহ’ল। ফাইল, ব্ৰাউজাৰ আৰু মেম’ৰী পৰীক্ষা কৰক।'],
 recognition:['Transcription failed. Reload the model and try a shorter phrase.','লিখনী প্ৰস্তুত নহ’ল। মডেল আকৌ লোড কৰি চুটি বাক্য এটা কওক।'],
 insert:['Finish typing and check the cursor or selection before inserting.','লিখা শেষ কৰি কাৰ্ছৰ বা নিৰ্বাচিত পাঠ পৰীক্ষা কৰক।']
};
export function mount({language,insert}){
 const by=id=>document.getElementById(id);
 const panel=by('dictation'),file=by('speech-file'),time=by('speech-time'),draft=by('speech-draft'),waveform=by('speech-waveform');
 if(waveform&&!waveform.childElementCount)for(let i=0;i<24;i++){const bar=document.createElement('span');bar.style.height='4px';waveform.append(bar);}
 const reference=by('voice-reference'),scores=by('voice-scores'),status=by('voice-status');
 const remember=by('speech-remember'),progress=by('speech-progress');
 let savedAll=true;
 const button=name=>by('speech-'+name);
 const say=(en,as)=>language.value==='as'?as:en;
 let phase='off',message='off',active=null,worker=null,watchdog,generation=0,original='',composing=false;
 let phraseQueue=Promise.resolve(),pendingPhrases=0,captureDone=false,nextRequestId=0;
 const pending=()=>!['off','ready','review'].includes(phase);
 function compare(){
  const pair=score(reference.value,original);
  const metric=({errors,total})=>errors+'/'+total+' ('+(100*errors/total).toFixed(1)+'%)';
  scores.textContent=pair?say('Word errors ','শব্দৰ ভুল ')+metric(pair.word)+' · '+
   say('Character errors ','আখৰৰ ভুল ')+metric(pair.character):'';
 }
 function render(){
  panel.dataset.phase=phase;
  if(waveform)waveform.hidden=phase!=='recording';
  by('voice-flow').setAttribute('aria-label',say('Dictation steps','কথনৰ পদক্ষেপ'));
  const currentStep=phase==='review'?'review':(['off','loading'].includes(phase)?'load':'speak');
  for(const step of panel.querySelectorAll('[data-voice-step]')){
   if(step.dataset.voiceStep===currentStep)step.setAttribute('aria-current','step');
   else step.removeAttribute('aria-current');
  }
  if(progress){
   by('voice-download').hidden=phase!=='off';
   progress.hidden=phase!=='loading';
  }
  button('load').hidden=phase!=='off';
  button('start').hidden=phase!=='ready';
  button('stop').hidden=phase!=='recording';
  button('cancel').hidden=!pending();
  by('speech-type-link').hidden=!['off','ready'].includes(phase);
  by('wave-input').hidden=phase!=='ready';file.disabled=phase!=='ready';
  const live=phase==='recording'||phase==='finishing';
  by('voice-review').hidden=!(live||phase==='review');
  by('speech-draft-live-title').hidden=!live;
  by('speech-draft-review-title').hidden=phase!=='review';
  by('speech-draft-live-label').hidden=!live;
  by('speech-draft-review-label').hidden=phase!=='review';
  by('speech-live-note').hidden=!live;
  by('speech-draft-review-help').hidden=phase!=='review';
  draft.readOnly=phase!=='review';
  by('voice-evaluation').hidden=phase!=='review';
  button('insert').hidden=phase!=='review';
  button('discard').hidden=phase!=='review';
  button('insert').disabled=phase!=='review'||composing||!draft.value.trim();
  if(phase!=='recording')time.textContent='';
  status.lang=language.value;status.textContent=say(...messages[message]);
  if(progress&&message==='download'&&progress.hasAttribute('value'))
   status.textContent+=' '+progress.value+' / '+progress.max;
  compare();
 }
 function set(next,label=next){phase=next;message=label;render();}
 function clearReview(){
  original='';draft.value='';reference.value='';composing=false;
  by('voice-evaluation').open=false;scores.textContent='';
 }
 function reset(label='off'){
  generation++;clearTimeout(watchdog);
  active?.cancel();active=null;worker?.terminate();worker=null;
  if(remember)remember.checked=false;
  file.value='';clearReview();by('voice-info').open=false;
  phraseQueue=Promise.resolve();pendingPhrases=0;captureDone=false;
  set('off',label);
 }
 function cancel(){
  if(!pending())return;
  const keepWorker=!['loading','working'].includes(phase)&&pendingPhrases===0;
  generation++;clearTimeout(watchdog);active?.cancel();active=null;
  file.value='';clearReview();by('voice-info').open=false;
  phraseQueue=Promise.resolve();pendingPhrases=0;captureDone=false;
  if(!keepWorker){worker?.terminate();worker=null;}
  set(worker?'ready':'off','cancelled');
 }
 function guard(label){
  clearTimeout(watchdog);
  watchdog=setTimeout(()=>reset(label),120000);
 }
 function finishIfIdle(id){
  if(id!==generation||phase!=='finishing'||!captureDone||pendingPhrases)return;
  clearTimeout(watchdog);
  if(draft.value.trim())set('review');
  else set('ready','quiet');
 }
 function appendPhrase(text,id){
  if(id!==generation||!['recording','finishing'].includes(phase))return;
  const value=text.trim();
  if(!value)return;
  const separator=draft.value&&!/\s$/u.test(draft.value)?' ':'';
  if(draft.value.length+separator.length+value.length>4096){
   message='limit';render();
   if(phase==='recording'){set('finishing','limit');active?.stop();}
   return;
  }
  draft.value+=separator+value;
  original+=separator+value;
  message=phase==='recording'?'live':'finishing';
  render();
 }
 function queuePhrase(audio,rate,id){
  pendingPhrases++;
  phraseQueue=phraseQueue.then(async()=>{
   if(id!==generation)return;
   let signal;
   try{
    signal=await to16k({mono:audio,rate});
    if(id!==generation){signal.fill(0);return;}
    if(signal!==audio)audio.fill(0);
    guard('recognition');
    const requestId=++nextRequestId;
    worker.postMessage({type:'transcribe',kind:'live',requestId,generation:id,signal},[signal.buffer]);
   }catch{
    try{audio.fill(0);}catch{}
    if(signal&&signal!==audio)try{signal.fill(0);}catch{}
    if(id===generation){
     pendingPhrases=Math.max(0,pendingPhrases-1);
     message='phraseError';render();finishIfIdle(id);
    }
   }
  }).catch(()=>{
   if(id===generation){
    pendingPhrases=Math.max(0,pendingPhrases-1);
    message='phraseError';render();finishIfIdle(id);
   }
  });
 }
 function load(){
  if(phase!=='off'||document.hidden)return;
  const persist=remember?.checked===true;
  savedAll=true;progress?.removeAttribute('value');
  set('loading',progress?'download':'loading');guard('model');
  try{
   const engine=new Worker('./recognize.mjs',{type:'module'});
   worker=engine;
   engine.onerror=()=>{if(worker===engine)reset(phase==='loading'?'model':'recognition');};
   engine.onmessage=({data})=>{
    if(worker!==engine)return;
    if(data.type==='progress'&&progress&&phase==='loading'&&
       Number.isInteger(data.done)&&Number.isInteger(data.total)&&
       data.done>0&&data.done<=data.total&&data.total<=25){
     progress.max=data.total;progress.value=data.done;
     savedAll=!persist||data.stored===data.done;
     set('loading',data.done===data.total?'initializing':'download');
     guard('model');return;
    }
    if(data.type==='ready'&&phase==='loading'){
     clearTimeout(watchdog);set('ready',savedAll?'ready':'partial');return;
    }
    if(data.type==='result'&&data.kind==='live'){
     if(data.generation===generation){
      pendingPhrases=Math.max(0,pendingPhrases-1);
      if(typeof data.text==='string'&&data.text.length<=4096)appendPhrase(data.text,generation);
      finishIfIdle(generation);
     }
     return;
    }
    if(data.type==='error'&&data.kind==='live'){
     if(data.generation===generation){
      pendingPhrases=Math.max(0,pendingPhrases-1);
      message='phraseError';render();finishIfIdle(generation);
     }
     return;
    }
    clearTimeout(watchdog);
    if(data.type==='result'&&data.kind==='final'&&phase==='working'&&
       data.generation===generation&&typeof data.text==='string'&&data.text.length<=4096){
     if(!data.text.trim()){set('ready','quiet');return;}
     original=data.text;draft.value=original;set('review');return;
    }
    reset(phase==='loading'?'model':'recognition');
   };
   engine.postMessage({type:'load',remember:persist});
  }catch{reset('model');}
 }
 async function processAudio(audio,id){
  if(id!==generation)return;
  set('reading');
  try{
   const signal=await to16k(audio);
   if(id!==generation||document.hidden){signal.fill(0);if(id===generation)cancel();return;}
   set('working');guard('recognition');
   const requestId=++nextRequestId;
   worker.postMessage({type:'transcribe',kind:'final',requestId,generation:id,signal},[signal.buffer]);
  }catch(err){
   if(id===generation){clearTimeout(watchdog);set('ready',err.message==='quiet'?'quiet':'audio');}
  }
 }
 if(remember)button('remove').onclick=async()=>{
  if(phase!=='off')return;
  const id=++generation;
  button('load').disabled=button('remove').disabled=true;
  try{
   await caches.delete(MODEL_CACHE);
   if(id===generation){remember.checked=false;set('off','removed');}
  }catch{if(id===generation)set('off','storage');}
  finally{button('load').disabled=button('remove').disabled=false;}
 };
 button('load').onclick=load;
 button('start').onclick=async()=>{
  if(phase!=='ready'||document.hidden)return;
  const id=++generation;
  phraseQueue=Promise.resolve();pendingPhrases=0;captureDone=false;
  clearReview();set('asking');guard('microphone');
  try{
   active=capture({
    onStart(){if(id===generation){set('recording');guard('microphone');time.textContent='0 / '+SECONDS+' s';}},
    onTick(seconds){if(id===generation)time.textContent=seconds+' / '+SECONDS+' s';},
    onLevel(levels){if(id===generation&&waveform)for(const [index,level] of levels.entries()){const bar=waveform.children[index];if(bar)bar.style.height=(4+Math.round(Math.max(0,Math.min(1,level))*42))+'px';}},
    onPhrase(audio,rate){queuePhrase(audio,rate,id);}
   });
   await active.result;
   if(id!==generation)return;
   active=null;captureDone=true;
   if(phase==='recording')set('finishing');
   finishIfIdle(id);
  }catch(err){
   if(id!==generation)return;
   active=null;clearTimeout(watchdog);
   if(err.message==='busy')set('ready','busy');
   else if(err.message==='cancelled')set('ready','cancelled');
   else set('ready','microphone');
  }
 };
 button('stop').onclick=()=>{
  if(phase!=='recording')return;
  set('finishing');active?.stop();
 };
 file.onchange=async()=>{
  const selected=file.files?.[0];file.value='';
  if(!selected||phase!=='ready'||document.hidden)return;
  const id=++generation;set('reading');
  try{
   if(selected.size>MAX_FILE)throw new Error();
   const bytes=await selected.arrayBuffer();
   if(id!==generation)return;
   if(bytes.byteLength!==selected.size)throw new Error();
   await processAudio(wavMono(bytes),id);
  }catch{if(id===generation)set('ready','audio');}
 };
 button('cancel').onclick=cancel;
 draft.addEventListener('compositionstart',()=>{composing=true;render();});
 draft.addEventListener('compositionend',()=>{composing=false;render();});
 draft.oninput=render;reference.oninput=compare;
 button('discard').onclick=()=>{
  if(phase!=='review'||composing)return;
  if(!confirm(say('Discard this speech draft?','এই খচৰাখন মচিবনে?')))return;
  clearReview();set('ready');
 };
 button('insert').onclick=()=>{
  if(phase!=='review'||composing||!draft.value.trim())return;
  const text=draft.value,valid=()=>phase==='review'&&!composing&&draft.value===text;
  if(!insert(text,valid)){if(valid())set('review','insert');return;}
  clearReview();set('ready','inserted');
 };
 language.addEventListener('change',render);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending())cancel();});
 window.addEventListener('beforeunload',event=>{
  if(pending()||phase==='review'){event.preventDefault();event.returnValue=true;}
 });
 window.addEventListener('pagehide',()=>reset());
 render();
 return {reset};
}
