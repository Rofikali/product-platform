import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../migration/scope/'+p,import.meta.url),'utf8'));
const l=read('imgengine-free-closure.json'),i=read('imgengine.json');
assert.equal(l.status,'partial-observed-closure-not-authorized');
assert.equal(l.source,i.name);assert.equal(l.commit,i.commit);assert.equal(l.tree,i.tree);
const entries=new Map(i.entries.map(e=>[e[0],e]));
const paths=new Map(l.records.map(r=>[r.path,r]));
assert.equal(paths.size,l.records.length);
assert.deepEqual([...paths.keys()].sort(),i.entries.filter(e=>!e[3].startsWith('excluded:')).map(e=>e[0]).sort());
assert.equal(l.records.filter(r=>r.classification==='candidate:web').length,104);
assert.equal(l.records.filter(r=>r.classification.startsWith('hold:')).length,75);
for(const r of l.records){
 assert.deepEqual(entries.get(r.path),[r.path,r.mode,r.blob,r.classification]);
 assert.ok(typeof r.decision==='string'&&r.decision.length>0);
 for(const p of r.observedDependencies??[])assert.ok(paths.has(p),'missing observed dependency '+p);
}
const routes=['/','/resize-image','/crop-image','/compress-image','/rotate-image','/convert-image','/photo-sheet','/signature-maker','/application-photo','/image-to-pdf','/about','/contact','/privacy','/terms','/support'];
assert.deepEqual(l.routes.map(r=>r.route),routes);
const root='imgengine-saas/frontend/';
assert.equal(l.routes[0].path,root+'free-static/pages/landing.vue');
for(const r of l.routes)assert.equal(paths.get(r.path)?.classification,'candidate:web');
assert.equal(paths.get(root+'pages/index.vue').decision,'replace-home');
assert.equal(paths.get(root+'utils/api-boundary-security.test.ts').decision,'preserve-original-reconcile');
for(const edge of l.boundaries){assert.ok(paths.has(edge.from));assert.ok(entries.has(edge.to));assert.equal(paths.get(edge.from).decision,edge.action);}
assert.equal(l.externalDependencies[0].version,'1.17.1');
assert.ok(l.remaining.length>0);
console.log('IMGENGINE Free metadata: 15 routes, 104 candidates, 75 held and observed edges verified; not import approval');
