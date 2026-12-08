import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,cpSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {digest,gitBlobId} from './scoped-transfer-lib.mjs';
import {assessAudit} from './shared-dependency-audit.mjs';
import {remediationSummary} from './advisory-remediation.mjs';
import {inventoryInstalled,githubLead} from './dependency-notice-review.mjs';
import {collectParentLeads} from './dependency-parent-leads.mjs';
import {verifyNoticeGapBinding} from './notice-gap-binding.mjs';
const root=resolve(new URL('..',import.meta.url).pathname);
const json=p=>JSON.parse(readFileSync(p));
const read=p=>json(join(root,p));
const config=read('engineering/dependencies/product-reconciliation.json');
const target=read('engineering/dependencies/targets.json');
const dev=read('engineering/dependencies/dev-targets.json');
const work=resolve(process.argv[2]??'');
assert.ok(process.argv.length===4&&['originals','candidate','design-remediation','design-standardized'].includes(process.argv[3]));
assert.ok(!work.startsWith(root+'/')&&work!==root,'external temp directory required');
const mode=process.argv[3];
const tools=join(work,'tools'),originals=join(work,'originals');
mkdirSync(tools,{recursive:true});mkdirSync(originals,{recursive:true});
function cmd(bin,args,cwd,options={}){
 const r=spawnSync(bin,args,{cwd,encoding:'utf8',timeout:240000,maxBuffer:32*1024*1024,env:{...process.env,CI:'true'},...options});
 if(r.error||r.signal||r.status!==0)throw Error('command failed: '+bin+' '+args[0]+'; status '+r.status);
 return r.stdout.trim();
}
function manager(version){
 const dir=join(tools,version);mkdirSync(dir,{recursive:true});
 cmd('npm',['install','--prefix',dir,'--ignore-scripts','--no-audit','--no-fund','pnpm@'+version],dir);
 const bin=join(dir,'node_modules/.bin/pnpm');assert.equal(cmd(bin,['--version'],dir),version);return bin;
}
function audit(bin,cwd,{details=false}={}){
 const r=spawnSync(bin,['audit','--json'],{cwd,encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024,env:{...process.env,CI:'true'}});
 assert.ok(!r.error&&!r.signal,'audit unavailable');
 const a=details?remediationSummary(r.stdout,r.status):assessAudit(r.stdout,r.status,{release:true});
 const {blocked,...rest}=a;return {...rest,publicationThresholdBlocked:blocked};
}
for(const s of config.sources){
 const pin=target.sources.find(x=>x.name===s.name);assert.equal(s.commit,pin.commit);
 const inv=read('migration/scope/'+s.name+'.json');assert.equal(inv.commit,s.commit);
 const dir=join(originals,s.name);mkdirSync(dir,{recursive:true});
 for(const f of s.files){
  assert.ok(['package.json','pnpm-lock.yaml','pnpm-workspace.yaml'].includes(f.path));
  assert.equal(inv.entries.find(e=>e[0]===s.dir+f.path)?.[2],f.sha);
  const url='https://raw.githubusercontent.com/Rofikali/'+s.name+'/'+s.commit+'/'+s.dir+f.path;
  cmd('curl',['--fail','--silent','--show-error','--max-time','60','--proto','=https',url,'-o',join(dir,f.path)],dir);
  assert.equal(gitBlobId(readFileSync(join(dir,f.path))),f.sha);
 }
 assert.equal(json(join(dir,'package.json')).packageManager,'pnpm@'+s.pnpm);
}
if(mode==='originals'){
 for(const s of config.sources){
  const dir=join(originals,s.name),bin=manager(s.pnpm),lock=readFileSync(join(dir,'pnpm-lock.yaml'));
  const p=json(join(dir,'package.json'));
  if(!Object.keys(p.dependencies??{}).length&&!Object.keys(p.devDependencies??{}).length&&!Object.keys(p.optionalDependencies??{}).length){
   assert.ok(/^importers:\s+\.: \{\}\s*$/m.test(lock.toString()),'unexpected empty lock');
   console.log('ORIGINAL '+s.name+' '+JSON.stringify({status:'empty-application-lock-no-audit-required',deploymentTooling:'not-covered'}));continue;
  }
  const result=audit(bin,dir,{details:true});
  assert.deepEqual(readFileSync(join(dir,'pnpm-lock.yaml')),lock);
  console.log('ORIGINAL '+s.name+' '+JSON.stringify(result));
 }
 }else if(mode==='design-remediation'||mode==='design-standardized'){
 const s=config.sources.find(x=>x.name==='design-platform');
 const p=json(join(originals,s.name,'package.json'));
 const originalDirect={dependencies:p.dependencies,devDependencies:p.devDependencies,optionalDependencies:p.optionalDependencies};
 assert.deepEqual(p.pnpm,{overrides:{'node-forge':'1.4.2','@mapbox/node-pre-gyp>tar':'8.0.2'}});
 const ws=join(work,mode);mkdirSync(ws);
 const bin=manager(target.versions.pnpm);
 delete p.scripts;delete p.pnpm;p.packageManager='pnpm@'+target.versions.pnpm;
 assert.deepEqual({dependencies:p.dependencies,devDependencies:p.devDependencies,optionalDependencies:p.optionalDependencies},originalDirect);
 if(mode==='design-standardized'){
  const versions={nuxt:target.versions.nuxt,vue:target.versions.vue,...dev.versions};
  for(const group of ['dependencies','devDependencies','optionalDependencies'])for(const name of Object.keys(p[group]??{})){
   assert.ok(Object.hasOwn(versions,name),'unreviewed direct dependency');
   p[group][name]=versions[name];
  }
 }
 const direct={dependencies:p.dependencies,devDependencies:p.devDependencies,optionalDependencies:p.optionalDependencies};
 const manifest=JSON.stringify(p,null,2)+'\n';
 writeFileSync(join(ws,'package.json'),manifest);
 const policy={packages:[],overrides:{'node-forge':'1.4.4','@mapbox/node-pre-gyp>tar':'8.0.2'},strictPeerDependencies:true,ignoreScripts:true,allowBuilds:{},minimumReleaseAgeStrict:true};
 const policyBytes=JSON.stringify(policy,null,2)+'\n';
 writeFileSync(join(ws,'pnpm-workspace.yaml'),policyBytes);
 // Retain the exact canonical parent-scoped tar override for diagnostics only; no new forced major override.
 cmd(bin,['install','--lockfile-only','--no-frozen-lockfile','--ignore-scripts'],ws);
 assert.equal(readFileSync(join(ws,'pnpm-workspace.yaml'),'utf8'),policyBytes,'unreviewed workspace policy mutation');
 const lock=readFileSync(join(ws,'pnpm-lock.yaml'));
 assert.ok(!/minimumReleaseAgeExclude|auditConfig|ignoreCves|ignoreGhsas/.test(lock.toString()),'unreviewed waiver');
 cmd(bin,['install','--frozen-lockfile','--ignore-scripts'],ws);
 assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
 assert.equal(readFileSync(join(ws,'package.json'),'utf8'),manifest);
 assert.equal(readFileSync(join(ws,'pnpm-workspace.yaml'),'utf8'),policyBytes);
 for(const group of Object.values(direct))for(const [name,version] of Object.entries(group??{})){
  assert.match(version,/^[0-9]+\.[0-9]+\.[0-9]+$/);
  assert.equal(json(join(ws,'node_modules',name,'package.json')).version,version);
 }
 const records=inventoryInstalled(join(ws,'node_modules/.pnpm'));
 const watched=['cross-spawn','tar','minimatch','node-forge','terser'];
 const observed=Object.fromEntries(watched.map(name=>[name,records.filter(r=>r.name===name).map(r=>r.version).sort()]));
 const parentLeads=collectParentLeads(join(ws,'node_modules/.pnpm'),new Set(['tar','minimatch']));
 const result=audit(bin,ws,{details:true});
 console.log('DESIGN_REMEDIATION '+JSON.stringify({mode,sourceCommit:s.commit,lockSha256:digest(lock),packages:records.length,directPins:direct,observedLinuxVersions:observed,parentLeads,...result}));
 assert.equal(readFileSync(join(ws,'pnpm-workspace.yaml'),'utf8'),policyBytes);
 assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
}else{
 const ws=join(work,'candidate');mkdirSync(ws);
 const bin=manager(target.versions.pnpm);
 const catalog={nuxt:target.versions.nuxt,vue:target.versions.vue,'@nuxt/schema':target.versions.nuxt,'@vue/compiler-sfc':target.versions.vue,...dev.versions,wabt:read('engineering/dependencies/wasm-targets.json').wabt};
 const overrides={};
 for(const s of config.sources){
  const p=json(join(originals,s.name,'package.json'));
  const {overrides:local={},...unknown}=p.pnpm??{};assert.deepEqual(unknown,{});
  for(const [name,v] of Object.entries(local)){
   const value=['vue','@vue/server-renderer'].includes(name)?catalog.vue:v;
   if(overrides[name]&&overrides[name]!==value){
    assert.equal(name,'node-forge');assert.ok(['1.4.2','1.4.4'].includes(value)&&['1.4.2','1.4.4'].includes(overrides[name]));overrides[name]='1.4.4';
   }else overrides[name]=value;
  }
  delete p.scripts;delete p.pnpm;p.packageManager='pnpm@'+target.versions.pnpm;
  if(p.engines?.pnpm)p.engines.pnpm=target.versions.pnpm;
  for(const group of ['dependencies','devDependencies','optionalDependencies'])for(const k of Object.keys(p[group]??{}))if(Object.hasOwn(catalog,k))p[group][k]='catalog:';
  const dir=join(ws,'apps',s.name==='imgengine'?'imgengine-free':s.name==='design-platform'?'design-platform/web':s.name);mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'package.json'),JSON.stringify(p,null,2)+'\n');
 }
 const rootPackage=read('package.json');delete rootPackage.scripts;
 writeFileSync(join(ws,'package.json'),JSON.stringify(rootPackage,null,2)+'\n');
 for(const name of Object.keys(read('engineering/shared-workspace.json').packages)){
  const p=read('packages/'+name+'/package.json');delete p.scripts;
  const dir=join(ws,'packages',name);mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'package.json'),JSON.stringify(p,null,2)+'\n');
 }
 const policy={packages:['packages/*','apps/imgengine-free','apps/language-platform','apps/design-platform/web'],catalog,overrides,strictPeerDependencies:true,ignoreScripts:true,allowBuilds:{},minimumReleaseAgeStrict:true};
 const policyBytes=JSON.stringify(policy,null,2)+'\n';
 writeFileSync(join(ws,'pnpm-workspace.yaml'),policyBytes);
 cpSync(join(root,'pnpm-lock.yaml'),join(ws,'pnpm-lock.yaml'));
 cmd(bin,['install','--lockfile-only','--no-frozen-lockfile','--ignore-scripts'],ws);
 assert.equal(readFileSync(join(ws,'pnpm-workspace.yaml'),'utf8'),policyBytes,'unreviewed workspace policy mutation');
 const lock=readFileSync(join(ws,'pnpm-lock.yaml'));
 assert.ok(!/minimumReleaseAgeExclude|auditConfig|ignoreCves|ignoreGhsas/.test(lock.toString()),'unreviewed waiver');
 cmd(bin,['install','--frozen-lockfile','--ignore-scripts'],ws);
 assert.deepEqual(readFileSync(join(ws,'pnpm-lock.yaml')),lock);
 for(const path of ['apps/imgengine-free','apps/design-platform/web'])for(const name of ['nuxt','vue','typescript','vue-tsc','vitest']){
  assert.equal(json(join(ws,path,'node_modules',name,'package.json')).version,catalog[name]);
 }
 const records=inventoryInstalled(join(ws,'node_modules/.pnpm'));
 const licenses=Object.create(null);
 const missing=records.filter(x=>!x.notices.length);
 for(const x of records)licenses[x.license]=(licenses[x.license]??0)+1;
 const leads=[];
 for(const item of missing){
  let registry;
  try{
   const meta=JSON.parse(cmd('npm',['view',item.name+'@'+item.version,'name','version','license','repository','gitHead','--json','--registry=https://registry.npmjs.org/'],ws));
   registry=githubLead(meta,item);
  }catch{registry={status:'registry-metadata-unavailable'};}
  leads.push({...item,registry});
  console.log('NOTICE_REVIEW '+JSON.stringify(leads.at(-1)));
 }
 const report={status:'installed-notice-review-not-clearance',lockSha256:digest(lock),records,missingConventionalNotices:leads};
 const reportBytes=JSON.stringify(report,null,2)+'\n';
 writeFileSync(join(work,'candidate-notice-inventory.json'),reportBytes,{flag:'wx',mode:0o600});
 console.log('NOTICE_INVENTORY '+JSON.stringify({sha256:digest(Buffer.from(reportBytes)),identities:records.length,conventional:records.length-missing.length,alternativeLeads:missing.filter(x=>x.alternatives.length||x.readmeLeads.length).length,upstreamRequired:missing.filter(x=>!x.alternatives.length&&!x.readmeLeads.length).length}));
 const binding=verifyNoticeGapBinding(read('engineering/dependencies/notice-gap-binding.json'),read('engineering/dependencies/upstream-notice-review.json'),report,digest(Buffer.from(reportBytes)));
 console.log('NOTICE_GAP_BINDING '+JSON.stringify(binding));
 const result=audit(bin,ws);
 console.log('CANDIDATE '+JSON.stringify({lockSha256:digest(lock),packages:records.length,licenseCounts:licenses,missingConventionalNotices:missing.length,...result}));
 // No source builds; advisory findings remain diagnostic, not clearance.
 assert.equal(readFileSync(join(ws,'pnpm-workspace.yaml'),'utf8'),policyBytes);
}
