import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyNoticeGapBinding} from './notice-gap-binding.mjs';
const gap={name:'pkg',version:'1.0.0',notices:[],readmeLeads:[{path:'README.md',sha256:'r'}]};
const fixture=()=>({binding:{status:'gap-evidence-rebound-not-clearance',previous:{sourceRun:1,lockSha256:'old',inventorySha256:'old-inv'},current:{lockSha256:'new',inventorySha256:'new-inv',identities:1,conventional:0},missingConventionalNotices:[structuredClone(gap)]},upstream:{status:'review-leads-not-clearance',sourceRun:1,candidateLockSha256:'old',inventorySha256:'old-inv',records:[{name:'pkg',version:'1.0.0',installedReadmeSha256:'r'}]},report:{status:'installed-notice-review-not-clearance',lockSha256:'new',records:[structuredClone(gap)],missingConventionalNotices:[structuredClone(gap)]}});
const check=x=>verifyNoticeGapBinding(x.binding,x.upstream,x.report,'new-inv');
test('rebind exact old review and new inventory without clearance',()=>assert.equal(check(fixture()).matchedGaps,1));
test('reject stale lock, inventory, changed gaps, upstream coverage and README mismatch',()=>{
 for(const mutate of [x=>x.report.lockSha256='wrong',x=>x.binding.current.inventorySha256='wrong',x=>x.report.missingConventionalNotices[0].version='2.0.0',x=>x.upstream.records[0].name='wrong',x=>x.upstream.records[0].installedReadmeSha256='wrong',x=>x.binding.previous.sourceRun=2]){
  const x=fixture();mutate(x);assert.throws(()=>check(x));
 }
});
