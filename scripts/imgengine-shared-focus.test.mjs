import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {transformImgengineFocus} from './imgengine-shared-focus.mjs';
test('canonical IMGENGINE applies only the explicit shared dark focus adaptation',()=>{
 const original=readFileSync(new URL('../migration/original-workspace/apps/imgengine-free/app.vue',import.meta.url),'utf8');
 assert.equal(gitBlobId(Buffer.from(original)),'42ade704e152c14d9ef02ad8523380ec15851f33');
 const expected=transformImgengineFocus(original);
 assert.equal(readFileSync(new URL('../apps/imgengine-free/app.vue',import.meta.url),'utf8'),expected);
 const replacements=[["<div>\n    <FreeSiteHeader","<div class=\"pp-ui\" data-theme=\"dark\">\n    <FreeSiteHeader"],["<style>\n:root","<style>\n@import \"../../packages/design-system/tokens.css\";\n:root"],["outline: 3px solid var(--img-color-link-focus); outline-offset: 3px;","outline: 3px solid var(--pp-focus, var(--img-color-link-focus)); outline-offset: 3px;"],["min-height: 2.75rem; padding: .65rem 1rem;","min-height: var(--pp-control-min, 2.75rem); padding: .65rem 1rem;"]];
 let restored=expected;for(const [before,after] of replacements)restored=restored.replace(after,before);
 assert.equal(restored,original);assert.throws(()=>transformImgengineFocus(expected));assert.throws(()=>transformImgengineFocus(original.replace('<style>','<style scoped>')));
});
