import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,rmSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from './scoped-transfer-lib.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const files=['package.json','apps/imgengine-free/package.json','apps/design-platform/web/package.json','apps/language-platform/package.json'];
const encode=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
const read=(base,p)=>JSON.parse(readFileSync(join(base,p),'utf8'));
export function loadWorkspaceProfile(base=root){
 const profile=read(base,'migration/mixed-lock-verified/workspace-profile.json'),pin=read(base,'migration/mixed-lock-verified/pin.json');
 assert.equal(profile.schema,1);assert.equal(profile.status,'durable-mixed-workspace-profile-not-root-cutover');
 assert.deepEqual(Object.keys(profile.manifests),files);
 assert.deepEqual(profile.router,{nuxt:'4.6.4',range:'^5.4.0',version:'5.4.0',evidenceRun:48275056057});
 const policyBytes=encode(profile.policy),manifests=files.map(p=>[p,digest(encode(profile.manifests[p]))]);
 assert.equal(digest(policyBytes),pin.lock.policySha256,'workspace policy drift');assert.deepEqual(manifests,pin.lock.manifests,'workspace manifest drift');
 const source=read(base,'package.json');delete source.scripts;assert.deepEqual(source,profile.manifests['package.json'],'root dependency configuration drift');
 const target=read(base,'engineering/dependencies/targets.json').versions,dev=read(base,'engineering/dependencies/dev-targets.json'),wasm=read(base,'engineering/dependencies/wasm-targets.json');
 assert.equal(pin.node,'v'+dev.node);assert.equal(pin.pnpm,target.pnpm);
 assert.deepEqual(profile.policy.catalog,{nuxt:target.nuxt,vue:target.vue,'@nuxt/schema':target.nuxt,'@vue/compiler-sfc':target.vue,...dev.versions,wabt:wasm.wabt});
 assert.deepEqual(profile.policy.packages,['packages/*','apps/imgengine-free','apps/design-platform/web','apps/language-platform']);
 assert.equal(profile.policy.strictPeerDependencies,true);assert.equal(profile.policy.ignoreScripts,true);assert.deepEqual(profile.policy.allowBuilds,{});assert.equal(profile.policy.minimumReleaseAgeStrict,true);
 assert.equal(profile.policy.overrides['nuxt@4.6.4>vue-router'],'5.4.0');
 assert.equal(profile.manifests[files[1]].dependencies.nuxt,'4.6.4');
 assert.deepEqual(profile.manifests[files[2]].scripts,{'build:static':'nuxt generate'});
 const lock=readFileSync(join(base,'migration/mixed-lock-verified/pnpm-lock.yaml'));
 assert.equal(lock.length,pin.lock.bytes);assert.equal(digest(lock),pin.lock.sha256);
 return {profile,pin,policyBytes,manifests,lock};
}
export function materializeWorkspaceProfile(ws,base=root){
 const inputs=loadWorkspaceProfile(base);
 for(const path of files)writeFileSync(join(ws,path),encode(inputs.profile.manifests[path]));
 for(const path of ['apps/imgengine-free','apps/design-platform/web']){
  rmSync(join(ws,path,'pnpm-lock.yaml'));
  rmSync(join(ws,path,'pnpm-workspace.yaml'),{force:true});
 }
 writeFileSync(join(ws,'pnpm-workspace.yaml'),inputs.policyBytes);
 for(const [p,hash] of inputs.manifests)assert.equal(digest(readFileSync(join(ws,p))),hash);
 return inputs;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert.equal(process.argv.length,2);const {pin,manifests}=loadWorkspaceProfile();
 console.log('DURABLE_WORKSPACE_PROFILE_PASS '+JSON.stringify({manifests:manifests.length,policySha256:pin.lock.policySha256,lockSha256:pin.lock.sha256,status:'candidate-not-root-cutover'}));
}
