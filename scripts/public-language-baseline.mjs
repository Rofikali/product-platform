import assert from 'node:assert/strict';
import {readFileSync,lstatSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {gitBlobId} from './scoped-transfer-lib.mjs';
export const languageReceipt='migration/public-language-baseline.json';
export function verifyLanguageBaseline(root){
 const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
 const m=read(languageReceipt),c=read('migration/scope/language-writing-closure.json');
 assert.equal(m.schema,1);assert.equal(m.status,'owner-authorized-existing-public-language-baseline-not-release-approved');
 assert.equal(m.source,'Rofikali/language-platform');
 assert.equal(m.commit,'2f99f2bbbb708a2d116ca03bc0779addc294e037');assert.equal(m.tree,'d686e704e0537d3e7fdbe80c19d40777dab4ec31');
 assert.equal(c.commit,m.commit);assert.equal(c.tree,m.tree);
 assert.deepEqual(m.scan,{"run":48054469376,"job":147436267709,"head":"8b8275dfcdb3dfb66542010c642de30bc80f3c97","version":"8.24.2","files":48,"bytes":213796,"inventorySha256":"b6cd8a559a2584931a587b11292e93fcf74256a8d10e0a1ebbb9eb0141d9bd85"});
 const expected=c.records.filter(x=>x.role==='public-asset'||x.role==='rights-notice'||x.role==='test'&&x.decision==='retain'||x.role==='tooling'&&['retain','inspect-runtime'].includes(x.decision)).map(x=>({path:x.path,mode:x.mode,sha:x.blob})).sort((a,b)=>a.path<b.path?-1:1);
 assert.equal(expected.length,43);
 assert.deepEqual(m.records.map(({size,...r})=>r),expected);
 const app=join(root,'apps/language-platform'),found=[];
 function walk(dir,prefix=''){
  const st=lstatSync(dir);assert.ok(st.isDirectory()&&!st.isSymbolicLink());
  for(const name of readdirSync(dir)){
   const p=join(dir,name),rel=prefix+name,s=lstatSync(p);
   assert.ok(!s.isSymbolicLink());if(s.isDirectory())walk(p,rel+'/');else{assert.ok(s.isFile());found.push(rel);}
  }
 }
 walk(app);assert.deepEqual(found.sort(),expected.map(x=>x.path).sort());
 for(const rec of m.records){const p=join(app,rec.path),s=lstatSync(p);assert.ok(Number.isSafeInteger(rec.size)&&rec.size>=0&&rec.size<=1024*1024&&s.size===rec.size);assert.equal(gitBlobId(readFileSync(p)),rec.sha);assert.equal(Boolean(s.mode&0o111),rec.mode==='100755');}
 return m.records.map(r=>({path:'apps/language-platform/'+r.path,mode:r.mode,sha:r.sha}));
}
