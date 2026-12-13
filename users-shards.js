// ============================================================
// Staged split of the single users/all (or teachers/all) document.
// Nothing reads the shards yet: this only keeps a four-way copy up to date
// so readers can be switched over later without a migration window.
// The single document stays the source of truth and keeps working as-is.
// ============================================================
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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
