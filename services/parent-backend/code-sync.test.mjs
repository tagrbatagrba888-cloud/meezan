import {test} from 'node:test';
import assert from 'node:assert/strict';
import {codesFingerprint, shouldRewriteCodes, CODE_REWRITE_MAX_AGE_MS} from './code-sync.mjs';

const pairs = [['ABC', 'u1'], ['XYZ', 'u2']];

test('the fingerprint is stable for the same mapping in any order', () => {
  assert.equal(codesFingerprint(pairs), codesFingerprint([...pairs].reverse()));
});

test('a new code, a removed code or a moved student all change the fingerprint', () => {
  const base = codesFingerprint(pairs);
  assert.notEqual(base, codesFingerprint([['ABC', 'u1'], ['XYZ', 'u2'], ['NEW', 'u3']]));
  assert.notEqual(base, codesFingerprint([['ABC', 'u1']]));
  assert.notEqual(base, codesFingerprint([['ABC', 'u2'], ['XYZ', 'u1']]));
});

test('nothing changed and the last rewrite is recent: no write', () => {
  const fp = codesFingerprint(pairs);
  const now = 1_700_000_000_000;
  const out = shouldRewriteCodes({control: {codesFingerprint: fp, codesRewrittenAt: now - 60_000}, fingerprint: fp, now});
  assert.deepEqual(out, {rewrite: false, reason: 'unchanged'});
});

test('a changed mapping rewrites', () => {
  const fp = codesFingerprint(pairs);
  const out = shouldRewriteCodes({control: {codesFingerprint: 'other', codesRewrittenAt: Date.now()}, fingerprint: fp});
  assert.equal(out.rewrite, true);
  assert.equal(out.reason, 'changed');
});

test('the safety net forces a rewrite after a day even when nothing changed', () => {
  const fp = codesFingerprint(pairs);
  const now = 1_700_000_000_000;
  assert.equal(shouldRewriteCodes({control: {codesFingerprint: fp, codesRewrittenAt: now - CODE_REWRITE_MAX_AGE_MS + 1}, fingerprint: fp, now}).rewrite, false);
  const stale = shouldRewriteCodes({control: {codesFingerprint: fp, codesRewrittenAt: now - CODE_REWRITE_MAX_AGE_MS}, fingerprint: fp, now});
  assert.equal(stale.rewrite, true);
  assert.equal(stale.reason, 'stale');
});

test('a missing rewrite timestamp rewrites once', () => {
  const fp = codesFingerprint(pairs);
  assert.equal(shouldRewriteCodes({control: {codesFingerprint: fp}, fingerprint: fp}).rewrite, true);
});

test('the manual force flag wins', () => {
  const fp = codesFingerprint(pairs);
  const out = shouldRewriteCodes({control: {codesFingerprint: fp, codesRewrittenAt: Date.now(), forceCodes: true}, fingerprint: fp});
  assert.deepEqual(out, {rewrite: true, reason: 'forced'});
});
