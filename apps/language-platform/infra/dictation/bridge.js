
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


document.addEventListener('click',event=>{
 const link=event.target instanceof Element?event.target.closest('.kotha-studio-nav a[href^="#"],.dock-links a[href^="#"]'):null;
 if(!link)return;
 const target=document.querySelector(link.getAttribute('href'));
 for(let section=target?.closest('details');section;section=section.parentElement?.closest('details'))section.open=true;
});
