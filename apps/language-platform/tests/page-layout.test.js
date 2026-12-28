import test from 'node:test';
import assert from 'node:assert/strict';
import {createDocumentHistory,documentBlocks,formatParagraphs,formatSelection,moveLayout,openProject,pageSettings,saveProject} from '../public/documents.js';
import {documentXml,exportDocx} from '../public/docx-export.js';

const snapshot=(text,layout)=>({text,start:0,end:0,direction:'none',layout});
const code=new TextEncoder();
const content=blocks=>blocks.map(row=>row.cells.map(parts=>parts.map(p=>p.text).join('')).join('\t')).join('\n');

test('selection styles expand to whole marks and surrogate pairs and safely overlap',()=>{
 const text='কি😀AB';
 let page=formatSelection(null,text,1,3,'bold');
 assert.deepEqual(page.runs,[{start:0,end:4,style:{bold:true}}]);
 page=formatSelection(page,text,2,6,'italic');
 assert.deepEqual(page.runs.map(r=>[r.start,r.end,r.style]),[
  [0,2,{bold:true}],[2,4,{bold:true,italic:true}],[4,6,{italic:true}]]);
 page=formatSelection(page,text,0,4,'bold');
 assert.deepEqual(page.runs,[{start:2,end:6,style:{italic:true}}]);
 page=formatSelection(page,text,1,6,'clear');assert.deepEqual(page.runs,[]);
 assert.throws(()=>formatSelection(page,text,0,0,'bold'));
 assert.throws(()=>formatSelection(page,text,1,3,'font','url(bad)'));
 assert.throws(()=>formatSelection(page,text,1,3,'size',55));
 const highlighted=formatSelection(null,text,0,2,'highlight');
 assert.deepEqual(highlighted.runs,[{start:0,end:2,style:{highlight:true}}]);
 assert.deepEqual(formatSelection(highlighted,text,0,2,'highlight').runs,[]);
});
test('history treats formatting alone as a reversible edit and drops history on reset',()=>{
 const text='মই',page=pageSettings(null,{header:'Sample',footer:'Draft',numbers:true,margin:25});
 const a=snapshot(text,null),b=snapshot(text,page);
 const history=createDocumentHistory(a);
 history.record(b,a);assert.equal(history.state().canUndo,true);
 assert.equal(history.undo(b).layout,undefined);
 assert.equal(history.redo(a).layout,page);
 history.reset(snapshot('',null));assert.equal(history.undo(snapshot('',null)),null);
 assert.ok(Object.isFrozen(page));assert.ok(Object.isFrozen(page.runs));
});
test('insertion, deletion, repeated text and replace-all relocate styles without changing content',()=>{
 const text='one word one',page=formatSelection(null,text,4,8,'underline');
 const after=moveLayout(page,text,'first word first',null,{term:'one',value:'first'});
 assert.deepEqual(after.runs,[{start:6,end:10,style:{underline:true}}]);
 assert.deepEqual(moveLayout(page,text,'one wXord one').runs,[{start:4,end:9,style:{underline:true}}]);
 assert.deepEqual(moveLayout(page,text,'one  one').runs,[]);
 const p=formatSelection(null,'aaa',1,2,'bold');
 assert.equal(moveLayout(p,'aaa','aaaa',{text:'aaa',start:0,end:0}).runs[0].start,2);
 assert.equal(moveLayout(p,'aaa','aa',{text:'aaa',start:3,end:3,inputType:'deleteContentBackward'}).runs[0].start,1);
 const assamese=formatSelection(null,'ক',0,1,'bold');
 assert.equal(moveLayout(assamese,'ক','কি').runs[0].end,2);
});
test('paragraph selection excludes the next line and numbered lists restart at a boundary',()=>{
 const text='A\nB\nC\nD\nE';
 let p=formatParagraphs(null,text,0,4,'kind','numbers');
 p=formatParagraphs(p,text,6,7,'kind','numbers');
 p=formatParagraphs(p,text,4,4,'align','center');
 p=formatParagraphs(p,text,4,4,'breakBefore');
 const rows=documentBlocks(text,p);
 assert.deepEqual(rows.map(b=>b.prefix),['1. ','2. ','','1. ','']);
 assert.equal(rows[2].align,'center');assert.equal(rows[2].breakBefore,true);
 assert.equal(content(rows),text);
 const shifted=moveLayout(p,text,'A\nextra\nB\nC\nD\nE');
 assert.equal(shifted.blocks[3].align,'center');
 assert.throws(()=>formatParagraphs(p,text,0,0,'breakBefore'));
});
test('text, whitespace, tabs and style order survive building tables and a portable project',()=>{
 const text='Title\nRow A\tৰৱ\n2\t<literal> &\n\nEnd\t.';
 let p=pageSettings(null,{header:'Example',footer:'Check',numbers:true,margin:15});
 p=formatParagraphs(p,text,6,text.indexOf('\n\n'),'kind','table');
 p=formatSelection(p,text,0,5,'size',18);p=formatSelection(p,text,0,5,'font','serif');
 const rows=documentBlocks(text,p);assert.equal(content(rows),text);assert.equal(rows[1].cells.length,2);
 assert.deepEqual(openProject(saveProject(text,p)),{text,layout:p});
 assert.deepEqual(openProject(saveProject(text,null)),{text,layout:null});
 assert.throws(()=>documentBlocks('A\nNo separator',p),/Table row/);
 assert.throws(()=>documentBlocks('a'.repeat(65537),null));assert.throws(()=>documentBlocks('\n'.repeat(4096),null));
});
test('untrusted projects reject malformed UTF-8, unknown options, invalid ranges and injected styles',()=>{
 const text='কি test',p=formatSelection(null,text,0,2,'bold');
 const read=(layout,extra={})=>openProject(code.encode(JSON.stringify({format:'language-platform/1',text,layout,...extra})));
 for(const bad of [{numbers:'yes'},{margin:33},{header:'a\nb'},{footer:'X'.repeat(61)},{secret:true},
  {blocks:{'1':{kind:'table'}}},{blocks:{'0':{align:'url(test)'}}},
  {runs:[{start:1,end:3,style:{bold:true}}]},{runs:[{start:0,end:2,style:{font:'url(bad)'}}]},
  {runs:[{start:0,end:2,style:{bold:true}},{start:0,end:4,style:{italic:true}}]}]){
  assert.throws(()=>read({...p,...bad}));
 }
 const highlighted=formatSelection(p,text,0,2,'highlight');
 assert.deepEqual(openProject(saveProject(text,highlighted)),{text,layout:highlighted});
 assert.throws(()=>read({...p,runs:[{start:0,end:2,style:{highlight:'yes'}}]}));
 assert.throws(()=>read(p,{dictionary:'must not appear'}));assert.throws(()=>read(p,{text:'\ud800'}));
 assert.throws(()=>openProject(Uint8Array.of(255)));assert.throws(()=>openProject(new Uint8Array(1048577)));
});
test('formatted Word output keeps complex-script emphasis, alignment, list, table and page settings',()=>{
 const text='Title & <Example>\nA\nB\nC\tD\nEnd';
 let p=pageSettings(null,{header:'A & B',footer:'<End>',numbers:true,margin:25});
 for(const key of ['bold','italic','underline','highlight'])p=formatSelection(p,text,0,5,key);
 p=formatParagraphs(p,text,0,0,'align','center');
 p=formatParagraphs(p,text,text.indexOf('\nA')+1,text.indexOf('C\t'),'kind','numbers');
 p=formatParagraphs(p,text,text.indexOf('C\t'),text.indexOf('C\t'),'kind','table');
 p=formatParagraphs(p,text,text.length,text.length,'breakBefore');
 const xml=documentXml(text,p),bytes=Buffer.from(exportDocx(text,p));
 for(const part of ['<w:bCs/>','<w:iCs/>','<w:u w:val="single"/>','<w:highlight w:val="yellow"/>','<w:tbl>','<w:pageBreakBefore/>',
  'w:val="center"','w:top="1417"','&lt;Example&gt;','1. ','2. '])assert.ok(xml.includes(part),part);
 for(const part of ['word/header1.xml','word/footer1.xml','word/_rels/document.xml.rels','A &amp; B','&lt;End&gt;','NUMPAGES'])
  assert.ok(bytes.includes(Buffer.from(part)),part);
 assert.deepEqual(exportDocx(text,p),exportDocx(text,p));assert.deepEqual(exportDocx(text),exportDocx(text,null));
});
