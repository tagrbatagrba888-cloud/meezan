// ============================================================
// Users shards + the fast single-user lookup used by login.
// users/all (about 1 MB) stays the source of truth. The shards are a
// four-way copy kept up to date on every save, and user_lookup holds one
// small document per username so login does not download the whole array.
// If the small document is missing or its password does not match, the
// caller gets the full array exactly as before, and the small document is
// repaired from that result, so no account can fail to log in.
// ============================================================
import { doc, setDoc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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
  return n;
}

const LOOKUP = 'user_lookup';

// Returns an array shaped like the old read: either the one matching user,
// or the whole list when the small document cannot be trusted.
export async function fetchLoginUser(db, col, username, encryptedPassword) {
  const key = String(username || '').trim().toLowerCase();
  if (key && col === 'users') {
    try {
      const snap = await getDoc(doc(db, LOOKUP, key));
      if (snap.exists()) {
        const u = snap.data();
        if (u && u.passwordEncrypted === encryptedPassword) return [u];
      }
    } catch (e) {
      console.log('lookup read error:', e.message);
    }
  }

  const snap = await getDoc(doc(db, col, 'all'));
  const items = snap.exists() ? (snap.data().items || []) : [];

  if (key && col === 'users') {
    const u = items.find((x) => (x.username || '').toLowerCase() === key);
    if (u) { try { await setDoc(doc(db, LOOKUP, key), u); } catch (e) {} }
  }
  return items;
}
