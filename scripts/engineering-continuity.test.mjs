import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyRecord,verifyChanges} from './engineering-continuity.mjs';
const record=()=>({id:'test-record',date:'2026-12-08',status:'blocked',scope:'scope',baseline:'revision',objective:'objective',changes:['work'],decisions:[{decision:'choice',reason:'reason'}],verification:[{status:'not-run',claim:'test',evidence:'blocked'}],risks:['risk'],rollback:'revert',next:[{task:'task',status:'blocked',owner:'owner',acceptance:'condition'}]});
test('valid blocked record and explicit verified evidence',()=>{
 const r=record();assert.equal(verifyRecord('test-record.json',r),'test-record');
 r.status='verified';assert.throws(()=>verifyRecord('test-record.json',r));r.verification[0].status='passed';verifyRecord('test-record.json',r);
});
test('reject missing fields, invalid date, ID and statuses',()=>{
 for(const mutate of [r=>delete r.rollback,r=>r.date='2026-02-30',r=>r.id='../x',r=>r.next[0].status='maybe',r=>r.verification[0].evidence='']){const r=record();mutate(r);assert.throws(()=>verifyRecord('test-record.json',r));}
});
test('implementation additions, deletions and unknown paths require root updates and new record',()=>{
 const docs=['AGENTS.md','README.md','skills.md','next.md'],path='docs/engineering/handoff/test-record.json';
 for(const p of ['packages/ui/a.ts','.github/workflows/a.yml','unknown','docs/config.json']){
  assert.throws(()=>verifyChanges([p],[]));
  assert.throws(()=>verifyChanges([p,...docs,path],[]));
  verifyChanges([p,...docs,path],[path]);
 }
 verifyChanges(['README.md','docs/architecture/typo.md'],[]);
});
