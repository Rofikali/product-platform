import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {INTEGRITY_VERSION,SHELL_SHA256} from '../public/shell-integrity.js';
import {CACHE_NAME,SHELL} from '../public/offline-policy.js';
import {buildIntegrity,checkIntegrity} from '../infra/shell-integrity.mjs';
test('manifest covers exactly every cached shell path with independent file digests',async()=>{assert.equal(INTEGRITY_VERSION,CACHE_NAME);assert.deepEqual(Object.keys(SHELL_SHA256),SHELL);assert.ok(Object.isFrozen(SHELL_SHA256));for(const p of SHELL){const bytes=await readFile(new URL('../public'+(p==='/'?'/index.html':p),import.meta.url));assert.equal(SHELL_SHA256[p],createHash('sha256').update(bytes).digest('hex'));}assert.ok(SHELL_SHA256['/']);assert.equal(Object.hasOwn(SHELL_SHA256,'/index.html'),false);assert.equal(Object.hasOwn(SHELL_SHA256,'/shell-integrity.js'),false);await checkIntegrity();});
test('generator deterministic and changes when one asset changes',async()=>{const a=await buildIntegrity(CACHE_NAME,async p=>Buffer.from(p)),b=await buildIntegrity(CACHE_NAME,async p=>Buffer.from(p));assert.equal(a,b);assert.notEqual(a,await buildIntegrity(CACHE_NAME,async p=>Buffer.from(p==='/'?'changed':p)));});
