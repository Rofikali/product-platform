import test from 'node:test';import assert from 'node:assert/strict';
import {createDocumentHistory,MAX_HISTORY_STATES,MAX_HISTORY_UNITS,MAX_LIVE_METRIC_UNITS} from '../public/documents.js';
const snap=(text,start=text.length,end=start,direction='none')=>({text,start,end,direction});
test('history preserves exact Unicode text and original selection direction',()=>{
 const a=snap('ৰৱ😀',0,2,'backward'),b=snap('মই😀',2),h=createDocumentHistory(a);
 h.record(b,a);assert.deepEqual(h.undo(b),a);assert.deepEqual(h.redo(a),b);
});
test('new edit after undo discards redo; same text updates selection without recording',()=>{
 const a=snap('a'),b=snap('ab'),c=snap('ac'),h=createDocumentHistory(a);
 h.record(b);h.undo(b);h.record(c);assert.equal(h.state().canRedo,false);h.record(snap('ac',0,1,'forward'));assert.equal(h.state().states,1);
 assert.deepEqual(h.undo(snap('ac',0,1,'forward')),a);
});
test('external mutation cannot replay stale state; record can recover from current snapshot',()=>{
 const h=createDocumentHistory(snap('a'));h.record(snap('b'));assert.equal(h.undo(snap('external')),null);assert.equal(h.state().canUndo,false);
 h.record(snap('next'),snap('external'));assert.deepEqual(h.undo(snap('next')),snap('external'));
});
test('history bounds count and logical text units without rejecting large editing',()=>{
 const h=createDocumentHistory(snap(''));for(let i=0;i<100;i++)h.record(snap(String(i)));assert.equal(h.state().states,MAX_HISTORY_STATES);
 const a=snap('a'.repeat(MAX_LIVE_METRIC_UNITS)),b=snap('b'.repeat(MAX_LIVE_METRIC_UNITS)),c=snap('c'.repeat(MAX_LIVE_METRIC_UNITS));
 h.reset(a);h.record(b);h.record(c);assert.equal(h.state().units,MAX_HISTORY_UNITS);assert.equal(h.state().states,1);assert.deepEqual(h.undo(c),b);
 const huge=snap('a'.repeat(MAX_LIVE_METRIC_UNITS+1));h.record(huge);assert.equal(h.state().tracked,false);assert.equal(h.state().units,0);assert.equal(h.undo(huge),null);
 h.record(snap('small'));assert.equal(h.state().tracked,true);assert.equal(h.state().canUndo,false);
});
test('invalid snapshot fails without exposing mutable retained state',()=>{
 const h=createDocumentHistory(snap('a'));assert.throws(()=>h.record(snap('b',3)),/Invalid history/);h.record(snap('b'));assert.ok(Object.isFrozen(h.undo(snap('b'))));
});
