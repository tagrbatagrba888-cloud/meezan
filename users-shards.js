// ============================================================
// Users shards + the fast single-user lookup used by login.
// users/all (about 1.3 MB) stays the source of truth. The shards are a
// four-way copy kept up to date on every save, and user_lookup holds one
// small document per username so login does not download the whole array.
// If the small document is missing or its password does not match, the
// caller gets the full array exactly as before, and the small document is
// repaired from that result, so no account can fail to log in.
//
// The signup indexes below are the same idea for the uniqueness checks:
// a document per value, named by a truncated SHA-256 of the value, holding
// only the username it belongs to. Nothing identifying sits in a document
// id, so the collections cannot be read as a list of phone numbers or
// national ids. Every miss falls back to the old scan of users/all.
// ============================================================
import { doc, setDoc, getDoc, deleteDoc, arrayUnion, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

export const SHARD_COUNT = 4;

export function shardOf(username) {
  let h = 0;
  for (const ch of String(username || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % SHARD_COUNT;
}

export function shardItems(items, n) {
  return (items || []).filter((u) => shardOf(u && u.username) === n);
}

// Rewrite the shard that holds this username, from the array just saved.
export async function mirrorUserShard(db, col, items, username) {
  const n = shardOf(username);
  await setDoc(doc(db, col, 'all_' + n), { items: shardItems(items, n), updatedAt: serverTimestamp() });
  // Keep the small login document in step with every save, so a password
  // changed on any page is the one login checks first.
  try {
    const u = (items || []).find((x) => (x.username || '').toLowerCase() === String(username || '').toLowerCase());
    if (u && col === 'users') await setDoc(doc(db, LOOKUP, String(username).trim().toLowerCase()), u);
  } catch (e) {}
  return n;
}

// Add one user to their shard without reading the array first.
export async function appendUserShard(db, col, user) {
  const n = shardOf(user && user.username);
  const { arrayUnion } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");
  await setDoc(doc(db, col, 'all_' + n), { items: arrayUnion(user), updatedAt: serverTimestamp() }, { merge: true });
  return n;
}

const LOOKUP = 'user_lookup';

// Returns an array shaped like the old read: either the one matching user,
// or the whole list when the small document cannot be trusted.
export async function fetchLoginUser(db, col, username, encryptedPassword) {
  const key = String(username || '').trim().toLowerCase();
  if (key && col === 'users') {
    let lookup = null;
    try {
      const snap = await getDoc(doc(db, LOOKUP, key));
      if (snap.exists()) lookup = snap.data();
    } catch (e) {
      console.log('lookup read error:', e.message);
    }
    if (lookup) {
      if (lookup.passwordEncrypted === encryptedPassword) return [lookup];
      // A mismatch is not proof of a wrong password: the small document can be
      // older than the array when a password was changed on another page. Check
      // this student's own shard, about 9KB, before the whole 1.3MB array.
      try {
        const sh = await getDoc(doc(db, col, 'all_' + shardOf(key)));
        const shItems = sh.exists() && Array.isArray((sh.data() || {}).items) ? sh.data().items : [];
        const u = shItems.find((x) => (x.username || '').toLowerCase() === key) || null;
        const shCached = !!(sh.metadata && sh.metadata.fromCache);
        if (u && (u.passwordEncrypted === encryptedPassword || !shCached)) {
          if (u.passwordEncrypted === encryptedPassword) { try { await setDoc(doc(db, LOOKUP, key), u); } catch (e) {} }
          return [u];
        }
        // The shard came from cache and does not confirm this password: it may be
        // older than a password change, so fall through to the full read instead of
        // telling the student their password is wrong.
      } catch (e) {}
    }
  }

  // The fallback is the slow read, and it must not hang the form forever on a
  // weak connection: give it 25s and then a message the page can show.
  let snap;
  try {
    snap = await Promise.race([
      getDoc(doc(db, col, 'all')),
      new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('تعذّر تحميل البيانات — تحقق من الإنترنت'), { code: 'mz/net' })), 25000))
    ]);
  } catch (e) {
    throw Object.assign(new Error('تعذّر تحميل البيانات — تحقق من الإنترنت'), { code: 'mz/net', cause: e });
  }
  // A missing document, or one whose items field is not a list, is a broken read,
  // not proof that this account does not exist. It must never reach the caller as
  // an empty list, because login would read that as "wrong username".
  if (!snap.exists() || !Array.isArray((snap.data() || {}).items)) {
    throw Object.assign(new Error('تعذّر تحميل البيانات — تحقق من الإنترنت'), { code: 'mz/bad-shape' });
  }
  const items = snap.data().items;
  try { Object.defineProperty(items, '__mzFromCache', { value: !!(snap.metadata && snap.metadata.fromCache), enumerable: false }); } catch (e) {}

  if (key && col === 'users') {
    const u = items.find((x) => (x.username || '').toLowerCase() === key);
    if (u) { try { await setDoc(doc(db, LOOKUP, key), u); } catch (e) {} }
  }
  return items;
}

// ---------- signup indexes ----------
export const INDEX_COLS = { phone: 'user_phone_index', email: 'user_email_index', nid: 'user_nid_index' };
const INDEX_SUMMARY = 'indexes';

export function normPhone(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('20')) d = '0' + d.slice(2);
  return d;
}

export function normEmail(v) { return String(v || '').trim().toLowerCase(); }
export function normNid(v) { return String(v || '').trim(); }

// Truncated SHA-256 of the value. Returns null when the browser cannot
// hash (no crypto.subtle), and every caller then uses the old path.
export async function indexId(kind, value) {
  const v = kind === 'phone' ? normPhone(value) : kind === 'email' ? normEmail(value) : normNid(value);
  if (!v) return null;
  try {
    if (!window.crypto || !window.crypto.subtle) return null;
    const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(kind + ':' + v));
    const hex = [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
    return hex;
  } catch (e) { return null; }
}

export async function writeUserIndexes(db, user) {
  const pairs = [
    ['phone', user.phone], ['email', user.email], ['nid', user.nationalId]
  ];
  for (const [kind, value] of pairs) {
    const id = await indexId(kind, value);
    if (!id) continue;
    try {
      await setDoc(doc(db, INDEX_COLS[kind], id), { u: String(user.username || '').toLowerCase(), uid: user.id || '', t: serverTimestamp() });
    } catch (e) { console.log('index write skipped:', kind, e.message); }
  }
}

// Is the index trustworthy right now? Written last by the migration, and
// only after every student's document exists.
export async function indexesReady(db) {
  try {
    const s = await getDoc(doc(db, INDEX_SUMMARY, 'summary'));
    if (!s.exists()) return false;
    const d = s.data() || {};
    return d.complete === true && Number(d.usersCount || 0) > 0;
  } catch (e) { return false; }
}

// Returns an error message when the value is taken, or null when it is free.
// A hit is verified against user_lookup so a stale index cannot block a real
// student: if the username it points at is gone, the index entry is dropped.
export async function checkSignupIndexes(db, values) {
  const checks = [
    ['phone', values.phone, 'رقم الهاتف مسجّل بالفعل'],
    ['email', values.email, 'البريد الإلكتروني مسجّل بالفعل'],
    ['nid', values.nationalId, 'الرقم القومي مسجّل بالفعل']
  ];
  for (const [kind, value, msg] of checks) {
    if (!value) continue;
    const id = await indexId(kind, value);
    if (!id) return null; // cannot hash: caller falls back to the old scan
    let snap;
    try { snap = await getDoc(doc(db, INDEX_COLS[kind], id)); } catch (e) { return null; }
    if (!snap.exists()) continue;
    const owner = String((snap.data() || {}).u || '');
    let alive = false;
    if (owner) {
      try { alive = (await getDoc(doc(db, LOOKUP, owner))).exists(); } catch (e) { alive = true; }
    }
    if (alive) return msg;
    try { await deleteDoc(doc(db, INDEX_COLS[kind], id)); } catch (e) {}
  }
  return null;
}

// Login by phone without the big read: the phone index gives the username.
export async function findUsernameByPhone(db, col, phone) {
  if (col !== 'users') return null;
  const id = await indexId('phone', phone);
  if (!id) return null;
  try {
    const snap = await getDoc(doc(db, INDEX_COLS.phone, id));
    if (!snap.exists()) return null;
    const u = String((snap.data() || {}).u || '');
    return u || null;
  } catch (e) { return null; }
}
