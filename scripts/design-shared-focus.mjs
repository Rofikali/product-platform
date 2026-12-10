import assert from 'node:assert/strict';
import {lstatSync,readFileSync,writeFileSync} from 'node:fs';
import {gitBlobId,digest} from './scoped-transfer-lib.mjs';
const originalBlob='e2e22cbd702630118f147e72f2b7ed9437bec521';
export function transformDesignFocus(source){
 const replacements=[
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
