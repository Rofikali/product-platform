import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {canonicalAppPaths,originalPath,archivePrefix,archives,verifyCanonicalRoot} from './canonical-root-workspace.mjs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readPublicBundle,bundlePath} from './public-transfer-verify.mjs';
import {assertAppPath,appIds} from './current-app-source.mjs';
import {verifyLanguageBaseline,languageReceipt} from './public-language-baseline.mjs';
import {verifyDesignBaseline,designReceipt} from './public-design-baseline.mjs';
import {verifyImgengineBaseline,imgengineReceipt} from './public-imgengine-free-baseline.mjs';
import {readAccountingCandidate,verifyAccountingPaths} from './accounting-candidate-source.mjs';
const names=['imgengine','language-platform','design-platform'];
const sha=/^[0-9a-f]{40}$/;
export function verifyPortfolio(config,manifest,tracked,verifiedPaths=[],accountingPaths=[]){
 verifyAccountingPaths(accountingPaths);
 if(config.status!=='public-monorepo-maintainable-workspace')assert.equal(accountingPaths.length,0,'accounting candidate requires maintainable mode');
 assert.ok(['public-federated-no-import','public-monorepo-reviewed-import','public-monorepo-language-baseline','public-monorepo-language-design-baselines','public-monorepo-three-baselines','public-monorepo-canonical-workspace','public-monorepo-maintainable-workspace'].includes(config.status));
 assert.ok(config.publicImportKeySha256==null||/^[0-9a-f]{64}$/.test(config.publicImportKeySha256));
 assert.equal(config.visibility,'public');
 assert.equal(config.paidServicesAuthorized,false);
 assert.equal(config.sourceTransferAuthorized,false);
 assert.deepEqual(config.products.map(p=>p.name),names);
 for(const p of config.products){
  assert.equal(p.repo,'Rofikali/'+p.name);
  assert.equal(p.release,'independent');
  assert.equal(p.worker,p.name);
 }
 const pins=manifest.trimEnd().split('\n').map(line=>line.split('\t'));
 assert.deepEqual(pins.map(p=>p[0]),names);
 for(const p of pins){assert.equal(p.length,3);assert.match(p[1],sha);assert.match(p[2],sha);}
 assert.ok(!tracked.some(p=>/^products(?:\/|$)/.test(p)||p==='migration/transfer-receipt.json'),'private transfer artifacts forbidden');
 const imported=tracked.filter(p=>/^apps(?:\/|$)/.test(p)||p===bundlePath||p===languageReceipt||p===designReceipt||p===imgengineReceipt).sort();
 if(config.status==='public-federated-no-import')assert.deepEqual(imported,[]);
 else if(config.status==='public-monorepo-maintainable-workspace'){
  assert.ok(verifiedPaths.length>0&&verifiedPaths.length<=4096&&new Set(verifiedPaths).size===verifiedPaths.length);
  assert.deepEqual([...new Set(verifiedPaths.map(assertAppPath))].sort(),appIds);
  assert.deepEqual(imported,[languageReceipt,designReceipt,imgengineReceipt,...verifiedPaths,...accountingPaths].sort(),'current verified app paths only');
  assert.deepEqual(tracked.filter(p=>p.startsWith(archivePrefix)).sort(),Object.keys(archives).map(originalPath).sort());
 }
 else if(config.status==='public-monorepo-canonical-workspace'){
  assert.equal(verifiedPaths.length,261);assert.deepEqual(imported,[languageReceipt,designReceipt,imgengineReceipt,...canonicalAppPaths(verifiedPaths)].sort());
  assert.deepEqual(tracked.filter(p=>p.startsWith(archivePrefix)).sort(),Object.keys(archives).map(originalPath).sort());
 }
 else if(config.status==='public-monorepo-three-baselines'){
  assert.equal(verifiedPaths.length,261);assert.deepEqual(imported,[languageReceipt,designReceipt,imgengineReceipt,...verifiedPaths].sort(),'exact three reviewed baselines only');
 }
 else if(config.status==='public-monorepo-language-design-baselines'){
  assert.equal(verifiedPaths.length,127);assert.deepEqual(imported,[languageReceipt,designReceipt,...verifiedPaths].sort(),'exact reviewed Language and Design baselines only');
 }
 else if(config.status==='public-monorepo-language-baseline'){
  assert.equal(verifiedPaths.length,43);assert.deepEqual(imported,[languageReceipt,...verifiedPaths].sort(),'exact reviewed Language baseline only');
 }
 else{
  assert.match(config.publicImportKeySha256,/^[0-9a-f]{64}$/);assert.ok(verifiedPaths.length>0);
  assert.deepEqual(imported,[bundlePath,...verifiedPaths].sort(),'only exact verified public baseline allowed');
 }
 return pins.map(([name,commit,tree])=>({name,commit,tree}));
}
export function verifyLiveHeads(pins,fetchHead){
 const drift=[];
 for(const p of pins){
  const head=fetchHead(p.name);
  assert.match(head,sha,'invalid/unavailable source head');
  if(head!==p.commit)drift.push(p.name);
  console.log('SOURCE_HEAD '+JSON.stringify({name:p.name,pinned:p.commit,observed:head,status:head===p.commit?'matches':'review-required'}));
 }
 assert.equal(drift.length,0,'source drift requires explicit review: '+drift.join(', '));
}
function main(){
 const root=fileURLToPath(new URL('../',import.meta.url));
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--live');
 const command=(bin,args)=>execFileSync(bin,args,{cwd:root,encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']});
 const config=JSON.parse(readFileSync(join(root,'engineering/public-portfolio.json'),'utf8'));
 const tracked=command('git',['ls-files','-z']).split('\0').filter(Boolean);
 let verified=[];
 if(config.status==='public-monorepo-maintainable-workspace'){
  const {current,historical}=verifyCanonicalRoot(root);
  assert.equal(Object.values(historical.records).reduce((n,rows)=>n+rows.length,0),261);
  verified=Object.values(current).flat().map(r=>r.path);
 }else if(config.status==='public-monorepo-reviewed-import'||config.status==='public-monorepo-language-baseline'||config.status==='public-monorepo-language-design-baselines'||config.status==='public-monorepo-three-baselines'||config.status==='public-monorepo-canonical-workspace'){
  if(config.status==='public-monorepo-reviewed-import'&&process.env.GITHUB_EVENT_NAME==='pull_request'){
   const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')),base=event.pull_request.base.sha;
   assert.match(base,sha);
   const previous=JSON.parse(command('git',['show',base+':engineering/public-portfolio.json']));
   assert.equal(previous.publicImportKeySha256,config.publicImportKeySha256,'register trusted owner key in reviewed base before import');
  }
  const records=['public-monorepo-three-baselines','public-monorepo-canonical-workspace'].includes(config.status)?[...verifyLanguageBaseline(root),...verifyDesignBaseline(root),...verifyImgengineBaseline(root)]:config.status==='public-monorepo-language-design-baselines'?[...verifyLanguageBaseline(root),...verifyDesignBaseline(root)]:config.status==='public-monorepo-language-baseline'?verifyLanguageBaseline(root):readPublicBundle(root,config.publicImportKeySha256);
  const index=new Map(command('git',['ls-files','--stage','-z','--','apps','migration/original-workspace']).split('\0').filter(Boolean).map(line=>{
   const m=/^([0-9]{6}) ([0-9a-f]{40}) 0\t(.+)$/.exec(line);assert.ok(m,'invalid staged app entry');return [m[3],{mode:m[1],sha:m[2]}];
  }));
  for(const rec of records)assert.deepEqual(index.get(config.status==='public-monorepo-canonical-workspace'?originalPath(rec.path):rec.path),{mode:rec.mode,sha:rec.sha},'staged source parity mismatch');
  verified=records.map(r=>r.path);
 }
 const pins=verifyPortfolio(config,readFileSync(join(root,'migration/sources.tsv'),'utf8'),tracked,verified,config.status==='public-monorepo-maintainable-workspace'?readAccountingCandidate(root).map(r=>r.path):[]);
 if(args.length)verifyLiveHeads(pins,name=>{
  try{return command('gh',['api','repos/Rofikali/'+name+'/git/refs/heads/main','--jq','.object.sha']).trim();}
  catch{throw Error('source metadata unavailable; inspect authentication locally');}
 });
 console.log('Public portfolio boundary verified; no production release authorization.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
