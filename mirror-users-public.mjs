// Keeps one small user_public/<id> document per student in step with users/all.
//
//   node scripts/mirror-users-public.mjs --check    report drift only, exit 1 if anything is missing or stale
//   node scripts/mirror-users-public.mjs --write    create/refresh the small documents from users/all
//   node scripts/mirror-users-public.mjs --prune    delete small documents whose student is gone (guarded)
//
// users/all stays the source of truth. The small documents are a read-only copy
// for pages that only need the student's grade, name and code.
//
// Reads and writes with the public web API key the site already ships, so it needs no secrets.
// Only the whitelisted fields below are copied. Nothing secret ever leaves users/all.

const API_KEY = 'AIzaSyAmkCOrSaklhUiDdDfZCpSDQNmMYP-Gdw0';
const BASE = 'https://firestore.googleapis.com/v1/projects/qanon-c716d/databases/(default)/documents';
const COLLECTION = 'users';
const MIRROR = 'user_public';

// الحقول المسموحة فقط — أي حقل جديد لازم يتضاف هنا بقرار واضح.
const PUBLIC_FIELDS = ['id', 'fullName', 'username', 'code', 'grade', 'avatarUrl'];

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

async function deleteDoc(path) {
  const r = await fetch(`${BASE}/${path}?key=${API_KEY}`, { method: 'DELETE' });
  if (!r.ok && r.status !== 404) throw new Error(`delete ${path}: ${r.status} ${(await r.text()).slice(0, 160)}`);
}

// كل مستندات المرآة (بالأسماء فقط، بدون الحقول) — للتأكد من الأعداد واليتامى.
async function listMirrorIds() {
  const out = [];
  let token = '';
  do {
    const url = `${BASE}/${MIRROR}?key=${API_KEY}&pageSize=300${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`;
    const r = await fetch(url);
    if (r.status === 404) return out;
    if (!r.ok) throw new Error(`list ${MIRROR}: ${r.status} ${(await r.text()).slice(0, 160)}`);
    const j = await r.json();
    for (const d of j.documents || []) out.push(String(d.name).split('/').pop());
    token = j.nextPageToken || '';
  } while (token);
  return out;
}

function itemsOf(doc) {
  const arr = doc && doc.fields && doc.fields.items && doc.fields.items.arrayValue;
  return arr && arr.values ? arr.values.map(fromFs) : [];
}

function publicOf(user) {
  const out = {};
  for (const k of PUBLIC_FIELDS) {
    const v = user[k];
    if (v === undefined || v === null) continue;
    out[k] = typeof v === 'string' ? v : String(v);
  }
  return out;
}

const same = (a, b) => String(a === undefined || a === null ? '' : a) === String(b === undefined || b === null ? '' : b);

async function main() {
  const mode = process.argv.includes('--write') ? 'write'
    : process.argv.includes('--prune') ? 'prune'
      : 'check';

  const all = await readDoc(`${COLLECTION}/all`);
  const items = itemsOf(all);
  const students = items.filter((u) => u && u.id);

  // حارس: قراءة فاشلة أو فاضية معناها "مافيش بيانات" مش "مافيش طلبة".
  // ممنوع أي حذف أو كتابة على أساس قراءة فاضية.
  if (!students.length) {
    console.log(`${COLLECTION}/all: قراءة فاضية أو فاشلة — لا كتابة ولا حذف.`);
    process.exit(2);
  }

  console.log(`${COLLECTION}/all: ${students.length} طالب`);

  if (mode === 'prune') {
    const live = new Set(students.map((u) => String(u.id)));
    const mirrored = await listMirrorIds();
    const orphans = mirrored.filter((id) => !live.has(id));
    if (!orphans.length) {
      console.log(`المرايا: ${mirrored.length} مستند، مفيش يتامى.`);
      return;
    }
    console.log(`يتامى: ${orphans.length} — ${orphans.slice(0, 10).join(', ')}${orphans.length > 10 ? ' ...' : ''}`);
    for (const id of orphans) await deleteDoc(`${MIRROR}/${id}`);
    console.log(`اتحذف ${orphans.length} مستند يتيم. المتبقي: ${mirrored.length - orphans.length}`);
    return;
  }

  let missing = 0, stale = 0, written = 0;
  const drift = [];
  for (const u of students) {
    const id = String(u.id);
    const want = publicOf(u);
    const have = await readDoc(`${MIRROR}/${id}`);
    const haveFields = have ? fromFs({ mapValue: { fields: have.fields || {} } }) : null;
    if (!haveFields) {
      missing++;
      drift.push(`${id}: مفيش مستند (${u.fullName || u.username || ''})`);
      if (mode === 'write') { await writeDoc(`${MIRROR}/${id}`, { ...want, updatedAt: new Date().toISOString() }); written++; }
      continue;
    }
    const bad = PUBLIC_FIELDS.filter((k) => !same(want[k], haveFields[k]));
    if (bad.length) {
      stale++;
      drift.push(`${id}: فرق في ${bad.join(', ')} (${u.fullName || u.username || ''})`);
      if (mode === 'write') { await writeDoc(`${MIRROR}/${id}`, { ...want, updatedAt: new Date().toISOString() }); written++; }
    }
  }

  const mirrored = await listMirrorIds();
  console.log(`المرايا: ${mirrored.length} مستند`);
  console.log(`ناقص: ${missing} | قديم/مختلف: ${stale}`);

  if (mode === 'write') {
    console.log(`اتكتب ${written} مستند.`);
    // المفتاح بيتعمل مرة واحدة، ومقفول من الأول. تشغيل القراءة قرار منفصل.
    const flag = await readDoc('settings/users_public_enabled');
    if (!flag) {
      await writeDoc('settings/users_public_enabled', { enabled: false, updatedAt: new Date().toISOString() });
      console.log('settings/users_public_enabled: اتعمل ومقفول (enabled=false).');
    }
  }

  if (drift.length) {
    for (const d of drift.slice(0, 20)) console.log('  - ' + d);
    if (drift.length > 20) console.log(`  ... و${drift.length - 20} غيرهم`);
  }

  const resolved = mode === 'write' ? (written === missing + stale) : true;
  const inStep = mirrored.length === students.length && resolved && (!missing || mode === 'write') && (!stale || mode === 'write');
  if (!inStep) {
    console.log(`مش متطابق: ${COLLECTION}/all فيه ${students.length}، والمرايا ${mirrored.length}.`);
    if (mode === 'check') process.exit(1);
  } else {
    console.log(`متطابق: ${students.length} = ${mirrored.length}، صفر فروق في الحقول.`);
  }
}

main().catch((e) => { console.error(e.message || e); process.exit(2); });
