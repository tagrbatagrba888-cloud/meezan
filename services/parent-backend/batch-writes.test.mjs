import {test} from 'node:test';import assert from 'node:assert/strict';
import {chunksOf,MAX_BATCH_WRITES} from './batch-writes.mjs';
test('107 code writes fit in a single chunk',()=>{assert.equal(chunksOf(new Array(107).fill(0)).length,1)});
test('no chunk exceeds the Firestore batch limit',()=>{const c=chunksOf(new Array(1000).fill(0));assert.equal(c.length,3);for(const part of c)assert.ok(part.length<=MAX_BATCH_WRITES)});
test('empty input yields no chunks',()=>{assert.deepEqual(chunksOf([]),[])});
test('every entry survives chunking',()=>{const src=Array.from({length:857},(_,i)=>i);const flat=chunksOf(src).flat();assert.deepEqual(flat,src)});
