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
 recording:['Listening in Assamese…','অসমীয়া কথা শুনি থকা হৈছে…'],
 reading:['Preparing audio…','অডিঅ’ সাজু কৰা হৈছে…'],
 working:['Transcribing on this device…','এই ডিভাইচতে লিখনী প্ৰস্তুত কৰা হৈছে…'],
 review:['Check this draft. Your document has not changed.','খচৰাখন চাওক। মূল লিখনী সলনি হোৱা নাই।'],
 inserted:['Inserted. Use Undo to reverse it.','সুমুওৱা হ’ল। পূৰ্বৰ অৱস্থালৈ ঘূৰিবলৈ Undo ব্যৱহাৰ কৰক।'],
 cancelled:['Cancelled. No text inserted.','বাতিল কৰা হ’ল। লিখনীত একো সুমুওৱা নাই।'],
 microphone:['Cannot use the microphone. Check permission or use WAV.','মাইক ব্যৱহাৰ কৰিব পৰা নাই। অনুমতি পৰীক্ষা কৰক বা WAV ব্যৱহাৰ কৰক।'],
 busy:['Another tab is using the microphone.','আন এটা টেবে মাইক ব্যৱহাৰ কৰি আছে।'],
 quiet:['No clear speech detected. Try a short phrase in a quieter place.','স্পষ্ট মাত পোৱা নগ’ল। শান্ত ঠাইত আকৌ এবাৰ কওক।'],
 audio:['Choose a 16-bit PCM WAV lasting 0.25 to 30 seconds.','০.২৫ৰ পৰা ৩০ ছেকেণ্ডৰ ১৬-বিট PCM WAV ফাইল বাছক।'],
 model:['Could not load the model. Check your connection, available memory and model files.','মডেল লোড নহ’ল। ফাইল, ব্ৰাউজাৰ আৰু মেম’ৰী পৰীক্ষা কৰক।'],
 recognition:['Transcription failed. Reload the model and try a shorter phrase.','লিখনী প্ৰস্তুত নহ’ল। মডেল আকৌ লোড কৰি চুটি বাক্য এটা কওক।'],
 insert:['Finish typing and check the cursor or selection before inserting.','লিখা শেষ কৰি কাৰ্ছৰ বা নিৰ্বাচিত পাঠ পৰীক্ষা কৰক।']
};
export function mount({language,insert}){
 const by=id=>document.getElementById(id);
 const panel=by('dictation'),file=by('speech-file'),time=by('speech-time'),draft=by('speech-draft');
 const reference=by('voice-reference'),scores=by('voice-scores'),status=by('voice-status');
 const remember=by('speech-remember'),progress=by('speech-progress');
 let savedAll=true;
 const button=name=>by('speech-'+name);
 const say=(en,as)=>language.value==='as'?as:en;
 let phase='off',message='off',active=null,worker=null,watchdog,generation=0,original='',composing=false;
 const pending=()=>!['off','ready','review'].includes(phase);
 function compare(){
  const pair=score(reference.value,original);
  const metric=({errors,total})=>errors+'/'+total+' ('+(100*errors/total).toFixed(1)+'%)';
  scores.textContent=pair?say('Word errors ','শব্দৰ ভুল ')+metric(pair.word)+' · '+
   say('Character errors ','আখৰৰ ভুল ')+metric(pair.character):'';
 }
 function render(){
  panel.dataset.phase=phase;
  if(progress){
   by('voice-download').hidden=phase!=='off';
   progress.hidden=phase!=='loading';
  }
  button('load').hidden=phase!=='off';
  button('start').hidden=phase!=='ready';
  button('stop').hidden=phase!=='recording';
  button('cancel').hidden=!pending();
  by('wave-input').hidden=phase!=='ready';file.disabled=phase!=='ready';
  by('voice-review').hidden=phase!=='review';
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
  file.value='';clearReview();by('voice-info').open=false;set('off',label);
 }
 function cancel(){
  if(phase==='loading'||phase==='working'){reset('cancelled');return;}
  generation++;active?.cancel();active=null;file.value='';clearReview();
  set(worker?'ready':'off','cancelled');
 }
 function guard(label){
  clearTimeout(watchdog);
  watchdog=setTimeout(()=>reset(label),120000);
 }
 function load(){
  if(phase!=='off'||document.hidden)return;
  const persist=remember?.checked===true;
  savedAll=true;
  progress?.removeAttribute('value');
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
    clearTimeout(watchdog);
    if(data.type==='ready'&&phase==='loading'){set('ready',savedAll?'ready':'partial');return;}
    if(data.type==='result'&&phase==='working'&&typeof data.text==='string'&&data.text.length<=4096){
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
   worker.postMessage({type:'transcribe',signal},[signal.buffer]);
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
  const id=++generation;set('asking');
  try{
   active=capture({
    onStart(){if(id===generation){set('recording');time.textContent='0 / '+SECONDS+' s';}},
    onTick(seconds){if(id===generation)time.textContent=seconds+' / '+SECONDS+' s';}
   });
   const audio=await active.result;
   if(id!==generation)return;
   active=null;await processAudio(audio,id);
  }catch(err){
   if(id!==generation)return;
   active=null;set('ready',err.message==='busy'?'busy':'microphone');
  }
 };
 button('stop').onclick=()=>{
  if(phase!=='recording')return;
  set('reading');active.stop();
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
 button('cancel').onclick=()=>{if(pending())cancel();};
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
