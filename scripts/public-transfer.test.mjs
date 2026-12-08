import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,readdirSync,rmSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {digest,gitBlobId} from './scoped-transfer-lib.mjs';
import {validatePublicPlan,verifyPublicBundle} from './public-transfer-verify.mjs';
test('public publication receipt binds purpose, trusted signature, exact files and complete closure',()=>{
 const root=mkdtempSync(join(tmpdir(),'public-transfer-test-'));
 try{
  const bytes=Buffer.from('export const synthetic = true;\n'),sha=gitBlobId(bytes),commit='a'.repeat(40),tree='b'.repeat(40);
  const metadata={inventorySha256:'c'.repeat(64),reviewSha256:'d'.repeat(64),inventories:[{name:'language-platform',commit,tree,entries:[['public/demo.js','100644',sha,'candidate:web']]}],review:{sources:[{name:'language-platform',held:[]}]}};
  const closure={source:'language-platform',commit,tree,records:[{path:'public/demo.js'}]};
  const now=Date.now(),plan={status:'reviewed-for-public-snapshot',inventorySha256:metadata.inventorySha256,reviewSha256:metadata.reviewSha256,evidence:Object.fromEntries(['scope','rights','security','dependencyClosure'].map(k=>[k,'e'.repeat(64)])),sources:[{name:'language-platform',commit,tree,files:[{path:'public/demo.js',mode:'100644',sha}]}],approval:{destination:'Rofikali/product-platform',visibility:'public',purpose:'source-consolidation-not-deployment',issuedAt:new Date(now-1000).toISOString(),expiresAt:new Date(now+60000).toISOString()}};
  const rec=validatePublicPlan(plan,metadata,closure,now)[0];mkdirSync(join(root,'language-platform/public'),{recursive:true});writeFileSync(join(root,rec.dest),bytes,{mode:0o644});
  const {publicKey,privateKey}=generateKeyPairSync('ed25519'),fp=digest(publicKey.export({type:'spki',format:'der'}));
  const make=p=>{const b=Buffer.from(JSON.stringify(p));return {schema:1,status:'public-local-parity-verified-not-release-approved',planBase64:b.toString('base64'),signatureBase64:sign(null,b,privateKey).toString('base64'),publicKeyPem:publicKey.export({type:'spki',format:'pem'}),scannedAt:new Date(now).toISOString(),scanner:{version:'8.24.2',scope:'selected-current-bytes'},records:[{...rec,size:bytes.length,expectedSize:bytes.length,sha256:digest(bytes)}]};};
  const bundle=make(plan),check=(b=bundle,key=fp,c=closure)=>verifyPublicBundle(b,key,metadata,c,root);
  assert.deepEqual(check(),[{path:'apps/'+rec.dest,mode:'100644',sha}]);
  assert.throws(()=>check(bundle,'f'.repeat(64)));
  for(const mutate of [p=>p.status='reviewed-for-local-transfer',p=>p.approval.visibility='private',p=>p.approval.purpose='deploy',p=>p.approval.destination='other/repo',p=>p.approval.expiresAt=new Date(now-1).toISOString(),p=>p.inventorySha256='0'.repeat(64),p=>p.sources[0].files[0].sha='0'.repeat(40),p=>p.evidence.rights='unreviewed']){
   const changed=structuredClone(plan);mutate(changed);assert.throws(()=>check(make(changed)));
  }
  assert.throws(()=>check(bundle,fp,{...closure,records:[...closure.records,{path:'tests/missing.test.js'}]}));
  for(const mutate of [b=>b.signatureBase64='A'.repeat(88),b=>b.records[0].sha256='0'.repeat(64),b=>b.scanner.version='unknown',b=>b.publicKeyPem+='synthetic trailing material']){
   const b=structuredClone(bundle);mutate(b);assert.throws(()=>check(b));
  }
  writeFileSync(join(root,rec.dest),'changed');assert.throws(()=>check());writeFileSync(join(root,rec.dest),bytes);
  writeFileSync(join(root,'language-platform/public/extra.js'),'extra');assert.throws(()=>check());
 }finally{rmSync(root,{recursive:true,force:true});}
});

const cli=fileURLToPath(new URL('./public-transfer.mjs',import.meta.url));
for(const scenario of ['success','scanner','privacy-flip','drift','tamper','wrong-key'])test('public CLI synthetic '+scenario,()=>{
 const outer=mkdtempSync(join(tmpdir(),'public-transfer-cli-')),root=join(outer,'repo'),dir=join(outer,'evidence'),bin=join(outer,'bin');
 try{
  mkdirSync(root);mkdirSync(dir,{mode:0o700});mkdirSync(bin);
  mkdirSync(join(root,'migration/scope'),{recursive:true});mkdirSync(join(root,'engineering'));
  const bytes=Buffer.from('export const demo = 42;\n'),sha=gitBlobId(bytes),commit='a'.repeat(40),tree='b'.repeat(40);
  const names=['imgengine','language-platform','design-platform'];
  const raw=names.map(name=>JSON.stringify({name,commit,tree,entries:name==='language-platform'?[['public/demo.js','100644',sha,'candidate:web']]:[]}));
  names.forEach((n,i)=>writeFileSync(join(root,'migration/scope',n+'.json'),raw[i]));
  const review=JSON.stringify({sources:[{name:'language-platform',held:[]}]});
  writeFileSync(join(root,'migration/scope/dependency-review.json'),review);
  writeFileSync(join(root,'migration/scope/language-writing-closure.json'),JSON.stringify({source:'language-platform',commit,tree,records:[{path:'public/demo.js'}]}));
  const {publicKey,privateKey}=generateKeyPairSync('ed25519'),fp=digest(publicKey.export({type:'spki',format:'der'}));
  writeFileSync(join(root,'engineering/public-portfolio.json'),JSON.stringify({status:'public-federated-no-import',publicImportKeySha256:fp}));
  const evidence={};for(const k of ['scope','rights','security','dependencyClosure']){const text='synthetic evidence '+k;writeFileSync(join(dir,k+'.txt'),text);evidence[k]=digest(Buffer.from(text));}
  const plan={status:'reviewed-for-public-snapshot',inventorySha256:digest(Buffer.from(raw.join(''))),reviewSha256:digest(Buffer.from(review)),evidence,sources:[{name:'language-platform',commit,tree,files:[{path:'public/demo.js',sha,mode:'100644'}]}],approval:{destination:'Rofikali/product-platform',visibility:'public',purpose:'source-consolidation-not-deployment',issuedAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+60000).toISOString()}};
  const pb=Buffer.from(JSON.stringify(plan)),p=join(outer,'plan.json'),sig=join(outer,'plan.sig'),key=join(outer,'owner.pem');
  writeFileSync(p,pb);writeFileSync(sig,sign(null,pb,privateKey));writeFileSync(key,publicKey.export({type:'spki',format:'pem'}));
  const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:'ignore'});
  git('init','-b','migration/test');git('config','user.name','Synthetic');git('config','user.email','synthetic@example.invalid');git('add','.');git('commit','-m','fixture');git('remote','add','origin','https://github.com/Rofikali/product-platform.git');
  const gh=readFileSync(new URL('../fixtures/transfer/mock-gh.cjs',import.meta.url),'utf8').replace("scenario==='public'||(scenario==='privacy-flip'&&count===2)?'false':'true'","scenario==='privacy-flip'&&count===2?'true':'false'");
  writeFileSync(join(bin,'gh'),gh,{mode:0o755});writeFileSync(join(bin,'gitleaks'),readFileSync(new URL('../fixtures/transfer/mock-gitleaks.cjs',import.meta.url)),{mode:0o755});
  writeFileSync(join(outer,'privacy'),'0');
  const result=spawnSync(process.execPath,[cli,p,sig,key,scenario==='wrong-key'?'0'.repeat(64):fp,dir],{cwd:root,encoding:'utf8',env:{...process.env,PATH:bin+':'+process.env.PATH,SCENARIO:scenario,MOCK_STATE:outer,MOCK_COMMIT:commit,MOCK_TREE:tree,MOCK_SHA:sha,MOCK_BYTES:bytes.toString()}});
  const app=join(root,'apps/language-platform/public/demo.js'),receipt=join(root,'migration/public-transfer-receipt.json');
  assert.ok(!readdirSync(dir).some(x=>x.startsWith('.public-transfer-')));
  assert.ok(!(result.stdout+result.stderr).includes('synthetic-sensitive-marker'));
  if(scenario==='success'){assert.equal(result.status,0,result.stderr);assert.deepEqual(readFileSync(app),bytes);assert.equal(JSON.parse(readFileSync(receipt)).records[0].sha,sha);assert.equal(Number(readFileSync(join(outer,'privacy'),'utf8')),2);assert.ok(readFileSync(join(outer,'calls'),'utf8').includes('scanner:dir'));}
  else{assert.notEqual(result.status,0);assert.ok(!existsSync(join(root,'apps'))&&!existsSync(receipt));}
 }finally{rmSync(outer,{recursive:true,force:true});}
});
