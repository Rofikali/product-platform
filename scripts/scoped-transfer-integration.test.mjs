import {test} from 'node:test';
import {generateKeyPairSync,sign} from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,readdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {digest,gitBlobId} from './scoped-transfer-lib.mjs';
import {verifyReceipt,loadMetadata,draftPlan} from './scoped-transfer-review.mjs';
const cli=fileURLToPath(new URL('./scoped-transfer.mjs',import.meta.url));
const bytes=Buffer.from('export const demo = 42;\n'), sha=gitBlobId(bytes);
const commit='a'.repeat(40),tree='b'.repeat(40);
function run(scenario){
 const outer=mkdtempSync(join(tmpdir(),'transfer-cli-')),root=join(outer,'repo'),bin=join(outer,'bin');
 try{
  mkdirSync(root);mkdirSync(bin);mkdirSync(join(root,'migration/scope'),{recursive:true});
  const names=['imgengine','language-platform','design-platform'];
  const raw=names.map(name=>JSON.stringify({name,commit,tree,entries:name==='language-platform'?[['public/demo.js','100644',sha,'candidate:web']]:[]}));
  for(let i=0;i<names.length;i++)writeFileSync(join(root,'migration/scope',names[i]+'.json'),raw[i]);
  const review=JSON.stringify({sources:[{name:'language-platform',held:[]}]});
  writeFileSync(join(root,'migration/scope/dependency-review.json'),review);
  const plan={status:scenario==='unreviewed'?'pending-not-authorized':'reviewed-for-local-transfer',inventorySha256:digest(Buffer.from(raw.join(''))),reviewSha256:digest(Buffer.from(review)),evidence:{scope:'synthetic scope',rights:'synthetic rights',security:'synthetic security',dependencyClosure:'synthetic closure'},sources:[{name:'language-platform',commit,tree,files:[{path:'public/demo.js',sha,mode:'100644'}]}]};
  const evidenceDir=join(outer,'evidence');mkdirSync(evidenceDir);
  for(const id of Object.keys(plan.evidence)){
   const value=Buffer.from(plan.evidence[id]);writeFileSync(join(evidenceDir,id+'.txt'),value);plan.evidence[id]=digest(value);
  }
  plan.approval={destination:'Rofikali/product-platform',issuedAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+(scenario==='expired'?-500:60000)).toISOString()};
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const keyPath=join(outer,'owner.pem'),signaturePath=join(outer,'plan.sig'),planPath=join(outer,'plan.json');
  const fingerprint=digest(publicKey.export({type:'spki',format:'der'}));
  writeFileSync(keyPath,publicKey.export({type:'spki',format:'pem'}));
  const planBytes=Buffer.from(JSON.stringify(plan));writeFileSync(planPath,planBytes);
  writeFileSync(signaturePath,sign(null,planBytes,privateKey));
  if(scenario==='signature')writeFileSync(planPath,Buffer.concat([planBytes,Buffer.from('\n')]));
  if(scenario==='evidence')writeFileSync(join(evidenceDir,'rights.txt'),'modified evidence');
  const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:'ignore'});
  git('init','-b','migration/test');git('config','user.name','Synthetic');git('config','user.email','synthetic@example.invalid');git('add','.');git('commit','-m','fixture');git('remote','add','origin','https://github.com/Rofikali/product-platform.git');
  for(const tool of ['gh','gitleaks'])writeFileSync(join(bin,tool),readFileSync(new URL('../fixtures/transfer/mock-'+tool+'.cjs',import.meta.url)),{mode:0o755});
  writeFileSync(join(outer,'privacy'),'0');
  const r=spawnSync(process.execPath,[cli,planPath,signaturePath,keyPath,scenario==='wrong-key'?'0'.repeat(64):fingerprint,evidenceDir],{cwd:root,encoding:'utf8',env:{...process.env,PATH:bin+':'+process.env.PATH,SCENARIO:scenario,MOCK_STATE:outer,MOCK_COMMIT:commit,MOCK_TREE:tree,MOCK_SHA:sha,MOCK_BYTES:bytes.toString()}});
  const calls=readFileSync(join(outer,'calls'),'utf8');
  assert.ok(!readdirSync(root).some(x=>x.startsWith('.scoped-transfer-')),'staging cleaned');
  if(scenario==='success'){
   assert.equal(r.status,0,r.stderr);
   assert.deepEqual(readFileSync(join(root,'apps/language-platform/public/demo.js')),bytes);
   const receipt=JSON.parse(readFileSync(join(root,'migration/transfer-receipt.json')));
   assert.equal(receipt.planSha256,digest(readFileSync(planPath)));
   assert.equal(receipt.records[0].sha256,digest(bytes));
   assert.equal(receipt.approval.keySha256,fingerprint);
   assert.equal(receipt.approval.evidenceDigests.rights,plan.evidence.rights);
   assert.ok(calls.includes('scanner:dir'));
   const meta=loadMetadata(root);
   const draft=draftPlan({sources:[{name:'language-platform',files:[{path:'public/demo.js'}]}]},meta);
   assert.equal(draft.inventorySha256,plan.inventorySha256);
   assert.equal(draft.status,'pending-not-authorized');
   const check=()=>verifyReceipt(root,planPath,signaturePath,keyPath,fingerprint,evidenceDir);
   assert.equal(check().files,1);
   const file=join(root,'apps/language-platform/public/demo.js');
   writeFileSync(file,'tampered');assert.throws(check);writeFileSync(file,bytes);
   const receiptPath=join(root,'migration/transfer-receipt.json');
   receipt.records[0].source='imgengine';writeFileSync(receiptPath,JSON.stringify(receipt));assert.throws(check);
  }else{
   assert.notEqual(r.status,0);
   assert.ok(!existsSync(join(root,'apps')));
   assert.ok(!existsSync(join(root,'migration/transfer-receipt.json')));
   assert.ok(!(r.stderr+r.stdout).includes('synthetic-sensitive-marker'));
   if(['public','unreviewed','drift','membership','signature','evidence','wrong-key','expired','scanner-version','size'].includes(scenario))assert.ok(!calls.includes('/blobs/'));
  }
 }finally{rmSync(outer,{recursive:true,force:true});}
}
for(const scenario of ['success','public','unreviewed','drift','membership','tamper','scanner','privacy-flip','signature','evidence','wrong-key','expired','scanner-version','size'])test('CLI synthetic '+scenario,()=>run(scenario));
