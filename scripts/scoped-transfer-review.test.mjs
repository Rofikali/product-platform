import {test} from 'node:test';
import assert from 'node:assert/strict';
import {draftPlan} from './scoped-transfer-review.mjs';
import {validatePlan} from './scoped-transfer-lib.mjs';
const inv={name:'language-platform',commit:'a'.repeat(40),tree:'b'.repeat(40),entries:[
 ['public/a.js','100644','c'.repeat(40),'candidate:web'],
 ['research/x.js','100644','d'.repeat(40),'excluded:research'],
 ['infra/check.mjs','100644','e'.repeat(40),'hold:build-and-test-reconciliation'],
 ['infra/old.mjs','100644','f'.repeat(40),'hold:legacy-api-or-governance']]};
const metadata={inventories:[inv],review:{sources:[{name:inv.name,held:[{path:'infra/check.mjs',sha:'e'.repeat(40),action:'adapt-web-check'},{path:'infra/old.mjs',sha:'f'.repeat(40),action:'defer-legacy'}]}]},inventorySha256:'i',reviewSha256:'r'};
const draft=(...files)=>draftPlan({sources:[{name:inv.name,files}]},metadata);
test('draft binds exact metadata, never grants approval',()=>{
 const p=draft({path:'public/a.js'},{path:'infra/check.mjs',resolution:'review note pending'});
 assert.equal(p.status,'pending-not-authorized');assert.equal(p.sources[0].commit,inv.commit);
 assert.equal(p.sources[0].files[0].sha,'c'.repeat(40));
 assert.deepEqual(p.evidence,{scope:'',rights:'',security:'',dependencyClosure:''});
 assert.throws(()=>validatePlan(p,metadata.inventories,metadata.review,'i','r'));
});
test('reject excluded, unknown, duplicate and unresolved/deferred paths',()=>{
 for(const items of [[{path:'research/x.js'}],[{path:'unknown'}],[{path:'public/a.js'},{path:'public/a.js'}],[{path:'infra/check.mjs'}],[{path:'infra/old.mjs',resolution:'not a valid override'}]])assert.throws(()=>draft(...items));
});
