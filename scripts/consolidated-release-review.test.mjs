import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkBundleReport} from './consolidated-release-review.mjs';
import {parseViteJson} from './bundled-notice-evidence.mjs';
import {digest} from './scoped-transfer-lib.mjs';
test('reparse actual emitted report bytes and reject evidence mismatches',()=>{
 const bytes=Buffer.from(JSON.stringify([{name:'synthetic',version:'1.0.0',identifier:'MIT',text:'Synthetic text'}]));
 const staticSha='a'.repeat(64),record={reportPath:'_nuxt/third-party-licenses.json',reportSha256:digest(bytes),staticSha256:staticSha,reportedIdentities:1,reportedNoticeGaps:0,rows:parseViteJson(bytes).map(r=>({...r,installedLicense:'MIT',installedConventionalNotice:true,reviewStatus:'text-present-review-required'}))};
 assert.deepEqual(checkBundleReport('design-platform',record,bytes,staticSha),{reportedIdentities:1,reportedNoticeGaps:0,reportSha256:digest(bytes)});
 for(const bad of [{...record,reportSha256:'changed'},{...record,staticSha256:'changed'},{...record,reportedNoticeGaps:1},{...record,rows:[{...record.rows[0],noticeTextSha256:'changed'}]},{...record,rows:[{...record.rows[0],reviewStatus:'approved'}]}])assert.throws(()=>checkBundleReport('design-platform',bad,bytes,staticSha));
});
