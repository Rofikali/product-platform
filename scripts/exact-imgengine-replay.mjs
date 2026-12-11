import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync,lstatSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {loadExactTargets} from './workers-dev-local-preview.mjs';
import {snapshot} from './product-preview.mjs';
import {offlineWorkersFixtureAccount} from './hosted-portal-review.mjs';
const projects=['desktop-chromium','mobile-chromium','desktop-firefox','desktop-webkit'];
const hex=/^[a-f0-9]{64}$/;
const accountPattern=/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
export function parseExactImgengineReplay(args){
 if(!args.some(a=>a.startsWith('--exact-target-replay')||a.startsWith('--exact-fixture-replay')))return null;
 if(args[0]==='--exact-fixture-replay=desktop-chromium'){
  assert.equal(args.length,2,'fixture replay accepts only desktop Chromium and receipt hash');
  assert.ok(args[1].startsWith('--receipt-sha256='));
  const sha=args[1].slice('--receipt-sha256='.length);assert.match(sha,hex);
  return {project:'desktop-chromium',account:offlineWorkersFixtureAccount,sha,offlineFixture:true};
 }
 assert.equal(args.length,3,'expected exact target replay project, account and receipt hash only');
 assert.ok(args[0].startsWith('--exact-target-replay=')&&args[1].startsWith('--account=')&&args[2].startsWith('--receipt-sha256='));
 const project=args[0].slice('--exact-target-replay='.length),account=args[1].slice('--account='.length),sha=args[2].slice('--receipt-sha256='.length);
 assert.ok(projects.includes(project),'unsupported exact target browser project');
 assert.match(account,accountPattern);assert.notEqual(account,offlineWorkersFixtureAccount,'offline CI fixture is not an operator target');
 assert.match(sha,hex,'explicit independently reviewed target receipt hash required');
 return {project,account,sha,offlineFixture:false};
}
export function loadExactImgengineReplay(base,options,checkoutCommit,build){
 assert.ok(projects.includes(options.project));assert.equal(options.offlineFixture,options.account===offlineWorkersFixtureAccount);
 if(options.offlineFixture)assert.equal(options.project,'desktop-chromium');
 assert.match(checkoutCommit,/^[a-f0-9]{40}$/);
 const loaded=loadExactTargets(base,options.account,options.sha,build);
 assert.equal(loaded.receipt.checkoutCommit,checkoutCommit);
 const product=loaded.products.find(p=>p.id==='imgengine-free');assert.ok(product);
 return {receipt:loaded.receipt,product};
}
export function stageExactImgengineReplay(loaded,output){
 assert.ok(!existsSync(output),'exact replay output must not exist');
 const parent=dirname(output),st=lstatSync(parent);assert.ok(st.isDirectory()&&!st.isSymbolicLink());
 mkdirSync(output,{mode:0o700});
 for(const [path,bytes] of loaded.product.files){
  assert.ok(/^\/[A-Za-z0-9_./-]+$/.test(path)&&path.slice(1).split('/').every(p=>p&&!p.startsWith('.')));
  const dest=join(output,path.slice(1));
  mkdirSync(dirname(dest),{recursive:true,mode:0o700});
  writeFileSync(dest,bytes,{flag:'wx',mode:0o600});
 }
 verifyExactImgengineReplay(loaded,output);
}
export function verifyExactImgengineReplay(loaded,output){
 const {files,summary}=snapshot(output);
 assert.deepEqual(summary,loaded.product.summary,'exact replay static tree changed');
 assert.deepEqual(files,loaded.product.files,'exact replay asset bytes changed');
 return summary;
}
