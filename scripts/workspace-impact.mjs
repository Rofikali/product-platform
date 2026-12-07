import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const graph=JSON.parse(readFileSync(new URL('../engineering/shared-workspace.json',import.meta.url),'utf8')).packages;
const ids=Object.keys(graph).sort();
const scoped=[
 [/^scripts\/image-tools-/, 'image-tools'],
 [/^scripts\/browser-storage-/, 'browser-storage'],
 [/^fixtures\/web-workers\/|^scripts\/web-workers-/, 'web-workers'],
 [/^fixtures\/wasm\/|^scripts\/browser-wasm-(?:smoke|package-smoke|rehearsal)\.|^\.github\/workflows\/browser-wasm\.yml$/,'browser-wasm'],
 [/^fixtures\/design-system\/|^scripts\/design-system-|^\.github\/workflows\/design-system\.yml$/,'design-system'],
 [/^scripts\/file-validation-|^\.github\/workflows\/file-validation\.yml$/,'file-validation'],
 [/^fixtures\/ui\/|^scripts\/shared-ui-|^\.github\/workflows\/shared-ui\.yml$|^tsconfig\.shared-ui\.json$/,'ui']
];
export function affected(paths,all=false){
 const set=new Set(all?ids:[]);
 for(const path of paths){
  if(!path||path.includes('\n')||path.includes('\\')){ids.forEach(x=>set.add(x));continue;}
  if(/^(README|AGENTS|skills|next)\.md$|^docs\/.*\.md$/.test(path))continue;
  // Unknown paths, shared build configuration and graph changes run every check.
  const name=path.match(/^packages\/([^/]+)\//)?.[1];
  if(name&&Object.hasOwn(graph,name)){set.add(name);continue;}
  const match=scoped.find(([r])=>r.test(path));
  if(match){set.add(match[1]);continue;}
  ids.forEach(x=>set.add(x));
 }
 let changed=true;
 while(changed){changed=false;for(const id of ids)if(!set.has(id)&&graph[id].dependsOn.some(x=>set.has(x))){set.add(id);changed=true;}}
 return ids.filter(x=>set.has(x));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const paths=process.argv.includes('--all')?[]:readFileSync(0,'utf8').split('\0').filter(Boolean);
 console.log(affected(paths,process.argv.includes('--all')).join(' '));
}
