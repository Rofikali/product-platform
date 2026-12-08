import {assessAudit} from './shared-dependency-audit.mjs';

const severities=['low','moderate','high','critical'];
const packageName=/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/i;
const advisoryId=/^(?:[0-9]{1,16}|GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}|CVE-[0-9]{4}-[0-9]{4,})$/i;
const range=/^[0-9a-zA-Z.*<>=~^|+ -]{1,160}$/;
function safeRange(value){
 if(typeof value!=='string'||!range.test(value))return null;
 // A range is informational, not an executable remediation instruction.
 if(!/[0-9*]/.test(value))return null;
 return value;
}
export function remediationSummary(stdout,status){
 const assessment=assessAudit(stdout,status,{release:true});
 const report=JSON.parse(stdout.replace(/^\uFEFF/,''));
 const total=Object.values(assessment.counts).reduce((a,b)=>a+b,0);
 const advisories=report.advisories;
 if(advisories===undefined&&total===0)return {...assessment,advisoryRecords:0,affectedPackages:0,records:[]};
 if(!advisories||typeof advisories!=='object'||Array.isArray(advisories))throw Error('ADVISORY_DETAILS_UNAVAILABLE');
 const entries=Object.entries(advisories);
 if(entries.length>10000||total>0&&!entries.length||total===0&&entries.length)throw Error('ADVISORY_DETAILS_INCONSISTENT');
 const records=entries.map(([key,item])=>{
  if(!item||!advisoryId.test(key)||typeof item.module_name!=='string'||item.module_name.length>214||!packageName.test(item.module_name)||!severities.includes(item.severity))throw Error('ADVISORY_DETAILS_INVALID');
  const ghsa=typeof item.github_advisory_id==='string'&&/^GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/i.test(item.github_advisory_id)?item.github_advisory_id:null;
  return {id:key,ghsa,package:item.module_name,severity:item.severity,affected:safeRange(item.vulnerable_versions),patched:safeRange(item.patched_versions)};
 });
 records.sort((a,b)=>severities.indexOf(b.severity)-severities.indexOf(a.severity)||a.package.localeCompare(b.package)||a.id.localeCompare(b.id));
 const detailCounts=Object.fromEntries(severities.map(s=>[s,records.filter(r=>r.severity===s).length]));
 return {...assessment,advisoryRecords:records.length,affectedPackages:new Set(records.map(r=>r.package)).size,detailCounts,records};
}
