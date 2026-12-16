import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,rmSync,lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,isAbsolute,relative} from 'node:path';
import {inspectPdfExtension} from './accounting-admission-delta.mjs';
import {verifyPinnedWorkspace} from './accounting-workspace-pin.mjs';

const root=process.cwd(),out=process.argv[2],version='6.5.438';
assert.equal(process.argv.length,3);
assert.ok(isAbsolute(out)&&resolve(out)===out&&relative(root,out).startsWith('../'));
const stat=lstatSync(out);assert.ok(stat.isDirectory()&&!stat.isSymbolicLink());
assert.equal(process.version,'v24.23.0');
const pnpm=execFileSync('pnpm',['--version'],{encoding:'utf8'}).trim();assert.equal(pnpm,'12.26.0');
const sha=b=>createHash('sha256').update(b).digest('hex');
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const accepted=join(root,'migration/accounting-workspace-verified'),manifest='apps/accounting-platform/package.json';
const guarded=['pnpm-lock.yaml','pnpm-workspace.yaml',manifest,'migration/accounting-workspace-verified/pin.json','migration/accounting-workspace-verified/pnpm-lock.yaml','migration/accounting-workspace-verified/pnpm-workspace.yaml'];
const before=guarded.map(p=>sha(readFileSync(join(root,p))));
const evaluation=JSON.parse(readFileSync(join(out,'receipt.json'),'utf8'));
assert.equal(evaluation.checkout,checkout);assert.equal(evaluation.pdfVersion,version);assert.equal(evaluation.publicationAuthorized,false);
verifyPinnedWorkspace(root,accepted,pnpm,join(root,manifest));
const work=mkdtempSync(join(tmpdir(),'accounting-pdf-workspace-')),archive=join(work,'source.tar');
const run=(bin,args)=>execFileSync(bin,args,{cwd:work,stdio:'inherit',timeout:240000});
try{
 execFileSync('git',['archive','--format=tar','--output='+archive,'HEAD'],{cwd:root,timeout:120000});
 run('tar',['-xf',archive]);rmSync(archive);
 copyFileSync(join(accepted,'pnpm-lock.yaml'),join(work,'pnpm-lock.yaml'));
 copyFileSync(join(accepted,'pnpm-workspace.yaml'),join(work,'pnpm-workspace.yaml'));
 const file=join(work,manifest),pkg=JSON.parse(readFileSync(file,'utf8'));
 assert.ok(!Object.hasOwn(pkg.dependencies,'pdfjs-dist'));pkg.dependencies['pdfjs-dist']=version;
 writeFileSync(file,JSON.stringify(pkg,null,2)+'\n');
 run('pnpm',['install','--lockfile-only','--ignore-scripts','--strict-peer-dependencies']);
 const lock=readFileSync(join(work,'pnpm-lock.yaml')),policy=readFileSync(join(work,'pnpm-workspace.yaml'));
 assert.deepEqual(policy,readFileSync(join(accepted,'pnpm-workspace.yaml')),'policy drift');
 assert.ok(lock.length<=1024*1024);
 const report=inspectPdfExtension(readFileSync(join(accepted,'pnpm-lock.yaml')),lock,version);
 // Retain the proposed bytes and exact diagnostic even when the graph drifts.
 writeFileSync(join(out,'workspace-proposed-lock.yaml'),lock,{flag:'wx'});
 writeFileSync(join(out,'workspace-proposed-manifest.json'),readFileSync(file),{flag:'wx'});
 writeFileSync(join(out,'workspace-extension-delta.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('ACCOUNTING_PDF_WORKSPACE_DELTA '+JSON.stringify({status:report.status,counts:Object.fromEntries(Object.entries(report.counts).map(([k,v])=>[k,{existing:v.existing,added:v.added}])),drift:report.drift}));
 assert.ok(report.additive,'PDF workspace proposal changes existing dependency graph; independent remediation required');
 run('pnpm',['install','--frozen-lockfile','--ignore-scripts','--strict-peer-dependencies']);
 assert.equal(sha(readFileSync(join(work,'pnpm-lock.yaml'))),report.proposedLockSha256);
 run('pnpm',['audit','--audit-level','low']);
 const meta=JSON.parse(readFileSync(join(work,'apps/accounting-platform/node_modules/pdfjs-dist/package.json'),'utf8'));
 assert.equal(meta.version,version);assert.equal(meta.license,'Apache-2.0');
 const receipt={schema:1,status:'verified-workspace-proposal-not-admitted',checkout,pdfVersion:version,node:process.version,pnpm,acceptedLockSha256:report.acceptedLockSha256,proposedLockSha256:report.proposedLockSha256,manifestSha256:sha(readFileSync(file)),policySha256:sha(policy),standaloneLockSha256:evaluation.lockSha256,publicationAuthorized:false};
 writeFileSync(join(out,'workspace-proposal-receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
 console.log('ACCOUNTING_PDF_WORKSPACE_PROPOSAL_PASS '+JSON.stringify(receipt));
}finally{
 assert.deepEqual(guarded.map(p=>sha(readFileSync(join(root,p)))),before,'accepted checkout changed');
 rmSync(work,{recursive:true,force:true});
}
