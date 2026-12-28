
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
 const link=event.target instanceof Element?event.target.closest('.kotha-studio-nav a[href^="#"],.dock-links a[href^="#"]'):null;
 if(!link)return;
 const target=document.querySelector(link.getAttribute('href'));
 const panel=target?.closest('.dock-tab-panel');
 const tab=panel&&dockTabs.find(item=>item.getAttribute('aria-controls')===panel.id);
 if(tab)activateDockTab(tab);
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
