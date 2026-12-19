// Committed source transition guard. No working-tree comparison or network access.
import {execFileSync,spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
// Always resolve tree paths relative to the repository, even when invoked from the app.
const publicRoot='apps/language-platform/public/';
const POLICY=publicRoot+'offline-policy.js';
const SHA=/^[a-f0-9]{40}$/;
export function cacheVersion(source){
 if(typeof source!=='string'||!/^export const CACHE_PREFIX='language-platform-shell-';$/m.test(source))throw new Error('Unrecognized cache ownership prefix');
 const matches=[...source.matchAll(/^export const CACHE_NAME=CACHE_PREFIX\+'v([1-9][0-9]*)';$/gm)];
 if(matches.length!==1)throw new Error('Exactly one canonical shell version required');
 const version=Number(matches[0][1]);if(!Number.isSafeInteger(version))throw new Error('Invalid shell version');return version;
}
export function assertCacheTransition(before,after,changed){
 const from=cacheVersion(before),to=cacheVersion(after);
 if(to<from||(changed&&to<=from))throw new Error('Public asset changes require a strictly increasing shell cache version (rollback also requires a fresh version)');
 return {from,to,publicChanged:changed};
}
export function verifyCacheTransition(base,head,{cwd=process.cwd()}={}){
 if(typeof base!=='string'||typeof head!=='string'||!SHA.test(base)||!SHA.test(head))throw new Error('Two exact commit SHAs required');
 const repo=execFileSync('git',['rev-parse','--show-toplevel'],{cwd,encoding:'utf8',timeout:10000}).trimEnd();
 const options={cwd:repo,encoding:'utf8',timeout:10000,maxBuffer:1024*1024};
 for(const sha of [base,head])execFileSync('git',['cat-file','-e',sha+'^{commit}'],options);
 const diff=spawnSync('git',['diff','--quiet','--no-ext-diff',base,head,'--',publicRoot],options);
 if(diff.error||![0,1].includes(diff.status))throw new Error('Unable to determine committed public asset changes');
 const before=execFileSync('git',['show',base+':'+POLICY],options),after=execFileSync('git',['show',head+':'+POLICY],options);
 return assertCacheTransition(before,after,diff.status===1);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==4)throw new Error('Usage: node infra/cache-transition.mjs <base-sha> <head-sha>');
 console.log('Offline cache transition PASS:',JSON.stringify(verifyCacheTransition(process.argv[2],process.argv[3])));
}
