import assert from 'node:assert/strict';
import {lstatSync,readFileSync,writeFileSync} from 'node:fs';
import {gitBlobId,digest} from './scoped-transfer-lib.mjs';
const originalBlob='e2e22cbd702630118f147e72f2b7ed9437bec521';
export function transformDesignFocus(source){
 const replacements=[
 ["      <span class=\"status\">Local-only prototype</span>","      <nav class=\"editor-shortcuts\" aria-label=\"Editor sections\">\n        <a href=\"#design-canvas\">Go to canvas</a>\n        <a href=\"#design-tools\">Go to tools</a>\n      </nav>\n      <span class=\"status\">Local-only prototype</span>"],
 ["<aside class=\"panel tools-panel\" aria-label=\"Design tools\">","<aside id=\"design-tools\" tabindex=\"-1\" class=\"panel tools-panel\" aria-label=\"Design tools\">"],
 ["      <EditorCanvas\n","      <EditorCanvas\n        id=\"design-canvas\"\n        tabindex=\"-1\"\n"],
 [".eyebrow { margin: 0 0 6px;",".editor-shortcuts { display: flex; flex-wrap: wrap; gap: var(--pp-space-2, 8px); max-width: 100%; min-width: 0; }\n.editor-shortcuts a { display: inline-flex; align-items: center; min-height: var(--pp-control-min, 2.75rem); padding: 6px 10px; color: var(--pp-accent, #1d4ed8); border-radius: var(--pp-radius, 8px); text-decoration: underline; }\n.editor-shortcuts a:focus-visible, #design-canvas:focus-visible, #design-tools:focus-visible { outline: 3px solid var(--pp-focus, #0b57d0); outline-offset: 2px; }\n.eyebrow { margin: 0 0 6px;"],
 ["        <p class=\"hint\">Select an element on the page to edit it.</p>","        <details id=\"local-data-notice\">\n          <summary>Local design data and privacy</summary>\n          <p class=\"hint\">This editor can save your current design, including text and background images, in this browser's site storage. Saved data may remain after you close the tab. Avoid sensitive designs on shared devices.</p>\n          <p class=\"hint\">Use Download JSON to keep a separate copy. PNG and PDF exports are saved through your device's download or print controls.</p>\n          <p class=\"hint\">To remove the saved browser design, first export anything you want to keep, close all Design Platform tabs, then clear this site's data using your browser settings. This may remove your saved design; downloaded files are separate and are not deleted by clearing site data.</p>\n          <p class=\"hint\">This is an application behavior notice for the review candidate, not final publication terms.</p>\n        </details>\n        <p class=\"hint\">Select an element on the page to edit it.</p>"],
 ['<main class="app-shell">','<main class="app-shell pp-ui" data-theme="light">'],
 ['<style>\n:root','<style>\n@import "@product-platform/design-system/tokens.css";\n:root'],
 ['outline: 3px solid #0b57d0; outline-offset: 2px;','outline: 3px solid var(--pp-focus, #0b57d0); outline-offset: 2px;'],
 [".move-grid button { min-height: 34px;",".move-grid button { min-height: var(--pp-control-min, 2.75rem);"]
 ];
 let out=source;
 for(const [before,after] of replacements){assert.equal(out.split(before).length,2,'unexpected Design focus source');out=out.replace(before,after);}
 return out;
}
export function applyDesignFocusTokens(path){
 const st=lstatSync(path);assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size<=1024*1024);
 const bytes=readFileSync(path);assert.equal(gitBlobId(bytes),originalBlob,'Design original page drift');
 const source=bytes.toString('utf8');assert.deepEqual(Buffer.from(source),bytes);
 const updated=Buffer.from(transformDesignFocus(source));writeFileSync(path,updated);
 console.log('DESIGN_SHARED_FOCUS_OVERLAY '+JSON.stringify({originalBlob,adaptedBlob:gitBlobId(updated),sha256:digest(updated),status:'candidate-only'}));
}
