// Firestore allows at most 500 writes in one batch. Keep a margin so a batch can grow
// with the platform without silently hitting the limit.
export const MAX_BATCH_WRITES = 400;

export function chunksOf(items, size = MAX_BATCH_WRITES) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
