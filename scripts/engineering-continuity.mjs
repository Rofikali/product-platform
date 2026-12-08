import assert from 'node:assert/strict';
import {readdirSync,readFileSync,lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const rootDocs=['AGENTS.md','README.md','skills.md','next.md'];
const prefix='docs/engineering/handoff/';
const idPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const statuses=new Set(['proposed','in-progress','verified','blocked','superseded']);
const checks=new Set(['passed','failed','not-run','unavailable','pending']);
const nextStates=new Set(['pending','eligible','blocked','completed']);
const nonempty=v=>typeof v==='string'&&v.trim().length>0&&v.length<=8192;
function fields(o,names){assert.ok(o&&typeof o==='object'&&!Array.isArray(o));for(const n of names)assert.ok(nonempty(o[n]),'missing/invalid '+n);}
function list(v,fn){assert.ok(Array.isArray(v)&&v.length>0&&v.length<=200,'invalid record list');v.forEach(fn);}
export function verifyRecord(name,r){
 fields(r,['id','date','status','scope','baseline','objective','rollback']);
 assert.ok(idPattern.test(r.id)&&name===r.id+'.json','record filename mismatch');
 assert.match(r.date,/^\d{4}-\d{2}-\d{2}$/);
 assert.equal(new Date(r.date+'T00:00:00.000Z').toISOString().slice(0,10),r.date);
 assert.ok(statuses.has(r.status),'invalid record status');
 list(r.changes,x=>assert.ok(nonempty(x)));
 list(r.decisions,x=>fields(x,['decision','reason']));
 list(r.verification,x=>{fields(x,['status','claim','evidence']);assert.ok(checks.has(x.status));});
 list(r.risks,x=>assert.ok(nonempty(x)));
 list(r.next,x=>{fields(x,['task','status','owner','acceptance']);assert.ok(nextStates.has(x.status));});
 if(r.status==='verified')assert.ok(r.verification.some(x=>x.status==='passed'),'verified record needs passed evidence');
 return r.id;
}
export function verifyChanges(paths,addedRecords){
 const changed=new Set(paths);
 // Treat all paths other than documentation/Markdown as implementation, including
 // workflow/config changes and deletions. Unknown paths fail closed.
 const implementation=paths.some(p=>!p.startsWith('docs/')||!p.endsWith('.md')&&!p.startsWith(prefix));
 const substantive=implementation&&paths.some(p=>!rootDocs.includes(p)&&!(p.startsWith('docs/')&&p.endsWith('.md'))&&!p.startsWith(prefix));
 if(!substantive)return;
 for(const p of rootDocs)assert.ok(changed.has(p),'implementation PR must update '+p);
 assert.ok(addedRecords.some(p=>p.startsWith(prefix)&&idPattern.test(p.slice(prefix.length,-5))&&p.endsWith('.json')),'implementation PR needs a new handoff record');
}
function main(){
 const dir=resolve(new URL('../docs/engineering/handoff/',import.meta.url).pathname);
 const names=readdirSync(dir).sort();assert.ok(names.length>0);
 for(const name of names){
  const path=join(dir,name),stat=lstatSync(path);
  assert.ok(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=256*1024,'invalid handoff file');
  verifyRecord(name,JSON.parse(readFileSync(path,'utf8')));
 }
 if(process.argv.length===4){
  const read=p=>readFileSync(p,'utf8').split('\0').filter(Boolean);
  verifyChanges(read(process.argv[2]),read(process.argv[3]));
 }else assert.equal(process.argv.length,2);
 console.log('Engineering continuity: '+names.length+' structured record(s) validated; factual review remains required.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
