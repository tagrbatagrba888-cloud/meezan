// هل نكتب خرائط الأكواد في هذه الدورة أم لا؟
// الكتابة كانت 107 مستندات كل 5 دقائق = 30,816 كتابة يوميًا، أكتر من حد الكتابة
// اليومي المجاني (20,000) لوحدها. البصمة تغطي الكود والطالب معًا، فأي تغيير
// في أحدهما — بما في ذلك كود ينتقل من طالب لآخر — يعيد الكتابة.
import {createHash} from 'node:crypto';

export const CODE_REWRITE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function codesFingerprint(pairs) {
  const sorted = [...pairs]
    .map(([code, studentId]) => [String(code), String(studentId)])
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  return createHash('sha256').update(JSON.stringify(sorted)).digest('hex');
}

export function shouldRewriteCodes({control = {}, fingerprint, now = Date.now(), maxAgeMs = CODE_REWRITE_MAX_AGE_MS} = {}) {
  if (control.forceCodes === true) return {rewrite: true, reason: 'forced'};
  if (control.codesFingerprint !== fingerprint) return {rewrite: true, reason: 'changed'};
  const last = Number(control.codesRewrittenAt || 0);
  if (!Number.isFinite(last) || last <= 0 || now - last >= maxAgeMs) return {rewrite: true, reason: 'stale'};
  return {rewrite: false, reason: 'unchanged'};
}
