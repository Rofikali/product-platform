// Current unified application only. Keep the pinned historical browser fixture intact.
import assert from 'node:assert/strict';

export async function checkLanguageWriting(page){
 const editor=page.locator('#editor'),mode=page.locator('#inline-mode');
 const choices=page.locator('#inline-choices button');
 const dirty=()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
 const finish=async accept=>{
  const dialog=page.waitForEvent('dialog');
  const click=page.locator('#finish-session').click();
  const question=await dialog;
  const message=question.message();
  if(accept)await question.accept();else await question.dismiss();
  await click;
  assert.match(message,/End this customer session/);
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
