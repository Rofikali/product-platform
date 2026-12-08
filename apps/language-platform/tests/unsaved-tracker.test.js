import test from 'node:test';import assert from 'node:assert/strict';
import {createUnsavedTracker} from '../public/documents.js';
test('edits require explicit matching acknowledgement; no stored text or saved-file assertion',()=>{
 const t=createUnsavedTracker();assert.equal(t.dirty(),false);t.edited();assert.equal(t.dirty(),true);
 const token=t.token();assert.deepEqual(token,{});assert.ok(Object.isFrozen(token));assert.equal(t.acknowledge({}),false);
 assert.equal(t.dirty(),true);assert.equal(t.acknowledge(token),true);assert.equal(t.dirty(),false);t.edited();assert.equal(t.dirty(),true);
});
test('stale acknowledgement never marks a later edit safe',()=>{
 const t=createUnsavedTracker();t.edited();const token=t.token();t.edited();assert.equal(t.acknowledge(token),false);assert.equal(t.dirty(),true);assert.equal(t.acknowledge(t.token()),true);
});
