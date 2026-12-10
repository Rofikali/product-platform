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
 assert.equal(gitBlobId(Buffer.from(updated)),'a9da448cc7620fa8aebdce37d1ed3ccee75c212b');
 assert.match(updated,/<main class="app-shell pp-ui" data-theme="light">/);
 assert.match(updated,/@import "@product-platform\/design-system\/tokens.css";/);
 assert.match(updated,/outline: 3px solid var\(--pp-focus, #0b57d0\)/);
 assert.equal(updated.replace("        <details id=\"local-data-notice\">\n          <summary>Local design data and privacy</summary>\n          <p class=\"hint\">This editor can save your current design, including text and background images, in this browser's site storage. Saved data may remain after you close the tab. Avoid sensitive designs on shared devices.</p>\n          <p class=\"hint\">Use Download JSON to keep a separate copy. PNG and PDF exports are saved through your device's download or print controls.</p>\n          <p class=\"hint\">To remove the saved browser design, first export anything you want to keep, close all Design Platform tabs, then clear this site's data using your browser settings. This may remove your saved design; downloaded files are separate and are not deleted by clearing site data.</p>\n          <p class=\"hint\">This is an application behavior notice for the review candidate, not final publication terms.</p>\n        </details>\n",'').replace('<main class="app-shell pp-ui" data-theme="light">','<main class="app-shell">').replace('@import "@product-platform/design-system/tokens.css";\n','').replace('var(--pp-focus, #0b57d0)','#0b57d0').replace(".move-grid button { min-height: var(--pp-control-min, 2.75rem);",".move-grid button { min-height: 34px;"),source);
 assert.match(updated,/id="local-data-notice"/);assert.match(updated,/Saved data may remain after you close the tab/);
 assert.throws(()=>transformDesignFocus(updated));assert.throws(()=>transformDesignFocus(source.replace('<style>','<style scoped>')));
});
