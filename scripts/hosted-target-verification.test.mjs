import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canonicalAssetRoute,planHostedRequests,checkHostedTarget} from './hosted-target-verification.mjs';
const subdomain='review-test-account',origin='https://test.'+subdomain+'.workers.dev';
const config={name:'test',assets:{html_handling:'auto-trailing-slash',not_found_handling:'404-page'}};
const files=new Map([['/_headers',Buffer.from('not served')],['/index.html',Buffer.from('root')],['/tools/index.html',Buffer.from('tools')],['/help.html',Buffer.from('help')],['/404.html',Buffer.from('missing')],['/script.js',Buffer.from('js')]]);
const headers={'content-security-policy':"default-src 'none'",'x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow','cache-control':'no-store'};
const target={origin,subdomain,files,config,headers};
function fake(mode='ok',calls=[]){
 return async (url,opts)=>{
  calls.push(url);assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'manual');assert.equal(new URL(url).origin,origin);
  const route=new URL(url).pathname,body={'/':'root','/tools/':'tools','/help':'help','/script.js':'js'}[route];
  const h={...headers,'content-type':'text/html','cache-control':'public, max-age=0'};
  if(mode==='header'&&route==='/')delete h['x-robots-tag'];
  if(mode==='redirect'&&route==='/')return new Response('',{status:302,headers:{location:'https://other.example.invalid'}});
  if(mode==='exposed'&&route==='/_headers')return new Response('exposed',{status:200});
  return new Response(body===undefined?'missing':mode==='tamper'&&route==='/'?'xxxx':mode==='oversize'&&route==='/'?'too long':body,{status:body===undefined?404:200,headers:h});
 };
}
test('canonical paths and custom 404 mapping, reject collisions or unsafe paths',()=>{
 assert.equal(canonicalAssetRoute('/index.html'),'/');assert.equal(canonicalAssetRoute('/tool/index.html'),'/tool/');assert.equal(canonicalAssetRoute('/help.html'),'/help');
 for(const p of ['/../a','//a','/a?b','/a/.hidden','/a%2fb'])assert.throws(()=>canonicalAssetRoute(p));
 const plan=planHostedRequests(files,config);assert.equal(plan.filter(x=>x.status===200).length,4);assert.equal(plan.filter(x=>x.status===404).length,6);
 assert.throws(()=>planHostedRequests(new Map([...files,['/help',Buffer.from('collision')]]),config));
 assert.throws(()=>planHostedRequests(new Map([...files,['/wrangler.json',Buffer.from('private')]]),config));
});
test('read-only hosted verifier passes exact mocked public bodies and refuses drift, redirect, metadata exposure',async()=>{
 const calls=[];const result=await checkHostedTarget(target,fake('ok',calls));
 assert.deepEqual(result,{assets:4,verifiedBytes:15,deniedPaths:6,custom404:true,requests:10});
 assert.equal(calls.length,10);assert.ok(calls.every(url=>url.startsWith(origin+'/')));
 for(const mode of ['header','redirect','exposed','tamper','oversize'])await assert.rejects(()=>checkHostedTarget(target,fake(mode)));
 await assert.rejects(()=>checkHostedTarget({...target,subdomain:'pp-offline-ci-fixture'},()=>{throw Error('must not contact fixture');}),/fixture/);
 await assert.rejects(()=>checkHostedTarget({...target,origin:'https://other.review-test-account.workers.dev'},()=>{throw Error('must not contact mismatched target');}));
});
