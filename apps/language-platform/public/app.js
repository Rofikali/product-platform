import {insertText,deletePrevious} from './text.js';
import {keyGroups} from './keyboard.js';
import {suggestion,previewPhrase,parseCustomLexicon,romanSpan,writingChoices,serializeCustomLexicon,decodeCustomDictionary,MAX_DICTIONARY_BYTES} from './transliteration.js';
import {decodeText,textMetrics,MAX_TEXT_BYTES,MAX_LIVE_METRIC_UNITS,inspectSelection,createDocumentHistory,createUnsavedTracker} from './documents.js';
import {docxSizeWarning,exportDocx,DOCX_MIME} from './docx-export.js';
import {TEMPLATES,getTemplate} from './document-templates.js';
import {findNext,replaceAllLiteral} from './document-search.js';
const $=id=>document.getElementById(id);
const editor=$('editor'),language=$('language'),keyboard=$('keyboard'),status=$('status');
let composition=false,documentRevision=0,importPending=false;
const editorSnapshot=()=>({text:editor.value,start:editor.selectionStart,end:editor.selectionEnd,direction:editor.selectionDirection});
const history=createDocumentHistory(editorSnapshot());let beforeEdit=null,compositionBefore=null;
function historyControls(){const s=history.state();$('undo').disabled=composition||!s.canUndo;$('redo').disabled=composition||!s.canRedo;$('history-status').textContent=!s.tracked?'History paused for large document.':s.states+' recent edit(s) retained in this tab.';}
const unsaved=createUnsavedTracker(),dictionaryEdits=createUnsavedTracker();
let leaveGuardAttached=false,session=0;
const hasChanges=()=>unsaved.dirty()||dictionaryEdits.dirty();
function beforeLeave(event){if(hasChanges()){event.preventDefault();event.returnValue=true;}}
function unsavedControls(){
 const dirty=hasChanges();
 $('dictionary-warning').textContent=dictionaryEdits.dirty()?'Dictionary changes are held in this tab. Apply any draft you want to keep and export the active dictionary before leaving.':'';
 if(dirty&&!leaveGuardAttached){window.addEventListener('beforeunload',beforeLeave);leaveGuardAttached=true;}
 if(!dirty&&leaveGuardAttached){window.removeEventListener('beforeunload',beforeLeave);leaveGuardAttached=false;}
 $('acknowledge-saved').disabled=!dirty||composition||dictionaryComposing;
 $('unsaved-status').textContent=dirty?(dictionaryEdits.dirty()?'Unsaved dictionary changes. Export your dictionary and any document before leaving.':'Changes not acknowledged as saved. Export a copy before leaving.'):'No unacknowledged edits. This app does not autosave.';
}
function changed(){
 dismissInline();unsaved.edited();unsavedControls();clearInspection();documentRevision++;count();historyControls();
}
function dictionaryChanged(){
 dismissInline();dictionaryEdits.edited();unsavedControls();
}
$('acknowledge-saved').onclick=()=>{
 if(composition||dictionaryComposing||!hasChanges())return;
 const token=unsaved.token(),dictToken=dictionaryEdits.token();
 if(!confirm('Have you saved the document and dictionary you need, or accepted losing the changes? This action saves no files.'))return;
 if(composition||dictionaryComposing||token!==unsaved.token()||dictToken!==dictionaryEdits.token())return;
 unsaved.acknowledge(token);dictionaryEdits.acknowledge(dictToken);
 unsavedControls();status.textContent='Leave warning acknowledged. No file was saved by this action.';
};
function count(){
 const value=editor.value,m=value.length<=MAX_LIVE_METRIC_UNITS?textMetrics(value):null;
 const warning=docxSizeWarning(value,m?.lines);
 $('export-limit').textContent=warning?warning+' Use Download TXT or Print / Save PDF instead.':'';
 $('count').textContent=m?m.points+' code points · '+m.words+' whitespace words · '+m.lines+' lines':'Live counts paused above 1,048,576 UTF-16 units.';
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

function apply(result,focusEditor=true){const before=editorSnapshot();beforeEdit=null;editor.value=result.text;if(focusEditor)editor.focus();editor.setSelectionRange(result.cursor,result.cursor);history.record(editorSnapshot(),before);changed();}
function insert(text,focusEditor=true){if(composition){status.textContent='Finish composing first.';return;}apply(insertText(editor.value,editor.selectionStart,editor.selectionEnd,text),focusEditor);}
function render(){keyboard.replaceChildren();editor.lang=language.value.split('-')[0];for(const group of keyGroups(language.value)){const field=document.createElement('fieldset');const legend=document.createElement('legend');legend.textContent=group.label;legend.lang=editor.lang;field.append(legend);const row=document.createElement('div');row.className='keyboard';for(const key of group.keys){const btn=document.createElement('button');btn.type='button';btn.textContent=key;btn.lang=editor.lang;btn.addEventListener('pointerdown',e=>e.preventDefault());btn.addEventListener('click',event=>insert(key,!(event.detail===0&&document.activeElement===btn)));row.append(btn);}field.append(row);keyboard.append(field);}}
language.addEventListener('change',()=>{dismissInline();render();});editor.addEventListener('beforeinput',event=>{
 if(composition||event.isComposing)return;
 if(event.inputType==='historyUndo'||event.inputType==='historyRedo'){
  if(event.cancelable){event.preventDefault();restoreHistory(event.inputType==='historyUndo'?'undo':'redo');}
  beforeEdit=null;return;
 }
 beforeEdit=editorSnapshot();
});
editor.addEventListener('input',event=>{
 if(!composition&&!event.isComposing){
  if(event.inputType==='historyUndo'||event.inputType==='historyRedo')history.reset(editorSnapshot());
  else history.record(editorSnapshot(),beforeEdit);
 }
 beforeEdit=null;changed();
 if(!composition&&!event.isComposing&&event.inputType!=='historyUndo'&&event.inputType!=='historyRedo')showInline();
});
editor.addEventListener('compositionstart',()=>{composition=true;dismissInline();compositionBefore=editorSnapshot();beforeEdit=null;clearInspection();historyControls();unsavedControls();});
editor.addEventListener('compositionend',()=>{composition=false;history.record(editorSnapshot(),compositionBefore);compositionBefore=null;beforeEdit=null;changed();});
function restoreHistory(kind,focusEditor=true){
 if(composition)return;
 const target=history[kind](editorSnapshot());beforeEdit=null;
 if(!target){historyControls();return;}
 
 editor.value=target.text;if(focusEditor)editor.focus();editor.setSelectionRange(target.start,target.end,target.direction);changed();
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
$('clear').onclick=()=>{if(composition)return;if(editor.value&&!confirm('Clear this document?'))return;apply({text:'',cursor:0});};
$('copy').onclick=async()=>{
 const current=session;
 try{await navigator.clipboard.writeText(editor.value);if(session===current)status.textContent='Copied.';}
 catch{if(session===current)status.textContent='Clipboard unavailable. Select and copy the text manually.';}
};
function downloadBlob(blob,name){const url=URL.createObjectURL(blob);try{const link=document.createElement('a');link.href=url;link.download=name;link.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}}
$('download').onclick=()=>{if(composition){status.textContent='Finish composing first.';return;}try{downloadBlob(new Blob([editor.value],{type:'text/plain;charset=utf-8'}),'document.txt');}catch{status.textContent='TXT download unavailable.';}};
$('download-docx').onclick=()=>{
 if(composition){status.textContent='Finish composing first.';return;}
 try{const bytes=exportDocx(editor.value);downloadBlob(new Blob([bytes],{type:DOCX_MIME}),'document.docx');status.textContent='DOCX download requested. Check the file in your document editor.';}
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
 if(a!==b&&!confirm('Replace the selected text with this template?')){templateStatus.textContent='Insertion cancelled.';return;}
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
 if(!confirm('Replace '+result.count+' literal match(es) in this document?')){searchStatus.textContent='Replacement cancelled.';return;}
 if(composition||rev!==documentRevision){searchStatus.textContent='Document changed; try again.';return;}
 apply({text:result.text,cursor:0});searchStatus.textContent='Replaced '+result.count+' match(es).';}
 catch(e){searchStatus.textContent=e.message;}
};
const roman=$('roman'),candidate=$('candidate'),useCandidate=$('use-candidate');
let customLexicon=null,proposed=null,romanComposing=false;
function refreshWord(){
 const source=roman.value,text=romanComposing?null:suggestion(source,customLexicon);
 proposed=text?{source,text}:null;
 candidate.textContent=text||(romanComposing?'Finish composing first.':'No candidate in the active experimental dictionary.');
 useCandidate.disabled=!proposed;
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
 try{const bytes=await file.arrayBuffer();if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==file.size)throw new Error('Invalid file size');const value=decodeText(new Uint8Array(bytes));if(composition||rev!==documentRevision){status.textContent='Document changed while reading; open the file again.';return;}if(editor.value&&!confirm('Replace the current document?'))return;apply({text:value,cursor:0});status.textContent='Opened local UTF-8 text.';}catch{if(rev===documentRevision)status.textContent='Unable to open this file as UTF-8 text.';}finally{importPending=false;input.disabled=false;}
});
function preparePrint(){const snapshot=$('print-document');snapshot.lang=editor.lang;snapshot.textContent=editor.value;}
function clearPrint(){$('print-document').textContent='';}
$('print').onclick=()=>{if(composition)return;preparePrint();try{window.print();}catch{clearPrint();status.textContent='Printing unavailable.';}};
window.addEventListener('beforeprint',preparePrint);
window.addEventListener('afterprint',clearPrint);
window.addEventListener('pagehide',()=>{session++;dismissInline();documentRevision++;clearPrint();resetDictionary();clearInspection();clearTemplatePreview();beforeEdit=null;compositionBefore=null;history.reset(editorSnapshot());historyControls();});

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
 inlineStatus.textContent=choices.length+' available · ↓ to choose · Esc to dismiss';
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
 inlineStatus.textContent=inline.choices[highlight].text+' · '+(highlight+1)+' / '+count+' · Enter to insert';
});

// Normal Clear is undoable. This explicitly ends the current customer's session.
$('finish-session').onclick=()=>{
 const pending=()=>composition||romanComposing||phraseComposing||dictionaryComposing||importPending||dictionaryReadPending;
 if(pending()){status.textContent='Finish typing or wait for the file to open first.';return;}
 const revision=documentRevision,dictRevision=dictionaryRevision;
 if(!confirm('End this customer session? Save your copies first. Text, history, personal dictionary and drafts in this tab will be lost. Downloads, clipboard and other tabs remain.'))return;
 if(pending()||revision!==documentRevision||dictRevision!==dictionaryRevision)return;
 session++;documentRevision++;beforeEdit=null;compositionBefore=null;
 dismissInline();inlineMode.checked=false;$('inline-help').hidden=true;
 for(const field of [editor,roman,phrase,search,replacement,templateSelect,dictionaryFile,$('import')])field.value='';
 editor.setSelectionRange(0,0);history.reset(editorSnapshot());
 clearInspection();clearPrint();clearTemplatePreview();resetDictionary();
 candidate.textContent='';$('search-status').textContent='';
 unsaved.acknowledge(unsaved.token());dictionaryEdits.acknowledge(dictionaryEdits.token());
 count();historyControls();unsavedControls();
 status.textContent='Session ended. Check the device clipboard, downloads and other tabs.';
 editor.focus();
};
render();count();historyControls();unsavedControls();
