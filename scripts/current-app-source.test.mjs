import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {assertAppPath,parseIndex,readCurrentApps,summarizeCurrentApps,sourceDelta,referenceDelta,copyCurrentApps,verifyCopiedCurrentApps,validateCurrentSummary,scanCurrentApps} from './current-app-source.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
test('actual current source inventory is independent of historical receipt and reconciles reference delta',()=>{
 const products=readCurrentApps(root),summary=validateCurrentSummary(summarizeCurrentApps(products)),delta=referenceDelta(root,products);
 assert.equal(Object.values(summary).reduce((n,p)=>n+p.files,0),259+delta.added.length-delta.deleted.length);
 for(const path of Object.values(delta).flat())assert.doesNotThrow(()=>assertAppPath(path));
});
test('reviewed staged modifications, additions and deletions are representable; unsafe source is denied',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp-current-app-'));
 const git=(...args)=>execFileSync('git',args,{cwd:dir,stdio:['ignore','pipe','pipe']}).toString('utf8');
 const put=(p,c)=>{mkdirSync(dirname(join(dir,p)),{recursive:true});writeFileSync(join(dir,p),c);};
 const a='apps/imgengine-free/pages/index.vue',b='apps/language-platform/public/app.js',c='apps/design-platform/web/pages/index.vue',d='apps/imgengine-free/utils/new.ts',e='apps/imgengine-free/utils/old.ts';
 try{
  git('init','-q');for(const p of [a,b,c,e])put(p,'original');git('add','apps');
  const before=parseIndex(git('ls-files','--stage','-z','--','apps'));
  put(a,'edited');put(d,'new');rmSync(join(dir,e));git('add','-A','apps');
  const current=readCurrentApps(dir);assert.deepEqual(sourceDelta(before,current),{added:[d],modified:[a],deleted:[e]});
  const dest=join(dir,'copy');mkdirSync(dest);copyCurrentApps(current,dest);assert.equal(readFileSync(join(dest,a),'utf8'),'edited');assert.deepEqual(verifyCopiedCurrentApps(current,dest),summarizeCurrentApps(current));assert.throws(()=>copyCurrentApps(current,dest));
  writeFileSync(join(dest,a),'tampered');assert.throws(()=>verifyCopiedCurrentApps(current,dest),/byte drift/);writeFileSync(join(dest,a),'edited');
  const summary=summarizeCurrentApps(current);assert.throws(()=>validateCurrentSummary({...summary,'imgengine-free':{...summary['imgengine-free'],files:0}}));assert.throws(()=>validateCurrentSummary({...summary,extra:summary['imgengine-free']}));
  const unsafe=join(dir,'unsafe');mkdirSync(unsafe);symlinkSync(dest,join(unsafe,'apps'));assert.throws(()=>copyCurrentApps(current,unsafe));
  put(a,'unstaged');assert.throws(()=>readCurrentApps(dir),/byte drift/);put(a,'edited');
  put('apps/imgengine-free/utils/untracked.ts','x');assert.throws(()=>readCurrentApps(dir),/untracked app source/);rmSync(join(dir,'apps/imgengine-free/utils/untracked.ts'));
  for(const path of ['apps/other/public/index.html','apps/imgengine-free/../escape.js','apps/design-platform/web/server/api.ts','apps/language-platform/public/.env','apps/imgengine-free/utils/evil.rs','apps/imgengine-free/utils/evil.wasm','apps/design-platform/web/utils/package.json'])assert.throws(()=>assertAppPath(path));
  assert.throws(()=>parseIndex('120000 '+'a'.repeat(40)+' 0\t'+a+'\0'));
  git('add','-A','apps');git('-c','user.email=test@example.invalid','-c','user.name=Test','commit','-qm','fixture');
  const scan=scanCurrentApps(dir,{verify:()=>{},scan:(_work,stage)=>assert.equal(readFileSync(join(stage,a),'utf8'),'edited')});assert.equal(scan.publicationAuthorized,false);
  assert.throws(()=>scanCurrentApps(dir,{verify:()=>{},scan:()=>{throw Error('SCANNER_FINDING');}}),/SCANNER_FINDING/);
  assert.throws(()=>scanCurrentApps(dir,{verify:()=>{},scan:(_work,stage)=>writeFileSync(join(stage,a),'tampered')}),/byte drift/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
