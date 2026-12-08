import assert from 'node:assert/strict';
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {join,delimiter} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gitBlobId} from './scoped-transfer-lib.mjs';
import {verifyLanguageBaseline} from './public-language-baseline.mjs';
import {verifyDesignBaseline} from './public-design-baseline.mjs';
import {verifyImgengineBaseline} from './public-imgengine-free-baseline.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const config=JSON.parse(readFileSync(join(root,'engineering/product-workspace.json'),'utf8'));
const profiles=config.products;
const verifiers={'language-platform':verifyLanguageBaseline,'design-platform':verifyDesignBaseline,'imgengine-free':verifyImgengineBaseline};
const projects=['desktop-chromium','mobile-chromium','desktop-firefox','desktop-webkit'];
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
export function parseArgs(args){
 if(args.length===1&&args[0]==='list')return {action:'list'};
 const [action,id,...rest]=args;
 assert.ok(['check','build','accept'].includes(action)&&Object.hasOwn(profiles,id),'usage: product-workspace.mjs list | check|build|accept PRODUCT [--install-browsers] [--browser=PROJECT]');
 const install=rest.includes('--install-browsers'),browser=rest.find(x=>x.startsWith('--browser='))?.slice(10);
 assert.ok(new Set(rest).size===rest.length&&rest.every(x=>x==='--install-browsers'||x==='--browser='+browser));
 assert.ok(!rest.length||action==='accept');
 assert.ok(!browser||id==='imgengine-free'&&projects.includes(browser));
 assert.ok(!install||id!=='language-platform');
 return {action,id,install,browser};
}
export function inventory(directory){
 const rows=[];
 function walk(dir,prefix=''){
  const s=lstatSync(dir);assert.ok(s.isDirectory()&&!s.isSymbolicLink());
  for(const n of readdirSync(dir).sort()){
   assert.ok(/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(n),'unreviewed artifact name');
   const p=join(dir,n),r=prefix+n,st=lstatSync(p);
   assert.ok(!st.isSymbolicLink());if(st.isDirectory())walk(p,r+'/');else{
    assert.ok(st.isFile()&&st.size<=25*1024*1024);
    assert.ok(!/^(?:server|functions|node_modules|api)(?:\/|$)|(?:^|\/)(?:_worker\.js|wrangler\.[^/]+|pnpm-lock\.yaml)$/.test(r));
    rows.push({path:r,bytes:st.size,sha256:digest(p)});
   }
  }
 }
 walk(directory);assert.ok(rows.length>0&&rows.length<=20000&&rows.some(r=>r.path==='index.html'));
 return {files:rows.length,bytes:rows.reduce((n,r)=>n+r.bytes,0),sha256:createHash('sha256').update(JSON.stringify(rows)).digest('hex')};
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
function build(args){
 const {id,action,install,browser}=args,p=profiles[id];
 assert.equal(process.version,'v'+p.node,'use Node '+p.node+' for '+id);
 verifiers[id](root);
 const work=mkdtempSync(join(tmpdir(),'pp-product-'));
 try{
  const stage=join(work,p.stage);cpSync(join(root,p.source),stage,{recursive:true});
  const cwd=join(stage,p.cwd),env=envFor(id),node=(...args)=>run(process.execPath,args,cwd,env);
  const pm=(...args)=>run('pnpm',args,cwd,env,2400000);
  if(p.pnpm){
   const tools=join(work,'tools');run('npm',['install','--prefix',tools,'--ignore-scripts','--no-audit','--no-fund','pnpm@'+p.pnpm],work,env);
   env.PATH=join(tools,'node_modules','.bin')+delimiter+(env.PATH??'');
   const v=spawnSync('pnpm',['--version'],{cwd,env,encoding:'utf8',timeout:30000});assert.equal(v.status,0);assert.equal(v.stdout.trim(),p.pnpm);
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
    node('scripts/native-free-static-csp.mjs',join(work,'candidate-headers.txt'));
    node('scripts/editor-browser-smoke.mjs','--static');node('scripts/export-cross-browser.mjs','--static');
   }
  }
  if(p.pnpm)assert.equal(digest(join(cwd,'pnpm-lock.yaml')),p.lockSha256,'lock drift');
  const output=join(cwd,p.output),summary=inventory(output);
  if(action==='build'){
   const dist=join(root,'dist');if(!existsSync(dist))mkdirSync(dist,{mode:0o755});
   const ds=lstatSync(dist);assert.ok(ds.isDirectory()&&!ds.isSymbolicLink(),'unsafe output root');
   const target=join(dist,id);assert.ok(!existsSync(target),'output exists; choose clean dist before rebuilding');
   const pending=mkdtempSync(join(dist,'.candidate-'));
   try{cpSync(output,join(pending,'public'),{recursive:true});assert.deepEqual(inventory(join(pending,'public')),summary);writeFileSync(join(pending,'candidate.json'),JSON.stringify({product:id,...summary,status:'candidate-not-release-approved'},null,2)+'\n',{flag:'wx'});assert.ok(!existsSync(target));renameSync(pending,target);}finally{if(existsSync(pending))rmSync(pending,{recursive:true,force:true});}
  }
  console.log('PRODUCT_WORKSPACE '+JSON.stringify({product:id,action,...summary,status:'candidate-not-release-approved'}));
 }finally{rmSync(work,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const args=parseArgs(process.argv.slice(2));if(args.action==='list')console.log(JSON.stringify(config,null,2));else build(args);}catch(e){console.error(e.message);process.exitCode=1;}
}
