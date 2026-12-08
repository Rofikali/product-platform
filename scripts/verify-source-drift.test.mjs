import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareTrees} from './verify-source-drift.mjs';
const name='design-platform',sha=c=>c.repeat(40);
const e=(path,hash,mode='100644')=>({path,sha:sha(hash),mode,type:'blob'});
const old={sha:sha('a'),truncated:false,tree:[e('web/package.json','b'),e('web/remove.ts','c')]};
const inventory={name,tree:old.sha,commit:sha('d'),entries:[['web/package.json','100644',sha('b'),'hold:wasm-or-build-reconciliation'],['web/remove.ts','100644',sha('c'),'candidate:web']]};
const commit={sha:sha('e'),tree:{sha:sha('f')}};
const next={sha:sha('f'),truncated:false,tree:[e('web/package.json','1'),e('web/new.ts','2','100755')]};
test('exact old inventory and changed, added, removed entries',()=>{
 const r=compareTrees(name,inventory,old,next,commit);
 assert.equal(r.changed.length,3);assert.equal(r.changed[0].old,null);assert.equal(r.changed[0].next[1],'100755');
 assert.equal(r.changed[1].old[2],sha('b'));assert.equal(r.changed[2].next,null);
});
test('reject truncated, mismatched and duplicate trees',()=>{
 for(const tree of [{...next,truncated:true},{...next,sha:sha('9')},{...next,tree:[...next.tree,next.tree[0]]}])assert.throws(()=>compareTrees(name,inventory,old,tree,commit));
 assert.throws(()=>compareTrees(name,{...inventory,entries:[]},old,next,commit));
});
