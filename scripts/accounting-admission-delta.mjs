import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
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
// Construct an experimental additive lock, retaining all original resolution
// contexts, including now-unused ones. Never rewrite an existing dependency.
// pnpm frozen installation and actual acceptance must independently prove this
// candidate usable; textual comparison alone does not prove graph validity.
export function verifyAdmissionReceipt(receipt,expected){
 assert.ok(receipt&&typeof receipt==='object'&&!Array.isArray(receipt),'missing admission receipt');
 assert.deepEqual(Object.keys(receipt).sort(),['accountingSourceSha256','checkoutCommit','lockSha256','node','pnpm','policySha256','publicationAuthorized','schema','status']);
 assert.equal(receipt.schema,1);assert.equal(receipt.status,'isolated-accounting-not-canonical-admission');assert.equal(receipt.publicationAuthorized,false);
 assert.match(expected.checkoutCommit,/^[a-f0-9]{40}$/);
 for(const key of ['lockSha256','policySha256','accountingSourceSha256'])assert.match(expected[key],/^[a-f0-9]{64}$/);
 for(const key of ['checkoutCommit','node','pnpm','lockSha256','policySha256','accountingSourceSha256'])assert.equal(receipt[key],expected[key],'admission receipt mismatch: '+key);
 return receipt;
}
export function preserveAdmission(baseLock,candidateLock,basePolicy,candidatePolicy){
 const report=inspectAdmission(baseLock,candidateLock,basePolicy,candidatePolicy);
 assert.deepEqual(report.drift.importers.removed,[],'cannot preserve removed importers');
 assert.ok(report.drift.importers.changed.every(k=>['apps/design-platform/web','apps/imgengine-free'].includes(k)),'unexpected importer drift');
 for(const name of ['packages','snapshots'])assert.deepEqual(report.drift[name].changed,[],'conflicting existing '+name+' blocks');
 assert.deepEqual(report.drift.packages.removed,[],'cannot preserve removed packages');
 const [,oldApp]=documents(baseLock),[,newApp]=documents(candidateLock);
 const app=[];
 for(const [name,section] of oldApp){
   if(!['importers','packages','snapshots'].includes(name)){app.push(section);continue;}
   const before=blocks(section,name),after=blocks(newApp.get(name),name);
   const added=[...after].filter(([k])=>!before.has(k)).map(([,v])=>v);
   app.push([name+':',...before.values(),...added].join('\n\n'));
 }
 // Tool bytes and unchanged sections must compare exactly; do not silently
 // change formats. Preserve original first document and scalar-section spacing.
 const prefix=baseLock.toString('utf8').split('\n---\n')[0];
 const originalApp=baseLock.toString('utf8').split('\n---\n')[1];
 const sectionStart=originalApp.indexOf('\nimporters:');
 assert.ok(sectionStart>0,'missing importers boundary');
 const reconstructed=Buffer.from(prefix+'\n---\n'+originalApp.slice(0,sectionStart)+'\n'+app.slice(-3).join('\n\n')+'\n');
 compareAdmission(baseLock,reconstructed,basePolicy,candidatePolicy);
 return reconstructed;
}

// Extend the accepted four-product lock without changing any pre-existing
// importer dependency (except the single exact PDF.js addition), package,
// snapshot, tool lock or shared policy section. This is candidate evidence,
// not dependency admission or a replacement for frozen installation/audit.
export function inspectPdfExtension(acceptedLock,proposedLock,version='6.5.438'){
 assert.equal(version,'6.5.438','unreviewed PDF.js version');
 const [oldTool,oldApp]=documents(acceptedLock),[newTool,newApp]=documents(proposedLock);
 assert.deepEqual(newTool,oldTool,'tool lock drift');
 assert.deepEqual([...newApp.keys()],[...oldApp.keys()],'application lock section drift');
 for(const k of ['lockfileVersion','settings','catalogs','overrides'])assert.equal(newApp.get(k),oldApp.get(k),k+' drift');
 const counts={},drift={};
 for(const k of ['importers','packages','snapshots']){
   const before=blocks(oldApp.get(k),k),after=blocks(newApp.get(k),k);
   if(k==='importers'){
     assert.ok(before.has(account)&&after.has(account),'Accounting importer missing');
     assert.deepEqual([...after.keys()].sort(),[...before.keys()].sort(),'unexpected importer change');
     const proposed=after.get(account);
     const exact='      pdfjs-dist:\n        specifier: '+version+'\n        version: '+version;
     const lines=proposed.split('\n'),offset=lines.indexOf('      pdfjs-dist:');
     assert.ok(offset>0&&lines.slice(offset,offset+3).join('\n')===exact,'PDF.js importer must be exact');
     assert.ok(lines.lastIndexOf('      pdfjs-dist:')===offset,'duplicate PDF.js importer');
     assert.ok(offset>lines.indexOf('    dependencies:')&&(lines.indexOf('    devDependencies:')<0||offset<lines.indexOf('    devDependencies:')),'PDF.js must be runtime dependency');
     lines.splice(offset,3);
     after.set(account,lines.join('\n'));
   }
   const removed=[...before.keys()].filter(x=>!after.has(x)).sort();
   const changed=[...before.keys()].filter(x=>after.has(x)&&before.get(x)!==after.get(x)).sort();
   const added=[...after.keys()].filter(x=>!before.has(x)).sort();
   counts[k]={existing:before.size,added:added.length,addedKeys:added};drift[k]={removed,changed};
 }
 assert.ok(counts.packages.addedKeys.includes('pdfjs-dist@'+version),'PDF.js package not added');
 assert.ok(counts.snapshots.addedKeys.includes('pdfjs-dist@'+version),'PDF.js snapshot not added');
 const additive=Object.values(drift).every(d=>!d.removed.length&&!d.changed.length);
 return {schema:1,status:additive?'additive-pdf-candidate-not-admitted':'blocked-existing-dependency-drift',additive,acceptedLockSha256:sha(acceptedLock),proposedLockSha256:sha(proposedLock),counts,drift,publicationAuthorized:false};
}


// Construct a separate proposal using the already reviewed peer-preservation
// policy. Raw pnpm output stays available for review. Never replace accepted
// imports other than the exact PDF addition or rewrite any existing block.
export function preservePdfExtension(acceptedLock,generatedLock,version='6.5.438'){
 const raw=inspectPdfExtension(acceptedLock,generatedLock,version);
 assert.deepEqual(raw.drift.importers.removed,[],'removed importer');
 assert.ok(raw.drift.importers.changed.every(k=>['apps/design-platform/web','apps/imgengine-free'].includes(k)),'unexpected importer drift');
 assert.deepEqual(raw.drift.packages.removed,[],'removed existing package');
 for(const k of ['packages','snapshots'])assert.deepEqual(raw.drift[k].changed,[],'conflicting existing '+k+' blocks');
 if(raw.additive)return Buffer.from(generatedLock);
 const [,oldApp]=documents(acceptedLock),[,newApp]=documents(generatedLock);
 assert.deepEqual([...oldApp.keys()],['lockfileVersion','settings','catalogs','overrides','importers','packages','snapshots']);
 const sections=[];
 for(const k of ['importers','packages','snapshots']){
   const before=blocks(oldApp.get(k),k),after=blocks(newApp.get(k),k);
   const retained=[...before].map(([key,body])=>k==='importers'&&key===account?after.get(key):body);
   const added=[...after].filter(([key])=>!before.has(key)).map(([,body])=>body);
   sections.push([k+':',...retained,...added].join('\n\n'));
 }
 const [prefix,app]=acceptedLock.toString('utf8').split('\n---\n');
 const start=app.indexOf('\nimporters:');assert.ok(start>0,'missing importers boundary');
 const result=Buffer.from(prefix+'\n---\n'+app.slice(0,start)+'\n'+sections.join('\n\n')+'\n');
 assert.ok(inspectPdfExtension(acceptedLock,result,version).additive,'preserved proposal not additive');
 return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2),report=args[0]==='--report';
 if(args[0]==='--preserve'){
   assert.equal(args.length,6);
   const inputs=args.slice(1,5).map(p=>readFileSync(p));
   const lock=preserveAdmission(...inputs);
   writeFileSync(args[5],lock,{flag:'wx'});
   console.log('ACCOUNTING_PRESERVED_LOCK '+JSON.stringify(compareAdmission(inputs[0],lock,inputs[2],inputs[3])));
   process.exit(0);
 }
 const paths=report?args.slice(1):args;
 assert.equal(paths.length,4);
 const inputs=paths.map(p=>readFileSync(p));
 const result=inspectAdmission(...inputs);
 console.log('ACCOUNTING_ADMISSION_DELTA '+JSON.stringify(result));
 // Report mode is isolated candidate evidence only. The strict default is
 // mandatory for additive canonical admission and exits nonzero on drift.
 if(!report)assert.ok(result.additive,'canonical admission blocked: existing dependency drift');
}
