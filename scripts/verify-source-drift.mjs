import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {classify} from './scope-policy.mjs';
const sha=/^[0-9a-f]{40}$/;
export function compareTrees(name,inventory,oldTree,newTree,newCommit){
 assert.equal(inventory.name,name);
 assert.equal(oldTree.sha,inventory.tree);
 assert.equal(newTree.sha,newCommit.tree.sha);
 assert.match(newCommit.sha,sha);
 function entries(t){
  assert.equal(t.truncated,false);
  assert.ok(Array.isArray(t.tree)&&t.tree.length<=20000);
  const rows=new Map();
  for(const e of t.tree){
   if(e.type==='tree')continue;
   assert.ok(typeof e.path==='string'&&e.path.length<=1024&&!/[\x00-\x1f\\]/.test(e.path)&&!e.path.split('/').some(x=>!x||x==='.'||x==='..'));
   assert.match(e.sha,sha);
   assert.ok(['100644','100755','120000','160000'].includes(e.mode));
   assert.ok(!rows.has(e.path));
   rows.set(e.path,[e.path,e.mode,e.sha,classify(name,e.path,e.mode)]);
  }
  return rows;
 }
 const before=entries(oldTree),after=entries(newTree);
 const sorted=m=>[...m.values()].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
 assert.deepEqual(sorted(before),inventory.entries,'old tree does not match committed inventory');
 const changed=[];
 for(const path of [...new Set([...before.keys(),...after.keys()])].sort()){
  const old=before.get(path)??null,next=after.get(path)??null;
  if(JSON.stringify(old)!==JSON.stringify(next))changed.push({path,old,next});
 }
 return {status:'metadata-drift-review-not-approved',name,previousCommit:inventory.commit,previousTree:inventory.tree,commit:newCommit.sha,tree:newTree.sha,previousTotal:before.size,total:after.size,changed};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [name,oldPath,newPath,commitPath,expectedCommit]=process.argv.slice(2);
 assert.equal(process.argv.length,7);assert.equal(name,'design-platform');
 const read=p=>JSON.parse(readFileSync(p,'utf8'));
 const inventory=read(new URL('../migration/scope/'+name+'.json',import.meta.url));
 const commit=read(commitPath);assert.equal(commit.sha,expectedCommit);
 const result=compareTrees(name,inventory,read(oldPath),read(newPath),commit);
 assert.ok(result.changed.length>0,'expected observed drift');
 console.log('SOURCE_DRIFT '+JSON.stringify(result));
}
