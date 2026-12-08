import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {inspectNoticePackage,githubLead} from './dependency-notice-review.mjs';
const p={name:'example',version:'1.0.0',license:'MIT'};
test('hash actual notice, alternative and README leads without declaring clearance',()=>{
 const dir=mkdtempSync(join(tmpdir(),'notice-'));
 try{
  assert.equal(inspectNoticePackage(dir,p).status,'upstream-notice-required');
  writeFileSync(join(dir,'README.md'),'# Example\n## License\nMIT');
  mkdirSync(join(dir,'LICENSES'));writeFileSync(join(dir,'LICENSES','MIT.txt'),'synthetic notice');
  symlinkSync(join(dir,'README.md'),join(dir,'LICENSE'));
  const lead=inspectNoticePackage(dir,p);assert.equal(lead.notices.length,0);assert.equal(lead.alternatives.length,1);assert.equal(lead.readmeLeads.length,1);
  assert.match(lead.alternatives[0].sha256,/^[a-f0-9]{64}$/);
  writeFileSync(join(dir,'COPYING'),'synthetic notice');
  assert.equal(inspectNoticePackage(dir,p).status,'conventional-notice-present-review-required');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('registry lead validates exact identity and restricts repository URL',()=>{
 assert.equal(githubLead({name:'different',version:p.version},p).status,'registry-identity-mismatch');
 const m={...p,repository:{url:'git+https://github.com/example/example.git'},gitHead:'a'.repeat(40)};
 assert.deepEqual(githubLead(m,p),{status:'registry-metadata-lead-only',registryLicense:'MIT',repository:'https://github.com/example/example',gitHead:'a'.repeat(40)});
 assert.equal(githubLead({...m,repository:'https://example.invalid/private'},p).repository,null);
});
