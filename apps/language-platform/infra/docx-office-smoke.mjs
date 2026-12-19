// Optional operator-invoked compatibility check, no install, network or user files.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,readFile,rm,stat,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {exportDocx} from '../public/docx-export.js';
import {formatSelection,formatParagraphs,pageSettings} from '../public/documents.js';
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
 const styledText='LAYOUTBEGIN\nনথি আৰু তালিকা\nItem\tAmount\nFirst\t2\nLAYOUTEND';
 let page=pageSettings(null,{header:'HEADERTEST',footer:'FOOTERTEST',numbers:true,margin:25});
 page=formatSelection(page,styledText,0,11,'bold');
 page=formatParagraphs(page,styledText,0,0,'align','center');
 page=formatParagraphs(page,styledText,styledText.indexOf('Item'),styledText.indexOf('LAYOUTEND'),'kind','table');
 page=formatParagraphs(page,styledText,styledText.length,styledText.length,'breakBefore');
 const path=join(root,'styled.docx');await writeFile(path,exportDocx(styledText,page));
 run('unzip',['-t',path]);
 run('libreoffice',['-env:UserInstallation='+profile,'--headless','--convert-to','pdf','--outdir',out,path]);
 const styledPdf=join(out,'styled.pdf');
 const rendered=run('pdftotext',['-layout','-enc','UTF-8',styledPdf,'-']).trimEnd().split('\f');
 assert.equal(rendered.length,2,'Word manual break should create two pages');
 assert.ok(rendered[0].includes('LAYOUTBEGIN')&&rendered[0].includes('Amount')&&rendered[1].includes('LAYOUTEND'));
 for(const pg of rendered)assert.ok(pg.includes('HEADERTEST')&&pg.includes('FOOTERTEST'),'header and footer on both pages');
 console.log('LANGUAGE_FORMATTED_OFFICE_PASS structured DOCX with two pages, table, running header and footer');
}finally{await rm(root,{recursive:true,force:true});}
