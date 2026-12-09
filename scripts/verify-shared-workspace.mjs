import assert from 'node:assert/strict';
import {readFileSync,readdirSync,realpathSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {verifyCanonicalRoot} from './canonical-root-workspace.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const graph=read('engineering/shared-workspace.json').packages;
const root=read('package.json'),target=read('engineering/dependencies/targets.json'),dev=read('engineering/dependencies/dev-targets.json'),wasm=read('engineering/dependencies/wasm-targets.json');
assert.equal(root.private,true);
assert.equal(root.packageManager,'pnpm@'+target.versions.pnpm);
assert.equal(root.engines.node,dev.node);
const names=readdirSync(new URL('../packages/',import.meta.url),{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name).sort();
assert.deepEqual(names,Object.keys(graph).sort());
const {profile}=verifyCanonicalRoot();const catalog=profile.policy.catalog;
for(const [name,version] of Object.entries({vue:target.versions.vue,'@vue/compiler-sfc':target.versions.vue,typescript:dev.versions.typescript,'vue-tsc':dev.versions['vue-tsc'],playwright:dev.versions.playwright,wabt:wasm.wabt})){
 assert.equal(root.devDependencies[name],'catalog:');
 assert.equal(catalog[name],version,'catalog mismatch '+name);
}
for(const name of names){
 const p=read('packages/'+name+'/package.json');
 assert.equal(p.name,'@product-platform/'+name);assert.equal(p.private,true);
 assert.equal(root.devDependencies[p.name],'workspace:*');
 const deps=Object.entries(p.dependencies??{});
 assert.deepEqual(deps.map(([n])=>n.replace(/^@product-platform\//,'')).sort(),[...graph[name].dependsOn].sort());
 for(const [dep,version] of deps){assert.equal(version,'workspace:*');assert.ok(Object.hasOwn(graph,dep.replace(/^@product-platform\//,'')));}
 if(process.argv.includes('--installed')){
  assert.equal(realpathSync(resolve('node_modules',p.name)),realpathSync(resolve('packages',name)));
  for(const [dep] of deps)assert.equal(realpathSync(resolve('packages',name,'node_modules',dep)),realpathSync(resolve('packages',dep.split('/')[1])));
 }
}
assert.equal(read('packages/ui/package.json').peerDependencies.vue,target.versions.vue);
if(process.argv.includes('--installed')){
 assert.ok(existsSync('pnpm-lock.yaml'));
 const vue=read('node_modules/vue/package.json');
 assert.equal(vue.version,target.versions.vue);
 assert.equal(read('apps/imgengine-free/node_modules/nuxt/package.json').version,'4.6.4');
 assert.equal(read('apps/design-platform/web/node_modules/nuxt/package.json').version,'4.7.1');
 for(const app of ['apps/imgengine-free','apps/design-platform/web'])assert.equal(read(app+'/node_modules/vue/package.json').version,target.versions.vue);
 const nuxtPath=realpathSync(resolve('apps/imgengine-free/node_modules/nuxt'));
 assert.equal(JSON.parse(readFileSync(resolve(nuxtPath,'../vue-router/package.json'),'utf8')).version,'5.4.0');
 console.log('CANONICAL_ROOT_INSTALL_PASS');
}
console.log('Shared workspace graph and exact pins verified'+(process.argv.includes('--installed')?'; all local package links verified':''));
