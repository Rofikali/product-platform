import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixtureRouteTarget} from './hosted-origin-browser.mjs';
test('only exact fixture origins map to loopback GET requests',()=>{
 const local={'product-portal':'http://127.0.0.1:4100','imgengine-free':'http://127.0.0.1:4101'};
 assert.equal(fixtureRouteTarget('https://portal.example.invalid/','GET',local),'http://127.0.0.1:4100/');
 assert.equal(fixtureRouteTarget('https://images.example.invalid/_nuxt/a.js?v=1','GET',local),'http://127.0.0.1:4101/_nuxt/a.js?v=1');
 for(const url of ['https://portal.example.invalid.evil.test/','http://portal.example.invalid/','https://portal.example.invalid:8443/','https://user@portal.example.invalid/','https://language.example.invalid/'])assert.equal(fixtureRouteTarget(url,'GET',local),null);
 assert.equal(fixtureRouteTarget('https://portal.example.invalid/','POST',local),null);
 assert.throws(()=>fixtureRouteTarget('https://portal.example.invalid/','GET',{'product-portal':'https://example.invalid'}));
});

test('an exact workers.dev mapping excludes other accounts, fixture fallbacks and unexpected methods',()=>{
 const origins={'product-portal':'https://launch.demo.workers.dev','imgengine-free':'https://photos.demo.workers.dev'};
 const local={'product-portal':'http://127.0.0.1:4100','imgengine-free':'http://127.0.0.1:4101'};
 const map=(url,method='GET')=>fixtureRouteTarget(url,method,local,origins);
 assert.equal(map(origins['imgengine-free']+'/a.js'),'http://127.0.0.1:4101/a.js');
 for(const url of ['https://photos.other.workers.dev/','https://portal.example.invalid/','https://photos.demo.workers.dev.example.org/','http://photos.demo.workers.dev/'])assert.equal(map(url),null);
 assert.equal(map(origins['product-portal'],'POST'),null);
});
