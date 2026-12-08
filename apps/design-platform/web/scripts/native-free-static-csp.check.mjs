import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {candidateHeaders,inspectScripts} from './native-free-static-csp.mjs';
test('deterministic hashes, no blanket executable inline or eval permission',()=>{
 const a=candidateHeaders(['window.a=1','window.b=2','window.a=1']);
 assert.deepEqual(a,candidateHeaders(['window.b=2','window.a=1']));
 const policy=a['content-security-policy'];
 const hash=createHash('sha256').update('window.a=1').digest('base64');
 assert.ok(policy.includes("'sha256-"+hash+"'"));
 const script=policy.split('; ').find(s=>s.startsWith('script-src '));
 assert.ok(!script.includes('unsafe-inline')&&!script.includes('unsafe-eval')&&!script.includes('wasm-unsafe-eval'));
 assert.ok(policy.includes("script-src-attr 'none'")&&policy.includes("connect-src 'self'"));
 assert.throws(()=>candidateHeaders(Array(65).fill('x')));
 assert.throws(()=>candidateHeaders([123]));
});
test('inspect only admitted local script types, refuse remote sources and event handlers',()=>{
 const origin='http://127.0.0.1:42199';
 const doc={baseCount:0,eventAttributes:0,scripts:[{type:'application/json',src:null,text:'{}'},{type:'module',src:'/_nuxt/a.js',text:''},{type:'',src:null,text:'window.a=1'}]};
 assert.deepEqual(inspectScripts(doc,origin),['window.a=1']);
 assert.throws(()=>inspectScripts({...doc,baseCount:1},origin));
 assert.throws(()=>inspectScripts({...doc,eventAttributes:1},origin));
 assert.throws(()=>inspectScripts({...doc,scripts:[{type:'module',src:'https://example.invalid/a.js',text:''}]},origin));
 assert.throws(()=>inspectScripts({...doc,scripts:[{type:'unreviewed',src:null,text:''}]},origin));
});
