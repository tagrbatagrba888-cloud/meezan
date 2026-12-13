// ============================================================
// 🟢 حالة الاتصال — تُكتب على الأحداث فقط، بدون أي مؤقّت:
// <script type="module" src="presence.js"></script>
// متصل = المستخدم داخل الموقع والتبويب ظاهر أمامه
// غير متصل = غادر الموقع / أغلق التبويب / التبويب في الخلفية / سجّل خروج
// ============================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAmkCOrSaklhUiDdDfZCpSDQNmMYP-Gdw0",
  authDomain: "qanon-c716d.firebaseapp.com",
  projectId: "qanon-c716d",
  storageBucket: "qanon-c716d.firebasestorage.app",
  messagingSenderId: "757756130875",
  appId: "1:757756130875:web:63c53534c6843e2a29ce1e",
  measurementId: "G-8FZGTC779Y"
};

const SHARDS = 10;                 // يجب أن يطابق لوحة المستخدمين
const HEARTBEAT_MS = 5 * 60 * 1000; // نبضة كل 5 دقائق أثناء ظهور التبويب فقط (12/ساعة بدل 144)
const app = initializeApp(firebaseConfig, 'meezan-presence');
const db = getFirestore(app);

const S = sessionStorage;
const shardOf = (id) => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % SHARDS; };

let lastState = null;   // true = آخر ما كتبناه "متصل"، false = "غير متصل"
let lastSentAt = 0;     // وقت آخر كتابة "متصل"
let meCached = null;    // نحفظ الهوية عند أول قراءة، حتى يُكتب "غير متصل" لو مُسح التخزين قبل الخروج

function identity() {
  if (S.getItem('meezan_logged_in') !== 'true') return null;
  const id = S.getItem('meezan_user_id');
  const role = S.getItem('meezan_role') || 'student';
  if (!id || role === 'admin' || role === 'guest') return null;
  meCached = { id, col: role === 'teacher' ? 'teachers' : 'users' };
  return meCached;
}

function send(on) {
  const me = identity();
  if (!me) return false;
  setDoc(doc(db, me.col, 'presence_' + shardOf(me.id)),
    { ['u_' + me.id]: { on, t: serverTimestamp() } }, { merge: true }).catch(() => {});
  return true;
}

function isActive() { return !document.hidden; }

// كتابة "غير متصل" مضمونة أثناء الإغلاق: نفس أسلوب صفحة الرسائل (keepalive)
function offlineBeacon() {
  const me = identity() || meCached;
  if (!me) return;
  const key = '`u_' + me.id + '`';
  const path = 'projects/qanon-c716d/databases/(default)/documents/' + me.col + '/presence_' + shardOf(me.id);
  try {
    fetch('https://firestore.googleapis.com/v1/projects/qanon-c716d/databases/(default)/documents:commit?key=AIzaSyAmkCOrSaklhUiDdDfZCpSDQNmMYP-Gdw0', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{
        update: { name: path, fields: { ['u_' + me.id]: { mapValue: { fields: { on: { booleanValue: false } } } } } },
        updateMask: { fieldPaths: [key + '.on'] },
        updateTransforms: [{ fieldPath: key + '.t', setToServerValue: 'REQUEST_TIME' }]
      }] })
    });
  } catch (e) {}
}

// "متصل" يُكتب عند حدث حقيقي: فتح الصفحة، رجوع التبويب، أو نشاط بعد مرور HEARTBEAT_MS
function markOnline(force) {
  if (!isActive() || !identity()) return;
  const now = Date.now();
  if (!force && lastState === true && now - lastSentAt < HEARTBEAT_MS) return;
  lastSentAt = now;
  lastState = true;
  send(true);
}

// "غير متصل" يُكتب مرة واحدة عند كل انتقال، لا في كل مرة
function markOffline() {
  if (lastState === false) return;
  lastState = false;
  send(false);
  offlineBeacon();
}

// نشاط المستخدم الحقيقي (نقرة، كتابة، تمرير) يجدد "متصل" بحد أقصى مرة كل HEARTBEAT_MS
const onActivity = () => markOnline(false);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) markOffline(); else markOnline(true);
});
window.addEventListener('pagehide', markOffline);
window.addEventListener('beforeunload', markOffline);
window.addEventListener('pageshow', () => markOnline(true));
window.addEventListener('focus', () => markOnline(false));
window.addEventListener('online', () => markOnline(true));
window.addEventListener('offline', markOffline);
['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((ev) =>
  window.addEventListener(ev, onActivity, { passive: true }));

// نبضة كل 5 دقائق — تعمل فقط والتبويب ظاهر، وتتوقف فعليًا وهو في الخلفية
setInterval(() => { if (isActive()) markOnline(true); }, HEARTBEAT_MS);

markOnline(true);
