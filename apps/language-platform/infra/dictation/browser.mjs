// CI only. The file and Chromium microphone both use the same generated speech.
// The application, model, WASM, audio worklet and decoder are real.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {edition,server} from './edition.mjs';
import {readAssets} from './assets.mjs';
import {score} from './measure.mjs';

const temp=process.env.RUNNER_TEMP;
if(process.env.GITHUB_ACTIONS!=='true'||!temp)throw new Error('Use the Assamese dictation workflow');
const {chromium}=await import(pathToFileURL(join(temp,'playwright-core','index.mjs')).href);
const fixture=join(temp,'as-test.wav');
const liveFixture=join(temp,'as-live.wav');
const source=await readFile(fixture);
const assets=await edition();
for(const [path,data] of await readAssets())assets.set(path,data);
const app=server(assets);
app.listen(0,'127.0.0.1');await once(app,'listening');
const origin='http://127.0.0.1:'+app.address().port;
let browser,page;
const failures=[],access=new Set();
try{
 browser=await chromium.launch({channel:'chrome',args:[
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+liveFixture
 ]});
 const context=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block'});
 await context.route('**/*',route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin===origin&&assets.has(url.pathname)&&!url.search&&request.method()==='GET'&&!request.postData()){
   access.add(url.pathname);return route.continue();
  }
  failures.push('unexpected request');return route.abort();
 });
 page=await context.newPage();
 page.on('pageerror',e=>failures.push(e.name));
 page.on('console',m=>{if(m.type()==='error')console.log('BROWSER_ERROR',m.text().slice(0,320));});
 await page.addInitScript(()=>{
  const media=navigator.mediaDevices,open=media.getUserMedia.bind(media);
  window.probe={calls:0,tracks:[],mode:'normal'};
  media.getUserMedia=async options=>{
   const state=window.probe;state.calls++;
   if(state.mode==='deny')throw new DOMException('Denied','NotAllowedError');
   const stream=await open(options);state.tracks.push(...stream.getTracks());
   if(state.mode==='delay')await new Promise(r=>{state.release=r;});
   return stream;
  };
 });
 const click=name=>page.click('#speech-'+name);
 async function phase(want){
  await page.waitForFunction(expected=>{
   const value=document.querySelector('#dictation').dataset.phase;
   return value===expected||(['off','ready'].includes(value)&&!['off','ready'].includes(expected));
  },want,{timeout:90000});
  assert.equal(await page.getAttribute('#dictation','data-phase'),want);
 }
 const ended=()=>page.evaluate(()=>window.probe.tracks.every(t=>t.readyState==='ended'));
 const draft=()=>page.inputValue('#speech-draft');
 const upload=buffer=>page.setInputFiles('#speech-file',{name:'test.wav',mimeType:'audio/wav',buffer});
 const editor=page.locator('#editor');
 const assertUndoSynchronized=async()=>assert.equal(await page.isEnabled('#voice-undo'),await page.isEnabled('#undo'));
 const confirmClick=async(selector,yes)=>{
  const answer=page.waitForEvent('dialog'),action=page.click(selector);
  const dialog=await answer;if(yes)await dialog.accept();else await dialog.dismiss();await action;
 };
 await page.goto(origin+'/');
 await page.waitForFunction(()=>document.querySelector('#voice-status').textContent.length>0);
 await page.locator('.kotha-studio-nav a[href="#templates"]').click();
 assert.equal(await page.locator('#templates').isVisible(),true);
 assert.equal(await page.locator('#voice-more-tools').evaluate(node=>node.open),true);
 await page.getByRole('link',{name:'Voice & Model',exact:true}).click();
 await page.click('#dock-tab-dictionary');assert.equal(await page.locator('#custom-lexicon').isVisible(),true);
 await page.click('#dock-tab-keyboard');assert.equal(await page.locator('#keyboard-heading').isVisible(),true);
 assert.ok(await page.locator('#keyboard button').count()>0);
 await page.getByRole('link',{name:'Open the full character palette',exact:true}).click();
 assert.equal(await page.locator('#dock-tab-keyboard').getAttribute('aria-selected'),'true');
 await page.click('#dock-tab-dictionary');
 await page.fill('#custom-lexicon','test=ক');await page.click('#apply-dictionary');
 assert.match(await page.textContent('#dictionary-status'),/1 custom entries active/);
 await page.click('#clear-dictionary');
 assert.match(await page.textContent('#dictionary-status'),/0 custom entries active/);
 await page.getByRole('link',{name:'Voice & Model',exact:true}).click();
 await phase('off');assert.equal(await page.inputValue('#interface-language'),'as');
 const currentStep=()=>page.locator('.voice-flow [aria-current=step]').getAttribute('data-voice-step');
 assert.equal(await currentStep(),'load');
 assert.equal(await page.getAttribute('#speech-type-link','href'),'#editor');
 assert.equal(await page.locator('#speech-type-link').isVisible(),true);
 assert.equal(await page.evaluate(()=>window.probe.calls),0);
 assert.ok(!access.has('/model_cpu_int8.onnx'));
 const pageWidth=await page.evaluate(()=>({
  innerWidth,scrollWidth:document.documentElement.scrollWidth,
  overflow:[...document.querySelectorAll('body *')].filter(node=>{
   const rect=node.getBoundingClientRect(),style=getComputedStyle(node);
   return style.display!=='none'&&style.visibility!=='hidden'&&rect.width>0&&rect.right>innerWidth+1;
  }).slice(0,12).map(node=>{
   const rect=node.getBoundingClientRect();
   return {tag:node.tagName,id:node.id,className:typeof node.className==='string'?node.className.slice(0,80):'',left:Math.round(rect.left),right:Math.round(rect.right)};
  })
 }));
 assert.ok(pageWidth.scrollWidth<=pageWidth.innerWidth,JSON.stringify(pageWidth));
 await page.selectOption('#interface-language','en');
 await page.getByRole('button',{name:'Close studio drawer',exact:true}).click();
 assert.equal(await page.locator('#script-dock').isVisible(),false);
 await editor.fill('Meeting ');
 await editor.evaluate(el=>el.setSelectionRange(el.value.length,el.value.length));
 await page.click('#voice-danda');assert.equal(await editor.inputValue(),'Meeting \u0964');
 await assertUndoSynchronized();assert.equal(await page.locator('#voice-undo').isVisible(),false);
 await page.click('#undo');assert.equal(await editor.inputValue(),'Meeting ');
 await page.click('#voice-newline');assert.equal(await editor.inputValue(),'Meeting \n');
 await assertUndoSynchronized();await page.click('#undo');assert.equal(await editor.inputValue(),'Meeting ');
 await page.getByRole('link',{name:'Voice & Model',exact:true}).click();
 await page.click('#dock-tab-keyboard');
 const paletteKey=await page.locator('#keyboard .keyboard button').first().textContent();
 await page.locator('#keyboard .keyboard button').first().click();
 assert.equal(await editor.inputValue(),'Meeting '+paletteKey);
 await assertUndoSynchronized();
 await page.getByRole('button',{name:'Close studio drawer',exact:true}).click();
 await page.click('#undo');assert.equal(await editor.inputValue(),'Meeting ');
 await page.getByRole('link',{name:'Voice & Model',exact:true}).click();
 await page.click('#dock-tab-matras');
 await page.locator('#script-dock [data-script-insert="\u0995\u09cd\u09b7"]').click();
 assert.equal(await editor.inputValue(),'Meeting \u0995\u09cd\u09b7');
 assert.match(await page.textContent('#script-dock-status'),/Inserted \u0995\u09cd\u09b7/);
 await assertUndoSynchronized();
 await page.getByRole('button',{name:'Close studio drawer',exact:true}).click();
 await page.click('#undo');assert.equal(await editor.inputValue(),'Meeting ');
 await click('load');await phase('ready');assert.equal(await currentStep(),'speak');
 assert.equal(await page.locator('#speech-type-link').isVisible(),true);
 assert.ok(access.has('/model_cpu_int8.onnx')&&access.has('/ort-wasm-simd-threaded.wasm'));
 await upload(Buffer.alloc(44));await phase('ready');assert.match(await page.textContent('#voice-status'),/PCM/);
 await upload(source);
 await phase('review');assert.equal(await currentStep(),'review');
 const output=await draft();
 assert.match(output,/\p{Script=Bengali}/u);
 assert.equal(await page.evaluate(()=>window.probe.calls),0);
 assert.equal(await editor.inputValue(),'Meeting ');
 const expected=process.env.SYNTHETIC_TEXT;
 const metrics=score(expected,output);
 console.log('AS_REAL_WASM_WAV_PASS',JSON.stringify({fixture:'generated-espeak-as',...metrics}));
 await page.click('#voice-evaluation summary');await page.fill('#voice-reference',expected);
 const evaluated=await page.textContent('#voice-scores');assert.ok(evaluated.includes(metrics.word.errors+'/'+metrics.word.total));
 await page.fill('#speech-draft','\u09a8\u09ae\u09b8\u09cd\u0995\u09be\u09f0 \u0985\u09b8\u09ae');
 await page.getByRole('link',{name:'Voice & Model',exact:true}).click();
 await page.selectOption('#interface-language','as');
 assert.equal(await draft(),'\u09a8\u09ae\u09b8\u09cd\u0995\u09be\u09f0 \u0985\u09b8\u09ae');
 await page.selectOption('#interface-language','en');assert.equal(await page.textContent('#voice-scores'),evaluated);
 await page.getByRole('button',{name:'Close studio drawer',exact:true}).click();
 assert.equal(await page.locator('#script-dock').isVisible(),false);
 await editor.evaluate(el=>el.setSelectionRange(0,7));
 await confirmClick('#speech-insert',false);assert.equal(await editor.inputValue(),'Meeting ');
 await editor.evaluate(el=>el.setSelectionRange(8,8));
 await click('insert');await phase('ready');assert.equal(await editor.inputValue(),'Meeting নমস্কাৰ অসম');
 assert.equal(await draft(),'');assert.equal(await page.inputValue('#voice-reference'),'');
 await page.click('#undo');assert.equal(await editor.inputValue(),'Meeting ');
 await page.click('#redo');assert.equal(await editor.inputValue(),'Meeting নমস্কাৰ অসম');
 await page.evaluate(()=>{window.probe.mode='deny';});
 await click('start');await phase('ready');assert.match(await page.textContent('#voice-status'),/permission/);
 await page.evaluate(()=>{window.probe.mode='delay';});
 await click('start');await page.waitForFunction(()=>!!window.probe.release);
 await click('cancel');await page.evaluate(()=>window.probe.release());
 await page.waitForFunction(()=>window.probe.tracks.every(t=>t.readyState==='ended'));
 await page.evaluate(()=>{window.probe.mode='normal';});
 await click('start');await phase('recording');assert.equal(await currentStep(),'speak');
 assert.equal(await page.locator('#speech-waveform').isVisible(),true);
 assert.equal(await page.locator('#speech-waveform span').count(),24);
 await page.waitForFunction(()=>[...document.querySelectorAll('#speech-waveform span')].some(bar=>parseInt(bar.style.height,10)>4),null,{timeout:5000});
 assert.equal(await page.locator('#speech-type-link').isVisible(),false);
 await page.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;
 });
 await phase('ready');assert.ok(await ended());assert.equal(await page.locator('#speech-waveform').isVisible(),false);
 await click('start');await phase('recording');
 await page.waitForFunction(()=>document.querySelector('#speech-draft').value.length>0,null,{timeout:30000});
 assert.equal(await page.evaluate(()=>document.querySelector('#speech-draft').readOnly),true);
 assert.equal(await page.locator('#speech-draft-review-help').isVisible(),false);
 assert.equal(await editor.inputValue(),'Meeting নমস্কাৰ অসম');
 await page.waitForFunction(()=>parseInt(document.querySelector('#speech-time').textContent,10)>=6);
 await click('stop');await phase('review');assert.equal(await currentStep(),'review');
 assert.equal(await page.locator('#speech-type-link').isVisible(),false);
 assert.equal(await page.locator('#speech-draft-review-help').isVisible(),true);
 assert.ok(await ended());assert.match(await draft(),/\p{Script=Bengali}/u);
 assert.equal(await editor.inputValue(),'Meeting নমস্কাৰ অসম');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('AS_REAL_WASM_MIC_PASS generated audio through Chromium fake microphone and AudioWorklet');
 await confirmClick('#finish-session',false);assert.ok(await draft());
 await confirmClick('#finish-session',true);await phase('off');
 assert.equal(await draft(),'');assert.equal(await page.inputValue('#voice-reference'),'');
 assert.equal(await editor.inputValue(),'');assert.ok(await page.isDisabled('#undo'));
 await click('load');await phase('ready');await click('start');await phase('recording');
 await confirmClick('#finish-session',true);await phase('off');
 assert.ok(await ended());assert.equal(await draft(),'');
 assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie.length]),[0,0,0]);
 assert.deepEqual(failures,[]);
 console.log('AS_HANDOVER_PASS denial, delayed permission, hide, stop, history, two resets and allowed requests');
 if(process.env.EVALUATE_AS==='yes'){
  await (await import('./evaluation.mjs')).evaluate(page,temp);
  assert.deepEqual(failures,[]);
 }
 await context.close();
 await (await import('./static-browser.mjs')).checkStatic(browser,temp,source,output);
}catch(error){
 if(page&&!page.isClosed())console.log('SPEECH_UI_STATE',await page.getAttribute('#dictation','data-phase',{timeout:2000}).catch(()=>null),
  await page.textContent('#voice-status',{timeout:2000}).catch(()=>null),[...access],failures);
 throw error;
}finally{await browser?.close();app.close();}
