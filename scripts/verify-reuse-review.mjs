import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../migration/scope/'+p,import.meta.url),'utf8'));
const ledger=read('reuse-review.json'),sources=read('summary.json').sources;
assert.equal(ledger.status,'inspection-only-not-approved');
const seen=new Set();
for(const e of ledger.entries){
 const pin=sources.find(s=>s.name===e.source);
 assert.ok(pin);
 assert.equal(e.commit,pin.commit);assert.equal(e.tree,pin.tree);
 const inv=read(e.source+'.json'),actual=inv.entries.find(x=>x[0]===e.path);
 assert.deepEqual(actual,[e.path,e.mode,e.blob,e.classification]);
 assert.ok(!e.classification.startsWith('excluded:'));
 assert.ok(['reuse','preserve-tests','reconcile-tests','reconcile-wasm'].includes(e.decision));
 assert.ok(!seen.has(e.source+':'+e.path));seen.add(e.source+':'+e.path);
 assert.ok(e.observation.length>0);
}
assert.equal(new Set(ledger.entries.map(e=>e.source)).size,3);
assert.equal(ledger.entries.length,18);
console.log('18 reuse decisions match exact source metadata; not import approval');
