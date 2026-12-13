// Keeps the four users/all_N shard documents in step with the single users/all document.
//
//   node scripts/mirror-users.mjs --check    report drift only, exit 1 if the shards differ
//   node scripts/mirror-users.mjs --write    rewrite the shards from users/all
//
// Reads and writes with the public web API key the site already ships, so it needs no secrets.
// The single document stays the source of truth: the admin panel writes it, this script follows.

const API_KEY = 'AIzaSyAmkCOrSaklhUiDdDfZCpSDQNmMYP-Gdw0';
const BASE = 'https://firestore.googleapis.com/v1/projects/qanon-c716d/databases/(default)/documents';
const SHARD_COUNT = 4;
const COLLECTIONS = ['users', 'teachers'];

function shardOf(username) {
  let h = 0;
  for (const ch of String(username || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % SHARD_COUNT;
}

function fromFs(v) {
  if (!v) return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = fromFs(x); return o; }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFs);
  return undefined;
}

function toFs(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFs) } };
  const fields = {};
  for (const [k, x] of Object.entries(v)) fields[k] = toFs(x);
  return { mapValue: { fields } };
}

async function readDoc(path) {
  const r = await fetch(`${BASE}/${path}?key=${API_KEY}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`read ${path}: ${r.status} ${(await r.text()).slice(0, 160)}`);
  return r.json();
}

async function writeDoc(path, data) {
  const fields = {};
  for (const [k, v] of Object.entries(data)) fields[k] = toFs(v);
  const r = await fetch(`${BASE}/${path}?key=${API_KEY}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields })
  });
  if (!r.ok) throw new Error(`write ${path}: ${r.status} ${(await r.text()).slice(0, 160)}`);
}

function itemsOf(doc) {
  const arr = doc && doc.fields && doc.fields.items && doc.fields.items.arrayValue;
  return arr && arr.values ? arr.values.map((v) => fromFs(v)) : [];
}

const ids = (list) => list.map((u) => String(u && u.id)).sort();

async function main() {
  const mode = process.argv.includes('--write') ? 'write' : 'check';
  let drift = 0;
  for (const col of COLLECTIONS) {
    const all = await readDoc(`${col}/all`);
    const items = itemsOf(all);
    if (!items.length) { console.log(`${col}: single document missing or empty, nothing to mirror`); continue; }
    const expected = Array.from({ length: SHARD_COUNT }, () => []);
    for (const u of items) expected[shardOf(u && u.username)].push(u);
    for (let n = 0; n < SHARD_COUNT; n++) {
      const path = `${col}/all_${n}`;
      const shard = await readDoc(path);
      const have = ids(itemsOf(shard));
      const want = ids(expected[n]);
      const same = have.length === want.length && have.every((id, i) => id === want[i]);
      if (same) { console.log(`${col} shard ${n}: ${want.length} users, in step`); continue; }
      drift++;
      console.log(`${col} shard ${n}: DRIFT - single document has ${want.length}, shard has ${have.length}`);
      if (mode === 'write') {
        await writeDoc(path, { items: expected[n], updatedAt: new Date().toISOString() });
        console.log(`${col} shard ${n}: rewritten`);
      }
    }
  }
  if (mode === 'check' && drift) {
    console.log(`drift found in ${drift} shard(s); run with --write to rebuild them`);
    process.exit(1);
  }
  console.log(mode === 'write' ? 'shards rebuilt from the single documents' : 'shards agree with the single documents');
}

main().catch((e) => { console.error(e.message || e); process.exit(2); });
