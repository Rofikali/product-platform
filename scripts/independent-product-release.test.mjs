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
 const h='a'.repeat(64),hashes={registry:h,notes:h,target:h,fourSite:h},subdomain='pp-offline-ci-fixture',commit='b'.repeat(40);
 const products=Object.fromEntries(ids.map(id=>[id,{name:id,origin:'https://'+id+'.'+subdomain+'.workers.dev',static:{files:2,bytes:10,sha256:h},configSha256:h}]));
 const target={checkoutCommit:commit,subdomain,publicationAuthorized:false,providerCallsMade:false,fourSiteReviewSha256:h,products},review={checkoutCommit:commit,lockSha256:h,publicationAuthorized:false,products:Object.fromEntries(ids.map(id=>[id,{static:products[id].static,origin:products[id].origin,assetReviewRows:2}]))};
 const result=planIndependentReleases(registry(),target,review,hashes,subdomain);assert.equal(result.offlineFixture,true);assert.equal(result.gitTagsCreated,false);assert.equal(result.publicationAuthorized,false);
 assert.equal(result.products['imgengine-free'].proposedGitTag,'imgengine-free/v1.0.0');assert.equal(result.products['product-portal'].requiresVerifiedApplicationOrigins,true);
 assert.throws(()=>planIndependentReleases(registry(),{...target,providerCallsMade:true},review,hashes,subdomain));
 assert.throws(()=>planIndependentReleases(registry(),{...target,checkoutCommit:'c'.repeat(40)},review,hashes,subdomain));
 assert.throws(()=>planIndependentReleases(registry(),target,review,{...hashes,fourSite:'c'.repeat(64)},subdomain));
 const changed=structuredClone(review);changed.products['design-platform'].assetReviewRows=1;assert.throws(()=>planIndependentReleases(registry(),target,changed,hashes,subdomain));
 const changedTree=structuredClone(review);changedTree.products['design-platform'].static.sha256='c'.repeat(64);assert.throws(()=>planIndependentReleases(registry(),target,changedTree,hashes,subdomain));
});
