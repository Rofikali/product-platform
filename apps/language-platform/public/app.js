import {insertText,deletePrevious} from './text.js';
import {keyGroups} from './keyboard.js';
import {PHONETIC_KEYS,phoneticWord,suggestion,previewPhrase,parseCustomLexicon,romanSpan,writingChoices,serializeCustomLexicon,decodeCustomDictionary,MAX_DICTIONARY_BYTES} from './transliteration.js';
import {openProject,saveProject,PAGE_DEFAULTS,PAGE_SIZES,formatSelection,formatParagraphs,pageSettings,moveLayout,documentBlocks,decodeText,textMetrics,MAX_TEXT_BYTES,MAX_LIVE_METRIC_UNITS,inspectSelection,createDocumentHistory,createUnsavedTracker} from './documents.js';
import {docxSizeWarning,exportDocx,DOCX_MIME} from './docx-export.js';
import {GUIDES,guidedDraft,TEMPLATES,getTemplate} from './document-templates.js';
import {findNext,replaceAllLiteral} from './document-search.js';
const $=id=>document.getElementById(id);
const editor=$('editor'),language=$('language'),keyboard=$('keyboard'),status=$('status');
// Only translate owned UI labels and prompts. Never walk or rewrite user text.
const interfaceLanguage=$('interface-language');
const ui=(en,as)=>interfaceLanguage.value==='as'?as:en;
const interfaceLabels=Array.from(document.querySelectorAll('[data-as]'),node=>({
 node,en:node.textContent,as:node.dataset.as
}));
function display(node,en,as){
 node.lang=interfaceLanguage.value;
 node.textContent=ui(en,as);
}
let composition=false,documentRevision=0,importPending=false;
let layout=null,lastEditorValue=editor.value,layoutComposing=false,layoutTimer=0;
const editorSnapshot=()=>({layout,text:editor.value,start:editor.selectionStart,end:editor.selectionEnd,direction:editor.selectionDirection});
const history=createDocumentHistory(editorSnapshot());let beforeEdit=null,compositionBefore=null;
function historyControls(){
 const s=history.state();$('undo').disabled=composition||!s.canUndo;$('redo').disabled=composition||!s.canRedo;
 display($('history-status'),
  !s.tracked?'History paused for large document.':s.states+' recent edit(s) retained in this tab.',
  !s.tracked?'ডাঙৰ নথিৰ বাবে সম্পাদনাৰ ইতিহাস ৰখা বন্ধ আছে।':s.states+' টা শেহতীয়া অৱস্থা এই টেবত ৰখা হৈছে।');
}
const unsaved=createUnsavedTracker(),dictionaryEdits=createUnsavedTracker();
let leaveGuardAttached=false,session=0;
const guidedEdits=createUnsavedTracker();
let guideComposing=false;
const hasChanges=()=>unsaved.dirty()||dictionaryEdits.dirty()||guidedEdits.dirty();
function beforeLeave(event){if(hasChanges()){event.preventDefault();event.returnValue=true;}}
function unsavedControls(){
 const dirty=hasChanges();
 display($('dictionary-warning'),
  dictionaryEdits.dirty()?'Dictionary changes are held in this tab. Apply any draft you want to keep and export the active dictionary before leaving.':'',
  dictionaryEdits.dirty()?'অভিধানৰ সালসলনি এই টেবত আছে। ৰাখিবলগীয়া খচৰাখন সক্ৰিয় কৰক আৰু যোৱাৰ আগতে অভিধানখন ৰপ্তানি কৰক।':'');
 if(dirty&&!leaveGuardAttached){window.addEventListener('beforeunload',beforeLeave);leaveGuardAttached=true;}
 if(!dirty&&leaveGuardAttached){window.removeEventListener('beforeunload',beforeLeave);leaveGuardAttached=false;}
 $('acknowledge-saved').disabled=!dirty||composition||dictionaryComposing||guideComposing||layoutComposing;
 const warning=$('unsaved-status');
 if(guidedEdits.dirty())display(warning,'Unsaved form. Insert the preview into the editor before exporting.','প্ৰপত্ৰ সংৰক্ষণ কৰা হোৱা নাই। ৰপ্তানিৰ আগতে পূৰ্বদৰ্শনৰ পাঠ লিখনীত সুমুৱাওক।');
 else if(dictionaryEdits.dirty())display(warning,'Unsaved dictionary changes. Export your dictionary and any document before leaving.','অভিধানৰ সালসলনি সংৰক্ষণ কৰা হোৱা নাই। যোৱাৰ আগতে অভিধান আৰু নথি ৰপ্তানি কৰক।');
 else if(dirty)display(warning,'Changes not acknowledged as saved. Export a copy before leaving.','সংৰক্ষণ নিশ্চিত কৰা হোৱা নাই। যোৱাৰ আগতে এটা প্ৰতিলিপি ৰপ্তানি কৰক।');
 else display(warning,'No unacknowledged edits. This app does not autosave.','কোনো অসূচিত সম্পাদনা নাই। এই সঁজুলিয়ে স্বয়ংক্ৰিয়ভাৱে সংৰক্ষণ নকৰে।');
}
function changed(){
 if(!composition)lastEditorValue=editor.value;
 invalidatePages();
 dismissInline();unsaved.edited();unsavedControls();clearInspection();documentRevision++;count();historyControls();
}
function dictionaryChanged(){
 dismissInline();dictionaryEdits.edited();unsavedControls();
}
$('acknowledge-saved').onclick=()=>{
 if(composition||dictionaryComposing||guideComposing||!hasChanges())return;
 const token=unsaved.token(),dictToken=dictionaryEdits.token(),guideToken=guidedEdits.token();
 if(!confirm(ui('Have you kept the form, document and dictionary you need, or accepted losing the changes? This action saves no files.','প্ৰয়োজনীয় প্ৰপত্ৰ, নথি আৰু অভিধান সংৰক্ষণ কৰিছেনে অথবা সালসলনি ত্যাগ কৰিবলৈ মান্তি হৈছেনে? এই কাৰ্যই কোনো ফাইল সংৰক্ষণ নকৰে।')))return;
 if(composition||dictionaryComposing||guideComposing||guideToken!==guidedEdits.token()||token!==unsaved.token()||dictToken!==dictionaryEdits.token())return;
 unsaved.acknowledge(token);dictionaryEdits.acknowledge(dictToken);guidedEdits.acknowledge(guideToken);
 unsavedControls();status.textContent=ui('Leave warning acknowledged. No file was saved by this action.','সতৰ্কবাণী গ্ৰহণ কৰা হৈছে। এই কাৰ্যই ফাইল সংৰক্ষণ কৰা নাই।');
};
const graphemeSegmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('as',{granularity:'grapheme'}):null;
function graphemeCount(value){if(!graphemeSegmenter)return null;let total=0;for(const _part of graphemeSegmenter.segment(value))total++;return total;}
function count(){
 const value=editor.value,m=value.length<=MAX_LIVE_METRIC_UNITS?textMetrics(value):null;
 const warning=docxSizeWarning(value,m?.lines);
 display($('export-limit'),warning?warning+' Use Download TXT or Print / Save PDF instead.':'',
  warning?'DOCX সীমা অতিক্ৰম কৰিছে (65,536 UTF-16 একক বা 4,096 অনুচ্ছেদ)। TXT বা PDF বাছি লওক।':'');
 const characters=m?(graphemeCount(value)??m.points):0;
 const characterName=graphemeSegmenter?'character':'Unicode code point';
 const countText=m?m.words+' '+(m.words===1?'word':'words')+' · '+characters+' '+characterName+(characters===1?'':'s')+' · '+m.lines+' '+(m.lines===1?'line':'lines'):'Live counts paused above 1,048,576 UTF-16 units.';
 const assameseCount=m?m.words+' শব্দ · '+characters+' আখৰ · '+m.lines+' শাৰী':'1,048,576 UTF-16 এককৰ ওপৰত গণনা স্থগিত থাকে।';
 display($('count'),countText,assameseCount);
}
function clearInspection(){ $('inspection-rows').replaceChildren();$('inspection-status').textContent='Select text, then inspect.'; }
$('clear-inspection').onclick=clearInspection;
$('inspect-selection').onclick=()=>{
 clearInspection();
 if(composition){$('inspection-status').textContent='Finish composing first.';return;}
 try{
  const result=inspectSelection(editor.value,editor.selectionStart,editor.selectionEnd);
  $('inspection-status').textContent='Inspected snapshot: offsets '+result.start+'–'+result.end+' · '+result.points+' code points · '+result.units+' UTF-16 units · '+result.bytes+' UTF-8 bytes.';
  for(const row of result.rows){
   const tr=document.createElement('tr');
   for(const value of [row.offset,row.code,row.units,row.bytes,row.category]){const td=document.createElement('td');td.textContent=String(value);tr.append(td);}
   $('inspection-rows').append(tr);
  }
 }catch(e){$('inspection-status').textContent=e.message;}
};

function apply(result,focusEditor=true,options={}){
 const before=editorSnapshot();
 const next=options.reset?null:moveLayout(layout,before.text,result.text,before,options.replace);
 layout=options.decorate?options.decorate(next):next;
 beforeEdit=null;editor.value=result.text;
 if(focusEditor)editor.focus();
 editor.setSelectionRange(result.cursor,result.cursor);
 history.record(editorSnapshot(),before);syncPageControls();changed();
}
function insert(text,focusEditor=true){if(composition){status.textContent='Finish composing first.';return;}apply(insertText(editor.value,editor.selectionStart,editor.selectionEnd,text),focusEditor);}
function render(){keyboard.replaceChildren();editor.lang=language.value.split('-')[0];for(const group of keyGroups(language.value)){const field=document.createElement('fieldset');const legend=document.createElement('legend');legend.textContent=group.label;legend.lang=editor.lang;field.append(legend);const row=document.createElement('div');row.className='keyboard';for(const key of group.keys){const btn=document.createElement('button');btn.type='button';btn.textContent=key;btn.lang=editor.lang;btn.addEventListener('pointerdown',e=>e.preventDefault());btn.addEventListener('click',event=>insert(key,!(event.detail===0&&document.activeElement===btn)));row.append(btn);}field.append(row);keyboard.append(field);}}
language.addEventListener('change',()=>{dismissInline();render();});editor.addEventListener('beforeinput',event=>{
 if(composition||event.isComposing)return;
 if(event.inputType==='historyUndo'||event.inputType==='historyRedo'){
  if(event.cancelable){event.preventDefault();restoreHistory(event.inputType==='historyUndo'?'undo':'redo');}
  beforeEdit=null;return;
 }
 beforeEdit={...editorSnapshot(),inputType:event.inputType};
});
editor.addEventListener('input',event=>{
 if(!composition&&!event.isComposing){
  layout=moveLayout(layout,lastEditorValue,editor.value,beforeEdit);
  if(event.inputType==='historyUndo'||event.inputType==='historyRedo')history.reset(editorSnapshot());
  else history.record(editorSnapshot(),beforeEdit);
 }
 beforeEdit=null;changed();
 if(!composition&&!event.isComposing&&event.inputType!=='historyUndo'&&event.inputType!=='historyRedo')showInline();
});
editor.addEventListener('compositionstart',()=>{composition=true;dismissInline();compositionBefore=editorSnapshot();beforeEdit=null;clearInspection();historyControls();unsavedControls();});
editor.addEventListener('compositionend',()=>{composition=false;layout=moveLayout(layout,lastEditorValue,editor.value,compositionBefore);history.record(editorSnapshot(),compositionBefore);compositionBefore=null;beforeEdit=null;changed();});
function restoreHistory(kind,focusEditor=true){
 if(composition)return;
 const target=history[kind](editorSnapshot());beforeEdit=null;
 if(!target){historyControls();return;}
 
 layout=target.layout??null;syncPageControls();editor.value=target.text;if(focusEditor)editor.focus();editor.setSelectionRange(target.start,target.end,target.direction);changed();
 status.textContent=kind==='undo'?'Undid edit.':'Redid edit.';
}
editor.addEventListener('keydown',event=>{
 if(composition||event.isComposing||event.altKey||!(event.ctrlKey||event.metaKey))return;
 const key=event.key.toLowerCase();
 if(key==='z'||(key==='y'&&!event.shiftKey)){event.preventDefault();restoreHistory(key==='y'||event.shiftKey?'redo':'undo');}
});
const preserveButtonFocus=event=>!(event.detail===0&&document.activeElement===event.currentTarget);
$('undo').onclick=event=>restoreHistory('undo',preserveButtonFocus(event));$('redo').onclick=event=>restoreHistory('redo',preserveButtonFocus(event));
$('space').onclick=event=>insert(' ',preserveButtonFocus(event));$('newline').onclick=event=>insert('\n',preserveButtonFocus(event));$('backspace').onclick=event=>{if(!composition)apply(deletePrevious(editor.value,editor.selectionStart,editor.selectionEnd),preserveButtonFocus(event));};
$('clear').onclick=()=>{if(composition)return;if((editor.value||layout)&&!confirm(ui('Clear this document?','এই নথিৰ পাঠ মচিবনে?')))return;apply({text:'',cursor:0},true,{reset:true});};
$('copy').onclick=async()=>{
 const current=session;
 try{await navigator.clipboard.writeText(editor.value);if(session===current)status.textContent='Copied.';}
 catch{if(session===current)status.textContent='Clipboard unavailable. Select and copy the text manually.';}
};
function downloadBlob(blob,name){const url=URL.createObjectURL(blob);try{const link=document.createElement('a');link.href=url;link.download=name;link.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}}
$('download').onclick=()=>{if(composition){status.textContent='Finish composing first.';return;}try{downloadBlob(new Blob([editor.value],{type:'text/plain;charset=utf-8'}),'document.txt');}catch{status.textContent='TXT download unavailable.';}};
$('download-docx').onclick=()=>{
 if(composition){status.textContent='Finish composing first.';return;}
 try{const bytes=exportDocx(editor.value,layout);downloadBlob(new Blob([bytes],{type:DOCX_MIME}),'document.docx');status.textContent='DOCX download requested. Check the file in your document editor.';}
 catch(e){status.textContent=e instanceof Error?e.message:'DOCX export unavailable.';}
};
const templateSelect=$('template-select'),templatePreview=$('template-preview'),templateInsert=$('template-insert'),templateStatus=$('template-status');
let templateSnapshot=null;
for(const t of TEMPLATES){
 const option=document.createElement('option');option.value=t.id;option.textContent=t.label;option.lang=t.lang;templateSelect.append(option);
}
function clearTemplatePreview(){templateSnapshot=null;templatePreview.value='';templatePreview.lang='en';templateInsert.disabled=true;templateStatus.textContent='Choose a template and preview it.';}
templateSelect.addEventListener('change',clearTemplatePreview);
$('template-show').onclick=()=>{
 clearTemplatePreview();
 const t=getTemplate(templateSelect.value);
 if(!t){templateStatus.textContent='Choose a template first.';return;}
 templateSnapshot=t;templatePreview.lang=t.lang;templatePreview.value=t.text;
 templateInsert.disabled=false;templateStatus.textContent='Preview only. Replace bracketed placeholders after insertion.';
};
templateInsert.onclick=()=>{
 if(composition){templateStatus.textContent='Finish composing first.';return;}
 const t=templateSnapshot;
 if(!t||templateSelect.value!==t.id){clearTemplatePreview();return;}
 const revision=documentRevision,text=editor.value,a=editor.selectionStart,b=editor.selectionEnd;
 if(a!==b&&!confirm(ui('Replace the selected text with this template?','নিৰ্বাচিত পাঠৰ ঠাইত এই আৰ্হি সুমুৱাবনে?'))){templateStatus.textContent='Insertion cancelled.';return;}
 if(composition||revision!==documentRevision||editor.value!==text||editor.selectionStart!==a||editor.selectionEnd!==b||templateSnapshot!==t||templateSelect.value!==t.id){clearTemplatePreview();templateStatus.textContent='Document or template changed; preview again.';return;}
 apply(insertText(text,a,b,t.text));templateStatus.textContent='Template inserted. Edit the placeholders and review.';
};
const search=$('search-term'),replacement=$('replace-term'),searchStatus=$('search-status');
$('find-next').onclick=()=>{
 if(composition){searchStatus.textContent='Finish composing first.';return;}
 try{const result=findNext(editor.value,search.value,editor.selectionEnd);
 if(!result){searchStatus.textContent='No matching text.';return;}
 editor.focus();editor.setSelectionRange(result.start,result.end);searchStatus.textContent=result.wrapped?'Match found from beginning.':'Match found.';}
 catch(e){searchStatus.textContent=e.message;}
};
$('replace-all').onclick=()=>{
 if(composition){searchStatus.textContent='Finish composing first.';return;}
 try{const rev=documentRevision,result=replaceAllLiteral(editor.value,search.value,replacement.value);
 if(!result.count){searchStatus.textContent='No matching text.';return;}
 if(!confirm(ui('Replace '+result.count+' literal match(es) in this document?',result.count+' টা মিল থকা পাঠ সলনি কৰিবনে?'))){searchStatus.textContent='Replacement cancelled.';return;}
 if(composition||rev!==documentRevision){searchStatus.textContent='Document changed; try again.';return;}
 apply({text:result.text,cursor:0},true,{replace:{term:search.value,value:replacement.value}});searchStatus.textContent='Replaced '+result.count+' match(es).';}
 catch(e){searchStatus.textContent=e.message;}
};
const roman=$('roman'),candidate=$('candidate'),useCandidate=$('use-candidate');
let customLexicon=null,proposed=null,romanComposing=false;
// The word builder only runs when the writer opens it. It never modifies lookups.
const soundPanel=$('phonetic'),soundInsert=$('sound-insert');
let soundPreview=null;
for(const {key,kind,letter,sign} of PHONETIC_KEYS){
 const pair=document.createElement('span'),code=document.createElement('code'),example=document.createElement('span');
 code.textContent=key;example.lang='as';
 example.textContent=kind==='vowel'?letter+' · ক'+sign:kind==='mark'?'ক'+letter:letter;
 pair.append(code,' ',example);$('sound-'+kind).append(pair);
}
function refreshSound(){
 soundPreview=null;soundInsert.disabled=true;
 $('sound-word').textContent='';$('sound-parts').textContent='';
 const note=$('sound-note');note.textContent='';
 if(!soundPanel.open||romanComposing||!roman.value)return;
 const source=roman.value,key=source.toLowerCase();
 if(customLexicon?.lookup(key)){
  display(note,'Your personal word is active. Use Insert suggestion above.','নিজৰ অভিধানৰ শব্দটো সক্ৰিয়। ওপৰৰ পৰামৰ্শ সুমুৱাওক।');return;
 }
 const built=phoneticWord(source);
 if(!built){
  display(note,'Check the keys and join signs. Use a single word of up to 32 keystrokes.','আখৰ আৰু সংযোগ চিন পৰীক্ষা কৰক। সৰ্বাধিক 32 টা চাবি ব্যৱহাৰ কৰি এটা শব্দ লিখক।');return;
 }
 $('sound-word').textContent=built.text;$('sound-parts').textContent=built.parts.join(' · ');
 if(suggestion(source)&&suggestion(source)!==built.text){
  display(note,'This spelling differs from the dictionary suggestion above. Choose deliberately.','এই বানান ওপৰৰ অভিধানৰ পৰামৰ্শতকৈ বেলেগ। চাই বাছি লওক।');
 }
 soundPreview={source,text:built.text,dictionary:customLexicon};soundInsert.disabled=false;
}
soundPanel.addEventListener('toggle',refreshSound);
soundInsert.addEventListener('click',()=>{
 const snap=soundPreview,revision=documentRevision,doc=editorSnapshot();
 const current=()=>snap&&soundPreview===snap&&soundPanel.open&&!romanComposing&&!composition&&!dictionaryComposing&&
  roman.value===snap.source&&snap.dictionary===customLexicon&&$('sound-word').textContent===snap.text&&
  revision===documentRevision&&doc.text===editor.value&&doc.start===editor.selectionStart&&doc.end===editor.selectionEnd;
 if(!current()){refreshSound();return;}
 if(doc.start!==doc.end&&!confirm(ui('Replace selected text with this word?','নিৰ্বাচিত পাঠৰ ঠাইত এই শব্দটো সুমুৱাবনে?')))return;
 if(!current()){refreshSound();return;}
 apply(insertText(doc.text,doc.start,doc.end,snap.text));
});
function refreshWord(){
 const source=roman.value,text=romanComposing?null:suggestion(source,customLexicon);
 proposed=text?{source,text}:null;
 candidate.textContent=text||(romanComposing?'Finish composing first.':'No candidate in the active experimental dictionary.');
 useCandidate.disabled=!proposed;refreshSound();
 const ranked=$('ranked-suggestions'),lexicon=customLexicon;
 ranked.replaceChildren();
 if(romanComposing)return;
 for(const entry of writingChoices(source,lexicon)){
  if(entry.kind==='exact')continue;
  const button=document.createElement('button');button.type='button';
  const label=document.createElement('span');label.lang='as';label.textContent=entry.text;
  const detail=document.createElement('span');detail.lang='en';detail.textContent=' · '+entry.key+' ('+(entry.kind==='prefix'?'prefix':'edit distance '+entry.cost)+')';
  button.append(label,detail);
  button.addEventListener('click',()=>{
   if(romanComposing||composition)return;
   if(roman.value!==source||customLexicon!==lexicon||!ranked.contains(button)){refreshWord();return;}
   insert(entry.text);
  });
  ranked.append(button);
 }
}
roman.addEventListener('input',refreshWord);
roman.addEventListener('compositionstart',()=>{romanComposing=true;refreshWord();});
roman.addEventListener('compositionend',()=>{romanComposing=false;refreshWord();});
useCandidate.onclick=()=>{
 if(romanComposing||composition)return;
 if(!proposed||roman.value!==proposed.source){refreshWord();return;}
 insert(proposed.text);
};
const phrase=$('roman-phrase'),phraseOutput=$('phrase-output'),phraseStatus=$('phrase-status'),phraseInsert=$('insert-phrase');
let phraseSnapshot=null,phraseComposing=false;
function invalidatePhrase(){phraseSnapshot=null;phraseOutput.value='';phraseInsert.disabled=true;phraseStatus.textContent='Preview your phrase before inserting.';}
phrase.addEventListener('input',invalidatePhrase);
phrase.addEventListener('compositionstart',()=>{phraseComposing=true;invalidatePhrase();});
phrase.addEventListener('compositionend',()=>{phraseComposing=false;invalidatePhrase();});
$('preview-phrase').onclick=()=>{
 invalidatePhrase();
 if(phraseComposing||composition){phraseStatus.textContent='Finish composing first.';return;}
 try{
  const source=phrase.value,result=previewPhrase(source,customLexicon);
  phraseOutput.value=result.text;
  phraseStatus.textContent=result.converted+' converted · '+result.unknown+' unknown Roman tokens preserved · '+result.skipped+' other tokens preserved.';
  if(result.converted){phraseSnapshot={source,text:result.text};phraseInsert.disabled=false;}
 }catch(e){phraseStatus.textContent=e.message;}
};
phraseInsert.onclick=()=>{
 if(phraseComposing||composition){phraseStatus.textContent='Finish composing first.';return;}
 if(!phraseSnapshot||phrase.value!==phraseSnapshot.source){invalidatePhrase();return;}
 insert(phraseSnapshot.text);phraseStatus.textContent='Inserted preview. Review the text.';
};

const dictionaryDraft=$('custom-lexicon'),dictionaryStatus=$('dictionary-status'),applyDictionary=$('apply-dictionary');
let dictionaryComposing=false,dictionaryRevision=0,dictionaryReadPending=false;
const dictionaryFile=$('dictionary-file');
function activeDictionaryStatus(){return (customLexicon?.size||0)+' custom entries active · '+(customLexicon?.overrides||0)+' built-in keys overridden.';}
function resetDictionary(){dictionaryRevision++;customLexicon=null;dictionaryDraft.value='';refreshWord();invalidatePhrase();dictionaryStatus.textContent=activeDictionaryStatus();}
dictionaryDraft.addEventListener('input',()=>{dictionaryRevision++;dictionaryChanged();dictionaryStatus.textContent='Draft not applied. '+activeDictionaryStatus();});
dictionaryDraft.addEventListener('compositionstart',()=>{dictionaryRevision++;dictionaryComposing=true;applyDictionary.disabled=true;unsavedControls();});
dictionaryDraft.addEventListener('compositionend',()=>{dictionaryRevision++;dictionaryComposing=false;applyDictionary.disabled=false;dictionaryChanged();});
applyDictionary.onclick=()=>{
 if(dictionaryComposing||composition||phraseComposing||romanComposing){dictionaryStatus.textContent='Finish composing first.';return;}
 try{
  const next=parseCustomLexicon(dictionaryDraft.value);
  dictionaryRevision++;customLexicon=next;dictionaryChanged();refreshWord();invalidatePhrase();
  dictionaryStatus.textContent=activeDictionaryStatus();
 }catch(e){dictionaryStatus.textContent=e.message+'. Previous active dictionary unchanged.';}
};
$('clear-dictionary').onclick=()=>{if(!dictionaryComposing&&!composition&&!phraseComposing&&!romanComposing){
  resetDictionary();dismissInline();dictionaryEdits.acknowledge(dictionaryEdits.token());unsavedControls();
 }};
// Import only a validated draft. Applying it remains a separate explicit action.
dictionaryFile.addEventListener('change',async()=>{
 const file=dictionaryFile.files?.[0];dictionaryFile.value='';if(!file)return;
 if(dictionaryReadPending)return;
 if(dictionaryComposing||composition||phraseComposing||romanComposing){dictionaryStatus.textContent='Finish composing first.';return;}
 if(file.size>MAX_DICTIONARY_BYTES){dictionaryStatus.textContent='Dictionary file exceeds byte limit. Previous active dictionary unchanged.';return;}
 const rev=dictionaryRevision,previous=dictionaryDraft.value;
 dictionaryReadPending=true;dictionaryFile.disabled=true;
 const current=()=>rev===dictionaryRevision&&dictionaryDraft.value===previous&&!dictionaryComposing&&!composition&&!phraseComposing&&!romanComposing;
 try{
  const bytes=await file.arrayBuffer();
  if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==file.size)throw new Error('Invalid file size');
  const draft=decodeCustomDictionary(new Uint8Array(bytes));
  if(!current())return;
  dictionaryRevision++;dictionaryDraft.value=draft;dictionaryChanged();
  dictionaryStatus.textContent='Imported validated draft. Apply dictionary to activate. '+activeDictionaryStatus();
 }catch{if(current())dictionaryStatus.textContent='Invalid UTF-8 dictionary file. Previous draft and active dictionary unchanged.';}
 finally{dictionaryReadPending=false;dictionaryFile.disabled=false;}
});
$('export-dictionary').onclick=()=>{
 if(dictionaryComposing||composition||phraseComposing||romanComposing){dictionaryStatus.textContent='Finish composing first.';return;}
 if(!customLexicon?.size){dictionaryStatus.textContent='No active custom entries to export.';return;}
 try{downloadBlob(new Blob([serializeCustomLexicon(customLexicon)],{type:'text/plain;charset=utf-8'}),'assamese-dictionary.txt');dictionaryStatus.textContent='Active dictionary export requested. '+activeDictionaryStatus();}
 catch{dictionaryStatus.textContent='Dictionary export unavailable.';}
};
$('import').addEventListener('change',async()=>{
 const input=$('import'),file=input.files?.[0];input.value='';if(!file)return;
 if(importPending){status.textContent='Wait for the current text file read to finish.';return;}
 if(composition){status.textContent='Finish composing before opening a file.';return;}
 if(file.size>MAX_TEXT_BYTES){status.textContent='File exceeds 1 MiB.';return;}
 const rev=documentRevision;importPending=true;input.disabled=true;
 try{const bytes=await file.arrayBuffer();if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==file.size)throw new Error('Invalid file size');const value=decodeText(new Uint8Array(bytes));if(composition||rev!==documentRevision){status.textContent='Document changed while reading; open the file again.';return;}if((editor.value||layout)&&!confirm(ui('Replace the current document?','বৰ্তমানৰ নথিখন সলনি কৰিবনে?')))return;apply({text:value,cursor:0},true,{reset:true});status.textContent='Opened local UTF-8 text.';}catch{if(rev===documentRevision)status.textContent='Unable to open this file as UTF-8 text.';}finally{importPending=false;input.disabled=false;}
});
function preparePrint(){
 const snapshot=$('print-document');clearPrint();snapshot.lang=editor.lang;
 if(!layout&&!$('layout-tools').open){snapshot.textContent=editor.value;return true;}
 try{
  snapshot.replaceChildren(...buildSheets(editor.value,layout||PAGE_DEFAULTS));
  snapshot.classList.add('lp-formatted');return true;
 }catch(e){layoutError(e);return false;}
}
function clearPrint(){$('print-document').replaceChildren();$('print-document').classList.remove('lp-formatted');}
$('print').onclick=()=>{
 if(composition||layoutComposing||!preparePrint())return;
 try{window.print();}catch{clearPrint();status.textContent='Printing unavailable.';}
};
window.addEventListener('beforeprint',preparePrint);
window.addEventListener('afterprint',clearPrint);
window.addEventListener('pagehide',()=>{dropPreview();session++;dismissInline();documentRevision++;clearPrint();resetDictionary();clearInspection();clearTemplatePreview();beforeEdit=null;compositionBefore=null;history.reset(editorSnapshot());historyControls();});

// Opt-in Roman assistance. Only a deliberate click or highlighted Enter commits.
const inlineMode=$('inline-mode'),inlineList=$('inline-choices'),inlineStatus=$('inline-status');
let inline=null,highlight=-1;
function dismissInline(){
 inline=null;highlight=-1;
 inlineList.replaceChildren();inlineList.hidden=true;inlineStatus.textContent='';
}
function inlineCurrent(snapshot){
 if(!snapshot||inline!==snapshot||!inlineMode.checked||composition||dictionaryComposing||
    snapshot.revision!==documentRevision||snapshot.lexicon!==customLexicon)return false;
 const now=romanSpan(editor.value,editor.selectionStart,editor.selectionEnd);
 return !!now&&now.start===snapshot.start&&now.end===snapshot.end&&now.key===snapshot.key;
}
function acceptInline(snapshot,index){
 if(!inlineCurrent(snapshot)||!snapshot.choices[index])return;
 const result=insertText(editor.value,snapshot.start,snapshot.end,snapshot.choices[index].text);
 apply(result);
}
function showInline(){
 dismissInline();
 if(!inlineMode.checked||composition||dictionaryComposing)return;
 const span=romanSpan(editor.value,editor.selectionStart,editor.selectionEnd);
 if(!span)return;
 const choices=writingChoices(span.key,customLexicon).slice(0,5);
 if(!choices.length)return;
 const snapshot={...span,choices,revision:documentRevision,lexicon:customLexicon};
 inline=snapshot;
 for(const [i,choice] of choices.entries()){
  const button=document.createElement('button');
  button.type='button';button.textContent=choice.text;button.title=choice.key;
  button.addEventListener('pointerdown',event=>event.preventDefault());
  button.addEventListener('click',()=>acceptInline(snapshot,i));
  inlineList.append(button);
 }
 inlineList.hidden=false;
 display(inlineStatus,choices.length+' available · ↓ to choose · Esc to dismiss',choices.length+' টা পৰামৰ্শ · বাছিবলৈ ↓ · আঁতৰাবলৈ Esc');
}
inlineMode.addEventListener('change',()=>{
 $('inline-help').hidden=!inlineMode.checked;
 if(inlineMode.checked)showInline();else dismissInline();
});
editor.addEventListener('selectionchange',()=>{if(inline&&!inlineCurrent(inline))dismissInline();});
editor.addEventListener('keydown',event=>{
 if(!inline||event.isComposing||composition||event.keyCode===229||
    event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 if(!inlineCurrent(inline)){dismissInline();return;}
 if(event.key==='Escape'){event.preventDefault();dismissInline();return;}
 if(event.key==='Enter'&&highlight>=0){
  event.preventDefault();acceptInline(inline,highlight);return;
 }
 if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
 event.preventDefault();
 const count=inline.choices.length;
 if(highlight>=0)inlineList.children[highlight].classList.remove('selected');
 const down=event.key==='ArrowDown';
 highlight=highlight<0?(down?0:count-1):(highlight+(down?1:-1)+count)%count;
 inlineList.children[highlight].classList.add('selected');
 inlineStatus.textContent=inline.choices[highlight].text+' · '+(highlight+1)+' / '+count+ui(' · Enter to insert',' · সুমুৱাবলৈ Enter');
});

// Normal Clear is undoable. This explicitly ends the current customer's session.
$('finish-session').onclick=()=>{
 const pending=()=>composition||layoutComposing||guideComposing||romanComposing||phraseComposing||dictionaryComposing||importPending||dictionaryReadPending;
 if(pending()){status.textContent='Finish typing or wait for the file to open first.';return;}
 const revision=documentRevision,dictRevision=dictionaryRevision,guideToken=guidedEdits.token();
 if(!confirm(ui('End this customer session? Save your copies first. Text, history, personal dictionary and drafts in this tab will be lost. Downloads, clipboard and other tabs remain.','এই গ্ৰাহকৰ কাম সামৰিবনে? প্ৰথমে প্ৰতিলিপি সংৰক্ষণ কৰক। এই টেবৰ পাঠ, ইতিহাস, নিজৰ অভিধান আৰু খচৰা মচা যাব। ডাউনলোড, ক্লিপব’ৰ্ড আৰু আন টেবত থকা তথ্য থাকিব।')))return;
 if(pending()||revision!==documentRevision||dictRevision!==dictionaryRevision||guideToken!==guidedEdits.token())return;
 session++;documentRevision++;beforeEdit=null;compositionBefore=null;
 dismissInline();inlineMode.checked=false;$('inline-help').hidden=true;
 for(const field of [editor,roman,phrase,search,replacement,templateSelect,dictionaryFile,$('project-open'),$('import')])field.value='';
 layout=null;lastEditorValue='';$('project-message').textContent='';dropPreview();syncPageControls();
 $('layout-tools').open=false;$('page-zoom').checked=false;
 $('layout-message').textContent='';$('page-count').textContent='';
 editor.setSelectionRange(0,0);history.reset(editorSnapshot());
 soundPanel.open=false;$('sound-reference').open=false;
 clearInspection();clearPrint();clearTemplatePreview();resetDictionary();resetGuide();$('guided').open=false;
 candidate.textContent='';$('search-status').textContent='';
 unsaved.acknowledge(unsaved.token());dictionaryEdits.acknowledge(dictionaryEdits.token());
 count();historyControls();unsavedControls();
 status.textContent=ui('Session ended. Check the device clipboard, downloads and other tabs.','কাম সামৰা হ’ল। ডিভাইচৰ ক্লিপব’ৰ্ড, ডাউনলোড আৰু আন টেব পৰীক্ষা কৰক।');
 document.querySelector('.session-disclosure').open=false;editor.focus();
};
// Guided forms always render into a plain-text preview before an explicit insert.
const guideType=$('guide-type'),guideOutput=$('guide-output'),guideFields=$('guide-fields');
const guidePreview=$('guide-preview'),guideStatus=$('guide-status'),guideInsert=$('guide-insert');
let guide=null,guideSnapshot=null;
function updateGuideLabels(){
 for(const [i,g] of GUIDES.entries()){
  const option=guideType.options[i+1];
  display(option,g.en,g.as);
 }
 for(const field of guide?.fields??[]){
  const label=$('guide-label-'+field.key);
  display(label,field.en,field.as);
 }
}
let guideMessage=['',''];
function promptGuide(en,as){
 guideMessage=[en,as];display(guideStatus,en,as);
}
function invalidateGuide(){
 guideSnapshot=null;guidePreview.value='';guideInsert.disabled=true;promptGuide('','');
}
function readGuide(){
 return Object.fromEntries((guide?.fields??[]).map(f=>[f.key,$('guide-'+f.key).value]));
}
function hasGuideText(){return Object.values(readGuide()).some(value=>value.length>0);}
function resetGuide(next=null){
 guide=next;guideType.value=guide?.id??'';
 guideFields.replaceChildren();invalidateGuide();guideComposing=false;
 for(const field of guide?.fields??[]){
  const label=document.createElement('label'),box=document.createElement(field.multiline?'textarea':'input');
  box.id='guide-'+field.key;box.maxLength=field.limit;box.required=true;
  box.autocomplete='off';box.spellcheck=false;box.lang=guideOutput.value;
  if(field.multiline)box.rows=3;else box.type='text';
  label.htmlFor=box.id;label.id='guide-label-'+field.key;
  const row=document.createElement('div');
  if(field.multiline)row.className='wide';
  row.append(label,box);guideFields.append(row);
 }
 updateGuideLabels();
 $('guide-show').disabled=!guide;$('guide-clear').disabled=!guide;
 guidedEdits.acknowledge(guidedEdits.token());unsavedControls();
}
for(const g of GUIDES){
 const option=document.createElement('option');option.value=g.id;guideType.append(option);
}
guideType.addEventListener('change',()=>{
 if(guideComposing||(hasGuideText()&&!confirm(ui('Discard the typed fields and switch document type?','লিখা তথ্য মচি নথিৰ প্ৰকাৰ সলনি কৰিবনে?')))){
  guideType.value=guide?.id??'';return;
 }
 resetGuide(GUIDES.find(g=>g.id===guideType.value));
});
guideOutput.addEventListener('change',()=>{
 invalidateGuide();
 for(const input of guideFields.querySelectorAll('input,textarea'))input.lang=guideOutput.value;
});
guideFields.addEventListener('compositionstart',()=>{guideComposing=true;invalidateGuide();unsavedControls();});
function guideEdited(){
 invalidateGuide();guidedEdits.edited();unsavedControls();
}
guideFields.addEventListener('compositionend',()=>{guideComposing=false;guideEdited();});
guideFields.addEventListener('input',guideEdited);
$('guide-clear').onclick=()=>{
 if(!guideComposing&&(!hasGuideText()||confirm(ui('Clear these fields and the preview? The editor stays unchanged.','প্ৰপত্ৰৰ তথ্য আৰু পূৰ্বদৰ্শন মচিবনে? লিখনী একেই থাকিব।'))))resetGuide(guide);
};
$('guide-show').onclick=()=>{
 invalidateGuide();
 if(!guide||guideComposing||composition)return;
 const data=readGuide();
 for(const field of guide.fields){
  if(!data[field.key].trim()){
   promptGuide('Complete the required field.','প্ৰয়োজনীয় তথ্য পূৰণ কৰক।');$('guide-'+field.key).focus();return;
  }
 }
 try{
  const text=guidedDraft(guide.id,guideOutput.value,data);
  guideSnapshot={text,guide,lang:guideOutput.value,values:JSON.stringify(data)};
  guidePreview.lang=guideOutput.value;guidePreview.value=text;guideInsert.disabled=false;
  promptGuide('Review the preview before insertion.','সুমুওৱাৰ আগতে পূৰ্বদৰ্শন পৰীক্ষা কৰক।');
 }catch{promptGuide('Check the length and characters in the fields.','তথ্যৰ দৈৰ্ঘ্য আৰু আখৰ পৰীক্ষা কৰক।');}
};
guideInsert.onclick=()=>{
 const snap=guideSnapshot,revision=documentRevision,doc=editorSnapshot();
 const current=()=>snap&&snap===guideSnapshot&&guide===snap.guide&&guideType.value===guide.id&&
  !composition&&!guideComposing&&guideOutput.value===snap.lang&&JSON.stringify(readGuide())===snap.values&&
  guidePreview.value===snap.text&&revision===documentRevision&&editor.value===doc.text&&
  editor.selectionStart===doc.start&&editor.selectionEnd===doc.end;
 if(!current()){invalidateGuide();return;}
 if(doc.start!==doc.end&&!confirm(ui('Replace selected text with this document?','নিৰ্বাচিত পাঠৰ ঠাইত এই নথি সুমুৱাবনে?')))return;
 if(!current()){invalidateGuide();return;}
 apply(insertText(doc.text,doc.start,doc.end,snap.text));
 guidedEdits.acknowledge(guidedEdits.token());unsavedControls();invalidateGuide();
 promptGuide('Inserted. Review the editor and export your document.','সুমুওৱা হৈছে। লিখনী পৰীক্ষা কৰি নথি ৰপ্তানি কৰক।');
};
function refreshInterface(){
 for(const {node,en,as} of interfaceLabels)display(node,en,as);
 updateGuideLabels();display(guideStatus,...guideMessage);refreshSound();
 count();historyControls();unsavedControls();
}
interfaceLanguage.addEventListener('change',refreshInterface);
// Read-only A4 rendering and formatting controls follow below.
const paper=$('layout-tools'),preview=$('page-preview'),frame=$('page-frame');
const pageMessage=$('layout-message'),pageCount=$('page-count');
const headingInput=$('page-header'),footerInput=$('page-footer');
const element=(tag,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;return n;};
function appendFragments(parent,parts){
 if(!parts.length){parent.append(element('br'));return;}
 for(const {text,style} of parts){
  const span=element('span');
  for(const key of ['bold','italic','underline','highlight'])if(style[key])span.classList.add('lp-'+key);
  if(style.size)span.classList.add('lp-size-'+style.size);
  if(style.font)span.classList.add('lp-font-'+style.font);
  span.textContent=text;parent.append(span);
 }
}
function blockNode(row){
 if(row.kind==='table'){
  const table=element('table','lp-grid lp-'+row.align),tr=element('tr');
  for(const cell of row.cells){const td=element('td');appendFragments(td,cell);tr.append(td);}
  table.append(tr);return table;
 }
 const node=element('div','lp-line lp-'+row.align+' lp-'+row.kind);
 if(row.prefix)node.append(row.prefix);
 appendFragments(node,row.cells[0]);return node;
}
function partSlice(parts,from,to){
 const out=[];let pos=0;
 for(const p of parts){
  const end=pos+p.text.length;
  if(end>from&&pos<to)out.push({text:p.text.slice(Math.max(from-pos,0),to-pos),style:p.style});
  pos=end;if(pos>=to)break;
 }
 return out;
}
function buildSheets(text,page){
 const rows=documentBlocks(text,page),sheets=[];
 const measure=element('div','lp-measure');measure.setAttribute('aria-hidden','true');
 document.body.append(measure);
 let body;
 function addPage(){
  if(sheets.length>=100)throw new RangeError('The preview is limited to 100 pages. Split this document.');
  const sheet=element('div','lp-sheet lp-margin-'+page.margin);
  sheet.lang=editor.lang;
  const head=element('div','lp-head'),foot=element('div','lp-foot');
  head.textContent=page.header;
  const caption=element('span');caption.textContent=page.footer;foot.append(caption);
  if(page.numbers)foot.append(element('span','lp-number'));
  body=element('div','lp-page-body');sheet.append(head,body,foot);
  measure.append(sheet);sheets.push(sheet);
  if(body.clientHeight<=0||body.clientWidth<=0)throw new Error('Page dimensions are unavailable.');
 }
 const fits=()=>body.scrollHeight<=body.clientHeight&&body.scrollWidth<=body.clientWidth+1;
 // Bisect only a paragraph that cannot fit on an empty page. Each cut is
 // between graphemes. Preserve all spaces and run styles across page seams.
 function splitParagraph(row){
  if(row.kind==='table')throw new RangeError('A table row exceeds one page. Divide it into smaller rows.');
  const parts=row.cells[0],source=parts.map(p=>p.text).join('');
  const cuts=[0];
  for(const g of new Intl.Segmenter('as',{granularity:'grapheme'}).segment(source))cuts.push(g.index+g.segment.length);
  let first=0;
  while(first<cuts.length-1){
   const fragment=end=>blockNode({...row,prefix:first?'':row.prefix,cells:[partSlice(parts,cuts[first],cuts[end])]});
   let low=first,high=cuts.length-1;
   while(low<high){
    const mid=Math.ceil((low+high)/2),candidate=fragment(mid);body.append(candidate);
    if(fits())low=mid;else high=mid-1;
    candidate.remove();
   }
   if(low===first)throw new RangeError('A character group does not fit the page. Reduce the size.');
   // Prefer a nearby word boundary when a paragraph continues.
   if(low<cuts.length-1){
    for(let j=low;j>Math.max(first,low-60);j--)if(/\s/u.test(source[cuts[j]-1])){low=j;break;}
   }
   body.append(fragment(low));first=low;
   if(first<cuts.length-1)addPage();
  }
 }
 try{
  addPage();
  for(const row of rows){
   if(row.breakBefore)addPage();
   const line=blockNode(row);body.append(line);
   if(fits())continue;
   line.remove();
   if(body.childElementCount){addPage();body.append(line);if(fits())continue;line.remove();}
   splitParagraph(row);
  }
  for(const [i,s] of sheets.entries()){
   if(page.numbers)s.querySelector('.lp-number').textContent=(i+1)+' / '+sheets.length;
   for(const label of s.querySelectorAll('.lp-head,.lp-foot')){
    if(label.scrollWidth>label.clientWidth+1)throw new RangeError('Shorten the header or footer to fit one line.');
   }
  }
  return sheets;
 }finally{measure.remove();}
}
function dropPreview(){
 clearTimeout(layoutTimer);preview.replaceChildren();pageCount.textContent='';
}
function syncPageControls(){
 const p=layout||PAGE_DEFAULTS;
 headingInput.value=p.header;footerInput.value=p.footer;
 $('page-margin').value=String(p.margin);$('page-numbers').checked=p.numbers;
 for(const id of ['kind','align','font','size'])$('format-'+id).value='';
}
function layoutError(e){
 pageMessage.textContent=e.message;status.textContent=e.message;
}
function fitPreview(){
 if(!preview.childElementCount)return;
 const width=preview.offsetWidth,available=frame.clientWidth-21;
 if(width>0&&available>0)preview.style.zoom=$('page-zoom').checked?'1':String(Math.min(1,available/width));
}
function renderPreview(){
 dropPreview();
 if(!paper.open||composition||layoutComposing)return;
 try{
  const sheets=buildSheets(editor.value,layout||PAGE_DEFAULTS);
  preview.replaceChildren(...sheets);fitPreview();
  display(pageCount,sheets.length+(sheets.length===1?' page':' pages'),sheets.length+' পৃষ্ঠা');
  pageMessage.textContent='';
 }catch(e){layoutError(e);}
}
function invalidatePages(){
 dropPreview();clearPrint();pageMessage.textContent='';
 if(paper.open&&!composition&&!layoutComposing)layoutTimer=setTimeout(renderPreview,160);
}
function changeLayout(operation){
 if(composition||layoutComposing)return;
 const before=editorSnapshot();
 try{
  const next=operation(before);
  if(layout===next)return;
  layout=next;history.record(editorSnapshot(),before);changed();
 }catch(e){layoutError(e);}
}
function mark(key,value){
 changeLayout(s=>formatSelection(layout,s.text,s.start,s.end,key,value));
}
function paragraph(key,value){
 changeLayout(s=>formatParagraphs(layout,s.text,s.start,s.end,key,value));
}
for(const btn of document.querySelectorAll('#editor-format-tools [data-mark]'))btn.addEventListener('click',()=>mark(btn.dataset.mark));
for(const n of PAGE_SIZES){const option=element('option');option.value=String(n);option.textContent=String(n);$('format-size').append(option);}
for(const name of ['size','font','kind','align']){
 const select=$('format-'+name);
 select.addEventListener('change',()=>{
  if(!select.value)return;
  const value=select.value;select.value='';
  if(name==='kind'||name==='align')paragraph(name,value);
  else mark(name,name==='size'?Number(value):value);
 });
}
$('format-break').onclick=()=>paragraph('breakBefore');
$('insert-tab').onclick=()=>{if(!composition&&editor.selectionStart===editor.selectionEnd)insert('\t');else layoutError(new Error('Place the cursor between two cells first.'));};
$('insert-table').onclick=()=>{
 if(composition||layoutComposing)return;
 const doc=editorSnapshot();
 if(doc.start!==doc.end){layoutError(new Error('Place the cursor to insert a table, or use Table rows for selected lines.'));return;}
 const sample=ui('Item\tQuantity\nA\t1\nB\t2','বস্তু\tপৰিমাণ\nক\t১\nখ\t২');
 const before=doc.start>0&&doc.text[doc.start-1]!=='\n'?'\n':'';
 const raw=insertText(doc.text,doc.start,doc.end,before+sample+'\n'),start=doc.start+before.length;
 try{apply(raw,true,{decorate:next=>formatParagraphs(next,raw.text,start,start+sample.length,'kind','table')});}
 catch(e){layoutError(e);}
};
function changePageSettings(){
 if(layoutComposing)return;
 changeLayout(()=>pageSettings(layout,{margin:Number($('page-margin').value),header:headingInput.value,
  footer:footerInput.value,numbers:$('page-numbers').checked}));
 const p=layout||PAGE_DEFAULTS;
 if(p.header!==headingInput.value||p.footer!==footerInput.value)syncPageControls();
}
for(const field of [headingInput,footerInput]){
 field.addEventListener('compositionstart',()=>{layoutComposing=true;unsavedControls();dropPreview();});
 field.addEventListener('compositionend',()=>{layoutComposing=false;changePageSettings();unsavedControls();});
 field.addEventListener('input',changePageSettings);
}
$('page-numbers').onchange=changePageSettings;$('page-margin').onchange=changePageSettings;
$('layout-reset').onclick=()=>{
 if(!layout||composition||layoutComposing)return;
 if(confirm(ui('Remove all styles, page settings, header and footer? Your text will stay.','সজ্জা, পৃষ্ঠাৰ ছেটিং, শিৰোনাম আৰু পাদলেখ আঁতৰাবনে? মূল পাঠ থাকিব।'))){
  changeLayout(()=>null);syncPageControls();
 }
};
$('layout-print').onclick=()=>$('print').click();
$('layout-docx').onclick=()=>$('download-docx').click();
$('page-zoom').onchange=fitPreview;
paper.addEventListener('toggle',renderPreview);
interfaceLanguage.addEventListener('change',renderPreview);
language.addEventListener('change',renderPreview);
window.addEventListener('resize',fitPreview);
window.addEventListener('pageshow',()=>{if(paper.open)renderPreview();});
if(document.fonts)document.fonts.addEventListener('loadingdone',()=>{if(paper.open)renderPreview();});
const projectFile=$('project-open'),projectMessage=$('project-message');
$('project-save').onclick=()=>{
 if(composition||layoutComposing||importPending)return;
 try{
  const bytes=saveProject(editor.value,layout);
  downloadBlob(new Blob([bytes],{type:'application/json'}),'document.lp.json');
  display(projectMessage,'Download requested. Check the file before leaving.','ডাউনলোডৰ অনুৰোধ কৰা হৈছে। যোৱাৰ আগতে ফাইলটো পৰীক্ষা কৰক।');
 }catch(e){projectMessage.textContent=e.message;}
};
projectFile.onchange=async()=>{
 const file=projectFile.files?.[0];projectFile.value='';
 if(!file||composition||layoutComposing||importPending)return;
 if(file.size>MAX_TEXT_BYTES){projectMessage.textContent='File exceeds 1 MiB.';return;}
 const rev=documentRevision,source=editor.value;
 const current=()=>!composition&&!layoutComposing&&rev===documentRevision&&source===editor.value;
 importPending=true;projectFile.disabled=true;
 try{
  const buffer=await file.arrayBuffer();
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==file.size)throw new Error();
  const restored=openProject(new Uint8Array(buffer));
  if(!current()){projectMessage.textContent='Document changed. Open the file again.';return;}
  if((editor.value||layout)&&!confirm(ui('Replace the document and its formatting?','লিখনী আৰু সজ্জা সলনি কৰিবনে?')))return;
  if(!current())return;
  apply({text:restored.text,cursor:0},true,{reset:true,decorate:()=>restored.layout});
  display(projectMessage,'Editable document opened.','নথি খোলা হৈছে।');
 }catch{display(projectMessage,'Unable to open this project. The editor is unchanged.','নথি খুলিব পৰা নগ’ল। লিখনী একেই আছে।');}
 finally{projectFile.disabled=false;importPending=false;}
};
syncPageControls();render();refreshInterface();
