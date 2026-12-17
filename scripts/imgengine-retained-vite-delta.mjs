import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const work=process.argv[2];assert.ok(work&&process.argv.length===3);
const old=readFileSync('migration/original-workspace/apps/imgengine-free/pnpm-lock.yaml');
const oldManifest=readFileSync('migration/original-workspace/apps/imgengine-free/package.json');
const target=readFileSync(join(work,'pnpm-lock.yaml')),manifest=readFileSync(join(work,'package.json'));
const historicalLockSha256='90bf51af745ca94b2febe250d3ac3256df5ed131d3009dd171d695f7efff8b37';
const lockSha256='ff84b2b29cac84e80f380f3cf9356d4a202a4ccbd3e86737e569d6a465885786';
const manifestSha256='f2c0bcf8ef094368e07d3fc3f14ab0a3915a567794d8c479f2135c5d70db222b';
assert.equal(hash(old),historicalLockSha256);assert.equal(hash(target),lockSha256);assert.equal(hash(manifest),manifestSha256);
assert.ok([old,target,oldManifest,manifest].every(b=>b.length<262144&&Buffer.from(b.toString('utf8')).equals(b)));
const audit=JSON.parse(readFileSync(join(work,'audit.json'),'utf8'));
assert.ok(audit.metadata?.vulnerabilities&&Object.values(audit.metadata.vulnerabilities).every(n=>n===0));
const originalManifest=JSON.parse(oldManifest.toString('utf8'));
const overrides={vite:'8.3.7',rolldown:'1.2.19',semver:'7.8.6'};
Object.assign(originalManifest.pnpm.overrides,overrides);
assert.deepEqual(Buffer.from(JSON.stringify(originalManifest,null,2)+'\n'),manifest,'manifest contains changes beyond reviewed overrides');
// Normalize known version strings before calculating the residual byte-level
// delta. Every replacement and residual block is still bound by exact hashes.
const normalized=old.toString('utf8').replaceAll('8.3.6','8.3.7').replaceAll('1.2.16','1.2.19').replaceAll('7.8.5','7.8.6');
const a=normalized.split('\n\n'),b=target.toString('utf8').split('\n\n');
assert.ok(a.length<=2000&&b.length<=2000);
const cols=b.length+1,dp=new Uint16Array((a.length+1)*cols);
for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)dp[i*cols+j]=a[i]===b[j]?1+dp[(i+1)*cols+j+1]:Math.max(dp[(i+1)*cols+j],dp[i*cols+j+1]);
const operations=[];let i=0,j=0;
while(i<a.length||j<b.length){
 if(i<a.length&&j<b.length&&a[i]===b[j]){i++;j++;continue;}
 const start=i,insert=[];
 while(i<a.length||j<b.length){
  if(i<a.length&&j<b.length&&a[i]===b[j])break;
  if(j<b.length&&(i===a.length||dp[i*cols+j+1]>=dp[(i+1)*cols+j]))insert.push(b[j++]);else i++;
 }
 operations.push({at:start,remove:i-start,insert});
}
const replay=[];let cursor=0;
for(const op of operations){assert.ok(op.at>=cursor);replay.push(...a.slice(cursor,op.at),...op.insert);cursor=op.at+op.remove;}
replay.push(...a.slice(cursor));
assert.deepEqual(Buffer.from(replay.join('\n\n')),target);
const delta={schema:1,status:'review-only-not-admitted',artifactId:17105072952,historicalLockSha256,lockSha256,manifestSha256,overrides,normalizedSha256:hash(normalized),operations,publicationAuthorized:false};
const bytes=Buffer.from(JSON.stringify(delta,null,2)+'\n');assert.ok(bytes.length<=262144);
writeFileSync(join(process.env.RUNNER_TEMP,'imgengine-vite-review-delta.json'),bytes,{flag:'wx',mode:0o600});
console.log('IMGENGINE_VITE_DELTA_SUMMARY '+JSON.stringify({operations:operations.length,removedBlocks:operations.reduce((n,o)=>n+o.remove,0),insertedBlocks:operations.reduce((n,o)=>n+o.insert.length,0),bytes:bytes.length,sha256:hash(bytes),publicationAuthorized:false}));
const encoded=bytes.toString('base64');
for(let offset=0;offset<encoded.length;offset+=3072)console.log('IMGENGINE_VITE_DELTA_PART '+(offset/3072)+' '+encoded.slice(offset,offset+3072));
console.log('IMGENGINE_VITE_DELTA_END '+Math.ceil(encoded.length/3072));
