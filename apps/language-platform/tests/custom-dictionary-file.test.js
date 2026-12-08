import test from 'node:test';import assert from 'node:assert/strict';
import {parseCustomLexicon,serializeCustomLexicon,decodeCustomDictionary,MAX_DICTIONARY_BYTES,MAX_CUSTOM_SOURCE} from '../public/transliteration.js';
const bytes=s=>new TextEncoder().encode(s);
test('custom dictionary UTF-8 roundtrip canonicalizes Roman keys, whitespace and line endings',()=>{
 const source=' KITAP = কিতাপ\r\n MOI=আমি\r\n';const canonical='kitap=কিতাপ\nmoi=আমি';
 const parsed=parseCustomLexicon(source);assert.equal(serializeCustomLexicon(parsed),canonical);assert.equal(decodeCustomDictionary(bytes(source)),canonical);assert.equal(decodeCustomDictionary(bytes('\ufeff'+source)),canonical);
 assert.equal(parseCustomLexicon(canonical).overrides,1);
});
test('invalid UTF-8, duplicate keys, malformed text, size and mapping limits fail closed',()=>{
 for(const x of [Uint8Array.of(0xff),bytes('moi=মই\nMOI=আমি'),bytes('moi=abc'),bytes('moi=মই\0'),bytes(' '.repeat(MAX_CUSTOM_SOURCE+1)),new Uint8Array(MAX_DICTIONARY_BYTES+1)])assert.throws(()=>decodeCustomDictionary(x));
});
test('empty snapshot and empty imported draft remain explicit and roundtrip Assamese ra and wa',()=>{
 assert.equal(serializeCustomLexicon(null),'');assert.equal(decodeCustomDictionary(bytes(' \r\n')),'');assert.equal(decodeCustomDictionary(bytes('r=ৰ\nw=ৱ')),'r=ৰ\nw=ৱ');
});
