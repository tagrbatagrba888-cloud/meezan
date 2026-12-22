import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { mirrorUserShard, fetchLoginUser, appendUserShard, writeUserIndexes, indexesReady, checkSignupIndexes, findUsernameByPhone } from './users-shards.js';
import { mirrorUserPublic, mirrorUserPublicByName } from './user_public.js';
import { 
  getFirestore, doc, onSnapshot, setDoc, getDoc, updateDoc, arrayUnion, serverTimestamp,
  collection, getDocs, query, where, writeBatch, connectFirestoreEmulator
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { 
  getAuth, GoogleAuthProvider, signInWithPopup, signOut,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, updateProfile, connectAuthEmulator
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const IS_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const firebaseConfig = IS_LOCAL ? {
  apiKey: 'demo-key', authDomain: 'demo-meezan.firebaseapp.com',
  projectId: 'demo-meezan', appId: 'demo-app'
} : {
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
const auth = getAuth(app);
if (IS_LOCAL) {
  try {
    connectFirestoreEmulator(db, "localhost", 8085);
    connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  } catch (e) {}
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const $ = (id) => document.getElementById(id);

// ============================================================
// 📍 مكوّن العنوان (محافظة ← مركز ← قرية ← عنوان تفصيلي)
// ============================================================
const ADDR_DEFAULTS = {
  'القاهرة': 'مدينة نصر أول،مدينة نصر ثان،مصر الجديدة،النزهة،الزيتون،المطرية،عين شمس،السلام أول،السلام ثان،المرج،الشروق،بدر،القاهرة الجديدة أول،القاهرة الجديدة ثان،القاهرة الجديدة ثالث،المعادي،دار السلام،البساتين،حلوان،المعصرة،التبين،15 مايو،طرة،مصر القديمة،السيدة زينب،الخليفة،المقطم،الوايلي،الظاهر،الأزبكية،عابدين،الموسكي،باب الشعرية،بولاق،الساحل،شبرا،روض الفرج،الشرابية،حدائق القبة،قصر النيل،وسط البلد،منشأة ناصر،الدرب الأحمر،الجمالية،الأميرية،الزمالك،العاصمة الإدارية',
  'الجيزة': 'الجيزة،الدقي،العجوزة،إمبابة،بولاق الدكرور،الهرم،فيصل،العمرانية،المنيب،الوراق،أوسيم،كرداسة،منشأة القناطر،الصف،أطفيح،العياط،الواحات البحرية،البدرشين،الحوامدية،أبو النمرس،6 أكتوبر،الشيخ زايد،الوراق،الطالبية،المهندسين',
  'القليوبية': 'بنها،قليوب،شبرا الخيمة أول،شبرا الخيمة ثان،القناطر الخيرية،الخانكة،كفر شكر،طوخ،شبين القناطر،الخصوص،العبور،قها،الخانكة',
  'الإسكندرية': 'المنتزه أول،المنتزه ثان،شرق،وسط،غرب،الجمرك،العجمي،العامرية أول،العامرية ثان،برج العرب،برج العرب الجديدة،الرمل،سيدي جابر،سموحة،المنشية،اللبان،محرم بك،كرموز،العطارين،الدخيلة',
  'البحيرة': 'دمنهور،كفر الدوار،رشيد،إدكو،أبو حمص،الدلنجات،المحمودية،الرحمانية،إيتاي البارود،حوش عيسى،شبراخيت،كوم حمادة،بدر،وادي النطرون،أبو المطامير،النوبارية الجديدة',
  'كفر الشيخ': 'كفر الشيخ،دسوق،فوه،مطوبس،بلطيم،الحامول،بيلا،الرياض،سيدي سالم،قلين،البرلس',
  'الغربية': 'طنطا،المحلة الكبرى أول،المحلة الكبرى ثان،كفر الزيات،زفتى،السنطة،قطور،بسيون،سمنود',
  'المنوفية': 'شبين الكوم،منوف،أشمون،الباجور،قويسنا،بركة السبع،تلا،الشهداء،السادات',
  'الدقهلية': 'المنصورة،طلخا،ميت غمر،دكرنس،أجا،منية النصر،السنبلاوين،الكردي،بني عبيد،المنزلة،تمي الأمديد،الجمالية،شربين،المطرية،بلقاس،ميت سلسيل،جمصة،نبروه',
  'دمياط': 'دمياط،فارسكور،الزرقا،كفر سعد،كفر البطيخ،ميت أبو غالب،رأس البر،دمياط الجديدة،عزبة البرج',
  'الشرقية': 'الزقازيق،العاشر من رمضان،منيا القمح،بلبيس،مشتول السوق،القرين،أبو كبير،فاقوس،الصالحية الجديدة،الإبراهيمية،ديرب نجم،كفر صقر،أولاد صقر،الحسينية،ههيا،أبو حماد،القنايات،أولاد صقر',
  'بورسعيد': 'الشرق،العرب،المناخ،الضواحي،الزهور،بورفؤاد،الجنوب',
  'الإسماعيلية': 'الإسماعيلية،التل الكبير،فايد،القنطرة شرق،القنطرة غرب،أبو صوير،القصاصين',
  'السويس': 'السويس،الأربعين،عتاقة،فيصل،الجناين',
  'شمال سيناء': 'العريش،بئر العبد،الحسنة،رفح،الشيخ زويد،نخل',
  'جنوب سيناء': 'الطور،شرم الشيخ،دهب،نويبع،طابا،سانت كاترين،أبو رديس،أبو زنيمة،رأس سدر',
  'الفيوم': 'الفيوم،سنورس،إطسا،طامية،يوسف الصديق،إبشواي',
  'بني سويف': 'بني سويف،الواسطى،ناصر،إهناسيا،ببا،الفشن،سمسطا،بني سويف الجديدة',
  'المنيا': 'المنيا،العدوة،مغاغة،بني مزار،مطاي،سمالوط،ملوي،أبو قرقاص،دير مواس',
  'أسيوط': 'أسيوط،ديروط،القوصية،منفلوط،أبنوب،أبو تيج،الغنايم،ساحل سليم،البداري،صدفا،الفتح،أسيوط الجديدة',
  'سوهاج': 'سوهاج،أخميم،البلينا،المراغة،المنشاة،دار السلام،جرجا،جهينة،ساقلتة،طما،طهطا،العسيرات',
  'قنا': 'قنا،أبو تشت،نجع حمادي،دشنا،الوقف،قفط،نقادة،فرشوط،قوص',
  'الأقصر': 'الأقصر،الزينية،البياضية،القرنة،أرمنت،الطود،إسنا',
  'أسوان': 'أسوان،دراو،كوم أمبو،نصر النوبة،كلابشة،إدفو،الرديسية،البصيلية،أبو سمبل',
  'البحر الأحمر': 'الغردقة،رأس غارب،سفاجا،القصير،مرسى علم،شلاتين،حلايب',
  'الوادي الجديد': 'الخارجة،الداخلة،الفرافرة،باريس،بلاط',
  'مطروح': 'مرسى مطروح،الحمام،العلمين،الضبعة،النجيلة،سيدي براني،السلوم،سيوة'
};
Object.keys(ADDR_DEFAULTS).forEach(g => {
  ADDR_DEFAULTS[g] = Array.from(new Set(ADDR_DEFAULTS[g].split('،').map(s => s.trim()).filter(Boolean)));
});

const __arNorm = (s) => String(s == null ? '' : s)
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ').trim().toLowerCase();
const __cleanName = (s) => String(s == null ? '' : s).replace(/[<>"`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
const __cleanText = (s) => String(s == null ? '' : s).replace(/[<>`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 250);
const __escA = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const __addrUid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const __addrEmpty = () => ({ govs: [], centers: [], villages: [], hidden: [], renames: {}, parents: {} });
let ADDR_CUSTOM = __addrEmpty();
let ADDR = { govs: [], centers: [], villages: [] };
const __addrSubs = new Set();

function __addrMerge(d) {
  const hidden = new Set(d.hidden || []);
  const rn = d.renames || {};
  const pr = d.parents || {};
  const govs = [], centers = [], villages = [];
  Object.keys(ADDR_DEFAULTS).forEach(g => {
    const gid = 'g:' + g;
    if (!hidden.has(gid)) govs.push({ id: gid, name: rn[gid] || g, def: true });
  });
  (d.govs || []).forEach(g => { if (g && g.id && g.name) govs.push({ id: g.id, name: g.name, def: false }); });
  const govIds = new Set(govs.map(g => g.id));
  Object.keys(ADDR_DEFAULTS).forEach(g => {
    ADDR_DEFAULTS[g].forEach(c => {
      const cid = 'c:' + g + '|' + c;
      if (hidden.has(cid)) return;
      const gid = pr[cid] || ('g:' + g);
      if (govIds.has(gid)) centers.push({ id: cid, name: rn[cid] || c, govId: gid, def: true });
    });
  });
  (d.centers || []).forEach(c => {
    if (c && c.id && c.name && govIds.has(c.govId)) centers.push({ id: c.id, name: c.name, govId: c.govId, def: false });
  });
  const centerIds = new Set(centers.map(c => c.id));
  (d.villages || []).forEach(v => {
    if (v && v.id && v.name && centerIds.has(v.centerId)) villages.push({ id: v.id, name: v.name, centerId: v.centerId });
  });
  const ar = (a, b) => a.name.localeCompare(b.name, 'ar');
  govs.sort(ar); centers.sort(ar); villages.sort(ar);
  return { govs, centers, villages };
}

function __addrBuild() {
  ADDR = __addrMerge(ADDR_CUSTOM);
  __addrSubs.forEach(fn => { try { fn(); } catch (e) {} });
}

const addrFindGov = (name) => { const n = __arNorm(name); return n ? ADDR.govs.find(g => __arNorm(g.name) === n) || null : null; };
const addrCentersOf = (govId) => ADDR.centers.filter(c => c.govId === govId);
const addrFindCenter = (govId, name) => { const n = __arNorm(name); return n ? addrCentersOf(govId).find(c => __arNorm(c.name) === n) || null : null; };
const addrVillagesOf = (centerId) => ADDR.villages.filter(v => v.centerId === centerId);

(function __addrLoad() {
  __addrBuild();
  try {
    cfgWatch(db, 'settings/addresses', (snap) => {
      ADDR_CUSTOM = Object.assign(__addrEmpty(), snap.exists() ? snap.data() : {});
      __addrBuild();
    }, () => {});
  } catch (e) {}
})();

async function addrMutate(fn) {
  const ref = doc(db, 'settings', 'addresses');
  let data = {};
  try { const s = await getDoc(ref); if (s.exists()) data = s.data(); } catch (e) {}
  const d = Object.assign(__addrEmpty(), data);
  d.govs = [...(d.govs || [])]; d.centers = [...(d.centers || [])]; d.villages = [...(d.villages || [])];
  d.hidden = [...(d.hidden || [])]; d.renames = { ...(d.renames || {}) }; d.parents = { ...(d.parents || {}) };
  const res = fn(d, __addrMerge(d));
  if (res === false) return false;
  await setDoc(ref, {
    govs: d.govs, centers: d.centers, villages: d.villages,
    hidden: d.hidden, renames: d.renames, parents: d.parents,
    updatedAt: serverTimestamp()
  });
  ADDR_CUSTOM = d;
  __addrBuild();
  return true;
}

// يحفظ القيم المكتوبة يدوياً (محافظة/مركز/قرية جديدة) لتظهر في القوائم لاحقاً
async function addrCommit(v) {
  const gName = __cleanName(v.governorate), cName = __cleanName(v.center), vName = __cleanName(v.village);
  if (!gName || !cName || !vName) return;
  const g0 = addrFindGov(gName);
  const c0 = g0 ? addrFindCenter(g0.id, cName) : null;
  const v0 = c0 ? addrVillagesOf(c0.id).find(x => __arNorm(x.name) === __arNorm(vName)) : null;
  if (g0 && c0 && v0) return;
  await addrMutate((d, m) => {
    let g = m.govs.find(x => __arNorm(x.name) === __arNorm(gName));
    if (!g) { g = { id: __addrUid(), name: gName }; d.govs.push(g); }
    let c = m.centers.find(x => x.govId === g.id && __arNorm(x.name) === __arNorm(cName));
    if (!c) { c = { id: __addrUid(), name: cName, govId: g.id }; d.centers.push(c); }
    const vv = m.villages.find(x => x.centerId === c.id && __arNorm(x.name) === __arNorm(vName));
    if (!vv) d.villages.push({ id: __addrUid(), name: vName, centerId: c.id });
  });
}

function formatAddress(u) {
  if (!u) return '';
  const parts = [u.addressDetails, u.village, u.center, u.governorate].map(s => String(s || '').trim()).filter(Boolean);
  return parts.join('، ');
}
const hasFullAddress = (u) => !!(u && u.governorate && u.center && u.village && u.addressDetails);

// ---------------- CSS ----------------
(function __addrStyle() {
  if (document.getElementById('adwStyle')) return;
  const st = document.createElement('style');
  st.id = 'adwStyle';
  st.textContent = `
  .adw{border:1.5px solid var(--border,#E0E5E1);border-radius:14px;padding:14px;background:var(--bg-card,#fff);margin:6px 0 12px;text-align:right}
  .adw-head{display:flex;align-items:center;gap:8px;font-weight:800;font-size:13.5px;color:var(--text-main,#0B3D2E);margin-bottom:4px}
  .adw-head i{color:var(--primary,#0B3D2E)}
  .adw-note{font-size:11px;color:var(--text-sub,#5A6B66);margin-bottom:12px;font-weight:600}
  .adw-grid{display:grid;grid-template-columns:1fr;gap:10px}
  .adw-lbl{display:block;font-size:12px;font-weight:700;color:var(--text-main,#0B3D2E);margin-bottom:5px}
  .adw-lbl b{color:var(--error,#C0392B);margin-right:3px}
  .adw-combo{position:relative}
  .adw-input,.adw-select,.adw-ta{width:100%;box-sizing:border-box;padding:11px 38px 11px 34px;font-size:13.5px;font-family:inherit;border:2px solid var(--border,#E0E5E1);border-radius:11px;background:var(--bg-input,#F8FBF9);color:var(--text-main,#0B3D2E);outline:none;font-weight:600;transition:border-color .2s,box-shadow .2s}
  .adw-select{padding:10px 12px}
  .adw-ta{padding:11px 12px;min-height:64px;resize:vertical;line-height:1.7}
  .adw-input:focus,.adw-select:focus,.adw-ta:focus{border-color:var(--primary,#0B3D2E);box-shadow:0 0 0 3px rgba(30,122,90,.15)}
  .adw-input:disabled{opacity:.55;cursor:not-allowed}
  .adw-ico{position:absolute;right:13px;top:50%;transform:translateY(-50%);color:var(--text-sub,#5A6B66);font-size:13px;pointer-events:none}
  .adw-arrow{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--text-sub,#5A6B66);font-size:11px;pointer-events:none}
  .adw-tag{display:none;position:absolute;left:30px;top:50%;transform:translateY(-50%);font-size:10px;font-weight:800;padding:2px 7px;border-radius:20px;background:color-mix(in srgb, var(--c-warn) 15%, transparent);color:var(--warning,#E67E22);pointer-events:none}
  .adw-combo.manual .adw-tag{display:block}
  .adw-list{display:none;position:absolute;right:0;left:0;top:calc(100% + 4px);z-index:50;max-height:230px;overflow-y:auto;background:var(--bg-card,#fff);border:1.5px solid var(--border,#E0E5E1);border-radius:12px;box-shadow:0 12px 30px var(--shadow,rgba(0,0,0,.18))}
  .adw-combo.open .adw-list{display:block}
  .adw-item{padding:9px 14px;font-size:13px;font-weight:600;color:var(--text-main,#0B3D2E);cursor:pointer;display:flex;align-items:center;gap:8px}
  .adw-item:hover,.adw-item.hl{background:var(--bg-input,#F8FBF9);color:var(--primary,#0B3D2E)}
  .adw-item.add{color:var(--warning,#E67E22);border-top:1px dashed var(--border,#E0E5E1);font-weight:800}
  .adw-empty{padding:12px 14px;font-size:12px;color:var(--text-sub,#5A6B66);font-weight:600}
  .adw-more{padding:8px 14px;font-size:11px;color:var(--text-sub,#5A6B66);text-align:center;border-top:1px solid var(--border,#E0E5E1)}
  @media(min-width:560px){.adw-grid.cols3{grid-template-columns:1fr 1fr 1fr}}
  /* بوابة العنوان (الرئيسية) */
  .adw-overlay{position:fixed;inset:0;z-index:1000001;background:rgba(5,15,11,.78);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:14px;overflow-y:auto}
  .adw-overlay.show{display:flex}
  .adw-box{width:100%;max-width:560px;background:var(--bg-card,#fff);color:var(--text-main,#0B3D2E);border-radius:20px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.4);max-height:96vh;overflow-y:auto;text-align:right}
  .adw-box h2{margin:0 0 4px;font-size:18px;font-weight:900;display:flex;align-items:center;gap:8px}
  .adw-box p{margin:0 0 10px;font-size:12.5px;color:var(--text-sub,#5A6B66);font-weight:600;line-height:1.8}
  .adw-btn{padding:11px 18px;border:none;border-radius:11px;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px}
  .adw-btn.pri{background:var(--primary,#0B3D2E);color:#fff}
  [data-theme="dark"] .adw-btn.pri{color:#0E1714}
  .adw-btn.ghost{background:var(--bg-input,#F8FBF9);color:var(--text-main,#0B3D2E);border:1.5px solid var(--border,#E0E5E1)}
  .adw-btn.dng{background:var(--c-danger);color:var(--c-on-danger)}
  .adw-btn.sm{padding:6px 10px;font-size:12px;border-radius:9px}
  .adw-btn:disabled{opacity:.6;cursor:not-allowed}
  .adw-actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
  .adw-actions .adw-btn.pri{flex:1}
  /* مدير العناوين */
  .adm-tabs{display:flex;gap:6px;margin:10px 0;flex-wrap:wrap}
  .adm-tab{flex:1;min-width:90px;padding:9px 10px;border-radius:10px;border:1.5px solid var(--border,#E0E5E1);background:var(--bg-input,#F8FBF9);color:var(--text-main,#0B3D2E);font-family:inherit;font-weight:800;font-size:12.5px;cursor:pointer}
  .adm-tab.active{background:var(--primary,#0B3D2E);color:#fff;border-color:var(--primary,#0B3D2E)}
  [data-theme="dark"] .adm-tab.active{color:#0E1714}
  .adm-card{border:1.5px solid var(--border,#E0E5E1);border-radius:13px;padding:12px;margin-bottom:12px;background:var(--bg-card,#fff)}
  .adm-card h4{margin:0 0 8px;font-size:13px;font-weight:900;color:var(--text-main,#0B3D2E);display:flex;gap:6px;align-items:center}
  .adm-row{display:flex;gap:8px;align-items:center;padding:9px 10px;border-bottom:1px solid var(--border,#E0E5E1);flex-wrap:wrap}
  .adm-row:last-child{border-bottom:none}
  .adm-row .nm{flex:1;min-width:120px;font-weight:800;font-size:13px;color:var(--text-main,#0B3D2E)}
  .adm-row .sub{font-size:11px;color:var(--text-sub,#5A6B66);font-weight:600}
  .adm-row .adw-input,.adm-row .adw-select{padding:8px 10px;font-size:12.5px;flex:1;min-width:110px}
  .adm-list{max-height:42vh;overflow-y:auto;border:1.5px solid var(--border,#E0E5E1);border-radius:12px;margin-top:8px}
  .adm-filters{display:grid;grid-template-columns:1fr;gap:8px;margin-bottom:6px}
  @media(min-width:560px){.adm-filters{grid-template-columns:1fr 1fr 1fr}}
  .adm-cnt{font-size:11.5px;color:var(--text-sub,#5A6B66);font-weight:700;margin-top:6px}
  `;
  document.head.appendChild(st);
})();

// ---------------- Combobox ----------------
function __addrCombo(cfg) {
  const wrap = document.createElement('div');
  wrap.className = 'adw-combo';
  wrap.innerHTML = `<i class="fas ${cfg.icon} adw-ico"></i><input type="text" class="adw-input" autocomplete="off" maxlength="80"><i class="fas fa-chevron-down adw-arrow"></i><span class="adw-tag">يدوي</span><div class="adw-list"></div>`;
  const input = wrap.querySelector('input');
  const list = wrap.querySelector('.adw-list');
  input.placeholder = cfg.placeholder || '';
  let hl = -1, last = '';
  const LIMIT = 200;

  const opts = () => { try { return cfg.getOptions() || []; } catch (e) { return []; } };
  const findExact = (v) => { const n = __arNorm(v); return n ? opts().find(o => __arNorm(o) === n) : undefined; };

  function updateTag() {
    const v = input.value.trim();
    wrap.classList.toggle('manual', !!v && !findExact(v));
  }

  function render() {
    const q = __arNorm(input.value);
    const all = opts();
    const matched = q ? all.filter(o => __arNorm(o).includes(q)) : all;
    const shown = matched.slice(0, LIMIT);
    let html = '';
    shown.forEach((o, i) => { html += `<div class="adw-item" data-i="${i}" data-v="${__escA(o)}"><i class="fas fa-location-dot" style="font-size:11px;opacity:.5"></i>${__escA(o)}</div>`; });
    if (matched.length > LIMIT) html += `<div class="adw-more">يوجد ${matched.length - LIMIT} نتيجة أخرى — اكتب للتصفية</div>`;
    if (!matched.length && !input.value.trim()) html += `<div class="adw-empty">${cfg.emptyText || 'لا توجد خيارات — اكتب القيمة يدوياً'}</div>`;
    const typed = input.value.trim();
    if (typed && !findExact(typed)) html += `<div class="adw-item add" data-manual="1"><i class="fas fa-plus-circle"></i>إضافة «${__escA(typed)}» يدوياً</div>`;
    list.innerHTML = html;
    hl = -1;
  }

  function open() { if (input.disabled) return; render(); wrap.classList.add('open'); }
  function close() {
    wrap.classList.remove('open');
    const ex = findExact(input.value);
    if (ex) input.value = ex;
    updateTag();
  }
  function fire() {
    const cur = __arNorm(input.value);
    if (cur === last) return;
    last = cur;
    updateTag();
    if (cfg.onUserChange) cfg.onUserChange();
  }
  function pick(v) { input.value = v; close(); fire(); }

  input.addEventListener('focus', open);
  input.addEventListener('click', () => { if (!wrap.classList.contains('open')) open(); });
  input.addEventListener('input', () => { if (!wrap.classList.contains('open')) wrap.classList.add('open'); render(); fire(); });
  list.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const it = e.target.closest('.adw-item');
    if (!it) return;
    if (it.dataset.manual) { close(); input.blur(); return; }
    pick(it.dataset.v);
  });
  input.addEventListener('keydown', (e) => {
    const items = [...list.querySelectorAll('.adw-item:not(.add)')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!wrap.classList.contains('open')) open();
      if (!items.length) return;
      hl = e.key === 'ArrowDown' ? (hl + 1) % items.length : (hl <= 0 ? items.length - 1 : hl - 1);
      items.forEach((x, i) => x.classList.toggle('hl', i === hl));
      items[hl].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (hl >= 0 && items[hl]) pick(items[hl].dataset.v); else { close(); }
    } else if (e.key === 'Escape') { close(); }
  });
  input.addEventListener('blur', () => setTimeout(close, 120));
  document.addEventListener('mousedown', (e) => { if (!wrap.contains(e.target) && wrap.classList.contains('open')) close(); });

  return {
    el: wrap,
    get value() { const live = wrap.querySelector('input'); return __cleanName((live || input).value); },
    set(v) { input.value = v || ''; last = __arNorm(input.value); updateTag(); },
    setDisabled(b) { input.disabled = !!b; if (b) wrap.classList.remove('open'); },
    refresh() { updateTag(); if (wrap.classList.contains('open')) render(); },
    isManual() { const v = input.value.trim(); return !!v && !findExact(v); },
    focus() { input.focus(); }
  };
}

// ---------------- Widget ----------------
function createAddressWidget(mount, opts) {
  opts = opts || {};
  const root = document.createElement('div');
  root.className = 'adw';
  root.innerHTML = `
    <div class="adw-head"><i class="fas fa-map-location-dot"></i> العنوان <span style="color:var(--error,#C0392B)">*</span></div>
    <div class="adw-note">اختر من القائمة أو اكتب يدوياً إن لم تجده — كل الحقول إجبارية</div>
    <div class="adw-grid">
      <div><label class="adw-lbl">المحافظة <b>*</b></label><div data-slot="gov"></div></div>
      <div><label class="adw-lbl">المركز <b>*</b></label><div data-slot="center"></div></div>
      <div><label class="adw-lbl">القرية / المنطقة <b>*</b></label><div data-slot="village"></div></div>
      <div><label class="adw-lbl">العنوان تفصيلياً <b>*</b></label><textarea class="adw-ta" maxlength="250" placeholder="مثال: شارع المدرسة، بجوار مسجد الرحمن، عمارة 5، الدور الثالث"></textarea></div>
    </div>`;
  mount.innerHTML = '';
  mount.appendChild(root);

  const centersNames = (gName) => { const g = addrFindGov(gName); return g ? addrCentersOf(g.id).map(c => c.name) : []; };
  const villagesNames = (gName, cName) => {
    const g = addrFindGov(gName); if (!g) return [];
    const c = addrFindCenter(g.id, cName); return c ? addrVillagesOf(c.id).map(v => v.name) : [];
  };
  const has = (arr, v) => { const n = __arNorm(v); return !!n && arr.some(x => __arNorm(x) === n); };

  let lastGov = '', lastCenter = '';
  const gov = __addrCombo({ icon: 'fa-map', placeholder: 'اختر المحافظة أو اكتبها', getOptions: () => ADDR.govs.map(g => g.name),
    onUserChange: () => {
      const prev = lastGov; lastGov = gov.value;
      if (center.value) {
        const was = has(centersNames(prev), center.value), now = has(centersNames(lastGov), center.value);
        if (was && !now) { center.set(''); village.set(''); lastCenter = ''; }
      }
      sync();
    } });
  const center = __addrCombo({ icon: 'fa-city', placeholder: 'اختر المركز أو اكتبه', emptyText: 'لا توجد مراكز مسجلة لهذه المحافظة — اكتب اسم المركز يدوياً',
    getOptions: () => centersNames(gov.value),
    onUserChange: () => {
      const prev = lastCenter; lastCenter = center.value;
      if (village.value) {
        const was = has(villagesNames(gov.value, prev), village.value), now = has(villagesNames(gov.value, lastCenter), village.value);
        if (was && !now) village.set('');
      }
      sync();
    } });
  const village = __addrCombo({ icon: 'fa-house-chimney', placeholder: 'اختر القرية أو اكتبها', emptyText: 'لا توجد قرى مسجلة لهذا المركز — اكتب اسم القرية يدوياً',
    getOptions: () => villagesNames(gov.value, center.value), onUserChange: () => sync() });
  root.querySelector('[data-slot="gov"]').appendChild(gov.el);
  root.querySelector('[data-slot="center"]').appendChild(center.el);
  root.querySelector('[data-slot="village"]').appendChild(village.el);
  const ta = root.querySelector('textarea');

  function sync() {
    center.setDisabled(!gov.value);
    village.setDisabled(!center.value);
    center.refresh(); village.refresh();
  }
  const sub = () => { gov.refresh(); center.refresh(); village.refresh(); };
  __addrSubs.add(sub);

  const api = {
    root,
    getValue() {
      return { governorate: gov.value, center: center.value, village: village.value, addressDetails: __cleanText(ta.value) };
    },
    setValue(v) {
      v = v || {};
      gov.set(v.governorate || ''); center.set(v.center || ''); village.set(v.village || '');
      lastGov = gov.value; lastCenter = center.value;
      ta.value = v.addressDetails || '';
      sync();
    },
    reset() { api.setValue({}); },
    validate() {
      const v = api.getValue();
      if (!v.governorate) return 'الرجاء اختيار المحافظة أو كتابتها';
      if (v.governorate.length < 2) return 'اسم المحافظة قصير جداً';
      if (!v.center) return 'الرجاء اختيار المركز أو كتابته';
      if (v.center.length < 2) return 'اسم المركز قصير جداً';
      if (!v.village) return 'الرجاء اختيار القرية أو كتابتها';
      if (v.village.length < 2) return 'اسم القرية قصير جداً';
      if (!v.addressDetails) return 'الرجاء كتابة العنوان تفصيلياً';
      if (v.addressDetails.length < 5) return 'العنوان التفصيلي قصير جداً (5 أحرف على الأقل)';
      return '';
    },
    async commit() { try { await addrCommit(api.getValue()); } catch (e) { console.log('addr commit:', e && e.message); } }
  };
  api.reset();
  return api;
}


// ============================================================
// ⚡ withTimeout — حتى لا تعلّق الواجهة أبداً
// ============================================================
function withTimeout(promise, ms = 8000, msg = 'انتهت المهلة، تحقق من الإنترنت') {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(msg)), ms))
  ]);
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

// ============================================================
// 🔐 التشفير
// ============================================================
const SECRET_KEY = 'MEEZAN_2026_SECRET_KEY_v1';

function xorEncrypt(text, key) {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return result;
}

function encryptPassword(password) {
  try {
    const xorResult = xorEncrypt(password, SECRET_KEY);
    return btoa(unescape(encodeURIComponent(xorResult)));
  } catch (e) { return ''; }
}

// ============================================================
// 🇪🇬 التحقق من الرقم القومي المصري
// ============================================================
function validateEgyptianNationalId(nid, birthDate) {
  if (!nid || !/^\d{14}$/.test(nid)) {
    return { valid: false, message: 'الرقم القومي يجب أن يكون 14 رقم' };
  }

  const center = parseInt(nid[0]);
  if (center < 2 || center > 4) {
    return { valid: false, message: 'الرقم الأول غير صحيح' };
  }

  const yearShort = parseInt(nid.substring(1, 3));
  const month = parseInt(nid.substring(3, 5));
  const day = parseInt(nid.substring(5, 7));

  if (month < 1 || month > 12) return { valid: false, message: 'الشهر غير صحيح' };
  if (day < 1 || day > 31) return { valid: false, message: 'اليوم غير صحيح' };

  let century = 1900;
  if (center === 3) century = 2000;
  if (center === 4) century = 2100;

  const year = century + yearShort;
  const nidDate = new Date(year, month - 1, day);

  if (nidDate.getFullYear() !== year || nidDate.getMonth() !== month - 1 || nidDate.getDate() !== day) {
    return { valid: false, message: 'التاريخ داخل الرقم القومي غير صحيح' };
  }

  if (nidDate > new Date()) {
    return { valid: false, message: 'تاريخ الميلاد في المستقبل' };
  }

  if (birthDate) {
    const bd = new Date(birthDate);
    if (bd.getFullYear() !== year || bd.getMonth() !== month - 1 || bd.getDate() !== day) {
      return { valid: false, message: 'تاريخ الميلاد لا يطابق الرقم القومي' };
    }
  }

  const governorate = parseInt(nid.substring(7, 9));
  const validGovs = [1, 2, 3, 4, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 34, 35];
  if (!validGovs.includes(governorate)) {
    return { valid: false, message: 'كود المحافظة غير صحيح' };
  }

  return { 
    valid: true, 
    message: 'صحيح ✓', 
    birthDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` 
  };
}

// ============================================================
// 📅 حقوق النشر
// ============================================================
function buildCopyright(data) {
  const year = new Date().getFullYear();
  const nameAr = data.siteNameAr || 'ميزان';
  const nameEn = data.siteNameEn || 'MEEZAN';
  if (data.copyright) {
    return data.copyright.replace(/©\s*\d{4}/g, `© ${year}`).replace(/\b20\d{2}\b/g, year);
  }
  return `<strong>${nameAr} | ${nameEn}</strong> © ${year}`;
}

// ============================================================
// 💬 Toast
// ============================================================
let toastTimeout;
function showToast(text, type = 'success', duration) {
  const toast = $('toast');
  if (duration == null) duration = type === 'error' ? 8000 : 3500;
  const icon = $('toastIcon');
  $('toastText').textContent = text;
  toast.className = 'toast show ' + type;
  const icons = {
    success: 'fa-check-circle',
    error: 'fa-times-circle',
    warning: 'fa-exclamation-triangle'
  };
  icon.className = `fas ${icons[type] || icons.success}`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), duration);
}
$('toast').addEventListener('click', () => $('toast').classList.remove('show'));

// ============================================================
// 🔔 نافذة تأكيد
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

    $('confirmIcon').className = 'modal-icon';
    if (iconType === 'warning') $('confirmIcon').classList.add('warning');
    if (iconType === 'danger') $('confirmIcon').classList.add('danger');
    $('confirmIcon').innerHTML = `<i class="fas ${icon}"></i>`;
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
  if (confirmResolve) { confirmResolve(result); confirmResolve = null; }
}

$('confirmOk').addEventListener('click', () => closeConfirm(true));
$('confirmCancel').addEventListener('click', () => closeConfirm(false));
$('confirmModal').addEventListener('click', (e) => {
  if (e.target === $('confirmModal')) closeConfirm(false);
});

// ============================================================
// 🌙 الوضع
// ============================================================
const savedTheme = localStorage.getItem('meezan_theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);

$('themeToggle').addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('meezan_theme', next);
  updateThemeIcon(next);
});

function updateThemeIcon(theme) {
  $('themeIcon').className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

// ============================================================
// 📦 الكاش
// ============================================================
const CACHE_SETTINGS = 'meezan_user_login_settings_cache';

function loadCache(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function saveCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...data, _cachedAt: Date.now() }));
  } catch (e) {}
}

// ============================================================
// ⚡ كاش في الذاكرة للمستخدمين (لتسريع القراءات المتكررة)
// ============================================================
const usersMemoryCache = {
  users: { items: [], fetchedAt: 0 },
  teachers: { items: [], fetchedAt: 0 }
};

const MEMORY_TTL = 60 * 1000; // 60 ثانية

function getUsersFromMemory(collectionName) {
  const c = usersMemoryCache[collectionName];
  if (!c) return null;
  if (Date.now() - c.fetchedAt > MEMORY_TTL) return null;
  return c.items;
}

function setUsersToMemory(collectionName, items) {
  const c = usersMemoryCache[collectionName];
  if (!c) return;
  c.items = items;
  c.fetchedAt = Date.now();
}

function invalidateUsersMemory(collectionName) {
  const c = usersMemoryCache[collectionName];
  if (!c) return;
  c.items = [];
  c.fetchedAt = 0;
}

// ============================================================
// ⚡ قراءة سريعة للمستخدمين (مع كاش + getDoc)
// ============================================================
async function fetchUsersFast(collectionName, useCache = true) {
  if (useCache) {
    const mem = getUsersFromMemory(collectionName);
    if (mem && mem.length > 0) return mem;
  }

  const snap = await withTimeout(
    getDoc(doc(db, collectionName, 'all')),
    20000,
    'تعذّر تحميل البيانات — تحقق من الإنترنت'
  );

  const items = snap.exists() ? (snap.data().items || []) : [];
  setUsersToMemory(collectionName, items);
  return items;
}

// ============================================================
// 📊 الحالة العامة
// ============================================================
let currentSettings = null;
let studentLoginEnabled = true;
let teacherLoginEnabled = true;
let studentRegisterEnabled = true;
let teacherRegisterEnabled = true;
let parentPortalSettings = {};
let parentLoginEnabled = true;
let parentRegisterEnabled = true;
let nationalIdEnabled = false;
let currentLoginRole = 'student';
let currentRegRole = 'student';
let studentCategories = [];
let teacherCategories = [];

let googlePendingData = null;
let googlePendingRole = 'student';

// ============================================================
// 🎨 تطبيق الإعدادات
// ============================================================
function applySettings(data) {
  if (!data) return;
  // Use the compressed copy only for the unchanged built-in logo.
  if (data.logoUrl === 'https://i.ibb.co/ymXPqr46/file-00000000af0c820aa687a3c3181a6a24.png') data = { ...data, logoUrl: new URL('meezan-logo.v1.webp', location.href).href };

  if (data.logoUrl) {
    const logo = $('logoImg');
    if (logo.src !== data.logoUrl) logo.src = data.logoUrl;
    const iconLink = document.querySelector('link[rel="icon"]');
    if (iconLink && iconLink.href !== data.logoUrl) iconLink.href = data.logoUrl;
  }

  if (data.siteNameAr) {
    $('siteNameAr').textContent = data.siteNameAr;
    const fa = $('footerNameAr'); if (fa) fa.textContent = data.siteNameAr;
  }
  if (data.siteNameEn) {
    $('siteNameEn').textContent = data.siteNameEn;
    const fe = $('footerNameEn'); if (fe) fe.textContent = data.siteNameEn;
  }

  const nameAr = data.siteNameAr || 'ميزان';
  const nameEn = data.siteNameEn || 'MEEZAN';
  document.title = `${nameAr} | ${nameEn} - تسجيل الدخول`;

  if (data.tagline) $('tagline').textContent = data.tagline;
  if (data.formSubtitle) $('formSubtitle').textContent = data.formSubtitle;

  $('copyrightText').innerHTML = buildCopyright(data);

  studentLoginEnabled = data.studentLoginEnabled !== false;
  teacherLoginEnabled = data.teacherLoginEnabled !== false;
  studentRegisterEnabled = data.studentRegisterEnabled !== false;
  teacherRegisterEnabled = data.teacherRegisterEnabled !== false;
  parentLoginEnabled = data.parentLoginEnabled !== false && parentPortalSettings.parentLoginEnabled !== false;
  parentRegisterEnabled = data.parentRegisterEnabled !== false && parentPortalSettings.parentRegisterEnabled !== false;

  nationalIdEnabled = data.nationalIdEnabled === true;
  if (nationalIdEnabled) {
    $('regNidGroup').style.display = '';
    $('birthDateHint').textContent = '(يُحدد تلقائياً من الرقم القومي)';
    $('gNidGroup').style.display = '';
    $('gBirthHint').textContent = '(يُحدد تلقائياً)';
  } else {
    $('regNidGroup').style.display = 'none';
    $('birthDateHint').textContent = '';
    $('gNidGroup').style.display = 'none';
    $('gBirthHint').textContent = '';
  }

  applyRoleStates();
  applyColors(data);
}

function applyRoleStates() {
  document.querySelectorAll('[data-role]').forEach(btn => {
    const role = btn.dataset.role;
    const enabled = role === 'teacher' ? teacherLoginEnabled : (role === 'parent' ? parentLoginEnabled : studentLoginEnabled);
    if (enabled) {
      btn.classList.remove('disabled-role');
      btn.disabled = false;
    } else {
      btn.classList.add('disabled-role');
      btn.disabled = true;
      if (btn.classList.contains('selected')) {
        btn.classList.remove('selected');
        const otherRole = role === 'student' ? 'teacher' : 'student';
        const otherBtn = document.querySelector(`[data-role="${otherRole}"]`);
        if (otherBtn && !otherBtn.disabled) {
          otherBtn.classList.add('selected');
          currentLoginRole = otherRole;
        }
      }
    }
  });

  document.querySelectorAll('[data-reg-role]').forEach(btn => {
    const role = btn.dataset.regRole;
    const enabled = role === 'teacher' ? teacherRegisterEnabled : (role === 'parent' ? parentRegisterEnabled : studentRegisterEnabled);
    if (enabled) {
      btn.classList.remove('disabled-role');
      btn.disabled = false;
    } else {
      btn.classList.add('disabled-role');
      btn.disabled = true;
      if (btn.classList.contains('selected')) {
        btn.classList.remove('selected');
        const otherRole = role === 'student' ? 'teacher' : 'student';
        const otherBtn = document.querySelector(`[data-reg-role="${otherRole}"]`);
        if (otherBtn && !otherBtn.disabled) {
          otherBtn.classList.add('selected');
          currentRegRole = otherRole;
        }
      }
    }
  });

  const bothRegistersClosed = !studentRegisterEnabled && !teacherRegisterEnabled && !parentRegisterEnabled;
  const regTab = document.querySelector('.auth-tab[data-tab="register"]');
  if (regTab) {
    regTab.style.display = bothRegistersClosed ? 'none' : 'flex';
    if (bothRegistersClosed) {
      const activeContent = document.querySelector('.auth-content.active');
      if (activeContent?.id === 'content-register') {
        document.querySelector('.auth-tab[data-tab="login"]').click();
      }
    }
  }
}

function applyColors(data) {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  const rootStyle = document.documentElement.style;

  rootStyle.removeProperty('--primary');
  rootStyle.removeProperty('--accent');

  if (currentTheme === 'light' && data.lightColorsEnabled === true) {
    if (data.lightPrimary && /^#[0-9A-Fa-f]{6}$/.test(data.lightPrimary)) rootStyle.setProperty('--primary', data.lightPrimary);
    if (data.lightAccent && /^#[0-9A-Fa-f]{6}$/.test(data.lightAccent)) rootStyle.setProperty('--accent', data.lightAccent);
  } else if (currentTheme === 'dark' && data.darkColorsEnabled === true) {
    if (data.darkPrimary && /^#[0-9A-Fa-f]{6}$/.test(data.darkPrimary)) rootStyle.setProperty('--primary', data.darkPrimary);
    if (data.darkAccent && /^#[0-9A-Fa-f]{6}$/.test(data.darkAccent)) rootStyle.setProperty('--accent', data.darkAccent);
  }
}

// ============================================================
// 💬 الرسائل
// ============================================================
function hideAllMessages() {
  $('errorMsg').classList.remove('show');
  $('successMsg').classList.remove('show');
  $('disabledMsg').classList.remove('show');
}

// كل التنبيهات تظهر كإشعار ثابت أعلى شاشة الجهاز
function showError(msg, duration) {
  hideAllMessages();
  showToast(msg, 'error', duration);
}

function showSuccess(msg = 'تم تسجيل الدخول بنجاح! جاري التوجيه...', duration) {
  hideAllMessages();
  showToast(msg, 'success', duration);
}

function showRegistrationClosed(msg) {
  showToast(msg || 'التسجيل مغلق حالياً من قبل الإدارة', 'warning');
}

// تنبيهات نافذة Google تظهر أيضاً أعلى الشاشة
new MutationObserver(() => {
  const el = $('googleModalError');
  if (el.classList.contains('show') && el.textContent.trim()) showToast(el.textContent.trim(), 'error');
}).observe($('googleModalError'), { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true });

// ============================================================
// 📝 طلبات إنشاء الحساب (موافقة الإدارة)
// ============================================================
const SIGNUP_COL = 'signup_requests';
let signupApprovalEnabled = false;

onSnapshot(doc(db, 'users', 'settings'), (snap) => {
  if (!snap.exists()) return;
  const v = snap.data().signupApprovalEnabled;
  if (typeof v === 'boolean') signupApprovalEnabled = v;
}, () => {});

async function isApprovalOn() {
  try {
    const s = await withTimeout(getDoc(doc(db, 'users', 'settings')), 5000);
    if (s.exists() && typeof s.data().signupApprovalEnabled === 'boolean') signupApprovalEnabled = s.data().signupApprovalEnabled;
  } catch (e) {}
  return signupApprovalEnabled;
}

const reqId = (role, username) => 'req_' + role + '_' + String(username).toLowerCase().replace(/[^a-z0-9_.\u0600-\u06FF-]/gi, '_');

async function getRequest(role, username) {
  try {
    const s = await withTimeout(getDoc(doc(db, SIGNUP_COL, reqId(role, username))), 6000);
    return s.exists() ? { ...s.data(), id: s.id } : null;
  } catch (e) { return null; }
}

// هل لهذا الحساب طلب معلّق/مرفوض؟ (يُستدعى عند فشل الدخول العادي)
async function checkRequestOnLogin(username, password) {
  for (const role of ['student', 'teacher']) {
    const r = await getRequest(role, username);
    if (!r || r.status === 'approved') continue;
    if (r.passwordEncrypted !== encryptPassword(password)) return 'wrongpass';
    if (r.status === 'rejected') return 'rejected';
    return 'pending';
  }
  return null;
}

const PENDING_LOGIN_MSG = 'عذراً، حسابك الآن قيد المراجعة. عند الانتهاء من مراجعته يمكنك تسجيل الدخول إذا وافقنا عليه.';
const PENDING_REGISTER_MSG = 'تم إرسال طلبك بنجاح — جاري مراجعة حسابك. سنتيح لك تسجيل الدخول فور الموافقة.';

async function submitSignupRequest(role, user) {
  const id = reqId(role, user.username);
  const old = await getRequest(role, user.username);
  if (old && old.status === 'pending') throw new Error('يوجد طلب بنفس اسم المستخدم قيد المراجعة بالفعل');
  const now = new Date().toISOString();
  await withTimeout(setDoc(doc(db, SIGNUP_COL, id), {
    ...user,
    role,
    status: 'pending',
    createdAt: now,
    requestedAt: now
  }), 10000, 'تأخّر الاتصال أثناء إرسال الطلب');
}

function checkTerms() {
  if ($('termsCheck').checked) return true;
  const row = $('termsRow');
  row.classList.add('shake');
  setTimeout(() => row.classList.remove('shake'), 1500);
  showError('يجب الموافقة على الشروط والأحكام أولاً لإنشاء الحساب');
  return false;
}

$('termsText').addEventListener('click', (e) => {
  if (e.target.closest('a')) return;
  $('termsCheck').checked = !$('termsCheck').checked;
});

function showDisabledAccount(user) {
  hideAllMessages();
  const dm = $('disabledMsg');

  if (user.disableUntil) {
    $('dmUntilText').textContent = `التعطيل حتى: ${formatDateTime(user.disableUntil)}`;
    $('dmUntilRow').style.display = 'flex';
    $('dmRemainingText').textContent = `متبقي: ${getRemainingTime(user.disableUntil)}`;
    $('dmRemainingRow').style.display = 'flex';
  } else {
    $('dmUntilRow').style.display = 'none';
    $('dmRemainingRow').style.display = 'none';
  }

  if (user.disableReason) {
    $('dmReasonText').textContent = `السبب: ${user.disableReason}`;
    $('dmReasonRow').style.display = 'flex';
  } else {
    $('dmReasonRow').style.display = 'none';
  }

  dm.classList.add('show');
  startDisabledTimer(user);
}

function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('ar-EG-u-nu-latn', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  } catch (e) { return '—'; }
}

function getRemainingTime(untilIso) {
  if (!untilIso) return '—';
  const diff = new Date(untilIso).getTime() - Date.now();
  if (diff <= 0) return 'انتهى التعطيل';

  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);

  const parts = [];
  if (days > 0) parts.push(`${days} يوم`);
  if (hours > 0) parts.push(`${hours} ساعة`);
  if (minutes > 0) parts.push(`${minutes} دقيقة`);
  if (seconds > 0 && parts.length < 3) parts.push(`${seconds} ثانية`);

  return parts.length > 0 ? parts.join(' و ') : 'ثواني';
}

let disabledCheckInterval = null;
function startDisabledTimer(user) {
  if (disabledCheckInterval) clearInterval(disabledCheckInterval);
  disabledCheckInterval = setInterval(() => {
    if (!user.disableUntil) return;
    const remaining = getRemainingTime(user.disableUntil);
    $('dmRemainingText').textContent = `متبقي: ${remaining}`;
    if (new Date(user.disableUntil) < new Date()) {
      clearInterval(disabledCheckInterval);
      $('dmRemainingText').textContent = 'انتهى التعطيل — حاول الدخول مرة أخرى';
    }
  }, 1000);
}

// ============================================================
// 👁️ عرض كلمة السر
// ============================================================
function setupPasswordToggle(btnId, inputId, iconId) {
  const btn = $(btnId);
  const input = $(inputId);
  const icon = $(iconId);
  if (!btn || !input || !icon) return;
  btn.addEventListener('click', () => {
    const isPwd = input.type === 'password';
    input.type = isPwd ? 'text' : 'password';
    icon.className = isPwd ? 'fas fa-eye-slash' : 'fas fa-eye';
  });
}

setupPasswordToggle('toggleLoginPassword', 'loginPassword', 'loginEyeIcon');
setupPasswordToggle('toggleRegPassword', 'regPassword', 'regEyeIcon');
setupPasswordToggle('toggleRegConfirmPassword', 'regConfirmPassword', 'regConfirmEyeIcon');

// ============================================================
// 🎯 Tabs
// ============================================================
document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const targetTab = tab.dataset.tab;
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.auth-content').forEach(c => c.classList.remove('active'));
    $(`content-${targetTab}`).classList.add('active');

    hideAllMessages();
    $('registrationClosedMsg').classList.remove('show');

    if (targetTab === 'register') {
      const bothClosed = !studentRegisterEnabled && !teacherRegisterEnabled && !parentRegisterEnabled;
      if (bothClosed) showRegistrationClosed();
    }
  });
});

// ============================================================
// 👥 تبديل الأدوار
// ============================================================
document.querySelectorAll('[data-role]').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    document.querySelectorAll('[data-role]').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    currentLoginRole = btn.dataset.role;
    applyParentLoginUI();
  });
});

document.querySelectorAll('[data-reg-role]').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    document.querySelectorAll('[data-reg-role]').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    currentRegRole = btn.dataset.regRole;
    applyParentRegUI();
    updateGradeSelect();
  });
});

// ============================================================
// 🎓 تحديث قائمة الفرق/المواد
// ============================================================
function updateGradeSelect() {
  const select = $('regGrade');
  const label = $('regGradeLabel');
  const icon = $('regGradeIcon');
  select.innerHTML = '<option value="">— اختر —</option>';

  const list = currentRegRole === 'teacher' ? teacherCategories : studentCategories;

  if (currentRegRole === 'teacher') {
    label.innerHTML = 'المادة الدراسية <span class="required">*</span>';
    icon.className = 'fas fa-book input-icon';
  } else {
    label.innerHTML = 'الفرقة الدراسية <span class="required">*</span>';
    icon.className = 'fas fa-graduation-cap input-icon';
  }

  list.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });
}

function updateGoogleGradeSelect(role) {
  const select = $('gGrade');
  const label = $('gGradeLabel');
  const icon = $('gGradeIcon');
  select.innerHTML = '<option value="">— اختر —</option>';

  const list = role === 'teacher' ? teacherCategories : studentCategories;

  if (role === 'teacher') {
    label.innerHTML = 'المادة الدراسية <span class="required">*</span>';
    icon.className = 'fas fa-book input-icon';
  } else {
    label.innerHTML = 'الفرقة الدراسية <span class="required">*</span>';
    icon.className = 'fas fa-graduation-cap input-icon';
  }

  list.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });
}

// ============================================================
// 📡 Real-time settings
// ============================================================
const cachedSettings = loadCache(CACHE_SETTINGS);
if (cachedSettings) {
  currentSettings = cachedSettings;
  applySettings(cachedSettings);
}

requestAnimationFrame(() => document.body.classList.add('ready'));

cfgWatch(db, 'settings/login_user', (snap) => {
  if (!snap.exists()) return;
  const data = snap.data();
  currentSettings = data;
  applySettings(data);
  saveCache(CACHE_SETTINGS, data);
}, (err) => console.log('settings error:', err.message));

new MutationObserver(() => {
  if (currentSettings) applyColors(currentSettings);
}).observe(document.documentElement, { attributes: ['data-theme'] });

// ============================================================
// 📡 Real-time categories (للتسجيل فقط، لا يعطّل الدخول)
// ============================================================
onSnapshot(doc(db, 'users', 'categories'), (snap) => {
  if (snap.exists()) {
    studentCategories = snap.data().items || [];
    if (currentRegRole === 'student') updateGradeSelect();
    updateGoogleGradeSelect(googlePendingRole);
  }
}, (e) => console.log('student cat error'));

onSnapshot(doc(db, 'teachers', 'categories'), (snap) => {
  if (snap.exists()) {
    teacherCategories = snap.data().items || [];
    if (currentRegRole === 'teacher') updateGradeSelect();
    updateGoogleGradeSelect(googlePendingRole);
  }
}, (e) => console.log('teacher cat error'));

// ============================================================
// 📅 استخراج تاريخ الميلاد من الرقم القومي
// ============================================================
$('regNationalId').addEventListener('input', (e) => {
  let val = cleanInput(e.target.value).replace(/\D/g, '');
  if (val.length > 14) val = val.slice(0, 14);
  e.target.value = val;

  if (val.length === 14) {
    const check = validateEgyptianNationalId(val, null);
    if (check.valid && check.birthDate) {
      $('regBirthDate').value = check.birthDate;
      $('regBirthDate').disabled = true;
    } else {
      $('regBirthDate').disabled = false;
      $('regBirthDate').value = '';
    }
  } else {
    $('regBirthDate').disabled = false;
  }
});

$('gNationalId').addEventListener('input', (e) => {
  let val = cleanInput(e.target.value).replace(/\D/g, '');
  if (val.length > 14) val = val.slice(0, 14);
  e.target.value = val;

  if (val.length === 14) {
    const check = validateEgyptianNationalId(val, null);
    if (check.valid && check.birthDate) {
      $('gBirthDate').value = check.birthDate;
      $('gBirthDate').disabled = true;
    } else {
      $('gBirthDate').disabled = false;
      $('gBirthDate').value = '';
    }
  } else {
    $('gBirthDate').disabled = false;
  }
});

// ============================================================
// 🚀 تسجيل الدخول — سريع جداً
// ============================================================
// ============================================================
// 👨‍👦 أولياء الأمور — Firebase Auth حقيقي (آمن)
// ============================================================
let __origPhoneLabel = null;

function applyParentLoginUI() {
  const isP = currentLoginRole === 'parent';
  const u = $('loginUsername');
  const grp = u.closest('.form-group');
  const lbl = grp.querySelector('.form-label');
  const icon = grp.querySelector('.input-icon');
  if (isP) {
    lbl.textContent = 'البريد الإلكتروني';
    u.placeholder = 'example@mail.com';
    u.setAttribute('inputmode', 'email');
    u.type = 'email';
    u.style.direction = 'ltr'; u.style.textAlign = 'right';
    if (icon) icon.className = 'fas fa-envelope input-icon';
  } else {
    lbl.textContent = 'اسم المستخدم';
    u.placeholder = 'ادخل اسم المستخدم';
    u.removeAttribute('inputmode');
    u.type = 'text';
    u.style.direction = ''; u.style.textAlign = '';
    if (icon) icon.className = 'fas fa-user input-icon';
  }
  const daamLinks = document.querySelectorAll('.forgot-wrapper a[href^="daam.html"]');
  daamLinks.forEach(a => a.style.display = isP ? 'none' : '');
  let resetLink = $('parentResetLink');
  if (!resetLink) {
    resetLink = document.createElement('a');
    resetLink.id = 'parentResetLink';
    resetLink.className = 'forgot-link';
    resetLink.href = '#';
    resetLink.innerHTML = '<i class="fas fa-key"></i> نسيت كلمة المرور؟ أرسل رابط الاستعادة';
    resetLink.addEventListener('click', async (e) => {
      e.preventDefault();
      const email = $('loginUsername').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('اكتب بريدك الإلكتروني أولاً ثم اضغط استعادة');
      try {
        await sendPasswordResetEmail(auth, email.toLowerCase());
        showSuccess('تم إرسال رابط استعادة كلمة المرور إلى بريدك', 6000);
      } catch (err) { showError(mapParentAuthError(err)); }
    });
    const fw = document.querySelector('.forgot-wrapper');
    if (fw) fw.appendChild(resetLink);
  }
  resetLink.style.display = isP ? '' : 'none';
}

function applyParentRegUI() {
  const isP = currentRegRole === 'parent';
  const setReq = (el, on) => {
    if (!el) return;
    if (el.dataset.origReq === undefined) el.dataset.origReq = el.required ? '1' : '0';
    el.required = on ? el.dataset.origReq === '1' : false;
  };
  ['regUsername', 'regBirthDate', 'regGrade'].forEach(id => {
    const el = $(id);
    const g = el && el.closest('.form-group');
    if (g) g.style.display = isP ? 'none' : '';
    setReq(el, !isP);
  });
  const nid = $('regNidGroup');
  if (nid) { nid.style.display = isP ? 'none' : (nationalIdEnabled ? '' : 'none'); setReq($('regNationalId'), !isP); }
  const gender = document.querySelector('input[name="regGender"]');
  const gGrp = gender && gender.closest('.form-group');
  if (gGrp) gGrp.style.display = isP ? 'none' : '';
  document.querySelectorAll('input[name="regGender"]').forEach(r => setReq(r, !isP));
  const addr = $('regAddressMount');
  if (addr) { addr.style.display = isP ? 'none' : ''; addr.querySelectorAll('[required]').forEach(el => setReq(el, !isP)); }
  setReq($('regPhone'), !isP);
  const phoneGrp = $('regPhone').closest('.form-group');
  const phoneLbl = phoneGrp && phoneGrp.querySelector('.form-label');
  if (phoneLbl) {
    if (!__origPhoneLabel) __origPhoneLabel = phoneLbl.innerHTML;
    phoneLbl.innerHTML = isP ? 'رقم الهاتف <span class="hint">(اختياري)</span>' : __origPhoneLabel;
  }
}

function mapParentAuthError(err) {
  const c = (err && err.code) || '';
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(c)) return 'البريد الإلكتروني أو كلمة السر غير صحيحة';
  if (c === 'auth/email-already-in-use') return 'البريد الإلكتروني مسجّل بالفعل — سجّل الدخول بدلاً من إنشاء حساب';
  if (c === 'auth/weak-password') return 'كلمة السر ضعيفة (6 أحرف على الأقل)';
  if (c === 'auth/invalid-email') return 'البريد الإلكتروني غير صحيح';
  if (c === 'auth/too-many-requests') return 'محاولات كثيرة — انتظر قليلاً ثم حاول مجدداً';
  if (c === 'auth/network-request-failed') return 'تحقق من اتصال الإنترنت';
  if (c === 'auth/popup-closed-by-user') return 'تم إغلاق نافذة جوجل قبل الإكمال';
  return (err && err.message) || 'حدث خطأ، حاول مرة أخرى';
}

onSnapshot(doc(db,'parent_controls','portal'), snap => {
  parentPortalSettings=snap.data()||{};
  applySettings(currentSettings||{});
},()=>{});

async function ensureVerifiedParentProfile(user, supplied = {}) {
  await user.getIdToken(true);
  const existing=await getDoc(doc(db,'parents',user.uid));
  if(existing.exists())return existing.data();
  const name=String(supplied.fullName||user.displayName||$('loginUsername').value.split('@')[0]).trim();
  if(name.length<2)throw new Error('الاسم مطلوب لإنشاء حساب ولي الأمر');
  for(let i=0;i<5;i++){
    const n=new Uint32Array(1);crypto.getRandomValues(n);
    const code='PAR-'+String(100000+n[0]%900000),now=new Date().toISOString();
    const parent={id:user.uid,authUid:user.uid,email:user.email,emailVerified:user.emailVerified===true,fullName:name,phone:String(supplied.phone||''),googleAuth:supplied.googleAuth===true,avatarUrl:String(supplied.avatarUrl||''),code,status:'pending',createdAt:now,updatedAt:now};
    try{
      const b=writeBatch(db);b.set(doc(db,'parents',user.uid),parent);b.set(doc(db,'parent_codes',code),{uid:user.uid});await b.commit();return parent;
    }catch(e){if(i===4)throw e;}
  }
}

async function handleParentLogin(email, password) {
  if (__loginInFlight) return;
  if (!parentLoginEnabled) return showError('تسجيل دخول أولياء الأمور مغلق حالياً');
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return showError('أدخل البريد الإلكتروني الذي سجلت به');

  const btn = $('loginBtn'), spinner = $('loginSpinner'), icon = $('loginIcon'), btnText = $('loginBtnText');
  __loginInFlight = true;
  btn.disabled = true; spinner.classList.add('show'); icon.style.display = 'none'; btnText.textContent = 'جاري التحقق...';
  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    const uid = cred.user.uid;
    const parent = await ensureVerifiedParentProfile(cred.user);
    if (parent.status === 'pending') { try { await signOut(auth); } catch (e) {} throw new Error(PENDING_LOGIN_MSG); }
    if (parent.status !== 'approved') { try { await signOut(auth); } catch (e) {} throw new Error('الحساب غير مفعّل. راجع الإدارة'); }
    saveSession(parent, 'parent', cleanEmail); __applyRememberMe();
    $('loginUsername').value = ''; $('loginPassword').value = '';
    showSuccess(`مرحباً ${parent.fullName || ''}! جاري التوجيه...`);
    goHomeAfterPush(parent, 'parent', 400);
  } catch (err) {
    console.error(err);
    if (!err || err.code !== 'auth/network-request-failed') $('loginPassword').value = '';
    showError(mapParentAuthError(err), err.message === PENDING_LOGIN_MSG ? 8000 : undefined);
  } finally {
    __loginInFlight = false;
    spinner.classList.remove('show'); icon.style.display = ''; btnText.textContent = 'تسجيل الدخول'; btn.disabled = false;
  }
}

async function handleParentRegister() {
  if (!parentRegisterEnabled) return showRegistrationClosed('تسجيل أولياء الأمور مغلق حالياً');
  const fullName = cleanInput($('regFullName').value);
  const email = cleanInput($('regEmail').value).toLowerCase();
  const password = cleanInput($('regPassword').value);
  const confirmPassword = cleanInput($('regConfirmPassword').value);
  const phone = cleanInput($('regPhone').value);

  if (!fullName || fullName.length < 3) return showError('الاسم الكامل يجب أن يكون 3 أحرف على الأقل');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('البريد الإلكتروني غير صحيح');
  if (!password || password.length < 6) return showError('كلمة السر يجب أن تكون 6 أحرف على الأقل');
  if (password !== confirmPassword) return showError('كلمتا السر غير متطابقتين');
  if (phone && !/^01[0-9]{9}$/.test(phone)) return showError('رقم الهاتف غير صحيح (01xxxxxxxxx)');
  if (!checkTerms()) return;

  const btn = $('registerBtn'), spinner = $('registerSpinner'), icon = $('registerIcon'), btnText = $('registerBtnText');
  btn.disabled = true; spinner.classList.add('show'); icon.style.display = 'none'; btnText.textContent = 'جاري إنشاء الحساب...';
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user,{displayName:fullName});
    await ensureVerifiedParentProfile(cred.user,{fullName,phone});
    await signOut(auth);
    showSuccess(PENDING_REGISTER_MSG, 8000);
  } catch (err) {
    console.error(err);
    showError(mapParentAuthError(err));
  } finally {
    spinner.classList.remove('show'); icon.style.display = ''; btnText.textContent = 'إنشاء الحساب'; btn.disabled = false;
  }
}

async function handleGoogleParent(mode) {
  hideAllMessages();
  const btn = mode === 'login' ? $('googleLoginBtn') : $('googleRegisterBtn');
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الاتصال بـ Google...';
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const g = result.user;
    const uid = g.uid;
    const psnap = await getDoc(doc(db, 'parents', uid));

    if (mode === 'login') {
      if (!psnap.exists()) { try { await signOut(auth); } catch (e) {} throw new Error('لا يوجد حساب ولي أمر بهذا البريد — أنشئ حساباً جديداً'); }
      const parent = psnap.data();
      if (parent.status === 'pending') { try { await signOut(auth); } catch (e) {} throw new Error(PENDING_LOGIN_MSG); }
      if (parent.status === 'rejected') { try { await signOut(auth); } catch (e) {} throw new Error('عذراً، تم رفض طلب إنشاء حسابك من قبل الإدارة'); }
      saveSession(parent, 'parent', parent.email || (g.email || '').toLowerCase());
      showSuccess(`مرحباً ${parent.fullName || ''}! جاري التوجيه...`);
      goHomeAfterPush(parent, 'parent', 400);
      return;
    }

    if (psnap.exists()) throw new Error('هذا البريد مسجّل بالفعل — سجّل الدخول بدلاً من إنشاء حساب');
    await ensureVerifiedParentProfile(g,{fullName:g.displayName||'',googleAuth:true,avatarUrl:g.photoURL||''});
    try { await signOut(auth); } catch (e) {}
    showSuccess(PENDING_REGISTER_MSG, 8000);
    return;
  } catch (err) {
    console.error(err);
    if (err && err.code !== 'auth/popup-closed-by-user') showError(mapParentAuthError(err), err.message === PENDING_LOGIN_MSG ? 8000 : undefined);
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
}

// A login in flight owns the button: a second submit is ignored, and a slow read
// keeps saying it is working instead of looking like a rejection.
let __loginInFlight = false;
const MZ_LOGIN_NET_MSG = 'مش قادرين نحمّل بيانات حسابك دلوقتي — اتأكد من اتصال الإنترنت وجرب تاني. مفيش حاجة اتغيرت في حسابك.';

$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAllMessages();
  if (__loginInFlight) return;

  let username = cleanInput($('loginUsername').value);
  const password = cleanInput($('loginPassword').value);

  $('loginUsername').value = username;
  $('loginPassword').value = password;

  if (!username || !password) return showError(currentLoginRole === 'parent' ? 'الرجاء إدخال البريد الإلكتروني وكلمة السر' : 'الرجاء إدخال اسم المستخدم وكلمة السر');

  // One shared login page. Admin route is a local staged flow only.
  if (IS_LOCAL && new URLSearchParams(location.search).get('entry') === 'admin') {
    try {
      const c = await signInWithEmailAndPassword(auth, username, password);
      if(c.user.uid !== '4KbUOO6wrHf3jzzKvGIltsNyzFX2') {
        await signOut(auth); return showError('هذا الحساب ليس حساب الإدارة المعتمد');
      }
      $('loginPassword').value=''; location.replace('amr.html');
    } catch(e){ $('loginPassword').value=''; showError('تعذّر الدخول. راجع بيانات حساب الإدارة.'); }
    return;
  }
  if (currentLoginRole === 'parent') return handleParentLogin(username, password);

  if (currentLoginRole === 'student' && !studentLoginEnabled) {
    return showError('تسجيل دخول الطلاب مغلق حالياً');
  }
  if (currentLoginRole === 'teacher' && !teacherLoginEnabled) {
    return showError('تسجيل دخول المعلمين مغلق حالياً');
  }

  const btn = $('loginBtn');
  const spinner = $('loginSpinner');
  const icon = $('loginIcon');
  const btnText = $('loginBtnText');

  // One answer decides. A second submit while this one is still running is
  // ignored, so a slow first attempt cannot be overtaken by a second one.
  __loginInFlight = true;
  btn.disabled = true;
  spinner.classList.add('show');
  icon.style.display = 'none';
  btnText.textContent = 'جاري التحقق...';
  // A slow read must not look like a hang or a rejection.
  const __slowNote = setTimeout(() => {
    if (__loginInFlight) btnText.textContent = 'النت بطيء شوية — لسه بنحاول...';
  }, 8000);
  let __loginOk = false;

  const t0 = performance.now();

  try {
    const collectionName = currentLoginRole === 'teacher' ? 'teachers' : 'users';

    // ⚡ قراءة سريعة (getDoc + memory cache)
    // 📱 الدخول برقم الموبايل: نحوّل الرقم لاسم المستخدم
    if (/^01\d{9}$/.test(username) && currentLoginRole !== 'parent') {
      const __fast = await findUsernameByPhone(db, collectionName, username);
      if (__fast) {
        username = __fast;
        $('loginUsername').value = username;
      } else {
      const __all = await fetchUsersFast(collectionName, true);
      const __norm = (v) => { let d = String(v || '').replace(/\D/g, ''); if (d.length === 12 && d.startsWith('20')) d = '0' + d.slice(2); return d; };
      const __hits = (__all || []).filter(u => __norm(u.phone) === __norm(username));
      if (__hits.length === 0) throw new Error('مفيش حساب بالرقم ده');
      if (__hits.length > 1) throw new Error('الرقم ده مسجل لأكتر من حساب — ادخل باسم المستخدم');
      username = __hits[0].username;
      $('loginUsername').value = username;
      try { writeUserIndexes(db, __hits[0]).catch(() => {}); } catch (e) {}
      }
    }

    let items;
    try {
      items = await fetchLoginUser(db, collectionName, username, encryptPassword(password));
    } catch (readErr) {
      // A failed read is not an answer: say the account could not be checked.
      throw Object.assign(new Error(MZ_LOGIN_NET_MSG), { code: 'mz/net' });
    }

    const list = Array.isArray(items) ? items : [];
    const user = list.find(u => (u.username || '').toLowerCase() === username.toLowerCase());

    if (!user) {
      // A list served from the offline cache that does not contain this account
      // proves nothing: the account may be newer than the cache. Refuse, do not accuse.
      if (items && items.__mzFromCache === true) throw Object.assign(new Error(MZ_LOGIN_NET_MSG), { code: 'mz/net' });
      const rs = await checkRequestOnLogin(username, password);
      if (rs === 'pending') throw new Error(PENDING_LOGIN_MSG);
      if (rs === 'rejected') throw new Error('عذراً، تم رفض طلب إنشاء حسابك من قبل الإدارة');
      if (rs === 'wrongpass') throw new Error('كلمة السر غير صحيحة');
      throw new Error('اسم المستخدم غير صحيح');
    }

    const encrypted = encryptPassword(password);
    if (encrypted !== user.passwordEncrypted) throw new Error('كلمة السر غير صحيحة');

    if (user.isDisabled === true) {
      const expired = user.disableUntil && new Date(user.disableUntil) < new Date();
      if (!expired) {
        showDisabledAccount(user);
        showToast('حسابك معطّل حالياً — راجع التفاصيل أسفل العنوان', 'error');
        return;
      }
    }

    // ✅ حفظ الجلسة أولاً (المستخدم جاهز للانتقال)
    saveSession(user, currentLoginRole, username); __applyRememberMe();

    // 🚀 التوجيه فوراً — بدون انتظار markUserOnline
    const elapsed = Math.round(performance.now() - t0);
    console.log(`⚡ Login took ${elapsed}ms`);

    $('loginUsername').value = '';
    $('loginPassword').value = '';

    showSuccess(`مرحباً ${user.fullName || username}! جاري التوجيه...`);
    __loginOk = true;

    goHomeAfterPush(user, currentLoginRole, 400);

  } catch (err) {
    const netish = !!err && (err.code === 'mz/net' || err.code === 'mz/bad-shape');
    if (netish) {
      // Keep what the student typed: nothing was wrong with it.
      showError(MZ_LOGIN_NET_MSG, 8000);
    } else {
      $('loginPassword').value = '';
      showError(err.message || 'حدث خطأ، حاول مرة أخرى', err.message === PENDING_LOGIN_MSG ? 8000 : undefined);
    }
  } finally {
    clearTimeout(__slowNote);
    if (!__loginOk) {
      __loginInFlight = false;
      spinner.classList.remove('show');
      icon.style.display = '';
      btnText.textContent = 'تسجيل الدخول';
      btn.disabled = false;
    }
  }
});

// ============================================================
// 📝 إنشاء حساب — سريع جداً
// ============================================================
const regAddr = createAddressWidget($('regAddressMount'));
const gAddr = createAddressWidget($('gAddressMount'));

$('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAllMessages();

  if (currentRegRole === 'parent') return handleParentRegister();

  if (currentRegRole === 'student' && !studentRegisterEnabled) {
    return showRegistrationClosed('تسجيل الطلاب مغلق حالياً');
  }
  if (currentRegRole === 'teacher' && !teacherRegisterEnabled) {
    return showRegistrationClosed('تسجيل المعلمين مغلق حالياً');
  }

  const fullName = cleanInput($('regFullName').value);
  const username = cleanInput($('regUsername').value);
  const password = cleanInput($('regPassword').value);
  const confirmPassword = cleanInput($('regConfirmPassword').value);
  const nationalId = cleanInput($('regNationalId').value);
  const birthDate = $('regBirthDate').value;
  const grade = $('regGrade').value;
  const phone = cleanInput($('regPhone').value);
  const email = cleanInput($('regEmail').value);

  if (!fullName || fullName.length < 3) return showError('الاسم الكامل يجب أن يكون 3 أحرف على الأقل');
  if (!username || username.length < 3) return showError('اسم المستخدم يجب أن يكون 3 أحرف على الأقل');
  if (!/^[a-zA-Z0-9_.\u0600-\u06FF]+$/.test(username)) return showError('اسم المستخدم يحتوي على أحرف غير مسموحة');
  if (!password || password.length < 6) return showError('كلمة السر يجب أن تكون 6 أحرف على الأقل');
  if (password !== confirmPassword) return showError('كلمتا السر غير متطابقتين');
  if (!phone || !/^01[0-9]{9}$/.test(phone)) return showError('رقم الهاتف غير صحيح (01xxxxxxxxx)');
  if (!email) return showError('البريد الإلكتروني مطلوب');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('البريد الإلكتروني غير صحيح');

  if (nationalIdEnabled && !nationalId) return showError('الرجاء إدخال الرقم القومي');

  if (nationalId) {
    const check = validateEgyptianNationalId(nationalId, birthDate);
    if (!check.valid) return showError(check.message);
  }

  if (!birthDate) return showError('الرجاء إدخال تاريخ الميلاد');
  if (!grade) {
    const gradeName = currentRegRole === 'teacher' ? 'المادة الدراسية' : 'الفرقة الدراسية';
    return showError(`الرجاء اختيار ${gradeName}`);
  }
  const regGenderEl = document.querySelector('input[name="regGender"]:checked');
  if (!regGenderEl) return showError('الرجاء تحديد النوع (ذكر أو أنثى)');
  const regGender = regGenderEl.value;
  /* العنوان: نقرأه من الصفحة نفسها اللي الطالب بيملاها، مش من نسخة ممكن تكون مش متزامنة */
  const addrDom = (function () {
    const m = $('regAddressMount');
    if (!m) return { governorate: '', center: '', village: '', addressDetails: '' };
    const ins = Array.prototype.slice.call(m.querySelectorAll('input')).map(function (i) { return String(i.value || '').trim(); });
    const ta = m.querySelector('textarea');
    return { governorate: ins[0] || '', center: ins[1] || '', village: ins[2] || '', addressDetails: ta ? String(ta.value || '').trim() : '' };
  })();
  const regAddrErr = !addrDom.governorate ? 'الرجاء اختيار المحافظة أو كتابتها'
    : addrDom.governorate.length < 2 ? 'اسم المحافظة قصير جداً'
    : !addrDom.center ? 'الرجاء اختيار المركز أو كتابته'
    : addrDom.center.length < 2 ? 'اسم المركز قصير جداً'
    : !addrDom.village ? 'الرجاء اختيار القرية أو كتابتها'
    : addrDom.village.length < 2 ? 'اسم القرية قصير جداً'
    : !addrDom.addressDetails ? 'الرجاء كتابة العنوان تفصيلياً'
    : addrDom.addressDetails.length < 5 ? 'العنوان التفصيلي قصير جداً (5 أحرف على الأقل)' : '';
  if (regAddrErr) return showError(regAddrErr);
  const regAddrVal = addrDom;
  if (!checkTerms()) return;

  const btn = $('registerBtn');
  const spinner = $('registerSpinner');
  const icon = $('registerIcon');
  const btnText = $('registerBtnText');

  btn.disabled = true;
  spinner.classList.add('show');
  icon.style.display = 'none';
  btnText.textContent = 'جاري إنشاء الحساب...';

  const t0 = performance.now();

  try {
    const collectionName = currentRegRole === 'teacher' ? 'teachers' : 'users';

    // ⚡ فحص التكرار من الفهرس الصغير، والرجوع للقراءة الكبيرة عند أي شك
    let items = null;
    let indexed = false;
    try { indexed = await indexesReady(db); } catch (e) { indexed = false; }
    if (indexed) {
      const takenMsg = await checkSignupIndexes(db, { phone, email, nationalId });
      if (takenMsg) throw new Error(takenMsg);
      let uTaken = false;
      try {
        uTaken = (await withTimeout(getDoc(doc(db, 'user_lookup', String(username || '').trim().toLowerCase())), 8000)).exists();
      } catch (e) { uTaken = false; }
      if (uTaken) throw new Error('اسم المستخدم موجود بالفعل');
    } else {
      items = await fetchUsersFast(collectionName, true);
      if (items.find(u => (u.username || '').toLowerCase() === username.toLowerCase())) {
        throw new Error('اسم المستخدم موجود بالفعل');
      }
      if (items.find(u => (u.phone || '') === phone)) {
        throw new Error('رقم الهاتف مسجّل بالفعل');
      }
      if (items.find(u => (u.email || '').toLowerCase() === email.toLowerCase())) {
        throw new Error('البريد الإلكتروني مسجّل بالفعل');
      }
      if (nationalId && items.find(u => (u.nationalId || '') === nationalId)) {
        throw new Error('الرقم القومي مسجّل بالفعل');
      }
    }

    const approvalOn = await isApprovalOn();
    if (!approvalOn) await regAddr.commit();

    const now = new Date().toISOString();
    const prefix = currentRegRole === 'teacher' ? 'TCH-' : 'USR-';
    const newUser = {
      id: (currentRegRole === 'teacher' ? 'teacher_' : 'user_') + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      fullName, username,
      passwordEncrypted: encryptPassword(password),
      code: prefix + Date.now().toString().slice(-6),
      nationalId: nationalId || '',
      birthDate: birthDate || '',
      phone, email, grade,
      gender: regGender,
      ...regAddrVal,
      googleAuth: false,
      avatarUrl: '',
      isDisabled: false,
      disableUntil: null,
      disableReason: '',
      lastSeen: now,
      createdAt: now,
      updatedAt: now
    };

    // 📝 وضع طلبات الإنشاء مفعّل: نحفظ الطلب فقط بدون إنشاء الحساب أو تسجيل الدخول
    if (approvalOn) {
      newUser.lastSeen = null;
      await submitSignupRequest(currentRegRole, newUser);
      $('registerForm').reset();
      regAddr.reset();
      $('regBirthDate').disabled = false;
      $('termsCheck').checked = false;
      spinner.classList.remove('show');
      icon.style.display = '';
      btnText.textContent = 'إنشاء الحساب';
      btn.disabled = false;
      showSuccess(PENDING_REGISTER_MSG, 8000);
      return;
    }

    // ✅ كتابة بدون تحميل المستند الكبير: arrayUnion يضيف بدون قراءة
    const allRef = doc(db, collectionName, 'all');
    await withTimeout(setDoc(allRef, {
      items: arrayUnion(newUser),
      updatedAt: serverTimestamp()
    }, { merge: true }), 20000, 'تأخّر الاتصال أثناء حفظ الحساب');
    // staged split: keep this user's shard in step with the array (nothing reads it yet)
    appendUserShard(db, collectionName, newUser).catch(() => {});
    writeUserIndexes(db, newUser).catch(() => {});
    try { await setDoc(doc(db, 'user_lookup', String(username || '').trim().toLowerCase()), newUser); } catch (e) {}
    try { if (items) { items.push(newUser); setUsersToMemory(collectionName, items); } } catch (e) {}

    // ✅ حفظ الجلسة
    saveSession(newUser, currentRegRole, username);

    // 🚻 النوع كمان في users/profiles — نفس المستند اللي بوابة «أكمل بياناتك» بتقرأ منه
    try {
      if (newUser.gender) {
        await setDoc(doc(db, 'users', 'profiles'), { map: { [newUser.id]: { gender: newUser.gender, t: new Date().toISOString() } } }, { merge: true });
      }
    } catch (e) { console.warn('profile gender write skipped:', e && e.message); }

    const elapsed = Math.round(performance.now() - t0);
    console.log(`⚡ Register took ${elapsed}ms`);

    showSuccess('تم إنشاء حسابك بنجاح! جاري التوجيه...');
    goHomeAfterPush(newUser, currentRegRole, 500);

  } catch (err) {
    spinner.classList.remove('show');
    icon.style.display = '';
    btnText.textContent = 'إنشاء الحساب';
    btn.disabled = false;
    showError(err.message || 'حدث خطأ، حاول مرة أخرى');
  }
});

// ============================================================
// 🔵 Google Sign-In — تسجيل دخول
// ============================================================
$('googleLoginBtn').addEventListener('click', () => {
  if (currentLoginRole === 'student' && !studentLoginEnabled) {
    return showError('تسجيل دخول الطلاب مغلق حالياً');
  }
  if (currentLoginRole === 'teacher' && !teacherLoginEnabled) {
    return showError('تسجيل دخول المعلمين مغلق حالياً');
  }
  handleGoogleAuth('login');
});

$('googleRegisterBtn').addEventListener('click', () => {
  if (currentRegRole === 'student' && !studentRegisterEnabled) {
    return showRegistrationClosed('تسجيل الطلاب مغلق حالياً');
  }
  if (currentRegRole === 'teacher' && !teacherRegisterEnabled) {
    return showRegistrationClosed('تسجيل المعلمين مغلق حالياً');
  }
  if (!checkTerms()) return;
  handleGoogleAuth('register');
});

async function handleGoogleAuth(mode) {
  hideAllMessages();
  if ((mode === 'register' ? currentRegRole : currentLoginRole) === 'parent') return handleGoogleParent(mode);

  const btn = mode === 'login' ? $('googleLoginBtn') : $('googleRegisterBtn');
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الاتصال بـ Google...';

  try {
    const result = await signInWithPopup(auth, googleProvider);
    const googleUser = result.user;

    const googleData = {
      email: googleUser.email || '',
      displayName: googleUser.displayName || '',
      photoURL: googleUser.photoURL || '',
      uid: googleUser.uid
    };

    if (!googleData.email) throw new Error('لم نحصل على البريد الإلكتروني من Google');

    const role = mode === 'register' ? currentRegRole : currentLoginRole;
    const collectionName = role === 'teacher' ? 'teachers' : 'users';

    // ⚡ قراءة سريعة
    let items = await fetchUsersFast(collectionName, true);
    const existing = items.find(u => (u.email || '').toLowerCase() === googleData.email.toLowerCase());

    if (mode === 'login') {
      if (!existing) {
        const otherRole = role === 'teacher' ? 'student' : 'teacher';
        const otherCollection = otherRole === 'teacher' ? 'teachers' : 'users';

        let otherItems = await fetchUsersFast(otherCollection, true);
        const otherUser = otherItems.find(u => (u.email || '').toLowerCase() === googleData.email.toLowerCase());

        if (otherUser) {
          if (otherUser.isDisabled === true) {
            const expired = otherUser.disableUntil && new Date(otherUser.disableUntil) < new Date();
            if (!expired) {
              showDisabledAccount(otherUser);
              return;
            }
          }
          saveSession(otherUser, otherRole, otherUser.username);
          showSuccess(`مرحباً ${otherUser.fullName || otherUser.username}! جاري التوجيه...`);
          goHomeAfterPush(otherUser, otherRole, 400);
          return;
        }

        try {
          const qs = await withTimeout(getDocs(query(collection(db, SIGNUP_COL), where('email', '==', googleData.email))), 6000);
          const reqs = qs.docs.map(d => d.data()).filter(r => r.status !== 'approved');
          if (reqs.some(r => r.status === 'pending')) { try { await signOut(auth); } catch (e) {} throw new Error(PENDING_LOGIN_MSG); }
          if (reqs.some(r => r.status === 'rejected')) { try { await signOut(auth); } catch (e) {} throw new Error('عذراً، تم رفض طلب إنشاء حسابك من قبل الإدارة'); }
        } catch (e) {
          if (e && (e.message === PENDING_LOGIN_MSG || /رفض طلب/.test(e.message || ''))) throw e;
        }

        throw new Error('لا يوجد حساب مسجّل بهذا البريد — أنشئ حساباً جديداً');
      }

      if (existing.isDisabled === true) {
        const expired = existing.disableUntil && new Date(existing.disableUntil) < new Date();
        if (!expired) {
          showDisabledAccount(existing);
          return;
        }
      }

      // تحديث الصورة لو ما عندهاش (في الخلفية، بدون انتظار)
      if (!existing.avatarUrl && googleData.photoURL) {
        const idx = items.findIndex(u => u.id === existing.id);
        if (idx !== -1) {
          items[idx].avatarUrl = googleData.photoURL;
          items[idx].googleAuth = true;
          setUsersToMemory(collectionName, items);
          setDoc(doc(db, collectionName, 'all'), {
            items,
            updatedAt: serverTimestamp()
          }).catch(() => {});
          mirrorUserShard(db, collectionName, items, existing.username).catch(() => {});
          mirrorUserPublic(db, items, existing.id).catch(() => {});
        }
      }

      saveSession(existing, role, existing.username);

      showSuccess(`مرحباً ${existing.fullName || existing.username}! جاري التوجيه...`);
      goHomeAfterPush(existing, role, 400);

    } else {
      if (existing) {
        throw new Error('هذا البريد مسجّل بالفعل — سجّل الدخول بدلاً من إنشاء حساب');
      }

      googlePendingData = googleData;
      googlePendingRole = role;

      $('googleEmail').textContent = googleData.email;
      $('googleName').textContent = googleData.displayName || 'بدون اسم';

      const avatarEl = $('googleAvatar');
      if (googleData.photoURL) {
        avatarEl.innerHTML = `<img src="${googleData.photoURL}" alt="Google" onerror="this.parentNode.innerHTML='<i class=\\'fas fa-user\\'></i>'">`;
      } else {
        const firstChar = (googleData.displayName || '؟').charAt(0).toUpperCase();
        avatarEl.innerHTML = `<span style="font-weight:900; font-size:22px;">${firstChar}</span>`;
      }

      $('gFullName').value = googleData.displayName || '';
      try {
        var __sug = String(googleData.email || '').split('@')[0].toLowerCase()
          .replace(/[^a-z0-9._-]/g, '').replace(/^[._-]+|[._-]+$/g, '').slice(0, 20);
        $('gUsername').value = __sug || ('user' + String(Date.now()).slice(-6));
      } catch (e) { $('gUsername').value = ''; }
      $('gPhone').value = '';
      $('gNationalId').value = '';
      $('gBirthDate').value = '';
      $('gBirthDate').disabled = false;

      updateGoogleGradeSelect(role);

      if (nationalIdEnabled) {
        $('gNidGroup').style.display = '';
        $('gBirthHint').textContent = '(يُحدد تلقائياً)';
      } else {
        $('gNidGroup').style.display = 'none';
        $('gBirthHint').textContent = '';
      }

      $('googleModalError').classList.remove('show');
      $('googleDataModal').classList.add('show');

      btn.disabled = false;
      btn.innerHTML = originalHTML;
      return;
    }

  } catch (err) {
    console.error('Google Auth Error:', err);

    let msg = 'حدث خطأ أثناء الاتصال بـ Google';
    if (err.code === 'auth/popup-closed-by-user') msg = 'تم إغلاق نافذة Google قبل إكمال العملية';
    else if (err.code === 'auth/popup-blocked') msg = 'المتصفح منع فتح نافذة Google';
    else if (err.code === 'auth/cancelled-popup-request') msg = 'تم إلغاء الطلب';
    else if (err.code === 'auth/network-request-failed') msg = 'تعذّر الاتصال — تحقق من الإنترنت';
    else if (err.code === 'auth/unauthorized-domain') msg = '⛔ هذا الدومين غير مصرّح به في Firebase';
    else if (err.message) msg = err.message;

    showError(msg);
    try { await signOut(auth); } catch (e) {}
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
}

// ============================================================
// 💾 حفظ بيانات Google — سريع
// ============================================================
$('googleDataSave').addEventListener('click', async () => {
  if (!googlePendingData) return;

  const errEl = $('googleModalError');
  errEl.classList.remove('show');

  const fullName = cleanInput($('gFullName').value);
  const username = cleanInput($('gUsername').value);
  const phone = cleanInput($('gPhone').value);
  const nationalId = cleanInput($('gNationalId').value);
  const birthDate = $('gBirthDate').value;
  const grade = $('gGrade').value;

  if (!fullName || fullName.length < 3) {
    errEl.textContent = 'الاسم الكامل يجب أن يكون 3 أحرف على الأقل';
    errEl.classList.add('show');
    return;
  }
  if (!username || username.length < 3) {
    errEl.textContent = 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل';
    errEl.classList.add('show');
    return;
  }
  if (!/^[a-zA-Z0-9_.\u0600-\u06FF]+$/.test(username)) {
    errEl.textContent = 'اسم المستخدم يحتوي على أحرف غير مسموحة';
    errEl.classList.add('show');
    return;
  }
  if (!phone || !/^01[0-9]{9}$/.test(phone)) {
    errEl.textContent = 'رقم الهاتف غير صحيح (01xxxxxxxxx)';
    errEl.classList.add('show');
    return;
  }
  if (nationalIdEnabled && !nationalId) {
    errEl.textContent = 'الرجاء إدخال الرقم القومي';
    errEl.classList.add('show');
    return;
  }
  if (nationalId) {
    const check = validateEgyptianNationalId(nationalId, birthDate);
    if (!check.valid) {
      errEl.textContent = check.message;
      errEl.classList.add('show');
      return;
    }
  }
  if (!birthDate) {
    errEl.textContent = 'الرجاء إدخال تاريخ الميلاد';
    errEl.classList.add('show');
    return;
  }
  if (!grade) {
    const gradeName = googlePendingRole === 'teacher' ? 'المادة الدراسية' : 'الفرقة الدراسية';
    errEl.textContent = `الرجاء اختيار ${gradeName}`;
    errEl.classList.add('show');
    return;
  }

  const gGenderEl = document.querySelector('input[name="gGender"]:checked');
  if (!gGenderEl) {
    errEl.textContent = 'الرجاء تحديد النوع (ذكر أو أنثى)';
    errEl.classList.add('show');
    return;
  }
  const gGender = gGenderEl.value;
  const gAddrErr = gAddr.validate();
  if (gAddrErr) {
    errEl.textContent = gAddrErr;
    errEl.classList.add('show');
    return;
  }
  const gAddrVal = gAddr.getValue();

  const btn = $('googleDataSave');
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الإنشاء...';

  const t0 = performance.now();

  try {
    const role = googlePendingRole;
    const collectionName = role === 'teacher' ? 'teachers' : 'users';

    // ⚡ قراءة سريعة
    let items = await fetchUsersFast(collectionName, true);

    if (items.find(u => (u.username || '').toLowerCase() === username.toLowerCase())) {
      throw new Error('اسم المستخدم موجود بالفعل');
    }
    if (items.find(u => (u.phone || '') === phone)) {
      throw new Error('رقم الهاتف مسجّل بالفعل');
    }
    if (items.find(u => (u.email || '').toLowerCase() === googlePendingData.email.toLowerCase())) {
      throw new Error('البريد الإلكتروني مسجّل بالفعل');
    }
    if (nationalId && items.find(u => (u.nationalId || '') === nationalId)) {
      throw new Error('الرقم القومي مسجّل بالفعل');
    }

    const approvalOn = await isApprovalOn();
    if (!approvalOn) await gAddr.commit();

    const now = new Date().toISOString();
    const prefix = role === 'teacher' ? 'TCH-' : 'USR-';
    const newUser = {
      id: (role === 'teacher' ? 'teacher_' : 'user_') + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      fullName, username,
      passwordEncrypted: encryptPassword('google_' + googlePendingData.uid),
      code: prefix + Date.now().toString().slice(-6),
      nationalId: nationalId || '',
      birthDate: birthDate || '',
      phone,
      email: googlePendingData.email,
      grade,
      gender: gGender,
      ...gAddrVal,
      googleAuth: true,
      googleUid: googlePendingData.uid,
      avatarUrl: googlePendingData.photoURL || '',
      isDisabled: false,
      disableUntil: null,
      disableReason: '',
      lastSeen: now,
      createdAt: now,
      updatedAt: now
    };

    if (approvalOn) {
      newUser.lastSeen = null;
      await submitSignupRequest(role, newUser);
      $('googleDataModal').classList.remove('show');
      googlePendingData = null;
      try { await signOut(auth); } catch (e) {}
      $('termsCheck').checked = false;
      showSuccess(PENDING_REGISTER_MSG, 8000);
      return;
    }

    items.push(newUser);
    setUsersToMemory(collectionName, items);

    const allRef = doc(db, collectionName, 'all');
    const snapCheck = await withTimeout(getDoc(allRef), 8000);

    if (snapCheck.exists()) {
      await withTimeout(updateDoc(allRef, {
        items: arrayUnion(newUser),
        updatedAt: serverTimestamp()
      }), 10000, 'تأخّر الاتصال أثناء حفظ الحساب');
    } else {
      await withTimeout(setDoc(allRef, {
        items: [newUser],
        updatedAt: serverTimestamp()
      }), 10000, 'تأخّر الاتصال أثناء حفظ الحساب');
    }
    // staged split: keep this user's shard in step with the array (nothing reads it yet)
    mirrorUserShard(db, collectionName, items, username).catch(() => {});
    mirrorUserPublicByName(db, items, username).catch(() => {});

    $('googleDataModal').classList.remove('show');

    saveSession(newUser, role, username);

    // 🚻 النوع كمان في users/profiles — نفس المستند اللي بوابة «أكمل بياناتك» بتقرأ منه
    try {
      if (newUser.gender) {
        await setDoc(doc(db, 'users', 'profiles'), { map: { [newUser.id]: { gender: newUser.gender, t: new Date().toISOString() } } }, { merge: true });
      }
    } catch (e) { console.warn('profile gender write skipped:', e && e.message); }

    const elapsed = Math.round(performance.now() - t0);
    console.log(`⚡ Google Register took ${elapsed}ms`);

    showSuccess('تم إنشاء حسابك بنجاح! جاري التوجيه...');
    goHomeAfterPush(newUser, role, 500);

  } catch (err) {
    console.error(err);
    errEl.textContent = err.message || 'حدث خطأ، حاول مرة أخرى';
    errEl.classList.add('show');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
});

// إلغاء Google Modal
$('googleDataCancel').addEventListener('click', async () => {
  $('googleDataModal').classList.remove('show');
  googlePendingData = null;
  try { await signOut(auth); } catch (e) {}
});

$('googleDataModal').addEventListener('click', async (e) => {
  if (e.target === $('googleDataModal')) {
    $('googleDataModal').classList.remove('show');
    googlePendingData = null;
    try { await signOut(auth); } catch (er) {}
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if ($('confirmModal').classList.contains('show')) closeConfirm(false);
    if ($('googleDataModal').classList.contains('show')) {
      $('googleDataModal').classList.remove('show');
      googlePendingData = null;
    }
  }
});

// ============================================================
// 💾 حفظ الجلسة (كانت موجودة تحت، نقلناها للأعلى)
// ============================================================
// 🚫 رسالة بعد الخروج الإجباري بسبب التعطيل
try {
  if (sessionStorage.getItem('meezan_logout_reason') === 'disabled') {
    sessionStorage.removeItem('meezan_logout_reason');
    setTimeout(() => showError('تم تعطيل حسابك من قبل الإدارة وتم تسجيل خروجك. يمكنك تسجيل الدخول من جديد بعد انتهاء التعطيل.'), 400);
  }
} catch (e) {}

function __applyRememberMe() {
  try {
    var on = !!(document.getElementById('rememberMe') && document.getElementById('rememberMe').checked);
    var d = {};
    for (var i = 0; i < sessionStorage.length; i++) { var k = sessionStorage.key(i); d[k] = sessionStorage.getItem(k); }
    localStorage.removeItem('meezan_persist'); // مفتاح قديم لم يقرأه أي مكان
    sessionStorage.setItem('meezan_remember', on ? '1' : '0');
    if (!on) { localStorage.removeItem('meezan_persist_v1'); return; } // غير محدد = جلسة التاب فقط
    localStorage.setItem('meezan_persist_v1', JSON.stringify({ exp: Date.now() + 10 * 24 * 3600 * 1000, d: d }));
  } catch (e) { console.log('remember me:', e && e.message); }
}

function saveSession(user, role, username) {
  try {
    sessionStorage.setItem('meezan_logged_in', 'true');
    sessionStorage.setItem('meezan_username', username);
    sessionStorage.setItem('meezan_role', role);
    sessionStorage.setItem('meezan_user_id', user.id);
    // وقت الدخول — يُستخدم لإنهاء الجلسات القديمة عند التعطيل
    const fAt = user.forceLogoutAt ? new Date(user.forceLogoutAt).getTime() : 0;
    sessionStorage.setItem('meezan_login_at', String(Math.max(Date.now(), fAt + 1)));
    sessionStorage.setItem('meezan_user_data', JSON.stringify({
      fullName: user.fullName,
      username: user.username,
      avatarUrl: user.avatarUrl || '',
      role: role
    }));
  } catch (e) {
    console.log('saveSession error:', e.message);
  }
}

// ============================================================
// 🟢 تحديث حالة الاتصال — سريع (بدون await في المسار الحرج)
// ============================================================
// كان هذا يقرأ مصفوفة كل المستخدمين ويعيد كتابتها عند كل تسجيل دخول ليضع isOnline،
// والحقل لا يقرأه أي صفحة، وكل كتابة لـ users/all يقرأها كل طالب متصل من جديد.
// صار دالة فارغة حتى لا تتغير مواضع النداء.
async function markUserOnline(collectionName, userId) { return; }

// ============================================================
// 🧹 تنظيف الحقول
// ============================================================
['loginUsername', 'loginPassword', 'regFullName', 'regUsername', 'regPassword',
 'regConfirmPassword', 'regPhone', 'regEmail'].forEach(id => {
  const el = $(id);
  if (!el) return;
  el.addEventListener('blur', () => {
    const cleaned = cleanInput(el.value);
    if (el.value !== cleaned) el.value = cleaned;
  });
});

$('regNationalId').addEventListener('blur', (e) => {
  e.target.value = cleanInput(e.target.value).replace(/\D/g, '');
});

$('loginUsername').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); $('loginPassword').focus(); }
});
$('loginPassword').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); $('loginForm').requestSubmit(); }
});

// ============================================================
// 🔔 تسجيل الجهاز في الإشعارات الفورية بمجرد الدخول
// ============================================================
const PUSH_VAPID_KEY = 'BFglI2X03X5yqfH-9PJ8oLVUK3zsfck64a9JOdvobajpaPJxeBvaUPfdDQ_oBNrcF5cB-PZ5ThorfwrS5k8mG34';
async function setupPushForUser(userId, role) {
  try {
    if (!userId || !('Notification' in window) || !('serviceWorker' in navigator)) return;
    if (Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (e) {} }
    if (Notification.permission !== 'granted') return;
    const { getMessaging, getToken, isSupported } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging.js");
    if (!(await isSupported())) return;
    await navigator.serviceWorker.register('sw1.js');
    const reg = await navigator.serviceWorker.ready;
    const token = await getToken(getMessaging(app), { vapidKey: PUSH_VAPID_KEY, serviceWorkerRegistration: reg });
    if (!token) return;
    localStorage.setItem('meezan_fcm_token', token);
    const mu = localStorage.getItem('meezan_mute_until');
    await setDoc(doc(db, 'push_tokens', token), {
      userId, role: role || 'student', updatedAt: serverTimestamp(),
      muteUntil: mu === 'forever' ? 9999999999999 : Number(mu || 0)
    });
  } catch (e) { console.log('push setup:', e && e.message); }
}
// يوجّه للرئيسية بعد (مهلة قصيرة) + محاولة تسجيل الجهاز بحد أقصى 5 ثوانٍ
/* 🎯 بعد الدخول: ارجع للصفحة اللي كان بيحاول يفتحها، مش للرئيسية على طول */
function nextTarget(role) {
  try {
    if (role === 'parent') return 'parent.html';
    const pick = (v) => {
      if (!v) return null;
      let t = String(v).trim();
      if (/^https?:|^\/\//i.test(t)) return null;              // ممنوع أي موقع تاني
      if (t.charAt(0) === '/') t = t.slice(1);
      if (t.indexOf('..') > -1) return null;
      if (!/^[A-Za-z0-9_\-\/]+\.html(\?[^#]*)?$/.test(t)) return null;
      if (/^login\.html/i.test(t)) return null;
      return t;
    };
    const fromQuery = pick(new URLSearchParams(location.search).get('next'));
    if (fromQuery) return fromQuery;
    try {
      const u = new URL(document.referrer || '');
      if (u.origin === location.origin) {
        const fromRef = pick(u.pathname.replace(/^\//, '') + (u.search || ''));
        if (fromRef) return fromRef;
      }
    } catch (e) {}
    return 'index.html';
  } catch (e) { return role === 'parent' ? 'parent.html' : 'index.html'; }
}
window.__nextTarget = nextTarget;

function goHomeAfterPush(user, role, delay) {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  Promise.all([sleep(delay), Promise.race([setupPushForUser(user && user.id, role), sleep(5000)])])
    .then(() => window.location.replace(nextTarget(role)));
}

// ============================================================
// 🚀 PWA
// ============================================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw1.js').catch(() => {});
  });
}

// Init
updateGradeSelect();

// ⚡ اجلب المستخدمين في الخلفية ليكون الكاش جاهزاً قبل أول تسجيل دخول
setTimeout(() => {
  fetchUsersFast('users', false).catch(() => {});
  fetchUsersFast('teachers', false).catch(() => {});
}, 300);

// ============ استعادة كلمة السر: طلب + موافقة الإدارة ============
(function () {
  var RS_COL = 'password_resets';
  var WEEK = 7 * 24 * 3600 * 1000, DAY = 24 * 3600 * 1000;
  var overlay = $('rsOverlay'); if (!overlay) return;
  var cur = { docId: null, unsub: null, coll: 'users', userDocId: null, username: '' };

  function show(step) {
    overlay.querySelectorAll('.rs-step').forEach(function (s) { s.classList.toggle('on', s.dataset.rs === step); });
  }
  function openPanel() { overlay.classList.add('open'); overlay.setAttribute('aria-hidden', 'false'); }
  function closePanel() { overlay.classList.remove('open'); overlay.setAttribute('aria-hidden', 'true'); if (cur.unsub) { cur.unsub(); cur.unsub = null; } }
  function fmt(ms) {
    try { return new Date(ms).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return ''; }
  }

  $('rsClose').addEventListener('click', closePanel);
  $('rsDone').addEventListener('click', closePanel);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closePanel(); });

  document.querySelectorAll('.forgot-wrapper a[href^="daam.html"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); e.stopImmediatePropagation();
      $('rsMsgAsk').textContent = '';
      $('rsUsername').value = ($('loginUsername') && $('loginUsername').value) || '';
      $('rsPhone').value = '';
      show('ask'); openPanel();
    }, true);
  });

  function collFor(role) { return role === 'teacher' ? 'teachers' : 'users'; }

  function findUser(username, coll) {
    return fetchUsersFast(coll, true).then(function (items) {
      return (items || []).find(function (u) { return String(u.username || '').toLowerCase() === username; }) || null;
    });
  }

  function findOpen(username) {
    return getDocs(query(collection(db, RS_COL), where('username', '==', username))).then(function (snap) {
      var now = Date.now(), open = null;
      snap.forEach(function (d) {
        var v = d.data() || {};
        if (v.status !== 'pending' && v.status !== 'approved') return;
        var created = v.createdAt && v.createdAt.toMillis ? v.createdAt.toMillis() : (v.createdMs || 0);
        if (v.status === 'pending' && now - created > WEEK) return;
        if (!open) open = { id: d.id, data: v };
      });
      return open;
    });
  }

  function watch(docId) {
    if (cur.unsub) { cur.unsub(); cur.unsub = null; }
    cur.docId = docId;
    cur.unsub = onSnapshot(doc(db, RS_COL, docId), function (snap) {
      if (snap.exists()) render(snap.data() || {});
    }, function (err) { console.warn('reset watch', err); });
  }

  function statusBad(msg) {
    $('rsStatusLine').className = 'rs-status bad';
    $('rsStatusLine').textContent = msg;
    $('rsMeta').textContent = '';
    $('rsCancel').style.display = 'none';
    $('rsAgain').style.display = '';
    show('wait');
  }
  function statusExpired() {
    $('rsStatusLine').className = 'rs-status';
    $('rsStatusLine').textContent = 'الطلب خلصت مدته (7 أيام) ومحدش رد. اطلب تاني.';
    $('rsMeta').textContent = '';
    $('rsCancel').style.display = 'none';
    $('rsAgain').style.display = '';
    show('wait');
  }

  function render(v) {
    var now = Date.now();
    var created = v.createdAt && v.createdAt.toMillis ? v.createdAt.toMillis() : (v.createdMs || now);
    if (v.status === 'approved') {
      var appr = v.approvedAt && v.approvedAt.toMillis ? v.approvedAt.toMillis() : now;
      if (now - appr > DAY) { statusExpired(); return; }
      $('rsMsgSet').textContent = '';
      show('setpw'); return;
    }
    if (v.status === 'pending') {
      if (now - created > WEEK) { statusExpired(); return; }
      $('rsStatusLine').className = 'rs-status';
      $('rsStatusLine').textContent = 'طلبك مستني موافقة الإدارة';
      $('rsMeta').textContent = 'اتسجل ' + fmt(created) + ' — لو محدش رد، الطلب بيتلغي لوحده بعد 7 أيام وتقدر تطلب تاني.';
      $('rsCancel').style.display = ''; $('rsAgain').style.display = 'none';
      show('wait'); return;
    }
    if (v.status === 'rejected') return statusBad('الإدارة رفضت الطلب. اتأكد من اسم المستخدم ورقم الهاتف وجرب تاني.');
    if (v.status === 'cancelled') return statusBad('الطلب اتلغى. تقدر تبعت طلب جديد.');
    if (v.status === 'used') {
      $('rsStatusLine').className = 'rs-status ok';
      $('rsStatusLine').textContent = 'كلمة السر اتغيرت بالفعل. تقدر تدخل بيها.';
      $('rsMeta').textContent = '';
      $('rsCancel').style.display = 'none'; $('rsAgain').style.display = 'none';
      show('wait');
    }
  }

  function sendRequest() {
    var username = cleanInput($('rsUsername').value).toLowerCase();
    var phone = cleanInput($('rsPhone').value).replace(/\D/g, '');
    var msg = $('rsMsgAsk');
    msg.className = 'field-msg';
    if (username.length < 3) { msg.textContent = 'اكتب اسم المستخدم'; return; }
    if (!/^01\d{9}$/.test(phone)) { msg.textContent = 'رقم الهاتف لازم 11 رقم ويبدأ بـ 01'; return; }
    msg.textContent = 'بنبعت الطلب...';
    var coll = collFor(currentLoginRole);
    findUser(username, coll).then(function (user) {
      if (!user) throw new Error('مفيش حساب بالاسم ده');
      return findOpen(username).then(function (existing) {
        if (existing) {
          cur.coll = coll; cur.userDocId = user.id; cur.username = username;
          watch(existing.id);
          return null;
        }
        var id = 'pr_' + username + '_' + Date.now().toString(36);
        var token = (crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
        try { localStorage.setItem('mz_reset_' + id, token); } catch (e) {}
        cur.coll = coll; cur.userDocId = user.id; cur.username = username;
        return setDoc(doc(db, RS_COL, id), {
          username: username,
          collection: coll,
          phone: phone,
          userDocId: user.id,
          status: 'pending',
          token: token,
          createdAt: serverTimestamp(),
          createdMs: Date.now()
        }).then(function () { watch(id); });
      });
    }).then(function () { msg.textContent = ''; }).catch(function (err) {
      console.error(err);
      msg.textContent = err && err.message === 'مفيش حساب بالاسم ده'
        ? 'مفيش حساب باسم المستخدم ده'
        : 'مش قادرين نبعت الطلب دلوقتي. جرب تاني أو كلم الدعم.';
    });
  }

  function savePassword() {
    var p1 = $('rsNewPw').value, p2 = $('rsNewPw2').value, msg = $('rsMsgSet');
    msg.className = 'field-msg';
    if (p1.length < 6) { msg.textContent = 'كلمة السر 6 حروف على الأقل'; return; }
    if (p1 !== p2) { msg.textContent = 'كلمتين السر مش زي بعض'; return; }
    var token = null;
    try { token = localStorage.getItem('mz_reset_' + cur.docId); } catch (e) {}
    if (!token) { msg.textContent = 'الطلب مش من الجهاز ده. اطلب من جديد من هنا.'; return; }
    msg.textContent = 'بنحفظ...';
    getDoc(doc(db, RS_COL, cur.docId)).then(function (snap) {
      var v = snap.exists() ? (snap.data() || {}) : {};
      if (v.status !== 'approved') throw new Error('not approved');
      if (v.token !== token) throw new Error('token mismatch');
      var coll = cur.coll || v.collection || 'users';
      var uname = cur.username || v.username;
      return getDoc(doc(db, coll, 'all')).then(function (allSnap) {
        var items = allSnap.exists() ? (allSnap.data().items || []) : [];
        var idx = items.findIndex(function (u) { return String(u && u.username || '').toLowerCase() === String(uname).toLowerCase(); });
        if (idx < 0) throw new Error('user not in all');
        items[idx] = Object.assign({}, items[idx], {
          passwordEncrypted: encryptPassword(p1),
          passwordResetAt: new Date().toISOString(),
          passwordResetBy: 'self-request'
        });
        return setDoc(doc(db, coll, 'all'), { items: items, updatedAt: serverTimestamp() })
          .then(function () { return mirrorUserShard(db, coll, items, uname).catch(function () {}); })
          .then(function () { return mirrorUserPublicByName(db, items, uname).catch(function () {}); })
          .then(function () { return setDoc(doc(db, 'user_lookup', String(uname).toLowerCase()), items[idx]).catch(function () {}); });
      }).then(function () {
        return updateDoc(doc(db, RS_COL, cur.docId), { status: 'used', usedAt: serverTimestamp() });
      });
    }).then(function () {
      $('rsNewPw').value = ''; $('rsNewPw2').value = ''; msg.textContent = '';
      show('done');
      try { localStorage.removeItem('mz_reset_' + cur.docId); } catch (e) {}
    }).catch(function (err) {
      console.error(err);
      msg.textContent = err && err.message === 'token mismatch'
        ? 'الطلب ده اتعمل من جهاز تاني. اطلب من جديد.'
        : 'مش قادرين نحفظ كلمة السر دلوقتي. جرب تاني.';
    });
  }

  $('rsSend').addEventListener('click', sendRequest);
  $('rsSave').addEventListener('click', savePassword);
  $('rsCancel').addEventListener('click', function () {
    if (!cur.docId) return;
    updateDoc(doc(db, RS_COL, cur.docId), { status: 'cancelled', cancelledAt: serverTimestamp() }).catch(function () {});
  });
  $('rsAgain').addEventListener('click', function () {
    $('rsMsgAsk').textContent = '';
    show('ask');
  });
})();

