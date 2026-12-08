// Bounded scoped-override compatibility probe; not full parent API equivalence.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readdirSync,readFileSync,realpathSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const expected=process.argv[2];
assert.ok(process.argv.length===3&&['10.2.6','11.0.10'].includes(expected),'explicit expected version required');
const store=resolve('node_modules/.pnpm');
const parents=readdirSync(store).filter(n=>/^readdir-glob@3\.0\.0(?:_|$)/.test(n));
assert.ok(parents.length>0&&parents.length<=8,'unexpected parent inventory');
for(const entry of parents){
 const parent=realpathSync(join(store,entry,'node_modules/readdir-glob'));
 const meta=JSON.parse(readFileSync(join(parent,'package.json'),'utf8'));
 assert.equal(meta.version,'3.0.0');
 assert.equal(meta.dependencies.minimatch,'^10.2.2','parent range changed; re-review required');
 const require=createRequire(join(parent,'package.json'));
 const resolved=require.resolve('minimatch');
 let dir=resolve(resolved,'..'),version;
 for(let i=0;i<12;i++){
  try{const m=JSON.parse(readFileSync(join(dir,'package.json'),'utf8'));if(m.name==='minimatch'){version=m.version;break;}}catch{}
  dir=resolve(dir,'..');
 }
 assert.equal(version,expected,'unexpected parent-resolved version');
 const mm=require('minimatch');
 assert.equal(typeof mm.Minimatch,'function');
 assert.equal(new mm.Minimatch('**/*.txt').match('nested/b.txt'),true);
 assert.equal(new mm.Minimatch('**/*.txt').match('nested/b.bin'),false);
 const readdirGlob=require(parent);
 assert.equal(typeof readdirGlob,'function');
 const root=mkdtempSync(join(tmpdir(),'dp-glob-'));
 try{
  mkdirSync(join(root,'nested'));
  writeFileSync(join(root,'a.txt'),'a');
  writeFileSync(join(root,'nested/b.txt'),'b');
  writeFileSync(join(root,'nested/c.bin'),'c');
  writeFileSync(join(root,'.hidden.txt'),'h');
  const matches=await new Promise((ok,fail)=>{
   const seen=[];const glob=readdirGlob(root,{pattern:'**/*.txt',nodir:true,dot:false});
   assert.ok(glob&&typeof glob.on==='function'&&typeof glob.once==='function','factory did not return event emitter');
   const timer=setTimeout(()=>fail(Error('glob probe timeout')),10000);
   glob.on('match',m=>{if(typeof m?.relative!=='string'){clearTimeout(timer);fail(Error('unexpected match shape'));return;}seen.push(m.relative);});
   glob.once('error',e=>{clearTimeout(timer);fail(e);});
   glob.once('end',()=>{clearTimeout(timer);ok(seen.sort());});
  });
  assert.deepEqual(matches,['a.txt','nested/b.txt']);
  console.log('MINIMATCH_PARENT_PROBE '+JSON.stringify({parent:'readdir-glob',parentVersion:meta.version,declaredRange:meta.dependencies.minimatch,resolvedVersion:version,fixtureMatches:matches.length,status:'bounded-compatibility-only'}));
 }finally{rmSync(root,{recursive:true,force:true});}
}
