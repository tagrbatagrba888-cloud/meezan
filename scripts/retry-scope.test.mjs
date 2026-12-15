// Guards the rule the retry was approved under: only reads are retried. Nothing that
// claims a submission, writes a status, or sends mail may ever be wrapped in withRetry,
// because a retry there could send the same result twice.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const SRC = readFileSync(new URL('./result-emails-poller.mjs', import.meta.url), 'utf8');

function bodyOf(name) {
  const start = SRC.indexOf('function ' + name + '(');
  if (start < 0) return '';
  const open = SRC.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < SRC.length; i++) {
    if (SRC[i] === '{') depth++;
    else if (SRC[i] === '}') { depth--; if (depth === 0) return SRC.slice(open, i + 1); }
  }
  return '';
}

test('reads are retried', () => {
  assert.match(bodyOf('fsGet'), /withRetry\(/);
  assert.match(bodyOf('getJson'), /withRetry\(/);
});

test('the claim, the status writes and the send are never retried', () => {
  for (const name of ['fsCreate', 'fsPatch', 'sendEmail']) {
    const body = bodyOf(name);
    assert.ok(body.length > 20, name + ' not found');
    assert.doesNotMatch(body, /withRetry/, name + ' must stay single-attempt');
  }
});

test('no retry is ever put around a claim or a send at the call site', () => {
  const lines = SRC.split('\n');
  const forbidden = /withRetry\([^)]*(fsCreate|fsPatch|sendEmail)/;
  for (const line of lines) assert.doesNotMatch(line, forbidden);
});

test('the retry budget is shared for the whole run', () => {
  assert.match(SRC, /const RETRY_BUDGET = newBudget\(\);/);
  assert.equal((SRC.match(/budget: RETRY_BUDGET/g) || []).length >= 2, true);
});
