import test from 'node:test';
import assert from 'node:assert/strict';
import {keyGroups} from '../public/keyboard.js';
import {PHONETIC_KEYS,phoneticWord,previewPhrase,suggestion} from '../public/transliteration.js';

const spell=source=>phoneticWord(source)?.text;
test('the experimental spelling chart is unique, case-sensitive and matches existing palette letters',()=>{
 const chars=keyGroups('as-IN').flatMap(group=>group.keys);
 assert.ok(Object.isFrozen(PHONETIC_KEYS)&&PHONETIC_KEYS.every(Object.isFrozen));
 assert.equal(PHONETIC_KEYS.length,new Set(PHONETIC_KEYS.map(row=>row.key)).size);
 for(const {key,letter,kind} of PHONETIC_KEYS){
  assert.match(key,/^[a-zA-Z~]{1,2}$/u);
  assert.ok(chars.includes(letter),key);
  if(kind==='mark')assert.equal(spell('k'+key),'ক'+letter);
  else assert.equal(spell(key),letter);
 }
 assert.deepEqual(['t','T','r','w','y','Y','sh','Sh'].map(spell),['ত','ট','ৰ','ৱ','য়','য','শ','ষ']);
});
test('independent vowels, corresponding signs, inherent vowel, longest keys and boundaries',()=>{
 for(const [key,free,withK] of [
  ['a','অ','ক'],['aa','আ','কা'],['i','ই','কি'],['ii','ঈ','কী'],
  ['u','উ','কু'],['uu','ঊ','কূ'],['R','ঋ','কৃ'],['e','এ','কে'],
  ['oi','ঐ','কৈ'],['o','ও','কো'],['ou','ঔ','কৌ']
 ]){
  assert.equal(spell(key),free);assert.equal(spell('k'+key),withK);
  assert.equal(spell("k'"+key),'ক'+free);
 }
 assert.deepEqual(phoneticWord('khaam'),{text:'খাম',parts:['kh','aa','m']});
 assert.equal(spell("k'haa"),'কহা');
 assert.equal(spell('moi'),'মৈ');assert.equal(spell("ma'i"),'মই');
 assert.equal(suggestion('moi'),'মই');
 assert.equal(previewPhrase('moi').text,'মই');
});
test('explicit conjuncts, nasal signs, Assamese letters and examples',()=>{
 for(const [source,expected] of [
  ['raati','ৰাতি'],['duwaar','দুৱাৰ'],['k+Sh','ক্ষ'],['j+ny','জ্ঞ'],['k+Shati','ক্ষতি'],
  ['j+nyaan','জ্ঞান'],['p+ra','প্ৰ'],['asamiiyaa','অসমীয়া'],['ghar','ঘৰ'],['kaa~h','কাঁহ'],['kaM','কং'],['kaH','কঃ']
 ])assert.equal(spell(source),expected,source);
});
test('a malformed word never supplies a valid prefix or a replacement',()=>{
 for(const invalid of [null,0,{},'',undefined,'a'.repeat(33),'@moi','moi@example.com','/ghar','moi.com','abc1','mo i',
  'moi\n','অসম','m\u200di','+','+ka','a+k','k+','k++k','k+i','k+~','Q','kaQ','k\u0301',
  "'a","a'","k''h","k+'h","k'+h",'~','M','H','kaMM','ka~H'])
  assert.equal(phoneticWord(invalid),null,String(invalid));
 assert.equal(spell('k'.repeat(32)),'ক'.repeat(32));
});
