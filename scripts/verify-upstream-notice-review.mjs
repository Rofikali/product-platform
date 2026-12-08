import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {gitBlobId,digest} from './scoped-transfer-lib.mjs';
const ledger=JSON.parse(readFileSync(new URL('../engineering/dependencies/upstream-notice-review.json',import.meta.url)));
assert.equal(ledger.status,'review-leads-not-clearance');
assert.equal(ledger.records.length,9);
assert.equal(new Set(ledger.records.map(x=>x.name+'@'+x.version)).size,9);
assert.match(ledger.candidateLockSha256,/^[a-f0-9]{64}$/);
function fetch(r,entry){
 assert.match(r.repo,/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
 assert.match(r.commit,/^[a-f0-9]{40}$/);
 assert.ok(entry.path.split('/').every(x=>x!=='.'&&x!=='..'&&x.length&&/^[A-Za-z0-9@._-]+$/.test(x)));
 const url='https://raw.githubusercontent.com/'+r.repo+'/'+r.commit+'/'+entry.path;
 const res=spawnSync('curl',['--fail','--silent','--show-error','--max-time','30','--proto','=https',url],{timeout:35000,maxBuffer:1024*1024});
 assert.equal(res.status,0,'upstream evidence unavailable: '+r.name);
 assert.equal(gitBlobId(res.stdout),entry.blob,'upstream blob mismatch: '+r.name);
 return res.stdout;
}
const counts={};
for(const r of ledger.records){
 const m=JSON.parse(fetch(r,r.manifest));
 assert.equal(m.name,r.manifest.name);
 assert.equal(m.version,r.version);
 assert.ok(['MIT','MIT OR Apache-2.0'].includes(m.license));
 assert.ok(['exact-version-license-lead','family-version-license-lead','incomplete-license-text'].includes(r.status));
 if(r.status==='exact-version-license-lead')assert.equal(m.name,r.name);
 if(r.status==='family-version-license-lead')assert.notEqual(m.name,r.name);
 const evidence=r.notices.map(x=>{const bytes=fetch(r,x);
 if(x.path==='README.md'&&r.installedReadmeSha256)assert.equal(digest(bytes),r.installedReadmeSha256,'installed README mismatch');
 return {path:x.path,sha256:digest(bytes)};});
 if(r.status!=='incomplete-license-text')assert.ok(evidence.length);
 counts[r.status]=(counts[r.status]??0)+1;
 console.log('UPSTREAM_NOTICE '+JSON.stringify({name:r.name,version:r.version,status:r.status,evidence}));
}
assert.deepEqual(counts,{'exact-version-license-lead':5,'family-version-license-lead':2,'incomplete-license-text':2});
console.log('UPSTREAM_SUMMARY '+JSON.stringify(counts)+'; no redistribution clearance');
