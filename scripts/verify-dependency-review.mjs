import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL('../migration/scope/'+name+'.json',import.meta.url),'utf8'));
const review=read('dependency-review');
assert.equal(review.status,'provisional-review-not-authorized');
const allowed=new Set(['adapt-build-config','adapt-static-config','adapt-web-check','defer-legacy','defer-research','preserve-original-evidence','rebind-release-contract','replace-wasm-boundary','retain-review-web-check']);
const counts={};
assert.deepEqual(review.sources.map(x=>x.name),['imgengine','language-platform','design-platform']);
for(const s of review.sources){
 const inventory=read(s.name);
 assert.equal(s.commit,inventory.commit);assert.equal(s.tree,inventory.tree);
 const held=inventory.entries.filter(x=>x[3].startsWith('hold:'));
 assert.deepEqual(s.held.map(x=>[x.path,x.sha]),held.map(x=>[x[0],x[2]]));
 for(const item of s.held){assert.ok(allowed.has(item.action));counts[item.action]=(counts[item.action]??0)+1;}
}
assert.deepEqual(counts,review.counts);
assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),219);
for(const edge of review.observedEdges){
 const inventory=read(edge.source);
 assert.ok(inventory.entries.some(x=>x[0]===edge.from));
 if(edge.kind==='generated-untracked'){
  assert.ok(!inventory.entries.some(x=>x[0]===edge.to));
  assert.equal(edge.action,'replace-verified-boundary');
 }else assert.ok(inventory.entries.some(x=>x[0]===edge.to));
 assert.ok(edge.action);
}
console.log(JSON.stringify({held:219,observedEdges:review.observedEdges.length,counts,status:review.status}));
