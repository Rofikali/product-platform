import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyReview} from './public-language-review.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=()=>read('migration/public-language-review.json');
const inventory=read('migration/scope/language-platform.json'),closure=read('migration/scope/language-writing-closure.json');
test('exact 18 assets and source license produce a non-authorizing selection',()=>{
 const m=manifest(),s=verifyReview(m,inventory,closure);
 assert.equal(s.sources.length,1);assert.equal(s.sources[0].files.length,19);
 assert.equal(m.files.reduce((n,f)=>n+f.size,0),88263);
 assert.equal(Object.hasOwn(s,'approval'),false);
});
test('deny drift, changed file identity, missing or extra path, nonregular mode, and invented clearance',()=>{
 for(const mutate of [
  m=>m.commit='a'.repeat(40),m=>m.tree='b'.repeat(40),m=>m.files[0].sha='c'.repeat(40),
  m=>m.files.pop(),m=>m.files.push({...m.files[0]}),m=>m.files[0].mode='120000',
  m=>m.files[0].path='public/../secret',m=>m.files[0].size=0,
  m=>m.gates.selectedContentScanner='passed',m=>m.paidServicesAuthorized=true,
  m=>m.productionDeploymentAuthorized=true,m=>m.sourceHistoryAuthorized=true
 ]){const m=manifest();mutate(m);assert.throws(()=>verifyReview(m,inventory,closure));}
});
