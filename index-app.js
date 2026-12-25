
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { mirrorUserShard } from './users-shards.js';
import { mirrorUserPublic } from './user_public.js';
import {
  getFirestore, doc, collection, onSnapshot, setDoc, getDoc, getDocFromServer, deleteDoc, updateDoc, FieldPath, serverTimestamp, query, where, orderBy, limit, getDocs
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
let __msgMod = null;
const loadMessaging = () => __msgMod || (__msgMod = import("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging.js"));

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
const normGender = (v) => { const t = String(v || '').trim().toLowerCase(); return /^(male|m|ذكر)$/.test(t) ? 'male' : /^(female|f|أنثى|انثى)$/.test(t) ? 'female' : ''; };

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
  .adw-tag{display:none;position:absolute;left:30px;top:50%;transform:translateY(-50%);font-size:10px;font-weight:800;padding:2px 7px;border-radius:20px;background:rgba(230,126,34,.15);color:var(--warning,#E67E22);pointer-events:none}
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
  [data-theme="dark"] .adw-btn.pri{color:#0F1B16}
  .adw-btn.ghost{background:var(--bg-input,#F8FBF9);color:var(--text-main,#0B3D2E);border:1.5px solid var(--border,#E0E5E1)}
  .adw-btn.dng{background:var(--error,#C0392B);color:#fff}
  .adw-btn.sm{padding:6px 10px;font-size:12px;border-radius:9px}
  .adw-btn:disabled{opacity:.6;cursor:not-allowed}
  .adw-gender{display:flex;gap:10px;margin:0 0 12px}
  .adw-gopt{flex:1;cursor:pointer}
  .adw-gopt input{position:absolute;opacity:0;pointer-events:none}
  .adw-gopt span{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;border:1.5px solid var(--border,#E0E5E1);border-radius:12px;background:var(--bg-input,#F8FBF9);color:var(--text-main,#0B3D2E);font-weight:800;font-size:14px;transition:.2s}
  .adw-gopt input:checked + span{border-color:var(--accent,#C9A961);background:var(--accent,#C9A961);color:#fff}
  [data-theme="dark"] .adw-gopt input:checked + span{color:#0F1B16}
  .adw-sec-t{font-size:13px;font-weight:800;margin:6px 0 8px;display:flex;align-items:center;gap:6px}

  .adw-actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
  .adw-actions .adw-btn.pri{flex:1}
  /* مدير العناوين */
  .adm-tabs{display:flex;gap:6px;margin:10px 0;flex-wrap:wrap}
  .adm-tab{flex:1;min-width:90px;padding:9px 10px;border-radius:10px;border:1.5px solid var(--border,#E0E5E1);background:var(--bg-input,#F8FBF9);color:var(--text-main,#0B3D2E);font-family:inherit;font-weight:800;font-size:12.5px;cursor:pointer}
  .adm-tab.active{background:var(--primary,#0B3D2E);color:#fff;border-color:var(--primary,#0B3D2E)}
  [data-theme="dark"] .adm-tab.active{color:#0F1B16}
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
    get value() { return __cleanName(input.value); },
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
// 🖼️ صور الحسابات المخزّنة في عدة مستندات Firestore (fsav:...)
// ============================================================
const __avCache = new Map();
function __avLoad(ptr) {
  if (__avCache.has(ptr)) return __avCache.get(ptr);
  const [, col, uid, ver, n] = ptr.split(':');
  const p = Promise.all(Array.from({ length: parseInt(n, 10) || 1 }, (_, i) =>
    getDoc(doc(db, col, `avatar_${uid}_${ver}_${i}`)).then(s => (s.exists() ? s.data().data : ''))
  )).then(parts => parts.join('')).catch(() => '');
  __avCache.set(ptr, p);
  return p;
}
function __avFix(img) {
  const src = img.getAttribute('src') || '';
  if (!src.startsWith('fsav:') || img.__avBusy === src) return;
  img.__avBusy = src;
  img.removeAttribute('onerror');
  img.removeAttribute('src');
  __avLoad(src).then(d => { if (d) img.src = d; else if (img.parentNode) img.parentNode.innerHTML = '<i class="fas fa-user"></i>'; });
}
new MutationObserver((muts) => {
  for (const m of muts) {
    if (m.type === 'attributes') { if (m.target.tagName === 'IMG') __avFix(m.target); continue; }
    m.addedNodes.forEach(n => {
      if (n.nodeType !== 1) return;
      if (n.tagName === 'IMG') __avFix(n);
      else n.querySelectorAll && n.querySelectorAll('img[src^="fsav:"]').forEach(__avFix);
    });
  }
}).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });


// ============================================================
// 🔒 الحماية — طرد لو ما مسجل
// ============================================================
function __sessOff() { return sessionStorage.getItem('meezan_logged_in') !== 'true'; }
if (__sessOff()) {
  document.documentElement.style.display = 'none';
  window.location.replace('login.html');
}

history.pushState(null, '', location.href);
window.addEventListener('popstate', () => {
  if (sessionStorage.getItem('meezan_logged_in') === 'true') {
    history.pushState(null, '', location.href);
  } else {
    window.location.replace('login.html');
  }
});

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
// 📅 حقوق النشر
// ============================================================
function buildCopyright(data) {
  const year = new Date().getFullYear();
  const nameAr = data.siteNameAr || 'ميزان';
  const nameEn = data.siteNameEn || 'MEEZAN';
  if (data.copyright) {
    return data.copyright
      .replace(/©\s*\d{4}/g, `© ${year}`)
      .replace(/\b20\d{2}\b/g, year);
  }
  return `<strong>${nameAr} | ${nameEn}</strong> © ${year}`;
}

// ============================================================
// 💬 Toast خفيف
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
    warning: 'fa-exclamation-triangle'
  };
  icon.className = `fas ${icons[type] || icons.success}`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ============================================================
// 🔔 نافذة تأكيد مخصصة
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
      cancelText = 'إلغاء',
      okClass = ''
    } = options;

    const modal = $('confirmModal');
    const iconEl = $('confirmIcon');
    const titleEl = $('confirmTitle');
    const msgEl = $('confirmMessage');
    const okBtn = $('confirmOk');
    const cancelBtn = $('confirmCancel');

    iconEl.className = 'confirm-icon';
    if (iconType === 'danger') iconEl.classList.add('danger');
    if (iconType === 'success') iconEl.classList.add('success');
    if (iconType === 'warning') iconEl.classList.add('warning');
    iconEl.innerHTML = `<i class="fas ${icon}"></i>`;

    titleEl.textContent = title;
    msgEl.innerHTML = message;

    okBtn.className = 'btn btn-confirm';
    if (okClass === 'danger') okBtn.classList.add('danger');
    okBtn.innerHTML = `<i class="fas fa-check"></i> <span>${okText}</span>`;
    cancelBtn.innerHTML = `<i class="fas fa-times"></i> <span>${cancelText}</span>`;

    confirmResolve = resolve;
    modal.classList.add('show');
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

// ============================================================
// 📝 نافذة إدخال مخصصة
// ============================================================
let promptResolve = null;

function showPrompt(options = {}) {
  return new Promise((resolve) => {
    const {
      title = 'إدخال',
      message = '',
      placeholder = 'اكتب هنا...',
      icon = 'fa-keyboard',
      inputType = 'text',
      okText = 'تأكيد',
      cancelText = 'إلغاء'
    } = options;

    const modal = $('promptModal');
    const titleEl = $('promptTitle');
    const msgEl = $('promptMessage');
    const inputEl = $('promptInput');
    const okBtn = $('promptOk');
    const cancelBtn = $('promptCancel');
    const iconEl = $('promptIcon');

    iconEl.innerHTML = `<i class="fas ${icon}"></i>`;
    titleEl.textContent = title;
    msgEl.textContent = message;
    inputEl.type = inputType;
    inputEl.value = '';
    inputEl.placeholder = placeholder;

    okBtn.innerHTML = `<i class="fas fa-check"></i> <span>${okText}</span>`;
    cancelBtn.innerHTML = `<i class="fas fa-times"></i> <span>${cancelText}</span>`;

    promptResolve = resolve;
    modal.classList.add('show');

    setTimeout(() => inputEl.focus(), 150);
  });
}

function closePrompt(result) {
  $('promptModal').classList.remove('show');
  if (promptResolve) {
    promptResolve(result);
    promptResolve = null;
  }
}

$('promptOk').addEventListener('click', () => {
  const val = cleanInput($('promptInput').value);
  closePrompt(val || null);
});

$('promptCancel').addEventListener('click', () => closePrompt(null));
$('promptModal').addEventListener('click', (e) => {
  if (e.target === $('promptModal')) closePrompt(null);
});

$('promptInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('promptOk').click();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if ($('confirmModal').classList.contains('show')) closeConfirm(false);
    if ($('promptModal').classList.contains('show')) closePrompt(null);
  }
});

// ============================================================
// 🌙 الوضع الليلي / النهاري
// ============================================================
const savedTheme = localStorage.getItem('meezan_theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);
updateDrawerTheme(savedTheme);

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('meezan_theme', next);
  updateThemeIcon(next);
  updateDrawerTheme(next);
}

$('themeToggle').addEventListener('click', toggleTheme);
$('drawerThemeBtn')?.addEventListener('click', toggleTheme);
$('cThemeBtn')?.addEventListener('click', toggleTheme);

function updateThemeIcon(theme) {
  $('themeIcon').className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  const ci = $('cThemeIcon'), cb = $('cThemeBtn');
  if (ci) ci.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  if (cb) { cb.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
            cb.setAttribute('aria-label', theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'); }
}

function updateDrawerTheme(theme) {
  const icon = $('drawerThemeIcon');
  const text = $('drawerThemeText');
  if (!icon || !text) return;
  if (theme === 'dark') {
    icon.className = 'fas fa-sun';
    text.textContent = 'الوضع النهاري';
  } else {
    icon.className = 'fas fa-moon';
    text.textContent = 'الوضع الليلي';
  }
}

// ============================================================
// 📦 الكاش المحلي (localStorage) — لعرض فوري للاسم والأزرار
// ============================================================
const CACHE_KEYS = {
  settings: 'meezan_home_settings_cache',
  user:     'meezan_home_user_cache',
  buttons:  'meezan_home_buttons_cache'
};

function loadCache(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function saveCache(key, data) {
  if (__sessOff()) return; // لا نحفظ أي بيانات حساب بعد الخروج
  try {
    localStorage.setItem(key, JSON.stringify({ ...data, _cachedAt: Date.now() }));
  } catch (e) {}
}

// ============================================================
// 📊 حالة الصفحة
// ============================================================
let currentSettings = null;
let currentUser = null;
let currentRole = 'student';
let currentUserId = null;
let blockTriggered = false;

const MAX_GRID_BUTTONS = 6;
const MAX_DRAWER_BUTTONS = 6;
let allCurrentButtons = [];
let gridExpanded = false;
let drawerExpanded = false;

// ============================================================
// 🎨 تطبيق الإعدادات
// ============================================================
function applySettings(data) {
  if (!data) return;
  // Use the compressed copy only for the unchanged built-in logo.
  if (data.logoUrl === 'https://i.ibb.co/ymXPqr46/file-00000000af0c820aa687a3c3181a6a24.png') data = { ...data, logoUrl: new URL('meezan-logo.v1.webp', location.href).href };

  if (data.logoUrl) {
    const logo = $('topbarLogo');
    if (logo.src !== data.logoUrl) logo.src = data.logoUrl;
    const drawerLogo = $('drawerLogo');
    if (drawerLogo && drawerLogo.src !== data.logoUrl) drawerLogo.src = data.logoUrl;
    const iconLink = document.querySelector('link[rel="icon"]');
    if (iconLink && iconLink.href !== data.logoUrl) iconLink.href = data.logoUrl;
  }

  if (data.siteNameAr) {
    $('topbarNameAr').textContent = data.siteNameAr;
    $('drawerNameAr').textContent = data.siteNameAr;
  }
  if (data.siteNameEn) {
    $('topbarNameEn').textContent = data.siteNameEn;
    $('drawerNameEn').textContent = data.siteNameEn;
  }
  if (data.tagline) {
    $('drawerSubtitle').textContent = data.tagline;
  }

  const nameAr = data.siteNameAr || 'ميزان';
  const nameEn = data.siteNameEn || 'MEEZAN';
  const newTitle = `${nameAr} | ${nameEn} - الرئيسية`;
  if (document.title !== newTitle) document.title = newTitle;

  $('footerCopyright').innerHTML = buildCopyright(data);

  applyColors(data);
}

function applyColors(data) {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  const rootStyle = document.documentElement.style;
  const ok = (c) => /^#[0-9A-Fa-f]{6}$/.test(c || '');
  let p = null, a = null;

  if (currentTheme === 'light' && data.lightColorsEnabled === true) {
    if (ok(data.lightPrimary)) p = data.lightPrimary;
    if (ok(data.lightAccent)) a = data.lightAccent;
  } else if (currentTheme === 'dark' && data.darkColorsEnabled === true) {
    if (ok(data.darkPrimary)) p = data.darkPrimary;
    if (ok(data.darkAccent)) a = data.darkAccent;
  }

  // لا نلمس الـ style إلا لو القيمة تغيّرت فعلاً
  if (p) { if (rootStyle.getPropertyValue('--primary').trim() !== p) rootStyle.setProperty('--primary', p); }
  else if (rootStyle.getPropertyValue('--primary')) rootStyle.removeProperty('--primary');

  if (a) { if (rootStyle.getPropertyValue('--accent').trim() !== a) rootStyle.setProperty('--accent', a); }
  else if (rootStyle.getPropertyValue('--accent')) rootStyle.removeProperty('--accent');
}

// ============================================================
// 👤 تطبيق بيانات المستخدم (فوري من الكاش أو من Firestore)
// ============================================================
function applyUser(user, role) {
  if (!user) return;
  currentUser = user;
  currentRole = role || 'student';
  currentUserId = user.id;
  try { window.__cHomeUser && window.__cHomeUser(user); } catch (e) {}

  renderUserInfo(user);
}

// ============================================================
// 🎨 عرض معلومات المستخدم
// ============================================================
function renderUserInfo(user) {
  const fullName = user.fullName || user.username || 'مستخدم';
  $('welcomeUserName').textContent = fullName;

  const isTeacher = currentRole === 'teacher';
  $('roleText').textContent = isTeacher ? 'حساب معلم' : 'حساب طالب';

  $('welcomeIcon').innerHTML = isTeacher
    ? '<i class="fas fa-chalkboard-user"></i>'
    : '<i class="fas fa-user-graduate"></i>';

  const roleBadgeIcon = $('roleBadge').querySelector('i');
  if (roleBadgeIcon) {
    roleBadgeIcon.className = isTeacher ? 'fas fa-chalkboard-user' : 'fas fa-user-graduate';
  }

  if (user.grade) {
    $('gradeText').textContent = user.grade;
  } else {
    $('gradeText').textContent = 'غير محدد';
  }

  $('sectionTitle').textContent = isTeacher
    ? 'الخدمات والأدوات (معلم)'
    : 'الأقسام والخدمات (طالب)';

  updateUserAvatar(user);

  $('drawerUserName').textContent = fullName;
  $('drawerUserRole').innerHTML = isTeacher
    ? '<i class="fas fa-chalkboard-user"></i><span>حساب معلم</span>'
    : '<i class="fas fa-user-graduate"></i><span>حساب طالب</span>';

  const drawerAvatar = $('drawerUserAvatar');
  if (user.avatarUrl) {
    drawerAvatar.innerHTML = `<img src="${user.avatarUrl}" alt="${fullName}" onerror="this.parentNode.innerHTML='<i class=\\'fas fa-user\\'></i>'">`;
  } else {
    const firstChar = (fullName || '؟').charAt(0).toUpperCase();
    drawerAvatar.innerHTML = `<span>${firstChar}</span>`;
  }
}

function updateUserAvatar(user) {
  const avatarBtn = $('userAvatarBtn');

  if (user.avatarUrl) {
    avatarBtn.classList.add('has-photo');
    avatarBtn.innerHTML = `<img src="${user.avatarUrl}" alt="${user.fullName || ''}" onerror="this.parentNode.innerHTML='<i class=\\'fas fa-user\\'></i>'; this.parentNode.classList.remove('has-photo');">`;
  } else {
    avatarBtn.classList.remove('has-photo');
    const fullName = user.fullName || user.username || 'مستخدم';
    const firstChar = (fullName || '؟').charAt(0).toUpperCase();
    avatarBtn.innerHTML = `<span style="font-weight:900; font-size:16px;">${firstChar}</span>`;
  }
}

// ============================================================
// 🎨 عرض الأزرار في الشبكة الرئيسية
// ============================================================
function renderGridButtons() {
  const grid = $('buttonsGrid');
  const loading = $('loadingGrid');
  const empty = $('emptyState');

  loading.style.display = 'none';

  const total = allCurrentButtons.length;
  $('sectionCount').textContent = total;
  window.__mzButtons = allCurrentButtons; window.dispatchEvent(new Event('mz:buttons'));

  if (total === 0) {
    grid.style.display = 'none';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  grid.style.display = 'grid';
  grid.innerHTML = '';

  const limit = gridExpanded ? total : MAX_GRID_BUTTONS;
  const toShow = allCurrentButtons.slice(0, limit);
  const remaining = total - MAX_GRID_BUTTONS;

  toShow.forEach(btn => {
    grid.appendChild(createButtonElement(btn));
  });

  if (remaining > 0) {
    const showMoreBtn = document.createElement('button');
    showMoreBtn.type = 'button';
    showMoreBtn.className = 'btn-show-more' + (gridExpanded ? ' expanded' : '');

    if (gridExpanded) {
      showMoreBtn.innerHTML = `<i class="fas fa-chevron-up"></i> عرض أقل`;
    } else {
      showMoreBtn.innerHTML = `<i class="fas fa-chevron-down"></i> عرض المزيد (${remaining})`;
    }

    showMoreBtn.addEventListener('click', () => {
      gridExpanded = !gridExpanded;
      renderGridButtons();
    });

    grid.appendChild(showMoreBtn);
  }
}

// ============================================================
// 📱 عرض الأزرار في قائمة الطعام
// ============================================================
function renderDrawerButtons() {
  const drawerButtons = $('drawerButtons');
  if (!drawerButtons) return;

  drawerButtons.innerHTML = '';
  const total = allCurrentButtons.length;
  $('drawerCount').textContent = total;

  if (total === 0) {
    drawerButtons.innerHTML = `
      <div class="drawer-empty">
        <i class="fas fa-inbox"></i>
        <span>لا توجد أزرار</span>
      </div>
    `;
    return;
  }

  const limit = drawerExpanded ? total : MAX_DRAWER_BUTTONS;
  const toShow = allCurrentButtons.slice(0, limit);
  const remaining = total - MAX_DRAWER_BUTTONS;

  toShow.forEach(btn => {
    const isExternal = btn.url && /^https?:\/\//i.test(btn.url);
    const el = document.createElement('a');
    el.className = 'drawer-btn' + (isExternal ? ' external' : '');
    el.href = btn.url || 'javascript:void(0)';
    if (isExternal) {
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
    }
    if (!btn.url) {
      el.addEventListener('click', (e) => e.preventDefault());
    }

    const iconWrap = document.createElement('span');
    iconWrap.className = 'drawer-btn-icon';
    const icon = btn.icon || { type: 'fontawesome', value: 'fa-circle' };
    if (icon.type === 'url' || icon.type === 'upload') {
      iconWrap.innerHTML = `<img src="${icon.value}" alt="${btn.label}" loading="lazy" onerror="this.parentNode.innerHTML='<i class=\\'fas fa-circle\\'></i>'">`;
    } else {
      iconWrap.innerHTML = `<i class="fas ${icon.value}"></i>`;
    }

    const label = document.createElement('span');
    label.className = 'drawer-btn-label';
    label.textContent = btn.label;

    el.appendChild(iconWrap);
    el.appendChild(label);
    drawerButtons.appendChild(el);
  });

  if (remaining > 0) {
    const showMoreBtn = document.createElement('button');
    showMoreBtn.type = 'button';
    showMoreBtn.className = 'drawer-show-more' + (drawerExpanded ? ' expanded' : '');

    if (drawerExpanded) {
      showMoreBtn.innerHTML = `<i class="fas fa-chevron-up"></i> عرض أقل`;
    } else {
      showMoreBtn.innerHTML = `<i class="fas fa-chevron-down"></i> عرض المزيد (${remaining})`;
    }

    showMoreBtn.addEventListener('click', () => {
      drawerExpanded = !drawerExpanded;
      renderDrawerButtons();
    });

    drawerButtons.appendChild(showMoreBtn);
  }
}

// ============================================================
// 🎨 إنشاء عنصر زر
// ============================================================
function createButtonElement(btn) {
  const isExternal = btn.url && /^https?:\/\//i.test(btn.url);
  const el = document.createElement('a');
  el.className = 'action-btn' + (isExternal ? ' external' : '');

  if (btn.url) {
    el.href = btn.url;
    if (isExternal) {
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
    }
  } else {
    el.href = 'javascript:void(0)';
    el.style.cursor = 'default';
    el.addEventListener('click', (e) => e.preventDefault());
  }

  const iconWrap = document.createElement('div');
  iconWrap.className = 'action-btn-icon';

  const icon = btn.icon || {};
  const iconType = icon.type || 'fontawesome';
  const iconValue = icon.value || 'fa-circle';

  if (iconType === 'url' || iconType === 'upload') {
    const img = document.createElement('img');
    img.src = iconValue;
    img.alt = btn.label;
    img.loading = 'lazy';
    img.onerror = () => {
      iconWrap.innerHTML = '<i class="fas fa-circle"></i>';
    };
    iconWrap.appendChild(img);
  } else {
    const i = document.createElement('i');
    const faClass = iconValue.startsWith('fa-') ? iconValue : `fa-${iconValue}`;
    i.className = `fas ${faClass}`;
    iconWrap.appendChild(i);
  }

  el.appendChild(iconWrap);

  const label = document.createElement('div');
  label.className = 'action-btn-label';
  label.textContent = btn.label;
  el.appendChild(label);

  return el;
}

// ============================================================
// 🎨 تطبيق الأزرار (من الكاش أو Firestore)
// ============================================================
// 💬 زر المراسلة (rasael.html): يظهر فقط لمن له صلاحية في settings/messaging
let __rawBtns = [];
let __msgCfg = null;
try { __msgCfg = JSON.parse(localStorage.getItem('rsl_cfg') || 'null'); } catch (e) {}
const __isMsgBtn = b => !!(b && (b.gate === 'msg' || b.id === 'msgbtn')) || /(^|\/)rasael[\w\-]*(\.html)?([?#]|$)/i.test(String((b && b.url) || '').trim());
const __msgOk = () => {
  const me = sessionStorage.getItem('meezan_user_id') || '';
  const c = __msgCfg; if (!c) return false;
  const ov = c.overrides || {};
  return (me in ov) ? !!ov[me] : !!c.allowAll;
};
function applyButtons(items) {
  if (!(items || []).some(b => b && /(^|\/)schedule(\.html)?([?#]|$)/i.test(String(b.url || '')))) items = (items || []).concat([{ id: '__timetable', label: 'الجدول', url: 'schedule.html', icon: { type: 'fontawesome', value: 'fa-calendar-days' }, visible: true, order: 9999 }]);  __rawBtns = items || [];
  allCurrentButtons = (items || [])
    .filter(b => b && b.visible !== false && b.label && (!__isMsgBtn(b) || __msgOk()))
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  renderGridButtons();
  renderDrawerButtons();
  try { window.__cHomeButtons && window.__cHomeButtons(allCurrentButtons); } catch (e) {}
}
/* صلاحية المراسلة تُقرأ من السيرفر مع كل فتح — كاش الإعدادات العام (10 دقايق) مش صالح لصلاحية */
const __MSG_DOC = 'https://firestore.googleapis.com/v1/projects/qanon-c716d/databases/(default)/documents/settings/messaging?key=' + firebaseConfig.apiKey;
const __msgDec = (v) => {
  if (!v || typeof v !== 'object') return null;
  if (v.stringValue !== undefined) return v.stringValue;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.booleanValue !== undefined) return v.booleanValue;
  if (v.nullValue !== undefined) return null;
  if (v.arrayValue) return (v.arrayValue.values || []).map(__msgDec);
  if (v.mapValue) { const o = {}; const f = v.mapValue.fields || {}; Object.keys(f).forEach((k) => { o[k] = __msgDec(f[k]); }); return o; }
  return null;
};
const __msgDecFields = (f) => { const o = {}; Object.keys(f || {}).forEach((k) => { o[k] = __msgDec(f[k]); }); return o; };
function __msgApply(cfg) {
  __msgCfg = Object.assign({ allowAll: false, overrides: {} }, cfg || {});
  try { localStorage.setItem('rsl_cfg', JSON.stringify(Object.assign({}, __msgCfg, { _t: Date.now() }))); } catch (e) {}
  applyButtons(__rawBtns);
  try { window.__cHomeRefresh && window.__cHomeRefresh(); } catch (e) {}
}
/* قراءة عبر Firebase نفسه. أول فتح ممكن يسبق تسجيل الدخول المجهول فيرجع 403،
   فبنستنى الـauth وبعدين بنعيد المحاولة بدل ما نبلع الخطأ ونسيب الإعداد مش محفوظ. */
(function __msgLoad(){
  let tries = 0;
  const run = () => {
    getDocFromServer(doc(db, 'settings', 'messaging'))
      .then((s) => { __msgApply(s.exists() ? (s.data() || {}) : {}); })
      .catch(() => { tries++; if (tries < 3) setTimeout(run, 1200); });
  };
  const start = () => { setTimeout(run, 0); };
  if (window.__mzAuthReady && typeof window.__mzAuthReady.then === 'function') { window.__mzAuthReady.then(start, start); }
  else { start(); }
})();

// ============================================================
// 🚫 شاشة الحظر
// ============================================================
function showBlockScreen(type, user) {
  if (blockTriggered) return;
  blockTriggered = true;

  const overlay = $('blockOverlay');
  const icon = $('blockIcon');
  const title = $('blockTitle');
  const subtitle = $('blockSubtitle');

  if (type === 'disabled') {
    icon.className = 'fas fa-ban';
    title.textContent = 'حسابك معطّل حالياً';
    subtitle.textContent = 'تم تعطيل حسابك من قبل الإدارة.';

    if (user && user.disableUntil) {
      $('blockUntilRow').style.display = 'flex';
      $('blockUntilText').textContent = formatDateTime(user.disableUntil);
      $('blockRemainingRow').style.display = 'flex';
      $('blockRemainingText').textContent = getRemainingTime(user.disableUntil);
      startBlockTimer(user.disableUntil);
    } else {
      $('blockUntilRow').style.display = 'none';
      $('blockRemainingRow').style.display = 'none';
    }

    if (user && user.disableReason) {
      $('blockReasonRow').style.display = 'flex';
      $('blockReasonText').textContent = user.disableReason;
    } else {
      $('blockReasonRow').style.display = 'none';
    }

  } else if (type === 'deleted') {
    icon.className = 'fas fa-user-slash';
    title.textContent = 'تم حذف حسابك';
    subtitle.textContent = 'حسابك لم يعد موجوداً في المنصة.';

    $('blockUntilRow').style.display = 'none';
    $('blockRemainingRow').style.display = 'none';
    $('blockReasonRow').style.display = 'none';

    setTimeout(() => forceLogout(), 3000);
  }

  overlay.classList.add('show');
}

let blockTimerInterval = null;
function startBlockTimer(untilIso) {
  if (blockTimerInterval) clearInterval(blockTimerInterval);
  blockTimerInterval = setInterval(() => {
    const remaining = getRemainingTime(untilIso);
    $('blockRemainingText').textContent = remaining;

    if (new Date(untilIso) < new Date()) {
      clearInterval(blockTimerInterval);
      $('blockRemainingText').textContent = 'انتهى التعطيل';
    }
  }, 1000);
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

let loggingOut = false;
// 🚪 خروج فوري عند التعطيل (حتى لو انتهت مدة التعطيل لاحقاً)
function forceLogoutDisabled(kind) {
  if (loggingOut) return;
  loggingOut = true;
  try { document.documentElement.style.visibility = 'hidden'; } catch (e) {}
  if (kind !== 'forced') { try { sessionStorage.setItem('meezan_logout_reason', 'disabled'); } catch (e) {} }
  forceLogout();
}

// ============================================================
// 📍 بوابة العنوان — إجبار المستخدم غير المسجّل لعنوانه
// ============================================================
let addrGate = null;
let gateSaving = false;
function hideAddressGate() {
  if (!addrGate) return;
  try { addrGate.ov.remove(); } catch (e) {}
  addrGate = null;
  document.body.style.overflow = '';
}
function showAddressGate(user, role, needAddr, needGender) {
  if (addrGate || loggingOut) return;
  if (needAddr === undefined) needAddr = !hasFullAddress(user);
  if (needGender === undefined) needGender = !effGender(user);
  if (!needAddr && !needGender) return;
  const ov = document.createElement('div');
  ov.className = 'adw-overlay show';
  const what = needAddr && needGender ? 'النوع وعنوانك' : needGender ? 'النوع' : 'عنوانك';
  ov.innerHTML = `<div class="adw-box">
    <h2><i class="fas ${needAddr ? 'fa-location-dot' : 'fa-venus-mars'}"></i> أكمل بياناتك</h2>
    <p>لم يتم تسجيل ${what} بعد. من فضلك أكمل البيانات التالية للمتابعة.</p>
    ${needGender ? `<div class="adw-sec-t"><i class="fas fa-venus-mars"></i> النوع <b style="color:var(--error,#C0392B)">*</b></div>
    <div class="adw-gender">
      <label class="adw-gopt"><input type="radio" name="gateGender" value="male"><span><i class="fas fa-mars"></i> ذكر</span></label>
      <label class="adw-gopt"><input type="radio" name="gateGender" value="female"><span><i class="fas fa-venus"></i> أنثى</span></label>
    </div>` : ''}
    ${needAddr ? '<div class="adw-sec-t"><i class="fas fa-location-dot"></i> العنوان</div><div id="addrGateMount"></div>' : ''}
    <div class="adw-actions">
      <button class="adw-btn pri" id="addrGateSave"><i class="fas fa-check"></i> حفظ</button>
      <button class="adw-btn ghost" id="addrGateLogout"><i class="fas fa-right-from-bracket"></i> تسجيل الخروج</button>
    </div></div>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  const w = needAddr ? createAddressWidget(ov.querySelector('#addrGateMount')) : null;
  addrGate = { ov, w };
  ov.querySelector('#addrGateLogout').addEventListener('click', forceLogout);
  const btn = ov.querySelector('#addrGateSave');
  btn.addEventListener('click', async () => {
    let gender = '';
    if (needGender) {
      const g = ov.querySelector('input[name="gateGender"]:checked');
      if (!g) return showToast('الرجاء تحديد النوع (ذكر أو أنثى)', 'error');
      gender = g.value;
    }
    let v = {};
    if (needAddr) {
      const err = w.validate();
      if (err) return showToast(err, 'error');
      v = w.getValue();
    }
    // 💾 الحفظ: النوع يُحفظ في users/profiles فقط (من هذه الصفحة)، والعنوان في ملف المستخدم.
    // لا نغلق النافذة إلا بعد نجاح الكتابة فعلياً في السيرفر.
    const pr = { gender, t: new Date().toISOString() };
    gateSaving = true;
    btn.disabled = true;
    const btnHtml = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
    try {
      if (needGender) {
        await setDoc(doc(db, 'users', 'profiles'), { map: { [user.id]: pr } }, { merge: true });
        profileMap[user.id] = pr;
      }
      if (needAddr && w) {
        await w.commit();
        const col = role === 'teacher' ? 'teachers' : 'users';
        const ref = doc(db, col, 'all');
        const snap = await getDoc(ref);
        const items = snap.exists() && Array.isArray(snap.data().items) ? snap.data().items : [];
        const idx = items.findIndex(u => u.id === user.id);
        if (idx === -1) throw new Error('الحساب غير موجود');
        items[idx] = { ...items[idx], ...v, selfFillAddress: false, updatedAt: new Date().toISOString() };
        await setDoc(ref, { items, updatedAt: serverTimestamp() });
        mirrorUserShard(db, col, items, items[idx] && items[idx].username).catch(() => {});
        mirrorUserPublic(db, items, items[idx] && items[idx].id).catch(() => {});
        __lastGateUser = items[idx];
      }
    } catch (e) {
      showToast(e && e.code === 'permission-denied' ? 'ليس لديك صلاحية الحفظ' : ('تعذّر الحفظ: ' + (e && e.message || '')), 'error');
      gateSaving = false;
      btn.disabled = false;
      btn.innerHTML = btnHtml;
      hideAddressGate();
      runProfileGate(__lastGateUser || user, role);
      return;
    }
    gateSaving = false;
    hideAddressGate();
    showToast('تم حفظ البيانات ✓', 'success');
    runProfileGate(__lastGateUser || user, role);
  });
}

let __loggedOut = false;
async function forceLogout() {
  if (__loggedOut) return;
  __loggedOut = true;
  loggingOut = true;
  if (homeNotifsUnsub) { homeNotifsUnsub(); homeNotifsUnsub = null; }
  homeLatestId = null;
  hideHomeNotification();
  // 1) التقط ما نحتاجه قبل المسح
  const pushToken = (() => { try { return localStorage.getItem('meezan_fcm_token'); } catch (e) { return null; } })();
  // 2) أنهِ الجلسة فوراً وبشكل متزامن (لا انتظار): علامة الخروج + مسح الجلسة + مسح الجلسة الدائمة
  try { window.__mzLogoutStamp && window.__mzLogoutStamp(); } catch (e) {}
  try { window.__mzKillSession ? window.__mzKillSession() : sessionStorage.clear(); } catch (e) {}
  // 3) امسح بيانات الحساب المحفوظة على الجهاز (الإعدادات والثيم ومعرّف الجهاز تبقى)
  try {
    [CACHE_KEYS.user, CACHE_KEYS.buttons, 'meezan_fcm_token', 'meezan_push_sig', 'rsl_cfg', 'mz_last', 'meezan_persist_v1']
      .forEach(k => localStorage.removeItem(k));
  } catch (e) {}
  try { document.documentElement.style.visibility = 'hidden'; } catch (e) {}
  // 4) أوقف الكاميرا والمايك والموقع والمكالمات
  try { stopCameraStream(); } catch (e) {}
  try { teardownLive(null); } catch (e) {}
  try { teardownCall(null); } catch (e) {}
  try { stopLocWatch(); } catch (e) {}
  // 5) افصل جهاز الإشعارات عن الحساب (بمهلة قصيرة) ثم اخرج
  try {
    if (pushToken) await Promise.race([deleteDoc(doc(db, 'push_tokens', pushToken)).catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
  } catch (e) {}
  // 6) إلغاء تسجيل الـ Service Worker من الإشعارات القديمة غير ضروري؛ نمسح كاش الصفحات المحمية لمنع عرضها بزر الرجوع
  try { if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.filter(k => k === 'rsl-me' || /html|page|shell|meezan/i.test(k)).map(k => caches.delete(k))); } } catch (e) {}
  window.location.replace('login.html');
}

$('blockLogoutBtn').addEventListener('click', forceLogout);

// ============================================================
// 📡 مراقبة حالة المستخدم Real-time
// ============================================================
let deletedCheckRunning = false;
async function confirmDeletedFromServer(collectionName, userId, sName) {
  if (deletedCheckRunning) return;
  deletedCheckRunning = true;
  try {
    for (let i = 0; i < 2; i++) {
      if (i > 0) await new Promise(r => setTimeout(r, 4000));
      const s = await getDocFromServer(doc(db, collectionName, 'all'));
      const arr = s.exists() ? (s.data().items || []) : [];
      if (!s.exists() || arr.length === 0) return; // قراءة غير موثوقة → لا تخرج
      const found = arr.find(u => u.id === userId) ||
                    (sName ? arr.find(u => (u.username || '').toLowerCase() === sName) : null);
      if (found) return; // الحساب موجود → لا خروج
    }
    if (deletedCheckRunning) showBlockScreen('deleted', null); // مؤكد مرتين: حذف فعلي
  } catch (e) {
    // خطأ شبكة/صلاحيات: لا تخرج المستخدم
  } finally {
    // يبقى true بعد الحذف المؤكد لمنع التكرار
  }
}

// ============================================================
// 🚻 النوع محفوظ في users/profiles (مستند مستقل) + بوابة النوع/العنوان
// ============================================================
let profileMap = {}, profilesReady = false, __lastGateUser = null, __lastGateRole = null;
// النوع يُقرأ من users/profiles فقط (لا يُعتمد على u.gender القديم)
const effGender = (u) => normGender((profileMap[u && u.id] || {}).gender);
function runProfileGate(user, role) {
  if (!user || !profilesReady || gateSaving) return;
  const needAddr = !hasFullAddress(user), needGender = !effGender(user);
  if (needAddr || needGender) showAddressGate(user, role, needAddr, needGender); else hideAddressGate();
}
onSnapshot(doc(db, 'users', 'profiles'), (snap) => {
  profileMap = (snap.exists() && snap.data().map) || {};
  profilesReady = true;
  if (__lastGateUser) runProfileGate(__lastGateUser, __lastGateRole);
}, () => { profilesReady = true; if (__lastGateUser) runProfileGate(__lastGateUser, __lastGateRole); });
setTimeout(() => { if (!profilesReady) { profilesReady = true; if (__lastGateUser) runProfileGate(__lastGateUser, __lastGateRole); } }, 5000);

let userMonitoringStarted = false;
// ⚡ قراءة سريعة للمرآة الصغيرة user_public/<id>: الفرقة والاسم في ~1 كيلو بدل 1.37 ميجا،
// وبنكتب لقطة البروفايل بدري عشان صفحة النتائج تفتح بسرعة من أول زيارة.
(function fastMirrorGrade(){
  try {
    const uid = sessionStorage.getItem('meezan_user_id') || '';
    if (!uid) return;
    const get = (p) => {
      const a = String(p).split('/');
      return getDoc(doc(db, decodeURIComponent(a[0]), decodeURIComponent(a[1])))
        .then(s => {
          if (!s.exists()) return null;
          const d = s.data() || {}, fields = {};
          Object.keys(d).forEach(k => { const v = d[k]; fields[k] = { stringValue: v == null ? '' : String(v), booleanValue: v === true, integerValue: Number(v) || 0 }; });
          return { fields: fields };
        }).catch(() => null);
    };
    get('settings/users_public_enabled').then(f => {
      if (!f || !f.fields || !f.fields.enabled || f.fields.enabled.booleanValue !== true) return;
      return get('user_public/' + encodeURIComponent(uid)).then(j => {
        if (!j || !j.fields) return;
        const val = (k) => (j.fields[k] && j.fields[k].stringValue) || '';
        const grade = val('grade'), fullName = val('fullName'), code = val('code');
        if (grade) {
          const el = document.getElementById('gradeText');
          if (el && el.textContent.trim() === '—') el.textContent = grade;
          sessionStorage.setItem('meezan_grade', grade);
        }
        try {
          if (grade) localStorage.setItem('meezan_profile', JSON.stringify({ id: uid, grade, fullName, code, at: Date.now() }));
        } catch (e) {}
      });
    }).catch(() => {});
  } catch (e) {}
})();

function startUserMonitoring() {
  if (!currentUserId || userMonitoringStarted) return;
  userMonitoringStarted = true;
  const role = currentRole;
  const userId = currentUserId;
  const collectionName = role === 'teacher' ? 'teachers' : 'users';

  onSnapshot(doc(db, collectionName, 'all'), (snap) => {
    if (!snap.exists()) return;

    // بيانات قادمة من الكاش المحلي لا يُبنى عليها أي قرار خروج
    const fromCache = !!(snap.metadata && snap.metadata.fromCache);
    const items = snap.data().items || [];
    const sName = (sessionStorage.getItem('meezan_username') || '').toLowerCase();
    const user = items.find(u => u.id === userId) ||
                 (sName ? items.find(u => (u.username || '').toLowerCase() === sName) : null);

    if (!user) {
      // حذف فعلي فقط: لازم يتأكد من السيرفر مرتين، وليس من لقطة مؤقتة أو ناقصة
      if (!fromCache && items.length > 0) confirmDeletedFromServer(collectionName, userId, sName);
      return;
    }
    deletedCheckRunning = false;

    // ⚡ لقطة بروفايل صغيرة: صفحات تانية (النتائج) ترسم فوراً من غير ما تحمّل users/all الكبير (1.4 ميجا)
    try {
      localStorage.setItem('meezan_profile', JSON.stringify({
        id: user.id,
        grade: user.grade || '',
        fullName: user.fullName || user.name || user.username || '',
        code: user.code || user.studentCode || user.id || '',
        at: Date.now()
      }));
      if (user.grade) sessionStorage.setItem('meezan_grade', user.grade);
    } catch (e) {}

    // 🚫 تعطيل بأمر الأدمن فقط (ولو كان له مدة وانتهت فلا خروج)
    if (!fromCache && user.isDisabled === true) {
      const until = user.disableUntil ? new Date(user.disableUntil).getTime() : 0;
      const expired = until && !isNaN(until) && until <= Date.now();
      if (!expired) { forceLogoutDisabled(); return; }
    }

    // 🚪 أمر "إخراج الجميع/المستخدم" من الأدمن: يُنفّذ فقط لو كان أمراً جديداً بعد دخولك
    const forceAt = user.forceLogoutAt ? new Date(user.forceLogoutAt).getTime() : 0;
    if (!isNaN(forceAt)) {
      const seenRaw = sessionStorage.getItem('meezan_force_seen');
      // خط الأساس يُؤخذ من السيرفر فقط (لقطة الكاش القديمة كانت تسبب خروجاً تلقائياً بعد الدخول)
      if (!fromCache) {
        if (seenRaw === null) {
          sessionStorage.setItem('meezan_force_seen', String(forceAt));   // أوامر قديمة قبل دخولك: تُتجاهل
        } else if (forceAt > Number(seenRaw)) {
          forceLogoutDisabled('forced'); return;
        }
      }
    }

    // 📍 العنوان + 🚻 النوع إجباريان
    __lastGateUser = user; __lastGateRole = role;
    runProfileGate(user, role);

    // ✅ تحديث الكاش المحلي بأحدث بيانات المستخدم
    saveCache(CACHE_KEYS.user, { user, role, userId: user.id });
    applyUser(user, role);

  }, (err) => console.log('user monitor error:', err.message));
}

// ============================================================
// 🔔 إشعارات الجهاز (إشعار نظام عند وصول إشعار جديد)
// ============================================================
let notifSnapDone = false;
const pushSupported = () => ('Notification' in window);

// البوابة الإلزامية (في أعلى الصفحة) تطلب الإذن، وعند الموافقة نسجّل الجهاز هنا
window.addEventListener('meezan:push-granted', () => {
  registerPushToken();
  showSystemNotification('ميزان 🔔', 'تم تفعيل الإشعارات بنجاح');
});

// ============================================================
// 📲 Web Push — يصل الإشعار حتى لو الموقع مغلق تماماً
// ============================================================
// ضع هنا مفتاح VAPID: Firebase Console ← Project settings ← Cloud Messaging ← Web Push certificates
const VAPID_KEY = 'BFglI2X03X5yqfH-9PJ8oLVUK3zsfck64a9JOdvobajpaPJxeBvaUPfdDQ_oBNrcF5cB-PZ5ThorfwrS5k8mG34';

// Home uses the messaging worker. Other pages must migrate separately.
const HOME_SW_URL = new URL('sw1.js', location.href).href;
let swRegPromise = null;
function getSwReg() {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  if (!swRegPromise) {
    swRegPromise = navigator.serviceWorker.register(HOME_SW_URL, { updateViaCache: 'none' })
      .then(async (reg) => {
        // ready may resolve to the OLD worker during an update. Wait for ours.
        const active = () => reg.active && reg.active.scriptURL === HOME_SW_URL && reg.active.state === 'activated';
        if (!active()) await new Promise((resolve, reject) => {
          const timer = setTimeout(() => { clearInterval(check); reject(new Error('Messaging worker activation timed out')); }, 15000);
          const check = setInterval(() => {
            if (active()) { clearTimeout(timer); clearInterval(check); resolve(); }
          }, 100);
        });
        return reg;
      })
      .catch((err) => { console.log('home worker:', err.message); swRegPromise = null; return null; });
  }
  return swRegPromise.then((reg) => {
    if (reg && (!reg.active || reg.active.scriptURL !== HOME_SW_URL)) {
      swRegPromise = null;
      return getSwReg();
    }
    return reg;
  });
}

let __pushBusy = false, __pushLastCheck = 0;
const __pushMute = () => (localStorage.getItem('meezan_mute_until') === 'forever' ? 9999999999999 : Number(localStorage.getItem('meezan_mute_until') || 0));
const __pushSig = (token) => [token, currentUserId, currentRole, __pushMute()].join('|');
const __pushWrite = (token) => {
  // Remember what we just wrote so the 30-minute check does not rewrite an unchanged binding.
  try { localStorage.setItem('meezan_push_sig', __pushSig(token)); } catch (e) {}
  return setDoc(doc(db, 'push_tokens', token), { userId: currentUserId, role: currentRole, updatedAt: serverTimestamp(), muteUntil: __pushMute() });
};
async function registerPushToken(force) {
  // تسجيل صامت في الكونسول فقط
  const dbg = (m) => { console.log('push debug:', m); }; // صامت: لا تظهر أي رسائل للمستخدم
  if (__sessOff()) return; // بعد الخروج لا يُعاد ربط الجهاز بالحساب أبداً
  if (__pushBusy) return;
  __pushBusy = true;
  __pushLastCheck = Date.now();
  try {
    if (!pushSupported()) return dbg('المتصفح لا يدعم الإشعارات');
    if (Notification.permission !== 'granted') return dbg('إذن الإشعارات: ' + Notification.permission);
    if (!currentUserId) return dbg('المستخدم غير معروف (currentUserId فارغ)');
    if (VAPID_KEY.startsWith('PUT_')) return dbg('مفتاح VAPID لم يُضبط');
    // ⚡ مسار سريع: عندنا توكن محفوظ من قبل → نسجّله فوراً بدون انتظار أي شيء
    const cached = localStorage.getItem('meezan_fcm_token');
    if (cached && localStorage.getItem('meezan_push_sig') !== __pushSig(cached)) __pushWrite(cached).catch(() => {});
    // ثم المسار الكامل (يتحقق من التوكن الحالي ويحدّثه لو تغيّر)
    const { getMessaging, getToken, isSupported } = await loadMessaging();
    if (!(await isSupported())) return dbg('Firebase Messaging غير مدعوم في هذا المتصفح');
    const reg = await getSwReg(); if (!reg) return dbg('فشل تسجيل sw1.js');
    const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
    if (!token) return dbg('لم يتم الحصول على token');
    localStorage.setItem('meezan_fcm_token', token);
    if (token !== cached || force || localStorage.getItem('meezan_push_sig') !== __pushSig(token)) {
      await __pushWrite(token);   // الجهاز (token) يرتبط بحساب واحد فقط: آخر حساب سجّل دخول عليه
      if (cached && cached !== token) deleteDoc(doc(db, 'push_tokens', cached)).catch(() => {});
    }
    dbg('تم تسجيل الجهاز بنجاح ✅');
  } catch (e) { dbg('خطأ: ' + (e.code || '') + ' ' + e.message); }
  finally { __pushBusy = false; }
}
// إعادة التحقق/التسجيل عند العودة للتطبيق وبشكل دوري
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - __pushLastCheck > 10 * 60 * 1000) registerPushToken(); });
setInterval(() => registerPushToken(), 30 * 60 * 1000);

async function unregisterPushToken() {
  try {
    const t = localStorage.getItem('meezan_fcm_token');
    if (t) await deleteDoc(doc(db, 'push_tokens', t));
  } catch (e) {}
  try { localStorage.removeItem('meezan_push_sig'); } catch (e) {}
}

const __isMuted = () => { try { const v = localStorage.getItem('meezan_mute_until'); return v === 'forever' || (!!v && Number(v) > Date.now()); } catch (e) { return false; } };
// الصفحة التي يفتحها الإشعار (نفس منطق سيرفر Push)
function __notifTarget(n, id) {
  n = n || {};
  const clean = (u) => { u = String(u || '').trim().replace(/^\.?\/+/, ''); if (!u) return ''; if (/^https?:\/\//i.test(u)) return u; return /\.[a-z0-9]+(\?|#|$)/i.test(u) ? u : u + '.html'; };
  if (n.kind === 'store' || n.kind === 'reward' || n.source === 'store') return 'stor.html';
  if (n.type === 'page' && n.url) return clean(n.url) || 'asharat.html';
  if (n.type === 'link' && /^https?:\/\//i.test(n.url || '')) return n.url;
  return 'asharat.html' + (id ? '?n=' + encodeURIComponent(id) : '');
}
// 🚨 صوت تنبيه قوي (يعمل والموقع مفتوح فقط)
function __playAlarm() {
  try {
    if (navigator.vibrate) navigator.vibrate([800, 300, 800, 300, 800, 300, 1200]);
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = new AC(); const g = ctx.createGain(); g.gain.value = 1; g.connect(ctx.destination);
    for (let i = 0; i < 6; i++) {
      const o = ctx.createOscillator(); o.type = 'square';
      o.frequency.value = i % 2 ? 880 : 660; o.connect(g);
      o.start(ctx.currentTime + i * 0.35); o.stop(ctx.currentTime + i * 0.35 + 0.3);
    }
    setTimeout(() => { try { ctx.close(); } catch (e) {} }, 3000);
  } catch (e) {}
}
async function showSystemNotification(title, body, tag, extra) {
  if (!pushSupported() || Notification.permission !== 'granted') return;
  extra = extra || {};
  const urgent = !!extra.urgent;
  const target = extra.url || 'index.html';
  const opts = { body: body || '', icon: 'meezan-logo.v1.webp', image: extra.image || undefined, tag: tag || 'meezan-notif', renotify: true, requireInteraction: urgent, dir: 'rtl', lang: 'ar', vibrate: urgent ? [800, 300, 800, 300, 800, 300, 1200] : [200, 100, 200], data: { url: target } };
  try {
    const reg = await getSwReg();
    if (extra.homeId && (homeLatestId !== extra.homeId || __sessOff() || document.hidden)) return;
    if (reg && reg.showNotification) { await reg.showNotification(title, opts); return; }
  } catch (e) {}
  try {
    if (extra.homeId && (homeLatestId !== extra.homeId || __sessOff() || document.hidden)) return;
    const n = new Notification(title, opts);
    n.onclick = () => { window.focus(); window.location.href = target; n.close(); };
  } catch (e) {}
}


// ============================================================
// 🔔 الإشعارات — عنوان فقط + قابل للضغط
// ============================================================
// Home display is independent of readIds in the notification center.
// Persist per account on this browser, so a reload does not replay an old toast.
const HOME_SEEN_KEY = 'meezan_home_seen_v1:';
const homeSeenMemory = new Set();
let homeLatestId = null, homeLatestUnread = false, homeLatestFirst = true;
let homeDetailPending = null, homeDetailCache = null;
let notifListenerStarted = false, homeNotifsUnsub = null;
function homeHasSeen(id) {
  const key = HOME_SEEN_KEY + currentUserId;
  if (homeSeenMemory.has(key + ':' + id)) return true;
  try { const ids = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(ids) && ids.includes(id); } catch (e) { return false; }
}
function homeRememberSeen(id) {
  const key = HOME_SEEN_KEY + currentUserId;
  homeSeenMemory.add(key + ':' + id);
  let ids = [];
  try { const stored = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(stored)) ids = stored; } catch (e) {}
  try {
    if (!ids.includes(id)) { ids.push(id); localStorage.setItem(key, JSON.stringify(ids)); }
  } catch (e) { console.log('home notification memory:', e.message); }
}
function hideHomeNotification() {
  clearTimeout(toastNotifTimeout);
  $('toastNotif').classList.remove('show');
}
async function maybeShowLatestHomeNotification() {
  const id = homeLatestId, userId = currentUserId;
  if (!id || !homeLatestUnread || document.hidden || __isMuted() || __sessOff() || homeHasSeen(id)) return;
  if (homeDetailPending && homeDetailPending.id === id) return;
  const request = { id };
  homeDetailPending = request;
  try {
    let nData;
    if (homeDetailCache && homeDetailCache.id === id) nData = homeDetailCache.data;
    else {
      const snap = await getDoc(doc(db, 'notifications', id));
      if (!snap.exists()) return;
      nData = snap.data();
    }
    // An older fetch must never replace a newer notification or cross accounts.
    if (homeLatestId !== id || currentUserId !== userId || !homeLatestUnread || __sessOff()) return;
    homeDetailCache = { id, data: nData };
    if (document.hidden || __isMuted() || homeHasSeen(id)) return;
    showToastNotification(nData.title || 'إشعار جديد', 'info');
    homeRememberSeen(id);
    if (!homeLatestFirst) {
      showSystemNotification(nData.title || 'إشعار جديد', String(nData.body || 'ميزان — اضغط لفتح الإشعارات').slice(0, 140), 'meezan-home-latest', { homeId: id, url: __notifTarget(nData, id), image: nData.type === 'image' ? nData.url : '', urgent: !!nData.urgent });
      if (nData.urgent) __playAlarm();
    }
  } catch (err) { console.log('latest home notification:', err.message); }
  finally { if (homeDetailPending === request) homeDetailPending = null; }
}
function startNotificationsListener() {
  if (!currentUserId || notifListenerStarted) return;
  notifListenerStarted = true;
  const userNotifsRef = doc(db, 'user_notifications', currentUserId);
  homeNotifsUnsub = onSnapshot(userNotifsRef, (snap) => {
    const data = snap.exists() ? snap.data() : {};
    const ids = Array.isArray(data.notifIds) ? data.notifIds : [];
    const readIds = new Set(Array.isArray(data.readIds) ? data.readIds : []);
    const deletedIds = new Set(Array.isArray(data.deletedIds) ? data.deletedIds : []);
    // All current writers prepend newest IDs. Never fall back to older unread IDs.
    const visibleIds = [...new Set(ids)].filter(id => typeof id === 'string' && !deletedIds.has(id));
    const unreadCount = visibleIds.filter(id => !readIds.has(id)).length;
    ['notifBadge', 'drawerNotifBadge'].forEach(key => {
      const badge = $(key);
      badge.classList.toggle('show', unreadCount > 0);
      badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    });
    const latest = visibleIds[0] || null;
    if (latest !== homeLatestId) {
      hideHomeNotification();
      homeLatestId = latest;
      homeDetailCache = null;
      homeLatestFirst = !notifSnapDone;
    }
    homeLatestUnread = !!latest && !readIds.has(latest);
    notifSnapDone = true;
    if (!homeLatestUnread) hideHomeNotification();
    maybeShowLatestHomeNotification();
  }, (err) => { console.log('notifs listener error:', err.message); });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) maybeShowLatestHomeNotification(); });
window.addEventListener('storage', (event) => {
  if (event.key === HOME_SEEN_KEY + currentUserId && homeLatestId && homeHasSeen(homeLatestId)) hideHomeNotification();
});

// ============================================================
// 📢 Toast علوي — العنوان فقط + ينقل لصفحة الإشعارات
// ============================================================
let toastNotifTimeout;
function showToastNotification(title, type = 'info') {
  const notif = $('toastNotif');
  $('toastNotifTitle').textContent = title;

  const icons = {
    success: 'fa-check-circle',
    error: 'fa-times-circle',
    warning: 'fa-exclamation-triangle',
    info: 'fa-bell'
  };
  $('toastNotifIcon').className = `fas ${icons[type] || icons.info}`;

  const bar = $('toastNotifBar');
  if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
  notif.className = `toast-notification show ${type}`;

  clearTimeout(toastNotifTimeout);
  toastNotifTimeout = setTimeout(() => {
    notif.classList.remove('show');
  }, 2800);
}

// ✅ الضغط على الـ Toast ينقل لصفحة الإشعارات
$('toastNotif').addEventListener('click', () => {
  $('toastNotif').classList.remove('show');
  window.location.href = 'asharat.html';
});

// ============================================================
// 📱 قائمة الطعام
// ============================================================
const drawer = $('drawer');
const drawerOverlay = $('drawerOverlay');
const menuBtn = $('menuBtn');
const drawerClose = $('drawerClose');
const drawerLogoutBtn = $('drawerLogoutBtn');

function openDrawer() {
  drawer.classList.add('open');
  drawerOverlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeDrawer() {
  drawer.classList.remove('open');
  drawerOverlay.classList.remove('show');
  document.body.style.overflow = '';
}

menuBtn?.addEventListener('click', openDrawer);
drawerClose?.addEventListener('click', closeDrawer);
drawerOverlay?.addEventListener('click', closeDrawer);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
});

// ============================================================
// 🚪 تسجيل الخروج
// ============================================================
async function handleLogout() {
  const confirmed = await showConfirm({
    title: 'تسجيل الخروج',
    message: 'هل تريد تسجيل الخروج من حسابك؟',
    icon: 'fa-sign-out-alt',
    iconType: 'warning',
    okText: 'خروج',
    cancelText: 'إلغاء'
  });

  if (!confirmed) return;

  forceLogout();
}

$('logoutBtn').addEventListener('click', handleLogout);
drawerLogoutBtn?.addEventListener('click', () => {
  closeDrawer();
  setTimeout(handleLogout, 300);
});

// ============================================================
// ⚡ التطبيق الفوري من الكاش (يشتغل قبل أي اتصال)
// ============================================================
function applyFromCache() {
  // 1. الإعدادات
  const cachedSettings = loadCache(CACHE_KEYS.settings);
  if (cachedSettings) {
    currentSettings = cachedSettings;
    applySettings(cachedSettings);
  }

  // 2. بيانات المستخدم (الاسم + الصورة + الفرقة)
  const cachedUser = loadCache(CACHE_KEYS.user);
  const sessId = sessionStorage.getItem('meezan_user_id') || '';
  const sessName = (sessionStorage.getItem('meezan_username') || '').toLowerCase();
  const cu = cachedUser && cachedUser.user;
  // ✅ الكاش يُستخدم فقط إذا كان لنفس الحساب المسجّل الآن (حل مشكلة تبديل الحسابات)
  const sameAccount = !!cu && (sessId ? cu.id === sessId : (!!sessName && (cu.username || '').toLowerCase() === sessName));
  if (sameAccount) {
    applyUser(cachedUser.user, cachedUser.role || 'student');
  } else {
    if (cachedUser) { try { localStorage.removeItem(CACHE_KEYS.user); } catch (e) {} }
    // احتياطي: من sessionStorage
    const sessionData = sessionStorage.getItem('meezan_user_data');
    if (sessionData) {
      try {
        const u = JSON.parse(sessionData);
        const role = sessionStorage.getItem('meezan_role') || 'student';
        const userId = sessionStorage.getItem('meezan_user_id') || '';
        applyUser({ ...u, id: userId }, role);
      } catch (e) {}
    }
  }

  // 3. الأزرار
  const cachedButtons = loadCache(CACHE_KEYS.buttons);
  if (cachedButtons && cachedButtons.data) {
    const role = cachedButtons.role || 'student';
    if (role === (sessionStorage.getItem('meezan_role') || 'student')) {
      applyButtons(cachedButtons.data);
    }
  }
}

// ⚡ شغّل الكاش فوراً
applyFromCache();

requestAnimationFrame(() => document.body.classList.add('ready'));

// ============================================================
// 📡 Real-time: settings/login_user
// ============================================================
cfgWatch(db, 'settings/login_user', (snap) => {
  if (!snap.exists()) return;
  const data = snap.data();
  currentSettings = data;
  applySettings(data);
  saveCache(CACHE_KEYS.settings, data);
}, (err) => console.log('settings error:', err.message));

new MutationObserver(() => {
  if (currentSettings) applyColors(currentSettings);
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// ============================================================
// 📡 Real-time: الأزرار (مع حفظ في الكاش)
// ============================================================
function startButtonsListener(role) {
  const refName = role === 'teacher' ? 'user_buttons_teacher' : 'user_buttons_student';
  const ref = doc(db, 'settings', refName);

  onSnapshot(ref, (snap) => {
    let items = [];
    if (snap.exists()) {
      items = snap.data().items || [];
    }
    applyButtons(items);
    // الكاش بيتحفظ من applyButtons بعد الفلترة (مش القائمة الخام)
  }, (err) => {
    console.log('buttons error:', err.message);
    // اترك الكاش القديم ظاهر
  });
}

// ============================================================
// 👤 تحميل بيانات المستخدم من Firestore (مع حفظ في الكاش)
// ============================================================
async function loadUserDataFromFirestore() {
  const userId = sessionStorage.getItem('meezan_user_id');
  const username = cleanInput(sessionStorage.getItem('meezan_username') || '');
  const role = sessionStorage.getItem('meezan_role') || 'student';

  currentRole = role;
  currentUserId = userId;

  if (!userId && !username) return;

  try {
    const collectionName = role === 'teacher' ? 'teachers' : 'users';

    const snap = await getDoc(doc(db, collectionName, 'all'));
    if (!snap.exists()) return;

    const items = snap.data().items || [];
    let user = null;

    if (userId) user = items.find(u => u.id === userId);
    if (!user && username) {
      user = items.find(u => (u.username || '').toLowerCase() === username.toLowerCase());
    }

    if (!user) return;

    currentUser = user;
    currentUserId = user.id;

    // ✅ احفظ في الكاش
    saveCache(CACHE_KEYS.user, { user, role, userId: user.id });

    renderUserInfo(user);
    startUserMonitoring();
    startNotificationsListener();

  } catch (e) {
    console.error('خطأ في تحميل المستخدم:', e);
  }
}

// ============================================================
// 🚀 Init
// ============================================================
async function init() {
  if (__sessOff()) return; // لا جلسة: لا نشغّل أي شيء
  const role = sessionStorage.getItem('meezan_role') || 'student';

  // شغّل مراقبة الأزرار فوراً (تحدّث الكاش)
  startButtonsListener(role);

  // ⚡ تعرّف فوري على الحساب من الجلسة (بدون انتظار تحميل قائمة المستخدمين)
  const sid = sessionStorage.getItem('meezan_user_id');
  if (sid) {
    currentUserId = sid;
    currentRole = role;
    startUserMonitoring();
    startNotificationsListener();
  }
  registerPushToken();
  getSwReg();

  // حمّل بيانات المستخدم (بالتوازي)
  await loadUserDataFromFirestore();
  registerPushToken();

  if (currentUserId) startDeviceTracking();
}

init();

// ============================================================
// 📡 تتبع الجهاز + الموقع + الكاميرا — بموافقة وعلم كاملين من المستخدم
// كل خطوة هنا تمر عبر بانر موافقة صريح، وأي تفعيل فعلي للكاميرا
// يظهر بشريط أحمر ثابت أعلى الشاشة طوال مدة التفعيل.
// ============================================================
const MON_DOC = () => doc(db, 'monitoring_data', 'all');

function getDeviceId() {
  let id = localStorage.getItem('meezan_device_id');
  if (!id) {
    id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem('meezan_device_id', id);
  }
  return id;
}

function deviceLabelFromUA(ua) {
  ua = ua || navigator.userAgent;
  if (/ipad/i.test(ua)) return 'آيباد';
  if (/iphone/i.test(ua)) return 'آيفون';
  if (/android/i.test(ua)) return 'أندرويد';
  if (/windows/i.test(ua)) return 'كمبيوتر ويندوز';
  if (/macintosh|mac os/i.test(ua)) return 'ماك';
  if (/linux/i.test(ua)) return 'لينكس';
  return 'جهاز غير معروف';
}

// ============================================================
// 📝 سجل زمني كامل لكل حدث (لا يُحذف تلقائياً، الأدمن بيشوفه في Monitoring)
// ============================================================
async function logActivity(event, extra) {
  if (!currentUserId || __sessOff()) return;
  try {
    await setDoc(doc(collection(db, 'activity_log')), {
      userId: currentUserId,
      deviceId: getDeviceId(),
      actor: 'user',
      event,
      extra: extra || null,
      ts: serverTimestamp()
    });
  } catch (e) {}
}

async function patchMyDevice(patch) {
  if (!currentUserId || __sessOff()) return null;
  const deviceId = getDeviceId();
  const ref = MON_DOC();
  const full = { ...patch, lastSeen: new Date().toISOString() };
  try {
    const args = [];
    Object.entries(full).forEach(([k, v]) => args.push(new FieldPath('map', currentUserId, 'devices', deviceId, k), v));
    await updateDoc(ref, ...args);
  } catch (e) {
    try { await setDoc(ref, { map: { [currentUserId]: { devices: { [deviceId]: full } } } }, { merge: true }); }
    catch (e2) { console.log('monitoring write error:', e2.message); }
  }
  return full;
}

async function registerDeviceBasics() {
  if (!currentUserId) return;
  const ua = navigator.userAgent;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const connRaw = conn && (conn.type || conn.effectiveType);
  const connType = connRaw === 'wifi' ? 'واي فاي'
    : (connRaw === 'cellular' ? 'بيانات (داتا)'
    : (connRaw || 'غير معروف (المتصفح لا يكشفه)'));

  const patch = {
    ua,
    deviceLabel: deviceLabelFromUA(ua),
    connType,
    screen: `${screen.width}×${screen.height}`
  };

  // IP + مزوّد الخدمة (ISP) — عبر خدمة عامة لا تحتاج مفتاح
  try {
    const r = await fetch('https://ipwho.is/');
    const j = await r.json();
    if (j && j.success !== false) {
      patch.ip = j.ip || null;
      patch.isp = (j.connection && (j.connection.isp || j.connection.org)) || null;
      patch.ipApproxCity = [j.city, j.region].filter(Boolean).join('، ') || null;
    }
  } catch (e) {}

  await patchMyDevice(patch);
}

function showLocationConsent() { $('locationConsentBanner').classList.add('show'); }
function hideLocationConsent() { $('locationConsentBanner').classList.remove('show'); }
function showCameraConsent() { $('cameraConsentBanner').classList.add('show'); }
function hideCameraConsent() { $('cameraConsentBanner').classList.remove('show'); }

// ============================================================
// 📍 الموقع اللحظي الدقيق + العنوان الفعلي (يعمل فقط بعد موافقة المستخدم وبدون حظر من الإدارة)
// ============================================================
const __GEO_MIN_MOVE_M = 75, __GEO_MIN_INTERVAL = 120000;
let __locWatchId = null, __geoBusy = false;
let __lastLocPush = { lat: null, lng: null, t: 0, acc: 1e9 };

function __distM(lat1, lng1, lat2, lng2) {
  const R = 6371000, rad = (x) => x * Math.PI / 180;
  const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// تحويل الإحداثيات لعنوان: OpenStreetMap أولاً (تفصيلي: محافظة/مركز/قرية/شارع)، وbigdatacloud احتياطي فقط
async function reverseGeoDetailed(lat, lng) {
  const geo = { gov: '', center: '', village: '', road: '', display: '', names: [], source: '' };
  const names = new Set();
  const add = (v) => { v = String(v || '').trim(); if (v) names.add(v); };
  const fetchJson = async (url) => {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 9000);
    try {
      const r = await fetch(url, { signal: ctl.signal, headers: { 'Accept': 'application/json' } });
      return await r.json();
    } finally { clearTimeout(to); }
  };
  try {
    const j = await fetchJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=ar`);
    const a = (j && j.address) || {};
    if (j && j.address) {
      geo.gov = a.state || a.region || '';
      geo.center = a.county || a.state_district || a.city_district || a.city || a.town || '';
      geo.village = a.village || a.hamlet || a.suburb || a.neighbourhood || a.town || a.city || '';
      geo.road = a.road || '';
      geo.display = j.display_name || '';
      Object.entries(a).forEach(([k, v]) => { if (k !== 'country_code' && k !== 'postcode' && k !== 'country') add(v); });
      geo.source = 'osm';
    }
  } catch (e) {}
  if (!names.size) {
    try {
      const j = await fetchJson(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=ar`);
      geo.gov = j.principalSubdivision || '';
      geo.village = j.locality || j.city || '';
      add(j.locality); add(j.city); add(j.principalSubdivision);
      ((j.localityInfo && j.localityInfo.administrative) || []).forEach(x => add(x && x.name));
      geo.display = [j.locality, j.principalSubdivision, j.countryName].filter(Boolean).join('، ');
      geo.source = 'bdc';
    } catch (e) {}
  }
  geo.names = Array.from(names).slice(0, 30);
  const parts = [geo.road, geo.village, geo.center, geo.gov].filter(Boolean);
  geo.address = parts.filter((x, i) => parts.indexOf(x) === i).join('، ') || geo.display || '';
  return geo;
}

async function pushLocation(pos, force, markGranted) {
  const { latitude: lat, longitude: lng, accuracy } = pos.coords;
  const now = Date.now();
  const moved = __lastLocPush.lat == null ? 1e9 : __distM(__lastLocPush.lat, __lastLocPush.lng, lat, lng);
  const better = accuracy < __lastLocPush.acc * 0.5;
  if (!force && moved < __GEO_MIN_MOVE_M && (now - __lastLocPush.t) < __GEO_MIN_INTERVAL && !better) return;
  if (__geoBusy) return;
  __geoBusy = true;
  try {
    __lastLocPush = { lat, lng, t: now, acc: accuracy };
    const geo = await reverseGeoDetailed(lat, lng);
    const patch = { lat, lng, locAccuracy: Math.round(accuracy), locTime: new Date().toISOString(), geo, locationAddress: geo.address || null };
    if (markGranted) patch.locationStatus = 'granted';
    await patchMyDevice(patch);
    return geo.address || null;
  } finally { __geoBusy = false; }
}

function startLocWatch() {
  if (__locWatchId != null || !navigator.geolocation) return;
  try {
    __locWatchId = navigator.geolocation.watchPosition(
      (pos) => { pushLocation(pos, false, false).catch(() => {}); },
      (err) => { if (err && err.code === 1) stopLocWatch(); },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
    );
  } catch (e) { __locWatchId = null; }
}
function stopLocWatch() {
  if (__locWatchId != null) { try { navigator.geolocation.clearWatch(__locWatchId); } catch (e) {} __locWatchId = null; }
}

$('locAllowBtn')?.addEventListener('click', async () => {
  hideLocationConsent();
  if (!navigator.geolocation) { await patchMyDevice({ locationStatus: 'denied' }); return; }
  navigator.geolocation.getCurrentPosition(async (pos) => {
    let address = null;
    try { address = await pushLocation(pos, true, true); } catch (e) {}
    if (address === undefined) address = null;
    logActivity('location_granted', { address });
    showToast('تم مشاركة موقعك مع الإدارة', 'success');
  }, async () => {
    await patchMyDevice({ locationStatus: 'denied' });
    logActivity('location_denied');
    showToast('تعذّر الوصول لموقعك', 'error');
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
});

$('locDenyBtn')?.addEventListener('click', async () => {
  hideLocationConsent();
  await patchMyDevice({ locationStatus: 'denied' });
  logActivity('location_denied');
});

$('camAllowBtn')?.addEventListener('click', async () => {
  hideCameraConsent();
  await patchMyDevice({ cameraStatus: 'granted' });
  logActivity('camera_permission_granted');
  showToast('تم السماح بصلاحية الكاميرا', 'success');
});

$('camDenyBtn')?.addEventListener('click', async () => {
  hideCameraConsent();
  await patchMyDevice({ cameraStatus: 'denied' });
  logActivity('camera_permission_denied');
});

// ============================================================
// 📏 رفع شريط التنقل تلقائياً بارتفاع الأشرطة الحقيقي (كاميرا و/أو مكالمة)
// ============================================================
let barsObserver = null;
function ensureBarsObserver() {
  if (barsObserver) return;
  const wrap = $('statusBarsWrap');
  if (!wrap || typeof ResizeObserver === 'undefined') return;
  barsObserver = new ResizeObserver(() => {
    document.querySelectorAll('.topbar').forEach(tb => { tb.style.marginTop = wrap.offsetHeight + 'px'; });
  });
  barsObserver.observe(wrap);
}
ensureBarsObserver();

let activeMediaStream = null;
let snapshotInterval = null;
let snapVideoEl = null;

async function startCameraStream(){ /* camera feature removed: no snapshots are written */ }

function stopCameraStream() {
  const wasActive = !!activeMediaStream;
  if (snapshotInterval) { clearInterval(snapshotInterval); snapshotInterval = null; }
  if (activeMediaStream) {
    activeMediaStream.getTracks().forEach(t => t.stop());
    activeMediaStream = null;
  }
  snapVideoEl = null;
  updateCamBar();
  if (wasActive) logActivity('camera_stopped');
}

let lastSeenLocReq = null;
let lastSeenCamReq = null;
let lastSeenMicReq = null;
let myDev = null;

function handleDeviceUpdate(dev) {
  if (!dev) return;
  myDev = dev;

  if (dev.micStatus === 'pending' && dev.micRequestId !== lastSeenMicReq && !dev.micBlocked) {
    lastSeenMicReq = dev.micRequestId;
    $('micConsentBanner').classList.add('show');
  }

  if (dev.locationStatus === 'pending' && dev.locationRequestId !== lastSeenLocReq && !dev.locationBlocked) {
    lastSeenLocReq = dev.locationRequestId;
    showLocationConsent();
  }

  if (dev.locationStatus === 'granted' && !dev.locationBlocked) startLocWatch(); else stopLocWatch();

}

let unsubDeviceDoc = null;
function listenMyDevice() {
  if (!currentUserId || unsubDeviceDoc) return;
  const deviceId = getDeviceId();
  unsubDeviceDoc = onSnapshot(MON_DOC(), (snap) => {
    if (!snap.exists()) return;
    const map = snap.data().map || {};
    const dev = map[currentUserId] && map[currentUserId].devices && map[currentUserId].devices[deviceId];
    handleDeviceUpdate(dev);
  }, (err) => console.log('monitoring listen error:', err.message));
}

// ============================================================
// 📞 مكالمة صوتية حيّة (مايك فقط، بدون كاميرا) — WebRTC، بعلمك الكامل
// الإدارة هي اللي تبدأ (caller)، وجهازك هو المستقبل (callee).
// الصوت بيتبادل مباشرة (peer-to-peer)، مفيش أي تسجيل أو تقطيع هنا؛
// سجل اللقطات/المكالمات القديم بيتسجل بس كحدث في activity_log.
// ============================================================
const RTC_CONFIG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

let currentCallPc = null;
let currentCallLocalStream = null;
let currentCallId = null;
let unsubCallDoc = null;
let unsubAdminCandidates = null;
let seenAdminCandidateIds = new Set();

function callDocRef() { return doc(db, 'voice_calls', getDeviceId()); }

async function teardownCall(logEvent) {
  if (currentCallPc) { try { currentCallPc.close(); } catch (e) {} currentCallPc = null; }
  if (currentCallLocalStream) { currentCallLocalStream.getTracks().forEach(t => t.stop()); currentCallLocalStream = null; }
  if (unsubAdminCandidates) { unsubAdminCandidates(); unsubAdminCandidates = null; }
  seenAdminCandidateIds = new Set();
  currentCallId = null;
  const audioEl = $('remoteAudioEl');
  if (audioEl) audioEl.srcObject = null;
  $('micActiveBar').classList.remove('show');
  if (logEvent) logActivity(logEvent);
}

$('callRejectBtn')?.addEventListener('click', async () => {
  $('voiceCallConsentBanner').classList.remove('show');
  try { await setDoc(callDocRef(), { status: 'rejected' }, { merge: true }); } catch (e) {}
  logActivity('voice_call_rejected');
});

$('callAcceptBtn')?.addEventListener('click', async () => {
  $('voiceCallConsentBanner').classList.remove('show');
  try {
    const snap = await getDoc(callDocRef());
    if (!snap.exists()) return;
    const callData = snap.data();
    currentCallId = callData.callId;

    currentCallLocalStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });

    const pc = new RTCPeerConnection(RTC_CONFIG);
    currentCallPc = pc;
    currentCallLocalStream.getTracks().forEach(t => pc.addTrack(t, currentCallLocalStream));

    pc.ontrack = (ev) => {
      const audioEl = $('remoteAudioEl');
      if (audioEl) audioEl.srcObject = ev.streams[0];
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        setDoc(doc(collection(db, 'voice_calls', getDeviceId(), 'userCandidates')), {
          callId: currentCallId,
          candidate: JSON.stringify(ev.candidate)
        }).catch(() => {});
      }
    };

    await pc.setRemoteDescription(new RTCSessionDescription(callData.offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await setDoc(callDocRef(), { answer: { type: answer.type, sdp: answer.sdp }, status: 'active' }, { merge: true });

    unsubAdminCandidates = onSnapshot(collection(db, 'voice_calls', getDeviceId(), 'adminCandidates'), (qs) => {
      qs.docChanges().forEach((change) => {
        if (change.type !== 'added') return;
        const data = change.doc.data();
        if (data.callId !== currentCallId || seenAdminCandidateIds.has(change.doc.id)) return;
        seenAdminCandidateIds.add(change.doc.id);
        try { pc.addIceCandidate(new RTCIceCandidate(JSON.parse(data.candidate))); } catch (e) {}
      });
    });

    $('micActiveBar').classList.add('show');
    logActivity('voice_call_accepted');
  } catch (e) {
    showToast('تعذّر بدء المكالمة الصوتية', 'error');
    await teardownCall('voice_call_failed');
    try { await setDoc(callDocRef(), { status: 'ended' }, { merge: true }); } catch (e2) {}
  }
});

$('hangupBtn')?.addEventListener('click', async () => {
  await teardownCall('voice_call_ended_by_user');
  try { await setDoc(callDocRef(), { status: 'ended' }, { merge: true }); } catch (e) {}
});

let lastHandledCallId = null;
function listenIncomingCalls(){ /* voice calls removed */ }

// ============================================================
// 🎙️ إذن المكالمات (موافقة فقط — لا تبدأ أي مكالمة)
// ============================================================
$('micAllowBtn')?.addEventListener('click', async () => {
  $('micConsentBanner').classList.remove('show');
  await patchMyDevice({ micStatus: 'granted' });
  logActivity('mic_permission_granted');
  showToast('تم السماح بالمكالمات الصوتية', 'success');
});
$('micDenyBtn')?.addEventListener('click', async () => {
  $('micConsentBanner').classList.remove('show');
  await patchMyDevice({ micStatus: 'denied' });
  logActivity('mic_permission_denied');
});

// ============================================================
// 🔴 بث فيديو مباشر من الكاميرا (فيديو فقط) — بعد قبولك في كل مرة، والشريط الأحمر ظاهر طوال البث
// ============================================================
let livePc = null, liveLocalStream = null, liveCallId = null;
let unsubLiveAdminCand = null, seenLiveCand = new Set(), lastHandledLiveId = null;
function liveDocRef() { return doc(db, 'video_streams', getDeviceId()); }

function updateCamBar() {
  const on = !!activeMediaStream || !!liveLocalStream;
  $('cameraActiveBar').classList.toggle('show', on);
  const b = $('liveStopBtn');
  if (b) b.style.display = liveLocalStream ? '' : 'none';
}

async function teardownLive(logEvent) {
  if (livePc) { try { livePc.close(); } catch (e) {} livePc = null; }
  if (liveLocalStream) { liveLocalStream.getTracks().forEach(t => t.stop()); liveLocalStream = null; }
  if (unsubLiveAdminCand) { unsubLiveAdminCand(); unsubLiveAdminCand = null; }
  seenLiveCand = new Set();
  liveCallId = null;
  updateCamBar();
  if (logEvent) logActivity(logEvent);
}

$('liveRejectBtn')?.addEventListener('click', async () => {
  $('liveConsentBanner').classList.remove('show');
  try { await setDoc(liveDocRef(), { status: 'rejected' }, { merge: true }); } catch (e) {}
  logActivity('live_rejected_by_user');
});

$('liveAllowBtn')?.addEventListener('click', async () => {
  $('liveConsentBanner').classList.remove('show');
  try {
    if (!myDev || myDev.cameraStatus !== 'granted' || myDev.cameraBlocked) {
      await setDoc(liveDocRef(), { status: 'rejected' }, { merge: true });
      return;
    }
    const snap = await getDoc(liveDocRef());
    if (!snap.exists() || snap.data().status !== 'requested') return;
    const data = snap.data();
    liveCallId = data.callId;

    // لو الكاميرا شغالة بالفعل نستخدم نسخة من نفس المسار، وإلا نفتح الكاميرا (فيديو فقط)
    const vt = activeMediaStream && activeMediaStream.getVideoTracks()[0];
    liveLocalStream = vt ? new MediaStream([vt.clone()]) : await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    updateCamBar();

    const pc = new RTCPeerConnection(RTC_CONFIG);
    livePc = pc;
    liveLocalStream.getTracks().forEach(t => pc.addTrack(t, liveLocalStream));
    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        setDoc(doc(collection(db, 'video_streams', getDeviceId(), 'userCandidates')), {
          callId: liveCallId, candidate: JSON.stringify(ev.candidate)
        }).catch(() => {});
      }
    };
    await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await setDoc(liveDocRef(), { answer: { type: answer.type, sdp: answer.sdp }, status: 'active' }, { merge: true });

    unsubLiveAdminCand = onSnapshot(collection(db, 'video_streams', getDeviceId(), 'adminCandidates'), (qs) => {
      qs.docChanges().forEach((ch) => {
        if (ch.type !== 'added') return;
        const x = ch.doc.data();
        if (x.callId !== liveCallId || seenLiveCand.has(ch.doc.id)) return;
        seenLiveCand.add(ch.doc.id);
        try { pc.addIceCandidate(new RTCIceCandidate(JSON.parse(x.candidate))); } catch (e) {}
      });
    });
    logActivity('live_accepted');
  } catch (e) {
    showToast('تعذّر بدء البث', 'error');
    await teardownLive('live_failed');
    try { await setDoc(liveDocRef(), { status: 'failed' }, { merge: true }); } catch (e2) {}
  }
});

$('liveStopBtn')?.addEventListener('click', async () => {
  await teardownLive('live_ended_by_user');
  try { await setDoc(liveDocRef(), { status: 'ended' }, { merge: true }); } catch (e) {}
});

function listenIncomingLive(){ /* video calls removed */ }

async function startDeviceTracking() {
  await registerDeviceBasics();
  listenMyDevice();
  listenIncomingCalls();
  listenIncomingLive();

  // أول زيارة لهذا الجهاز: اعرض بانر الموقع تلقائياً (بشكل واضح وصريح) طالما لم يسبق الرد عليه ولم يُحظر
  try {
    const snap = await getDoc(MON_DOC());
    const map = snap.exists() ? (snap.data().map || {}) : {};
    const dev = map[currentUserId] && map[currentUserId].devices && map[currentUserId].devices[getDeviceId()];
    if (dev && !dev.locationStatus && !dev.locationBlocked) {
      showLocationConsent();
    }
  } catch (e) {}
}

// ============================================================
// 🚀 PWA
// ============================================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    getSwReg();
  });
}


/* ============================================================
   🏠 الرئيسية — تصميم C — كل رقم هنا من قاعدة البيانات
   ============================================================ */
(function () {
  const $c = (id) => document.getElementById(id);
  /* الأرقام باللاتينية: الصفر العربي «0» نقطة في هذا الخط وتبدو كشاشة مكسورة */
  const AR = (v) => String(v);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pagesWord = (n) => n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : (n >= 3 && n <= 10) ? AR(n) + ' صفحات' : AR(n) + ' صفحة';
  const postsWord = (n) => n === 1 ? 'منشور جديد' : n === 2 ? 'منشوران جديدان' : (n >= 3 && n <= 10) ? AR(n) + ' منشورات جديدة' : AR(n) + ' منشوراً جديداً';

  /* ---------- المجموعات: كل صفحة في مكانها ---------- */
  const GROUPS = [
    { key: 'study', name: 'الدراسة', icon: 'fa-book-open', pages: [
      ['exam.html', 'الامتحانات', 'fa-file-pen'],
      ['homework.html', 'الواجبات', 'fa-book-open-reader'],
      ['contest.html', 'المسابقات', 'fa-medal'],
      ['taklif.html', 'التكليفات', 'fa-list-check'],
      ['results.html', 'نتائجي', 'fa-chart-line'],
      ['course.html', 'الكورسات', 'fa-graduation-cap'],
      ['Kotop.html', 'المكتبة', 'fa-book'],
      ['schedule.html', 'الجدول', 'fa-calendar-days'],
      ['wagep.html', 'إدارة الواجبات', 'fa-clipboard-check']
    ]},
    { key: 'fun', name: 'الترفيه والألعاب', icon: 'fa-gamepad', pages: [
      ['asad.html', 'المسابقة', 'fa-trophy'],
      ['mosabakat.html', 'مسابقاتي', 'fa-flag-checkered'],
      ['motaham.html', 'مين القاتل', 'fa-user-secret'],
      ['shatarang.html', 'الشطرنج', 'fa-chess'],
      ['mohaky.html', 'حياة جامعية', 'fa-building-columns'],
      ['tarfeeh.html', 'الترفيه', 'fa-dice']
    ]},
    { key: 'din', name: 'القسم الديني', icon: 'fa-star', pages: [
      ['qraan.html', 'القرآن الكريم', 'fa-book-quran'],
      ['azkar.html', 'الأذكار والأدعية', 'fa-hands-praying'],
      ['hades.html', 'الأحاديث النبوية', 'fa-scroll'],
      ['din.html', 'القسم الديني', 'fa-mosque']
    ]},
    { key: 'tools', name: 'الأدوات', icon: 'fa-screwdriver-wrench', pages: [
      ['khat.html', 'مصنع خط اليد', 'fa-pen-nib'],
      ['daam.html', 'الدعم الفني', 'fa-headset'],
      ['tawaswl.html', 'التواصل', 'fa-comments'],
      ['shorot.html', 'الشروط والأحكام', 'fa-file-lines']
    ]},
    { key: 'me', name: 'حسابي', icon: 'fa-user', pages: [
      ['sora.html', 'ملفي الشخصي', 'fa-id-card'],
      ['stor.html', 'المتجر والمحفظة', 'fa-store'],
      ['rasael.html', 'الرسائل', 'fa-envelope'],
      ['asharat.html', 'الإشعارات', 'fa-bell'],
      ['post.html', 'المنشورات', 'fa-globe']
    ]}
  ];
  const MAP = {};
  GROUPS.forEach((g) => g.pages.forEach((p) => { MAP[p[0]] = { g: g.key, label: p[1], icon: p[2] }; }));
  const DEF = ['post.html','asharat.html','sora.html','shorot.html','daam.html','course.html','homework.html','exam.html',
    'results.html','taklif.html','asad.html','motaham.html','din.html','qraan.html','azkar.html','hades.html','shatarang.html',
    'mohaky.html','Kotop.html','contest.html','khat.html','rasael.html','schedule.html','stor.html','tarfeeh.html','tawaswl.html'];

  const TABS = [
    ['index.html', 'الرئيسية', 'fa-house'],
    ['post.html', 'المنشورات', 'fa-bars-staggered'],
    ['rasael.html', 'الرسائل', 'fa-comment'],
    ['stor.html', 'المحفظة', 'fa-credit-card'],
    ['sora.html', 'حسابي', 'fa-user']
  ];

  let cfgUrls = null;    // القائمة المعروضة بعد الفلترة
  let cfgRaw = null;     // آخر قائمة وصلت من الإعدادات قبل الفلترة
  let cfgLoaded = false; // هل عندنا قائمة حقيقية (من السيرفر أو من الكاش)

  const isMsgUrl = (u) => /(^|\/)rasael[\w\-]*(\.html)?([?#]|$)/i.test(String(u || '').trim());

  /* صلاحية الرسائل: نفس قاعدة settings/messaging — والمغلق هو الأصل لحد ما الإعداد يوصل */
  function msgAllowed() {
    let c = null;
    try { c = JSON.parse(localStorage.getItem('rsl_cfg') || 'null'); } catch (e) {}
    if (!c) return false;
    const me = sessionStorage.getItem('meezan_user_id') || '';
    const ov = c.overrides || {};
    return (me in ov) ? !!ov[me] : !!c.allowAll;
  }

  /* فلترة واحدة: المخفي في الإعدادات + صلاحية الرسائل + التكرار */
  function filterList(raw) {
    const out = [];
    (raw || []).forEach((b) => {
      const u = String((b && b.url) || '').trim();
      if (!u || /^javascript:/i.test(u)) return;
      if (b && b.visible === false) return;
      if (isMsgUrl(u) && !msgAllowed()) return;
      if (!out.some((x) => x.url === u)) out.push({ url: u, label: (b && b.label) || '' });
    });
    return out;
  }

  function currentUrls() {
    if (cfgUrls && cfgUrls.length) return cfgUrls;
    if (cfgLoaded) return [];                        // معروف: مفيش صفحات مفعّلة → ما نعرضش كل حاجة
    return filterList(DEF.map((u) => ({ url: u }))); // أول زيارة فقط، وبرضه بعد الفلترة
  }

  function renderGroups() {
    const box = $c('cGroups'); if (!box) return;
    const items = currentUrls();
    const byKey = {}; GROUPS.forEach((g) => byKey[g.key] = []);
    const extra = [];
    items.forEach((it) => {
      const m = MAP[it.url];
      if (m) byKey[m.g].push({ url: it.url, label: m.label, icon: m.icon });
      else extra.push({ url: it.url, label: it.label || it.url, icon: 'fa-circle-dot' });
    });
    const shown = GROUPS.map((g) => ({ key: g.key, name: g.name, icon: g.icon, pages: byKey[g.key] }));
    if (extra.length) shown.push({ key: 'more', name: 'المزيد', icon: 'fa-ellipsis', pages: extra });

    let html = '';
    shown.forEach((g) => {
      if (!g.pages.length) return;
      html += '<div class="c-grp" data-g="' + g.key + '">' +
        '<button type="button" class="c-row" data-toggle="' + g.key + '" aria-expanded="false">' +
          '<span class="c-gi"><i class="fas ' + g.icon + '"></i></span>' +
          '<span class="c-gn">' + esc(g.name) + '</span>' +
          '<span class="c-gc">' + pagesWord(g.pages.length) + '</span>' +
          '<i class="fas fa-chevron-left c-chev"></i>' +
        '</button>' +
        '<div class="c-sub">' + g.pages.map((p) =>
          '<a class="c-plink" href="' + esc(p.url) + '"><i class="fas ' + p.icon + ' pic"></i><span>' + esc(p.label) +
          '</span><i class="fas fa-chevron-left"></i></a>').join('') + '</div>' +
      '</div>';
    });
    box.innerHTML = html;
    FLAT = [];
    shown.forEach((g) => g.pages.forEach((p) => FLAT.push({ url: p.url, label: p.label, icon: p.icon, group: g.name })));
    box.querySelectorAll('[data-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        const card = b.closest('.c-grp');
        const open = card.classList.toggle('open');
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });

    /* الشريط السفلي: نفس الصفحات المفعّلة */
    const has = (u) => items.some((x) => x.url === u);
    const bar = $c('cTabbar');
    if (bar) {
      bar.innerHTML = TABS.filter((t) => t[0] === 'index.html' || has(t[0])).map((t) =>
        '<a class="c-tab' + (t[0] === 'index.html' ? ' on' : '') + '" href="' + t[0] + '"><i class="fas ' + t[2] + '"></i>' +
        '<span>' + t[1] + '</span></a>').join('');
    }
  }

  /* ---------- البحث في الأقسام ---------- */
  let FLAT = [];

  const normAr = (v) => String(v == null ? '' : v)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim().toLowerCase();

  const MZ_PAGES = [{"t": "المكتبة", "u": "Kotop.html", "k": "مكتبة كتب"}, {"t": "المسابقة | ميزان", "u": "asad.html", "k": "مسابقة"}, {"t": "الإشعارات | ميزان", "u": "asharat.html", "k": "إشعارات تنبيهات"}, {"t": "ميزان | الأذكار والأدعية", "u": "azkar.html", "k": "أذكار أدعية"}, {"t": "المسابقات", "u": "contest.html", "k": "مسابقات"}, {"t": "الكورسات", "u": "course.html", "k": "كورسات دروس"}, {"t": "الدعم الفني", "u": "daam.html", "k": "دعم فني مساعدة"}, {"t": "ميزان | القسم الديني", "u": "din.html", "k": "ديني"}, {"t": "الامتحانات", "u": "exam.html", "k": "امتحانات اختبارات"}, {"t": "ميزان | الأحاديث النبوية", "u": "hades.html", "k": "أحاديث سنة"}, {"t": "الواجبات", "u": "homework.html", "k": "واجبات تكليفات"}, {"t": "ميزان | مصنع خط اليد", "u": "khat.html", "k": "خط يدوي"}, {"t": "حياة جامعية", "u": "mohaky.html", "k": "حياة جامعية"}, {"t": "مين القاتل | ميزان", "u": "motaham.html", "k": "مين القاتل لعبة"}, {"t": "ميزان | المنشورات", "u": "post.html", "k": "منشورات فيد"}, {"t": "ميزان | القرآن الكريم", "u": "qraan.html", "k": "قرآن مصحف"}, {"t": "الرسائل", "u": "rasael.html", "k": "رسائل شات"}, {"t": "نتائجي", "u": "results.html", "k": "نتائج درجات شهادات"}, {"t": "الجدول", "u": "schedule.html", "k": "جدول حصص"}, {"t": "ميزان | الشطرنج", "u": "shatarang.html", "k": "شطرنج"}, {"t": "الشروط والأحكام", "u": "shorot.html", "k": "شروط أحكام"}, {"t": "ملفي الشخصي", "u": "sora.html", "k": "حسابي بروفايل"}, {"t": "المتجر والمحفظة", "u": "stor.html", "k": "متجر محفظة فلوس"}, {"t": "ميزان  - التكليفات", "u": "taklif.html", "k": "تكليفات"}, {"t": "ميزان | الترفيه", "u": "tarfeeh.html", "k": "ترفيه"}, {"t": "التواصل", "u": "tawaswl.html", "k": "تواصل"}];
  const mzTitle=(t)=>String(t==null?'':t)
    .replace(/^\s*ميزان\s*[-|–]\s*/,'').replace(/\s*[-|–]\s*ميزان\s*$/,'')
    .replace(/^\s*MEEZAN\s*[-|–]\s*/i,'').replace(/\s*[-|–]\s*MEEZAN\s*$/i,'')
    .replace(/^\s*ميزان\s*[-–]\s*/,'').trim();

  function runSearch(q) {
    const box = $c('cResults'), groups = $c('cGroups'), sec = document.querySelector('.c-sec');
    if (!box || !groups) return;
    const query = normAr(q);
    if (!query) {
      box.hidden = true; box.innerHTML = '';
      groups.style.display = ''; if (sec) sec.style.display = '';
      return;
    }
    const hits = FLAT.filter((p) => normAr(p.label).indexOf(query) > -1 || normAr(p.group).indexOf(query) > -1);
    const sectionUrls = hits.map((p) => p.url);
    const pageHits = MZ_PAGES.filter((p) => sectionUrls.indexOf(p.u) === -1 && !(isMsgUrl(p.u) && !msgAllowed()) && (normAr(p.t).indexOf(query) > -1 || normAr(p.k).indexOf(query) > -1));
    groups.style.display = 'none'; if (sec) sec.style.display = 'none';
    box.hidden = false;
    let html = '';
    if (hits.length) html += '<div class="c-rg-h">أقسام</div>' + hits.map((p) =>
      '<a class="c-plink" href="' + esc(p.url) + '"><i class="fas ' + p.icon + ' pic"></i><span>' +
      esc(p.label) + '</span><i class="fas fa-chevron-left"></i></a>').join('');
    if (pageHits.length) html += '<div class="c-rg-h">صفحات</div>' + pageHits.map((p) =>
      '<a class="c-plink" href="' + esc(p.u) + '"><i class="fas fa-file-lines pic"></i><span>' + esc(mzTitle(p.t)) + '</span><i class="fas fa-chevron-left"></i></a>').join('');
    if (!html) html = '<div class="c-nores">مفيش حاجة بالاسم ده</div>';
    if (/امتحان|واجب|تكليف|نتيجة|درجة/.test(query)) {
      html += '<div class="c-note">الامتحانات والواجبات نفسها مش هنا — شوفها في «المطلوب مني» فوق.</div>';
    }
    box.innerHTML = html;
  }

  function wireSearch() {
    const input = $c('cSearch');
    if (!input || input.dataset.wired) return;
    input.dataset.wired = '1';
    input.addEventListener('input', () => runSearch(input.value));
    input.addEventListener('search', () => runSearch(input.value));
  }

  /* ---------- الحالة ---------- */
  const UID = sessionStorage.getItem('meezan_user_id') || '';
  const S = { grade: '', access: null, exams: null, hw: null, exsubs: null, hwsubs: null, bal: undefined, feed: null, savedAt: 0 };
  const SEEN_AT = (() => { try { return Number(localStorage.getItem('mz_home_seen') || 0); } catch (e) { return 0; } })();

  const put = (id, v, quiet) => {
    const e = $c(id); if (!e) return;
    e.textContent = v;
    e.classList.toggle('c-quiet', !!quiet);
  };

  function paintWallet() {
    const v = S.bal;
    const txt = v === undefined ? '…' : (v === null ? '—' : AR(Number.isInteger(v) ? v : Math.round(v * 10) / 10));
    const quiet = !(v > 0);
    put('cWalletVal', txt); put('cPoints', txt, quiet);
  }
  function paintStats() {
    if (S.exams !== null) { const n = upcomingExams(); put('cExams', AR(n), n === 0); }
    if (S.hw !== null) { const n = dueHomework(); put('cHw', AR(n), n === 0); }
    if (S.exsubs !== null && S.hwsubs !== null) {
      const pct = lastResult();
      put('cResult', pct === null ? 'لسه' : AR(pct) + '٪', pct === null || pct === 0);
    }
    try { paintDue(); } catch (e) {}
    try { paintStreak(); } catch (e) {}
    try { paintLevel(); } catch (e) {}
  }

  function upcomingExams() {
    const acc = S.access || {};
    const now = Date.now();
    return (S.exams || []).filter((e) => {
      if (!e || e.status !== 'published') return false;
      if (e.grade && S.grade && e.grade !== S.grade) return false;
      if (acc.blockedItems && acc.blockedItems['exam_' + e.id]) return false;
      const st = e.startAt ? Date.parse(e.startAt) : NaN;
      return !isNaN(st) && st > now;
    }).length;
  }
  function dueHomework() {
    const acc = S.access || {};
    const subs = S.hwsubs || {};
    return (S.hw || []).filter((h) => {
      if (!h || h.status !== 'published') return false;
      if (h.grade && S.grade && h.grade !== S.grade) return false;
      if (acc.blockedItems && acc.blockedItems['homework_' + h.id]) return false;
      if (acc.closedItems && acc.closedItems['homework_' + h.id]) return false;
      const s = subs[h.id];
      return !(s && s.submitted);
    }).length;
  }
  function lastResult() {
    const all = [].concat(S.exsubs || [], S.hwsubs || []).filter((s) => s && s.corrected && Number(s.totalScore) > 0);
    if (!all.length) return null;
    all.sort((a, b) => (Date.parse(b.correctedAt || b.submittedAt || 0) || 0) - (Date.parse(a.correctedAt || a.submittedAt || 0) || 0));
    const s = all[0];
    return Math.max(0, Math.min(100, Math.round((Number(s.score) / Number(s.totalScore)) * 100)));
  }

  /* ---------- قراءات مخفّفة (كاش قصير) ---------- */
  function cached(key, ttl, loader) {
    try { const raw = localStorage.getItem(key); if (raw) { const o = JSON.parse(raw); if (o && Date.now() - o.t < ttl) return Promise.resolve(o.v); } } catch (e) {}
    return loader().then((v) => { try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), v })); } catch (e) {} return v; });
  }

  /* ---------- محفوظ من آخر زيارة ----------
     نفس القراءات بالظبط، بس بنرسم آخر قيمة معروفة فورًا قبل ما الشبكة ترد،
     وبعدين نصحّحها لما البيانات الجديدة توصل. مفيش قراءة ولا كتابة زيادة. */
  function mzSavedRead(key) {
    try {
      const raw = localStorage.getItem(key); if (!raw) return null;
      const o = JSON.parse(raw);
      return (o && typeof o.t === 'number') ? o : null;
    } catch (e) { return null; }
  }
  function mzSavedPaint() {
    if (!UID) return;
    let oldest = 0, any = false;
    const take = (o) => { if (!o) return null; any = true; if (!oldest || o.t < oldest) oldest = o.t; return o.v; };
    const ex = take(mzSavedRead('mzc_home_exams'));
    const hw = take(mzSavedRead('mzc_home_hw'));
    const es = take(mzSavedRead('mzc_home_exsubs_' + UID));
    const hs = take(mzSavedRead('mzc_home_hwsubs_' + UID));
    const ac = take(mzSavedRead('mzc_home_access_' + UID));
    if (!any) return;
    if (ex) S.exams = ex || [];
    if (hw) S.hw = hw || [];
    if (es) S.exsubs = Object.values(es || {});
    if (hs) S.hwsubs = hs || {};
    if (ac) S.access = ac || {};
    S.savedAt = oldest;
  }

  function startData() {
    if (!UID) return;
    /* لما آخر قراءة توصل، «محفوظ» تقع */
    let pend = 5;
    const done = () => {
      if (--pend > 0) return;
      if (!S.savedAt) return;
      S.savedAt = 0; paintDateLine(); paintStats();
    };

    /* المحفظة — حقيقية ومباشرة */
    onSnapshot(doc(db, 'wallets', UID), (s) => {
      /* لقطة من الكاش المحلي بلا مستند: لا نعرف الرصيد بعد — ننتظر السيرفر */
      if (s.metadata && s.metadata.fromCache && !s.exists()) return;
      S.bal = s.exists() ? Number(s.data().balance || 0) : 0;
      paintWallet();
    }, () => { S.bal = null; paintWallet(); });

    /* صلاحيات هذا الطالب على الامتحانات/الواجبات (كاش دقيقتين — عشان المواعيد تترسم فورًا) */
    cached('mzc_home_access_' + UID, 120000, () => getDoc(doc(db, 'user_access', UID)).then((s) => (s.exists() ? s.data() : {})))
      .then((v) => { S.access = v || {}; paintStats(); done(); })
      .catch(() => { if (S.access === null) { S.access = {}; paintStats(); } });

    /* الامتحانات والواجبات (محتوى عام — كاش دقيقتين) */
    cached('mzc_home_exams', 120000, () => getDoc(doc(db, 'exams', 'all')).then((s) => (s.exists() ? (s.data().items || []) : [])))
      .then((v) => { S.exams = v || []; paintStats(); done(); }).catch(() => { if (S.exams === null) put('cExams', '—'); });

    cached('mzc_home_hw', 120000, () => getDoc(doc(db, 'homeworks', 'all')).then((s) => (s.exists() ? (s.data().items || []) : [])))
      .then((v) => { S.hw = v || []; paintStats(); done(); }).catch(() => { if (S.hw === null) put('cHw', '—'); });

    /* تسليماتي */
    cached('mzc_home_exsubs_' + UID, 120000, () => getDocs(query(collection(db, 'exam_subs'), where('userId', '==', UID)))
      .then((qs) => { const o = {}; qs.forEach((d) => { const v = d.data() || {}; if (v.examId) o[v.examId] = v; }); return o; }))
      .then((o) => { S.exsubs = Object.values(o || {}); paintStats(); done(); }).catch(() => { if (S.exsubs === null) put('cResult', '—'); });

    cached('mzc_home_hwsubs_' + UID, 120000, () => getDocs(query(collection(db, 'homework_subs'), where('userId', '==', UID)))
      .then((qs) => { const o = {}; qs.forEach((d) => { const v = d.data() || {}; if (v.homeworkId) o[v.homeworkId] = v; }); return o; }))
      .then((o) => { S.hwsubs = o || {}; paintStats(); done(); }).catch(() => { if (S.hwsubs === null) put('cResult', '—'); });

    /* المنشورات الجديدة منذ آخر زيارة */
    cached('mzc_home_feed_' + UID, 300000, () => getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(10)))
      .then((qs) => {
        /* قراءة من الكاش وفارغة: لا ندّعي «لا منشورات» */
        if (qs.metadata && qs.metadata.fromCache && qs.size === 0) throw new Error('cache-only');
        const since = SEEN_AT > 0 ? SEEN_AT : Date.now() - 864e5;
        let n = 0, total = 0;
        qs.forEach((d) => {
          total++;
          const p = d.data() || {};
          if ((p.status || 'published') !== 'published') return;
          if (p.groups && p.groups.length && S.grade && !p.groups.includes(S.grade)) return;
          const t = p.createdAt && p.createdAt.toDate ? p.createdAt.toDate().getTime() : Date.parse(p.createdAt || 0) || 0;
          if (t > since) n++;
        });
        return { n: n, capped: n >= 10 && total === 10 };
      }))
      .then((o) => {
        S.feed = o;
        put('cFeed', o.n > 0 ? (o.capped ? 'أكثر من ' + AR(o.n) : postsWord(o.n)) : 'لا منشورات جديدة');
        try { localStorage.setItem('mz_home_seen', String(Date.now())); } catch (e) {}
      }).catch(() => { put('cFeed', '—'); });
  }

  /* ---------- التاريخ ---------- */
  function paintDateLine() {
    const d = new Date();
    const wd = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()];
    const mo = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][d.getMonth()];
    /* «محفوظ» تظهر بس لما اللي على الشاشة يبقى قيم محفوظة من آخر زيارة، وتختفي أول ما البيانات الجديدة توصل */
    const saved = !!S.savedAt;
    put('cDate', wd + ' ' + AR(d.getDate()) + ' ' + mo + (saved ? ' · محفوظ' : ''));
    const el = $c('cDate');
    if (el) el.title = saved ? 'الأرقام دي محفوظة من آخر زيارة — بتتحدّث دلوقتي' : '';
  }
  paintDateLine();

  /* ---------- الاسم والصورة من بيانات المستخدم ---------- */
  function setUser(u) {
    if (!u) return;
    const name = String(u.fullName || u.username || '').trim();
    if (name) put('cName', name.split(/\s+/)[0]);
    const letter = (name || '؟').trim().charAt(0);
    const av = $c('cAvatarLetter');
    if (av) av.textContent = letter;
    const box = document.querySelector('.c-avatar');
    if (box && u.avatarUrl) box.innerHTML = '<img src="' + esc(u.avatarUrl) + '" alt="">';
    if (u.grade && u.grade !== S.grade) { S.grade = u.grade; paintStats(); }
  }
  window.__cHomeUser = setUser;
  try {
    const cu = loadCache(CACHE_KEYS.user);
    if (cu && cu.user && (!UID || cu.user.id === UID)) setUser(cu.user);
    if (!cu || !cu.user) { const sd = sessionStorage.getItem('meezan_user_data'); if (sd) setUser(JSON.parse(sd)); }
  } catch (e) {}

  window.__cHomeButtons = function (items) {
    const raw = (items || []).map((b) => ({ url: b && b.url, label: b && b.label, visible: b && b.visible }));
    if (raw.length) cfgRaw = raw;
    if (cfgRaw && cfgRaw.length) {
      cfgUrls = filterList(cfgRaw);
      cfgLoaded = true;
      /* الكاش بيحفظ القائمة المفلترة نفسها — عشان المخفي ما يرجعش مع أول تحميل */
      try { saveCache(CACHE_KEYS.buttons, { data: cfgUrls, role: sessionStorage.getItem('meezan_role') || 'student', loaded: true }); } catch (e) {}
    } else if (!cfgLoaded) {
      cfgUrls = filterList(DEF.map((u) => ({ url: u })));
      cfgLoaded = true;
    }
    renderGroups();
    wireSearch();
    const si = $c('cSearch'); if (si && si.value) runSearch(si.value);
  };

  /* تغيّر إعداد الرسائل بعد التحميل: نعيد الفلترة على آخر قائمة معروفة */
  window.__cHomeRefresh = function () {
    if (cfgRaw && cfgRaw.length) {
      cfgUrls = filterList(cfgRaw);
      cfgLoaded = true;
      try { saveCache(CACHE_KEYS.buttons, { data: cfgUrls, role: sessionStorage.getItem('meezan_role') || 'student', loaded: true }); } catch (e) {}
    }
    renderGroups();
  };

/*MZ-DUE-START*/
  /* ============================================================
     «المطلوب مني» + تقويم المواعيد — 22 ديسمبر 2026
     صفر قراءات إضافية: كل اللي هنا موجود أصلاً في S
     (exams/all + homeworks/all + تسليماتي + صلاحياتي) بعد كاش الدقيقتين
     اللي الرئيسية بتحمّله أصلاً. مفيش getDoc ولا onSnapshot جديد.
     ============================================================ */
  const MZ_MO = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const MZ_WD = ['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
  const MZ_DAY = 86400000;
  let mzCalM = null, mzCalSel = null;

  function mzDayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  /* المطلوب: نفس فلترة العدّادات اللي فوق بالحرف — نفس الشروط ونفس الاستثناءات */
  /* المطلوب: نفس فلترة العدّادات اللي فوق — ونفس مصدر الموعد اللي الصفحات بتقراه:
     الموعد بييجي من user_access.openAccess[key].endAt (فتح ولي الأمر/الإدارة)،
     ولو مش موجود نرجع لـendAt على العنصر نفسه. لو مفيش الاتنين: يفتح/مفتوح. */
  function mzItems() {
    const acc = S.access || {};
    const oa = acc.openAccess || {};
    const out = [];
    const exDone = {};
    (S.exsubs || []).forEach((s) => { if (s && s.examId) exDone[s.examId] = 1; });
    const hwSubs = S.hwsubs || {};
    const now = Date.now();
    const MAXT = Number.MAX_SAFE_INTEGER;

    const push = (k, id, name, href, grant, item) => {
      const g = grant && grant.endAt ? Date.parse(grant.endAt) : NaN;
      const d = !isNaN(g) ? g : (item.endAt ? Date.parse(item.endAt) : NaN);
      const s = item.startAt ? Date.parse(item.startAt) : NaN;
      if (!isNaN(d)) {
        if (d < now - 3 * MZ_DAY) return;                    /* فات من أكتر من 3 أيام */
        out.push({ k: k, id: id, name: name, at: d, dl: true, href: href, cr: (item.createdAt ? Date.parse(item.createdAt) : NaN) });
      } else if (!isNaN(s)) {
        out.push({ k: k, id: id, name: name, at: s, dl: false, href: href, cr: (item.createdAt ? Date.parse(item.createdAt) : NaN) });
      } else {
        out.push({ k: k, id: id, name: name, at: MAXT, dl: false, href: href, cr: (item.createdAt ? Date.parse(item.createdAt) : NaN) });
      }
    };

    (S.exams || []).forEach((e) => {
      if (!e || e.status !== 'published') return;
      if (e.grade && S.grade && e.grade !== S.grade) return;
      if (acc.blockedItems && acc.blockedItems['exam_' + e.id]) return;
      if (exDone[e.id]) return;
      push('x', e.id, String(e.name || 'امتحان'), 'exam.html', oa['exam_' + e.id], e);
    });

    (S.hw || []).forEach((h) => {
      if (!h || h.status !== 'published') return;
      if (h.grade && S.grade && h.grade !== S.grade) return;
      if (acc.blockedItems && acc.blockedItems['homework_' + h.id]) return;
      if (acc.closedItems && acc.closedItems['homework_' + h.id]) return;
      const sub = hwSubs[h.id];
      if (sub && sub.submitted) return;
      push('h', h.id, String(h.name || 'واجب'), 'homework.html', oa['homework_' + h.id], h);
    });

    return out.sort((a, b) => a.at - b.at);
  }

  function mzNum(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n <= 10) return few;
    return many;
  }

  function mzSpan(n, one, two, few, many) {
    if (n === 2) return two;
    return AR(n) + ' ' + mzNum(n, one, two, few, many);
  }

  function mzLeft(ms) {
    const n = Math.abs(ms), h = Math.floor(n / 3600000);
    if (ms < 0) {
      const d = Math.floor(n / MZ_DAY);
      if (d >= 1) return 'فات قبل ' + mzSpan(d, 'يوم', 'يومين', 'أيام', 'يوم');
      return 'فات قبل ' + mzSpan(Math.max(1, h), 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
    }
    if (h < 1) return 'باقي أقل من ساعة';
    if (h < 24) return 'باقي ' + mzSpan(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
    const d = Math.round(h / 24);
    return 'باقي ' + mzSpan(d, 'يوم', 'يومين', 'أيام', 'يوم');
  }

  function mzTime(d) {
    const h = d.getHours(), hh = h % 12 === 0 ? 12 : h % 12, mm = d.getMinutes();
    return AR(hh) + (mm ? ':' + AR(String(mm).length < 2 ? '0' + mm : mm) : '') + (h < 12 ? ' ص' : ' م');
  }
  function mzDayLabel(ms) {
    const d = new Date(ms);
    return MZ_WD[d.getDay()] + ' ' + AR(d.getDate()) + ' ' + MZ_MO[d.getMonth()];
  }
  /* تاريخ قصير: النهاردة / بكرة / اسم اليوم والتاريخ — عشان السطر ما يتقصّش */
  function mzShort(ms) {
    const d = new Date(ms), now = new Date();
    const k = mzDayKey(d), tk = mzDayKey(now), mk = mzDayKey(new Date(now.getTime() + MZ_DAY));
    if (k === tk) return 'النهاردة ' + mzTime(d);
    if (k === mk) return 'بكرة ' + mzTime(d);
    return AR(d.getDate()) + ' ' + MZ_MO[d.getMonth()];
  }

  function mzRow(it) {
    const icon = '<span class="c-di-ic"><i class="fas ' + (it.k === 'x' ? 'fa-calendar-check' : 'fa-clipboard-list') + '"></i></span>';
    const name = '<span class="c-di-n">' + esc(it.name) + '</span>' + (it.isNew ? '<span class="c-di-new">جديد</span>' : '');
    const kind = it.k === 'x' ? 'امتحان' : 'واجب';
    let sub, tag, cls = 'c-di ' + it.k;
    if (!it.dl) {
      if (it.at === Number.MAX_SAFE_INTEGER) { sub = kind + ' · مفتوح'; tag = 'من غير موعد'; }
      else { sub = kind + ' · يفتح ' + mzShort(it.at); tag = 'قادم'; }
    } else {
      const left = it.at - Date.now();
      const late = left < 0, soon = !late && left < MZ_DAY;
      tag = late ? 'فات الموعد' : soon ? 'آخر يوم' : mzLeft(left);
      sub = kind + ' · ' + (late ? 'فات ' + AR(new Date(it.at).getDate()) + ' ' + MZ_MO[new Date(it.at).getMonth()] : mzShort(it.at));
      if (late) cls += ' late'; else if (soon) cls += ' soon';
    }
    return '<a class="' + cls + '" href="' + it.href + '">' + icon +
      '<span class="c-di-txt">' + name + '<span class="c-di-s">' + esc(sub) + '</span></span>' +
      '<span class="c-di-tag">' + esc(tag) + '</span></a>';
  }

  /* ===== أوفلاين: نسخة محفوظة من «المطلوب مني» على الجهاز =====
     بتتحفظ بمفتاح فيه رقم الطالب، وأي مفتاح لطالب تاني بيتشال أول ما الصفحة تفتح.
     مفيش درجات ولا إجابات ولا أي حاجة شخصية — أسماء ومواعيد بس. */
  const MZ_OFF_PREFIX = 'mz_off_v1_';
  function mzUid() {
    try {
      return localStorage.getItem('meezan_user_id') || sessionStorage.getItem('meezan_user_id') || '';
    } catch (e) { return ''; }
  }
  /* أي مفتاح مربوط بطالب تاني على نفس الجهاز بيتشال — مفيش بيانات حد تفضل مقروءة لغيره */
  const MZ_UID_KEYS = ['mz_off_v1_', 'mzc_home_exsubs_', 'mzc_home_hwsubs_', 'mzc_home_access_', 'mz_whatsnew_v1_'];
  function mzOffPrune() {
    const uid = mzUid();
    try {
      const drop = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        for (const pre of MZ_UID_KEYS) {
          if (k.indexOf(pre) === 0 && k !== pre + uid) { drop.push(k); break; }
        }
      }
      drop.forEach(k => localStorage.removeItem(k));
    } catch (e) {}
  }
  /* بنحفظ كمان شكل الكارت نفسه، عشان لو الصفحة ما اشتغلتش خالص (فايربيز ما حمّلش)
     نقدر نعرضه بنفس الشكل من غير ما نعيد كتابة الرسم */
  function mzOffSaveHtml(html) {
    const uid = mzUid();
    if (!uid || !html) return;
    try {
      const raw = localStorage.getItem(MZ_OFF_PREFIX + uid);
      const d = raw ? JSON.parse(raw) : null;
      if (!d || !Array.isArray(d.items)) return;
      d.html = html;
      localStorage.setItem(MZ_OFF_PREFIX + uid, JSON.stringify(d));
    } catch (e) {}
  }
  function mzOffSave(items) {
    const uid = mzUid();
    if (!uid) return;
    try {
      localStorage.setItem(MZ_OFF_PREFIX + uid, JSON.stringify({
        at: Date.now(),
        items: items.map(i => ({ k: i.k, id: i.id, name: i.name, at: i.at, dl: i.dl, href: i.href }))
      }));
    } catch (e) {}
  }
  function mzOffLoad() {
    const uid = mzUid();
    if (!uid) return null;
    try {
      const raw = localStorage.getItem(MZ_OFF_PREFIX + uid);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || !d.at || !Array.isArray(d.items)) return null;
      return d;
    } catch (e) { return null; }
  }
  /* ===== الجديد من آخر زيارة ===== */
  const MZ_SEEN_PREFIX = 'mz_seen_v1_';
  function mzSeenKey() { const u = mzUid(); return u ? MZ_SEEN_PREFIX + u : ''; }
  function mzSeenGet() {
    const k = mzSeenKey();
    if (!k) return 0;
    try { return Number(localStorage.getItem(k) || 0) || 0; } catch (e) { return 0; }
  }
  function mzSeenSet(ms) {
    const k = mzSeenKey();
    if (!k) return;
    try { localStorage.setItem(k, String(ms)); } catch (e) {}
  }
  /* العلامة بتتشال لما الطالب يبص على القائمة فعلاً — مش بمجرد فتح الصفحة */
  function mzSeenArm(freshN) {
    if (mzSeenGet() === 0) { mzSeenSet(Date.now()); return; }   /* أول زيارة: نبدأ العدّ من دلوقتي، ومفيش علامات */
    if (!freshN) return;                                        /* مفيش جديد: نسيب العلامة القديمة زي ما هي */
    const box = $c('cDueList');
    if (!box) return;
    let done = false;
    const mark = () => {
      if (done) return;
      done = true;
      mzSeenSet(Date.now());
      const nh = box.querySelector('.c-due-new-h');
      if (nh && nh.parentNode) nh.parentNode.removeChild(nh);
      box.querySelectorAll('.c-di-new').forEach(t => { if (t.parentNode) t.parentNode.removeChild(t); });
    };
    box.addEventListener('click', mark, { once: true });
    if (typeof IntersectionObserver === 'function') {
      if (box.__mzSeenIo) return;          /* مراقب واحد بس لكل كارت */
      let timer = 0;
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) {
            /* ٣ ثواني متصلة: لو خرج من الشاشة في النص المؤقت بيتلغي */
            if (!timer) timer = setTimeout(() => { timer = 0; box.__mzSeenIo = null; io.disconnect(); mark(); }, 3000);
          } else if (timer) {
            clearTimeout(timer); timer = 0;
          }
        });
      }, { threshold: [0.6] });
      box.__mzSeenIo = io;
      io.observe(box);
    }
  }

  function mzSeenPrune() {
    const keep = mzSeenKey();
    try {
      const drop = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf(MZ_SEEN_PREFIX) === 0 && k !== keep) drop.push(k);
      }
      drop.forEach(k => localStorage.removeItem(k));
    } catch (e) {}
  }

  function mzAgo(ms) {
    const m = Math.floor((Date.now() - ms) / 60000);
    if (m < 1) return 'دلوقتي';
    if (m < 60) return 'قبل ' + AR(m) + ' دقيقة';
    const h = Math.floor(m / 60);
    if (h < 24) return 'قبل ' + mzSpan(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
    return 'قبل ' + mzSpan(Math.floor(h / 24), 'يوم', 'يومين', 'أيام', 'يوم');
  }
  function mzOffBanner(at) {
    return '<div class="c-off"><i class="fas fa-wifi"></i><span>مش متصل بالنت — دي آخر نسخة محفوظة من «المطلوب مني» على الجهاز، آخر تحديث ' +
      mzAgo(at) + '. المواعيد ممكن تكون اتغيرت، فاتأكد أول ما النت يرجع.</span></div>';
  }
  function paintOffline(cached) {
    const box = $c('cDueList');
    if (!box) return;
    const items = (cached.items || []).filter(i => i && i.name);
    let h = mzOffBanner(cached.at);
    h += items.length
      ? items.slice(0, 3).map(mzRow).join('')
      : '<div class="c-due-empty">مفيش حاجة محفوظة على الجهاز</div>';
    box.innerHTML = h;
    mzOffSaveHtml(h);
  }

  function paintDue() {
    const box = $c('cDueList');
    if (!box) return;
    if (S.exams === null && S.hw === null) {
      const cached = mzOffLoad();
      const off = (typeof navigator !== 'undefined' && navigator.onLine === false);
      if (cached && (off || Date.now() - (window.__mzBootAt || 0) > 6000)) { paintOffline(cached); return; }
      box.innerHTML = '<div class="c-due-empty">…</div>';
      return;
    }
    const all = mzItems();
    window.__mzDue = all;
    mzOffSave(all);
    if (!all.length) {
      box.innerHTML = '<div class="c-due-empty">مفيش مطلوب منك دلوقتي 👌<br>أي امتحان أو واجب ينزل هيظهر هنا أول ما ينزل</div>';
      return;
    }
    /* الجديد من آخر زيارة — علامة محلية بحتة، مفيش أي كتابة على السيرفر */
    const seenAt = mzSeenGet();
    let freshN = 0;
    if (seenAt > 0) {
      all.forEach(i => { if (isFinite(i.cr) && i.cr > seenAt) { i.isNew = true; freshN++; } });
    }

    /* المستعجل أولاً: اللي فات موعده أو بينتهي النهاردة — قبل أي حاجة تانية ومفيش سقف يخفيه */
    const endToday = (() => { const d = new Date(); d.setHours(23, 59, 59, 999); return d.getTime(); })();
    const urgent = all.filter(i => i.dl && i.at <= endToday);
    const rest = all.filter(i => !(i.dl && i.at <= endToday));
    let h = '', shown = 0;
    if (freshN > 0) h += '<div class="c-due-new-h"><i class="fas fa-wand-magic-sparkles"></i>' + (freshN === 1 ? 'حاجة جديدة' : mzSpan(freshN, 'حاجة', 'حاجتين', 'حاجات', 'حاجة')) + ' من آخر زيارة</div>';
    if (urgent.length) {
      const u = urgent.slice(0, 5);
      h += '<div class="c-due-urg-h"><i class="fas fa-circle-exclamation"></i>مستعجل — فات موعده أو بينتهي النهاردة</div>' + u.map(mzRow).join('');
      shown += u.length;
      if (rest.length) {
        const r = rest.slice(0, 2);
        h += '<div class="c-due-sep"></div>' + r.map(mzRow).join('');
        shown += r.length;
      }
    } else {
      const r = rest.slice(0, 3);
      h += r.map(mzRow).join('');
      shown += r.length;
    }
    if (all.length > shown) h += '<button class="c-due-more" id="cDueMore" type="button">و' + AR(all.length - shown) + ' كمان — شوفهم في التقويم</button>';
    box.innerHTML = h;
    mzOffSaveHtml(h);
    mzSeenArm(freshN);
    const more = $c('cDueMore');
    if (more) more.addEventListener('click', openCal);
  }

  function openCal() {
    const sh = $c('cCalSheet');
    if (!sh) return;
    if (!mzCalM) { const n = new Date(); mzCalM = new Date(n.getFullYear(), n.getMonth(), 1); }
    if (!mzCalSel) mzCalSel = new Date();
    sh.hidden = false; sh.classList.add('on');
    renderCal();
  }
  function closeCal() {
    const sh = $c('cCalSheet');
    if (!sh) return;
    sh.classList.remove('on'); sh.hidden = true;
  }

  function renderCal() {
    const grid = $c('cCalGrid'), list = $c('cCalList'), head = $c('cCalMonth');
    if (!grid || !head || !mzCalM) return;
    const items = window.__mzDue || mzItems();
    const byDay = {};
    items.forEach((i) => { if (!isFinite(i.at) || i.at === Number.MAX_SAFE_INTEGER) return; const k = mzDayKey(new Date(i.at)); (byDay[k] = byDay[k] || []).push(i); });
    head.textContent = MZ_MO[mzCalM.getMonth()] + ' ' + AR(mzCalM.getFullYear());
    const first = new Date(mzCalM.getFullYear(), mzCalM.getMonth(), 1);
    const days = new Date(mzCalM.getFullYear(), mzCalM.getMonth() + 1, 0).getDate();
    const lead = first.getDay();
    const todayK = mzDayKey(new Date());
    const selK = mzCalSel ? mzDayKey(mzCalSel) : '';
    let h = '';
    for (let i = 0; i < lead; i++) h += '<span class="c-cal-d mute"></span>';
    for (let d = 1; d <= days; d++) {
      const k = mzDayKey(new Date(mzCalM.getFullYear(), mzCalM.getMonth(), d));
      const has = !!byDay[k];
      h += '<button type="button" class="c-cal-d' + (has ? ' has' : '') + (k === todayK ? ' today' : '') +
        (k === selK ? ' sel' : '') + '" data-k="' + k + '">' + AR(d) + (has ? '<span class="dot"></span>' : '') + '</button>';
    }
    grid.innerHTML = h;
    grid.querySelectorAll('button[data-k]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = b.getAttribute('data-k').split('-');
        mzCalSel = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
        renderCal();
      });
    });
    const day = byDay[selK] || [];
    list.innerHTML = day.length
      ? '<div class="c-cal-daytitle">' + esc(mzDayLabel(day[0].at)) + '</div>' + day.map(mzRow).join('')
      : '<div class="c-due-empty">مفيش حاجة في اليوم ده</div>';
  }

  /* أول ما الصفحة تفتح: امسح أي نسخة محفوظة لطالب تاني، وجرّب ترسم تاني لو النت رجع */
  if (!window.__mzBootAt) window.__mzBootAt = Date.now();
  mzOffPrune();
  mzSeenPrune();
  window.addEventListener('offline', () => { try { paintDue(); } catch (e) {} });
  window.addEventListener('online', () => { try { paintDue(); } catch (e) {} });
  setTimeout(() => { try { if (S.exams === null && S.hw === null) paintDue(); } catch (e) {} }, 6500);

  function wireDue() {
    const btn = $c('cCalBtn');
    if (btn) btn.addEventListener('click', openCal);
    const sh = $c('cCalSheet');
    if (sh) sh.addEventListener('click', (ev) => {
      if (ev.target === sh || ev.target.closest('.c-sheet-bg') || ev.target.closest('#cCalClose')) closeCal();
    });
    const prev = $c('cCalPrev'), next = $c('cCalNext');
    if (prev) prev.addEventListener('click', () => { mzCalM = new Date(mzCalM.getFullYear(), mzCalM.getMonth() - 1, 1); renderCal(); });
    if (next) next.addEventListener('click', () => { mzCalM = new Date(mzCalM.getFullYear(), mzCalM.getMonth() + 1, 1); renderCal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCal(); });
    /* العدّاد يتحدّث كل دقيقة من غير أي قراءة — الحساب محلي بالكامل */
    setInterval(() => { if (document.visibilityState === 'visible') paintDue(); }, 60000);
  }
  /*MZ-DUE-END*/

/*MZ-STREAK-START*/
  /* ============================================================
     سلسلة الأيام + هدف يومي — 22 ديسمبر 2026
     صفر قراءات وصفر كتابة على Firestore.
     اليوم بيتحسب نشاط لو: سلّمت واجب/امتحان (موجود أصلاً في S)،
     أو فتحت قسم مذاكرة من الصفحة (سجل محلي على الجهاز).
     مفيش عقاب: فراغ يوم أو يومين بيتعدّى لوحده، وأطول سلسلة بتفضل معروضة.
     ============================================================ */
  const MZ_ACT_KEY = 'mz_act_' + UID;
  const MZ_STUDY_HREF = /^(exam|homework|course|qraan|azkar|Kotop|din|hades)\.html/i;

  function mzKeyOf(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  /* الطرح بـ86400000 بيكسر في يوم تغيير التوقيت (٢٣ أو ٢٥ ساعة) فيتخطى يوم.
     الحساب بالتقويم مش بالملي ثانية. */
  function mzPrevDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1); }
  function mzDayBack(from, n) { return new Date(from.getFullYear(), from.getMonth(), from.getDate() - n); }
  function mzActLoad() {
    try { const a = JSON.parse(localStorage.getItem(MZ_ACT_KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []; }
    catch (e) { return []; }
  }
  function mzActAdd(k) {
    const a = mzActLoad();
    if (a.indexOf(k) < 0) { a.push(k); try { localStorage.setItem(MZ_ACT_KEY, JSON.stringify(a.slice(-400))); } catch (e) {} }
  }
  function mzStamp(v) {
    if (!v) return NaN;
    if (typeof v === 'number') return v;
    if (typeof v === 'object' && v.seconds) return v.seconds * 1000;
    return Date.parse(v);
  }
  function mzActiveDays() {
    const set = {};
    mzActLoad().forEach((k) => { set[k] = 1; });
    const add = (s) => { if (!s) return; const ms = mzStamp(s.submittedAt || s.correctedAt || s.createdAt); if (!isNaN(ms)) set[mzKeyOf(new Date(ms))] = 1; };
    (S.exsubs || []).forEach(add);
    if (S.hwsubs) Object.keys(S.hwsubs).forEach((k) => { const v = S.hwsubs[k]; if (v && (v.submitted || v.submittedAt)) add(v); });
    return set;
  }
  /* السلسلة الحالية: من النهاردة أو من إمبارح، والفراغ لحد يومين بيتعدّى */
  function mzRunTo(set, from, maxGap) {
    let n = 0, gap = 0, d = new Date(from);
    for (let i = 0; i < 400; i++) {
      if (set[mzKeyOf(d)]) { n++; gap = 0; }
      else { gap++; if (gap > maxGap) break; }
      d = mzPrevDay(d);
    }
    return n;
  }
  function mzCurrentStreak(set) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (set[mzKeyOf(today)]) return mzRunTo(set, today, 0);
    const y = mzPrevDay(today);
    if (set[mzKeyOf(y)]) return mzRunTo(set, y, 0);
    return 0;
  }
  function mzBestStreak(set) {
    /* الترتيب بالأرقام مش بالنص: المفتاح من غير صفر على الشمال فترتيب النص بيغلط */
    const ms = Object.keys(set)
      .map((k) => { const p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); })
      .filter((v) => !isNaN(v))
      .sort((a, b) => a - b);
    if (!ms.length) return 0;
    let best = 1, run = 1;
    for (let i = 1; i < ms.length; i++) {
      const diff = Math.round((ms[i] - ms[i - 1]) / 86400000);
      if (diff === 1) run++; else if (diff > 1) run = 1;   /* يوم فايت = السلسلة بتقطع */
      if (run > best) best = run;
    }
    return best;
  }
  function mzDaysWord(n) {
    if (n === 0) return 'لسه مفيش';
    if (n === 1) return 'يوم واحد';
    if (n === 2) return 'يومين';
    if (n <= 10) return AR(n) + ' أيام';
    return AR(n) + ' يوم';
  }
  function paintStreak() {
    const box = $c('cStreak'); if (!box) return;
    if (S.exams === null && S.hw === null && !mzActLoad().length) { $c('cStT').textContent = '…'; return; }
    const set = mzActiveDays();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tk = mzKeyOf(today);
    const cur = mzCurrentStreak(set);
    const best = Math.max(mzBestStreak(set), cur);
    const doneToday = !!set[tk];

    const t = $c('cStT'), s = $c('cStS'), b = $c('cStBest'), w = $c('cStWeek'), g = $c('cStGoal');
    if (t) t.textContent = cur > 0 ? mzDaysWord(cur) + (cur === 1 ? ' — بداية' : ' متتالية') : 'لسه مفيش سلسلة';
    if (s) s.textContent = cur > 0 ? (doneToday ? 'كمّل كده' : 'لسه فاضل خطوة النهاردة') : 'أول خطوة النهاردة وتبدأ';
    if (b) { if (best > 1 && best > cur) { b.hidden = false; b.textContent = 'أطول: ' + AR(best); } else b.hidden = true; }
    if (w) {
      let h = '';
      for (let i = 6; i >= 0; i--) {
        const d = mzDayBack(today, i);
        const k = mzKeyOf(d);
        h += '<span class="c-st-d' + (set[k] ? ' on' : '') + (i === 0 ? ' today' : '') + '">' + AR(d.getDate()) + '</span>';
      }
      w.innerHTML = h;
    }
    if (g) {
      g.className = 'c-st-goal' + (doneToday ? ' done' : '');
      g.innerHTML = doneToday
        ? '<i class="fas fa-circle-check"></i> فتحت النهاردة'
        : '<i class="fas fa-circle-dot"></i> لسه مفتحتش النهاردة';
    }
  }
  function wireStreak() {
    /* أي فتح لقسم مذاكرة من الصفحة = نشاط اليوم (محلي، صفر كتابة على السيرفر) */
    document.addEventListener('click', (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      const href = String(a.getAttribute('href') || '').replace(/^\.\//, '');
      if (!MZ_STUDY_HREF.test(href)) return;
      mzActAdd(mzKeyOf(new Date()));
      paintStreak();
    }, true);
  }
  /*MZ-STREAK-END*/

/*MZ-XP-START*/
  /* ============================================================
     المستوى والخبرة — 22 ديسمبر 2026
     مفيش أي صلة بالمحفظة: مفيش «نقطة» ولا «رصيد» ولا رقم بيتبص كفلوس.
     كله محسوب من حاجات الصفحة محمّلة أصلاً (تسليمات) + سجل الأيام المحلي.
     ============================================================ */
  const MZ_XP_HW = 10, MZ_XP_EXAM = 20, MZ_XP_TOP = 10, MZ_XP_DAY = 2, MZ_XP_PER = 50;

  function mzXpData() {
    let xp = 0, subs = 0, top = 0;
    (S.exsubs || []).forEach((s) => {
      if (!s || !s.examId) return;
      /* مستند «بداية المحاولة» مش تسليم: فتح الامتحان مكانش بياخد خبرة */
      if (s.isStartMarker) return;
      if (!s.submitted && !s.submittedAt) return;
      subs++; xp += MZ_XP_EXAM;
      const tot = Number(s.totalScore) || 0, sc = Number(s.score) || 0;
      if (s.corrected && tot > 0 && sc / tot >= 0.9) { top++; xp += MZ_XP_TOP; }
    });
    if (S.hwsubs) Object.keys(S.hwsubs).forEach((k) => {
      const v = S.hwsubs[k];
      if (v && (v.submitted || v.submittedAt)) { subs++; xp += MZ_XP_HW; }
    });
    const days = Object.keys(mzActiveDays()).length;
    xp += days * MZ_XP_DAY;
    return { xp: xp, subs: subs, top: top, days: days };
  }

  function paintLevel() {
    const box = $c('cLvl'); if (!box) return;
    if (S.exams === null && S.hw === null) return;
    const d = mzXpData();
    const lvl = Math.floor(d.xp / MZ_XP_PER) + 1;
    const inLvl = d.xp % MZ_XP_PER;
    const rem = MZ_XP_PER - inLvl;
    const best = mzBestStreak(mzActiveDays());

    const n = $c('cLvlNum'), t = $c('cLvlT'), s = $c('cLvlS'), bar = $c('cLvlBar'), bs = $c('cLvlBadges');
    if (n) n.textContent = AR(lvl);
    /* الجملة بتتحسب من نفس منحنى المستويات، فمش ممكن تكدب لو المنحنى اتغيّر */
    if (t) t.textContent = 'فاضل ' + AR(rem) + ' خبرة للمستوى ' + AR(lvl + 1);
    if (s) s.textContent = 'بتزيد لما تسلّم واجب أو تحل امتحان';
    if (bar) bar.style.width = Math.max(2, Math.round((inLvl / MZ_XP_PER) * 100)) + '%';
    if (bs) {
      const list = [
        { on: d.subs >= 1, ic: 'fa-check', tx: 'أول تسليم' },
        { on: d.subs >= 5, ic: 'fa-layer-group', tx: '5 تسليمات' },
        { on: best >= 7, ic: 'fa-fire', tx: 'أسبوع كامل' },
        { on: d.top >= 1, ic: 'fa-star', tx: 'امتحان بامتياز' }
      ];
      bs.innerHTML = list.map((b) =>
        '<span class="c-lvl-b' + (b.on ? ' on' : '') + '"><i class="fas ' + (b.on ? b.ic : 'fa-lock') + '"></i>' + esc(b.tx) + '</span>'
      ).join('');
    }
  }
  /*MZ-XP-END*/

  /* ---------- تشغيل ---------- */
  document.body.classList.add('c-body');
  renderGroups();
  wireSearch();
  mzSavedPaint();
  paintWallet();
  paintStats();
  if (S.savedAt) paintDateLine();
  wireDue();
  wireStreak();
  paintLevel();
  startData();

  try {
    const cb = loadCache(CACHE_KEYS.buttons);
    if (cb && Array.isArray(cb.data)) { if (cb.loaded) cfgLoaded = true; window.__cHomeButtons(cb.data); }
  } catch (e) {}

  /* ---------- «الجديد في ميزان» — كارت مرة واحدة لكل طالب ---------- */
  const MZ_NS_KEY = 'mz_whatsnew_v1_';
  function mzWhatsNew() {
    try {
      const box = $c('mzNs'), list = $c('mzNsList'), ok = $c('mzNsOk');
      const hideBox = () => { try { if (box) { box.hidden = true; box.classList.remove('mz-ns-wait'); } } catch (e) {} };
      if (!UID) { hideBox(); return; }
      if (localStorage.getItem(MZ_NS_KEY + UID) === '1') { hideBox(); return; }
      /* أول زيارة: مفيش حاجة «جديدة» عليه، ما نزعجوش */
      if (!mzSeenGet()) { hideBox(); return; }
      if (!box || !list || !ok) return;

      /* بنسمّي بس الحاجات اللي هو فعلاً يقدر يستخدمها */
      const subs = [].concat(S.exsubs || [], Object.values(S.hwsubs || {}));
      const corrected = subs.filter((x) => x && x.corrected && Number(x.totalScore) > 0);
      const lostMarks = corrected.some((x) => Number(x.score) < Number(x.totalScore));
      const items = [
        ['fa-calendar-check', 'المطلوب مني', 'كل المواعيد في كارت واحد'],
        ['fa-magnifying-glass', 'بحث', 'دوّر على أي صفحة من هنا']
      ];
      if (lostMarks) items.push(['fa-rotate-left', 'مراجعة أخطائي', 'في صفحة النتائج']);
      if (subs.length) items.push(['fa-fire', 'سلسلة الأيام ومستواك', 'من شغلك']);
      if (items.length < 2) { hideBox(); return; }

      list.innerHTML = items.map((it) =>
        '<li><i class="fas ' + it[0] + '"></i><span><b>' + it[1] + '</b> — ' + it[2] + '</span></li>').join('');
      box.classList.remove('mz-ns-wait');
      box.hidden = false;
      ok.addEventListener('click', () => {
        box.classList.remove('mz-ns-wait');
        box.hidden = true;
        try { localStorage.setItem(MZ_NS_KEY + UID, '1'); } catch (e) {}
      });
    } catch (e) {}
  }
  setTimeout(mzWhatsNew, 600);

})();

