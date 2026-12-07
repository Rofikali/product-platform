import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const targets = JSON.parse(readFileSync(new URL('../engineering/dependencies/targets.json', import.meta.url)));
const dir = resolve(process.argv[2] ?? '.');
const p = resolve(dir, 'package.json');
const manifest = JSON.parse(readFileSync(p, 'utf8'));
const versions = targets.versions;
const before = manifest.packageManager;
if (!/^pnpm@10\./.test(before ?? '')) throw Error('Unexpected original package manager');
manifest.packageManager = 'pnpm@' + versions.pnpm;
if (manifest.engines?.pnpm) manifest.engines.pnpm = versions.pnpm;
const desired = { nuxt: versions.nuxt, '@nuxt/schema': versions.nuxt, vue: versions.vue, '@vue/compiler-sfc': versions.vue, '@vue/server-renderer': versions.vue };
for (const group of ['dependencies','devDependencies','optionalDependencies']) {
  for (const [key, version] of Object.entries(desired)) {
    if (Object.hasOwn(manifest[group] ?? {}, key)) manifest[group][key] = version;
  }
}
const workspace = resolve(dir,'pnpm-workspace.yaml');
const original = existsSync(workspace) ? readFileSync(workspace,'utf8') : '';
let config = original.trimEnd();
if (manifest.pnpm) {
  const { overrides, ...other } = manifest.pnpm;
  if (Object.keys(other).length) throw Error('Unreviewed pnpm settings; stop');
  if (overrides) {
    if (/^overrides\s*:/m.test(original)) throw Error('Existing workspace overrides require manual reconciliation');
    for (const [key, version] of Object.entries(desired)) if (Object.hasOwn(overrides,key)) overrides[key] = version;
    config += (config ? '\n' : '') + 'overrides: ' + JSON.stringify(overrides);
  }
  delete manifest.pnpm;
}
writeFileSync(p, JSON.stringify(manifest,null,2)+'\n');
if (config) writeFileSync(workspace,config+'\n');
console.log(JSON.stringify({package:manifest.name,before,pnpm:manifest.packageManager,nuxt:manifest.dependencies?.nuxt ?? null,vue:manifest.dependencies?.vue ?? null,workspaceConfig:!!config}));
