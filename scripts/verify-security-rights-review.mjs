import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../migration/scope/'+p,import.meta.url),'utf8'));
const l=read('security-rights-review.json'),s=read('summary.json').sources;
assert.equal(l.status,'evidence-only-not-authorized');
assert.deepEqual(l.sources.map(x=>x.name).sort(),s.map(x=>x.name).sort());
for(const source of l.sources){
 const inv=read(source.name+'.json'),pin=s.find(x=>x.name===source.name);
 assert.equal(source.commit,pin.commit);assert.equal(source.tree,pin.tree);
 assert.equal(source.rights,'pending-exact-scope-review');assert.equal(source.security,'pending-current-scoped-scan');
 const seen=new Set();
 for(const r of source.records){
  const actual=inv.entries.find(x=>x[0]===r.path);
  assert.ok(actual);assert.deepEqual(actual.slice(0,3),[r.path,r.mode,r.blob]);
  assert.ok(!seen.has(r.path));seen.add(r.path);assert.ok(r.observation);
 }
}
assert.equal(l.sources.reduce((n,s)=>n+s.records.length,0),19);
assert.equal(l.historicalScan.potentialFindings,4);assert.equal(l.historicalScan.classification,'unresolved');
assert.equal(l.historicalScan.currentScopedScan,'not-run');
assert.equal(l.historicalException.status,'expired-not-inherited');
assert.deepEqual(l.gates,{scope:'pending',rights:'pending',security:'pending',dependencyClosure:'pending'});
assert.deepEqual(l.policy,{development:'block-high-critical',publication:'block-moderate-high-critical',auditError:'block',exceptions:'none-inherited'});
console.log('19 pinned evidence references verified; all transfer gates remain pending');
