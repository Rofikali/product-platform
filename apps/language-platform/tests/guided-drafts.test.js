import test from 'node:test';
import assert from 'node:assert/strict';
import {GUIDES,guidedDraft} from '../public/document-templates.js';

const values=g=>Object.fromEntries(g.fields.map(f=>[f.key,'['+f.key+'-ৰৱ]']));
test('all four guided forms include every supplied field in both languages',()=>{
 assert.deepEqual(GUIDES.map(g=>g.id),['leave','business','notice','meeting']);
 for(const g of GUIDES){
  assert.ok(Object.isFrozen(g.fields)&&g.fields.every(Object.isFrozen));
  const data=values(g);
  for(const lang of ['en','as']){
   const result=guidedDraft(g.id,lang,data);
   assert.ok(result.endsWith('\n'));assert.doesNotMatch(result,/\{[a-zA-Z]+\}/u);
   for(const v of Object.values(data))assert.ok(result.includes(v));
  }
  assert.notEqual(guidedDraft(g.id,'as',data),guidedDraft(g.id,'en',data));
 }
});
test('literal multiline content, links, dollar signs and braces survive a single pass',()=>{
 const g=GUIDES[1],data=values(g);
 data.body='<test> $& {sender}\nমই moi@example.com https://example.org/a?b=c';
 assert.ok(guidedDraft(g.id,'as',data).includes(data.body));
 assert.equal(guidedDraft(g.id,'en',data).split(data.recipient).length,3);
});
test('reject incomplete, huge, control or unknown fields without invoking getters',()=>{
 const g=GUIDES[0],data=values(g);
 for(const date of ['   ','x'.repeat(161),'\ud800','a\nb','d\0',null,{}])assert.throws(()=>guidedDraft(g.id,'en',{...data,date}),RangeError);
 assert.throws(()=>guidedDraft(g.id,'en',{...data,other:'x'}),TypeError);
 assert.throws(()=>guidedDraft(g.id,'bn',data),TypeError);
 assert.throws(()=>guidedDraft('constructor','as',data),TypeError);
 assert.throws(()=>guidedDraft(g.id,'as',{...data,reason:'ক'.repeat(2049)}),RangeError);
 assert.ok(guidedDraft(g.id,'as',{...data,reason:'ক'.repeat(2048)}).includes('ক'.repeat(2048)));
 let invoked=false;
 Object.defineProperty(data,'date',{get(){invoked=true;return 'date';}});
 assert.throws(()=>guidedDraft(g.id,'en',data),RangeError);assert.equal(invoked,false);
});
