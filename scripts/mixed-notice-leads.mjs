import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const defaultLedger=()=>JSON.parse(readFileSync(new URL('../migration/mixed-lock-verified/notice-leads.json',import.meta.url)));
export function verifyMixedNoticeLeads(notices,lockSha256,ledger=defaultLedger()){
 assert.equal(ledger.schema,1);assert.equal(ledger.status,'review-leads-not-redistribution-clearance');
 assert.equal(lockSha256,ledger.lockSha256);assert.equal(notices.length,ledger.packages);
 const conventional=notices.filter(n=>n.notices.length);
 assert.equal(conventional.length,ledger.conventional);
 const leads=notices.filter(n=>!n.notices.length).map(({name,version,license,status})=>({name,version,license,status}));
 assert.deepEqual(leads,ledger.leads,'notice inventory lead drift requires explicit review');
 console.log('UNIFIED_NOTICE_LEADS_BOUND '+JSON.stringify({packages:notices.length,conventional:conventional.length,leads:leads.length,status:ledger.status}));
 return leads;
}
