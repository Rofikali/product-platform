import {test} from 'node:test';
import assert from 'node:assert/strict';
import {affected} from './workspace-impact.mjs';
const all=['browser-storage','browser-wasm','design-system','file-validation','image-tools','ui','web-workers'];
test('CSS changes include downstream UI',()=>assert.deepEqual(affected(['packages/design-system/tokens.css']),['design-system','ui']));
test('isolated packages and UI',()=>{assert.deepEqual(affected(['packages/browser-wasm/index.mjs']),['browser-wasm']);assert.deepEqual(affected(['packages/file-validation/index.mjs']),['file-validation','image-tools']);assert.deepEqual(affected(['packages/ui/components/PpButton.vue']),['ui']);});
test('docs only skip runtime checks',()=>assert.deepEqual(affected(['README.md','docs/architecture/SHARED-UI.md']),[]));
test('unknown and root changes run all',()=>{for(const p of ['package.json','pnpm-lock.yaml','engineering/dependencies/targets.json','packages/new/x.ts','apps/future/a.ts','.github/workflows/shared-workspace.yml','migration/sources.tsv'])assert.deepEqual(affected([p]),all);});
test('multiple changes, explicit full verification and malformed paths',()=>{assert.deepEqual(affected(['fixtures/wasm/add.wat','scripts/shared-ui-browser.mjs']),['browser-wasm','ui']);assert.deepEqual(affected([],true),all);assert.deepEqual(affected(['bad\\path']),all);});

test('worker changes include downstream image verification',()=>{assert.deepEqual(affected(['packages/web-workers/index.mjs']),['image-tools','web-workers']);assert.deepEqual(affected(['fixtures/web-workers/task.mjs']),['image-tools','web-workers']);});

test('storage changes select only storage verification',()=>{assert.deepEqual(affected(['packages/browser-storage/index.mjs']),['browser-storage']);assert.deepEqual(affected(['scripts/browser-storage-browser.mjs']),['browser-storage']);});

test('image changes select image tools; screening changes select both',()=>{assert.deepEqual(affected(['scripts/image-tools-browser.mjs']),['image-tools']);assert.deepEqual(affected(['packages/file-validation/index.mjs']),['file-validation','image-tools']);});
