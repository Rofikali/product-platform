import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArgs,inventory} from './product-workspace.mjs';
test('explicit product and action allowlist, no deploy/native/unknown arguments',()=>{
 assert.deepEqual(parseArgs(['list']),{action:'list'});
 assert.equal(parseArgs(['build','language-platform']).id,'language-platform');
 assert.equal(parseArgs(['accept','imgengine-free','--browser=desktop-firefox']).browser,'desktop-firefox');
 for(const a of [[],['deploy','language-platform'],['check','../outside'],['build','design-platform','--install-browsers'],['accept','design-platform','--browser=desktop-firefox'],['accept','imgengine-free','--browser=unknown'],['accept','language-platform','--install-browsers']])assert.throws(()=>parseArgs(a));
});
test('bounded static artifact inventory rejects symlink, server and missing index',()=>{
 const root=mkdtempSync(join(tmpdir(),'pp-workspace-test-'));
 try{assert.throws(()=>inventory(root));writeFileSync(join(root,'index.html'),'synthetic');assert.equal(inventory(root).files,1);mkdirSync(join(root,'server'));writeFileSync(join(root,'server','index.js'),'synthetic');assert.throws(()=>inventory(root));rmSync(join(root,'server'),{recursive:true});symlinkSync(join(root,'index.html'),join(root,'link.html'));assert.throws(()=>inventory(root));}finally{rmSync(root,{recursive:true,force:true});}
});
