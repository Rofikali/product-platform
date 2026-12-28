// Current unified application only. Keep the pinned historical browser fixture intact.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

export async function checkLanguageWriting(page){
 const sectionLinks=await page.locator('.workspace-links a, .workspace-extras a').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')));
 assert.deepEqual(sectionLinks,['#editor','#keyboard-heading','#translit-heading','#offline-heading','#layout-tools','#templates']);
 for(const target of sectionLinks)assert.equal(await page.locator(target).count(),1,'shortcut target '+target);
 assert.equal(await page.locator('.action-group').count(),2,'edit and export controls stay grouped');
 assert.equal(await page.locator('.session-actions[role="group"]').count(),1,'customer handover is separate');
 assert.equal(await page.locator('.session-disclosure').evaluate(node=>node.open),false,'rare shared-device controls start collapsed');
 assert.ok(await page.locator('#count').evaluate(node=>node.closest('.writing-workspace')===document.querySelector('.writing-workspace')),'live counts stay beside the document');
 assert.match(await page.textContent('#unsaved-status'),/autosave/i,'save behavior is clear beside the editor');
 const editor=page.locator('#editor'),mode=page.locator('#inline-mode');
 await editor.fill('কি ৰৱ');assert.equal(await page.textContent('#count'),'2 words · 4 characters · 1 line','Assamese vowel signs count with their visible character');
 await editor.fill('ত');assert.equal(await page.textContent('#count'),'1 word · 1 character · 1 line');
 const choices=page.locator('#inline-choices button');
 const dirty=()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
 const finish=async accept=>{
  if(!(await page.locator('.session-disclosure').evaluate(node=>node.open)))await page.locator('.session-disclosure > summary').click();
  const dialog=page.waitForEvent('dialog');
  const click=page.locator('#finish-session').click();
  const question=await dialog;
  const message=question.message();
  if(accept)await question.accept();else await question.dismiss();
  await click;
  assert.match(message,/End this customer session/);
  if(accept)assert.equal(await page.locator('.session-disclosure').evaluate(node=>node.open),false,'confirmed handover closes shared-device controls');
 };
 assert.equal(await mode.isChecked(),false);
 await editor.pressSequentially('moi');
 assert.equal(await choices.count(),0);
 await mode.check();
 await editor.focus();
 await editor.press('Control+a');await editor.pressSequentially('moi');
 assert.equal(await choices.first().textContent(),'মই');
 await editor.press('Escape');assert.equal(await choices.count(),0);
 await editor.press('End');await editor.press('Space');await editor.pressSequentially('bhal');
 assert.equal(await editor.inputValue(),'moi bhal');
 await editor.press('ArrowDown');await editor.press('Enter');
 assert.equal(await editor.inputValue(),'moi ভাল');
 await editor.press('Control+z');assert.equal(await editor.inputValue(),'moi bhal');
 await editor.press('Control+y');assert.equal(await editor.inputValue(),'moi ভাল');
 await editor.press('Control+a');await editor.pressSequentially('asu');
 await choices.first().click();assert.equal(await editor.inputValue(),'আছোঁ');
 await editor.press('Control+a');await editor.pressSequentially('moi');
 await editor.evaluate(e=>e.setSelectionRange(0,2));
 await page.evaluate(()=>document.querySelector('#inline-choices button')?.click());
 assert.equal(await editor.inputValue(),'moi','stale caret must not replace selected content');
 await editor.evaluate(e=>{
  e.dispatchEvent(new CompositionEvent('compositionstart'));
  e.value='moi';e.dispatchEvent(new InputEvent('input',{isComposing:true}));
 });
 assert.equal(await choices.count(),0);
 await editor.evaluate(e=>e.dispatchEvent(new CompositionEvent('compositionend')));
 await page.fill('#roman-phrase','moi@example.com moi https://example.org/asom');
 await page.click('#preview-phrase');
 assert.equal(await page.inputValue('#phrase-output'),'moi@example.com মই https://example.org/asom');
 await page.fill('#search-term','synthetic search');await page.fill('#replace-term','synthetic replacement');
 await page.selectOption('#template-select','as-letter');await page.click('#template-show');
 await page.fill('#custom-lexicon','moi=আমি');await page.click('#apply-dictionary');
 await page.fill('#roman','moi');assert.equal(await page.textContent('#candidate'),'আমি');
 await editor.press('Control+a');await editor.pressSequentially('moi');
 assert.equal(await choices.first().textContent(),'আমি');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await finish(false);assert.equal(await editor.inputValue(),'moi');assert.equal(await dirty(),true);
 await finish(true);
 await editor.press('Control+z');await editor.press('Control+y');
 for(const id of ['editor','search-term','replace-term','template-select','template-preview','roman','roman-phrase','phrase-output','custom-lexicon']){
  assert.equal(await page.inputValue('#'+id),'',id+' must be empty');
 }
 for(const id of ['undo','redo','insert-phrase','template-insert','use-candidate','acknowledge-saved'])assert.equal(await page.isDisabled('#'+id),true,id);
 assert.equal(await choices.count(),0);assert.equal(await mode.isChecked(),false);assert.equal(await dirty(),false);
 await page.fill('#roman','moi');assert.equal(await page.textContent('#candidate'),'মই');
 await page.fill('#custom-lexicon','abc=ঘৰ');assert.equal(await dirty(),true,'dictionary draft alone');
 await page.click('#apply-dictionary');assert.equal(await dirty(),true,'applied dictionary alone');
 await finish(true);
 await editor.fill('ক'.repeat(65537));assert.match(await page.textContent('#export-limit'),/65,536.*TXT.*PDF/);
 await editor.fill('ok');assert.equal(await page.textContent('#export-limit'),'');
 await finish(true);
 assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie.length]),[0,0,0]);
 console.log('LANGUAGE_CURRENT_WRITING_PASS keyboard, pointer, IME, overrides, contacts, DOCX, cancel and customer reset');
}

// Exercise the same user journey on each engine. Use synthetic input only.
export async function checkGuidedWriting(page,engine){
 const dialogAction=async(action,accept,pattern)=>{
  const dialog=page.waitForEvent('dialog');
  const operation=action();
  const question=await dialog,message=question.message();
  if(accept)await question.accept();else await question.dismiss();
  await operation;
  assert.match(message,pattern);
 };
 const editor=page.locator('#editor'),preview=page.locator('#guide-preview');
 const input=id=>page.inputValue('#guide-'+id);
 const selection=()=>editor.evaluate(e=>[e.selectionStart,e.selectionEnd]);
 const dirty=()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
 assert.equal(await page.inputValue('#interface-language'),'en');
 await page.click('#guided summary');
 await page.selectOption('#guide-type','leave');
 await page.click('#guide-show');
 assert.equal(await page.isDisabled('#guide-insert'),true);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'guide-date');
 const data={date:'Day 1',school:'Test school',student:'Student X',className:'V',from:'Day 2',until:'Day 3',reason:'Text $& {student}\n<example> ৰ ৱ'};
 for(const [key,value] of Object.entries(data))await page.fill('#guide-'+key,value);
 assert.equal(await dirty(),true,'form-only draft should activate the leave warning');
 await page.click('#guide-show');
 const as=await preview.inputValue();
 assert.match(as,/ছুটীৰ বাবে আবেদন/);assert.ok(as.includes(data.reason));
 await dialogAction(()=>page.selectOption('#guide-type','notice'),false,/Discard the typed/);
 assert.equal(await input('type'),'leave');assert.equal(await preview.inputValue(),as);
 await page.selectOption('#guide-output','en');
 assert.equal(await input('student'),data.student);assert.equal(await preview.inputValue(),'');
 assert.equal(await page.isDisabled('#guide-insert'),true);
 await page.click('#guide-show');
 assert.match(await preview.inputValue(),/Application for leave/);
 await page.fill('#guide-reason',data.reason+' amended');
 assert.equal(await preview.inputValue(),'');assert.equal(await page.isDisabled('#guide-insert'),true);
 await page.click('#guide-show');const en=await preview.inputValue();
 await page.selectOption('#language','en-IN');
 await page.check('#inline-mode');await editor.pressSequentially('moi');
 await page.locator('#inline-choices button').first().click();assert.equal(await editor.inputValue(),'মই');
 await editor.evaluate(e=>e.setSelectionRange(0,e.value.length));
 await page.selectOption('#interface-language','as');
 assert.equal(await page.textContent('#guide-label-student'),'ছাত্ৰ বা ছাত্ৰীৰ নাম');
 assert.equal(await page.textContent('#download'),'TXT ডাউনলোড কৰক');
 assert.equal(await page.inputValue('#language'),'en-IN');assert.equal(await input('output'),'en');
 assert.equal(await preview.inputValue(),en);assert.equal(await editor.inputValue(),'মই');
 assert.deepEqual(await selection(),[0,2]);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Assamese controls must fit the mobile viewport');
 await dialogAction(()=>page.click('#guide-insert'),false,/নিৰ্বাচিত/);
 assert.equal(await editor.inputValue(),'মই');
 await page.selectOption('#interface-language','en');
 assert.equal(await page.textContent('#guide-label-student'),'Student name');
 assert.equal(await page.textContent('#download'),'Download TXT');
 assert.equal(await input('student'),data.student);assert.deepEqual(await selection(),[0,2]);
 await dialogAction(()=>page.click('#guide-insert'),true,/Replace selected/);
 assert.equal(await editor.inputValue(),en);assert.equal(await page.isDisabled('#guide-insert'),true);
 await page.click('#undo');assert.equal(await editor.inputValue(),'মই');
 await page.click('#redo');assert.equal(await editor.inputValue(),en);
 await page.click('#guide-show');
 await dialogAction(()=>page.click('#guide-clear'),false,/Clear these fields/);
 assert.equal(await preview.inputValue(),en);
 await page.locator('.session-disclosure > summary').click();
 if(!(await page.locator('.session-disclosure').evaluate(node=>node.open)))await page.locator('.session-disclosure > summary').click();
 await dialogAction(()=>page.click('#finish-session'),true,/End this customer/);
 assert.equal(await editor.inputValue(),'');assert.equal(await input('type'),'');
 assert.equal(await preview.inputValue(),'');assert.equal(await page.locator('#guide-fields > *').count(),0);
 assert.equal(await dirty(),false);
 assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie.length]),[0,0,0]);
 console.log('LANGUAGE_GUIDED_WRITING_PASS '+engine+' forms, input, interface round trip, selection, history and reset');
}

// The word builder is an explicit alternative. It must not overwrite a personal
// mapping or accidentally apply a stale result after composition or cancellation.
export async function checkPhoneticWord(page,engine){
 const roman=page.locator('#roman'),editor=page.locator('#editor');
 const insert=page.locator('#sound-insert'),word=page.locator('#sound-word');
 const check=async value=>{await page.waitForFunction(w=>document.getElementById('sound-word').textContent===w,value);};
 assert.equal(await page.locator('#phonetic').evaluate(e=>e.open),false);
 await roman.fill('moi');assert.equal(await page.textContent('#candidate'),'মই');
 assert.equal(await word.textContent(),'');assert.equal(await insert.isDisabled(),true);
 await page.click('#phonetic > summary');await check('মৈ');
 assert.match(await page.textContent('#sound-note'),/differs from/);
 await roman.fill("ma'i");await check('মই');
 await page.click('#sound-reference summary');
 assert.equal(await page.locator('#sound-vowel code').count(),11);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'spelling guide must fit the viewport');
 await roman.fill('k+');assert.equal(await word.textContent(),'');assert.equal(await insert.isDisabled(),true);
 await roman.fill('k+Shati');await check('ক্ষতি');
 await page.selectOption('#interface-language','as');
 assert.equal(await insert.textContent(),'সজা শব্দটো সুমুৱাওক');await check('ক্ষতি');
 await insert.click();assert.equal(await editor.inputValue(),'ক্ষতি');
 await page.click('#undo');assert.equal(await editor.inputValue(),'');
 await page.click('#redo');assert.equal(await editor.inputValue(),'ক্ষতি');
 await page.selectOption('#interface-language','en');
 await roman.fill('j+nyaan');await check('জ্ঞান');
 await editor.evaluate(e=>e.setSelectionRange(0,e.value.length));
 const question=page.waitForEvent('dialog'),click=insert.click();
 const dialog=await question;await dialog.dismiss();await click;
 assert.match(dialog.message(),/Replace selected/);assert.equal(await editor.inputValue(),'ক্ষতি');
 await roman.evaluate(e=>{e.value='moi@example.com';});
 await insert.click();assert.equal(await editor.inputValue(),'ক্ষতি');assert.equal(await insert.isDisabled(),true);
 await roman.fill('duwaar');await check('দুৱাৰ');
 await roman.evaluate(e=>e.dispatchEvent(new CompositionEvent('compositionstart')));
 assert.equal(await insert.isDisabled(),true);assert.equal(await word.textContent(),'');
 await roman.evaluate(e=>e.dispatchEvent(new CompositionEvent('compositionend')));await check('দুৱাৰ');
 await page.fill('#custom-lexicon','duwaar=ঘৰ');await page.click('#apply-dictionary');
 assert.equal(await page.textContent('#candidate'),'ঘৰ');assert.equal(await word.textContent(),'');
 assert.equal(await insert.isDisabled(),true);
 await page.click('#clear-dictionary');await check('দুৱাৰ');
 await page.locator('.session-disclosure > summary').click();
 if(!(await page.locator('.session-disclosure').evaluate(node=>node.open)))await page.locator('.session-disclosure > summary').click();
 const done=page.waitForEvent('dialog'),finish=page.click('#finish-session');
 const confirmation=await done;await confirmation.accept();await finish;
 assert.match(confirmation.message(),/End this customer/);
 assert.equal(await roman.inputValue(),'');assert.equal(await word.textContent(),'');assert.equal(await editor.inputValue(),'');
 assert.equal(await page.textContent('#sound-parts'),'');assert.equal(await page.textContent('#sound-note'),'');
 assert.equal(await insert.isDisabled(),true);assert.equal(await page.locator('#phonetic').evaluate(e=>e.open),false);
 assert.equal(await page.locator('#sound-reference').evaluate(e=>e.open),false);
 console.log('LANGUAGE_PHONETIC_WORD_PASS '+engine+' conjuncts, composition, literal input, override, history and reset');
}

// LP-08 uses the same document as the existing plain-text and IME workflows.
export async function checkPageLayout(page,engine){
 const editor=page.locator('#editor'),sheets=page.locator('#page-preview .lp-sheet');
 const ready=async n=>{
  await page.waitForFunction(()=>document.getElementById('page-count').textContent||
   document.getElementById('layout-message').textContent);
  assert.equal(await page.textContent('#layout-message'),'');
  assert.equal(await sheets.count(),n);
 };
 const select=async(start,end=start)=>editor.evaluate((e,pair)=>e.setSelectionRange(...pair),[start,end]);
 const finish=async()=>{
  page.once('dialog',q=>q.accept());
  if(!(await page.locator('.session-disclosure').evaluate(node=>node.open)))await page.locator('.session-disclosure > summary').click();
  await page.click('#finish-session');
  assert.equal(await editor.inputValue(),'');
  assert.equal(await page.inputValue('#page-header'),'');
  assert.equal(await page.inputValue('#page-footer'),'');
  assert.equal(await page.textContent('#page-preview'),'');
  assert.equal(await page.textContent('#print-document'),'');
  assert.equal(await page.isDisabled('#undo'),true);
 };
 const sample='LAYOUT_FIRST\nকি <literal> &\nOne\nTwo\nA\t1\nB\t2\nLAYOUT_LAST';
 assert.equal(await page.locator('#editor-format-tools').isVisible(),true,'text formatting stays beside the document field');
 await editor.fill(sample);await page.click('#layout-tools > summary');await ready(1);
 assert.equal(await sheets.locator('.lp-page-body > .lp-line').count(),7,'short paragraphs share a sheet');
 await select(0,12);await page.click('#format-bold');
 await page.click('#format-italic');await page.click('#format-underline');await page.click('#format-highlight');
 await page.selectOption('#format-font','serif');await page.selectOption('#format-size','18');
 await page.selectOption('#format-align','center');await ready(1);
 const first=page.locator('#page-preview .lp-center .lp-bold.lp-italic.lp-underline.lp-highlight.lp-font-serif.lp-size-18');
 assert.equal(await first.textContent(),'LAYOUT_FIRST');
 await page.click('#undo');await ready(1);assert.equal(await first.count(),0,'format-only undo');
 await page.click('#redo');await ready(1);assert.equal(await first.count(),1);
 const i=sample.indexOf('কি');await select(i+1,i+2);await page.click('#format-bold');await ready(1);
 assert.equal(await page.locator('#page-preview .lp-bold').last().textContent(),'কি');
 assert.equal(await page.locator('#page-preview literal').count(),0);
 await select(sample.indexOf('One'),sample.indexOf('A\t'));await page.selectOption('#format-kind','numbers');
 await select(sample.indexOf('A\t'),sample.indexOf('LAYOUT_LAST'));await page.selectOption('#format-kind','table');
 await select(sample.length);await page.click('#format-break');
 await page.fill('#page-header','HEADER_TEST');await page.fill('#page-footer','FOOTER_TEST');
 await page.selectOption('#page-margin','25');await page.check('#page-numbers');await ready(2);
 assert.equal(await editor.inputValue(),sample);
 assert.equal(await sheets.nth(1).locator('.lp-number').textContent(),'2 / 2');
 assert.deepEqual(await sheets.first().locator('.lp-numbers').allTextContents(),['1. One','2. Two']);
 assert.deepEqual(await sheets.first().locator('td').allTextContents(),['A','1','B','2']);
 assert.equal(await sheets.first().locator('.lp-head').textContent(),'HEADER_TEST');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout controls must fit narrow screens');
 await page.selectOption('#interface-language','as');await ready(2);
 assert.equal(await page.textContent('#format-bold'),'গাঢ়');
 await page.selectOption('#interface-language','en');await ready(2);
 const saved=await page.evaluate(async()=>{
  const create=URL.createObjectURL,revoke=URL.revokeObjectURL,click=HTMLAnchorElement.prototype.click;
  let blob;
  try{
   URL.createObjectURL=b=>{blob=b;return 'blob:local-test';};URL.revokeObjectURL=()=>{};
   HTMLAnchorElement.prototype.click=()=>{};
   document.querySelector('#project-save').click();
   const file=await blob.text();
   document.querySelector('#layout-docx').click();
   return {file,type:blob.type,prefix:Array.from(new Uint8Array(await blob.slice(0,2).arrayBuffer()))};
  }finally{URL.createObjectURL=create;URL.revokeObjectURL=revoke;HTMLAnchorElement.prototype.click=click;}
 });
 assert.deepEqual(saved.prefix,[80,75]);assert.match(saved.type,/wordprocessingml/);
 assert.equal(JSON.parse(saved.file).text,sample);
 await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
 assert.equal(await page.locator('#print-document .lp-sheet').count(),2);
 await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
 assert.equal(await page.textContent('#print-document'),'');
 if(engine==='chromium'){
  const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
  const content=execFileSync('pdftotext',['-layout','-enc','UTF-8','-','-'],{input:pdf,encoding:'utf8',timeout:10000});
  const pages=content.trimEnd().split('\f');
  assert.equal(pages.length,2,'manual break must create exactly two printed pages');
  assert.ok(pages[0].includes('LAYOUT_FIRST')&&pages[1].includes('LAYOUT_LAST'));
  for(const sheet of pages){
   assert.ok(sheet.includes('HEADER_TEST')&&sheet.includes('FOOTER_TEST'));
   assert.ok(!sheet.includes('Reset formatting')&&!sheet.includes('Download DOCX'));
  }
  console.log('LANGUAGE_FORMATTED_PDF_PASS two printed pages with repeated header and footer');
 }
 await finish();
 await page.click('#layout-tools > summary');
 const open=buffer=>page.setInputFiles('#project-open',{name:'sample.lp.json',mimeType:'application/json',buffer:Buffer.from(buffer)});
 await open(saved.file);await page.waitForFunction(()=>document.querySelector('#page-header').value==='HEADER_TEST');await ready(2);
 assert.equal(await editor.inputValue(),sample);assert.equal(await first.count(),1);
 await open('{"format":"invalid"}');await page.waitForFunction(()=>document.getElementById('project-message').textContent.includes('Unable'));
 assert.equal(await editor.inputValue(),sample);await finish();
 await page.click('#layout-tools > summary');
 await page.click('#insert-table');await ready(1);assert.equal(await sheets.locator('td').count(),6);
 await page.click('#undo');assert.equal(await editor.inputValue(),'');
 const long='কিতাপ Example '.repeat(475);
 await editor.fill(long);
 await page.waitForFunction(()=>document.querySelectorAll('#page-preview .lp-sheet').length>1);
 assert.equal((await page.locator('#page-preview .lp-line').allTextContents()).join(''),long);
 assert.ok(await page.locator('#page-preview .lp-page-body').evaluateAll(nodes=>nodes.every(e=>e.scrollHeight<=e.clientHeight+1)));
 await finish();
 assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie.length]),[0,0,0]);
 console.log('LANGUAGE_PAGE_LAYOUT_PASS '+engine+' formatting, history, table, pagination, editable file and reset');
}
