import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {digest} from './scoped-transfer-lib.mjs';
import {loadWorkspaceProfile,materializeWorkspaceProfile} from './durable-workspace-profile.mjs';
test('exact permanent inputs match previously verified mixed pin and root dependencies',()=>{
 const inputs=loadWorkspaceProfile();assert.equal(inputs.manifests.length,4);assert.equal(inputs.lock.length,279450);
});
test('materialize only reviewed profiles and remove nested locks in disposable tree',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-profile-test-'));
 try{const inputs=loadWorkspaceProfile();for(const [path] of inputs.manifests){mkdirSync(dirname(join(dir,path)),{recursive:true});}
 for(const path of ['apps/imgengine-free','apps/design-platform/web'])writeFileSync(join(dir,path,'pnpm-lock.yaml'),'synthetic');
 const result=materializeWorkspaceProfile(dir);for(const [path,hash] of result.manifests)assert.equal(digest(readFileSync(join(dir,path))),hash);
 assert.equal(digest(readFileSync(join(dir,'pnpm-workspace.yaml'))),result.pin.lock.policySha256);
 assert.ok(!existsSync(join(dir,'apps/imgengine-free/pnpm-lock.yaml')));assert.ok(!existsSync(join(dir,'apps/design-platform/web/pnpm-lock.yaml')));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
