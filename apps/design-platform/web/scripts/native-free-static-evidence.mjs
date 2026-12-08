// Static profile candidate evidence, not deployment or licensing approval.
import assert from 'node:assert/strict';
import {readdirSync,lstatSync,readFileSync,realpathSync} from 'node:fs';
import {resolve,join,extname,basename} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync,execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const limits={files:20000,fileBytes:25*1024*1024,totalBytes:128*1024*1024,entries:25000,depth:20};
const deny=/^(?:\.|node_modules$|server$|_worker\.js$|_routes\.json$|wrangler\.(?:toml|jsonc?)$|package(?:-lock)?\.json$|pnpm-lock\.yaml$)/i;
const extensions=new Set(['.html','.js','.mjs','.css','.json','.svg','.png','.jpg','.jpeg','.webp','.gif','.ico','.woff','.woff2','.ttf','.txt','.xml','.map']);
export function inventory(directory){
 const root=resolve(directory);
 assert.ok(lstatSync(root).isDirectory()&&realpathSync(root)===root,'output must be real directory');
 const rows=[];let bytes=0,largest=0,visited=0,sourceMaps=0;
 function walk(dir,relative,depth){
  assert.ok(depth<=limits.depth,'directory depth exceeded');
  for(const entry of readdirSync(dir,{withFileTypes:true})){
   assert.ok(++visited<=limits.entries,'entry limit exceeded');
   const n=entry.name;assert.ok(/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(n)&&!deny.test(n),'unexpected static path');
   const path=join(dir,n),rel=relative?relative+'/'+n:n;
   const st=lstatSync(path);assert.ok(!st.isSymbolicLink(),'symlink refused');
   if(st.isDirectory()){walk(path,rel,depth+1);continue;}
   assert.ok(st.isFile(),'nonregular output refused');
   assert.ok(rows.length<limits.files&&st.size<=limits.fileBytes,'asset limit exceeded');
   assert.ok(bytes+st.size<=limits.totalBytes,'diagnostic aggregate byte limit exceeded');
   const ext=extname(n).toLowerCase();
   // Nuxt may produce extensionless _payload files; require an explicit review
   // instead of accepting unknown executable or configuration formats.
   assert.ok(extensions.has(ext),'unreviewed asset extension');
   assert.ok(!/design_wasm/i.test(rel),'unexpected generated design WASM');
   const content=readFileSync(path);assert.equal(content.length,st.size,'asset changed during read');
   if(ext==='.map')sourceMaps++;
   rows.push({path:rel,bytes:st.size,sha256:digest(content)});
   bytes+=st.size;largest=Math.max(largest,st.size);
  }
 }
 walk(root,'',0);rows.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 assert.ok(rows.some(x=>x.path==='index.html'),'missing static index');
 const manifest=JSON.stringify(rows);
 return {files:rows.length,bytes,largest,sourceMaps,treeSha256:digest(Buffer.from(manifest)),rows};
}
export function auditSummary(report,status){
 const v=report?.metadata?.vulnerabilities;
 assert.ok(v&&typeof v==='object'&&!Array.isArray(v),'audit metadata missing');
 const keys=['info','low','moderate','high','critical'];
 for(const k of Object.keys(v))assert.ok(keys.includes(k),'unexpected audit severity');
 const counts={};
 for(const k of keys){const n=k==='info'?(v[k]??0):v[k];assert.ok(Number.isSafeInteger(n)&&n>=0,'invalid audit severity count');counts[k]=n;}
 const total=Object.values(counts).reduce((a,b)=>a+b,0);
 assert.ok(status===0||status===1,'audit execution failed');
 assert.ok(total===0?status===0:status===1,'audit result/status inconsistent');
 return {counts,publicationThresholdBlocked:counts.moderate+counts.high+counts.critical>0,canonicalHighThresholdBlocked:counts.high+counts.critical>0};
}
export function advisoryRecords(report,audit){
 const advisories=report.advisories===undefined?{}:report.advisories;
 assert.ok(advisories&&typeof advisories==='object'&&!Array.isArray(advisories)&&Object.keys(advisories).length<=1000,'invalid advisory details');
 const records=Object.entries(advisories).map(([id,a])=>{
  assert.ok(/^(?:[0-9]{1,16}|GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}|CVE-[0-9]{4}-[0-9]{4,})$/i.test(id),'invalid advisory identity');
  assert.ok(a&&typeof a.module_name==='string'&&/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(a.module_name)&&a.module_name.length<=214,'invalid advisory package');
  assert.ok(['low','moderate','high','critical'].includes(a.severity),'invalid advisory severity');
  const range=v=>typeof v==='string'&&/[0-9*]/.test(v)&&/^[0-9a-zA-Z.*<>=~^|+ -]{1,160}$/.test(v)?v:null;
  const ghsa=typeof a.github_advisory_id==='string'&&/^GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/i.test(a.github_advisory_id)?a.github_advisory_id:null;
  return {id,package:a.module_name,severity:a.severity,ghsa,affected:range(a.vulnerable_versions),patched:range(a.patched_versions)};
 });
 assert.ok(Object.values(audit.counts).reduce((a,b)=>a+b,0)===0?records.length===0:records.length>0,'advisory details inconsistent');
 return records;
}
function main(){
 const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',timeout:10000}).trim();
 assert.match(source,/^[a-f0-9]{40}$/);
 const lockSha256=digest(readFileSync('pnpm-lock.yaml'));
 const {rows:assetRows,...summary}=inventory('.output/public');
 console.log('STATIC_ARTIFACT_EVIDENCE '+JSON.stringify({source,lockSha256,...summary,status:'diagnostic-not-approved'}));
 const result=spawnSync('pnpm',['audit','--prod','--audit-level','low','--json'],{encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']});
 assert.ok(!result.error&&!result.signal,'audit execution unavailable');
 let report;try{report=JSON.parse(result.stdout);}catch{throw Error('invalid audit JSON');}
 const audit=auditSummary(report,result.status);
 const records=advisoryRecords(report,audit);
 console.log('STATIC_DEPENDENCY_AUDIT '+JSON.stringify({source,lockSha256,...audit,records,status:'diagnostic-not-approved'}));
 assert.ok(!audit.canonicalHighThresholdBlocked,'high/critical dependency advisory blocks diagnostic');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
