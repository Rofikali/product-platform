import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicRoutes,validateLink,verifyHostDisclosure} from './static-route-acceptance.mjs';
test('exact route inventory and explicit fallback distinction',()=>{
 const files=new Map([['/index.html',0],['/style.css',0]]);
 assert.deepEqual(publicRoutes('language-platform',files),['/']);
 assert.throws(()=>publicRoutes('language-platform',new Map([...files,['/unexpected/index.html',0]])));
 assert.deepEqual(publicRoutes('design-platform',new Map([...files,['/200.html',0],['/404.html',0]])),['/']);
});
test('local navigation and fragments only, contact never opened',()=>{
 const origin='http://127.0.0.1:4102',files=new Map([['/index.html',0],['/style.css',0],['/_headers',0]]),routes=['/'],anchors=new Set(['editor']);
 const check=href=>validateLink(href,origin,'/',files,routes,anchors);
 assert.equal(check('#editor'),'internal-page');assert.equal(check('/style.css'),'internal-asset');assert.equal(check('mailto:example@example.invalid'),'contact-link-not-opened');
 for(const href of ['#missing','/missing','/_headers','/?q=x','https://example.invalid/','javascript:alert(1)'])assert.throws(()=>check(href));
});

test('IMGENGINE compiled privacy must name intended Workers Static Assets host',()=>{
 verifyHostDisclosure('imgengine-free','/privacy/','Cloudflare Workers Static Assets delivers the static site.');
 assert.throws(()=>verifyHostDisclosure('imgengine-free','/privacy/','Cloudflare Pages delivers the static site.'));
 assert.throws(()=>verifyHostDisclosure('imgengine-free','/privacy/','Cloudflare Workers Static Assets delivers the static site. Cloudflare Pages'));
 verifyHostDisclosure('language-platform','/','');
});
