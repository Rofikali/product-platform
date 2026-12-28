import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build,inventory,readBack,splitModel} from './build-static.mjs';
import {edition} from './edition.mjs';
import {loadParts,PART_BYTES} from './model-parts.mjs';

test('writing keeps its 18 files and microphone denial, refuses overwrite and rejects added or altered bytes',async t=>{
 const root=await mkdtemp(join(tmpdir(),'language-static-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const target=join(root,'writing'),snapshot=await build('writing',target);
 assert.equal(snapshot.size,17);
 assert.ok(snapshot.has('/sw.js')&&!snapshot.has('/_headers')&&!snapshot.has('/recognize.mjs'));
 assert.doesNotMatch(snapshot.get('/').toString(),/speech-load/);
 assert.equal((await edition()).get('/').includes('speech-remember'),false);
 const page=(await edition({downloadMB:211})).get('/');
 assert.match(page,/<title>.*Kotha-Lipi Assamese Voice Studio<\/title>/);assert.doesNotMatch(page,/Prototype|prototype/);assert.ok(page.includes('কথা-লিপি | Kotha-Lipi Assamese Voice Studio'));
 assert.match(page,/211 MB/);assert.match(page,/id="speech-remember"/);assert.match(page,/id="voice-cache-tools"/);
 assert.match(page,/id="voice-navigation"/);assert.match(page,/id="voice-more-tools"/);
 assert.match(page,/KOTHA-LIPI · LOCAL VOICE STUDIO/);assert.match(page,/aria-label="Studio tools"/);
 assert.match(page,/id="script-dock"/);assert.match(page,/data-script-insert="া"/);assert.match(page,/data-script-insert="ক্ষ"/);
 assert.match(page,/id="dock-tab-matras"/);assert.match(page,/id="dock-tab-dictionary"/);assert.match(page,/id="dock-tab-keyboard"/);assert.match(page,/id="dock-panel-dictionary"/);assert.match(page,/id="dock-panel-keyboard"/);
 assert.match(page,/id="speech-waveform"/);assert.match(page,/id="voice-newline"/);assert.match(page,/id="voice-danda"/);assert.match(page,/id="voice-undo"/);assert.doesNotMatch(page,/Leaderboard Ad|AdSense|728x90/);
 assert.match(page,/Use a WAV file instead/);assert.match(page,/Use this device's microphone/);assert.match(page,/Prefer to type\? Go to the editor/);assert.match(page,/href="#editor"/);
 assert.match(page,/Text appears after a short pause/);assert.match(page,/speech-draft-live-title/);assert.match(page,/data-voice-step="load"/);assert.match(page,/data-voice-step="speak"/);assert.match(page,/data-voice-step="review"/);
 assert.ok(page.indexOf('id="speech-load"')<page.indexOf('id="speech-start"'));
 assert.ok(page.indexOf('id="speech-start"')<page.indexOf('id="speech-insert"'));
 assert.doesNotMatch(page,/LOCAL SPEECH PREVIEW|offline\.js|SpeechRecognition|webkitSpeechRecognition/);
 const receipt=JSON.parse(await readFile(join(target,'review.json')));
 const config=JSON.parse(await readFile(join(target,'wrangler.json')));
 assert.ok(!config.main&&!config.workers_dev&&!config.preview_urls);
 assert.equal(config.assets.not_found_handling,'none');
 await assert.rejects(build('writing',target),{code:'EEXIST'});
 const extra=join(target,'public','secret.txt');
 await writeFile(extra,'test');await assert.rejects(readBack(target,receipt));await rm(extra);
 const bytes=snapshot.get('/');bytes[0]^=1;
 await writeFile(join(target,'public','index.html'),bytes);
 await assert.rejects(readBack(target,receipt));
});

test('static file and count limits and path admission',()=>{
 assert.throws(()=>inventory(new Map([['../escape.js','x']])));
 assert.throws(()=>inventory(new Map([['runtime.tgz','x']])));
 assert.throws(()=>inventory(new Map([['too-big.bin',Buffer.alloc(25*1024*1024+1)]])));
 assert.throws(()=>inventory(new Map(Array.from({length:20001},(_,i)=>[i+'.js','x']))));
});

test('load exact parts in order with a short tail, opt in to caching, repair corruption and survive quota failure',async t=>{
 const bytes=Buffer.alloc(PART_BYTES+19,42);
 bytes[0]=7;bytes[PART_BYTES]=17;
 const {layout,parts}=splitModel(bytes);
 const progress=[],saved=new Map();
 let reads=0,quota=false;
 t.mock.method(globalThis,'fetch',async (url,options)=>{
  assert.equal(options.redirect,'error');assert.equal(options.credentials,'omit');
  assert.equal(options.mode,'same-origin');reads++;
  return new Response(parts.get(new URL(url).pathname.split('/').pop()));
 });
 const cache={async match(k){return saved.get(k)?.clone();},async delete(k){saved.delete(k);},
  async put(k,v){if(quota)throw Error('quota');saved.set(k,v);}};
 Object.defineProperty(globalThis,'caches',{configurable:true,value:{open:async()=>cache}});
 t.after(()=>delete globalThis.caches);
 const run=async remember=>{
  const model=await loadParts(layout,remember,p=>progress.push(p));
  assert.ok(bytes.equals(model));
 };
 await run(false);assert.equal(saved.size,0);assert.equal(reads,2);
 assert.deepEqual(progress.map(p=>p.done),[1,2]);
 await run(true);assert.equal(saved.size,2);
 await run(true);assert.equal(reads,4);
 saved.set([...saved.keys()][0],new Response('bad'));
 await run(true);assert.equal(reads,5);assert.equal(progress.at(-1).stored,2);
 saved.clear();quota=true;
 await run(true);assert.equal(progress.at(-1).stored,0);
});

test('reject missing, short, long, substituted and corrupt response data before inference',async t=>{
 const {layout}=splitModel(Buffer.from('test'));
 const run=()=>loadParts(layout,false,()=>assert.fail('unverified part'));
 const network=t.mock.method(globalThis,'fetch');
 for(const r of [new Response('test',{status:404}),new Response('tes'),new Response('extra'),new Response('xxxx')]){
  network.mock.mockImplementationOnce(async()=>r);
  await assert.rejects(run(),/model part/);
 }
 await assert.rejects(loadParts({bytes:1,digests:['../../']},false,()=>{}),/layout/);
 assert.equal(network.mock.callCount(),4);
});
