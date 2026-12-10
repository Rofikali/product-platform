import assert from 'node:assert/strict';
import {lstatSync,readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './scoped-transfer-lib.mjs';
import {validateCurrentSummary} from './current-app-source.mjs';
const projects=['mobile-chromium','desktop-firefox','desktop-webkit'];
// OS package downloads can exceed the ordinary five-minute subprocess budget.
export const browserInstallTimeoutMs=15*60*1000;
export function browserInstallArgs(project=null){
 if(project===null)return ['exec','playwright','install','--with-deps','chromium','firefox','webkit'];
 assert.ok(projects.includes(project),'unsupported install browser project');
 return ['exec','playwright','install','--with-deps',project==='mobile-chromium'?'chromium':project.split('-').at(-1)];
}
export function parseReplayProject(args){
 if(args.length!==1||!args[0].startsWith('--replay='))return null;
 const value=args[0].slice(9);assert.ok(projects.includes(value),'unsupported replay browser project');return value;
}
function regular(path,max){
 const stat=lstatSync(path);assert.ok(stat.isFile()&&!stat.isSymbolicLink()&&stat.size>0&&stat.size<=max,'invalid replay file');
 const bytes=readFileSync(path);assert.equal(bytes.length,stat.size,'replay file changed during read');return bytes;
}
export function readReplayLock(directory,expected){
 const stat=lstatSync(directory);assert.ok(stat.isDirectory()&&!stat.isSymbolicLink(),'invalid replay directory');
 assert.deepEqual(readdirSync(directory).sort(),['pnpm-lock.yaml','receipt.json']);
 const receipt=JSON.parse(regular(join(directory,'receipt.json'),8192).toString('utf8'));
 assert.equal(receipt.schema,1);assert.equal(receipt.status,'tested-mixed-lock-not-release-approved');
 assert.match(expected.checkoutCommit,/^[a-f0-9]{40}$/);assert.equal(receipt.checkoutCommit,expected.checkoutCommit);
 assert.deepEqual(validateCurrentSummary(receipt.currentSource),validateCurrentSummary(expected.currentSource),'frozen replay current source drift');
 assert.equal(receipt.node,expected.node);assert.equal(receipt.pnpm,expected.pnpm);
 assert.equal(receipt.lock.policySha256,expected.policySha256);assert.match(expected.policySha256,/^[a-f0-9]{64}$/);
 assert.equal(expected.manifests.length,4);assert.deepEqual(receipt.lock.manifests,expected.manifests);
 assert.ok(expected.manifests.every(([path,hash])=>typeof path==='string'&&/^[a-f0-9]{64}$/.test(hash)));
 assert.equal(receipt.audit.blocked,false);
 for(const severity of ['low','moderate','high','critical'])assert.ok(Number.isSafeInteger(receipt.audit.counts[severity])&&receipt.audit.counts[severity]>=0);
 assert.equal(receipt.audit.counts.moderate+receipt.audit.counts.high+receipt.audit.counts.critical,0);
 assert.deepEqual(receipt.browserScope,['imgengine-desktop-chromium','design-chromium','design-firefox','design-webkit']);
 const lock=regular(join(directory,'pnpm-lock.yaml'),1024*1024);
 assert.equal(receipt.lock.bytes,lock.length);assert.equal(receipt.lock.sha256,digest(lock));
 return lock;
}
