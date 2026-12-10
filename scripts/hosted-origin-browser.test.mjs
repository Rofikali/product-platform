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
