import {test} from 'node:test';import assert from 'node:assert/strict';
import {isRetryable,nextDelay,withinBudget,RETRY_BUDGET_MS,RETRY_ATTEMPTS,newBudget,withRetry} from './retry-policy.mjs';
test('quota and availability failures are retryable',()=>{
 assert.equal(isRetryable({code:'resource-exhausted'}),true);
 assert.equal(isRetryable(new Error('8 RESOURCE_EXHAUSTED: Quota exceeded.')),true);
 assert.equal(isRetryable(new Error('unavailable')),true);
 assert.equal(isRetryable(new Error('Firestore GET x: 429')),true);
});
test('permission and validation failures are not retried',()=>{
 assert.equal(isRetryable({code:'permission-denied'}),false);
 assert.equal(isRetryable(new Error('Parent email activation not configured')),false);
 assert.equal(isRetryable(null),false);
});
test('delays grow and stay inside the budget',()=>{
 assert.equal(nextDelay(1),2000);
 assert.equal(nextDelay(2),4000);
 assert.equal(withinBudget(0,3),true);
 assert.equal(withinBudget(RETRY_BUDGET_MS,1),false);
});
test('a refused read is retried and then succeeds',async()=>{
 let calls=0;const waits=[];const lines=[];const budget=newBudget();
 const result=await withRetry(async()=>{calls++;if(calls<2)throw new Error('8 RESOURCE_EXHAUSTED: Quota exceeded.');return 'ok';},{label:'get users/x',budget,sleep:ms=>{waits.push(ms);return Promise.resolve();},log:m=>lines.push(m)});
 assert.equal(result,'ok');
 assert.equal(calls,2);
 assert.deepEqual(waits,[2000]);
 assert.equal(budget.spent,2000);
 assert.equal(lines.length,1);
 assert.match(lines[0],/waiting 2000ms/);
});
test('retries stop at the attempt limit and the error surfaces',async()=>{
 let calls=0;const budget=newBudget();
 await assert.rejects(()=>withRetry(async()=>{calls++;throw new Error('unavailable');},{label:'get a',budget,sleep:()=>Promise.resolve(),log:()=>{}}),/unavailable/);
 assert.equal(calls,RETRY_ATTEMPTS);
 assert.equal(budget.spent,6000);
});
test('a non-retryable error surfaces on the first attempt',async()=>{
 let calls=0;
 await assert.rejects(()=>withRetry(async()=>{calls++;throw new Error('Missing or insufficient permissions.');},{label:'get b',budget:newBudget(),sleep:()=>Promise.resolve(),log:()=>{}}),/permissions/);
 assert.equal(calls,1);
});
test('the shared budget stops further retries instead of spending the run',async()=>{
 const budget=newBudget();let calls=0;let logged='';
 const refused=async()=>{calls++;throw new Error('8 RESOURCE_EXHAUSTED: Quota exceeded.');};
 for(let i=0;i<40;i++){await assert.rejects(()=>withRetry(refused,{label:'get c'+i,budget,sleep:()=>Promise.resolve(),log:m=>{logged=m;}}));}
 assert.ok(budget.spent<=RETRY_BUDGET_MS,`budget ${budget.spent} over cap`);
 assert.ok(calls<40*RETRY_ATTEMPTS,`calls ${calls} show retries kept going`);
 assert.match(logged,/budget already spent|waiting/);
});
