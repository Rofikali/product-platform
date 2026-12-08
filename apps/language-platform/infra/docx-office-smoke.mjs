// Optional operator-invoked compatibility check, no install, network or user files.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,readFile,rm,stat,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {exportDocx} from '../public/docx-export.js';
const fixture='অসমীয়া লিখনী\nAssamese and English export verification\n\nমই অসমীয়া। ৰৱ কি কিতাপ বিদ্যালয়\nEnglish & <literal>\t123\n\nসভাৰ টোকা\nতাৰিখ: [তাৰিখ]\nআলোচ্য বিষয়: [বিষয়]\n';
const run=(program,args)=>execFileSync(program,args,{encoding:'utf8',timeout:30000,maxBuffer:1024*1024});
const version=run('libreoffice',['--version']).trim();
const root=await mkdtemp(join(tmpdir(),'lp-office-smoke-'));
try{
 const input=join(root,'fixture.docx'),out=join(root,'out'),profile=pathToFileURL(join(root,'profile')).href;
 const bytes=exportDocx(fixture);
 await writeFile(input,bytes);await mkdir(out);
 run('unzip',['-t',input]);
 run('libreoffice',['-env:UserInstallation='+profile,'--headless','--convert-to','txt:Text (encoded):UTF8','--outdir',out,input]);
 const recovered=new TextDecoder('utf-8',{fatal:true}).decode(await readFile(join(out,'fixture.txt'))).replace(/\r\n|\r/g,'\n');
 // Writer text export can append one terminal LF; do not ignore internal whitespace.
 assert.ok(recovered===fixture||recovered===fixture+'\n','Writer text roundtrip differs');
 run('libreoffice',['-env:UserInstallation='+profile,'--headless','--convert-to','pdf','--outdir',out,input]);
 const pdf=join(out,'fixture.pdf');assert.ok((await stat(pdf)).size>5);
 const pdfBytes=await readFile(pdf);assert.equal(pdfBytes.subarray(0,5).toString('ascii'),'%PDF-');
 console.log(JSON.stringify({status:'PASS',version,node:process.version,fixtureSha256:createHash('sha256').update(bytes).digest('hex'),zipIntegrity:true,textRoundtrip:true,extraTerminalLF:recovered!==fixture,pdfConversion:true,visualReview:'separate operator task',limits:'Synthetic fixture only; not Microsoft Word, mobile, full schema, font coverage or release authorization'},null,2));
}finally{await rm(root,{recursive:true,force:true});}
