import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,renameSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {classifyPaths,classifyEvent} from './ci-product-scope.mjs';
const app='apps/accounting-platform/src/core.ts';
test('only exact accounting-local paths with optional accounting docs use fast lane',()=>{
 assert.equal(classifyPaths([app,'README.md','AGENTS.md','skills.md','next.md','docs/engineering/handoff/acc-06-reports.json']),'accounting');
 assert.equal(classifyPaths(['fixtures/accounting/shg-fy-2025-26.json']),'accounting');
 assert.equal(classifyPaths(['scripts/accounting-candidate-build.sh']),'accounting');
 assert.equal(classifyPaths(['README.md']),'full');
});
test('shared, old products, unknown, workflow, release and mixed paths fail closed',()=>{
 for(const p of ['packages/design-system/tokens.css','pnpm-lock.yaml','pnpm-workspace.yaml','package.json','apps/imgengine-free/app.vue','apps/language-platform/public/index.html','apps/design-platform/web/pages/index.vue','apps/unknown/a.ts','apps/accounting-platform/server/api.ts','apps/accounting-platform/package.json','scripts/actual-unified-workspace.mjs','scripts/accounting-admission-delta.mjs','scripts/accounting-candidate-source.mjs','scripts/ci-product-scope.mjs','.github/workflows/accounting-candidate.yml','scripts/current-app-source.mjs','engineering/product-release-plans.json','docs/architecture/OTHER.md','../bad','bad\\path','bad\npath','']){
  assert.equal(classifyPaths([app,p]),'full',p);
 }
 for(const paths of [[],[app,app],null,[3]])assert.equal(classifyPaths(paths),'full');
});
test('real git push/PR diff, missing/manual base, rename out of scope',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-ci-scope-'));
 const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const put=(p,c)=>{mkdirSync(dirname(join(dir,p)),{recursive:true});writeFileSync(join(dir,p),c);};
 const commit=msg=>{git('add','-A');git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm',msg);return git('rev-parse','HEAD');};
 try{
  git('init','-q');put(app,'a');const base=commit('base');
  put(app,'b');const head=commit('accounting');
  assert.equal(classifyEvent('pull_request',base,'',dir),'accounting');
  assert.equal(classifyEvent('push','',base,dir),'accounting');
  assert.equal(classifyEvent('workflow_dispatch',base,base,dir),'full');
  assert.equal(classifyEvent('push','','0'.repeat(40),dir),'full');
  assert.equal(classifyEvent('push','','f'.repeat(40),dir),'full');
  assert.equal(classifyEvent('push','',head,dir),'full');
  mkdirSync(join(dir,'apps','unknown'));renameSync(join(dir,app),join(dir,'apps/unknown/core.ts'));commit('rename');
  assert.equal(classifyEvent('push','',head,dir),'full');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
