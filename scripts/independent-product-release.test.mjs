import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateReleaseRegistry,planIndependentReleases} from './independent-product-release.mjs';
const registry=()=>JSON.parse(readFileSync(new URL('../engineering/product-release-plans.json',import.meta.url)));
const ids=['design-platform','imgengine-free','language-platform','product-portal'];
test('four independent proposed stable versions, never an asserted release or tag',()=>{
 const r=registry();validateReleaseRegistry(r);
 r.products['imgengine-free'].proposedVersion='1.2.3';validateReleaseRegistry(r);assert.equal(r.products['design-platform'].proposedVersion,'1.0.0');
 for(const bad of ['v1.0.0','01.0.0','1.0','1.0.0-rc.1','1.0.0+build','../1.0.0']){const x=registry();x.products['imgengine-free'].proposedVersion=bad;assert.throws(()=>validateReleaseRegistry(x));}
 for(const mutate of [r=>r.publicationAuthorized=true,r=>r.products['imgengine-free'].releaseHistoryVerified=true,r=>r.products['imgengine-free'].previousPublishedVersion='1.0.0',r=>r.products['imgengine-free'].tagPrefix='design-platform/v',r=>delete r.products['product-portal']]){const x=registry();mutate(x);assert.throws(()=>validateReleaseRegistry(x));}
});
test('release plan binds exact four target trees and configs without publication authority',()=>{
 const h='a'.repeat(64),hashes={registry:h,notes:h,target:h,fourSite:h,localHttp:h,finalScan:h},subdomain='pp-offline-ci-fixture',commit='b'.repeat(40);
 const products=Object.fromEntries(ids.map(id=>[id,{name:id,origin:'https://'+id+'.'+subdomain+'.workers.dev',static:{files:2,bytes:10,sha256:h},configSha256:h}]));
 const target={checkoutCommit:commit,subdomain,publicationAuthorized:false,providerCallsMade:false,fourSiteReviewSha256:h,products},review={checkoutCommit:commit,lockSha256:h,publicationAuthorized:false,products:Object.fromEntries(ids.map(id=>[id,{static:products[id].static,origin:products[id].origin,assetReviewRows:2}]))};
 const http={schema:1,status:'workers-dev-local-http-not-provider-acceptance',checkoutCommit:commit,targetReceiptSha256:h,publicationAuthorized:false,providerCallsMade:false,products:Object.fromEntries(ids.map(id=>[id,{staticSha256:h,served:1,bytes:5,hiddenPolicyFiles:1}]))};
 const scan={schema:1,status:'current-final-target-scan-not-release-approval',checkoutCommit:commit,targetReceiptSha256:h,publicationAuthorized:false,providerCallsMade:false,scanner:{name:'gitleaks',version:'8.24.2',scope:'four-static-trees-and-worker-configs',defaultRules:true,suppressionsDisabled:true},products:Object.fromEntries(ids.map(id=>[id,{staticSha256:h,configSha256:h,scannedFiles:3,result:'no-findings-reported'}]))};
 const make=(t=target,r=review,hs=hashes,ht=http,sc=scan)=>planIndependentReleases(registry(),t,r,hs,subdomain,ht,sc);
 const result=make();assert.equal(result.offlineFixture,true);assert.equal(result.gitTagsCreated,false);assert.equal(result.publicationAuthorized,false);
 assert.equal(result.products['imgengine-free'].proposedGitTag,'imgengine-free/v1.0.0');assert.equal(result.products['product-portal'].requiresVerifiedApplicationOrigins,true);
 assert.throws(()=>make({...target,providerCallsMade:true}));
 assert.throws(()=>make({...target,checkoutCommit:'c'.repeat(40)}));
 assert.throws(()=>make(target,review,{...hashes,fourSite:'c'.repeat(64)}));
 const changed=structuredClone(review);changed.products['design-platform'].assetReviewRows=1;assert.throws(()=>make(target,changed));
 const changedTree=structuredClone(review);changedTree.products['design-platform'].static.sha256='c'.repeat(64);assert.throws(()=>make(target,changedTree));
 assert.deepEqual(result.products['imgengine-free'].technicalEvidence,{localHttp:{served:1,bytes:5,hiddenPolicyFiles:1},finalTargetScan:{scannedFiles:3,result:'no-findings-reported'}});
 for(const mutate of [e=>e.checkoutCommit='c'.repeat(40),e=>e.targetReceiptSha256='c'.repeat(64),e=>e.providerCallsMade=true,e=>e.products['design-platform'].served=2,e=>e.products['design-platform'].staticSha256='c'.repeat(64),e=>delete e.products['product-portal']]){const e=structuredClone(http);mutate(e);assert.throws(()=>make(target,review,hashes,e,scan));}
 for(const mutate of [e=>e.scanner.suppressionsDisabled=false,e=>e.products['design-platform'].configSha256='c'.repeat(64),e=>e.products['design-platform'].scannedFiles=2,e=>e.products['design-platform'].result='finding',e=>e.publicationAuthorized=true]){const e=structuredClone(scan);mutate(e);assert.throws(()=>make(target,review,hashes,http,e));}
 assert.throws(()=>planIndependentReleases(registry(),target,review,hashes,subdomain));
});
