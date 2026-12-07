import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../migration/scope/'+p,import.meta.url),'utf8'));
const l=read('language-writing-closure.json'),i=read('language-platform.json');
assert.equal(l.status,'partial-observed-closure-not-authorized');
assert.equal(l.source,i.name);assert.equal(l.commit,i.commit);assert.equal(l.tree,i.tree);
const entries=new Map(i.entries.map(e=>[e[0],e]));
const paths=new Set(l.records.map(r=>r.path));
assert.equal(paths.size,l.records.length);
for(const r of l.records){
 assert.deepEqual(entries.get(r.path),[r.path,r.mode,r.blob,r.classification]);
 assert.ok(!r.classification.startsWith('excluded:'));
 assert.ok(r.dependencies.every(p=>paths.has(p)),'missing observed edge: '+r.path);
 if(r.role==='public-asset')assert.equal(r.decision,'retain-byte-exact');
}
const assets=l.records.filter(r=>r.role==='public-asset').map(r=>r.path).sort();
assert.deepEqual(assets,i.entries.filter(e=>e[0].startsWith('public/')&&e[3]==='candidate:web').map(e=>e[0]).sort());
assert.equal(assets.length,l.offline.registryCount);assert.equal(assets.length,18);
assert.equal(l.offline.shellPaths.length,15);
assert.ok(l.offline.shellPaths.every(p=>assets.includes(p)));
assert.ok(!l.offline.shellPaths.some(p=>['public/_headers','public/sw.js','public/shell-integrity.js'].includes(p)));
const tests=l.records.filter(r=>r.role==='test');
assert.equal(tests.length,18);
assert.equal(tests.reduce((sum,r)=>sum+r.observedTestCalls,0),86);
for(const e of l.excludedReferences){assert.equal(l.records.find(r=>r.path===e.from)?.decision,e.resolution);assert.ok(!paths.has(e.to));}
assert.ok(l.remaining.length>0);
console.log('Language writing candidate metadata, observed edges and explicit exclusions verified; no import approval');
