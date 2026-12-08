import {readdirSync,lstatSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const identity=/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i;
const version=/^[0-9][a-z0-9.+-]{0,127}$/i;
const range=/^[0-9a-zA-Z.*<>=~^|+ -]{1,160}$/;
export function declaredParentLeads(p,watched){
 const rows=[];
 for(const group of ['dependencies','optionalDependencies','peerDependencies']){
  for(const [dependency,declared] of Object.entries(p[group]??{})){
   if(!watched.has(dependency))continue;
   assert.ok(typeof p.name==='string'&&p.name.length<=214&&identity.test(p.name));
   assert.ok(typeof p.version==='string'&&version.test(p.version));
   rows.push({parent:p.name,version:p.version,group,dependency,declared:typeof declared==='string'&&range.test(declared)?declared:null});
  }
 }
 return rows;
}
export function collectParentLeads(store,watched){
 const rows=new Map();
 const dirs=readdirSync(store).sort();
 assert.ok(dirs.length<=10000,'unexpected virtual store size');
 for(const name of dirs){
  const dir=join(store,name,'node_modules');
  let children;try{children=readdirSync(dir);}catch(e){if(['ENOENT','ENOTDIR'].includes(e.code))continue;throw e;}
  for(const child of children){
   const scope=join(dir,child),stat=lstatSync(scope);
   if(!stat.isDirectory()||stat.isSymbolicLink())continue;
   const paths=child.startsWith('@')?readdirSync(scope).map(x=>join(scope,x)):[scope];
   for(const path of paths){
    const s=lstatSync(path);if(!s.isDirectory()||s.isSymbolicLink())continue;
    let bytes;try{bytes=readFileSync(join(path,'package.json'));}catch(e){if(e.code==='ENOENT')continue;throw e;}
    assert.ok(bytes.length<=1024*1024,'unexpected manifest size');
    for(const row of declaredParentLeads(JSON.parse(bytes),watched))rows.set(JSON.stringify(row),row);
    assert.ok(rows.size<=1000,'unexpected parent lead count');
   }
  }
 }
 return [...rows.values()].sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b),'en'));
}
