import {test} from 'node:test';
import assert from 'node:assert/strict';
import {remediationSummary} from './advisory-remediation.mjs';
const report=(advisories={},counts={})=>JSON.stringify({metadata:{vulnerabilities:{low:0,moderate:0,high:0,critical:0,...counts}},advisories});
const record=(overrides={})=>({module_name:'@example/pkg',severity:'high',github_advisory_id:'GHSA-abcd-efgh-ijkl',vulnerable_versions:'<1.2.3',patched_versions:'>=1.2.3',overview:'never log raw text',findings:[{paths:['private/path']}],...overrides});
test('sanitized high and moderate advisory details, deduplicated package count',()=>{
 const r=remediationSummary(report({'1':record(),'2':record({severity:'moderate'})},{high:1,moderate:1}),1);
 assert.equal(r.blocked,true);assert.equal(r.advisoryRecords,2);assert.equal(r.affectedPackages,1);
 assert.deepEqual(r.records[0],{id:'1',ghsa:'GHSA-abcd-efgh-ijkl',package:'@example/pkg',severity:'high',affected:'<1.2.3',patched:'>=1.2.3'});
 assert.doesNotMatch(JSON.stringify(r),/private\/path|never log/);
});
test('clean, low severity and missing fix evidence',()=>{
 assert.equal(remediationSummary(report(),0).blocked,false);
 const r=remediationSummary(report({'3':record({severity:'low',patched_versions:'https://bad.invalid/token'})},{low:1}),1);
 assert.equal(r.blocked,false);assert.equal(r.records[0].patched,null);
});
test('reject malformed identities, severity, and missing positive details',()=>{
 for(const a of [{},{bad:record()},{'1':record({module_name:'../../bad'})},{'1':record({severity:'unknown'})}])assert.throws(()=>remediationSummary(report(a,{high:1}),1));
 assert.throws(()=>remediationSummary(report({'1':record()}),0));
 assert.throws(()=>remediationSummary('invalid',1));
});
test('preserve metadata counts separately from advisory record counts',()=>{
 const r=remediationSummary(report({'1':record()},{high:2}),1);
 assert.equal(r.counts.high,2);assert.equal(r.detailCounts.high,1);assert.equal(r.blocked,true);
});
