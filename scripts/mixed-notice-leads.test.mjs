import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyMixedNoticeLeads} from './mixed-notice-leads.mjs';
test('exact mixed notice lead binding rejects drift and does not claim clearance',()=>{
 const lead={name:'synthetic',version:'1.0.0',license:'MIT',status:'upstream-notice-required'};
 const ledger={schema:1,status:'review-leads-not-redistribution-clearance',lockSha256:'a'.repeat(64),packages:2,conventional:1,leads:[lead]};
 const items=[{name:'other',notices:[{}]},{...lead,notices:[]}];
 assert.deepEqual(verifyMixedNoticeLeads(items,ledger.lockSha256,ledger),[lead]);
 assert.throws(()=>verifyMixedNoticeLeads(items,'b'.repeat(64),ledger));
 assert.throws(()=>verifyMixedNoticeLeads([items[0],{...items[1],version:'2.0.0'}],ledger.lockSha256,ledger));
 assert.throws(()=>verifyMixedNoticeLeads(items,ledger.lockSha256,{...ledger,status:'approved'}));
});
