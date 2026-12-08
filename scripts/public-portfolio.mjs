import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const names=['imgengine','language-platform','design-platform'];
const sha=/^[0-9a-f]{40}$/;
export function verifyPortfolio(config,manifest,tracked){
 assert.equal(config.status,'public-federated-no-import');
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
 assert.ok(!tracked.some(p=>/^(?:apps|products)(?:\/|$)/.test(p)||p==='migration/transfer-receipt.json'),'public portfolio cannot contain imported product trees or transfer receipt');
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
 const pins=verifyPortfolio(config,readFileSync(join(root,'migration/sources.tsv'),'utf8'),command('git',['ls-files','-z']).split('\0').filter(Boolean));
 if(args.length)verifyLiveHeads(pins,name=>{
  try{return command('gh',['api','repos/Rofikali/'+name+'/git/refs/heads/main','--jq','.object.sha']).trim();}
  catch{throw Error('source metadata unavailable; inspect authentication locally');}
 });
 console.log('Public federated portfolio verified; no product import or release authorization.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
