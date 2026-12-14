import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {candidatePaths} from './accounting-candidate-source.mjs';

// Only explicitly admitted accounting-local source/fixture paths may select
// the fast lane. Unknown/shared/infra/manifest changes remain full coverage.
const local=new Set([...candidatePaths.filter(p=>p!=='apps/accounting-platform/package.json'),
 'fixtures/accounting/README.md','fixtures/accounting/fixtures.test.mjs',
 'fixtures/accounting/shg-cash-book-fields.json','fixtures/accounting/shg-fy-2025-26.json','fixtures/accounting/vo-fy-2025-26.json',
 'scripts/accounting-candidate-browser.mjs','scripts/accounting-candidate-build.sh'
]);
const rootDocs=new Set(['README.md','AGENTS.md','skills.md','next.md','.agents/skills/accounting-platform/SKILL.md']);
const docs=p=>rootDocs.has(p)||/^docs\/architecture\/ACCOUNTING-PLATFORM(?:-[A-Z0-9-]+)?\.md$/.test(p)||p==='docs/engineering/ACCOUNTING-PLATFORM-ROADMAP.md'||/^docs\/engineering\/handoff\/acc-[a-z0-9-]+\.json$/.test(p);
export function classifyPaths(paths){
 if(!Array.isArray(paths)||!paths.length||new Set(paths).size!==paths.length)return 'full';
 if(paths.some(p=>typeof p!=='string'||!p||p.length>512||!(/^[A-Za-z0-9_.\/-]+$/.test(p))||p.split('/').some(x=>!x||x==='.'||x==='..')))return 'full';
 return paths.some(p=>local.has(p))&&paths.every(p=>local.has(p)||docs(p))?'accounting':'full';
}
export function classifyEvent(event,prBase,before,cwd=process.cwd()){
 const base=event==='pull_request'?prBase:event==='push'?before:'';
 if(typeof base!=='string'||!(/^[a-f0-9]{40}$/.test(base))||/^0+$/.test(base))return 'full';
 const git=args=>execFileSync('git',['--no-replace-objects',...args],{cwd,encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_NO_REPLACE_OBJECTS:'1',GIT_NO_LAZY_FETCH:'1'}});
 try{
  git(['cat-file','-e',base+'^{commit}']);
  git(['merge-base','--is-ancestor',base,'HEAD']);
  const diff=git(['diff','--no-renames','--name-only','-z',base,'HEAD','--']);
  if(!diff||!diff.endsWith('\0'))return 'full';
  return classifyPaths(diff.slice(0,-1).split('\0'));
 }catch{return 'full';}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [event,prBase,before,...extra]=process.argv.slice(2);
 console.log(extra.length?'full':classifyEvent(event,prBase,before));
}
