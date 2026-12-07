import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classify} from './scope-policy.mjs';
test('only reviewed web candidates',()=>{
 assert.equal(classify('imgengine','imgengine-saas/frontend/pages/resize-image.vue','100644'),'candidate:web');
 assert.equal(classify('imgengine','imgengine-saas/frontend/server/api/render.post.ts','100644'),'excluded:server-runtime');
 assert.equal(classify('imgengine','imgengine-saas/frontend/composables/useImgengineApi.ts','100644'),'hold:legacy-api-or-governance');
 assert.equal(classify('language-platform','public/app.js','100644'),'candidate:web');
 assert.equal(classify('language-platform','research/model.js','100644'),'excluded:research');
 assert.equal(classify('design-platform','web/utils/document-validation.ts','100644'),'hold:wasm-or-build-reconciliation');
 assert.equal(classify('design-platform','web/utils/document.ts','100644'),'candidate:web');
 assert.match(classify('design-platform','crates/core/src/lib.rs','100644'),/^excluded:/);
 assert.match(classify('design-platform','web/link','120000'),/^excluded:/);
 assert.match(classify('design-platform','web/.env','100644'),/^excluded:/);
});
