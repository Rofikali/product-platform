import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {digest} from './scoped-transfer-lib.mjs';
import {readReplayLock,parseReplayProject,browserInstallArgs,browserInstallTimeoutMs} from './mixed-lock-replay.mjs';
test('replay accepts only explicit remaining browser projects',()=>{
 assert.equal(parseReplayProject([]),null);
 assert.equal(parseReplayProject(['--capture']),null);
 for(const p of ['mobile-chromium','desktop-firefox','desktop-webkit'])assert.equal(parseReplayProject(['--replay='+p]),p);
 assert.throws(()=>parseReplayProject(['--replay=all']));
});
test('frozen replay binds exact checkout, toolchain, policy, manifests and lock bytes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'mixed-replay-test-'));
 try{
  const currentSource=Object.fromEntries(['design-platform','imgengine-free','language-platform'].map(id=>[id,{files:1,bytes:1,inventorySha256:'d'.repeat(64)}]));
  const lock=Buffer.from('synthetic lock'),expected={currentSource,checkoutCommit:'a'.repeat(40),node:'v24.23.0',pnpm:'12.26.0',policySha256:'b'.repeat(64),manifests:['root','img','design','lang'].map(p=>[p,'c'.repeat(64)])};
  const receipt={schema:1,status:'tested-mixed-lock-not-release-approved',...expected,lock:{bytes:lock.length,sha256:digest(lock),policySha256:expected.policySha256,manifests:expected.manifests},audit:{blocked:false,counts:{low:0,moderate:0,high:0,critical:0}},browserScope:['imgengine-desktop-chromium','design-chromium','design-firefox','design-webkit']};
  const path=join(dir,'pnpm-lock.yaml'),save=r=>writeFileSync(join(dir,'receipt.json'),JSON.stringify(r));
  writeFileSync(path,lock);save(receipt);assert.deepEqual(readReplayLock(dir,expected),lock);
  for(const change of [{checkoutCommit:'d'.repeat(40)},{node:'v22.0.0'},{pnpm:'0.0.0'},{policySha256:'d'.repeat(64)},{manifests:expected.manifests.slice(1)},{currentSource:{...currentSource,'imgengine-free':{...currentSource['imgengine-free'],inventorySha256:'e'.repeat(64)}}}])assert.throws(()=>readReplayLock(dir,{...expected,...change}));
  save({...receipt,status:'approved'});assert.throws(()=>readReplayLock(dir,expected));save(receipt);
  writeFileSync(path,'changed lock');assert.throws(()=>readReplayLock(dir,expected));writeFileSync(path,lock);
  writeFileSync(join(dir,'extra.txt'),'synthetic');assert.throws(()=>readReplayLock(dir,expected));
 }finally{rmSync(dir,{recursive:true,force:true});}
});


test('browser prerequisite installation retains all exact engines and a finite dedicated budget',()=>{
 assert.equal(browserInstallTimeoutMs,900000);
 assert.deepEqual(browserInstallArgs(),['exec','playwright','install','--with-deps','chromium','firefox','webkit']);
 for(const [project,engine] of [['mobile-chromium','chromium'],['desktop-firefox','firefox'],['desktop-webkit','webkit']])assert.deepEqual(browserInstallArgs(project),['exec','playwright','install','--with-deps',engine]);
 assert.throws(()=>browserInstallArgs('all'));
});
