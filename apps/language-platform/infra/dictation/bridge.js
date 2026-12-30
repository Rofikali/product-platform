
// Appended only to the local edition's editor module. Use the existing selection,
// formatting, undo history and customer boundary instead of duplicating them.
import {mount} from './dictation.mjs';
const voice=mount({
 language:interfaceLanguage,
 insert(text,valid){
  if(composition||layoutComposing||importPending||!valid())return false;
  const doc=editorSnapshot(),rev=documentRevision;
  if(doc.start!==doc.end&&!confirm(ui('Replace selected text with this speech draft?',
    'নিৰ্বাচিত পাঠৰ ঠাইত এই খচৰাখন সুমুৱাবনে?')))return false;
  if(!valid()||composition||layoutComposing||importPending||rev!==documentRevision||
     editor.value!==doc.text||editor.selectionStart!==doc.start||editor.selectionEnd!==doc.end)return false;
  apply(insertText(doc.text,doc.start,doc.end,text));
  return true;
 }
});

const scriptDockCharacters=new Set(['া','ি','ী','ু','ূ','ৃ','ে','ৈ','ো','ৌ','ং','ঃ','ঁ','্','ক্ষ','জ্ঞ','ত্ৰ','শ্ৰ','ঙ্গ','ন্দ','দ্ধ','স্প','স্ত','প্ত','ৰ্ষ']);
document.addEventListener('click',event=>{
 const button=event.target instanceof Element?event.target.closest('#script-dock [data-script-insert]'):null;
 if(!button||!scriptDockCharacters.has(button.dataset.scriptInsert))return;
 if(composition){status.textContent=ui('Finish the current Assamese composition first.','আগতে বৰ্তমানৰ অসমীয়া আখৰ লিখা সম্পূৰ্ণ কৰক।');return;}
 insert(button.dataset.scriptInsert,true);
 const message=document.querySelector('#script-dock-status');
 if(message)message.textContent=ui('Inserted '+button.dataset.scriptInsert+' at the cursor.','কাৰ্ছৰত '+button.dataset.scriptInsert+' সুমুওৱা হ’ল।');
});


const dockTabs=Array.from(document.querySelectorAll('.script-dock-tabs [role="tab"]'));
function activateDockTab(tab){
 for(const item of dockTabs){
  const selected=item===tab;
  item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;
  const panel=document.getElementById(item.getAttribute('aria-controls'));
  if(panel)panel.hidden=!selected;
 }
}
for(const tab of dockTabs){
 tab.addEventListener('click',()=>activateDockTab(tab));
 tab.addEventListener('keydown',event=>{
  const index=dockTabs.indexOf(tab);
  let next=index;
  if(event.key==='ArrowRight')next=(index+1)%dockTabs.length;
  else if(event.key==='ArrowLeft')next=(index+dockTabs.length-1)%dockTabs.length;
  else if(event.key==='Home')next=0;
  else if(event.key==='End')next=dockTabs.length-1;
  else return;
  event.preventDefault();activateDockTab(dockTabs[next]);dockTabs[next].focus();
 });
}
const dictionaryTools=document.querySelector('#custom-lexicon')?.closest('fieldset');
const dictionaryPanel=document.querySelector('#dock-panel-dictionary');
if(dictionaryTools&&dictionaryPanel)dictionaryPanel.append(dictionaryTools);
const keyboardSection=document.querySelector('#keyboard-heading')?.closest('section');
const keyboardPanel=document.querySelector('#dock-panel-keyboard');
if(keyboardSection&&keyboardPanel)keyboardPanel.append(keyboardSection);

document.addEventListener('click',event=>{
 const link=event.target instanceof Element?event.target.closest('.kotha-studio-nav a[href^="#"],.dock-links a[href^="#"],.studio-shortcuts a[href^="#"]'):null;
 if(!link)return;
 const target=document.querySelector(link.getAttribute('href'));
 const panel=target?.closest('.dock-tab-panel');
 const tab=panel&&dockTabs.find(item=>item.getAttribute('aria-controls')===panel.id);
 if(tab)activateDockTab(tab);
 if(target===drawer)setDrawerOpen(true);
 for(let section=target?.closest('details');section;section=section.parentElement?.closest('details'))section.open=true;
});

const historyUndo=document.getElementById('undo'),quickUndo=document.getElementById('voice-undo');
function syncQuickUndo(){if(quickUndo)quickUndo.disabled=!historyUndo||historyUndo.disabled;}
syncQuickUndo();
if(historyUndo)new MutationObserver(syncQuickUndo).observe(historyUndo,{attributes:true,attributeFilter:['disabled']});
document.addEventListener('click',event=>{
 const button=event.target instanceof Element?event.target.closest('#voice-quick-actions [data-document-action]'):null;
 if(!button)return;
 const message=document.getElementById('voice-quick-status'),action=button.dataset.documentAction;
 if(action==='undo'){
  if(historyUndo&&!historyUndo.disabled){historyUndo.click();if(message)message.textContent='Undid the last document edit.';}
  else if(message)message.textContent='There is no document edit to undo.';
  syncQuickUndo();return;
 }
 if(composition){if(message)message.textContent='Finish the current composition first.';return;}
 const text=action==='line'?'\n':action==='danda'?'।':'';
 if(!text)return;
 insert(text,true);
 if(message)message.textContent=action==='line'?'Inserted a new line at the document cursor.':'Inserted Danda at the document cursor.';
});



// Kotha-Lipi studio shell. Existing editing, history, model and export handlers
// remain the single source of truth; this layer only moves controls and adds UI.
const studioHeader=document.querySelector('main>header');
function syncStudioHeaderHeight(){
 if(!studioHeader)return;
 document.documentElement.style.setProperty('--studio-header-height',Math.ceil(studioHeader.getBoundingClientRect().height)+'px');
}
syncStudioHeaderHeight();
if(studioHeader&&'ResizeObserver' in window)new ResizeObserver(syncStudioHeaderHeight).observe(studioHeader);
window.addEventListener('resize',syncStudioHeaderHeight);
const studioHeaderVoice=document.getElementById('studio-header-voice');
const studioHeaderStatus=document.getElementById('studio-header-status');
const voicePanel=document.getElementById('dictation');
const voiceMode=document.getElementById('studio-voice-mode');
const waveInput=document.getElementById('wave-input');
const quickActions=document.getElementById('voice-quick-actions');

const modeLabel=voiceMode?.closest('.studio-voice-mode');

if(voiceMode&&waveInput){
 voiceMode.addEventListener('change',()=>{
  const useFile=voiceMode.value==='wav';
  waveInput.hidden=!useFile;waveInput.open=useFile;
  if(useFile)waveInput.scrollIntoView({block:'nearest',behavior:'smooth'});
 });
}
function updateStudioStatus(){
 if(!studioHeaderStatus||!voicePanel)return;
 const phase=voicePanel.dataset.phase||'off';
 const labels={
  off:'Model not loaded | local',
  loading:'Loading model | local',
  ready:'Model ready | local',
  recording:'Listening | local',
  processing:'Preparing draft',
  review:'Review draft before insert',
  error:'Needs attention'
 };
 studioHeaderStatus.textContent=labels[phase]||'Assamese voice on this device';
 studioHeaderStatus.dataset.phase=phase;
}
updateStudioStatus();
if(voicePanel)new MutationObserver(updateStudioStatus).observe(voicePanel,{attributes:true,attributeFilter:['data-phase']});
document.getElementById('studio-dictate')?.addEventListener('click',()=>{
 const phase=voicePanel?.dataset.phase||'off';
 const action=phase==='recording'?'speech-stop':phase==='ready'?'speech-start':phase==='loading'||phase==='processing'?'': 'speech-load';
 const control=action&&document.getElementById(action);
 if(control&&!control.disabled)control.click();
 else voicePanel?.scrollIntoView({block:'nearest',behavior:'smooth'});
});
const languageSelect=document.getElementById('language');
for(const button of document.querySelectorAll('.studio-mode-button[data-language]')){
 button.addEventListener('click',()=>{
  if(!languageSelect)return;
  languageSelect.value=button.dataset.language;
  languageSelect.dispatchEvent(new Event('change',{bubbles:true}));
  for(const item of document.querySelectorAll('.studio-mode-button[data-language]'))
   item.setAttribute('aria-pressed',String(item===button));
 });
}

const drawer=document.getElementById('script-dock');
function placeVoiceMode(){
 if(!modeLabel||!drawer||!studioHeaderVoice)return;
 const mobile=window.matchMedia('(max-width:760px)').matches;
 const target=mobile?drawer:studioHeaderVoice;
 if(modeLabel.parentElement===target)return;
 if(mobile)target.insertBefore(modeLabel,target.querySelector('.interface-choice')||target.querySelector('.script-dock-tabs'));
 else target.append(modeLabel);
}
placeVoiceMode();
window.addEventListener('resize',placeVoiceMode);
const closeDrawer=document.getElementById('drawer-close');
function setDrawerOpen(open){
 if(!drawer)return;
 drawer.hidden=!open;
 document.body.dataset.drawerOpen=String(open);
 if(!open&&document.activeElement&&drawer.contains(document.activeElement))document.querySelector('.kotha-studio-nav a')?.focus();
}
setDrawerOpen(false);
if(closeDrawer)closeDrawer.addEventListener('click',()=>setDrawerOpen(false));
for(const link of document.querySelectorAll('.kotha-studio-nav a')){
 link.addEventListener('click',()=>{
  const key=link.dataset.studioPanel;
  for(const item of document.querySelectorAll('.kotha-studio-nav a'))item.removeAttribute('aria-current');
  link.setAttribute('aria-current','page');
  if(key==='matras'){setDrawerOpen(true);activateDockTab(document.getElementById('dock-tab-matras'));}
  else if(key==='dictionary'){setDrawerOpen(true);activateDockTab(document.getElementById('dock-tab-dictionary'));}
  else if(key==='voice'){setDrawerOpen(true);}
  else if(key==='templates'||key==='files'||key==='home'||key==='privacy'||key==='tools')setDrawerOpen(false);
 });
}

const keyboardToggle=document.getElementById('studio-keyboard-toggle');
const keyboardTab=document.getElementById('dock-tab-keyboard');
function showStudioKeyboard(open){
 if(!keyboardToggle||!keyboardTab)return;
 keyboardToggle.setAttribute('aria-pressed',String(open));
 if(open){setDrawerOpen(true);activateDockTab(keyboardTab);keyboardTab.focus();}
 else activateDockTab(document.getElementById('dock-tab-matras'));
}
if(keyboardToggle)keyboardToggle.addEventListener('click',()=>showStudioKeyboard(keyboardToggle.getAttribute('aria-pressed')!=='true'));
if(keyboardTab)keyboardTab.addEventListener('click',()=>keyboardToggle?.setAttribute('aria-pressed','true'));
for(const tab of dockTabs)tab.addEventListener('click',()=>{if(tab!==keyboardTab)keyboardToggle?.setAttribute('aria-pressed','false');});

const metrics=document.getElementById('studio-document-metrics');
function updateStudioMetrics(){
 if(!metrics||!editor)return;
 const value=editor.value||'';
 const words=value.trim()?value.trim().split(/\s+/u).length:0;
 const chars=typeof Intl.Segmenter==='function'
  ?Array.from(new Intl.Segmenter('as',{granularity:'grapheme'}).segment(value)).length
  :Array.from(value).length;
 metrics.textContent='Words: '+words+' | Chars: '+chars;
}
editor.addEventListener('input',updateStudioMetrics);
document.addEventListener('click',()=>requestAnimationFrame(updateStudioMetrics));
window.addEventListener('kotha:customer-reset',()=>{
 window.speechSynthesis?.cancel();
 updateStudioMetrics();
 showStudioKeyboard(false);
 try{localStorage.removeItem('language-platform:voice-studio-ui:v1');}catch{}
});
updateStudioMetrics();

let studioZoom=1;
const zoomValue=document.getElementById('studio-zoom-value');
function setStudioZoom(value){
 studioZoom=Math.min(1.25,Math.max(.75,Math.round(value*10)/10));
 document.documentElement.style.setProperty('--studio-zoom',String(studioZoom));
 if(zoomValue)zoomValue.value=Math.round(studioZoom*100)+'%';
}
setStudioZoom(1);
document.getElementById('studio-zoom-up')?.addEventListener('click',()=>setStudioZoom(studioZoom+.1));
document.getElementById('studio-zoom-down')?.addEventListener('click',()=>setStudioZoom(studioZoom-.1));

const previewText=document.getElementById('studio-preview-content');
const previewPanel=document.getElementById('studio-live-preview');
function refreshStudioPreview(){
 if(!previewText||!editor)return;
 previewText.textContent=editor.value||'Your document preview will appear here.';
 previewText.lang=editor.lang||'as';
}
refreshStudioPreview();
editor?.addEventListener('input',refreshStudioPreview);
document.getElementById('finish-session')?.addEventListener('click',refreshStudioPreview);
window.addEventListener('kotha:document-changed',refreshStudioPreview);
for(const tab of document.querySelectorAll('.studio-preview-tabs [data-preview-mode]')){
 tab.addEventListener('click',()=>{
  if(!previewPanel)return;
  previewPanel.dataset.previewMode=tab.dataset.previewMode;
  for(const item of document.querySelectorAll('.studio-preview-tabs [data-preview-mode]'))
   item.setAttribute('aria-selected',String(item===tab));
 });
}
const formatToolbar=document.getElementById('editor-format-tools');
const formatSlot=document.getElementById('studio-format-slot');
if(formatToolbar&&formatSlot)formatSlot.append(formatToolbar);
const inlineActionSlot=document.getElementById('studio-inline-actions');
if(quickActions&&inlineActionSlot)inlineActionSlot.append(quickActions);
const exportSlot=document.getElementById('studio-export-actions');
const exportActions=document.querySelector('.action-group--exports');
if(exportSlot&&exportActions)exportSlot.append(exportActions);
const sessionSlot=document.getElementById('studio-session-actions');
const sessionActions=document.querySelector('.session-actions');
if(sessionSlot&&sessionActions)sessionSlot.append(sessionActions);
const historySlot=document.getElementById('studio-history-actions');
const historyStatus=document.getElementById('history-status');
if(historySlot){
 for(const id of ['undo','redo']){
  const control=document.getElementById(id);
  if(control)historySlot.append(control);
 }
 if(historyStatus)historySlot.append(historyStatus);
}
const interfaceLanguageChoice=document.querySelector('.interface-choice');
if(interfaceLanguageChoice&&drawer)drawer.insertBefore(interfaceLanguageChoice,drawer.querySelector('.script-dock-tabs'));
const toolbarGrip=formatToolbar?.querySelector('.studio-format-grip');
const toolbarCollapse=formatToolbar?.querySelector('.studio-format-collapse');
const toolbarPill=formatToolbar?.querySelector('.studio-format-pill');


const preferenceKey='language-platform:voice-studio-ui:v1';
const clamp=(value,min,max)=>Math.min(Math.max(value,min),Math.max(min,max));
let toolbarDocked=true;
function setToolbarPosition(x,y){
 if(!formatToolbar)return;
 const rect=formatToolbar.getBoundingClientRect();
 const left=clamp(x,0,window.innerWidth-rect.width);
 const top=clamp(y,0,window.innerHeight-rect.height);
 toolbarDocked=false;
 formatToolbar.dataset.docked='false';
 formatToolbar.style.left=left+'px';
 formatToolbar.style.top=top+'px';
 formatToolbar.style.transform='none';
}
function dockToolbar(){
 if(!formatToolbar)return;
 toolbarDocked=true;
 formatToolbar.dataset.docked='true';
 formatToolbar.style.left='';
 formatToolbar.style.top='';
 formatToolbar.style.transform='';
 saveToolbarState();
}
function saveToolbarState(){
 if(!formatToolbar)return;
 let x=null,y=null;
 if(!toolbarDocked){const rect=formatToolbar.getBoundingClientRect();x=Math.round(rect.left);y=Math.round(rect.top);}
 try{localStorage.setItem(preferenceKey,JSON.stringify({version:1,docked:toolbarDocked,x,y,collapsed:formatToolbar.dataset.collapsed==='true'}));}catch{}
}
function clampToolbar(){
 if(!formatToolbar||toolbarDocked)return;
 const rect=formatToolbar.getBoundingClientRect();
 setToolbarPosition(rect.left,rect.top);
}
function loadToolbarState(){
 if(!formatToolbar)return;
 try{
  const state=JSON.parse(localStorage.getItem(preferenceKey)||'null');
  if(!state||state.version!==1||typeof state.docked!=='boolean'||typeof state.collapsed!=='boolean')return;
  formatToolbar.dataset.collapsed=String(state.collapsed);
  if(!state.docked&&Number.isFinite(state.x)&&Number.isFinite(state.y))setToolbarPosition(state.x,state.y);
 }catch{}
}
loadToolbarState();
function setToolbarCollapsed(collapsed){
 if(!formatToolbar)return;
 formatToolbar.dataset.collapsed=String(collapsed);
 requestAnimationFrame(()=>{clampToolbar();saveToolbarState();});
}
toolbarCollapse?.addEventListener('click',()=>setToolbarCollapsed(true));
toolbarPill?.addEventListener('click',()=>setToolbarCollapsed(false));
let dragState=null;
if(toolbarGrip){
 toolbarGrip.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  event.preventDefault();
  const rect=formatToolbar.getBoundingClientRect();
  setToolbarPosition(rect.left,rect.top);
  dragState={pointerId:event.pointerId,x:event.clientX,y:event.clientY,left:rect.left,top:rect.top};
  toolbarGrip.setPointerCapture(event.pointerId);
 });
 toolbarGrip.addEventListener('pointermove',event=>{
  if(!dragState||event.pointerId!==dragState.pointerId)return;
  event.preventDefault();
  setToolbarPosition(dragState.left+event.clientX-dragState.x,dragState.top+event.clientY-dragState.y);
 });
 const finishDrag=event=>{
  if(!dragState||event.pointerId!==dragState.pointerId)return;
  dragState=null;saveToolbarState();
 };
 toolbarGrip.addEventListener('pointerup',finishDrag);
 toolbarGrip.addEventListener('pointercancel',finishDrag);
 toolbarGrip.addEventListener('dblclick',event=>{event.preventDefault();dockToolbar();});
 toolbarGrip.addEventListener('keydown',event=>{
  if(event.key==='Home'){event.preventDefault();dockToolbar();return;}
  const movement={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
  if(!movement)return;
  event.preventDefault();
  const rect=formatToolbar.getBoundingClientRect(),step=event.shiftKey?48:12;
  if(toolbarDocked)setToolbarPosition(rect.left,rect.top);
  const current=formatToolbar.getBoundingClientRect();
  setToolbarPosition(current.left+movement[0]*step,current.top+movement[1]*step);
  saveToolbarState();
 });

}
formatToolbar?.querySelectorAll('button,select').forEach(control=>control.addEventListener('mousedown',event=>{
 if(control!==toolbarGrip)event.preventDefault();
}));
window.addEventListener('resize',()=>{clampToolbar();saveToolbarState();});
document.addEventListener('kotha:customer-reset',()=>{
 if(formatToolbar){toolbarDocked=true;formatToolbar.dataset.docked='true';formatToolbar.dataset.collapsed='false';formatToolbar.style.left='';formatToolbar.style.top='';formatToolbar.style.transform='';}
 try{localStorage.removeItem(preferenceKey);}catch{}
});

const selectionPopover=document.getElementById('studio-selection-popover');
const suggestionBox=document.getElementById('studio-selection-suggestions');
const speakSelection=document.getElementById('studio-speak-selection');
let selectedSnapshot=null;
function updateSelectionPopover(){
 if(!selectionPopover||!editor)return;
 const start=editor.selectionStart,end=editor.selectionEnd;
 if(start===end||composition){selectionPopover.hidden=true;selectedSnapshot=null;return;}
 const selected=editor.value.slice(start,end);
 selectedSnapshot={text:editor.value,start,end,selected};
 selectionPopover.hidden=false;
 const rect=editor.getBoundingClientRect();
 selectionPopover.style.left=clamp(rect.left+Math.min(36,rect.width-260),8,window.innerWidth-310)+'px';
 selectionPopover.style.top=clamp(rect.top+12,64,window.innerHeight-100)+'px';
 suggestionBox.replaceChildren();
 const exactSuggestions=selected.trim()==='\u09b2\u09bf\u0996\u09bf\u099b\u09cb'
  ?[['\u09b2\u09bf\u0996\u09bf\u099b\u09cb','\u09b2\u09bf\u0996\u09bf\u099b\u09cb \u2713'],['\u09b2\u09bf\u0996\u09bf \u0986\u099b\u09cb','\u09b2\u09bf\u0996\u09bf \u0986\u099b\u09cb'],['\u09aa\u09cd\u09f0\u09c7\u09f0\u09a3 \u0995\u09f0\u09bf\u099b\u09cb','\u09aa\u09cd\u09f0\u09c7\u09f0\u09a3 \u0995\u09f0\u09bf\u099b\u09cb']]:[];
 for(const [replacement,label] of exactSuggestions){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.addEventListener('mousedown',event=>event.preventDefault());
  button.addEventListener('click',()=>{
   if(!selectedSnapshot||editor.value!==selectedSnapshot.text)return;
   apply(insertText(selectedSnapshot.text,selectedSnapshot.start,selectedSnapshot.end,replacement));
   selectionPopover.hidden=true;selectedSnapshot=null;
  });
  suggestionBox.append(button);
 }
}
document.addEventListener('selectionchange',()=>{if(document.activeElement===editor)updateSelectionPopover();});
editor.addEventListener('select',updateSelectionPopover);
editor.addEventListener('keyup',updateSelectionPopover);
editor.addEventListener('mouseup',updateSelectionPopover);
editor.addEventListener('input',()=>{selectionPopover.hidden=true;});
selectionPopover?.addEventListener('mousedown',event=>event.preventDefault());
selectionPopover?.querySelectorAll('[data-select-format]').forEach(button=>button.addEventListener('click',()=>{
 const id={bold:'format-bold',italic:'format-italic',underline:'format-underline',highlight:'format-highlight'}[button.dataset.selectFormat];
 if(id)document.getElementById(id)?.click();
}));
speakSelection?.addEventListener('click',()=>{
 const text=selectedSnapshot?.selected?.trim();
 if(!text)return;
 if(!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window)){
  document.getElementById('voice-status').textContent='Speech output is not available in this browser.';return;
 }
 const utterance=new SpeechSynthesisUtterance(text);
 utterance.lang='as-IN';
 const voices=window.speechSynthesis.getVoices();
 const voice=voices.find(item=>item.localService&&/^as(-|_)/i.test(item.lang))||voices.find(item=>item.localService&&/^bn(-|_)/i.test(item.lang));
 if(!voice){document.getElementById('voice-status').textContent='No local Assamese or Bengali speech voice is installed in this browser.';return;}
 utterance.voice=voice;window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);
});

const commandMenu=document.getElementById('studio-command-menu');
const commandItems=[
 {id:'heading',label:'Assamese section heading',insert:'\u09b6\u09bf\u09f0\u09cb\u09a8\u09be\u09ae\n',kind:'heading'},
 {id:'table',label:'Formatted table',insert:'Item\tQuantity\nA\t1\nB\t2\n',kind:'table'},
 {id:'date',label:'Today\'s date',insert:()=>new Date().toLocaleDateString('en-IN'),kind:'text'},
 {id:'signature',label:'Assamese signature block',insert:'\u0987\u09a4\u09bf,\n\u0986\u09aa\u09cb\u09a8\u09be\u09f0 \u09ac\u09bf\u09b6\u09cd\u09ac\u09be\u09b8\u09c0,\n',kind:'text'},
 {id:'voice',label:'Start Assamese dictation',kind:'voice'}
];
let activeCommandIndex=0,commandRange=null,commandMatches=[];
function hideCommandMenu(){if(commandMenu)commandMenu.hidden=true;commandRange=null;commandMatches=[];}
function showCommandMenu(){
 if(!commandMenu||composition)return;
 const caret=editor.selectionStart,before=editor.value.slice(0,caret),lineStart=before.lastIndexOf('\n')+1;
 const tokenMatch=before.slice(lineStart).match(/(?:^|\s)(\/[^\s]*)$/u);
 if(!tokenMatch){hideCommandMenu();return;}
 const tokenStart=caret-tokenMatch[1].length;
 const token=tokenMatch[1].toLowerCase();
 if(token.length>32){hideCommandMenu();return;}
 activeCommandIndex=0;
 commandMatches=commandItems.filter(item=>item.id.startsWith(token.slice(1)));
 if(!commandMatches.length){hideCommandMenu();return;}
 commandRange={start:tokenStart,end:caret,text:editor.value};
 commandMenu.replaceChildren();
 commandMatches.forEach((item,index)=>{
  const button=document.createElement('button');button.type='button';button.role='option';
  button.setAttribute('aria-selected',String(index===activeCommandIndex));
  button.textContent='/'+item.id+' - '+item.label;
  button.addEventListener('mousedown',event=>event.preventDefault());
  button.addEventListener('click',()=>runCommand(index));
  commandMenu.append(button);
 });
 commandMenu.hidden=false;
 const rect=editor.getBoundingClientRect();
 commandMenu.style.left=clamp(rect.left+12,8,window.innerWidth-300)+'px';
 commandMenu.style.top=clamp(rect.top+Math.min(180,rect.height-80),64,window.innerHeight-240)+'px';
}
function runCommand(index){
 const item=commandMatches[index],range=commandRange;
 if(!item||!range||editor.value!==range.text)return;
 hideCommandMenu();
 if(item.kind==='voice'){
  const start=document.getElementById('speech-start');
  if(start&&!start.hidden)start.click();
  else document.getElementById('voice-status').textContent='Load the Assamese model and microphone controls first.';
  return;
 }
 const value=typeof item.insert==='function'?item.insert():item.insert;
 const result=insertText(range.text,range.start,range.end,value);
 if(item.kind==='heading')apply(result,true,{decorate:next=>formatParagraphs(next,result.text,range.start,range.start+value.length,'kind','heading')});
 else if(item.kind==='table')apply(result,true,{decorate:next=>formatParagraphs(next,result.text,range.start,range.start+value.length,'kind','table')});
 else apply(result);
}
editor.addEventListener('input',showCommandMenu);
editor.addEventListener('keydown',event=>{
 if(commandMenu?.hidden||!commandMatches.length)return;
 if(event.key==='Escape'){event.preventDefault();hideCommandMenu();return;}
 if(event.key==='ArrowDown'||event.key==='ArrowUp'){
  event.preventDefault();
  const delta=event.key==='ArrowDown'?1:-1;
  activeCommandIndex=(activeCommandIndex+delta+commandMatches.length)%commandMatches.length;
  commandMenu.querySelectorAll('[role=option]').forEach((button,index)=>button.setAttribute('aria-selected',String(index===activeCommandIndex)));
  return;
 }
 if(event.key==='Enter'){event.preventDefault();runCommand(activeCommandIndex);}
});
document.addEventListener('pointerdown',event=>{
 if(commandMenu&&!commandMenu.hidden&&!commandMenu.contains(event.target)&&event.target!==editor)hideCommandMenu();
});
window.addEventListener('resize',()=>{
 hideCommandMenu();
 if(selectionPopover&&!selectionPopover.hidden)updateSelectionPopover();
});



const phoneticMode=document.getElementById('studio-phonetic-mode');
const assameseMode=document.getElementById('studio-assamese-mode');
function setStudioKeyboardMode(mode){
 const phonetic=mode==='phonetic';
 if(language){language.value=phonetic?'en-IN':'as-IN';language.dispatchEvent(new Event('change',{bubbles:true}));}
 if(inlineMode){inlineMode.checked=phonetic;inlineMode.dispatchEvent(new Event('change',{bubbles:true}));}
 phoneticMode?.setAttribute('aria-pressed',String(phonetic));
 assameseMode?.setAttribute('aria-pressed',String(!phonetic));
}
phoneticMode?.addEventListener('click',()=>setStudioKeyboardMode('phonetic'));
assameseMode?.addEventListener('click',()=>setStudioKeyboardMode('assamese'));


const sizeSelect=document.getElementById('format-size');
if(sizeSelect&&!document.getElementById('studio-font-size-stepper')){
 const holder=document.createElement('span');
 holder.id='studio-font-size-stepper';holder.className='studio-font-size-stepper';
 holder.setAttribute('role','group');holder.setAttribute('aria-label','Font size stepper');
 const down=document.createElement('button');down.type='button';down.textContent='-';down.setAttribute('aria-label','Decrease font size');
 const value=document.createElement('output');value.textContent='14';value.setAttribute('aria-label','Current font size');
 const up=document.createElement('button');up.type='button';up.textContent='+';up.setAttribute('aria-label','Increase font size');
 holder.append(down,value,up);sizeSelect.parentElement.append(holder);
 let index=3;
 function stepSize(direction){
  const options=Array.from(sizeSelect.options).filter(option=>option.value!=='');
  index=Math.max(0,Math.min(options.length-1,index+direction));
  sizeSelect.value=options[index].value;
  value.textContent=options[index].value;
  sizeSelect.dispatchEvent(new Event('change',{bubbles:true}));
 }
 down.addEventListener('mousedown',event=>event.preventDefault());
 up.addEventListener('mousedown',event=>event.preventDefault());
 down.addEventListener('click',()=>stepSize(-1));
 up.addEventListener('click',()=>stepSize(1));
}
