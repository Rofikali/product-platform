import assert from 'node:assert/strict';
export function verifyNoticeGapBinding(binding,upstream,report,inventorySha256){
 assert.equal(binding.status,'gap-evidence-rebound-not-clearance');
 assert.equal(upstream.status,'review-leads-not-clearance');
 assert.equal(binding.previous.lockSha256,upstream.candidateLockSha256);
 assert.equal(binding.previous.inventorySha256,upstream.inventorySha256);
 assert.equal(binding.previous.sourceRun,upstream.sourceRun);
 assert.equal(report.status,'installed-notice-review-not-clearance');
 assert.equal(report.lockSha256,binding.current.lockSha256,'candidate lock changed: review notice evidence');
 assert.equal(inventorySha256,binding.current.inventorySha256,'installed notice inventory changed: review notice evidence');
 assert.equal(report.records.length,binding.current.identities);
 assert.equal(report.records.filter(r=>r.notices.length>0).length,binding.current.conventional);
 assert.deepEqual(report.missingConventionalNotices,binding.missingConventionalNotices,'notice gaps changed: review evidence');
 const key=r=>r.name+'@'+r.version;
 const ids=report.missingConventionalNotices.map(key).sort();
 assert.equal(ids.length,new Set(ids).size);
 assert.deepEqual(ids,upstream.records.map(key).sort(),'upstream review coverage mismatch');
 for(const r of upstream.records){
  if(r.installedReadmeSha256){
   const gap=report.missingConventionalNotices.find(x=>key(x)===key(r));
   assert.ok(gap.readmeLeads.some(x=>x.path==='README.md'&&x.sha256===r.installedReadmeSha256),'README evidence mismatch');
  }
 }
 return {lockSha256:report.lockSha256,inventorySha256,matchedGaps:ids.length,status:'gap-evidence-rebound-not-clearance'};
}
