import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, lstatSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export function gitBlobId(bytes) {
  return createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
}
export function safePath(p) {
  assert.equal(typeof p,'string');
  assert.ok(p && !p.startsWith('/') && !/[\x00-\x1f\x7f\\:]/.test(p), 'unsafe path');
  assert.ok(p.split('/').every(x=>x && x!=='.' && x!=='..' && !['.git','.gitleaksignore','.gitleaks.toml'].includes(x.toLowerCase())&&!/[. ]$/.test(x)&&!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(x)), 'unsafe path segment');
  return p;
}
export function destination(name,path) {
  safePath(path);
  assert.ok(!/(^|\/)(Cargo\.(toml|lock)|rust-toolchain(\.toml)?|CMakeLists\.txt|Makefile|\.env(?:\.|$)|\.github|Dockerfile(?:\.|$))($|\/)|\.(rs|c|cc|cpp|h|hpp|a|so|py|pyc|pem|key|p12|pfx)$/i.test(path),'excluded file');
  if(name==='imgengine'){
    const prefix='imgengine-saas/frontend/';
    assert.ok(path.startsWith(prefix),'outside Free frontend');
    const p=path.slice(prefix.length);
    assert.ok(!p.startsWith('server/'),'server runtime excluded');
    return safePath('imgengine-free/'+p);
  }
  if(name==='language-platform'){
    assert.ok(/^(public\/|infra\/|tests\/|SOURCE-LICENSE\.md$|package\.json$|pnpm-lock\.yaml$)/.test(path),'outside writing scope');
    assert.ok(!/^research\//.test(path));
    return safePath('language-platform/'+path);
  }
  if(name==='design-platform'){
    assert.ok(/^(web\/|fixtures\/)/.test(path),'outside Design web scope');
    return safePath('design-platform/'+path);
  }
  throw Error('unknown source');
}
export function validatePlan(plan, inventories, review, inventoryDigest, reviewDigest) {
  assert.equal(plan.status,'reviewed-for-local-transfer');
  assert.equal(plan.inventorySha256,inventoryDigest);
  assert.equal(plan.reviewSha256,reviewDigest);
  for(const key of ['scope','rights','security','dependencyClosure']){
    assert.ok(typeof plan.evidence?.[key]==='string' && plan.evidence[key].trim().length>=8,'missing review evidence: '+key);
  }
  return selectRecords(plan.sources,inventories,review);
}
// Structural selection only; not approval or authorization.
export function selectRecords(sources,inventories,review) {
  assert.ok(Array.isArray(sources)&&sources.length>0);
  const selected=[], names=new Set(), paths=new Set();
  for(const source of sources){
    assert.ok(!names.has(source.name),'duplicate source');names.add(source.name);
    const inventory=inventories.find(x=>x.name===source.name);
    assert.ok(inventory,'unknown inventory');
    assert.equal(source.commit,inventory.commit);assert.equal(source.tree,inventory.tree);
    const dispositions=review.sources.find(x=>x.name===source.name)?.held??[];
    assert.ok(Array.isArray(source.files)&&source.files.length>0);
    for(const item of source.files){
      const entry=inventory.entries.find(x=>x[0]===item.path);
      assert.ok(entry,'unknown source file');
      const [path,mode,sha,state]=entry;
      assert.ok(['100644','100755'].includes(mode),'nonregular file');
      assert.equal(item.sha,sha);assert.equal(item.mode,mode);
      assert.ok(!state.startsWith('excluded:'),'excluded source');
      if(state.startsWith('hold:')){
        const decision=dispositions.find(x=>x.path===path);
        assert.ok(decision&&decision.sha===sha,'missing disposition');
        assert.ok(!/^(defer-|preserve-original-evidence)/.test(decision.action),'deferred evidence or source');
        assert.ok(typeof item.resolution==='string'&&item.resolution.trim().length>=8,'held file needs reviewed resolution');
      }else assert.equal(state,'candidate:web');
      const dest=destination(source.name,path);
      assert.ok(!paths.has(dest.toLowerCase()),'duplicate/case collision');paths.add(dest.toLowerCase());
      selected.push({source:source.name,commit:source.commit,tree:source.tree,path,mode,sha,dest});
    }
  }
  for(const p of paths){
    const parts=p.split('/');
    for(let i=1;i<parts.length;i++)assert.ok(!paths.has(parts.slice(0,i).join('/')),'file/directory collision');
  }
  return selected.sort((a,b)=>a.dest<b.dest?-1:a.dest>b.dest?1:0);
}
export function verifyBytes(bytes, expected) {
  assert.ok(bytes.length<=25*1024*1024,'oversized selected blob');
  assert.ok(!bytes.subarray(0,80).toString().startsWith('version https://git-lfs.github.com/spec/v1'),'LFS pointer excluded');
  assert.equal(gitBlobId(bytes),expected.sha,'source Git blob mismatch');
  return {size:bytes.length,sha256:digest(bytes)};
}
export function verifySnapshot(root, records) {
  assert.ok(lstatSync(root).isDirectory()&&!lstatSync(root).isSymbolicLink(),'invalid snapshot root');
  const found=[];
  function walk(dir,base=''){
    for(const name of readdirSync(dir)){
      const rel=base?base+'/'+name:name;
      safePath(rel);
      const full=join(dir,name),stat=lstatSync(full);
      assert.ok(!stat.isSymbolicLink(),'symlink forbidden');
      if(stat.isDirectory())walk(full,rel);
      else{assert.ok(stat.isFile(),'nonregular file');found.push(rel);}
    }
  }
  walk(root);
  const expected=records.map(x=>safePath(x.dest)).sort();
  assert.deepEqual(found.sort(),expected,'unexpected or missing snapshot paths');
  for(const r of records){
    const p=join(root,r.dest);
    const bytes=readFileSync(p);
    const info=verifyBytes(bytes,r);
    assert.equal(info.sha256,r.sha256);assert.equal(info.size,r.size);
    assert.equal(Boolean(lstatSync(p).mode&0o111),r.mode==='100755','mode mismatch');
  }
}
