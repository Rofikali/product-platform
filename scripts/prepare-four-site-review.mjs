import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,lstatSync,readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {verifyHostedPortal,offlineWorkersFixtureAccount} from './hosted-portal-review.mjs';
import {digest} from './scoped-transfer-lib.mjs';
import {workerNameForOrigin,verifyWorkersDevReview} from './workers-dev-review.mjs';
import {validateHostedOrigins} from './product-portal.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export function planReviewSteps(originFile,subdomain){
 assert.ok(typeof originFile==='string'&&originFile.length>0);
 const steps=[
 ['scripts/canonical-root-workspace.mjs'],
 ['scripts/scoped-transfer-real-scanner.acceptance.mjs'],
 ['scripts/current-app-source.mjs','--scan'],
 ['scripts/actual-unified-workspace.mjs','--export-products'],
 ['scripts/unified-product-export.mjs'],
 ['scripts/consolidated-release-review.mjs','prepare'],
 ['scripts/consolidated-release-review.mjs','verify'],
 ['scripts/asset-rights-inventory.mjs','write'],
 ['scripts/asset-rights-inventory.mjs','verify'],
 ['scripts/hosted-portal-review.mjs','stage',originFile],
 ['scripts/hosted-portal-review.mjs','verify'],
 ['scripts/provider-package-http.mjs','--include-hosted-portal'],
 ['scripts/four-site-final-review.mjs','write'],
 ['scripts/four-site-final-review.mjs','verify']
 ];
 if(subdomain!==undefined)steps.push(['scripts/workers-dev-review.mjs','stage',subdomain],['scripts/workers-dev-review.mjs','verify',subdomain],['scripts/workers-dev-review.mjs','http-write',subdomain],['scripts/workers-dev-review.mjs','http-verify',subdomain],['scripts/workers-dev-review.mjs','scan-write',subdomain],['scripts/workers-dev-review.mjs','scan-verify',subdomain],['scripts/independent-product-release.mjs','write',subdomain],['scripts/independent-product-release.mjs','verify',subdomain]);
 return steps;
}
export function readOrigins(originFile){
 const file=resolve(originFile),st=lstatSync(file);
 assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=4096,'explicit bounded origin JSON file required');
 const bytes=readFileSync(file);assert.equal(bytes.length,st.size);
 const origins=validateHostedOrigins(JSON.parse(bytes));
 return Object.freeze(Object.fromEntries(Object.keys(origins).sort().map(k=>[k,origins[k]])));
}
export function withOriginSnapshot(origins,run){
 validateHostedOrigins(origins);
 const temp=mkdtempSync(join(tmpdir(),'pp-origin-input-'));
 try{
  const file=join(temp,'origins.json');
  writeFileSync(file,JSON.stringify(origins,null,2)+'\n',{mode:0o400,flag:'wx'});
  return run(file);
 }finally{rmSync(temp,{recursive:true,force:true});}
}
export function validateOperatorOrigins(origins){
 validateHostedOrigins(origins);
 for(const value of Object.values(origins)){
  const host=new URL(value).hostname;
  assert.ok(!host.endsWith('.'+offlineWorkersFixtureAccount+'.workers.dev'),'offline CI fixture is not an operator destination');
  assert.ok(!['invalid','example','onion'].includes(host.split('.').at(-1))&&!['example.com','example.net','example.org'].some(domain=>host===domain||host.endsWith('.'+domain)),'reserved review fixture is not an operator destination');
 }
 return origins;
}
export function validateWorkersOperatorOrigins(origins,subdomain){
 validateOperatorOrigins(origins);
 assert.ok(subdomain!==offlineWorkersFixtureAccount,'offline CI fixture account is not an operator destination');
 const names=Object.values(origins).map(origin=>workerNameForOrigin(origin,subdomain));
 assert.equal(new Set(names).size,4,'distinct Worker names required');
 return origins;
}
// An explicit account label is enough for the default names. Keep the JSON
// interface for operators who need to avoid a collision or use other names.
export function standardWorkerOrigins(subdomain){
 assert.equal(typeof subdomain,'string');
 const ids=['design-platform','imgengine-free','language-platform','product-portal'];
 const origins=Object.fromEntries(ids.map(id=>[id,'https://'+id+'.'+subdomain+'.workers.dev']));
 return Object.freeze(validateWorkersOperatorOrigins(origins,subdomain));
}
export function parsePreparation(args){
 if(args[0]==='--workers-dev'){
  assert.equal(args.length,2,'expected --workers-dev ACCOUNT_SUBDOMAIN');
  return {originFile:null,subdomain:args[1]};
 }
 assert.ok((args.length===1||(args.length===3&&args[1]==='--workers-dev'))&&args[0]&&!args[0].startsWith('-'),
  'expected --workers-dev ACCOUNT_SUBDOMAIN or ORIGINS.json [--workers-dev ACCOUNT_SUBDOMAIN]');
 return {originFile:args[0],subdomain:args[2]};
}
export function preflight(base,originFile,subdomain){
 const origins=originFile===null?standardWorkerOrigins(subdomain):readOrigins(originFile);
 assert.ok(!existsSync(join(base,'dist')),'fresh checkout with no dist required; existing review outputs will not be deleted');
 validateOperatorOrigins(origins);
 if(subdomain!==undefined)validateWorkersOperatorOrigins(origins,subdomain);
 const git=args=>execFileSync('git',args,{cwd:base,encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
 assert.equal(git(['status','--porcelain','--untracked-files=all']),'','clean source checkout required; keep origin file outside repository');
 assert.equal(process.version,'v24.23.0','exact pinned Node version required');
 return origins;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);if(args[0]==='--')args.shift();
 const {originFile,subdomain}=parsePreparation(args);
 const origins=preflight(root,originFile,subdomain);
 withOriginSnapshot(origins,file=>{
  for(const args of planReviewSteps(file,subdomain)){
   console.log('REVIEW_STEP '+args[0]);
   execFileSync(process.execPath,args,{cwd:root,stdio:'inherit',timeout:30*60*1000,shell:false});
  }
  assert.deepEqual(verifyHostedPortal(join(root,'dist')).origins,origins,'hosted origins changed after initial validation');
 });
 if(subdomain!==undefined){
  const target=verifyWorkersDevReview(root,subdomain);
  const sha=digest(readFileSync(join(root,'dist/workers-dev-review/receipt.json')));
  for(const [id,p] of Object.entries(target.products)){
   assert.equal(p.origin,origins[id]);
   console.log('STATIC_SITE '+JSON.stringify({id,origin:p.origin,files:p.static.files,bytes:p.static.bytes,
    config:'dist/workers-dev-review/'+id+'/wrangler.json',configSha256:p.configSha256,staticSha256:p.static.sha256}));
  }
  console.log('REVIEW_RECEIPT '+JSON.stringify({checkout:target.checkoutCommit,sha256:sha,providerCallsMade:false,publicationAuthorized:false}));
 }
 console.log('FOUR_SITE_REVIEW_PREPARED: local output only; full frozen browser CI, rights, owner and provider acceptance remain mandatory; publicationAuthorized=false');
}
