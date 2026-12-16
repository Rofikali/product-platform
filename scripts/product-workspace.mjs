import assert from 'node:assert/strict';
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {join,delimiter,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {stageHistoricalProduct} from './historical-source-snapshot.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const config=JSON.parse(readFileSync(join(root,'engineering/product-workspace.json'),'utf8'));
const profiles=config.products;
const projects=['desktop-chromium','mobile-chromium','desktop-firefox','desktop-webkit'];
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
export function parseArgs(args){
 if(args.length===1&&args[0]==='list')return {action:'list'};
 const [action,id,...rest]=args;
 assert.ok(['check','build','accept','verify'].includes(action)&&Object.hasOwn(profiles,id),'usage: product-workspace.mjs list | check|build|accept|verify PRODUCT [--install-browsers] [--browser=PROJECT] [--export-candidate]');
 const exportCandidate=rest.includes('--export-candidate');
 const install=rest.includes('--install-browsers'),browser=rest.find(x=>x.startsWith('--browser='))?.slice(10);
 assert.ok(new Set(rest).size===rest.length&&rest.every(x=>x==='--install-browsers'||x==='--export-candidate'||x==='--browser='+browser));
 assert.ok(!rest.length||action==='accept');
 assert.ok(!browser||id==='imgengine-free'&&projects.includes(browser));
 assert.ok(!install||id!=='language-platform');
 return {action,id,install,browser,exportCandidate};
}
export function inventory(directory){
 const rows=[];let bytes=0,entries=0;
 const denied=/^(?:server|functions|node_modules|api|backend|secrets|private|_worker\.js|_routes\.json|wrangler\.[^/]+|package(?:-lock)?\.json|pnpm-lock\.yaml)$/i;
 function walk(dir,prefix='',depth=0){
  assert.ok(depth<=20,'artifact depth limit');
  const s=lstatSync(dir);assert.ok(s.isDirectory()&&!s.isSymbolicLink());
  for(const n of readdirSync(dir).sort()){
   assert.ok(++entries<=25000,'artifact entry limit');
   assert.ok(/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(n)&&!denied.test(n),'unreviewed artifact name');
   const p=join(dir,n),r=prefix+n,st=lstatSync(p);
   assert.ok(!st.isSymbolicLink());if(st.isDirectory())walk(p,r+'/',depth+1);else{
    assert.ok(st.isFile()&&st.size<=25*1024*1024&&rows.length<20000,'artifact file limit');
    assert.ok((bytes+=st.size)<=128*1024*1024,'candidate aggregate limit');
    assert.ok(extname(n).toLowerCase()!=='.map','source maps require review');
    assert.ok(!/^(?:server|functions|node_modules|api)(?:\/|$)|(?:^|\/)(?:_worker\.js|wrangler\.[^/]+|pnpm-lock\.yaml)$/.test(r));
    rows.push({path:r,bytes:st.size,sha256:digest(p)});
   }
  }
 }
 walk(directory);assert.ok(rows.length>0&&rows.length<=20000&&rows.some(r=>r.path==='index.html'));
 return {files:rows.length,bytes:rows.reduce((n,r)=>n+r.bytes,0),sha256:createHash('sha256').update(JSON.stringify(rows)).digest('hex')};
}
// Integrity of an exported local candidate; the receipt is not signed approval.
export function verifyCandidate(directory,id){
 assert.ok(Object.hasOwn(profiles,id),'unknown product');
 const st=lstatSync(directory);assert.ok(st.isDirectory()&&!st.isSymbolicLink(),'unsafe candidate directory');
 const receiptPath=join(directory,'candidate.json'),rs=lstatSync(receiptPath);
 assert.ok(rs.isFile()&&!rs.isSymbolicLink()&&rs.size<=8192,'unsafe candidate receipt');
 const receipt=JSON.parse(readFileSync(receiptPath,'utf8'));
 assert.equal(receipt.schema,1);assert.equal(receipt.product,id);assert.equal(receipt.status,'candidate-not-release-approved');
 assert.match(receipt.checkoutCommit,/^[a-f0-9]{40}$/);assert.equal(receipt.lockSha256,profiles[id].lockSha256??null);
 assert.ok(['build','accept'].includes(receipt.mode));
 assert.ok(receipt.browser===null||(receipt.mode==='accept'&&id==='imgengine-free'&&projects.includes(receipt.browser)));
 const hasHeaders=id==='design-platform'&&receipt.mode==='accept';
 const expectedKeys=['schema','product','checkoutCommit','lockSha256','mode','browser','files','bytes','sha256','status','detachedHeadersSha256'].sort();
 assert.deepEqual(Object.keys(receipt).sort(),expectedKeys,'unexpected receipt fields');
 assert.deepEqual(readdirSync(directory).sort(),(hasHeaders?['candidate.json','candidate-headers.txt','public']:['candidate.json','public']).sort(),'unexpected candidate entries');
 if(hasHeaders){
  const p=join(directory,'candidate-headers.txt'),h=lstatSync(p);
  assert.ok(h.isFile()&&!h.isSymbolicLink()&&h.size>0&&h.size<=8192);
  assert.equal(digest(p),receipt.detachedHeadersSha256,'detached headers changed');
 }else assert.equal(receipt.detachedHeadersSha256,null);
 const summary=inventory(join(directory,'public'));
 assert.deepEqual(summary,{files:receipt.files,bytes:receipt.bytes,sha256:receipt.sha256},'candidate digest mismatch');
 return receipt;
}
function envFor(id){
 const env={};for(const k of ['PATH','HOME','TMPDIR','LANG','CI','XDG_CACHE_HOME','CHROME_BIN','PLAYWRIGHT_BROWSERS_PATH'])if(process.env[k])env[k]=process.env[k];
 if(id==='design-platform')env.DP_BUILD_PROFILE='static';
 if(id==='imgengine-free')env.IMGENGINE_FREE_STATIC_BUILD='1';
 return env;
}
function run(bin,args,cwd,env,timeout=600000){
 const r=spawnSync(bin,args,{cwd,env,stdio:'inherit',timeout});
 if(r.error)throw r.error;assert.equal(r.signal,null,'interrupted command');assert.equal(r.status,0,'failed: '+bin+' '+args[0]);
}

// Historical recovery remains byte-for-byte. A separately identified security
// overlay is applied ONLY to a disposable acceptance workspace, before install.
// No audit waiver, no source mutation, no registry re-resolution.
export function applyHistoricalImgengineSecurityOverlay(bytes){
 const p=profiles['imgengine-free'],overlay=p.securityOverlay;
 assert.deepEqual(overlay,{advisory:'GHSA-rfgr-cjwv-66j6',from:'7.8.5',to:'7.8.6',references:4});
 const hash=b=>createHash('sha256').update(b).digest('hex');
 assert.ok(Buffer.isBuffer(bytes)&&hash(bytes)===p.historicalLockSha256,'historical lock mismatch');
 const original=bytes.toString('utf8');assert.deepEqual(Buffer.from(original),bytes);
 const oldBlock="  semver@7.8.5:\n    resolution: {integrity: sha512-Y7/KDsb8LjooZpwaqGyulO6DQlksgCncchHGk+sZIY4SBvUocMBEFH5Ur1fI4dV+Jvl0w6cjvucaIi40puRioA==}\n    engines: {node: '>=10'}\n    hasBin: true";
 const newBlock="  semver@7.8.6:\n    resolution: {integrity: sha512-9lpSSU4Mly3mrtruwLs1eLK6+gzbzqeBFwRNjIjE+9LuDpWdYctrQlQ3ej1Ilgi7gknpsTRnPoLP8DpCHqHIJw==}\n    engines: {node: '>=10'}\n    hasBin: true";
 assert.equal(original.split(oldBlock).length,2,'historical semver package block mismatch');
 assert.equal(original.split('      semver: 7.8.5\n').length,5,'historical semver references mismatch');
 assert.equal(original.split('  semver@7.8.5: {}\n').length,2,'historical semver snapshot mismatch');
 const effective=Buffer.from(original.replace(oldBlock,newBlock).replaceAll('      semver: 7.8.5\n','      semver: 7.8.6\n').replace('  semver@7.8.5: {}\n','  semver@7.8.6: {}\n'));
 assert.equal(hash(effective),p.lockSha256,'security overlay effective lock mismatch');
 return effective;
}

function build(args){
 const {id,action,install,browser,exportCandidate}=args,p=profiles[id];
 assert.equal(process.version,'v'+p.node,'use Node '+p.node+' for '+id);
 const work=mkdtempSync(join(tmpdir(),'pp-product-'));
 try{
  const stage=join(work,p.stage);const historical=stageHistoricalProduct(root,id,stage);console.log('HISTORICAL_ACCEPTANCE_INPUT '+JSON.stringify(historical));
  const cwd=join(stage,p.cwd),env=envFor(id),node=(...args)=>run(process.execPath,args,cwd,env);
  const pm=(...args)=>run('pnpm',args,cwd,env,2400000);
  if(p.pnpm){
   const tools=join(work,'tools');run('npm',['install','--prefix',tools,'--ignore-scripts','--no-audit','--no-fund','pnpm@'+p.pnpm],work,env);
   env.PATH=join(tools,'node_modules','.bin')+delimiter+(env.PATH??'');
   const v=spawnSync('pnpm',['--version'],{cwd,env,encoding:'utf8',timeout:30000});assert.equal(v.status,0);assert.equal(v.stdout.trim(),p.pnpm);
   if(id==='imgengine-free'){
    const lockPath=join(cwd,'pnpm-lock.yaml');
    const original=readFileSync(lockPath),effective=applyHistoricalImgengineSecurityOverlay(original);
    writeFileSync(lockPath,effective);
    console.log('HISTORICAL_IMGENGINE_SECURITY_OVERLAY '+JSON.stringify({advisory:p.securityOverlay.advisory,historicalLockSha256:p.historicalLockSha256,effectiveLockSha256:p.lockSha256,publicationAuthorized:false}));
   }
   assert.equal(digest(join(cwd,'pnpm-lock.yaml')),p.lockSha256);
   pm('install','--frozen-lockfile','--ignore-scripts');
  }
  if(id==='language-platform'){
   writeFileSync(join(stage,'package.json'),JSON.stringify({private:true,type:'module'})+'\n',{flag:'wx'});
   const tests=readdirSync(join(cwd,'tests')).filter(x=>x.endsWith('.test.js')).sort().map(x=>'tests/'+x);assert.equal(tests.length,16);
   node('--test','--test-reporter=tap',...tests);
   node('--input-type=module','-e',"import {checkIntegrity} from './infra/shell-integrity.mjs';await checkIntegrity();console.log('Language shell integrity verified')");
   node('infra/http-smoke.mjs');
   if(action==='accept'){
    const original=readFileSync(join(root,'tests/product-acceptance/language-browser-smoke.mjs'));
    assert.equal(gitBlobId(original),config.languageBrowser.blob);
    const source=original.toString('utf8'),researchTail="if(process.argv.length===2)await import('./xlit-worker-browser-smoke.mjs');";
    assert.ok(source.trimEnd().endsWith(researchTail),'unexpected research boundary');
    const writingOnly=source.slice(0,source.lastIndexOf(researchTail));
    writeFileSync(join(cwd,'infra/browser-smoke.mjs'),writingOnly,{flag:'wx'});
    node('infra/browser-smoke.mjs');
    node('infra/offline-update-smoke.mjs');
    node('infra/docx-office-smoke.mjs');
   }
  }else if(id==='imgengine-free'){
   pm('exec','nuxt','prepare');pm('exec','vitest','run');
   node('--test',...readdirSync(join(cwd,'scripts')).filter(x=>x.endsWith('.node-check.mjs')||x==='run-free-static-browser-parallel-experiment.node-test.mjs').sort().map(x=>'scripts/'+x));
   node('scripts/check-free-release-dependencies.mjs');
   pm('run','build:free-static');pm('run','verify:free-static');
   if(action==='accept'){
    if(install)pm('exec','playwright','install','--with-deps',...(browser?[browser.includes('chromium')?'chromium':browser.split('-').at(-1)]:['chromium','firefox','webkit']));
    if(browser)run(process.execPath,['--input-type=module','-e',"import {runFreeStaticBrowserMatrix} from './scripts/run-free-static-browser-matrix.mjs'; process.exitCode=runFreeStaticBrowserMatrix(undefined,["+JSON.stringify(browser)+"]);"],cwd,env,2400000);
    else run(process.execPath,['scripts/run-free-static-browser-matrix.mjs'],cwd,env,2400000);
   }
  }else{
   pm('exec','nuxt','typecheck');pm('exec','vitest','run');
   node('--test','scripts/build-profile.check.mjs','scripts/native-free-static-evidence.check.mjs','scripts/native-free-static-csp.check.mjs');
   node('scripts/minimatch-parent-probe.mjs','11.0.10');node('scripts/build-static.mjs');
   const audit=spawnSync('pnpm',['audit','--prod','--audit-level','low','--json'],{cwd,env,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024});
   assert.ok([0,1].includes(audit.status)&&!audit.error&&!audit.signal);
   const counts=JSON.parse(audit.stdout).metadata?.vulnerabilities;
   assert.ok(counts&&['low','moderate','high','critical'].every(k=>Number.isSafeInteger(counts[k])&&counts[k]>=0));
   assert.equal(audit.status,Object.values(counts).reduce((a,b)=>a+b,0)===0?0:1);
   assert.equal(counts.moderate+counts.high+counts.critical,0);console.log('DESIGN_AUDIT '+JSON.stringify(counts));
   if(action==='accept'){
    if(install)pm('exec','playwright','install','--with-deps','chromium','firefox','webkit');
    const chrome=spawnSync(process.execPath,['--input-type=module','-e',"import {chromium} from 'playwright';console.log(chromium.executablePath())"],{cwd,env,encoding:'utf8',timeout:30000});
    assert.equal(chrome.status,0);env.CHROME_BIN=chrome.stdout.trim();
    node('scripts/editor-browser-smoke.mjs','--static');node('scripts/export-cross-browser.mjs','--static');
    // Both browser harnesses rebuild; derive the detached CSP from the final tree.
    node('scripts/native-free-static-csp.mjs',join(work,'candidate-headers.txt'));
   }
  }
  if(p.pnpm)assert.equal(digest(join(cwd,'pnpm-lock.yaml')),p.lockSha256,'lock drift');
  const output=join(cwd,p.output),summary=inventory(output);
  if(action==='build'||exportCandidate){
   const dist=join(root,'dist');if(!existsSync(dist))mkdirSync(dist,{mode:0o755});
   const ds=lstatSync(dist);assert.ok(ds.isDirectory()&&!ds.isSymbolicLink(),'unsafe output root');
   const target=join(dist,id);assert.ok(!existsSync(target),'output exists; choose clean dist before rebuilding');
   const pending=mkdtempSync(join(dist,'.candidate-'));
   try{
    cpSync(output,join(pending,'public'),{recursive:true});assert.deepEqual(inventory(join(pending,'public')),summary);
    const revision=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',timeout:10000});
    assert.equal(revision.status,0);const checkoutCommit=revision.stdout.trim();assert.match(checkoutCommit,/^[a-f0-9]{40}$/);
    let detachedHeadersSha256=null;
    if(id==='design-platform'&&action==='accept'){
     const header=join(pending,'candidate-headers.txt');cpSync(join(work,'candidate-headers.txt'),header);detachedHeadersSha256=digest(header);
    }
    const receipt={schema:1,product:id,checkoutCommit,lockSha256:p.lockSha256??null,mode:action,browser:browser??null,...summary,detachedHeadersSha256,status:'candidate-not-release-approved'};
    writeFileSync(join(pending,'candidate.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    verifyCandidate(pending,id);assert.ok(!existsSync(target));renameSync(pending,target);verifyCandidate(target,id);
   }finally{if(existsSync(pending))rmSync(pending,{recursive:true,force:true});}
  }
  console.log('PRODUCT_WORKSPACE '+JSON.stringify({product:id,action,...summary,status:'candidate-not-release-approved'}));
 }finally{rmSync(work,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const args=parseArgs(process.argv.slice(2));if(args.action==='list')console.log(JSON.stringify(config,null,2));else if(args.action==='verify'){const dist=join(root,'dist');const ds=lstatSync(dist);assert.ok(ds.isDirectory()&&!ds.isSymbolicLink());console.log('PRODUCT_CANDIDATE '+JSON.stringify(verifyCandidate(join(dist,args.id),args.id)));}else build(args);}catch(e){console.error(e.message);process.exitCode=1;}
}
