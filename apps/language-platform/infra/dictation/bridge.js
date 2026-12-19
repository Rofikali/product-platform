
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
