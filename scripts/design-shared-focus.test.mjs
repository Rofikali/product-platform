import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transformDesignFocus} from './design-shared-focus.mjs';
import {gitBlobId} from './scoped-transfer-lib.mjs';
test('actual Design page overlay uses existing shared token and preserves other bytes',()=>{
 const source=readFileSync(new URL('../migration/original-workspace/apps/design-platform/web/pages/index.vue',import.meta.url),'utf8');
 assert.equal(gitBlobId(Buffer.from(source)),'e2e22cbd702630118f147e72f2b7ed9437bec521');
 const updated=transformDesignFocus(source);
 assert.equal(readFileSync(new URL('../apps/design-platform/web/pages/index.vue',import.meta.url),'utf8'),updated);
 assert.equal(gitBlobId(Buffer.from(updated)),'fd7151ed3d19539ff0b8b8ecee1076c0781f7967');
 assert.match(updated,/<main class="app-shell pp-ui" data-theme="light">/);
 assert.match(updated,/@import "@product-platform\/design-system\/tokens.css";/);
 assert.match(updated,/outline: 3px solid var\(--pp-focus, #0b57d0\)/);
 assert.equal(updated.replace('<main class="app-shell pp-ui" data-theme="light">','<main class="app-shell">').replace('@import "@product-platform/design-system/tokens.css";\n','').replace('var(--pp-focus, #0b57d0)','#0b57d0').replace(".move-grid button { min-height: var(--pp-control-min, 2.75rem);",".move-grid button { min-height: 34px;"),source);
 assert.throws(()=>transformDesignFocus(updated));assert.throws(()=>transformDesignFocus(source.replace('<style>','<style scoped>')));
});
