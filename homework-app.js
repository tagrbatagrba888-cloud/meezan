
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
  homeworks: 'meezan_hw_homeworks',
  hwSubs:    'meezan_hw_subs',
  user:      'meezan_hw_user',
  hidden:    'meezan_hw_hidden'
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
// مسودة إجابات الواجب مربوطة بالطالب صاحبها: طالب تاني على نفس الجهاز ما يشوفهاش
function draftKeyFor(hwId) { return 'hw_draft_' + (userId || 'anon') + '_' + hwId; }

// كاش شخصي: يرجع البيانات بس لو محفوظة لنفس الطالب الحالي
function loadPersonalCache(key) {
  const box = loadCache(key);
  if (!box) return null;
  if (!userId || String(box.uid || '') !== String(userId)) return null;
  return box;
}

function clearHomeworkCache() {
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
let allHomeworks = [];
let filteredHomeworks = [];
let mySubs = {};
let myGrade = '';
let myUserData = null;
let myUserAccess = null;
let hiddenHomeworks = new Set();
let hiddenStudentResults = {};

let currentFilter = 'all';
let searchQuery = '';

let currentHomework = null;
let currentAnswers = {};

let userAccessUnsub = null;

let shownAccessFor = new Set();
let countdownInterval = null;
let openCountdownInterval = null;

let renderTimer = null;
let lastDataHash = '';
let hasLoadedOnce = false;
let loadedTimer = null;
// أول ما توصل أول لقطة بيانات (حتى لو فاضية) نطفي السبينر بدل ما نستنى 5 ثواني
function markFirstSnapshot() {
  hideRefreshHint();
  if (hasLoadedOnce) return;
  hasLoadedOnce = true;
  if (loadedTimer) { clearInterval(loadedTimer); loadedTimer = null; }
  scheduleRender(true);
}
// شريط صغير "بيتحدّث…" يظهر بس لما نعرض نسخة محفوظة قبل ما البيانات توصل
function showRefreshHint() {
  let el = document.getElementById('mzRefreshHint');
  if (!el) {
    el = document.createElement('div');
    el.id = 'mzRefreshHint';
    el.className = 'mz-refresh-hint';
    el.textContent = 'بيتحدّث…';
    const g = document.getElementById('homeworksGrid') || document.querySelector('.hw-grid, .container');
    if (g && g.parentNode) g.parentNode.insertBefore(el, g); else return;
  }
  el.style.display = '';
}
function hideRefreshHint() {
  const el = document.getElementById('mzRefreshHint');
  if (el) el.style.display = 'none';
}

// ============================================================
// ⚡ تطبيق البيانات من الكاش فوراً
// ============================================================
function applyFromCache() {
  let hasAnything = false;

  // 🔒 كاش التسليمات شخصي: نستخدمه بس لو الكاش محفوظ لنفس الطالب الحالي
  const _cU = loadPersonalCache(CACHE_KEYS.user);
  const _cacheOwner = _cU && _cU.data && _cU.data.user ? String(_cU.data.user.id || '') : '';
  const _sameStudent = !!userId && _cacheOwner === String(userId);

  const cHw = loadCache(CACHE_KEYS.homeworks);
  if (cHw && Array.isArray(cHw.data)) {
    allHomeworks = cHw.data;
    console.log(`⚡ ${allHomeworks.length} homeworks from cache`);
    hasAnything = true;
  }

  const cSubs = loadPersonalCache(CACHE_KEYS.hwSubs);
  if (_sameStudent && cSubs && cSubs.data) {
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
    hiddenHomeworks = new Set(cHidden.data.homeworks || []);
    hiddenStudentResults = {};
    const hsr = cHidden.data.hiddenStudentResults || {};
    Object.keys(hsr).forEach(k => {
      hiddenStudentResults[k] = new Set(hsr[k] || []);
    });
    hasAnything = true;
  }

  if (hasAnything) {
    hasLoadedOnce = true;
    showRefreshHint();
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
    if (iconType === 'danger') { iconEl.style.background = 'var(--c-danger)'; iconEl.style.color = 'var(--c-on-danger)'; }
    else if (iconType === 'warning') { iconEl.style.background = 'var(--c-warn)'; iconEl.style.color = 'var(--c-on-warn)'; }
    else if (iconType === 'success') { iconEl.style.background = 'var(--c-ok)'; iconEl.style.color = 'var(--c-on-ok)'; }
    else { iconEl.style.background = 'var(--c-strong)'; iconEl.style.color = 'var(--c-onstrong)'; }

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
      window.__pendingAccessHW = null;
    }
    if ($('drawer').classList.contains('open')) closeDrawer();
  }
});

// ============================================================
// 🕒 Helpers
// ============================================================
function formatTimeRemaining(ms) {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (days > 0) {
    return `${days} يوم ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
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

// ============================================================
// 🔗 getMyAccess — يدمج user_access + users/all
// ============================================================
function getMyAccess() {
  const a1 = myUserAccess || {};
  const a2 = myUserData || {};

  const merged = {
    openAccess:   { ...(a2.openAccess   || {}), ...(a1.openAccess   || {}) },
    blockedItems: { ...(a2.blockedItems || {}), ...(a1.blockedItems || {}) },
    closedItems:  { ...(a2.closedItems  || {}), ...(a1.closedItems  || {}) }
  };

  // ✅ لو فيه openAccess نشط، امسح الـ closedItems المقابل له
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
// 🧹 Reset homework
// ============================================================
async function resetHomeworkForUser(hwId) {
  const key = `homework_${hwId}`;
  console.log(`🧹 resetting homework ${hwId}`);

  // 1) امسح المسودة المحلية
  try { localStorage.removeItem(draftKeyFor(hwId)); } catch (e) {}

  // 2) امسح من mySubs المحلي
  if (mySubs && mySubs[hwId]) {
    delete mySubs[hwId];
    saveCache(CACHE_KEYS.hwSubs, mySubs);
  }

  // 3) امسح التسليم القديم من Firebase
  try {
    const ref = doc(db, 'homework_subs', 'all');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      let items = snap.data().items || [];
      const before = items.length;
      items = items.filter(s => !(s.homeworkId === hwId && s.userId === userId));
      if (items.length !== before) {
        await setDoc(ref, { items, updatedAt: serverTimestamp() });
        console.log(`🧹 removed old submission for hw ${hwId}`);
      }
    }
  } catch (e) {
    console.error('reset submission error:', e);
  }

  // 4) امسح closedItems القديمة من user_access + users/all
  try {
    const uaRef = doc(db, 'user_access', userId);
    // ✅ الحذف الصحيح لمفتاح داخل map (setDoc+merge كان لا يحذفه)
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

  // 5) امسح hidden flag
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
// 🛡️ تجاهل الإدخالات القديمة (إغلاق/حظر لواجب سابق بنفس الرقم)
// ============================================================
function isStaleEntry(entry, hw) {
  if (!entry) return true;
  if (entry.itemId !== undefined && Number(entry.itemId) !== Number(hw.id)) return true;
  const t = Date.parse(entry.closedAt || entry.blockedAt || entry.createdAt || '');
  const c = Date.parse(hw.createdAt || '');
  return !isNaN(t) && !isNaN(c) && t < c;
}

// ============================================================
// 🎨 getHomeworkStatus — ترتيب أوضح
// ============================================================
function getHomeworkStatus(hw) {
  const sub = mySubs[hw.id];
  const key = `homework_${hw.id}`;
  const access = getMyAccess();

  // 1) محظور
  if (access.blockedItems[key] && !isStaleEntry(access.blockedItems[key], hw)) return 'blocked';

  // 2) openAccess نشط → opened (أعلى أولوية بعد blocked)
  if (access.openAccess[key]) {
    const oa = access.openAccess[key];
    if (new Date(oa.endAt) > new Date()) return 'opened';
    return 'closed';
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
  if (access.closedItems[key] && !isStaleEntry(access.closedItems[key], hw)) return 'closed';

  // 5) مسودة
  const draftKey = draftKeyFor(hw.id);
  if (localStorage.getItem(draftKey)) {
    return 'draft';
  }

  return 'not-started';
}

function getHomeworkStatusLabel(status) {
  const map = {
    'not-started': { label: 'لم يبدأ', icon: 'fa-circle', class: 'not-started' },
    'draft': { label: 'مسودة — كمّل', icon: 'fa-save', class: 'pending' },
    'opened': { label: '🔓 مفتوح لك', icon: 'fa-unlock', class: 'opened' },
    'pending': { label: 'قيد التصحيح', icon: 'fa-hourglass-half', class: 'pending' },
    'passed': { label: 'ناجح', icon: 'fa-check-circle', class: 'passed' },
    'failed': { label: 'راسب', icon: 'fa-times-circle', class: 'failed' },
    'blocked': { label: 'محظور', icon: 'fa-ban', class: 'blocked' },
    'closed': { label: 'مغلق', icon: 'fa-lock', class: 'closed' }
  };
  return map[status] || map['not-started'];
}

// ============================================================
// 🎨 Hash
// ============================================================
function computeDataHash() {
  const access = getMyAccess();
  return JSON.stringify({
    hw: allHomeworks.map(h => `${h.id}:${h.status}:${h.grade || ''}`).sort(),
    subs: Object.keys(mySubs).sort().map(k => {
      const s = mySubs[k];
      return `${k}:${s?.submitted ? 1 : 0}:${s?.corrected ? 1 : 0}:${s?.score || 0}`;
    }),
    grade: myGrade,
    hidden: Array.from(hiddenHomeworks).sort(),
    hiddenResults: Object.keys(hiddenStudentResults).sort().map(k =>
      `${k}:${Array.from(hiddenStudentResults[k]).sort().join(',')}`
    ),
    openAccess: Object.keys(access.openAccess).sort(),
    blocked: Object.keys(access.blockedItems).sort(),
    closed: Object.keys(access.closedItems).sort(),
    filter: currentFilter,
    q: searchQuery,
    drafts: allHomeworks.map(h => localStorage.getItem(draftKeyFor(h.id)) ? h.id : 0).filter(Boolean),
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
  let base = allHomeworks.filter(h => h.status === 'published');

  base = base.filter(h => !h.grade || h.grade === myGrade);
  base = base.filter(h => !hiddenHomeworks.has(h.id));

  if (currentFilter !== 'all') {
    base = base.filter(h => getHomeworkStatus(h) === currentFilter);
  }

  if (q) {
    base = base.filter(h =>
      (h.name || '').toLowerCase().includes(q) ||
      (h.description || '').toLowerCase().includes(q)
    );
  }

  base.sort((a, b) => (b.id || 0) - (a.id || 0));

  filteredHomeworks = base;
  renderHomeworks();
  updateFilterCounts();
}

function updateFilterCounts() {
  const published = allHomeworks.filter(h => h.status === 'published');
  const filtered = published.filter(h => (!h.grade || h.grade === myGrade) && !hiddenHomeworks.has(h.id));

  $('filterAll').textContent = filtered.length;
  $('filterOpened').textContent = filtered.filter(h => getHomeworkStatus(h) === 'opened').length;
  $('filterNotStarted').textContent = filtered.filter(h => getHomeworkStatus(h) === 'not-started').length;
  $('filterDraft').textContent = filtered.filter(h => getHomeworkStatus(h) === 'draft').length;
  $('filterPending').textContent = filtered.filter(h => getHomeworkStatus(h) === 'pending').length;
  $('filterCompleted').textContent = filtered.filter(h => {
    const s = getHomeworkStatus(h);
    return s === 'passed' || s === 'failed';
  }).length;
  $('filterBlocked').textContent = filtered.filter(h => getHomeworkStatus(h) === 'blocked').length;
}


// ============================================================
// ⚡ ملخص «حالتي في الواجبات» — من البيانات المحمّلة نفسها، بدون أي قراءة زيادة
// ============================================================
function renderHomeworkSummary() {
  const box = $('hwSummary');
  if (!box) return;
  if (!hasLoadedOnce) { box.hidden = true; return; }

  const visible = allHomeworks.filter(h =>
    h.status === 'published' &&
    (!h.grade || h.grade === myGrade) &&
    !hiddenHomeworks.has(h.id)
  );
  if (!visible.length) { box.hidden = true; return; }

  let submitted = 0, pending = 0, sumPct = 0, graded = 0;
  visible.forEach(h => {
    const s = mySubs[h.id];
    if (!s || !s.submitted) return;
    submitted++;
    if (s.corrected) {
      const total = s.totalScore || (h.questions || []).reduce((a, q) => a + (q.score || 1), 0);
      if (total > 0) { sumPct += Math.min(100, Math.round(((s.score || 0) / total) * 100)); graded++; }
    } else {
      pending++;
    }
  });

  const pct = Math.round((submitted / visible.length) * 100);
  const avg = graded ? Math.round(sumPct / graded) + '%' : '—';

  box.hidden = false;
  box.innerHTML = `
    <div class="hw-summary-top">
      <span class="hw-summary-title">حالتي في الواجبات</span>
      <span class="hw-summary-sub">مسلّم ${submitted} من ${visible.length}</span>
    </div>
    <div class="hw-summary-bar"><span style="width:${pct}%"></span></div>
    <div class="hw-summary-row">
      <div class="hw-summary-item"><span class="hw-summary-num">${submitted}</span><span class="hw-summary-lbl">مسلّم</span></div>
      <div class="hw-summary-item"><span class="hw-summary-num">${avg}</span><span class="hw-summary-lbl">متوسط النسبة</span></div>
      <div class="hw-summary-item"><span class="hw-summary-num">${pending}</span><span class="hw-summary-lbl">مستني تصحيح</span></div>
    </div>
  `;
}

function renderHomeworks() {
  const grid = $('homeworksGrid');

  renderHomeworkSummary();

  if (!hasLoadedOnce) {
    grid.innerHTML = `
      <div class="loading-state">
        <i class="fas fa-spinner"></i>
        <div>جاري تحميل الواجبات...</div>
      </div>
    `;
    return;
  }

  if (filteredHomeworks.length === 0) {
    const noData = allHomeworks.length === 0;
    grid.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-file-pen"></i>
        <h3>${noData ? 'لا توجد واجبات بعد' : 'لا توجد نتائج'}</h3>
        <p>${noData ? 'سيتم عرض الواجبات هنا عند إضافتها لفرقتك' : 'جرّب البحث بكلمة أخرى'}</p>
      </div>
    `;
    startOpenAccessCountdowns();
    return;
  }

  const loadingEl = grid.querySelector('.loading-state, .empty-state');
  if (loadingEl) loadingEl.remove();

  const existing = new Map();
  grid.querySelectorAll('.hw-card').forEach(el => {
    existing.set(String(el.dataset.hwId), el);
  });

  const seen = new Set();

  filteredHomeworks.forEach(hw => {
    const idStr = String(hw.id);
    seen.add(idStr);
    const oldCard = existing.get(idStr);
    const newCard = createHomeworkCard(hw);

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

  startOpenAccessCountdowns();
}

function createHomeworkCard(hw) {
  const card = document.createElement('div');
  const status = getHomeworkStatus(hw);
  card.className = 'hw-card ' + status;
  card.dataset.hwId = hw.id;

  const statusInfo = getHomeworkStatusLabel(status);
  const sub = mySubs[hw.id];

  const questionsCount = (hw.questions || []).length;
  const totalScore = (hw.questions || []).reduce((sum, q) => sum + (q.score || 1), 0);

  const gradeBadge = hw.grade
    ? `<span class="hw-badge grade"><i class="fas fa-graduation-cap"></i> ${escapeHtml(hw.grade)}</span>`
    : '';

  const pwBadge = hw.passwordType === 'none'
    ? `<span class="hw-badge no-password"><i class="fas fa-unlock"></i> بدون كلمة سر</span>`
    : `<span class="hw-badge password"><i class="fas fa-key"></i> بكلمة سر</span>`;

  const corrBadge = hw.correctionType === 'manual'
    ? `<span class="hw-badge manual"><i class="fas fa-clipboard-check"></i> تصحيح يدوي</span>`
    : `<span class="hw-badge auto"><i class="fas fa-bolt"></i> تصحيح تلقائي</span>`;

  const qBadge = `<span class="hw-badge questions"><i class="fas fa-list-check"></i> ${questionsCount === 1 ? 'سؤال واحد' : questionsCount === 2 ? 'سؤالان' : questionsCount + ' أسئلة'}</span>`;

  let resultBoxHTML = '';
  const isResultHidden = (hiddenStudentResults[`homework_${hw.id}`] || new Set()).has(userId);
  const subTotal = (sub && sub.totalScore) || totalScore || 0;
  const subPercent = (sub && sub.corrected && subTotal > 0)
    ? Math.min(100, Math.round(((sub.score || 0) / subTotal) * 100))
    : null;
  let scoreBarHTML = '';
  if (status !== 'opened' && sub && sub.submitted) {
    if (subPercent !== null && !isResultHidden) {
      scoreBarHTML = `
        <div class="hw-score-bar"><span class="${subPercent >= 50 ? 'pass' : 'fail'}" style="width:${subPercent}%"></span></div>
        <div class="hw-score-cap"><span>${subPercent}%</span><span>${sub.score} من ${sub.totalScore}</span></div>
      `;
    } else if (!sub.corrected) {
      scoreBarHTML = `
        <div class="hw-score-cap"><span>مستني التصحيح</span><span>تم التسليم</span></div>
      `;
    }
  }

  if (status !== 'opened' && sub && sub.submitted && sub.corrected && !isResultHidden) {
    const percent = sub.totalScore > 0 ? Math.round((sub.score / sub.totalScore) * 100) : 0;
    const passed = percent >= 50;
    resultBoxHTML = `
      <div class="hw-result-box ${passed ? 'passed' : 'failed'}">
        <i class="fas ${passed ? 'fa-trophy' : 'fa-times-circle'}"></i>
        <span>${passed ? 'ناجح' : 'راسب'}</span>
        <span class="hw-result-score">${sub.score} / ${sub.totalScore}</span>
      </div>
    `;
  } else if (status !== 'opened' && sub && sub.submitted && sub.corrected && isResultHidden) {
    resultBoxHTML = `
      <div class="hw-result-box hidden-result">
        <i class="fas fa-eye-slash"></i>
        <span>النتيجة مخفية من الإدارة</span>
      </div>
    `;
  }

  let openAccessBoxHTML = '';
  const access = getMyAccess();
  if (status === 'opened' && access.openAccess[`homework_${hw.id}`]) {
    openAccessBoxHTML = `
      <div class="hw-countdown-box" data-open-countdown="${hw.id}">
        <i class="fas fa-hourglass-half"></i>
        <div class="countdown-info">
          <span class="countdown-label">⏰ الوقت المتبقي لك</span>
          <span class="countdown-value" id="openCountdown-${hw.id}">—</span>
        </div>
      </div>
    `;
  }

  const hasDraft = !!localStorage.getItem(draftKeyFor(hw.id));
  // المسودة بتظهر في شارة الحالة نفسها (مسودة — كمّل) عشان مايبقاش فيه عنصرين بيقولوا نفس الحاجة
  const draftChipHTML = '';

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
      <button class="btn-action" disabled style="background: rgba(230, 126, 34, 0.1); color: var(--warning); border: 1.5px solid var(--warning);">
        <i class="fas fa-lock"></i>
        <span>مغلق من الإدارة</span>
      </button>
    `;
  } else if (status === 'not-started') {
    /* لسه بنقرا تسليماته؟ الزرار بيقول كده ومش بيفتح حاجة */
    const subsLoading = (hwSubsState === 'loading' && !(mySubs && mySubs[hw.id]));
    actionsHTML = subsLoading ? `
      <button class="btn-action" data-action="start" disabled>
        <i class="fas fa-hourglass-half"></i>
        <span>بيتحمّل...</span>
      </button>
    ` : `
      <button class="btn-action primary" data-action="start">
        <i class="fas fa-play"></i>
        <span>${hasDraft ? 'تكملة الحل' : 'ابدأ الحل'}</span>
      </button>
    `;
  } else if (status === 'draft') {
    actionsHTML = `
      <button class="btn-action primary" data-action="start">
        <i class="fas fa-play"></i>
        <span>تكملة الحل</span>
      </button>
    `;
  } else if (status === 'opened') {
    actionsHTML = `
      <button class="btn-action primary" data-action="start" style="background: var(--c-info); box-shadow: 0 6px 18px rgba(41, 128, 185, 0.4);">
        <i class="fas fa-bolt"></i>
        <span>${hasDraft ? 'تكملة الحل (مفتوح لك)' : 'ابدأ الآن (مفتوح لك)'}</span>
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
  }

  card.innerHTML = `
    <div class="hw-status ${statusInfo.class}">
      <i class="fas ${statusInfo.icon}"></i>
      <span>${statusInfo.label}</span>
    </div>

    <div class="hw-header">
      <div class="hw-header-icon">
        <i class="fas fa-file-pen"></i>
      </div>
      <div class="hw-header-info">
        <div class="hw-name">${escapeHtml(hw.name)}</div>
        <div class="hw-code">
          <i class="fas fa-hashtag"></i> #${hw.id}
        </div>
      </div>
    </div>

    <div class="hw-body">
      ${draftChipHTML}
      ${hw.description ? `<div class="hw-desc">${escapeHtml(hw.description)}</div>` : ''}

      <div class="hw-stats">
        <div class="hw-stat">
          <div class="hw-stat-value" style="color: var(--info);">${questionsCount}</div>
          <div class="hw-stat-label">سؤال</div>
        </div>
        <div class="hw-stat">
          <div class="hw-stat-value" style="color: var(--accent);">${totalScore}</div>
          <div class="hw-stat-label">درجة</div>
        </div>
        <div class="hw-stat">
          <div class="hw-stat-value" style="color: var(--c-primary-ink, var(--primary));">50%</div>
          <div class="hw-stat-label">للنجاح</div>
        </div>
      </div>

      ${openAccessBoxHTML}
      ${resultBoxHTML}
      ${scoreBarHTML}

      <div class="hw-info-row" style="gap: 6px; flex-wrap: wrap;">
        ${gradeBadge}
        ${qBadge}
        ${pwBadge}
        ${corrBadge}
      </div>

      <div class="hw-actions">
        ${actionsHTML}
      </div>
    </div>
  `;

  const startBtn = card.querySelector('[data-action="start"]');
  if (startBtn) {
    startBtn.addEventListener('click', () => handleStartHomework(hw));
  }

  return card;
}

// ============================================================
// ⏰ العدادات
// ============================================================
function startOpenAccessCountdowns() {
  if (openCountdownInterval) clearInterval(openCountdownInterval);

  openCountdownInterval = setInterval(() => {
    document.querySelectorAll('[data-open-countdown]').forEach(el => {
      const hwId = parseInt(el.dataset.openCountdown);
      const access = getMyAccess();
      const oa = access.openAccess[`homework_${hwId}`];
      if (!oa) return;

      const endAt = new Date(oa.endAt);
      const diff = endAt - new Date();
      const elValue = $('openCountdown-' + hwId);
      if (!elValue) return;

      if (diff <= 0) {
        elValue.textContent = 'انتهى الوقت';
        el.classList.add('danger');
        setTimeout(() => applyFilters(true), 1500);
      } else {
        elValue.textContent = formatTimeRemaining(diff);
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
// 🎯 Start Homework
// ============================================================
async function handleStartHomework(hw) {
  /* فرع الفشل: مش بنفتح محاولة وإحنا مش عارفين تسليماته — و«لسه بيحمّل» مش «فشل» */
  if (hwSubsState !== 'ready' && !(mySubs && mySubs[hw.id])) {
    if (hwSubsState === 'loading') {
      return showToast('لسه بنحمّل بيانات تسليماتك، ثانية واحدة وجرّب تاني', 'info');
    }
    const ok = await Promise.race([
      hwRetrySubs(),
      new Promise((r) => setTimeout(() => r(false), 4000))
    ]);
    if (!ok && !(mySubs && mySubs[hw.id])) {
      return showToast('مش قادرين نحمّل بيانات تسليماتك دلوقتي. مفتحتش أي محاولة ومفيش حاجة اتضاعت — المحاولة هتفتح لوحدها أول ما البيانات توصل. جرّب تاني بعد شوية.', 'error');
    }
  }

  const status = getHomeworkStatus(hw);

  if (status === 'blocked') {
    return showToast('🚫 أنت محظور من هذا الواجب من قبل الإدارة', 'error');
  }

  if (status === 'closed') {
    return showToast('🔒 هذا الواجب مغلق من قبل الإدارة', 'warning');
  }

  if (status === 'opened') {
    await resetHomeworkForUser(hw.id);
  }

  shownAccessFor.delete(hw.id);

  if (hw.passwordType !== 'none') {
    openPasswordModal(hw);
    return;
  }
  startSolveMode(hw);
}

// ============================================================
// 🔑 Password Modal
// ============================================================
let pendingHomework = null;

function openPasswordModal(hw) {
  pendingHomework = hw;
  $('passwordMessage').textContent = `الواجب "${hw.name}" محمي بكلمة سر`;
  $('passwordInput').value = '';
  $('passwordError').style.display = 'none';
  $('passwordModal').classList.add('show');
  setTimeout(() => $('passwordInput').focus(), 150);
}

function closePasswordModal() {
  $('passwordModal').classList.remove('show');
  pendingHomework = null;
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
  if (!pendingHomework) return;

  const input = cleanInput($('passwordInput').value).toUpperCase();
  const errEl = $('passwordError');
  errEl.style.display = 'none';

  if (!input) {
    errEl.textContent = 'الرجاء إدخال كلمة السر';
    errEl.style.display = 'block';
    return;
  }

  const hw = pendingHomework;
  let expectedPassword = '';

  if (hw.passwordType === 'manual') {
    expectedPassword = (hw.manualPassword || '').toUpperCase();
  } else if (hw.passwordType === 'userCode') {
    expectedPassword = (myUserData?.code || '').toUpperCase();
  } else if (hw.passwordType === 'random') {
    const sub = mySubs[hw.id];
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
  setTimeout(() => startSolveMode(hw), 200);
});

// ============================================================
// 🎬 Solve Mode
// ============================================================
async function startSolveMode(hw) {
  const status = getHomeworkStatus(hw);
  if (status === 'blocked' || status === 'closed') {
    return showToast('لا يمكنك فتح هذا الواجب حالياً', 'error');
  }

  if (status === 'opened' && !shownAccessFor.has(hw.id)) {
    showAccessInfoModal(hw);
    return;
  }

  await actuallyStartSolve(hw);
}

function showAccessInfoModal(hw) {
  const access = getMyAccess();
  const oa = access.openAccess[`homework_${hw.id}`];
  if (!oa) {
    actuallyStartSolve(hw);
    return;
  }

  const endAt = new Date(oa.endAt);
  const totalMs = endAt - new Date(oa.startAt);
  const remainingMs = endAt - new Date();

  $('accessHWName').textContent = hw.name;
  $('accessDuration').textContent = formatDurationHuman(totalMs);
  $('accessRemaining').textContent = formatTimeRemaining(remainingMs);

  $('accessInfoModal').classList.add('show');

  window.__pendingAccessHW = hw;
}

$('accessInfoStart').addEventListener('click', async () => {
  $('accessInfoModal').classList.remove('show');
  const hw = window.__pendingAccessHW;
  if (hw) {
    shownAccessFor.add(hw.id);
    window.__pendingAccessHW = null;
    await actuallyStartSolve(hw);
  }
});

$('accessInfoLater').addEventListener('click', () => {
  $('accessInfoModal').classList.remove('show');
  window.__pendingAccessHW = null;
});

$('accessInfoModal').addEventListener('click', (e) => {
  if (e.target === $('accessInfoModal')) {
    $('accessInfoModal').classList.remove('show');
    window.__pendingAccessHW = null;
  }
});

async function actuallyStartSolve(hw) {
  const status = getHomeworkStatus(hw);
  const draftKey = draftKeyFor(hw.id);
  const hasDraft = !!localStorage.getItem(draftKey);

  currentHomework = hw;
  currentAnswers = {};

  // ✅ لو opened و مفيش مسودة محفوظة، امسح القديم مرة واحدة وابدأ من صفحة بيضاء
  // لو فيه مسودة، نحمّلها
  if (status === 'opened' && !hasDraft) {
    await resetHomeworkForUser(hw.id);
    currentAnswers = {};
  } else if (hasDraft) {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) currentAnswers = JSON.parse(saved);
    } catch (e) {
      console.error('draft load error:', e);
    }
  }

  $('solveTitle').textContent = hw.name;
  const _qn = (hw.questions || []).length;
  $('solveSubtitle').textContent = `#${hw.id} · ${_qn === 1 ? 'سؤال واحد' : _qn === 2 ? 'سؤالان' : _qn + ' أسئلة'}`;

  hwQIndex = 0;
  hwSubmitWarned = false;
  renderSolveQuestions();
  restoreAnswers();

  $('totalQuestions').textContent = (hw.questions || []).length;
  updateAnsweredCount();

  $('solveMode').classList.add('show');
  document.body.style.overflow = 'hidden';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function exitSolveMode() {
  saveDraft();
  $('solveMode').classList.remove('show');
  document.body.style.overflow = '';
  currentHomework = null;
  currentAnswers = {};
  scheduleRender(true);
}

$('solveExitBtn').addEventListener('click', async () => {
  const c = await showConfirm({
    title: 'الخروج من الواجب',
    message: 'سيتم حفظ إجاباتك تلقائياً، وتقدر ترجع تكمل الحل في أي وقت.',
    icon: 'fa-save',
    iconType: 'info',
    okText: 'حفظ والخروج'
  });
  if (!c) return;
  exitSolveMode();
});

// ============================================================
// 📝 Render Questions
// ============================================================
/* سؤال واحد في الصفحة، مع السابق/التالي، والتسليم في آخر سؤال بس */
let hwQIndex = 0;
let hwSubmitWarned = false;

function hwQuestions() { return (currentHomework && currentHomework.questions) || []; }

function hwGo(delta) {
  const n = hwQuestions().length;
  if (!n) return;
  const next = Math.max(0, Math.min(n - 1, hwQIndex + delta));
  if (next === hwQIndex) return;
  hwQIndex = next;
  renderSolveQuestions();
  restoreAnswers();
  const body = $('solveBody');
  if (body) body.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function buildHwNav(n) {
  const bar = document.createElement('div');
  bar.className = 'hw-q-nav';
  const last = hwQIndex === n - 1;
  bar.innerHTML = `
    <button type="button" class="hw-nav-btn" id="hwPrev" ${hwQIndex === 0 ? 'disabled' : ''}>
      <i class="fas fa-arrow-right"></i> السابق
    </button>
    <span class="hw-q-count">سؤال ${hwQIndex + 1} من ${n}</span>
    <button type="button" class="hw-nav-btn" id="hwNext" ${last ? 'disabled' : ''}>
      التالي <i class="fas fa-arrow-left"></i>
    </button>`;
  bar.querySelector('#hwPrev').addEventListener('click', () => hwGo(-1));
  bar.querySelector('#hwNext').addEventListener('click', () => hwGo(1));
  return bar;
}

function renderSolveQuestions() {
  const body = $('solveBody');
  body.innerHTML = '';
  const qs = hwQuestions();
  if (!qs.length) return;
  if (hwQIndex > qs.length - 1) hwQIndex = qs.length - 1;
  if (hwQIndex < 0) hwQIndex = 0;

  body.appendChild(createSolveQuestionCard(qs[hwQIndex], hwQIndex));
  body.appendChild(buildHwNav(qs.length));

  /* زرار التسليم يظهر في آخر سؤال بس */
  const sb = $('solveSubmitBtn');
  if (sb) sb.style.display = (hwQIndex === qs.length - 1) ? '' : 'none';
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
    optionsHTML = `
      <textarea class="solve-essay-input" data-essay-input placeholder="اكتب إجابتك هنا..."></textarea>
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
    card.querySelectorAll('.solve-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const optIdx = parseInt(btn.dataset.optionIdx);
        handleOptionClick(q.id, optIdx, card, q);
      });
    });
  } else {
    card.querySelector('[data-essay-input]').addEventListener('input', (e) => {
      currentAnswers[q.id] = { text: e.target.value };
      updateAnsweredCount();
      saveDraft();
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

  cardEl.querySelectorAll('.solve-option').forEach((btn, i) => {
    btn.classList.toggle('selected', selectedIndices.includes(i));
  });

  updateAnsweredCount();
  saveDraft();
}

function updateAnsweredCount() {
  const total = (currentHomework?.questions || []).length;
  let answered = 0;

  (currentHomework?.questions || []).forEach(q => {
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
}

// ============================================================
// 💾 Draft
// ============================================================
function saveDraft() {
  if (!currentHomework) return;
  const draftKey = draftKeyFor(currentHomework.id);
  try {
    localStorage.setItem(draftKey, JSON.stringify(currentAnswers));
  } catch (e) {}
}

function restoreAnswers() {
  if (!currentHomework) return;

  (currentHomework.questions || []).forEach(q => {
    const ans = currentAnswers[q.id];
    if (!ans) return;

    const card = document.querySelector(`[data-qid="${q.id}"]`);
    if (!card) return;

    if (q.type === 'mcq') {
      const selectedIndices = ans.selectedIndices || [];
      card.querySelectorAll('.solve-option').forEach((btn, i) => {
        btn.classList.toggle('selected', selectedIndices.includes(i));
      });
    } else {
      const input = card.querySelector('[data-essay-input]');
      if (input && ans.text) input.value = ans.text;
    }
  });
}

$('solveSaveDraftBtn').addEventListener('click', async () => {
  saveDraft();

  const c = await showConfirm({
    title: 'حفظ المسودة',
    message: 'سيتم حفظ إجاباتك، وتقدر ترجع تكمل الواجب في أي وقت.',
    icon: 'fa-save',
    iconType: 'success',
    okText: 'حفظ والخروج'
  });

  if (!c) return;

  exitSolveMode();
  showToast('✅ تم حفظ المسودة — تقدر تكمل لاحقاً', 'success');
});

// ============================================================
// 📤 Submit
// ============================================================
$('solveSubmitBtn').addEventListener('click', async () => {
  if (!currentHomework) return;

  const qs = (currentHomework.questions || []);
  const total = qs.length;
  const missing = [];
  qs.forEach((q, i) => {
    const ans = currentAnswers[q.id];
    const done = ans && (q.type === 'mcq' ? (ans.selectedIndices || []).length > 0 : !!(ans.text && ans.text.trim()));
    if (!done) missing.push(i + 1);
  });

  if (missing.length) {
    /* نقوله أنهي أسئلة بالأرقام ونوديه على أول واحد، مش «كمّل الأسئلة» */
    const toAr = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
    const ord = missing.map((n) => 'السؤال ' + toAr(n));
    const label = ord.length === 1 ? ord[0] : ord.slice(0, -1).join('، ') + '، و' + ord[ord.length - 1];
    const countWord = missing.length === 1 ? 'سؤال واحد' : missing.length === 2 ? 'سؤالين' : toAr(missing.length) + ' أسئلة';
    hwQIndex = missing[0] - 1;
    renderSolveQuestions();
    restoreAnswers();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('لسه فيه ' + countWord + ' من غير إجابة: ' + label + ' — ودّيناك على ' + ord[0], 'warning');
    if (!hwSubmitWarned) { hwSubmitWarned = true; return; }
    const c = await showConfirm({
      title: 'تسليم غير مكتمل',
      message: `لسه فيه <strong>${countWord}</strong> من غير إجابة: ${label}. تحب تسلّم كده؟`,
      icon: 'fa-exclamation-triangle',
      iconType: 'warning',
      okText: 'تسليم على أي حال'
    });
    if (!c) return;
  } else {
    const c = await showConfirm({
      title: 'تسليم الواجب',
      message: 'هل أنت متأكد من التسليم؟ لن تتمكن من التعديل.',
      icon: 'fa-paper-plane',
      iconType: 'success',
      okText: 'تسليم'
    });
    if (!c) return;
  }

  await doSubmit();
});

async function doSubmit() {
  const hw = currentHomework;
  const questions = hw.questions || [];

  const btn = $('solveSubmitBtn');
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التسليم...';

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
        if (hw.correctionType === 'manual') needsManual = true;
      }
    });

    let score = 0;
    let total = autoTotal;
    let corrected = false;

    if (hw.correctionType === 'auto' && !needsManual) {
      score = autoScore;
      corrected = true;
    }

    let password = '';
    if (hw.passwordType === 'random') {
      password = mySubs[hw.id]?.password || '';
    }

    const subData = {
      homeworkId: hw.id,
      homeworkName: hw.name,
      userId: userId,
      userName: userName,
      userGrade: hw.grade,
      password,
      answers: currentAnswers,
      submitted: true,
      submittedAt: new Date().toISOString(),
      corrected: corrected,
      correctedAt: corrected ? new Date().toISOString() : null,
      correction: hw.correctionType === 'auto' ? corrections : {},
      score: score,
      totalScore: total,
      correctionType: hw.correctionType,
      updatedAt: new Date().toISOString()
    };

        // one document per submission. homework_subs/all is left untouched as the old backup.
    try {
      await setDoc(doc(db, 'homework_subs', `${hw.id}__${userId}`), { ...subData, updatedAt: new Date().toISOString() });
    } catch (err) {
      try { alert('تعذّر حفظ التسليم'); } catch (_) {}
      throw err;
    }

    // ✅ user_access: امسح openAccess وأضف closedItems
    try {
      const accessKey = `homework_${hw.id}`;
      const uaRef = doc(db, 'user_access', userId);
      const uaSnap = await getDoc(uaRef);
      const uaData = uaSnap.exists() ? uaSnap.data() : {};

      const openAccess = uaData.openAccess || {};
      const closedItems = uaData.closedItems || {};

      delete openAccess[accessKey];
      closedItems[accessKey] = {
        type: 'homework',
        itemId: hw.id,
        closedAt: new Date().toISOString(),
        closedBy: 'auto_after_submit',
        autoClosed: true
      };

      await setDoc(uaRef, {
        openAccess,
        closedItems,
        updatedAt: serverTimestamp()
      }, { merge: true });

      console.log('✅ تم غلق الواجب في user_access');
    } catch (e) {
      console.error('auto-close user_access error:', e);
    }

    // fallback: users/all — clears a stale openAccess entry only (reopen detection reads it).
    // closedItems is not written here any more: user_access/{uid} owns it, and writing it into
    // this document grew it by ~113 bytes per homework, against Firestore's 1 MiB document cap.
    try {
      const userRef = doc(db, 'users', 'all');
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const usersList = userSnap.data().items || [];
        const uIdx = usersList.findIndex(u => u.id === userId);
        const key = `homework_${hw.id}`;
        if (uIdx !== -1 && usersList[uIdx].openAccess && usersList[uIdx].openAccess[key]) {
          delete usersList[uIdx].openAccess[key];
          await setDoc(userRef, { items: usersList, updatedAt: serverTimestamp() });
        }
      }
    } catch (e) {}

    if (!mySubs) mySubs = {};
    mySubs[hw.id] = subData;
    saveCache(CACHE_KEYS.hwSubs, mySubs);

    localStorage.removeItem(draftKeyFor(hw.id));
    shownAccessFor.delete(hw.id);

    exitSolveMode();
    showResultScreen(hw, { score, total, corrected, needsManual });

  } catch (e) {
    console.error(e);
    showToast('حدث خطأ: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
}

// ============================================================
// 🎉 Result Screen
// ============================================================
function showResultScreen(hw, { score, total, corrected, needsManual }) {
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
    titleEl.textContent = 'جاري المراجعة';
    msgEl.innerHTML = '✅ تم استلام إجاباتك.<br><br>سيتم مراجعة إجاباتك ورصد درجاتك قريباً.<br><br>تابع نتيجتك من قسم <strong>النتائج</strong>.';
    scoreBox.style.display = 'none';
  } else {
    const percent = total > 0 ? Math.round((score / total) * 100) : 0;
    const passed = percent >= 50;

    if (passed) {
      iconEl.className = 'result-icon passed';
      iconEl.innerHTML = '<i class="fas fa-trophy"></i>';
      titleEl.className = 'result-title passed';
      titleEl.textContent = '🎉 مبروك، ناجح!';
      msgEl.innerHTML = 'أحسنت! لقد اجتزت الواجب بنجاح.';
    } else {
      iconEl.className = 'result-icon failed';
      iconEl.innerHTML = '<i class="fas fa-times-circle"></i>';
      titleEl.className = 'result-title failed';
      titleEl.textContent = 'للأسف، راسب';
      msgEl.innerHTML = 'لم تجتز الواجب هذه المرة. راجع إجاباتك من قسم النتائج.';
    }

    scoreBox.style.display = 'block';
    percentEl.className = 'result-score-percent ' + (passed ? 'passed' : 'failed');
    percentEl.textContent = percent + '%';
    detailEl.textContent = `${score} من ${total} درجة`;
  }

  screen.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeResultScreen() {
  $('resultScreen').classList.remove('show');
  document.body.style.overflow = '';
  scheduleRender(true);
}

$('resultBackBtn').addEventListener('click', closeResultScreen);

// ============================================================
// 🚫 Kick screen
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
    msgEl.innerHTML = 'تم حظرك من هذا الواجب من قبل الإدارة.<br><br>تم تسليم إجاباتك تلقائياً.';
  } else {
    iconEl.className = 'result-icon closed';
    iconEl.innerHTML = '<i class="fas fa-lock"></i>';
    titleEl.className = 'result-title closed';
    titleEl.textContent = '🔒 تم غلق الواجب';
    msgEl.innerHTML = 'تم غلق الواجب من قبل الإدارة.<br><br>تم تسليم إجاباتك تلقائياً.';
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
  const c = await showConfirm({
    title: 'تسجيل الخروج',
    message: 'هل تريد تسجيل الخروج؟',
    icon: 'fa-sign-out-alt',
    iconType: 'warning',
    okText: 'خروج'
  });
  if (!c) return;
  try { await mzUnbindPushOnLogout(); } catch (e) {}
  clearHomeworkCache();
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
function startHomeworksListener() {
  onSnapshot(doc(db, 'homeworks', 'all'), (snap) => {
    if (snap.metadata && snap.metadata.fromCache && !snap.exists()) return;
    __hwFromServer = true;
    if (snap.exists()) {
      allHomeworks = snap.data().items || [];
    } else {
      allHomeworks = [];
    }
    saveCache(CACHE_KEYS.homeworks, allHomeworks);
    markFirstSnapshot();
    scheduleRender();
  }, (err) => console.log('homeworks error:', err.message));
}

/* حالة قراءة تسليمات الطالب: loading / ready / failed — «لسه بيحمّل» مش «فشل» */
let hwSubsState = 'loading';
setTimeout(function () {
  try {
    if (hwSubsState !== 'loading') return;
    hwSubsState = 'failed';
    document.querySelectorAll('[data-action="start"]').forEach(function (b) { b.disabled = false; });
    try { scheduleRender(true); } catch (e) {}
  } catch (e) {}
}, 12000);

async function hwRetrySubs() {
  try {
    const qs = await getDocs(query(collection(db, 'homework_subs'), where('userId', '==', userId)));
    liveSubs = {};
    qs.forEach((d) => { const sub = d.data(); if (sub && sub.homeworkId) liveSubs[sub.homeworkId] = sub; });
    mySubs = { ...legacySubs, ...liveSubs };
    hwSubsState = 'ready';
    saveCache(CACHE_KEYS.hwSubs, mySubs);
    try { scheduleRender(true); } catch (e) {}
    return true;
  } catch (e) { hwSubsState = 'failed'; return false; }
}

function startSubsListener() {
  // أول قراءة من المستند القديم مرة واحدة، حتى لا يختفي تسليم سُجّل قبل المستندات الفردية
  (async () => {
    try {
      const seed = await getDoc(doc(db, 'homework_subs', 'all'));
      const items = seed.exists() ? (seed.data().items || []) : [];
      items.forEach((sub) => {
        if (sub && sub.userId === userId && sub.homeworkId && !(sub.homeworkId in legacySubs)) legacySubs[sub.homeworkId] = sub;
      });
      mySubs = { ...legacySubs, ...liveSubs };
      saveCache(CACHE_KEYS.hwSubs, mySubs);
      scheduleRender();
    } catch (e) { console.log('subs seed error:', e.message); }
  })();
  // ثم نتابع مستندات هذا الطالب فقط، بدل قراءة مصفوفة كل الطلبة مع كل تسليم
  onSnapshot(query(collection(db, 'homework_subs'), where('userId', '==', userId)), (qs) => {
    /* لقطة فاضية من الكاش مش «الطالب ماسلّمش» */
    if (qs.metadata && qs.metadata.fromCache && qs.empty) return;
    hwSubsState = 'ready';
    liveSubs = {};
    qs.forEach((d) => { const sub = d.data(); if (sub && sub.homeworkId) liveSubs[sub.homeworkId] = sub; });
    mySubs = { ...legacySubs, ...liveSubs };
    saveCache(CACHE_KEYS.hwSubs, mySubs);
    markFirstSnapshot();
    scheduleRender();
  }, (err) => { hwSubsState = 'failed'; try { scheduleRender(true); } catch (e) {} console.log('subs error:', err.message); });
}
let legacySubs = {}, liveSubs = {};

function startUserAccessListener() {
  if (!userId) return;

  if (userAccessUnsub) userAccessUnsub();

  userAccessUnsub = onSnapshot(doc(db, 'user_access', userId), (snap) => {
    const previousAccess = myUserAccess;

    if (snap.metadata && snap.metadata.fromCache && !snap.exists()) return;   /* فشل مش «مفيش صلاحية» */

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

    if (currentHomework) {
      const hwId = currentHomework.id;
      const key = `homework_${hwId}`;
      const access = getMyAccess();

      if (access.blockedItems[key] && !isStaleEntry(access.blockedItems[key], currentHomework)) {
        forceKickCurrent('blocked');
        return;
      }

      const ci = access.closedItems[key];
      // لا نطرد الطالب إلا بإغلاق حقيقي من الإدارة (وليس الإغلاق التلقائي بعد التسليم أو إدخال قديم)
      if (ci && !isStaleEntry(ci, currentHomework) && !ci.autoClosed && ci.closedBy !== 'auto_after_submit') {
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
      if (__mirrorState === 'miss') {
        mirrorUserPublic(db, items, user.id).catch(() => {});
        __mirrorState = 'healing';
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

    hiddenHomeworks = new Set(data.homeworks || []);

    hiddenStudentResults = {};
    const hsr = data.hiddenStudentResults || {};
    Object.keys(hsr).forEach(k => {
      hiddenStudentResults[k] = new Set(hsr[k] || []);
    });

    saveCache(CACHE_KEYS.hidden, {
      homeworks: Array.from(hiddenHomeworks),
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
    const hwIdStr = key.replace('homework_', '');
    const hwId = parseInt(hwIdStr);
    if (isNaN(hwId)) continue;

    const oa = newAccess.openAccess[key];
    if (!oa || new Date(oa.endAt) <= new Date()) continue;

    if (wasNotOpenBefore && !shownAccessFor.has(hwId)) {
      await resetHomeworkForUser(hwId);

      const hw = allHomeworks.find(h => h.id === hwId);
      if (hw) {
        shownAccessFor.add(hwId);
        const remainingMs = new Date(oa.endAt) - new Date();
        showToast(`🔓 تم فتح "${hw.name}" لك — متبقي ${formatDurationHuman(remainingMs)}`, 'info');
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
    const hwIdStr = key.replace('homework_', '');
    const hwId = parseInt(hwIdStr);
    if (isNaN(hwId)) continue;

    const oa = newUser.openAccess[key];
    if (!oa || new Date(oa.endAt) <= new Date()) continue;

    if (wasNotOpenBefore && !shownAccessFor.has(hwId)) {
      await resetHomeworkForUser(hwId);

      const hw = allHomeworks.find(h => h.id === hwId);
      if (hw) {
        shownAccessFor.add(hwId);
        const remainingMs = new Date(oa.endAt) - new Date();
        showToast(`🔓 تم فتح "${hw.name}" لك — متبقي ${formatDurationHuman(remainingMs)}`, 'info');
      }

      applyFilters(true);
    }
  }
}

async function forceKickCurrent(type) {
  if (!currentHomework) return;

  $('solveMode').classList.remove('show');
  document.body.style.overflow = '';
  showKickScreen(type === 'blocked' ? 'blocked' : 'closed');

  try {
    const hw = currentHomework;
    const questions = hw.questions || [];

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
    if (hw.correctionType === 'auto') {
      score = autoScore;
      corrected = true;
    }

    let password = '';
    if (hw.passwordType === 'random') password = mySubs[hw.id]?.password || '';

    const subData = {
      homeworkId: hw.id,
      homeworkName: hw.name,
      userId: userId,
      userName: userName,
      userGrade: hw.grade,
      password,
      answers: currentAnswers,
      submitted: true,
      submittedAt: new Date().toISOString(),
      submittedBy: 'admin_' + type,
      corrected: corrected,
      correctedAt: corrected ? new Date().toISOString() : null,
      correction: hw.correctionType === 'auto' ? corrections : {},
      score: score,
      totalScore: autoTotal,
      correctionType: hw.correctionType,
      updatedAt: new Date().toISOString()
    };

        // one document per submission. homework_subs/all is left untouched as the old backup.
    try {
      await setDoc(doc(db, 'homework_subs', `${hw.id}__${userId}`), { ...subData, updatedAt: new Date().toISOString() });
    } catch (err) {
      try { alert('تعذّر حفظ التسليم'); } catch (_) {}
      throw err;
    }

    if (!mySubs) mySubs = {};
    mySubs[hw.id] = subData;
    saveCache(CACHE_KEYS.hwSubs, mySubs);

    localStorage.removeItem(draftKeyFor(hw.id));

  } catch (e) {
    console.error('force submit error:', e);
  }

  currentHomework = null;
  currentAnswers = {};
}

// ============================================================
// 🔄 Migration
// ============================================================
window.__migrateUserAccess = async function() {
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
  const grid = $('homeworksGrid');
  if (grid && !grid.querySelector('.hw-card')) {
    grid.innerHTML = `
      <div class="loading-state">
        <i class="fas fa-spinner"></i>
        <div>جاري تحميل الواجبات...</div>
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

let __hwFromServer = false;
(function fastHomeworksFirstRead(){
  fsGetDoc('homeworks/all').then(d=>{
    if (__hwFromServer) return;
    allHomeworks = d && Array.isArray(d.items) ? d.items : [];
    saveCache(CACHE_KEYS.homeworks, allHomeworks);
    markFirstSnapshot();
    scheduleRender(true);
  });
})();

// ⚡ المرآة الصغيرة user_public/<id>: الفرقة في ~1 كيلو بدل 1.37 ميجا (خلف مفتاح settings/users_public_enabled)
let __mirrorState = 'unknown';
function fastUserMirrorRead(after) {
  if (!userId) return;
  fsGetDoc('settings/users_public_enabled').then(flag=>{
    if (!flag || flag.enabled !== true) { __mirrorState = 'off'; return; }
    return fsGetDoc('user_public/' + encodeURIComponent(String(userId))).then(m=>{
      if (!m) { __mirrorState = 'miss'; return; }
      __mirrorState = 'hit';
      if (!m.grade || myGrade) return;
      myGrade = m.grade;
      if (m.fullName) sessionStorage.setItem('meezan_fullname', m.fullName);
      console.log('⚡ grade from user_public:', m.grade);
      after();
    });
  }).catch(()=>{ __mirrorState = 'error'; });
}

fastUserMirrorRead(() => scheduleRender(true));

startHomeworksListener();
startSubsListener();
startUserAccessListener();
startUserGradeListener();
startHiddenResultsListener();

loadedTimer = setInterval(() => {
  if (allHomeworks.length > 0 || Object.keys(mySubs).length > 0 || myUserAccess) {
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
