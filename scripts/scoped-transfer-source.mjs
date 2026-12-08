import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,chmodSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {verifyBytes} from './scoped-transfer-lib.mjs';
export function command(bin,args,options={}){
 try{return execFileSync(bin,args,{encoding:'utf8',maxBuffer:64*1024*1024,timeout:120000,stdio:['ignore','pipe','pipe'],...options}).trim();}
 catch{throw Error(bin+' command failed; inspect locally without exposing credentials or source');}
}
const MAX_TOTAL=128*1024*1024,MAX_FILES=512;
export function verifySourceTrees(records){
 assert.ok(records.length>0&&records.length<=MAX_FILES,'selection count exceeds bound');
  let total=0;
  // Check exact public source main and commit-to-tree linkage. No source history fetched.
  for(const name of new Set(records.map(r=>r.source))){
    const r=records.find(x=>x.source===name);
    const prefix='repos/Rofikali/'+name+'/git/';
    assert.equal(command('gh',['api',prefix+'refs/heads/main','--jq','.object.sha']),r.commit,'source main advanced');
    assert.equal(command('gh',['api',prefix+'commits/'+r.commit,'--jq','.tree.sha']),r.tree,'source tree mismatch');
    const live=JSON.parse(command('gh',['api',prefix+'trees/'+r.tree+'?recursive=1']));
    assert.equal(live.sha,r.tree);assert.equal(live.truncated,false);
    const entries=new Map(live.tree.map(e=>[e.path,e]));
    for(const item of records.filter(x=>x.source===name)){
      const entry=entries.get(item.path);
      assert.ok(entry&&entry.type==='blob'&&entry.sha===item.sha&&entry.mode===item.mode,'source path membership mismatch');
      assert.ok(Number.isSafeInteger(entry.size)&&entry.size>=0&&entry.size<=25*1024*1024,'source size exceeds bound');
      total+=entry.size;assert.ok(total<=MAX_TOTAL,'selection byte budget exceeded');item.expectedSize=entry.size;
    }
  }

}
export function fetchSnapshot(stage,records){
    for(const r of records){
      const blob=JSON.parse(command('gh',['api','repos/Rofikali/'+r.source+'/git/blobs/'+r.sha]));
      assert.equal(blob.sha,r.sha);assert.equal(blob.encoding,'base64');
      const bytes=Buffer.from(blob.content,'base64');
      assert.equal(bytes.length,blob.size,'source blob size mismatch');
      assert.equal(bytes.length,r.expectedSize,'source tree size mismatch');
      Object.assign(r,verifyBytes(bytes,r));
      const p=join(stage,r.dest);
      mkdirSync(dirname(p),{recursive:true});
      writeFileSync(p,bytes,{flag:'wx',mode:r.mode==='100755'?0o755:0o644});
      chmodSync(p,r.mode==='100755'?0o755:0o644);
    }

}
