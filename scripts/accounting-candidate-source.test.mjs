import test from 'node:test';
import assert from 'node:assert/strict';
import {readAccountingCandidate,candidatePaths,verifyAccountingPaths,splitAccountingIndex,scanAccountingCandidate} from './accounting-candidate-source.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
test('actual candidate source exact paths and old path partition',()=>{
 const rows=readAccountingCandidate();assert.deepEqual(rows.map(r=>r.path),candidatePaths);
 const old='100644 '+'a'.repeat(40)+' 0\tapps/imgengine-free/pages/index.vue';
 const raw=rows.map(r=>'100644 '+r.sha+' 0\t'+r.path).join('\0')+'\0'+old+'\0';
 const p=splitAccountingIndex(raw);assert.equal(p.legacy,old+'\0');assert.equal(p.candidate.length,candidatePaths.length);
 for(const bad of [[...candidatePaths,'apps/accounting-platform/server/api.ts'],candidatePaths.slice(1),[...candidatePaths,candidatePaths[0]]])assert.throws(()=>verifyAccountingPaths(bad));
});
test('candidate scanner stages exact source and fails on scan or tamper',()=>{
 const r=scanAccountingCandidate(undefined,{verify:()=>{},scan:(_work,stage)=>assert.ok(readFileSync(join(stage,candidatePaths[0])).length>0)});
 assert.equal(r.files,candidatePaths.length);assert.equal(r.publicationAuthorized,false);
 assert.throws(()=>scanAccountingCandidate(undefined,{verify:()=>{},scan:()=>{throw Error('FINDING')}}),/FINDING/);
 assert.throws(()=>scanAccountingCandidate(undefined,{verify:()=>{},scan:(_work,stage)=>writeFileSync(join(stage,candidatePaths[0]),'tamper')}));
});
