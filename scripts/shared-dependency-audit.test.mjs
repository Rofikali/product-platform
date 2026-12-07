import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assessAudit} from './shared-dependency-audit.mjs';
const report=(x={})=>JSON.stringify({metadata:{vulnerabilities:{low:0,moderate:0,high:0,critical:0,...x}}});
test('clean and development moderate/low cases',()=>{
 assert.equal(assessAudit(report(),0).blocked,false);
 assert.equal(assessAudit(report({low:1,moderate:2}),1).blocked,false);
});
test('high and critical block regardless of status',()=>{
 for(const s of ['high','critical'])for(const status of [0,1])assert.equal(assessAudit(report({[s]:1}),status).blocked,true);
});
test('release threshold blocks moderate but not low',()=>{
 assert.equal(assessAudit(report({moderate:1}),1,{release:true}).blocked,true);
 assert.equal(assessAudit(report({low:1}),1,{release:true}).blocked,false);
});
test('unavailable, malformed and inconsistent results fail closed',()=>{
 for(const [json,status] of [['',0],['{}',0],['bad',0],[report(),1],[report(),2],[report({high:-1}),0],[report({low:'0'}),0],[JSON.stringify({error:'unavailable',metadata:{vulnerabilities:{low:0,moderate:0,high:0,critical:0}}}),0]])assert.throws(()=>assessAudit(json,status));
});
