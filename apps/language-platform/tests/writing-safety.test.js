import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILTIN_KEYS,parseCustomLexicon,previewPhrase,romanSpan,suggestion,writingChoices} from '../public/transliteration.js';
import {docxSizeWarning,exportDocx,MAX_DOCX_PARAGRAPHS,MAX_DOCX_UNITS} from '../public/docx-export.js';

test('draft vocabulary is bounded, has unique keys and contains at least 500 distinct suggestions',()=>{
 assert.ok(Object.isFrozen(BUILTIN_KEYS));
 assert.equal(new Set(BUILTIN_KEYS).size,BUILTIN_KEYS.length);
 const rendered=new Set();
 for(const key of BUILTIN_KEYS){
  assert.match(key,/^[a-z]{1,32}$/);
  const word=suggestion(key);
  assert.match(word,/^[\u0980-\u09ff][\u0980-\u09ff’]{0,63}$/u);
  assert.equal(suggestion(key.toUpperCase()),word);
  rendered.add(word);
 }
 assert.ok(rendered.size>=500);
});
test('six regression phrases exercise the input examples, without inferring linguistic accuracy',()=>{
 for(const [input,expected] of [
  ['moi axomiya','মই অসমীয়া'],['moi bhal asu','মই ভাল আছোঁ'],
  ['tumi kene asa','তুমি কেনে আছা'],['moi aji gharoloi jam','মই আজি ঘৰলৈ যাম'],
  ['namaskar, moi abedon likhibo bisaru.','নমস্কাৰ, মই আবেদন লিখিব বিচাৰোঁ.'],
  ['ami axomiya bhasha bhal pau.','আমি অসমীয়া ভাষা ভাল পাওঁ.']
 ]){
  const result=previewPhrase(input);
  assert.equal(result.text,expected);assert.equal(result.unknown,0);
 }
});
test('preserve addresses, paths, handles and reference codes even with custom overrides',()=>{
 const d=parseCustomLexicon('moi=আমি\nasom=ঘৰ\norg=কৰ');
 for(const run of ['moi@example.com','<moi+aji@example.org>,','https://example.com/asom','example.org/asom?name=moi&when=aji','(www.moi.org)','mailto:moi@example.com','#moi','@asom','REF-moi-012','moi_ami','C:\\moi\\asom','moi/2026','moi\u200dঅসম','moi.json']){
  const result=previewPhrase('moi\t'+run+'\nami',d);
  assert.deepEqual(result,{text:'আমি\t'+run+'\nআমি',converted:2,skipped:1,unknown:0});
 }
 assert.equal(previewPhrase('moi,ami! (aji)').text,'মই,আমি! (আজি)');
});
test('inline eligibility is bounded and requires the complete Roman word at the caret',()=>{
 for(const s of ['','i','moi2','abc_moi','ৰmoi','123moi','j\u0301moi','@moi','https://a.org/moi','moi@example.com','a'.repeat(33),'?'.repeat(256)+'moi']){
  assert.equal(romanSpan(s,s.length,s.length),null,s);
 }
 for(const s of ['moiX','moi7','moiৰ','moi\u0301','moi_','moi@example.com','moi.example','moi-01'])
  assert.equal(romanSpan(s,3,3),null,s);
 assert.equal(romanSpan('moi',0,3),null);
 assert.deepEqual(romanSpan('😀 MOI, ঘৰ',6,6),{key:'MOI',start:3,end:6});
 assert.deepEqual(romanSpan('x'.repeat(10000)+' moi',10004,10004),{key:'moi',start:10001,end:10004});
});
test('suggestions group aliases, honor personal overrides and keep exact choice first',()=>{
 for(const key of ['asom','axomiya','moi','axo']){
  const choices=writingChoices(key);
  assert.equal(new Set(choices.map(row=>row.text)).size,choices.length);
  if(suggestion(key))assert.equal(choices[0].text,suggestion(key));
 }
 assert.equal(writingChoices('moi',parseCustomLexicon('moi=আমি'))[0].text,'আমি');
 assert.equal(writingChoices('ghor').filter(v=>v.text==='ঘৰ').length,1);
});
test('the DOCX eligibility hint agrees with the exporter at both limits',()=>{
 for(const [text,lines,allowed] of [['ক'.repeat(MAX_DOCX_UNITS),1,true],['ক'.repeat(MAX_DOCX_UNITS+1),1,false],
  ['\n'.repeat(MAX_DOCX_PARAGRAPHS-1),MAX_DOCX_PARAGRAPHS,true],['\n'.repeat(MAX_DOCX_PARAGRAPHS),MAX_DOCX_PARAGRAPHS+1,false]]){
  const warning=docxSizeWarning(text,lines);
  if(allowed){assert.equal(warning,'');assert.ok(exportDocx(text).length);}
  else{assert.ok(warning);assert.throws(()=>exportDocx(text),{message:warning});}
 }
});
