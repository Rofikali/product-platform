import {test} from 'node:test';
import assert from 'node:assert/strict';
import {declaredParentLeads,collectParentLeads} from './dependency-parent-leads.mjs';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const watched=new Set(['tar','minimatch']);
test('only relevant dependency declarations and sanitized ranges',()=>{
 const p={name:'@example/parent',version:'1.2.3',dependencies:{tar:'^7.0.0',other:'*'},optionalDependencies:{minimatch:'https://example.invalid/token'},devDependencies:{tar:'*'}};
 assert.deepEqual(declaredParentLeads(p,watched),[{parent:'@example/parent',version:'1.2.3',group:'dependencies',dependency:'tar',declared:'^7.0.0'},{parent:'@example/parent',version:'1.2.3',group:'optionalDependencies',dependency:'minimatch',declared:null}]);
 assert.throws(()=>declaredParentLeads({...p,name:'../bad'},watched));
});
test('virtual store duplicate physical packages deduplicate and dependency symlinks are not traversed',()=>{
 const dir=mkdtempSync(join(tmpdir(),'parent-leads-'));
 try{
  for(const id of ['a','b']){
   const path=join(dir,id,'node_modules','parent');mkdirSync(path,{recursive:true});writeFileSync(join(path,'package.json'),JSON.stringify({name:'parent',version:'1.0.0',dependencies:{tar:'^7'}}));
  }
  symlinkSync(join(dir,'a','node_modules','parent'),join(dir,'b','node_modules','alias'),'dir');
  assert.equal(collectParentLeads(dir,watched).length,1);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
