// Independent benchmark through the actual page. Google FLEURS as_in test,
// CC BY 4.0. Operate only on the fixed public sample in the temporary runner.
import {execFileSync} from 'node:child_process';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {score} from './measure.mjs';
import {wavMono} from './audio.mjs';

export async function evaluate(page,dir){
 const rows=(await readFile(join(dir,'test.tsv'),'utf8')).trim().split(/\r?\n/u);
 const clips=new Map(),chosen=new Set();
 for(const line of rows){
  const [id,name,,text,,frames]=line.split('\t');
  if(!/^\d+\.wav$/.test(name)||!text||chosen.has(id)||!(+frames>0&&+frames<=16*16000))continue;
  clips.set(name,text);chosen.add(id);
  if(clips.size===24)break;
 }
 if(clips.size!==24)throw new Error('Check reference schema');
 const archive=join(dir,'as-test.tar.gz');
 const paths=execFileSync('tar',['-tzf',archive],{encoding:'utf8'}).split('\n')
  .filter(p=>/^(?:\.\/)?(?:test\/)?\d+\.wav$/.test(p)&&clips.has(p.split('/').at(-1)));
 if(paths.length!==24||new Set(paths.map(p=>p.split('/').at(-1))).size!==24)throw new Error('Unexpected speech archive layout');
 const root=await mkdtemp(join(dir,'fleurs-'));
 const counts={utterances:0,wordErrors:0,words:0,characterErrors:0,characters:0,empty:0,exact:0,audioMs:0,elapsedMs:0};
 try{
  execFileSync('tar',['-xzf',archive,'--directory',root,'--no-same-owner','--no-same-permissions','--',...paths]);
  await page.click('#speech-load');
  await page.waitForSelector('#speech-start',{timeout:90000});
  for(const path of paths){
   const wav=join(root,'converted.wav');
   execFileSync('sox',['-R',join(root,path),'-b','16','-e','signed-integer',wav,'channels','1','rate','16000'],{stdio:'pipe'});
   const buffer=await readFile(wav);
   const {mono,rate}=wavMono(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.length));
   const start=performance.now();
   await page.setInputFiles('#speech-file',{name:'sample.wav',mimeType:'audio/wav',buffer});
   await page.waitForFunction(()=>['review','ready','off'].includes(document.getElementById('dictation').dataset.phase),
    null,{timeout:125000});
   counts.elapsedMs+=Math.round(performance.now()-start);
   counts.audioMs+=Math.round(1000*mono.length/rate);
   const stage=await page.getAttribute('#dictation','data-phase');
   if(stage!=='review'&&!(stage==='ready'&&(await page.textContent('#voice-status')).startsWith('No clear speech')))
    throw new Error('Audio did not reach review or silence handling');
   const text=await page.inputValue('#speech-draft');
   const reference=clips.get(path.split('/').at(-1)),result=score(reference,text);
   counts.utterances++;counts.wordErrors+=result.word.errors;counts.words+=result.word.total;
   counts.characterErrors+=result.character.errors;counts.characters+=result.character.total;
   if(!text)counts.empty++;
   if(!result.character.errors)counts.exact++;
   if(await page.inputValue('#editor'))throw new Error('Unexpected automatic insertion');
   if(stage==='review'){
    page.once('dialog',d=>d.accept());await page.click('#speech-discard');
   }
  }
  console.log('AS_FLEURS_TEST',JSON.stringify(counts));
  if(counts.empty===counts.utterances||counts.characterErrors>=counts.characters)
   throw new Error('No usable recognition signal in evaluation');
 }finally{await rm(root,{recursive:true,force:true});}
}
