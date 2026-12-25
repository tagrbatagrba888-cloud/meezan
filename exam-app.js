
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getFirestore, doc, onSnapshot, setDoc, getDoc, getDocs, serverTimestamp, updateDoc, deleteField, collection, query, where
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { mirrorUserPublic } from "./user_public.js";

const firebaseConfig = {
  apiKey: "AIzaSyAmkCOrSaklhUiDdDfZCpSDQNmMYP-Gdw0",
  authDomain: "qanon-c716d.firebaseapp.com",
  projectId: "qanon-c716d",
  storageBucket: "qanon-c716d.firebasestorage.app",
  messagingSenderId: "757756130875",
  appId: "1:757756130875:web:63c53534c6843e2a29ce1e",
  measurementId: "G-8FZGTC779Y"
};

const app = initializeApp(firebaseConfig);
await window.__mzAuthReady;
const db = getFirestore(app);
const $ = (id) => document.getElementById(id);

// ============================================================
// 🔒 الحماية
// ============================================================
if (sessionStorage.getItem('meezan_logged_in') !== 'true') {
  window.location.replace('login.html');
}

const userId = sessionStorage.getItem('meezan_user_id');
const userName = sessionStorage.getItem('meezan_username') || 'مستخدم';
const userRole = sessionStorage.getItem('meezan_role') || 'student';

/* back gesture works: no new history entry; only guard when the session is gone */
window.addEventListener('popstate', () => {
  if (sessionStorage.getItem('meezan_logged_in') !== 'true') window.location.replace('login.html');
});

// ============================================================
// 📦 الكاش
// ============================================================
const CACHE_KEYS = {
  exams:    'meezan_exam_exams',
  examSubs: 'meezan_exam_subs',
  user:     'meezan_exam_user',
  hidden:   'meezan_exam_hidden'
};

function loadCache(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function saveCache(key, data) {
  try {
    // 🔒 نحفظ صاحب الكاش مع البيانات: بيانات الطالب ما تتقريش على جهاز طالب تاني
    localStorage.setItem(key, JSON.stringify({ data, uid: (typeof userId !== 'undefined' ? String(userId || '') : ''), _cachedAt: Date.now() }));
  } catch (e) {}
}
// كاش شخصي: يرجع البيانات بس لو محفوظة لنفس الطالب الحالي
function loadPersonalCache(key) {
  const box = loadCache(key);
  if (!box) return null;
  if (!userId || String(box.uid || '') !== String(userId)) return null;
  return box;
}

function clearExamCache() {
  Object.values(CACHE_KEYS).forEach(k => {
    try { localStorage.removeItem(k); } catch (e) {}
  });
}

// ============================================================
// 🧹 التنظيف
// ============================================================
function cleanInput(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/g, ' ')
    .replace(/^\s+|\s+$/g, '')
    .trim();
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

// ============================================================
// 📊 الحالة
// ============================================================
let allExams = [];
let filteredExams = [];
let mySubs = {};
let myGrade = '';
let myUserData = null;
let myUserAccess = null;
let hiddenExams = new Set();
let hiddenStudentResults = {};

let currentFilter = 'all';
let searchQuery = '';

let currentExam = null;
let currentAnswers = {};

let examTimerInterval = null;
let examEndAt = null;
let countdownInterval = null;
let openCountdownInterval = null;
let isSubmitting = false;
let hasWarned1Min = false;

let userAccessUnsub = null;

let shownAccessFor = new Set();

let renderTimer = null;
let lastDataHash = '';
let hasLoadedOnce = false;
let loadedTimer = null;
// أول ما توصل أول لقطة بيانات (حتى لو فاضية) نطفي السبينر بدل ما نستنى 5 ثواني
function markFirstSnapshot() {
  if (hasLoadedOnce) return;
  hasLoadedOnce = true;
  if (loadedTimer) { clearInterval(loadedTimer); loadedTimer = null; }
  scheduleRender(true);
}

// ============================================================
// ⚡ تطبيق البيانات من الكاش فوراً
// ============================================================
function applyFromCache() {
  let hasAnything = false;

  const cEx = loadCache(CACHE_KEYS.exams);
  if (cEx && Array.isArray(cEx.data)) {
    allExams = cEx.data;
    console.log(`⚡ ${allExams.length} exams from cache`);
    hasAnything = true;
  }

  const cSubs = loadPersonalCache(CACHE_KEYS.examSubs);
  if (cSubs && cSubs.data) {
    mySubs = cSubs.data;
    console.log(`⚡ ${Object.keys(mySubs).length} subs from cache`);
    hasAnything = true;
  }

  const cUser = loadPersonalCache(CACHE_KEYS.user);
  if (cUser && cUser.data) {
    if (cUser.data.user) {
      myUserData = cUser.data.user;
      myGrade = cUser.data.user?.grade || '';
    }
    if (cUser.data.access) {
      myUserAccess = cUser.data.access;
    }
    console.log('⚡ user from cache, grade:', myGrade);
    hasAnything = true;
  }

  const cHidden = loadPersonalCache(CACHE_KEYS.hidden);
  if (cHidden && cHidden.data) {
    hiddenExams = new Set(cHidden.data.exams || []);
    hiddenStudentResults = {};
    const hsr = cHidden.data.hiddenStudentResults || {};
    Object.keys(hsr).forEach(k => {
      hiddenStudentResults[k] = new Set(hsr[k] || []);
    });
    hasAnything = true;
  }

  if (hasAnything) {
    hasLoadedOnce = true;
    applyFilters(true);
    console.log('⚡ applyFromCache → render done');
  }
}

// ============================================================
// 🌙 الوضع
// ============================================================
const savedTheme = localStorage.getItem('meezan_theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);
updateDrawerTheme(savedTheme);

$('themeToggle').addEventListener('click', toggleTheme);
$('drawerThemeBtn').addEventListener('click', toggleTheme);

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('meezan_theme', next);
  updateThemeIcon(next);
  updateDrawerTheme(next);
}

function updateThemeIcon(t) {
  $('themeIcon').className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

function updateDrawerTheme(t) {
  const icon = $('drawerThemeIcon');
  const text = $('drawerThemeText');
  if (!icon || !text) return;
  if (t === 'dark') {
    icon.className = 'fas fa-sun';
    text.textContent = 'الوضع النهاري';
  } else {
    icon.className = 'fas fa-moon';
    text.textContent = 'الوضع الليلي';
  }
}

// ============================================================
// 💬 Toast
// ============================================================
let toastTimeout;
function showToast(text, type = 'success') {
  const toast = $('toast');
  const icon = $('toastIcon');
  $('toastText').textContent = text;
  toast.className = 'toast show ' + type;
  const icons = {
    success: 'fa-check-circle',
    error: 'fa-times-circle',
    warning: 'fa-exclamation-triangle',
    info: 'fa-info-circle'
  };
  icon.className = `fas ${icons[type] || icons.success}`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 3500);
}

// ============================================================
// 🔔 Confirm
// ============================================================
let confirmResolve = null;
function showConfirm(options = {}) {
  return new Promise((resolve) => {
    const {
      title = 'تأكيد',
      message = 'هل أنت متأكد؟',
      icon = 'fa-question-circle',
      iconType = 'default',
      okText = 'تأكيد',
      cancelText = 'إلغاء'
    } = options;

    const iconEl = $('confirmIcon');
    iconEl.className = 'modal-header-icon';
    if (iconType === 'danger') iconEl.style.background = 'var(--c-danger)';
    else if (iconType === 'warning') iconEl.style.background = 'linear-gradient(135deg, #E67E22, #F39C12)';
    else if (iconType === 'success') iconEl.style.background = 'linear-gradient(135deg, #1E7A5A, #2ECC71)';
    else iconEl.style.background = 'linear-gradient(135deg, var(--primary), var(--primary-lighter))';

    iconEl.innerHTML = `<i class="fas ${icon}"></i>`;
    $('confirmTitle').textContent = title;
    $('confirmMessage').innerHTML = message;
    $('confirmOk').innerHTML = `<i class="fas fa-check"></i> <span>${okText}</span>`;
    $('confirmCancel').innerHTML = `<i class="fas fa-times"></i> <span>${cancelText}</span>`;

    confirmResolve = resolve;
    $('confirmModal').classList.add('show');
  });
}

function closeConfirm(result) {
  $('confirmModal').classList.remove('show');
  if (confirmResolve) {
    confirmResolve(result);
    confirmResolve = null;
  }
}

$('confirmOk').addEventListener('click', () => closeConfirm(true));
$('confirmCancel').addEventListener('click', () => closeConfirm(false));
$('confirmModal').addEventListener('click', (e) => {
  if (e.target === $('confirmModal')) closeConfirm(false);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if ($('confirmModal').classList.contains('show')) closeConfirm(false);
    if ($('passwordModal').classList.contains('show')) closePasswordModal();
    if ($('accessInfoModal').classList.contains('show')) {
      $('accessInfoModal').classList.remove('show');
      pendingAccessExam = null;
    }
    if ($('instructionsModal').classList.contains('show')) {
      $('instructionsModal').classList.remove('show');
      currentExam = null;
    }
    if ($('drawer').classList.contains('open')) closeDrawer();
  }
});

// ============================================================
// 🕒 Helpers
// ============================================================
function formatDuration(value, unit) {
  const map = { minutes: 'دقيقة', hours: 'ساعة', days: 'يوم' };
  return `${value} ${map[unit] || ''}`;
}

function formatTime(ms) {
  if (ms <= 0) return '00:00';
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatCountdownArabic(ms) {
  if (ms <= 0) return 'الآن';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);

  const parts = [];
  if (days > 0) parts.push(`${days} يوم`);
  if (hours > 0) parts.push(`${hours} ساعة`);
  if (minutes > 0) parts.push(`${minutes} دقيقة`);
  return parts.length > 0 ? parts.join(' و ') : 'أقل من دقيقة';
}

function formatDurationHuman(ms) {
  if (ms <= 0) return 'انتهى';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);

  const parts = [];
  if (days > 0) parts.push(`${days} يوم`);
  if (hours > 0) parts.push(`${hours} ساعة`);
  if (minutes > 0) parts.push(`${minutes} دقيقة`);
  return parts.length > 0 ? parts.join(' و ') : 'أقل من دقيقة';
}

function getDurationMs(value, unit) {
  const map = { minutes: 60000, hours: 3600000, days: 86400000 };
  return value * (map[unit] || 0);
}

// ============================================================
// 🔗 getMyAccess — يدمج user_access + users/all
// ============================================================
function getMyAccess() {
  const a1 = myUserAccess || {};
  const a2 = myUserData || {};

  // ✅ دمج: user_access له الأولوية، لكن لو فيه حاجة في users/all مش في user_access نضيفها
  const merged = {
    openAccess:   { ...(a2.openAccess   || {}), ...(a1.openAccess   || {}) },
    blockedItems: { ...(a2.blockedItems || {}), ...(a1.blockedItems || {}) },
    closedItems:  { ...(a2.closedItems  || {}), ...(a1.closedItems  || {}) }
  };

  // ✅ الأهم: لو فيه openAccess نشط، امسح الـ closedItems المقابل له
  // عشان الفتح الجديد يغلب الإغلاق القديم
  Object.keys(merged.openAccess).forEach(k => {
    const oa = merged.openAccess[k];
    if (oa && oa.endAt && new Date(oa.endAt) > new Date()) {
      if (merged.closedItems[k]) {
        delete merged.closedItems[k];
      }
    }
  });

  return merged;
}

// ============================================================
// ⏰ حالة وقت الامتحان
// ============================================================
function getExamTimeStatus(exam) {
  if (exam.status !== 'published') return 'draft';

  const now = new Date();
  const startAt = exam.startAt ? new Date(exam.startAt) : null;

  if (startAt && startAt > now) return 'upcoming';

  if (startAt && startAt <= now) {
    if (exam.durationValue > 0 && exam.durationUnit !== 'none') {
      const durationMs = getDurationMs(exam.durationValue, exam.durationUnit);
      const endAt = new Date(startAt.getTime() + durationMs);
      if (endAt <= now) return 'expired';
    }
    return 'active';
  }

  if (!startAt) {
    if (exam.durationValue > 0 && exam.durationUnit !== 'none') {
      const created = exam.createdAt ? new Date(exam.createdAt) : now;
      const durationMs = getDurationMs(exam.durationValue, exam.durationUnit);
      const endAt = new Date(created.getTime() + durationMs);
      if (endAt <= now) return 'expired';
    }
    return 'active';
  }

  return 'active';
}

// ============================================================
// 🎨 getExamStatus — ترتيب أوضح
// ============================================================
// 🛡️ تجاهل الإدخالات القديمة (إغلاق/حظر لامتحان سابق بنفس الرقم)
// ============================================================
function isStaleEntry(entry, item, sub) {
  if (!entry) return true;
  if (entry.itemId !== undefined && Number(entry.itemId) !== Number(item.id)) return true;
  // إغلاق تلقائي بعد تسليم لكن التسليم لم يعد موجوداً (حُذف/أُعيد فتحه) → قديم
  if (entry.autoClosed && !(sub && sub.submitted)) return true;
  const t = Date.parse(entry.closedAt || entry.blockedAt || entry.createdAt || '');
  const c = Date.parse(item.createdAt || '');
  return !isNaN(t) && !isNaN(c) && t < c;
}

// ============================================================
function getExamStatus(exam) {
  const sub = mySubs[exam.id];
  const key = `exam_${exam.id}`;
  const access = getMyAccess();

  // 1) محظور
  if (access.blockedItems[key] && !isStaleEntry(access.blockedItems[key], exam, sub)) return 'blocked';

  // 2) openAccess نشط → opened (أعلى أولوية بعد blocked)
  // ✅ openAccess المنتهي أو اللي الطالب استخدمه (سلّم بعد بدايته) بيتتجاهل،
  //    ومبقاش بيرجّع "مغلق" — النتيجة بتظهر من التسليم أو الوقت.
  const oa = access.openAccess[key];
  if (oa && oa.endAt && new Date(oa.endAt) > new Date()) {
    const subAt = (sub && sub.submitted) ? Date.parse(sub.submittedAt || '') : NaN;
    const oaFrom = Date.parse(oa.startAt || '');
    const usedAlready = !isNaN(subAt) && !isNaN(oaFrom) && subAt >= oaFrom;
    if (!usedAlready) return 'opened';
  }

  // 3) فيه تسليم
  if (sub && sub.submitted) {
    if (sub.corrected) {
      const percent = sub.totalScore > 0 ? (sub.score / sub.totalScore) * 100 : 0;
      return percent >= 50 ? 'passed' : 'failed';
    }
    return 'pending';
  }

  // 4) closedItems (بعد ما شيكنا على openAccess)
  if (access.closedItems[key] && !isStaleEntry(access.closedItems[key], exam, sub)) return 'closed';

  // 5) الوقت
  const timeStatus = getExamTimeStatus(exam);
  if (timeStatus === 'upcoming') return 'upcoming';
  if (timeStatus === 'expired') return 'expired';

  return 'not-started';
}

function getStatusInfo(status) {
  const map = {
    'not-started': { label: 'متاح الآن', icon: 'fa-play-circle', class: 'not-started' },
    'opened': { label: '🔓 مفتوح لك', icon: 'fa-unlock', class: 'opened' },
    'upcoming': { label: 'قادم', icon: 'fa-hourglass-start', class: 'upcoming' },
    'pending': { label: 'قيد التصحيح', icon: 'fa-hourglass-half', class: 'pending' },
    'passed': { label: 'ناجح', icon: 'fa-check-circle', class: 'passed' },
    'failed': { label: 'راسب', icon: 'fa-times-circle', class: 'failed' },
    'expired': { label: 'انتهى', icon: 'fa-hourglass-end', class: 'expired' },
    'blocked': { label: 'محظور', icon: 'fa-ban', class: 'blocked' },
    'closed': { label: 'مغلق', icon: 'fa-lock', class: 'closed' }
  };
  return map[status] || map['not-started'];
}

// ============================================================
// 🧹 Reset exam
// ============================================================
async function resetExamForUser(examId) {
  const key = `exam_${examId}`;
  console.log(`🧹 resetting exam ${examId}`);

  // 1) امسح من mySubs المحلي
  if (mySubs && mySubs[examId]) {
    delete mySubs[examId];
    saveCache(CACHE_KEYS.examSubs, mySubs);
  }

  // 2) امسح التسليم القديم من Firebase
  try {
    const ref = doc(db, 'exam_subs', 'all');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      let items = snap.data().items || [];
      const before = items.length;
      items = items.filter(s => !(s.examId === examId && s.userId === userId));
      if (items.length !== before) {
        await setDoc(ref, { items, updatedAt: serverTimestamp() });
        console.log(`🧹 removed old exam submission ${examId}`);
      }
    }
  } catch (e) {
    console.error('reset exam submission error:', e);
  }

  // 3) امسح closedItems القديمة من user_access + users/all
  try {
    const uaRef = doc(db, 'user_access', userId);
    // ✅ الحذف الصحيح لمفتاح داخل map (setDoc+merge لا يحذفه)
    await updateDoc(uaRef, { [`closedItems.${key}`]: deleteField() });
    console.log(`🧹 removed closedItems[${key}] from user_access`);
  } catch (e) {}

  try {
    const userRef = doc(db, 'users', 'all');
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const usersList = userSnap.data().items || [];
      const uIdx = usersList.findIndex(u => u.id === userId);
      if (uIdx !== -1 && usersList[uIdx].closedItems && usersList[uIdx].closedItems[key]) {
        delete usersList[uIdx].closedItems[key];
        await setDoc(userRef, { items: usersList, updatedAt: serverTimestamp() });
        console.log(`🧹 removed closedItems[${key}] from users/all`);
      }
    }
  } catch (e) {}

  // 4) امسح hidden flag
  try {
    const ref = doc(db, 'settings', 'hidden_results');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const hsr = data.hiddenStudentResults || {};
      if (hsr[key] && hsr[key].includes(userId)) {
        hsr[key] = hsr[key].filter(id => id !== userId);
        await setDoc(ref, { ...data, hiddenStudentResults: hsr });
      }
    }
  } catch (e) {}

  if (hiddenStudentResults[key]) {
    hiddenStudentResults[key].delete(userId);
  }
}

// ============================================================
// 🎨 Hash
// ============================================================
function computeDataHash() {
  const access = getMyAccess();
  return JSON.stringify({
    ex: allExams.map(e => `${e.id}:${e.status}:${e.grade || ''}:${e.startAt || ''}`).sort(),
    subs: Object.keys(mySubs).sort().map(k => {
      const s = mySubs[k];
      return `${k}:${s?.submitted ? 1 : 0}:${s?.corrected ? 1 : 0}:${s?.score || 0}`;
    }),
    grade: myGrade,
    hidden: Array.from(hiddenExams).sort(),
    hiddenResults: Object.keys(hiddenStudentResults).sort().map(k =>
      `${k}:${Array.from(hiddenStudentResults[k]).sort().join(',')}`
    ),
    openAccess: Object.keys(access.openAccess).sort(),
    blocked: Object.keys(access.blockedItems).sort(),
    closed: Object.keys(access.closedItems).sort(),
    filter: currentFilter,
    q: searchQuery,
    loaded: hasLoadedOnce
  });
}

// ============================================================
// 🎨 Render
// ============================================================
function scheduleRender(force = false) {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => applyFilters(force), 50);
}

function applyFilters(force = false) {
  const hash = computeDataHash();
  if (!force && hash === lastDataHash) return;
  lastDataHash = hash;

  const q = cleanInput(searchQuery).toLowerCase();
  let base = allExams.filter(e => e.status === 'published');

  base = base.filter(e => !e.grade || e.grade === myGrade);
  base = base.filter(e => !hiddenExams.has(e.id));

  if (currentFilter !== 'all') {
    if (currentFilter === 'completed') {
      base = base.filter(e => {
        const s = getExamStatus(e);
        return s === 'passed' || s === 'failed';
      });
    } else {
      base = base.filter(e => getExamStatus(e) === currentFilter);
    }
  }

  if (q) {
    base = base.filter(e =>
      (e.name || '').toLowerCase().includes(q) ||
      (e.description || '').toLowerCase().includes(q)
    );
  }

  base.sort((a, b) => (b.id || 0) - (a.id || 0));

  filteredExams = base;
  renderExams();
  updateFilterCounts();
}

function updateFilterCounts() {
  const published = allExams.filter(e => e.status === 'published');
  const filtered = published.filter(e => !hiddenExams.has(e.id));

  $('filterAll').textContent = filtered.length;
  $('filterOpened').textContent = filtered.filter(e => getExamStatus(e) === 'opened').length;
  $('filterNotStarted').textContent = filtered.filter(e => getExamStatus(e) === 'not-started').length;
  $('filterUpcoming').textContent = filtered.filter(e => getExamStatus(e) === 'upcoming').length;
  $('filterPending').textContent = filtered.filter(e => getExamStatus(e) === 'pending').length;
  $('filterCompleted').textContent = filtered.filter(e => {
    const s = getExamStatus(e);
    return s === 'passed' || s === 'failed';
  }).length;
  $('filterBlocked').textContent = filtered.filter(e => getExamStatus(e) === 'blocked').length;
}


// ============================================================
// ⚡ ملخص «حالتي في الامتحانات» + كارت «امتحانك الجاي»
// كله من البيانات المحمّلة نفسها — صفر قراءات زيادة
// ============================================================
function exVisibleExams() {
  return allExams.filter(e =>
    e.status === 'published' &&
    (!e.grade || e.grade === myGrade) &&
    !hiddenExams.has(e.id)
  );
}

function exWhenLabel(startAt) {
  // رقم واحد لوقت الفتح في كل حتة: نفس الدالة اللي كارت العدّاد بيستخدمها
  const ms = new Date(startAt) - new Date();
  if (!(ms > 0)) return '';
  return `بيفتح بعد ${formatCountdownArabic(ms)}`;
}

function exDateTime(startAt) {
  try {
    return new Date(startAt).toLocaleString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
}

function renderExamSummary() {
  const box = $('exSummary');
  if (!box) return;
  if (!hasLoadedOnce) { box.hidden = true; return; }
  const visible = exVisibleExams();
  if (!visible.length) { box.hidden = true; return; }

  let activeCount = 0, graded = 0, sumPct = 0, nextUp = null;
  visible.forEach(e => {
    const st = getExamTimeStatus(e);
    if (st === 'active') activeCount++;
    if (st === 'upcoming' && e.startAt) {
      const t = new Date(e.startAt).getTime();
      if (!nextUp || t < nextUp.t) nextUp = { t, at: e.startAt };
    }
    const sub = mySubs[e.id];
    if (sub && sub.submitted && sub.corrected) {
      const total = sub.totalScore || (e.questions || []).reduce((a, q) => a + (q.score || 1), 0);
      if (total > 0) { sumPct += Math.min(100, Math.round(((sub.score || 0) / total) * 100)); graded++; }
    }
  });

  const avg = graded ? Math.round(sumPct / graded) + '%' : '—';
  const nextTxt = nextUp ? exDateTime(nextUp.at) : 'مفيش';

  box.hidden = false;
  box.innerHTML = `
    <div class="ex-summary-top">
      <span class="ex-summary-title">حالتي في الامتحانات</span>
      <span class="ex-summary-sub">${activeCount ? activeCount + ' متاح الآن' : 'مفيش متاح دلوقتي'}</span>
    </div>
    <div class="ex-summary-row">
      <div class="ex-summary-item"><span class="ex-summary-num">${activeCount}</span><span class="ex-summary-lbl">متاح الآن</span></div>
      <div class="ex-summary-item"><span class="ex-summary-num" style="font-size:12.5px">${nextTxt}</span><span class="ex-summary-lbl">الامتحان الجاي</span></div>
      <div class="ex-summary-item"><span class="ex-summary-num">${avg}</span><span class="ex-summary-lbl">متوسط النسبة</span></div>
    </div>
  `;
}

function renderNextExam() {
  const box = $('exNext');
  if (!box) return;
  if (!hasLoadedOnce) { box.hidden = true; return; }
  const visible = exVisibleExams();
  let pick = null;
  visible.forEach(e => {
    const st = getExamTimeStatus(e);
    if (st === 'active') { if (!pick || pick.st !== 'active') pick = { e, st }; return; }
    if (st === 'upcoming' && e.startAt) {
      const t = new Date(e.startAt).getTime();
      if (!pick || (pick.st === 'upcoming' && t < pick.t)) pick = { e, st, t };
    }
  });
  if (!pick) { box.hidden = true; return; }

  const e = pick.e;
  const isActive = pick.st === 'active';
  const dur = (e.durationValue > 0 && e.durationUnit !== 'none') ? formatDuration(e.durationValue, e.durationUnit) : '';
  box.hidden = false;
  box.innerHTML = `
    <div class="ex-next-label">${isActive ? 'متاح الآن' : 'امتحانك الجاي'}</div>
    <div class="ex-next-name">${escapeHtml(e.name || 'امتحان')}</div>
    <div class="ex-next-meta">
      <span><i class="fas fa-clock"></i> ${isActive ? 'مفتوح دلوقتي' : exDateTime(e.startAt)}</span>
      ${dur ? `<span><i class="fas fa-hourglass-half"></i> ${dur}</span>` : ''}
    </div>
    <button class="ex-next-btn" data-next-open="${e.id}"${(!mzSubsReady && mzSubsState === 'loading') ? ' disabled' : ''}>${(!mzSubsReady && mzSubsState === 'loading') ? 'بيتحمّل...' : (isActive ? 'ابدأ الامتحان' : 'افتح الامتحان')}</button>
  `;
  const btn = box.querySelector('[data-next-open]');
  if (btn) btn.addEventListener('click', () => {
    const card = document.querySelector(`.exam-card[data-exam-id="${e.id}"]`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const startBtn = card.querySelector('[data-action="start"]');
      if (startBtn) startBtn.click();
    } else {
      handleStartExam(e);
    }
  });
}

function renderExams() {
  const grid = $('examsGrid');

  renderExamSummary();
  renderNextExam();

  if (!hasLoadedOnce) {
    grid.innerHTML = `
      <div class="loading-state">
        <i class="fas fa-spinner"></i>
        <div>جاري تحميل الامتحانات...</div>
      </div>
    `;
    return;
  }

  if (filteredExams.length === 0) {
    const noData = allExams.length === 0;
    grid.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-graduation-cap"></i>
        <h3>${noData ? 'لا توجد امتحانات بعد' : 'لا توجد نتائج'}</h3>
        <p>${noData ? 'سيتم عرض الامتحانات هنا عند إضافتها لفرقتك' : 'جرّب البحث بكلمة أخرى'}</p>
      </div>
    `;
    return;
  }

  const loadingEl = grid.querySelector('.loading-state, .empty-state');
  if (loadingEl) loadingEl.remove();

  const existing = new Map();
  grid.querySelectorAll('.exam-card').forEach(el => {
    existing.set(String(el.dataset.examId), el);
  });

  const seen = new Set();

  filteredExams.forEach(exam => {
    const idStr = String(exam.id);
    seen.add(idStr);
    const oldCard = existing.get(idStr);
    const newCard = createExamCard(exam);

    if (oldCard) {
      if (oldCard.outerHTML !== newCard.outerHTML) {
        oldCard.replaceWith(newCard);
      }
    } else {
      grid.appendChild(newCard);
    }
  });

  existing.forEach((el, id) => {
    if (!seen.has(id)) el.remove();
  });

  startCountdowns();
  startOpenAccessCountdowns();
}

function createExamCard(exam) {
  const card = document.createElement('div');
  const status = getExamStatus(exam);
  card.className = 'exam-card ' + status;
  card.dataset.examId = exam.id;

  const statusInfo = getStatusInfo(status);
  const sub = mySubs[exam.id];

  const questionsCount = (exam.questions || []).length;
  const totalScore = (exam.questions || []).reduce((sum, q) => sum + (q.score || 1), 0);

  const gradeBadge = exam.grade
    ? `<span class="exam-badge grade"><i class="fas fa-graduation-cap"></i> ${escapeHtml(exam.grade)}</span>`
    : '';

  const pwBadge = exam.passwordType === 'none'
    ? `<span class="exam-badge no-password"><i class="fas fa-unlock"></i> بدون كلمة سر</span>`
    : `<span class="exam-badge password"><i class="fas fa-key"></i> بكلمة سر</span>`;

  const corrBadge = exam.correctionType === 'manual'
    ? `<span class="exam-badge manual"><i class="fas fa-clipboard-check"></i> تصحيح يدوي</span>`
    : `<span class="exam-badge auto"><i class="fas fa-bolt"></i> تصحيح تلقائي</span>`;

  const qBadge = `<span class="exam-badge questions"><i class="fas fa-list-check"></i> ${questionsCount} سؤال</span>`;

  const durationBadge = exam.durationValue > 0 && exam.durationUnit !== 'none'
    ? `<span class="exam-badge duration"><i class="fas fa-clock"></i> ${formatDuration(exam.durationValue, exam.durationUnit)}</span>`
    : '';

  let resultBoxHTML = '';
  const isResultHidden = (hiddenStudentResults[`exam_${exam.id}`] || new Set()).has(userId);

  if (status !== 'opened' && sub && sub.submitted && sub.corrected && !isResultHidden) {
    const percent = sub.totalScore > 0 ? Math.round((sub.score / sub.totalScore) * 100) : 0;
    const passed = percent >= 50;
    resultBoxHTML = `
      <div class="exam-result-box ${passed ? 'passed' : 'failed'}">
        <i class="fas ${passed ? 'fa-trophy' : 'fa-times-circle'}"></i>
        <span>${passed ? 'ناجح' : 'راسب'}</span>
        <span class="exam-result-score">${sub.score} / ${sub.totalScore}</span>
      </div>
    `;
  } else if (status !== 'opened' && sub && sub.submitted && sub.corrected && isResultHidden) {
    resultBoxHTML = `
      <div class="exam-result-box hidden-result">
        <i class="fas fa-eye-slash"></i>
        <span>النتيجة مخفية من الإدارة</span>
      </div>
    `;
  }

  const whenChipHTML = (status === 'upcoming' && exam.startAt)
    ? `<div class="ex-when" data-ex-when="${exam.startAt}"><i class="far fa-clock"></i> <span class="ex-when-txt">${exWhenLabel(exam.startAt)}</span> · ${exDateTime(exam.startAt)}</div>`
    : '';

  const exTotal = (sub && sub.totalScore) || totalScore || 0;
  const exPercent = (sub && sub.corrected && exTotal > 0)
    ? Math.min(100, Math.round(((sub.score || 0) / exTotal) * 100))
    : null;
  let scoreBarHTML = '';
  if (status !== 'opened' && sub && sub.submitted) {
    if (exPercent !== null && !isResultHidden) {
      scoreBarHTML = `
        <div class="ex-score-bar"><span class="${exPercent >= 50 ? 'pass' : 'fail'}" style="width:${exPercent}%"></span></div>
        <div class="ex-score-cap"><span>${exPercent}%</span><span>${sub.score} من ${sub.totalScore}</span></div>
      `;
    } else if (!sub.corrected) {
      scoreBarHTML = `<div class="ex-score-cap"><span>مستني التصحيح</span><span>تم التسليم</span></div>`;
    }
  }

  let openBoxHTML = '';
  const access = getMyAccess();
  if (status === 'opened' && access.openAccess[`exam_${exam.id}`]) {
    openBoxHTML = `
      <div class="exam-open-box" data-open-countdown="${exam.id}">
        <i class="fas fa-hourglass-half"></i>
        <div class="countdown-info">
          <span class="countdown-label">⏰ الوقت المتبقي لك</span>
          <span class="countdown-value" id="openCountdown-${exam.id}">—</span>
        </div>
      </div>
    `;
  }

  let countdownBoxHTML = '';
  if (status === 'upcoming' && exam.startAt) {
    countdownBoxHTML = `
      <div class="exam-countdown-box" data-countdown-exam="${exam.id}">
        <i class="fas fa-hourglass-start"></i>
        <div class="countdown-info">
          <span class="countdown-label">يبدأ بعد</span>
          <span class="countdown-value" id="examCountdown-${exam.id}">—</span>
        </div>
      </div>
    `;
  }

  let actionsHTML = '';

  if (status === 'blocked') {
    actionsHTML = `
      <button class="btn-action" disabled style="background: rgba(192, 57, 43, 0.1); color: var(--error); border: 1.5px solid var(--error);">
        <i class="fas fa-ban"></i>
        <span>محظور من الإدارة</span>
      </button>
    `;
  } else if (status === 'closed') {
    actionsHTML = `
      <button class="btn-action" disabled style="background: color-mix(in srgb, var(--c-warn) 25%, transparent); color: var(--warning); border: 1.5px solid var(--warning);">
        <i class="fas fa-lock"></i>
        <span>مغلق من الإدارة</span>
      </button>
    `;
  } else if (status === 'not-started') {
    actionsHTML = `
      <button class="btn-action primary" data-action="start">
        <i class="fas fa-play"></i>
        <span>ابدأ الامتحان</span>
      </button>
    `;
  } else if (status === 'opened') {
    actionsHTML = `
      <button class="btn-action primary" data-action="start">
        <i class="fas fa-bolt"></i>
        <span>ابدأ الآن (مفتوح لك)</span>
      </button>
    `;
  } else if (status === 'upcoming') {
    actionsHTML = `
      <button class="btn-action info" disabled>
        <i class="fas fa-hourglass-start"></i>
        <span>لم يبدأ بعد</span>
      </button>
    `;
  } else if (status === 'pending') {
    actionsHTML = `
      <button class="btn-action info" disabled>
        <i class="fas fa-hourglass-half"></i>
        <span>جاري المراجعة والرصد...</span>
      </button>
    `;
  } else if (status === 'passed' || status === 'failed') {
    actionsHTML = `
      <a href="results.html" class="btn-action info">
        <i class="fas fa-eye"></i>
        <span>عرض التفاصيل</span>
      </a>
    `;
  } else if (status === 'expired') {
    actionsHTML = `
      <button class="btn-action info" disabled>
        <i class="fas fa-hourglass-end"></i>
        <span>انتهى الامتحان</span>
      </button>
    `;
  }

  card.innerHTML = `
    <div class="exam-status ${statusInfo.class}">
      <i class="fas ${statusInfo.icon}"></i>
      <span>${statusInfo.label}</span>
    </div>

    <div class="exam-header">
      <div class="exam-header-icon">
        <i class="fas fa-graduation-cap"></i>
      </div>
      <div class="exam-header-info">
        <div class="exam-name">${escapeHtml(exam.name)}</div>
        <div class="exam-code">
          <i class="fas fa-hashtag"></i> #${exam.id}
        </div>
      </div>
    </div>

    <div class="exam-body">
      ${exam.description ? `<div class="exam-desc">${escapeHtml(exam.description)}</div>` : ''}

      <div class="exam-stats">
        <div class="exam-stat">
          <div class="exam-stat-value" style="color: var(--info);">${questionsCount}</div>
          <div class="exam-stat-label">سؤال</div>
        </div>
        <div class="exam-stat">
          <div class="exam-stat-value" style="color: var(--accent);">${totalScore}</div>
          <div class="exam-stat-label">درجة</div>
        </div>
        <div class="exam-stat">
          <div class="exam-stat-value" style="color: var(--c-primary-ink, var(--primary));">50%</div>
          <div class="exam-stat-label">للنجاح</div>
        </div>
      </div>

      ${whenChipHTML}
      ${openBoxHTML}
      ${countdownBoxHTML}
      ${resultBoxHTML}
      ${scoreBarHTML}

      <div class="exam-info-row" style="gap: 6px; flex-wrap: wrap;">
        ${gradeBadge}
        ${qBadge}
        ${durationBadge}
        ${pwBadge}
        ${corrBadge}
      </div>

      <div class="exam-actions">
        ${actionsHTML}
      </div>
    </div>
  `;

  const startBtn = card.querySelector('[data-action="start"]');
  if (startBtn) {
    startBtn.addEventListener('click', () => handleStartExam(exam));
  }

  return card;
}

// ============================================================
// ⏰ Countdowns
// ============================================================
function startCountdowns() {
  if (countdownInterval) clearInterval(countdownInterval);

  countdownInterval = setInterval(() => {
    document.querySelectorAll('[data-ex-when]').forEach(el => {
      const txt = el.querySelector('.ex-when-txt');
      if (!txt) return;
      const ms = new Date(el.dataset.exWhen) - new Date();
      txt.textContent = ms > 0 ? `بيفتح بعد ${formatCountdownArabic(ms)}` : 'بدأ الآن';
    });
    document.querySelectorAll('[data-countdown-exam]').forEach(el => {
      const examId = parseInt(el.dataset.countdownExam);
      const exam = allExams.find(e => e.id === examId);
      if (!exam || !exam.startAt) return;

      const startAt = new Date(exam.startAt);
      const diff = startAt - new Date();

      const elValue = $('examCountdown-' + examId);
      if (!elValue) return;

      if (diff <= 0) {
        elValue.textContent = 'بدأ الآن';
        setTimeout(() => applyFilters(true), 1000);
      } else {
        elValue.textContent = formatCountdownArabic(diff);
      }
    });
  }, 1000);
}

function startOpenAccessCountdowns() {
  if (openCountdownInterval) clearInterval(openCountdownInterval);

  openCountdownInterval = setInterval(() => {
    document.querySelectorAll('[data-open-countdown]').forEach(el => {
      const examId = parseInt(el.dataset.openCountdown);
      const access = getMyAccess();
      const oa = access.openAccess[`exam_${examId}`];
      if (!oa) return;

      const endAt = new Date(oa.endAt);
      const diff = endAt - new Date();

      const elValue = $('openCountdown-' + examId);
      if (!elValue) return;

      if (diff <= 0) {
        elValue.textContent = 'انتهى الوقت';
        el.classList.add('danger');
        setTimeout(() => applyFilters(true), 1500);
      } else {
        elValue.textContent = formatTime(diff);
        if (diff < 5 * 60 * 1000) {
          el.classList.add('danger');
        } else {
          el.classList.remove('danger');
        }
      }
    });
  }, 1000);
}

// ============================================================
// 🎯 Start Exam
// ============================================================
async function handleStartExam(exam) {
  /* فرع الفشل: مش بنفتح محاولة جديدة وإحنا مش عارفين تسليماته —
     بس «لسه بيحمّل» مش «فشل»، والفرق بينهم هو اللي بيخلي الطالب ياخد قرار صح. */
  if (!mzSubsReady && !(mySubs && mySubs[exam.id])) {
    if (mzSubsState === 'loading') {
      return showToast('لسه بنحمّل بيانات تسليماتك، ثانية واحدة وجرّب تاني', 'info');
    }
    /* ضغطة واحدة بتحاول تصلّح — بس ما نسيبهاش معلّقة: فايربيز بيعيد المحاولة لوحده
       وممكن تاخد ثواني طويلة، والطالب واقف مستني. بعد ٤ ثواني بنرد عليه. */
    const ok = await Promise.race([
      mzRetrySubs(),
      new Promise((r) => setTimeout(() => r(false), 4000))
    ]);
    if (!ok && !(mySubs && mySubs[exam.id])) {
      return showToast('مش قادرين نحمّل بيانات تسليماتك دلوقتي. مفتحتش أي محاولة ومفيش حاجة اتضاعت — المحاولة هتفتح لوحدها أول ما البيانات توصل. جرّب تاني بعد شوية.', 'error');
    }
  }

  const status = getExamStatus(exam);

  if (status === 'blocked') {
    return showToast('🚫 أنت محظور من هذا الامتحان من قبل الإدارة', 'error');
  }

  if (status === 'closed') {
    return showToast('🔒 هذا الامتحان مغلق من قبل الإدارة', 'warning');
  }

  if (status === 'upcoming') {
    return showToast('⏳ لم يبدأ الامتحان بعد', 'warning');
  }

  if (status === 'expired') {
    return showToast('⏰ انتهى وقت الامتحان', 'warning');
  }

  if (status === 'opened') {
    await resetExamForUser(exam.id);
  }

  shownAccessFor.delete(exam.id);

  if (exam.passwordType !== 'none') {
    openPasswordModal(exam);
    return;
  }

  if (status === 'opened' && !shownAccessFor.has(exam.id)) {
    showAccessInfoModal(exam);
    return;
  }

  showInstructionsModal(exam);
}

// ============================================================
// 🔑 Password Modal
// ============================================================
let pendingExam = null;

function openPasswordModal(exam) {
  pendingExam = exam;
  $('passwordMessage').textContent = `الامتحان "${exam.name}" محمي بكلمة سر`;
  $('passwordInput').value = '';
  $('passwordError').style.display = 'none';
  $('passwordModal').classList.add('show');
  setTimeout(() => $('passwordInput').focus(), 150);
}

function closePasswordModal() {
  $('passwordModal').classList.remove('show');
  pendingExam = null;
}

$('passwordCancel').addEventListener('click', closePasswordModal);
$('passwordModal').addEventListener('click', (e) => {
  if (e.target === $('passwordModal')) closePasswordModal();
});

$('passwordInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('passwordSubmit').click();
  }
});

$('passwordSubmit').addEventListener('click', async () => {
  if (!pendingExam) return;

  const input = cleanInput($('passwordInput').value).toUpperCase();
  const errEl = $('passwordError');
  errEl.style.display = 'none';

  if (!input) {
    errEl.textContent = 'الرجاء إدخال كلمة السر';
    errEl.style.display = 'block';
    return;
  }

  const exam = pendingExam;
  let expectedPassword = '';

  if (exam.passwordType === 'manual') {
    expectedPassword = (exam.manualPassword || '').toUpperCase();
  } else if (exam.passwordType === 'userCode') {
    expectedPassword = (myUserData?.code || '').toUpperCase();
  } else if (exam.passwordType === 'random') {
    const sub = mySubs[exam.id];
    if (sub && sub.password) {
      expectedPassword = sub.password.toUpperCase();
    }
  }

  if (input !== expectedPassword) {
    errEl.textContent = 'كلمة السر غير صحيحة';
    errEl.style.display = 'block';
    $('passwordInput').value = '';
    $('passwordInput').focus();
    return;
  }

  closePasswordModal();

  const status = getExamStatus(exam);
  if (status === 'opened' && !shownAccessFor.has(exam.id)) {
    setTimeout(() => showAccessInfoModal(exam), 200);
  } else {
    setTimeout(() => showInstructionsModal(exam), 200);
  }
});

// ============================================================
// 🎉 Access Info Modal
// ============================================================
let pendingAccessExam = null;

function showAccessInfoModal(exam) {
  const access = getMyAccess();
  const oa = access.openAccess[`exam_${exam.id}`];
  if (!oa) {
    showInstructionsModal(exam);
    return;
  }

  pendingAccessExam = exam;

  const endAt = new Date(oa.endAt);
  const totalMs = endAt - new Date(oa.startAt);
  const remainingMs = endAt - new Date();

  $('accessExamName').textContent = exam.name;
  $('accessDuration').textContent = formatDurationHuman(totalMs);
  $('accessRemaining').textContent = formatTime(remainingMs);

  $('accessInfoModal').classList.add('show');
}

// أي ضغطة جوه الكارت بتدخل الامتحان — مش لازم الطالب يعرف إن فيه زرار اسمه «ابدأ الآن»
$('accessInfoModal').addEventListener('click', (e) => {
  if (!e.target.closest('#accessInfoModal .modal-box')) return;
  if (e.target.closest('#accessInfoLater')) return;
  if (e.target.closest('#accessInfoStart')) return;
  const b = $('accessInfoStart');
  if (b) b.click();
});
$('accessInfoStart').addEventListener('click', () => {
  $('accessInfoModal').classList.remove('show');
  const exam = pendingAccessExam;
  if (exam) {
    shownAccessFor.add(exam.id);
    pendingAccessExam = null;
    setTimeout(() => showInstructionsModal(exam), 200);
  }
});

$('accessInfoLater').addEventListener('click', () => {
  $('accessInfoModal').classList.remove('show');
  pendingAccessExam = null;
});

$('accessInfoModal').addEventListener('click', (e) => {
  if (e.target === $('accessInfoModal')) {
    $('accessInfoModal').classList.remove('show');
    pendingAccessExam = null;
  }
});

// ============================================================
// 📋 Instructions Modal
// ============================================================
function showInstructionsModal(exam) {
  currentExam = exam;

  $('instructionsTitle').textContent = `تعليمات امتحان: ${exam.name}`;
  $('instrDuration').textContent = formatDuration(exam.durationValue, exam.durationUnit);
  $('instrQuestions').textContent = `${(exam.questions || []).length} سؤال`;
  $('instrTotalScore').textContent = `${(exam.questions || []).reduce((sum, q) => sum + (q.score || 1), 0)} درجة`;

  $('instructionsModal').classList.add('show');
}

$('instrCancelBtn').addEventListener('click', () => {
  $('instructionsModal').classList.remove('show');
  currentExam = null;
});

$('instructionsModal').addEventListener('click', (e) => {
  if (e.target === $('instructionsModal')) {
    $('instructionsModal').classList.remove('show');
    currentExam = null;
  }
});

$('instrStartBtn').addEventListener('click', async () => {
  if (!currentExam) return;
  $('instructionsModal').classList.remove('show');
  const exam = currentExam;
  currentExam = null;
  await startExamMode(exam);
});

// ============================================================
// 🎬 Solve Mode
// ============================================================
// ============================================================
// 🛡️ مكافحة الغش
// ============================================================
let mzViolations = 0;
let mzHiddenAt = 0;
let mzFsWanted = false;
let mzOrder = [];
let mzCur = 0;
let mzNavEl = null;
let mzStartAt = null;
let mzGuardsOn = false;

const MZ_GRACE_MS = 3000;
const MZ_MAX_VIOL = 3;

function mzStartKey(id) { return 'exam_start_' + userId + '_' + id; }
function mzAnsKey(id) { return 'exam_ans_' + userId + '_' + id; }

// الإجابات محفوظة على الجهاز — صفر كتابة على قاعدة البيانات
function mzSaveAnswers(id) {
  if (!id) return;
  try { localStorage.setItem(mzAnsKey(id), JSON.stringify(currentAnswers || {})); } catch (e) {}
}
function mzLoadAnswers(id) {
  try {
    const raw = localStorage.getItem(mzAnsKey(id));
    if (!raw) return {};
    const o = JSON.parse(raw);
    return (o && typeof o === 'object') ? o : {};
  } catch (e) { return {}; }
}
function mzClearAnswers(id) {
  try { localStorage.removeItem(mzAnsKey(id)); } catch (e) {}
}

function mzHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function mzRng(seed) {
  return function () {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function mzShuffleIndexes(n, seedStr) {
  const rnd = mzRng(mzHash(seedStr));
  const a = [];
  for (let i = 0; i < n; i++) a.push(i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// وقت البداية: السيرفر هو المرجع لو عنده وقت مسجل، عشان مسح بيانات المتصفح ما يرجّعش الساعة
// وقت البداية: مستند المحاولة exam_subs/<id>__<uid> هو المرجع، والكتابة مرة واحدة عند البداية
function mzStartIso(exam) {
  if (mzStartAt) { try { return mzStartAt.toISOString(); } catch (e) {} }
  try { return localStorage.getItem(mzStartKey(exam.id)) || null; } catch (e) { return null; }
}

async function mzResolveStart(exam) {
  const key = mzStartKey(exam.id);
  const subRef = doc(db, 'exam_subs', `${exam.id}__${userId}`);

  let subData = null;
  try {
    const snap = await getDoc(subRef);
    if (snap.exists()) subData = snap.data();
  } catch (e) {}

  // علامة بداية محفوظة على السيرفر → هي المرجع، حتى لو المستخدم مسح بيانات المتصفح
  if (subData && subData.startedAt && !isNaN(new Date(subData.startedAt).getTime())) {
    try { localStorage.setItem(key, subData.startedAt); } catch (e) {}
    return new Date(subData.startedAt);
  }
  // تسليم قديم بدون وقت بداية: نحترم وقت التسليم
  if (subData && subData.submitted && subData.submittedAt && !isNaN(new Date(subData.submittedAt).getTime())) {
    try { localStorage.setItem(key, subData.submittedAt); } catch (e) {}
    return new Date(subData.submittedAt);
  }

  let localIso = null;
  try { localIso = localStorage.getItem(key); } catch (e) {}
  if (localIso && isNaN(new Date(localIso).getTime())) localIso = null;

  const chosen = localIso || new Date().toISOString();
  try { localStorage.setItem(key, chosen); } catch (e) {}

  // كتابة واحدة لكل محاولة: علامة بداية صريحة، ما تنفعش تبان كتسليم
  try {
    await setDoc(subRef, {
      examId: exam.id,
      userId: userId,
      examName: exam.name || '',
      userGrade: exam.grade || '',
      startedAt: chosen,
      started: true,
      submitted: false,
      isStartMarker: true,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (e) { console.warn('start marker write skipped:', e && e.message); }

  return new Date(chosen);
}

function mzConfirmTakeover() {
  return new Promise(resolve => {
    const w = document.createElement('div');
    w.className = 'mz-modal';
    w.innerHTML = '<div class="mz-modal-box"><h3>الامتحان مفتوح على جهاز آخر</h3>'
      + '<p>الامتحان ده مفتوح دلوقتي على جهاز تاني. لو كملت هنا، لازم تقفل الجهاز التاني.</p>'
      + '<div class="mz-modal-actions"><button type="button" class="mz-btn" data-mz="no">إلغاء</button>'
      + '<button type="button" class="mz-btn primary" data-mz="yes">أكمل هنا</button></div></div>';
    w.addEventListener('click', ev => {
      const a = ev.target.closest('[data-mz]');
      if (!a) return;
      const yes = a.dataset.mz === 'yes';
      w.remove();
      resolve(yes);
    });
    document.body.appendChild(w);
  });
}

async function mzAcquireLock(exam) {
  try {
    const ref = doc(db, 'exam_locks', exam.id + '_' + userId);
    const snap = await getDoc(ref);
    const mine = Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    if (snap.exists()) {
      const d = snap.data() || {};
      const age = Date.now() - new Date(d.at || 0).getTime();
      const limit = getDurationMs(exam.durationValue, exam.durationUnit) + 15 * 60000;
      if (d.sessionId && d.sessionId !== mine && age < limit) {
        const ok = await mzConfirmTakeover();
        if (!ok) return false;
      }
    }
    await setDoc(ref, { sessionId: mine, at: new Date().toISOString(), examId: exam.id, userId: userId }, { merge: true });
    return true;
  } catch (e) {
    return true;
  }
}

function mzWarn(label, n) {
  let w = document.getElementById('mzWarn');
  if (!w) {
    w = document.createElement('div');
    w.id = 'mzWarn';
    w.className = 'mz-warn';
    document.body.appendChild(w);
  }
  w.innerHTML = '<i class="fas fa-triangle-exclamation"></i>'
    + '<div><b>مخالفة ' + n + ' من ' + MZ_MAX_VIOL + '</b><span>' + label + '</span></div>'
    + '<button type="button" aria-label="إغلاق">&times;</button>';
  w.querySelector('button').addEventListener('click', () => w.remove());
  setTimeout(() => { if (w && w.isConnected) w.remove(); }, 8000);
}

function mzViolKey(id) { return 'exam_viol_' + userId + '_' + id; }

// العداد محفوظ على الجهاز، فإعادة تحميل الصفحة ما بترجّعهوش صفر
function mzStoredViolations(id) {
  try {
    const raw = localStorage.getItem(mzViolKey(id));
    if (!raw) return 0;
    const o = JSON.parse(raw);
    const n = parseInt(o && o.n, 10);
    return isFinite(n) && n > 0 ? n : 0;
  } catch (e) { return 0; }
}

function mzViolation(reason) {
  if (!currentExam || isSubmitting) return;
  mzViolations++;
  const label = reason === 'fullscreen' ? 'الخروج من وضع ملء الشاشة' : 'الخروج من صفحة الامتحان';
  try {
    localStorage.setItem(mzViolKey(currentExam.id),
      JSON.stringify({ n: mzViolations, last: reason, at: new Date().toISOString() }));
  } catch (e) {}
  if (mzViolations >= MZ_MAX_VIOL) {
    showToast('🚫 ثلاث مخالفات — تسليم تلقائي', 'error');
    autoSubmit('violations');
    return;
  }
  mzWarn(label, mzViolations);
}

function mzEnterFullscreen() {
  const el = document.documentElement;
  const fn = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!fn) return;
  try {
    const p = fn.call(el);
    if (p && p.catch) p.catch(() => {});
    mzFsWanted = true;
  } catch (e) {}
}

function mzExitFullscreen() {
  mzFsWanted = false;
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      const fn = document.exitFullscreen || document.webkitExitFullscreen;
      if (fn) fn.call(document);
    }
  } catch (e) {}
}

function mzOnFsChange() {
  const fs = document.fullscreenElement || document.webkitFullscreenElement;
  if (!fs && mzFsWanted && currentExam && !isSubmitting) {
    mzFsWanted = false;
    mzViolation('fullscreen');
  }
}

function mzInstallGuards() {
  if (mzGuardsOn) return;
  mzGuardsOn = true;
  const block = ev => {
    if (!currentExam || isSubmitting) return;
    ev.preventDefault();
    return false;
  };
  ['copy', 'cut', 'paste', 'contextmenu', 'dragstart'].forEach(t => document.addEventListener(t, block, true));
  document.addEventListener('selectstart', ev => {
    if (!currentExam || isSubmitting) return;
    const t = ev.target;
    if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) return;
    ev.preventDefault();
  }, true);
  document.addEventListener('fullscreenchange', mzOnFsChange);
  document.addEventListener('webkitfullscreenchange', mzOnFsChange);
}

function mzRenderNav(total) {
  if (!mzNavEl || !mzNavEl.isConnected) {
    mzNavEl = document.createElement('div');
    mzNavEl.className = 'mz-qnav';
    mzNavEl.addEventListener('click', ev => {
      const b = ev.target.closest('[data-mz]');
      if (!b || b.disabled) return;
      if (b.dataset.mz === 'prev' && mzCur > 0) mzCur--;
      if (b.dataset.mz === 'next' && mzCur < mzOrder.length - 1) mzCur++;
      renderSolveQuestions();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    const body = $('solveBody');
    body.parentNode.insertBefore(mzNavEl, body.nextSibling);
  }
  mzNavEl.innerHTML =
    '<button type="button" class="mz-qnav-btn" data-mz="prev"' + (mzCur === 0 ? ' disabled' : '') + '><i class="fas fa-chevron-right"></i> السابق</button>' +
    '<span class="mz-qnav-count">سؤال ' + (mzCur + 1) + ' من ' + total + '</span>' +
    '<button type="button" class="mz-qnav-btn" data-mz="next"' + (mzCur >= total - 1 ? ' disabled' : '') + '><i class="fas fa-chevron-left"></i> التالي</button>';
}

async function startExamMode(exam) {
  currentExam = exam;
  currentAnswers = mzLoadAnswers(exam.id);
  isSubmitting = false;
  try {
    const sb = $('solveSubmitBtn');
    if (sb) {
      sb.disabled = false;
      sb.innerHTML = '<i class="fas fa-paper-plane"></i> <span>تسليم الامتحان</span>';
    }
  } catch (e) {}
  hasWarned1Min = false;

  const untimed = exam.durationUnit === 'none';
  const durationMs = getDurationMs(exam.durationValue, exam.durationUnit);
  // ⛔ امتحان من غير وقت محدد: مفيش محاولة ومفيش تسليم تلقائي.
  //    من غير الحاجز ده examEndAt = وقت البداية، فالامتحان كان بيقفل ويسلّم محاولة فاضية
  //    في نفس اللحظة اللي الطالب بيفتحها فيها، والطالب يشوف «راسب» من غير ما يشوف سؤال.
  //    لكن وحدة 'none' معناها «امتحان مفتوح بلا مؤقت» — ده مسموح، وبيمشي من غير عدّاد ومن غير تسليم تلقائي.
  if (!untimed && !(durationMs > 0)) {
    showToast('⏱️ الامتحان ده مش محدد له وقت من المدرس — مش هنبدأ محاولة، ومفيش حاجة اتسجلت في حسابك. كلّم المدرس يحدد وقت الامتحان.', 'error');
    return;
  }
  const mzStartedAt = await mzResolveStart(exam);
  mzStartAt = mzStartedAt;
  examEndAt = untimed ? null : new Date(mzStartedAt.getTime() + durationMs);
  if (examEndAt && examEndAt.getTime() <= Date.now()) {
    showToast('⏰ انتهى وقت هذا الامتحان — جاري التسليم', 'warning');
    autoSubmit('timeout');
    return;
  }
  const mzLockOk = await mzAcquireLock(exam);
  if (!mzLockOk) {
    showToast('تم إلغاء فتح الامتحان', 'info');
    return;
  }
  mzViolations = mzStoredViolations(exam.id);
  if (mzViolations >= MZ_MAX_VIOL) {
    showToast('🚫 المخالفات وصلت الحد — تسليم تلقائي', 'error');
    autoSubmit('violations');
    return;
  }
  mzHiddenAt = 0;
  mzOrder = [];
  mzCur = 0;

  $('solveTitle').textContent = exam.name;
  $('solveSubtitle').textContent = `#${exam.id} · ${(exam.questions || []).length} سؤال`;

  renderSolveQuestions();

  $('totalQuestions').textContent = (exam.questions || []).length;
  updateAnsweredCount();

  $('solveMode').classList.add('show');
  document.body.style.overflow = 'hidden';
  window.scrollTo({ top: 0, behavior: 'smooth' });

  startExamTimer();
  addPreventExitListeners();
  if (mzViolations > 0) {
    showToast('⚠️ عندك ' + mzViolations + ' مخالفة محفوظة من قبل — باقي ' + (MZ_MAX_VIOL - mzViolations) + ' وتسليم', 'warning');
  }
  mzInstallGuards();
  mzEnterFullscreen();

  if (exam.passwordType === 'random') {
    try {
      const ref = doc(db, 'exam_subs', 'all');
      const snap = await getDoc(ref);
      let items = snap.exists() ? (snap.data().items || []) : [];
      const idx = items.findIndex(s => s.examId === exam.id && s.userId === userId);
      if (idx !== -1) {
        items[idx].started = true;
        items[idx].startedAt = new Date().toISOString();
        await setDoc(ref, { items, updatedAt: serverTimestamp() });
      }
    } catch (e) {
      console.error(e);
    }
  }
}

function renderSolveQuestions() {
  const body = $('solveBody');
  const qs = (currentExam && currentExam.questions) || [];
  if (!mzOrder.length || mzOrder.length !== qs.length) {
    mzOrder = mzShuffleIndexes(qs.length, userId + ':' + currentExam.id + ':' + (mzStartAt ? mzStartAt.toISOString() : ''));
    mzCur = 0;
  }
  if (mzCur >= qs.length) mzCur = qs.length - 1;
  if (mzCur < 0) mzCur = 0;
  body.innerHTML = '';
  const qIdx = mzOrder[mzCur];
  if (qs[qIdx]) body.appendChild(createSolveQuestionCard(qs[qIdx], mzCur));
  mzRenderNav(qs.length);
}

function createSolveQuestionCard(q, idx) {
  const card = document.createElement('div');
  card.className = 'solve-question-card';
  card.dataset.qid = q.id;

  const typeLabel = q.type === 'mcq' ? 'اختيار متعدد' : 'مقالي';

  let optionsHTML = '';

  if (q.type === 'mcq') {
    optionsHTML = `
      <div class="solve-options">
        ${q.options.map((opt, i) => `
          <button type="button" class="solve-option" data-option-idx="${i}">
            <div class="solve-option-check">
              <i class="fas fa-check"></i>
            </div>
            <div class="solve-option-text">${escapeHtml(opt.text)}</div>
          </button>
        `).join('')}
      </div>
    `;
  } else {
    const savedEssay = (currentAnswers[q.id] && currentAnswers[q.id].text) || '';
    optionsHTML = `
      <textarea class="solve-essay-input" data-essay-input placeholder="اكتب إجابتك هنا...">${escapeHtml(savedEssay)}</textarea>
    `;
  }

  card.innerHTML = `
    <div class="solve-q-header">
      <span class="solve-q-num">
        <i class="fas fa-hashtag"></i> سؤال ${idx + 1}
      </span>
      <span class="solve-q-type ${q.type}">
        <i class="fas ${q.type === 'mcq' ? 'fa-circle-check' : 'fa-pen-fancy'}"></i>
        ${typeLabel}
      </span>
      <span class="solve-q-score">
        <i class="fas fa-star"></i> ${q.score || 1}
      </span>
    </div>

    <div class="solve-q-title">${escapeHtml(q.title)}</div>

    ${optionsHTML}
  `;

  if (q.type === 'mcq') {
    const saved = currentAnswers[q.id];
    if (saved && Array.isArray(saved.selectedIndices) && saved.selectedIndices.length) {
      card.querySelectorAll('.solve-option').forEach((btn, i) => {
        if (saved.selectedIndices.includes(i)) btn.classList.add('selected');
      });
    }
    card.querySelectorAll('.solve-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const optIdx = parseInt(btn.dataset.optionIdx);
        handleOptionClick(q.id, optIdx, card, q);
      });
    });
  } else {
    card.querySelector('[data-essay-input]').addEventListener('input', (e) => {
      currentAnswers[q.id] = { text: e.target.value };
      mzSaveAnswers(currentExam && currentExam.id);
      updateAnsweredCount();
    });
  }

  return card;
}

function handleOptionClick(qId, optIdx, cardEl, question) {
  let answer = currentAnswers[qId];

  if (!answer || !answer.selectedIndices) {
    answer = { selectedIndices: [] };
  }

  const selectedIndices = [...answer.selectedIndices];
  const correctCount = question.options.filter(o => o.correct).length;
  const allowMultiple = correctCount > 1;

  if (allowMultiple) {
    const idx = selectedIndices.indexOf(optIdx);
    if (idx !== -1) selectedIndices.splice(idx, 1);
    else selectedIndices.push(optIdx);
  } else {
    if (selectedIndices.includes(optIdx) && selectedIndices.length === 1) {
      selectedIndices.length = 0;
    } else {
      selectedIndices.length = 0;
      selectedIndices.push(optIdx);
    }
  }

  currentAnswers[qId] = { selectedIndices };
  mzSaveAnswers(currentExam && currentExam.id);

  cardEl.querySelectorAll('.solve-option').forEach((btn, i) => {
    btn.classList.toggle('selected', selectedIndices.includes(i));
  });

  updateAnsweredCount();
}

function updateAnsweredCount() {
  if (!currentExam) return;
  const total = (currentExam.questions || []).length;
  let answered = 0;

  (currentExam.questions || []).forEach(q => {
    const ans = currentAnswers[q.id];
    if (!ans) return;

    if (q.type === 'mcq') {
      if (ans.selectedIndices && ans.selectedIndices.length > 0) answered++;
    } else {
      if (ans.text && ans.text.trim()) answered++;
    }
  });

  $('answeredCount').textContent = answered;
  const percent = total > 0 ? (answered / total) * 100 : 0;
  $('solveProgressFill').style.width = percent + '%';

  const submitBtn = $('solveSubmitBtn');
  const hint = $('submitHint');

  if (answered === total && total > 0) {
    submitBtn.disabled = false;
    hint.innerHTML = `<i class="fas fa-check-circle" style="color: var(--success);"></i> <span>يمكنك التسليم الآن</span>`;
  } else {
    submitBtn.disabled = true;
    hint.innerHTML = `<i class="fas fa-info-circle"></i> <span>يجب حل جميع الأسئلة لتفعيل زر التسليم (${answered}/${total})</span>`;
  }
}

// ============================================================
// ⏰ Exam Timer
// ============================================================
function startExamTimer() {
  if (examTimerInterval) clearInterval(examTimerInterval);

  const timerEl = $('examTimer');
  const valueEl = $('examTimerValue');

  // امتحان مفتوح بلا وقت: مفيش عدّاد ومفيش تسليم تلقائي — التسليم يدوي بس
  if (!examEndAt) {
    if (timerEl) timerEl.className = 'exam-timer';
    if (valueEl) valueEl.textContent = 'بدون وقت';
    return;
  }

  const updateTimer = () => {
    if (!examEndAt) return;
    const diff = examEndAt - new Date();

    if (diff <= 0) {
      valueEl.textContent = '00:00';
      timerEl.className = 'exam-timer danger';
      clearInterval(examTimerInterval);
      autoSubmit('timeout');
      return;
    }

    valueEl.textContent = formatTime(diff);

    const minutes = diff / 60000;

    if (minutes <= 1 && !hasWarned1Min) {
      hasWarned1Min = true;
      timerEl.className = 'exam-timer danger';
      playAlertSound();
      showToast('⚠️ تبقى أقل من دقيقة!', 'warning');
    } else if (minutes <= 5) {
      timerEl.className = 'exam-timer danger';
    } else if (minutes <= 10) {
      timerEl.className = 'exam-timer warning';
    } else {
      timerEl.className = 'exam-timer';
    }
  };

  updateTimer();
  examTimerInterval = setInterval(updateTimer, 1000);
}

function playAlertSound() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.type = 'sine';
    oscillator.frequency.value = 800;

    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);

    for (let i = 0; i < 3; i++) {
      const t = audioCtx.currentTime + i * 0.3;
      gainNode.gain.setValueAtTime(0.3, t);
      gainNode.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
    }

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 1);

    if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 200]);
  } catch (e) {
    console.log('sound error:', e);
  }
}

// ============================================================
// 🚫 منع الخروج
// ============================================================
function handleBeforeUnload(e) {
  if (!isSubmitting && currentExam) {
    try { localStorage.setItem('exam_left_' + userId + '_' + currentExam.id, new Date().toISOString()); } catch (er) {}
    e.preventDefault();
    e.returnValue = 'لو خرجت الآن تُحسب مخالفة، وثلاث مخالفات تسلّم الامتحان تلقائياً';
    return e.returnValue;
  }
}

function handleVisibilityChange() {
  if (!currentExam || isSubmitting) return;
  if (document.hidden) {
    if (!mzHiddenAt) mzHiddenAt = Date.now();
    return;
  }
  const away = mzHiddenAt ? Date.now() - mzHiddenAt : 0;
  mzHiddenAt = 0;
  if (away >= MZ_GRACE_MS) mzViolation('leave');
}

function handlePopState(e) {
  if (currentExam && !isSubmitting) {
    e.preventDefault();
    history.pushState(null, '', location.href);
    showToast('⚠️ لا يمكنك الرجوع — اضغط تسليم لإنهاء الامتحان', 'warning');
  }
}

function addPreventExitListeners() {
  window.addEventListener('beforeunload', handleBeforeUnload);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('popstate', handlePopState);
}

function removePreventExitListeners() {
  window.removeEventListener('beforeunload', handleBeforeUnload);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  window.removeEventListener('popstate', handlePopState);
}

// ============================================================
// 📤 Submit
// ============================================================
$('solveSubmitBtn').addEventListener('click', async () => {
  if (!currentExam || isSubmitting) return;

  const total = (currentExam.questions || []).length;
  const answered = parseInt($('answeredCount').textContent) || 0;

  if (answered < total) {
    return showToast(`يجب حل جميع الأسئلة (${answered}/${total})`, 'warning');
  }

  const c = await showConfirm({
    title: 'تسليم الامتحان',
    message: 'هل أنت متأكد من تسليم الامتحان؟ لن تتمكن من التعديل بعد التسليم.',
    icon: 'fa-paper-plane',
    iconType: 'success',
    okText: 'تسليم'
  });
  if (!c) return;

  await doSubmit('manual');
});

async function autoSubmit(reason) {
  if (isSubmitting) return;
  isSubmitting = true;

  const reasonMessages = {
    'timeout': '⏰ انتهى الوقت! جاري التسليم تلقائياً...',
    'exit': '⚠️ تم اكتشاف خروج — جاري التسليم تلقائياً...',
    'violations': '🚫 ثلاث مخالفات — جاري تسليم الامتحان تلقائياً...'
  };

  showToast(reasonMessages[reason] || 'جاري التسليم...', 'warning');

  await new Promise(r => setTimeout(r, 500));
  await doSubmit(reason);
}

// محاولة انتهى وقتها والطالب مش موجود: تتسلم بإجاباتها المحفوظة بدل ما تفضل معلقة
let mzSweepDone = false;
let mzSubsReady = false;
/* حالة قراءة تسليمات الطالب: loading / ready / failed.
   «لسه بيحمّل» مش «فشل»: زرار البدء بيعرف يفرّق بينهم. */
let mzSubsState = 'loading';
setTimeout(function () {
  try {
    if (mzSubsState !== 'loading') return;
    mzSubsState = 'failed';
    /* الزرار ما يفضلش مقفول للأبد: نرجّعه يتفعّل مباشرة، والضغطة بعدها بتعيد المحاولة */
    var b = document.querySelector('.ex-next-btn[data-next-open]');
    if (b) { b.disabled = false; b.textContent = 'ابدأ الامتحان'; }
    try { renderNextExam(); } catch (e) {}
    try { scheduleRender(true); } catch (e) {}
  } catch (e) {}
}, 12000);
async function mzSweepExpiredAttempts() {
  if (mzSweepDone) return;
  if (!mzSubsReady) { setTimeout(() => { mzSweepExpiredAttempts(); }, 4000); return; } // ما نسلمش قبل ما نعرف تسليمات الطالب
  mzSweepDone = true;
  try {
    const list = (allExams || []).filter(e => e && e.status === 'published');
    for (const exam of list) {
      try {
        const sub = mySubs[exam.id];
        if (sub && sub.submitted) continue;
        let startIso = null;
        try { startIso = localStorage.getItem(mzStartKey(exam.id)); } catch (e) {}
        if (!startIso) continue;
        const st = new Date(startIso).getTime();
        if (isNaN(st)) continue;
        const dur = getDurationMs(exam.durationValue, exam.durationUnit);
        if (!dur || st + dur > Date.now()) continue;

        currentExam = exam;
        currentAnswers = mzLoadAnswers(exam.id);
        await doSubmit('timeout');
        showToast('⏰ تم تسليم محاولة انتهى وقتها بإجاباتك المحفوظة', 'info');
        scheduleRender(true);
        break; // تسليم واحد بس في كل تحميل
      } catch (e) { console.warn('mzSweepExpiredAttempts item', e); }
    }
  } catch (e) { console.warn('mzSweepExpiredAttempts', e); }
}

async function doSubmit(reason = 'manual') {
  if (!currentExam) return;
  isSubmitting = true;

  const exam = currentExam;
  const questions = exam.questions || [];

  const btn = $('solveSubmitBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التسليم...';
  }

  try {
    let autoScore = 0;
    let autoTotal = 0;
    let needsManual = false;
    const corrections = {};

    questions.forEach(q => {
      const ans = currentAnswers[q.id];
      const qScore = q.score || 1;
      autoTotal += qScore;

      if (q.type === 'mcq') {
        const selectedIndices = (ans && ans.selectedIndices) || [];
        const correctIndices = q.options.map((o, i) => o.correct ? i : -1).filter(i => i !== -1);

        const isCorrect =
          selectedIndices.length === correctIndices.length &&
          selectedIndices.every(i => correctIndices.includes(i));

        if (isCorrect) autoScore += qScore;
        corrections[q.id] = isCorrect ? 'correct' : 'wrong';
      } else {
        if (exam.correctionType === 'manual') needsManual = true;
      }
    });

    let score = 0;
    let total = autoTotal;
    let corrected = false;

    if (exam.correctionType === 'auto' && !needsManual) {
      score = autoScore;
      corrected = true;
    }

    let password = '';
    if (exam.passwordType === 'random') {
      const oldSub = mySubs[exam.id];
      password = oldSub?.password || '';
    }

    const subData = {
      examId: exam.id,
      examName: exam.name,
      userId: userId,
      userName: userName,
      userGrade: exam.grade,
      password,
      violations: mzViolations,
      startedAt: mzStartIso(exam),
      isStartMarker: false,
      answers: currentAnswers,
      submitted: true,
      submittedAt: new Date().toISOString(),
      submittedBy: reason,
      corrected: corrected,
      correctedAt: corrected ? new Date().toISOString() : null,
      correction: exam.correctionType === 'auto' ? corrections : {},
      score: score,
      totalScore: total,
      correctionType: exam.correctionType,
      updatedAt: new Date().toISOString()
    };

        // one document per submission. exam_subs/all is left untouched as the old backup.
    try {
      await setDoc(doc(db, 'exam_subs', `${exam.id}__${userId}`), { ...subData, updatedAt: new Date().toISOString() });
    } catch (err) {
      try { alert('تعذّر حفظ التسليم'); } catch (_) {}
      throw err;
    }

    // ✅ user_access: امسح openAccess وأضف closedItems
    try {
      const accessKey = `exam_${exam.id}`;
      const uaRef = doc(db, 'user_access', userId);
      const uaSnap = await getDoc(uaRef);
      const closedEntry = {
        type: 'exam',
        itemId: exam.id,
        closedAt: new Date().toISOString(),
        closedBy: 'auto_after_submit',
        autoClosed: true
      };

      // ✅ الحذف الصحيح: setDoc+merge مبيمسحش مفتاح جوه map، فبنستخدم updateDoc + deleteField
      if (uaSnap.exists()) {
        await updateDoc(uaRef, {
          [`openAccess.${accessKey}`]: deleteField(),
          [`closedItems.${accessKey}`]: closedEntry,
          updatedAt: serverTimestamp()
        });
      } else {
        await setDoc(uaRef, {
          closedItems: { [accessKey]: closedEntry },
          updatedAt: serverTimestamp()
        }, { merge: true });
      }

      console.log('✅ تم غلق الامتحان في user_access');
    } catch (e) {
      console.error('auto-close user_access error:', e);
    }

    // fallback: users/all — clears a stale openAccess entry only (reopen detection reads it).
    // closedItems is not written here any more: user_access/{uid} owns it, and writing it into
    // this document grew it by ~113 bytes per exam, against Firestore's 1 MiB document cap.
    try {
      const userRef = doc(db, 'users', 'all');
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const usersList = userSnap.data().items || [];
        const uIdx = usersList.findIndex(u => u.id === userId);
        const key = `exam_${exam.id}`;
        if (uIdx !== -1 && usersList[uIdx].openAccess && usersList[uIdx].openAccess[key]) {
          delete usersList[uIdx].openAccess[key];
          await setDoc(userRef, { items: usersList, updatedAt: serverTimestamp() });
        }
      }
    } catch (e) {}

    if (!mySubs) mySubs = {};
    mySubs[exam.id] = subData;
    saveCache(CACHE_KEYS.examSubs, mySubs);

    if (examTimerInterval) clearInterval(examTimerInterval);
    examTimerInterval = null;
    examEndAt = null;
    mzExitFullscreen();
    try {
      localStorage.removeItem(mzStartKey(exam.id));
      mzClearAnswers(exam.id);
      localStorage.removeItem(mzViolKey(exam.id));
      localStorage.removeItem('exam_left_' + userId + '_' + exam.id);
    } catch (e) {}

    removePreventExitListeners();

    $('solveMode').classList.remove('show');
    document.body.style.overflow = '';
    currentExam = null;
    currentAnswers = {};

    shownAccessFor.clear();

    showResultScreen(exam, {
      score, total, corrected, needsManual, reason
    });

    scheduleRender(true);

  } catch (e) {
    console.error(e);
    isSubmitting = false;
    showToast('حدث خطأ أثناء التسليم: ' + e.message, 'error');
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane"></i> <span>تسليم الامتحان</span>';
    }
  }
}

// ============================================================
// 🎉 Result Screen
// ============================================================
function showResultScreen(exam, { score, total, corrected, needsManual, reason }) {
  const screen = $('resultScreen');
  const iconEl = $('resultIcon');
  const titleEl = $('resultTitle');
  const msgEl = $('resultMessage');
  const scoreBox = $('resultScoreBox');
  const percentEl = $('resultScorePercent');
  const detailEl = $('resultScoreDetail');

  if (!corrected) {
    iconEl.className = 'result-icon pending';
    iconEl.innerHTML = '<i class="fas fa-hourglass-half"></i>';
    titleEl.className = 'result-title pending';
    titleEl.textContent = '✅ تم استلام إجاباتك';
    msgEl.innerHTML = 'جاري المراجعة ورصد درجاتك.<br><br>يمكنك متابعة نتيجتك من قسم <strong>النتائج</strong>.';
    scoreBox.style.display = 'none';
  } else {
    const percent = total > 0 ? Math.round((score / total) * 100) : 0;
    const passed = percent >= 50;

    if (passed) {
      iconEl.className = 'result-icon passed';
      iconEl.innerHTML = '<i class="fas fa-trophy"></i>';
      titleEl.className = 'result-title passed';
      titleEl.textContent = '🎉 مبروك، ناجح!';
      msgEl.innerHTML = reason === 'timeout'
        ? 'انتهى الوقت وتم التسليم تلقائياً — لقد اجتزت الامتحان بنجاح! ✅'
        : reason === 'exit'
        ? 'تم التسليم التلقائي بسبب الخروج — لقد اجتزت الامتحان بنجاح! ✅'
        : 'أحسنت! لقد اجتزت الامتحان بنجاح.';
    } else {
      iconEl.className = 'result-icon failed';
      iconEl.innerHTML = '<i class="fas fa-times-circle"></i>';
      titleEl.className = 'result-title failed';
      titleEl.textContent = 'للأسف، راسب';
      msgEl.innerHTML = reason === 'timeout'
        ? 'انتهى الوقت وتم التسليم تلقائياً. يمكنك مراجعة إجاباتك من قسم النتائج.'
        : reason === 'exit'
        ? 'تم التسليم التلقائي بسبب الخروج. يمكنك مراجعة إجاباتك من قسم النتائج.'
        : 'لم تجتز الامتحان هذه المرة. يمكنك مراجعة إجاباتك من قسم النتائج.';
    }

    scoreBox.style.display = 'block';
    percentEl.className = 'result-score-percent ' + (passed ? 'passed' : 'failed');
    percentEl.textContent = percent + '%';
    detailEl.textContent = `${score} من ${total} درجة`;
  }

  screen.classList.add('show');
  document.body.style.overflow = 'hidden';
  isSubmitting = false;
}

function closeResultScreen() {
  $('resultScreen').classList.remove('show');
  document.body.style.overflow = '';
  scheduleRender(true);
}

$('resultBackBtn').addEventListener('click', closeResultScreen);

// ============================================================
// 🚫 شاشة الطرد
// ============================================================
function showKickScreen(type) {
  const screen = $('resultScreen');
  const iconEl = $('resultIcon');
  const titleEl = $('resultTitle');
  const msgEl = $('resultMessage');
  const scoreBox = $('resultScoreBox');

  if (type === 'blocked') {
    iconEl.className = 'result-icon blocked';
    iconEl.innerHTML = '<i class="fas fa-ban"></i>';
    titleEl.className = 'result-title blocked';
    titleEl.textContent = '🚫 تم حظرك';
    msgEl.innerHTML = 'تم حظرك من هذا الامتحان من قبل الإدارة.<br><br>تم تسليم إجاباتك تلقائياً.';
  } else {
    iconEl.className = 'result-icon closed';
    iconEl.innerHTML = '<i class="fas fa-lock"></i>';
    titleEl.className = 'result-title closed';
    titleEl.textContent = '🔒 تم غلق الامتحان';
    msgEl.innerHTML = 'تم غلق الامتحان من قبل الإدارة.<br><br>تم تسليم إجاباتك تلقائياً.';
  }

  scoreBox.style.display = 'none';
  screen.classList.add('show');
  document.body.style.overflow = 'hidden';
}

// ============================================================
// 🚪 Logout
// ============================================================
// 🔔 فصل جهاز الإشعارات عن الحساب عند الخروج الصريح فقط (مش عند انتهاء الجلسة أو انقطاع النت)
// الإشعارات بتتربط تاني أول ما نفس الطالب يسجّل دخول.
async function mzUnbindPushOnLogout() {
  try {
    const t = localStorage.getItem('meezan_fcm_token');
    if (t) {
      const mod = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      await Promise.race([
        mod.deleteDoc(doc(db, 'push_tokens', t)).catch(() => {}),
        new Promise(r => setTimeout(r, 1200))
      ]);
    }
  } catch (e) {}
  try { localStorage.removeItem('meezan_fcm_token'); localStorage.removeItem('meezan_push_sig'); } catch (e) {}
}

async function handleLogout() {
  if (currentExam && !isSubmitting) {
    const c = await showConfirm({
      title: 'تحذير',
      message: 'أنت داخل امتحان! الخروج سيؤدي لتسليم تلقائي. هل أنت متأكد؟',
      icon: 'fa-exclamation-triangle',
      iconType: 'danger',
      okText: 'خروج وتسليم'
    });
    if (!c) return;
    await doSubmit('exit');
    setTimeout(async () => {
      try { await mzUnbindPushOnLogout(); } catch (e) {}
      clearExamCache();
      sessionStorage.clear();
      window.location.replace('login.html');
    }, 2000);
    return;
  }

  const c = await showConfirm({
    title: 'تسجيل الخروج',
    message: 'هل تريد تسجيل الخروج؟',
    icon: 'fa-sign-out-alt',
    iconType: 'warning',
    okText: 'خروج'
  });
  if (!c) return;
  try { await mzUnbindPushOnLogout(); } catch (e) {}
  clearExamCache();
  sessionStorage.clear();
  window.location.replace('login.html');
}

$('logoutBtn').addEventListener('click', handleLogout);
$('drawerLogoutBtn').addEventListener('click', () => {
  closeDrawer();
  setTimeout(handleLogout, 300);
});

// ============================================================
// 📱 Drawer
// ============================================================
const drawer = $('drawer');
const drawerOverlay = $('drawerOverlay');
const menuBtn = $('menuBtn');
const drawerClose = $('drawerClose');

menuBtn?.addEventListener('click', () => {
  if (currentExam) {
    showToast('⚠️ لا يمكنك فتح القائمة أثناء الامتحان', 'warning');
    return;
  }
  drawer.classList.add('open');
  drawerOverlay.classList.add('show');
  document.body.style.overflow = 'hidden';
});

function closeDrawer() {
  drawer.classList.remove('open');
  drawerOverlay.classList.remove('show');
  document.body.style.overflow = '';
}

drawerClose?.addEventListener('click', closeDrawer);
drawerOverlay?.addEventListener('click', closeDrawer);

// ============================================================
// 🔍 Search + Filters
// ============================================================
$('searchInput').addEventListener('input', (e) => {
  searchQuery = e.target.value;
  $('searchClear').classList.toggle('show', !!cleanInput(searchQuery));
  scheduleRender();
});

$('searchClear').addEventListener('click', () => {
  $('searchInput').value = '';
  searchQuery = '';
  $('searchClear').classList.remove('show');
  scheduleRender();
});

document.querySelectorAll('[data-filter]').forEach(btn => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    scheduleRender();
  });
});

// ============================================================
// 📡 Listeners
// ============================================================
function startExamsListener() {
  onSnapshot(doc(db, 'exams', 'all'), (snap) => {
    /* فرع الفشل: لقطة فاضية من الكاش المحلي مش إجابة — ما نمسحش بيها المحفوظ */
    if (snap.metadata && snap.metadata.fromCache && !snap.exists()) return;
    __examsFromServer = true;
    if (snap.exists()) {
      allExams = snap.data().items || [];
    } else {
      allExams = [];
    }
    saveCache(CACHE_KEYS.exams, allExams);
    markFirstSnapshot();
    scheduleRender();
  }, (err) => console.log('exams error:', err.message));
}

function startSubsListener() {
  // أول قراءة من المستند القديم مرة واحدة، حتى لا يختفي تسليم سُجّل قبل المستندات الفردية
  (async () => {
    try {
      const seed = await getDoc(doc(db, 'exam_subs', 'all'));
      const items = seed.exists() ? (seed.data().items || []) : [];
      items.forEach((sub) => {
        if (sub && sub.userId === userId && sub.examId && !(sub.examId in legacySubs)) legacySubs[sub.examId] = sub;
      });
      mySubs = { ...legacySubs, ...liveSubs };
      saveCache(CACHE_KEYS.examSubs, mySubs);
      scheduleRender();
    } catch (e) { console.log('subs seed error:', e.message); }
  })();
  // ثم نتابع مستندات هذا الطالب فقط، بدل قراءة مصفوفة كل الطلبة مع كل تسليم
  onSnapshot(query(collection(db, 'exam_subs'), where('userId', '==', userId)), (qs) => {
    /* نفس القاعدة: لقطة فاضية من الكاش مش «الطالب ماسلّمش» */
    if (qs.metadata && qs.metadata.fromCache && qs.empty) return;
    mzSubsReady = true;
    mzSubsState = 'ready';
    liveSubs = {};
    qs.forEach((d) => { const sub = d.data(); if (sub && sub.examId) liveSubs[sub.examId] = sub; });
    mySubs = { ...legacySubs, ...liveSubs };
    saveCache(CACHE_KEYS.examSubs, mySubs);
    markFirstSnapshot();
    scheduleRender();
  }, (err) => { mzSubsState = 'failed'; try { renderNextExam(); } catch (e) {} try { scheduleRender(true); } catch (e) {} console.log('subs error:', err.message); });
}
let legacySubs = {}, liveSubs = {};

/* محاولة قراءة واحدة عند الطلب: ضغطة واحدة تصلّح بدل ما نقول للطالب حدّث الصفحة */
async function mzRetrySubs() {
  try {
    const qs = await getDocs(query(collection(db, 'exam_subs'), where('userId', '==', userId)));
    liveSubs = {};
    qs.forEach((d) => { const sub = d.data(); if (sub && sub.examId) liveSubs[sub.examId] = sub; });
    mySubs = { ...legacySubs, ...liveSubs };
    mzSubsReady = true;
    mzSubsState = 'ready';
    saveCache(CACHE_KEYS.examSubs, mySubs);
    scheduleRender();
    return true;
  } catch (e) {
    mzSubsState = 'failed';
    return false;
  }
}

function startUserAccessListener() {
  if (!userId) return;

  if (userAccessUnsub) userAccessUnsub();

  userAccessUnsub = onSnapshot(doc(db, 'user_access', userId), (snap) => {
    const previousAccess = myUserAccess;

    /* فشل/كاش فاضي مش «مفيش صلاحية» */
    if (snap.metadata && snap.metadata.fromCache && !snap.exists()) return;

    if (snap.exists()) {
      myUserAccess = snap.data();
    } else {
      myUserAccess = null;
    }

    const cUser = loadPersonalCache(CACHE_KEYS.user) || { data: {} };
    saveCache(CACHE_KEYS.user, {
      user: cUser.data?.user || myUserData,
      access: myUserAccess
    });

    detectNewOpenAccess(previousAccess, myUserAccess);

    if (currentExam) {
      const examId = currentExam.id;
      const key = `exam_${examId}`;
      const access = getMyAccess();

      if (access.blockedItems[key] && !isStaleEntry(access.blockedItems[key], currentExam, mySubs[examId])) {
        forceKickCurrent('blocked');
        return;
      }

      const ci = access.closedItems[key];
      // لا نطرد الطالب إلا بإغلاق حقيقي من الإدارة (وليس الإغلاق التلقائي بعد التسليم أو إدخال قديم)
      if (ci && !isStaleEntry(ci, currentExam, mySubs[examId]) && !ci.autoClosed && ci.closedBy !== 'auto_after_submit') {
        const oa = access.openAccess[key];
        if (!oa || new Date(oa.endAt) <= new Date()) {
          forceKickCurrent('closed');
          return;
        }
      }
    }

    scheduleRender();
  }, (err) => {
    console.log('user_access error:', err.message);
  });
}

function startUserGradeListener() {
  if (!userId) return;
  if (userRole === 'teacher') {
    myGrade = '';
    return;
  }

  onSnapshot(doc(db, 'users', 'all'), (snap) => {
    if (snap.metadata && snap.metadata.fromCache && !snap.exists()) return;
    if (!snap.exists()) return;
    const items = snap.data().items || [];
    const user = items.find(u => u.id === userId);
    if (user) {
      const previousUser = myUserData;
      myUserData = user;
      myGrade = user.grade || '';
      // المرآة مش موجودة؟ نصلّحها من بيانات users/all اللي وصلت
      if (__exMirrorState === 'miss') {
        mirrorUserPublic(db, items, user.id).catch(() => {});
        __exMirrorState = 'healing';
      }
      const cUser = loadPersonalCache(CACHE_KEYS.user) || { data: {} };
      saveCache(CACHE_KEYS.user, {
        user,
        access: cUser.data?.access || myUserAccess
      });

      // ✅ كمان كشف فتح جديد لو جاء من users/all
      detectNewOpenAccessFromUser(previousUser, user);

      scheduleRender();
    }
  }, (err) => console.log('user grade error:', err.message));
}

function startHiddenResultsListener() {
  onSnapshot(doc(db, 'settings', 'hidden_results'), (snap) => {
    if (snap.metadata && snap.metadata.fromCache && !snap.exists()) return;
    if (!snap.exists()) return;
    const data = snap.data();

    hiddenExams = new Set(data.exams || []);

    hiddenStudentResults = {};
    const hsr = data.hiddenStudentResults || {};
    Object.keys(hsr).forEach(k => {
      hiddenStudentResults[k] = new Set(hsr[k] || []);
    });

    saveCache(CACHE_KEYS.hidden, {
      exams: Array.from(hiddenExams),
      hiddenStudentResults: Object.fromEntries(
        Object.entries(hiddenStudentResults).map(([k, v]) => [k, Array.from(v)])
      )
    });

    scheduleRender();
  }, (err) => console.log('hidden results error:', err.message));
}

async function detectNewOpenAccess(prevAccess, newAccess) {
  if (!newAccess?.openAccess) return;

  const keys = Object.keys(newAccess.openAccess);
  for (const key of keys) {
    const wasNotOpenBefore = !prevAccess?.openAccess?.[key];
    const examIdStr = key.replace('exam_', '');
    const examId = parseInt(examIdStr);
    if (isNaN(examId)) continue;

    const oa = newAccess.openAccess[key];
    if (!oa || new Date(oa.endAt) <= new Date()) continue;

    if (wasNotOpenBefore && !shownAccessFor.has(examId)) {
      await resetExamForUser(examId);

      const exam = allExams.find(e => e.id === examId);
      if (exam) {
        shownAccessFor.add(examId);
        const remainingMs = new Date(oa.endAt) - new Date();
        showToast(`🔓 تم فتح "${exam.name}" لك — متبقي ${formatDurationHuman(remainingMs)}`, 'info');
      }

      applyFilters(true);
    }
  }
}

// ✅ نفس الفكرة بس من users/all
async function detectNewOpenAccessFromUser(prevUser, newUser) {
  if (!newUser?.openAccess) return;

  const keys = Object.keys(newUser.openAccess);
  for (const key of keys) {
    const wasNotOpenBefore = !prevUser?.openAccess?.[key];
    const examIdStr = key.replace('exam_', '');
    const examId = parseInt(examIdStr);
    if (isNaN(examId)) continue;

    const oa = newUser.openAccess[key];
    if (!oa || new Date(oa.endAt) <= new Date()) continue;

    if (wasNotOpenBefore && !shownAccessFor.has(examId)) {
      await resetExamForUser(examId);

      const exam = allExams.find(e => e.id === examId);
      if (exam) {
        shownAccessFor.add(examId);
        const remainingMs = new Date(oa.endAt) - new Date();
        showToast(`🔓 تم فتح "${exam.name}" لك — متبقي ${formatDurationHuman(remainingMs)}`, 'info');
      }

      applyFilters(true);
    }
  }
}

async function forceKickCurrent(type) {
  if (!currentExam) return;

  $('solveMode').classList.remove('show');
  document.body.style.overflow = '';

  if (examTimerInterval) clearInterval(examTimerInterval);
  examTimerInterval = null;
  examEndAt = null;

  removePreventExitListeners();

  showKickScreen(type === 'blocked' ? 'blocked' : 'closed');

  try {
    const exam = currentExam;
    const questions = exam.questions || [];

    let autoScore = 0;
    let autoTotal = 0;
    const corrections = {};

    questions.forEach(q => {
      const ans = currentAnswers[q.id];
      const qScore = q.score || 1;
      autoTotal += qScore;

      if (q.type === 'mcq') {
        const selectedIndices = (ans && ans.selectedIndices) || [];
        const correctIndices = q.options.map((o, i) => o.correct ? i : -1).filter(i => i !== -1);
        const isCorrect =
          selectedIndices.length === correctIndices.length &&
          selectedIndices.every(i => correctIndices.includes(i));
        if (isCorrect) autoScore += qScore;
        corrections[q.id] = isCorrect ? 'correct' : 'wrong';
      }
    });

    let score = 0;
    let corrected = false;
    if (exam.correctionType === 'auto') {
      score = autoScore;
      corrected = true;
    }

    let password = '';
    if (exam.passwordType === 'random') {
      password = mySubs[exam.id]?.password || '';
    }

    const subData = {
      examId: exam.id,
      examName: exam.name,
      userId: userId,
      userName: userName,
      userGrade: exam.grade,
      password,
      answers: currentAnswers,
      submitted: true,
      submittedAt: new Date().toISOString(),
      submittedBy: 'admin_' + type,
      corrected: corrected,
      correctedAt: corrected ? new Date().toISOString() : null,
      correction: exam.correctionType === 'auto' ? corrections : {},
      score: score,
      totalScore: autoTotal,
      correctionType: exam.correctionType,
      updatedAt: new Date().toISOString()
    };

        // one document per submission. exam_subs/all is left untouched as the old backup.
    try {
      await setDoc(doc(db, 'exam_subs', `${exam.id}__${userId}`), { ...subData, updatedAt: new Date().toISOString() });
    } catch (err) {
      try { alert('تعذّر حفظ التسليم'); } catch (_) {}
      throw err;
    }

    if (!mySubs) mySubs = {};
    mySubs[exam.id] = subData;
    saveCache(CACHE_KEYS.examSubs, mySubs);

  } catch (e) {
    console.error('force submit error:', e);
  }

  mzClearAnswers(currentExam && currentExam.id);
  currentExam = null;
  currentAnswers = {};
}

// ============================================================
// 🔄 Migration (شغّلها مرة واحدة من console)
// ============================================================
window.__migrateUserAccessExams = async function() {
  try {
    const userRef = doc(db, 'users', 'all');
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      console.log('❌ users/all not found');
      return;
    }
    const users = snap.data().items || [];
    console.log(`🔄 migrating ${users.length} users...`);

    let migrated = 0;
    for (const u of users) {
      if (!u.id) continue;
      const accessData = {
        openAccess: u.openAccess || {},
        blockedItems: u.blockedItems || {},
        closedItems: u.closedItems || {},
        updatedAt: serverTimestamp()
      };
      try {
        await setDoc(doc(db, 'user_access', u.id), accessData, { merge: true });
        migrated++;
      } catch (e) {
        console.error(`❌ failed for ${u.id}:`, e.message);
      }
    }
    console.log(`✅ migrated ${migrated}/${users.length} users`);
    alert(`تم ترحيل ${migrated} طالب بنجاح`);
  } catch (e) {
    console.error(e);
    alert('خطأ في الترحيل: ' + e.message);
  }
};

// ============================================================
// 🚀 Init
// ============================================================
applyFromCache();

if (!hasLoadedOnce) {
  const grid = $('examsGrid');
  if (grid && !grid.querySelector('.exam-card')) {
    grid.innerHTML = `
      <div class="loading-state">
        <i class="fas fa-spinner"></i>
        <div>جاري تحميل الامتحانات...</div>
      </div>
    `;
  }
}

requestAnimationFrame(() => document.body.classList.add('ready'));

// ⚡ قراءة أولى سريعة عبر REST: مستمع Firestore بياخد ~3.6 ثانية لأول لقطة على 4G،
// والقراءة المباشرة بترجع في ~200ms. نرسم بالأولى، والمستمع يفضل شغال للتحديثات.
const FS_KEY = 'AIzaSyAmkCOrSaklhUiDdDfZCpSDQNmMYP-Gdw0';
const FS_BASE = 'https://firestore.googleapis.com/v1/projects/qanon-c716d/databases/(default)/documents/';
function fsDec(v){ if(!v||typeof v!=='object') return null; if(v.stringValue!==undefined) return v.stringValue; if(v.integerValue!==undefined) return Number(v.integerValue); if(v.doubleValue!==undefined) return v.doubleValue; if(v.booleanValue!==undefined) return v.booleanValue; if(v.nullValue!==undefined) return null; if(v.timestampValue!==undefined) return v.timestampValue; if(v.arrayValue) return (v.arrayValue.values||[]).map(fsDec); if(v.mapValue) return fsDecFields(v.mapValue.fields||{}); return null; }
function fsDecFields(f){ const o={}; for(const k in f) if(Object.prototype.hasOwnProperty.call(f,k)) o[k]=fsDec(f[k]); return o; }
// القراءة السريعة كانت من غير توكن → 403 → الصفحة تفترض "مفيش محتوى".
function fsAuthToken(){
  try{
    var app = (typeof db!=='undefined' && db && db.app) ? db.app : null;
    if(!app) return Promise.resolve(null);
    return import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js').then(function(M){
      var a=M.getAuth(app), u=a.currentUser;
      return u ? u.getIdToken() : null;
    }).catch(function(){ return null; });
  }catch(e){ return Promise.resolve(null); }
}
function fsFetchTok(path, left){
  return fsAuthToken().then(function(tok){
    return fetch(FS_BASE+path+'?key='+FS_KEY,{cache:'no-store',headers:tok?{Authorization:'Bearer '+tok}:{}});
  }).then(function(r){
    if(r.status===403 && left>0){ return new Promise(function(res){setTimeout(res,900);}).then(function(){return fsFetchTok(path,left-1);}); }
    return r;
  });
}
function fsGetDoc(path){
  return fsFetchTok(path,2)
    .then(r=>{ if(r.status===404) return null; if(!r.ok) throw new Error('fs '+r.status); return r.json(); })
    .then(j=> j ? fsDecFields(j.fields||{}) : null)
    .catch(()=>null);
}

let __examsFromServer = false;
(function fastExamsFirstRead(){
  fsGetDoc('exams/all').then(d=>{
    if (__examsFromServer) return;
    allExams = d && Array.isArray(d.items) ? d.items : [];
    saveCache(CACHE_KEYS.exams, allExams);
    markFirstSnapshot();
    scheduleRender(true);
  });
})();

// ⚡ المرآة الصغيرة user_public/<id>: الفرقة في ~1 كيلو بدل 1.37 ميجا (خلف مفتاح settings/users_public_enabled)
let __exMirrorState = 'unknown';
(function fastUserMirrorRead(){
  if (!userId) return;
  fsGetDoc('settings/users_public_enabled').then(flag=>{
    if (!flag || flag.enabled !== true) { __exMirrorState = 'off'; return; }
    return fsGetDoc('user_public/' + encodeURIComponent(String(userId))).then(m=>{
      if (!m) { __exMirrorState = 'miss'; return; }
      __exMirrorState = 'hit';
      if (!m.grade || myGrade) return;
      myGrade = m.grade;
      if (m.fullName) sessionStorage.setItem('meezan_fullname', m.fullName);
      console.log('⚡ grade from user_public:', m.grade);
      scheduleRender(true);
    });
  }).catch(()=>{ __exMirrorState = 'error'; });
})();

startExamsListener();
startSubsListener();
startUserAccessListener();
startUserGradeListener();
startHiddenResultsListener();

loadedTimer = setInterval(() => {
  if (allExams.length > 0 || Object.keys(mySubs).length > 0 || myUserAccess) {
    if (!hasLoadedOnce) {
      hasLoadedOnce = true;
      clearInterval(loadedTimer);
      scheduleRender(true);
    }
  }
}, 500);

setTimeout(() => {
  if (!hasLoadedOnce) {
    hasLoadedOnce = true;
    clearInterval(loadedTimer);
    scheduleRender(true);
  }
}, 5000);

// بعد ما بيانات التسليمات توصل، نسلم أي محاولة انتهى وقتها
setTimeout(() => { mzSweepExpiredAttempts(); }, 4000);

window.addEventListener('pageshow', (e) => {
  if (e.persisted && sessionStorage.getItem('meezan_logged_in') !== 'true') {
    window.location.replace('login.html');
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw1.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
