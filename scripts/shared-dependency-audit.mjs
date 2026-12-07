import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const severities=['low','moderate','high','critical'];
export function assessAudit(stdout,status,{release=false}={}){
 if(![0,1].includes(status)||typeof stdout!=='string'||stdout.length>8*1024*1024)throw Error('AUDIT_UNAVAILABLE');
 let report;
 try{report=JSON.parse(stdout.replace(/^\uFEFF/,''));}catch{throw Error('AUDIT_INVALID');}
 const v=report?.metadata?.vulnerabilities;
 if(report?.error||!v||typeof v!=='object'||Array.isArray(v))throw Error('AUDIT_INVALID');
 const counts={};
 for(const s of severities){
  if(!Number.isSafeInteger(v[s])||v[s]<0)throw Error('AUDIT_INVALID');
  counts[s]=v[s];
 }
 const total=Object.values(counts).reduce((n,x)=>n+x,0);
 if(!Number.isSafeInteger(total)||status===1&&total===0)throw Error('AUDIT_INCONSISTENT');
 const blocked=counts.high>0||counts.critical>0||release&&counts.moderate>0;
 return {counts,blocked};
}
export function runAudit(args=process.argv.slice(2)){
 if(args.length>1||args.length===1&&args[0]!=='--release-candidate'){console.error('Invalid audit arguments');return 2;}
 const release=args.length===1;
 const r=spawnSync('pnpm',['audit','--json'],{encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024,shell:false});
 if(r.error||r.signal){console.error('Dependency audit unavailable');return 2;}
 try{
  const result=assessAudit(r.stdout,r.status,{release});
  console.log('Shared workspace all-dependency audit: '+JSON.stringify(result.counts));
  if(result.blocked){console.error('Dependency audit threshold blocked');return 1;}
  console.log('Dependency threshold passed; not source security clearance or release authorization');
  return 0;
 }catch{console.error('Dependency audit failed or returned invalid evidence');return 2;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.exitCode=runAudit();
