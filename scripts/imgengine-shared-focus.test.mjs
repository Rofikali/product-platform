import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {readReferenceFile} from './current-app-source.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {transformImgengineFocus,transformImgengineHostNotice} from './imgengine-shared-focus.mjs';
test('canonical IMGENGINE applies only the explicit shared dark focus adaptation',()=>{
 const original=readFileSync(new URL('../migration/original-workspace/apps/imgengine-free/app.vue',import.meta.url),'utf8');
 assert.equal(gitBlobId(Buffer.from(original)),'42ade704e152c14d9ef02ad8523380ec15851f33');
 const expected=transformImgengineFocus(original);
 assert.equal(readReferenceFile(root,'apps/imgengine-free/app.vue').toString('utf8'),expected);
 const replacements=[["<div>\n    <FreeSiteHeader","<div class=\"pp-ui\" data-theme=\"dark\">\n    <FreeSiteHeader"],["<style>\n:root","<style>\n@import \"../../packages/design-system/tokens.css\";\n:root"],["outline: 3px solid var(--img-color-link-focus); outline-offset: 3px;","outline: 3px solid var(--pp-focus, var(--img-color-link-focus)); outline-offset: 3px;"],["min-height: 2.75rem; padding: .65rem 1rem;","min-height: var(--pp-control-min, 2.75rem); padding: .65rem 1rem;"]];
 let restored=expected;for(const [before,after] of replacements)restored=restored.replace(after,before);
 assert.equal(restored,original);assert.throws(()=>transformImgengineFocus(expected));assert.throws(()=>transformImgengineFocus(original.replace('<style>','<style scoped>')));
});

test('canonical hosting notice matches exact reviewed original upstream correction',()=>{
 const old=readFileSync(new URL('../migration/original-workspace/apps/imgengine-free/free-static/pages/privacy.vue',import.meta.url),'utf8');
 const current=readReferenceFile(root,'apps/imgengine-free/free-static/pages/privacy.vue').toString('utf8');
 assert.equal(gitBlobId(Buffer.from(old)),'9fa92f5167b94496bf5fc131a4d2cea1ef88ba10');
 assert.equal(gitBlobId(Buffer.from(current)),'3c4389b7a06fbaba7e010f5e2773f2ed5267c058');
 assert.equal(transformImgengineHostNotice(old),current);assert.throws(()=>transformImgengineHostNotice(current));
});
