import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const limit=1024*1024, account='apps/accounting-platform';
const sha=b=>createHash('sha256').update(b).digest('hex');
// This is deliberately a strict textual comparison of pinned pnpm 12 output,
// not a general YAML parser. Unexpected layout fails closed. Frozen install,
// audit and actual browser acceptance remain separate mandatory checks.
function documents(input){
 assert.ok(Buffer.isBuffer(input)&&input.length>0&&input.length<=limit,'lock byte budget');
 const text=input.toString('utf8');
 assert.deepEqual(Buffer.from(text),input,'invalid UTF-8');
 assert.ok(!text.includes('\r')&&text.startsWith('---\n')&&text.endsWith('\n'),'unexpected lock encoding');
 const docs=text.slice(4).split('\n---\n');
 assert.equal(docs.length,2,'expected two pnpm lock documents');
 return docs.map(doc=>{
   const sections=new Map();
   let key='',lines=[];
   const flush=()=>{if(key){assert.ok(!sections.has(key),'duplicate section');sections.set(key,lines.join('\n').trimEnd());}};
   for(const line of doc.split('\n')){
     if(/^[a-zA-Z][a-zA-Z0-9]*:/.test(line)){flush();key=line.slice(0,line.indexOf(':'));lines=[line];}
     else {assert.ok(key&&(!line||line.startsWith(' ')),'unexpected lock line');lines.push(line);}
   }
   flush();assert.equal(sections.get('lockfileVersion'),"lockfileVersion: '9.0'");
   return sections;
 });
}
function blocks(section,name){
 assert.equal(typeof section,'string');
 const lines=section.split('\n');
 assert.equal(lines.shift(),name+':');
 const out=new Map();
 let key='',body=[];
 const flush=()=>{if(key){assert.ok(!out.has(key),'duplicate '+name+' key');out.set(key,body.join('\n').trimEnd());}};
 // pnpm emits long peer-qualified snapshot keys using YAML explicit-key
 // notation: "  ? 'key'" followed by "  : dependencies:".
 // Admit exactly this observed spelling, not arbitrary YAML constructs.
 let awaitingValue=false;
 for(const line of lines){
   if(awaitingValue){
     assert.ok(/^  : (?:dependencies:|optionalDependencies:|\{\})$/.test(line),'unexpected explicit snapshot value');
     body.push(line);awaitingValue=false;continue;
   }
   if(name==='snapshots'&&/^  \? '[^'\r\n]+'$/.test(line)){
     flush();key=line.slice(4);body=[line];awaitingValue=true;
   }else if(/^  \S.*:$/.test(line)||/^  \S.*: \{\}$/.test(line)){
     assert.ok(!line.startsWith('  ? ')&&!line.startsWith('  : '),'unexpected explicit key');
     flush();key=line.trim().replace(/: ?(?:\{\})?$/,'');body=[line];
   }else{assert.ok(!line||key&&line.startsWith('    '),'unexpected '+name+' layout');body.push(line);}
 }
 assert.ok(!awaitingValue,'missing explicit snapshot value');
 flush();return out;
}
export function inspectAdmission(baseLock,candidateLock,basePolicy,candidatePolicy){
 const old=JSON.parse(basePolicy.toString('utf8')),next=JSON.parse(candidatePolicy.toString('utf8'));
 assert.deepEqual(old.packages,['packages/*','apps/imgengine-free','apps/design-platform/web','apps/language-platform']);
 assert.deepEqual(next,{...old,packages:[...old.packages,account]},'workspace policy must add only Accounting');
 const [oldTool,oldApp]=documents(baseLock),[newTool,newApp]=documents(candidateLock);
 assert.deepEqual(newTool,oldTool,'pnpm tool lock changed');
 assert.deepEqual([...newApp.keys()],[...oldApp.keys()],'application lock section drift');
 assert.deepEqual([...oldApp.keys()],['lockfileVersion','settings','catalogs','overrides','importers','packages','snapshots']);
 for(const k of ['lockfileVersion','settings','catalogs','overrides'])assert.equal(newApp.get(k),oldApp.get(k),k+' drift');
 const counts={},drift={};
 for(const k of ['importers','packages','snapshots']){
   const before=blocks(oldApp.get(k),k),after=blocks(newApp.get(k),k);
   const removed=[...before.keys()].filter(x=>!after.has(x)).sort();
   const changed=[...before.keys()].filter(x=>after.has(x)&&before.get(x)!==after.get(x)).sort();
   const added=[...after.keys()].filter(x=>!before.has(x)).sort();
   if(k==='importers')assert.deepEqual(added,[account],'unexpected importer addition');
   counts[k]={existing:before.size,added:added.length,addedKeys:added};
   drift[k]={removed,changed};
 }
 const additive=Object.values(drift).every(d=>!d.removed.length&&!d.changed.length);
 return {schema:1,status:additive?'additive-candidate-not-canonical-admission':'blocked-existing-dependency-drift',additive,baseLockSha256:sha(baseLock),candidateLockSha256:sha(candidateLock),basePolicySha256:sha(basePolicy),candidatePolicySha256:sha(candidatePolicy),counts,drift,publicationAuthorized:false};
}
export function compareAdmission(...inputs){
 const result=inspectAdmission(...inputs);
 assert.ok(result.additive,'canonical admission blocked: existing dependency drift');
 return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2),report=args[0]==='--report';
 const paths=report?args.slice(1):args;
 assert.equal(paths.length,4);
 const inputs=paths.map(p=>readFileSync(p));
 const result=inspectAdmission(...inputs);
 console.log('ACCOUNTING_ADMISSION_DELTA '+JSON.stringify(result));
 // Report mode is isolated candidate evidence only. The strict default is
 // mandatory for additive canonical admission and exits nonzero on drift.
 if(!report)assert.ok(result.additive,'canonical admission blocked: existing dependency drift');
}
