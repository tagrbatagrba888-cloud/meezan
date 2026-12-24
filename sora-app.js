
import { enqueueNotification } from './notifications-client.js';
import { mirrorUserPublic } from './user_public.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getFirestore, doc, onSnapshot, setDoc, getDoc, serverTimestamp, deleteDoc, collection, query, where, writeBatch, increment, deleteField, FieldPath
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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

const addrWidget = createAddressWidget($('editAddressMount'));
let lastAddrSig = null;

// ============================================================
// 🖼️ صور الحسابات المخزّنة في عدة مستندات Firestore (fsav:...)
// ============================================================
const __avCache = new Map();
function __avLoad(ptr) {
  if (__avCache.has(ptr)) return __avCache.get(ptr);
  const __pp = ptr.split(':'), __isM = __pp[0] === 'fsm';
  const [, col, uid, ver, n] = __pp;
  const __cnt = __isM ? (parseInt(__pp[2], 10) || 1) : (parseInt(n, 10) || 1);
  const p = Promise.all(Array.from({ length: __cnt }, (_, i) =>
    getDoc(__isM ? doc(db, 'post_media', `${__pp[1]}_${i}`) : doc(db, col, `avatar_${uid}_${ver}_${i}`)).then(s => (s.exists() ? s.data().data : ''))
  )).then(parts => parts.join('')).catch(() => '');
  __avCache.set(ptr, p);
  return p;
}
function __avFix(img) {
  const src = img.getAttribute('src') || '';
  if (!(src.startsWith('fsav:') || src.startsWith('fsm:')) || img.__avBusy === src) return;
  img.__avBusy = src;
  img.removeAttribute('onerror');
  img.removeAttribute('src');
  __avLoad(src).then(d => { if (d) img.src = d; else if (img.closest('.mp-th')) img.style.display = 'none'; else if (img.parentNode) img.parentNode.innerHTML = '<i class="fas fa-user"></i>'; });
}
new MutationObserver((muts) => {
  for (const m of muts) {
    if (m.type === 'attributes') { if (m.target.tagName === 'IMG') __avFix(m.target); continue; }
    m.addedNodes.forEach(n => {
      if (n.nodeType !== 1) return;
      if (n.tagName === 'IMG') __avFix(n);
      else n.querySelectorAll && n.querySelectorAll('img[src^="fsav:"],img[src^="fsm:"]').forEach(__avFix);
    });
  }
}).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });


// ============================================================
// 🔒 الحماية
// ============================================================
if (sessionStorage.getItem('meezan_logged_in') !== 'true') {
  window.location.replace('login.html');
}

// ✅ userId في الـ global scope — مهم جداً
const userId = sessionStorage.getItem('meezan_user_id');
const userRole = sessionStorage.getItem('meezan_role') || 'student';

/* back gesture works: no new history entry; only guard when the session is gone */
window.addEventListener('popstate', () => {
  if (sessionStorage.getItem('meezan_logged_in') !== 'true') window.location.replace('login.html');
});

// ============================================================
// 📦 الكاش المحلي (localStorage)
// ============================================================
const CACHE_KEYS = {
  user:       'meezan_sora_user',
  exams:      'meezan_sora_exams',
  examSubs:   'meezan_sora_examSubs',
  homeworks:  'meezan_sora_homeworks',
  hwSubs:     'meezan_sora_hwSubs',
  categories: 'meezan_sora_categories',
  dom:        'meezan_sora_dom'
};

function loadCache(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function saveCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ data, _cachedAt: Date.now() }));
  } catch (e) {}
}

function clearSoraCache() {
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

function decryptPassword(encrypted) {
  if (!encrypted) return '';
  try {
    const decoded = decodeURIComponent(escape(atob(encrypted)));
    return xorEncrypt(decoded, SECRET_KEY);
  } catch (e) { return ''; }
}

// ============================================================
// 📊 الحالة العامة
// ============================================================
let currentUser = null;
let collectionName = userRole === 'teacher' ? 'teachers' : 'users';

let allExams = [];
let allExamSubs = [];
let allHomeworks = [];
let allHwSubs = [];
let allCategories = [];

let pendingAvatarType = 'url';
let uploadedAvatarBase64 = '';
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 ميجا

let blockTriggered = false;

// ============================================================
// ⚡ تطبيق البيانات من الكاش فوراً
// ============================================================
function applyFromCache() {
  let hasAnything = false;

  try {
    // 1. المستخدم
    const cUser = loadCache(CACHE_KEYS.user);
    if (cUser && cUser.data && cUser.data.user) {
      const u = cUser.data.user;
      if (String(u.id) === String(userId)) {
        currentUser = u;
        console.log('⚡ user from cache:', u.fullName);
        renderUser(u);
        hasAnything = true;
      }
    }

    // 2. الامتحانات
    const cEx = loadCache(CACHE_KEYS.exams);
    if (cEx && Array.isArray(cEx.data)) {
      allExams = cEx.data;
      console.log(`⚡ ${allExams.length} exams from cache`);
      hasAnything = true;
    }

    // 3. تسليمات الامتحانات
    const cExSubs = loadCache(CACHE_KEYS.examSubs);
    if (cExSubs && Array.isArray(cExSubs.data)) {
      allExamSubs = cExSubs.data;
      hasAnything = true;
    }

    // 4. الواجبات
    const cHw = loadCache(CACHE_KEYS.homeworks);
    if (cHw && Array.isArray(cHw.data)) {
      allHomeworks = cHw.data;
      console.log(`⚡ ${allHomeworks.length} homeworks from cache`);
      hasAnything = true;
    }

    // 5. تسليمات الواجبات
    const cHwSubs = loadCache(CACHE_KEYS.hwSubs);
    if (cHwSubs && Array.isArray(cHwSubs.data)) {
      allHwSubs = cHwSubs.data;
      hasAnything = true;
    }

    // 6. الفئات
    const cCats = loadCache(CACHE_KEYS.categories);
    if (cCats && Array.isArray(cCats.data)) {
      allCategories = cCats.data;
      updateGradeSelect();
      hasAnything = true;
    }

    if (hasAnything && currentUser) {
      renderStats();
      console.log('⚡ applyFromCache → render done');
    } else if (hasAnything) {
      console.log('⚡ applyFromCache → data cached, waiting for user');
    } else {
      console.log('📭 no cache yet');
    }
  } catch (e) {
    console.error('applyFromCache error:', e);
  }
}

// ============================================================
// 💬 Toast
// ============================================================
let toastTimeout;
function showToast(text, type = 'success') {
  const toast = $('toast');
  const icon = $('toastIcon');
  if (!toast || !icon) return;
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
      cancelText = 'إلغاء',
      okType = 'primary'
    } = options;

    const modal = $('confirmModal');
    const iconEl = $('confirmIcon');
    const titleEl = $('confirmTitle');
    const msgEl = $('confirmMessage');
    const okBtn = $('confirmOk');
    const cancelBtn = $('confirmCancel');

    iconEl.className = 'modal-icon';
    if (iconType === 'warning') iconEl.classList.add('warning');
    if (iconType === 'danger') iconEl.classList.add('danger');
    iconEl.innerHTML = `<i class="fas ${icon}"></i>`;

    titleEl.textContent = title;
    msgEl.innerHTML = message;

    okBtn.className = 'btn btn-confirm';
    if (okType === 'warning') okBtn.classList.add('warning');
    if (okType === 'danger') okBtn.classList.add('danger');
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
// 🌙 المظهر
// ============================================================
const savedTheme = localStorage.getItem('meezan_theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeOptions(savedTheme);

document.querySelectorAll('.theme-option').forEach(btn => {
  btn.addEventListener('click', () => {
    const choice = btn.dataset.themeChoice;
    document.documentElement.setAttribute('data-theme', choice);
    localStorage.setItem('meezan_theme', choice);
    updateThemeOptions(choice);
    showToast(choice === 'dark' ? 'تم تفعيل الوضع الليلي ✓' : 'تم تفعيل الوضع النهاري ✓', 'success');
  });
});

function updateThemeOptions(theme) {
  document.querySelectorAll('.theme-option').forEach(btn => {
    if (btn.dataset.themeChoice === theme) btn.classList.add('active');
    else btn.classList.remove('active');
  });
}

// ============================================================
// 👁️ عرض/إخفاء كلمة السر
// ============================================================
$('togglePassword').addEventListener('click', () => {
  const inp = $('editPassword');
  const icon = $('eyeIcon');
  const isPwd = inp.type === 'password';
  inp.type = isPwd ? 'text' : 'password';
  icon.className = isPwd ? 'fas fa-eye-slash' : 'fas fa-eye';
});

// ============================================================
// 📡 Listener 1: بيانات المستخدم
// ============================================================
function startUserListener() {
  onSnapshot(doc(db, collectionName, 'all'), (snap) => {
    try {
      if (!snap.exists()) return;

      const items = snap.data().items || [];
      const user = items.find(u => String(u.id) === String(userId));

      if (!user) {
        if (!blockTriggered) {
          blockTriggered = true;
          showToast('تم حذف حسابك — جاري الخروج...', 'error');
          setTimeout(forceLogout, 2000);
        }
        return;
      }

      // 🚫 أي تعطيل = تسجيل خروج فوري (حتى لو انتهت مدته لاحقاً)
      const loginAt = Number(sessionStorage.getItem('meezan_login_at') || 0);
      const forceAt = user.forceLogoutAt ? new Date(user.forceLogoutAt).getTime() : 0;
      if (user.isDisabled === true || (forceAt && forceAt > loginAt)) {
        if (!blockTriggered) {
          blockTriggered = true;
          try { document.documentElement.style.visibility = 'hidden'; } catch (e) {}
          if (user.isDisabled === true) { try { sessionStorage.setItem('meezan_logout_reason', 'disabled'); } catch (e) {} }
          forceLogout();
        }
        return;
      }

      currentUser = user;
      saveCache(CACHE_KEYS.user, { user });
      renderUser(user);

    } catch (e) {
      console.error('user listener error:', e);
    }
  }, (err) => console.log('user error:', err.message));
}

// ============================================================
// 📡 Listener 2: قائمة الفئات (الفرق)
// ============================================================
function startCategoriesListener() {
  const collection = userRole === 'teacher' ? 'teachers' : 'users';

  onSnapshot(doc(db, collection, 'categories'), (snap) => {
    try {
      if (snap.exists()) {
        allCategories = snap.data().items || [];
        saveCache(CACHE_KEYS.categories, allCategories);
        updateGradeSelect();
      }
    } catch (e) {
      console.error('categories error:', e);
    }
  }, (err) => console.log('categories error:', err.message));
}

function updateGradeSelect() {
  const select = $('editGrade');
  if (!select) return;

  const currentValue = select.value || (currentUser?.grade || '');

  select.innerHTML = '<option value="">— اختر —</option>';

  allCategories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });

  // لو فيه قيمة حالية، اخترها (أو أضفها لو غير موجودة)
  if (currentValue) {
    if (!allCategories.includes(currentValue)) {
      const opt = document.createElement('option');
      opt.value = currentValue;
      opt.textContent = currentValue;
      select.appendChild(opt);
    }
    select.value = currentValue;
  }
}

// ============================================================
// 📡 Listener 3: الامتحانات
// ============================================================
function startExamsListener() {
  onSnapshot(doc(db, 'exams', 'all'), (snap) => {
    try {
      if (snap.exists()) {
        allExams = snap.data().items || [];
      } else {
        allExams = [];
      }
      saveCache(CACHE_KEYS.exams, allExams);
      if (currentUser) renderStats();
    } catch (e) {
      console.error('exams error:', e);
    }
  }, (err) => console.log('exams error:', err.message));
}

// ============================================================
// 📡 Listener 4: تسليمات الامتحانات
// ============================================================
function startExamSubsListener() {
  onSnapshot(collection(db, 'exam_subs'), (qs) => {
    try {
      allExamSubs = qs.docs.map(d => d.data());
      saveCache(CACHE_KEYS.examSubs, allExamSubs);
      if (currentUser) renderStats();
    } catch (e) { console.error('exam_subs error:', e); }
  }, (err) => console.log('exam_subs error:', err.message));
}

// ============================================================
// 📡 Listener 5: الواجبات
// ============================================================
function startHomeworksListener() {
  onSnapshot(doc(db, 'homeworks', 'all'), (snap) => {
    try {
      if (snap.exists()) {
        allHomeworks = snap.data().items || [];
      } else {
        allHomeworks = [];
      }
      saveCache(CACHE_KEYS.homeworks, allHomeworks);
      if (currentUser) renderStats();
    } catch (e) {
      console.error('homeworks error:', e);
    }
  }, (err) => console.log('homeworks error:', err.message));
}

// ============================================================
// 📡 Listener 6: تسليمات الواجبات
// ============================================================
function startHwSubsListener() {
  onSnapshot(collection(db, 'homework_subs'), (qs) => {
    try {
      allHwSubs = qs.docs.map(d => d.data());
      saveCache(CACHE_KEYS.hwSubs, allHwSubs);
      if (currentUser) renderStats();
    } catch (e) { console.error('hw_subs error:', e); }
  }, (err) => console.log('hw_subs error:', err.message));
}

// ============================================================
// 🎨 عرض بيانات المستخدم
// ============================================================
function renderUser(user) {
  if (!user) return;
  const __sg = JSON.stringify(user);
  if (window.__mzUserSig === __sg) return;   // نفس البيانات: لا تعيد الرسم
  window.__mzUserSig = __sg;

  try {
    const fullName = user.fullName || user.username || 'مستخدم جديد';

    // الصورة الكبيرة
    updateAvatarBig(user);

    // الاسم واليوزر
    $('avatarName').textContent = fullName;
    const __un = user.username || '';
    $('avatarUsername').textContent = __un ? '@' + __un : '';
    $('avatarUsername').style.display = __un ? '' : 'none';

    // الدور
    const isTeacher = userRole === 'teacher';
    $('roleText').textContent = isTeacher ? 'حساب معلم' : 'حساب طالب';

    const roleBadgeIcon = $('roleBadge').querySelector('i');
    if (roleBadgeIcon) {
      roleBadgeIcon.className = isTeacher ? 'fas fa-chalkboard-user' : 'fas fa-user-graduate';
    }

    // الفرقة / المادة
    if (user.grade) {
      $('gradeText').textContent = user.grade;
    } else {
      $('gradeText').textContent = 'غير محدد';
    }

    // تسمية حقل الفرقة
    $('editGradeLabel').textContent = isTeacher ? 'المادة الدراسية' : 'الفرقة الدراسية';

    // الحقول القابلة للتعديل
    $('editFullName').value = user.fullName || '';
    $('editUsername').value = user.username || '';
    $('editPassword').value = decryptPassword(user.passwordEncrypted) || '';

    // ضع قيمة الفرقة في القائمة المنسدلة
    const gradeSelect = $('editGrade');
    if (gradeSelect) {
      if (user.grade) {
        if (!allCategories.includes(user.grade)) {
          const opt = document.createElement('option');
          opt.value = user.grade;
          opt.textContent = user.grade;
          gradeSelect.appendChild(opt);
        }
        gradeSelect.value = user.grade;
      } else {
        gradeSelect.value = '';
      }
    }

    // العنوان (يتحدّث فقط لو تغيّر فعلاً حتى لا يُفقد ما يكتبه المستخدم)
    const addrSig = [user.governorate, user.center, user.village, user.addressDetails].join('|');
    if (addrSig !== lastAddrSig) {
      lastAddrSig = addrSig;
      addrWidget.setValue({ governorate: user.governorate, center: user.center, village: user.village, addressDetails: user.addressDetails });
    }

    // الحقول المقفلة
    $('lockNidValue').textContent = user.nationalId || 'غير مسجل';
    $('lockBirthValue').textContent = user.birthDate ? formatDateOnly(user.birthDate) : 'غير مسجل';
    $('lockPhoneValue').textContent = user.phone || 'غير مسجل';
    $('lockGenderValue').textContent = userGenderLabel(user);
    $('lockEmailValue').textContent = user.email || 'غير مسجل';

    // الإحصائيات
    renderStats();

    // زر حذف الصورة
    $('avatarRemoveBtn').style.display = user.avatarUrl ? 'inline-flex' : 'none';

  } catch (e) {
    console.error('renderUser error:', e);
  }
}

// ============================================================
// 🖼️ تحديث الصورة الكبيرة
// ============================================================
function updateAvatarBig(user) {
  const big = $('avatarBig');
  if (!big) return;

  if (user.avatarUrl) {
    big.innerHTML = `<img src="${user.avatarUrl}" alt="${user.fullName || ''}" onerror="this.parentNode.innerHTML='<i class=\\'fas fa-user\\'></i>'">`;
  } else {
    const name = user.fullName || user.username || 'مستخدم';
    const firstChar = (name || '؟').charAt(0).toUpperCase();
    big.innerHTML = `<span>${firstChar}</span>`;
  }
}

// ============================================================
// 📊 الإحصائيات — من البيانات الفعلية
// ============================================================
function renderStats() {
  if (!currentUser) return;
  const __ss = JSON.stringify([currentUser.code, currentUser.grade, allExams, allExamSubs, allHomeworks, allHwSubs]);
  if (window.__mzStatSig === __ss) return;   // لا تغيير: لا تعيد الرسم
  window.__mzStatSig = __ss;

  try {
    // 1. الكود الشخصي
    $('statCode').textContent = currentUser.code || '—';

    const userGrade = currentUser.grade || '';

    // ✅ 2. الامتحانات المتاحة للطالب
    const availableExams = allExams.filter(e => 
      e.status === 'published' && (!e.grade || e.grade === userGrade)
    );
    const availableExamIds = new Set(availableExams.map(e => e.id));

    // ✅ 3. الامتحانات المكتملة من الطالب — فقط من المتاحة
    const completedExams = allExamSubs.filter(s => 
      String(s.userId) === String(userId) && 
      s.submitted === true &&
      availableExamIds.has(s.examId)
    );

    $('statExams').innerHTML = `${completedExams.length} <small>/ ${availableExams.length}</small>`;

    // ✅ 4. الواجبات المتاحة للطالب
    const availableHomeworks = allHomeworks.filter(h =>
      h.status === 'published' && (!h.grade || h.grade === userGrade)
    );
    const availableHwIds = new Set(availableHomeworks.map(h => h.id));

    // ✅ 5. الواجبات المكتملة
    const completedHomeworks = allHwSubs.filter(s =>
      String(s.userId) === String(userId) && 
      s.submitted === true &&
      availableHwIds.has(s.homeworkId)
    );

    $('statHomework').innerHTML = `${completedHomeworks.length} <small>/ ${availableHomeworks.length}</small>`;

    // ✅ 6. نسبة التفوق
    const totalItems = availableExams.length + availableHomeworks.length;
    const completedItems = completedExams.length + completedHomeworks.length;
    const rate = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    $('excellenceValue').innerHTML = `${rate}<small>%</small>`;
    $('excellenceFill').style.width = rate + '%';

    // 7. النص
    let text = 'لم تبدأ بعد';
    if (totalItems === 0) {
      text = 'لا توجد امتحانات أو واجبات متاحة لفرقتك';
    } else if (rate === 0) {
      text = 'لم تبدأ بعد — ابدأ الآن!';
    } else if (rate > 0 && rate < 30) {
      text = 'تحتاج إلى مزيد من الجهد';
    } else if (rate >= 30 && rate < 50) {
      text = 'بداية جيدة — استمر';
    } else if (rate >= 50 && rate < 70) {
      text = 'أداء جيد — يمكنك الأفضل';
    } else if (rate >= 70 && rate < 85) {
      text = 'أداء ممتاز — استمر';
    } else if (rate >= 85 && rate < 100) {
      text = 'ممتاز — اقتربت من الكمال';
    } else if (rate === 100) {
      text = '🎉 تفوق كامل — أنت رائع!';
    }

    $('excellenceText').textContent = text;

    console.log('📊 stats updated:', {
      availableExams: availableExams.length,
      completedExams: completedExams.length,
      availableHomeworks: availableHomeworks.length,
      completedHomeworks: completedHomeworks.length,
      rate
    });

  } catch (e) {
    console.error('renderStats error:', e);
  }
}

function formatDateOnly(dateStr) {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('ar-EG-u-nu-latn', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  } catch (e) { return dateStr; }
}

// ============================================================
// 💾 حفظ المعلومات القابلة للتعديل
// ============================================================
$('saveInfoBtn').addEventListener('click', async () => {
  if (!currentUser) return;

  const newFullName = cleanInput($('editFullName').value);
  const newUsername = cleanInput($('editUsername').value);
  const newPassword = cleanInput($('editPassword').value);
  const newGrade = $('editGrade').value;

  if (!newFullName || newFullName.length < 3) {
    return showToast('الاسم الكامل يجب أن يكون 3 أحرف على الأقل', 'error');
  }
  if (!newUsername || newUsername.length < 3) {
    return showToast('اسم المستخدم يجب أن يكون 3 أحرف على الأقل', 'error');
  }
  if (!/^[a-zA-Z0-9_.\u0600-\u06FF]+$/.test(newUsername)) {
    return showToast('اسم المستخدم يحتوي على أحرف غير مسموحة', 'error');
  }
  if (!newPassword || newPassword.length < 6) {
    return showToast('كلمة السر يجب أن تكون 6 أحرف على الأقل', 'error');
  }
  if (!newGrade) {
    return showToast('الرجاء اختيار ' + (userRole === 'teacher' ? 'المادة الدراسية' : 'الفرقة الدراسية'), 'error');
  }

  const addrErr = addrWidget.validate();
  if (addrErr) return showToast(addrErr, 'error');
  const newAddr = addrWidget.getValue();
  const addrSame =
    newAddr.governorate === (currentUser.governorate || '') &&
    newAddr.center === (currentUser.center || '') &&
    newAddr.village === (currentUser.village || '') &&
    newAddr.addressDetails === (currentUser.addressDetails || '');

  const currentPassword = decryptPassword(currentUser.passwordEncrypted) || '';
  const noChange = addrSame &&
    newFullName === (currentUser.fullName || '') &&
    newUsername.toLowerCase() === (currentUser.username || '').toLowerCase() &&
    newPassword === currentPassword &&
    newGrade === (currentUser.grade || '');

  if (noChange) {
    return showToast('لا يوجد تعديلات جديدة', 'warning');
  }

  const confirmed = await showConfirm({
    title: 'حفظ التعديلات',
    message: 'هل تريد حفظ التعديلات على بياناتك؟',
    icon: 'fa-save',
    okText: 'حفظ',
    cancelText: 'إلغاء'
  });
  if (!confirmed) return;

  const btn = $('saveInfoBtn');
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';

  try {
    await addrWidget.commit();
    const snap = await getDoc(doc(db, collectionName, 'all'));

    if (!snap.exists()) throw new Error('لم يتم العثور على البيانات');

    const items = snap.data().items || [];

    if (newUsername.toLowerCase() !== (currentUser.username || '').toLowerCase()) {
      const dup = items.find(u =>
        u.id !== currentUser.id &&
        (u.username || '').toLowerCase() === newUsername.toLowerCase()
      );
      if (dup) {
        btn.disabled = false;
        btn.innerHTML = originalHTML;
        return showToast('اسم المستخدم موجود بالفعل', 'error');
      }
    }

    const idx = items.findIndex(u => u.id === currentUser.id);
    if (idx === -1) throw new Error('لم يتم العثور على حسابك');

    items[idx] = {
      ...items[idx],
      fullName: newFullName,
      username: newUsername,
      passwordEncrypted: encryptPassword(newPassword),
      grade: newGrade,
      ...newAddr,
      updatedAt: new Date().toISOString()
    };

    await setDoc(doc(db, collectionName, 'all'), {
      items,
      updatedAt: serverTimestamp()
    });

    mirrorUserPublic(db, items, currentUser.id).catch(() => {});

    sessionStorage.setItem('meezan_username', newUsername);
    const userData = JSON.parse(sessionStorage.getItem('meezan_user_data') || '{}');
    userData.fullName = newFullName;
    userData.username = newUsername;
    sessionStorage.setItem('meezan_user_data', JSON.stringify(userData));

    showToast('تم حفظ التعديلات بنجاح ✓', 'success');

  } catch (err) {
    console.error(err);
    showToast('حدث خطأ: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
});

// ============================================================
// 🔒 الأزرار المقفلة
// ============================================================
document.querySelectorAll('.locked-btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    const field = btn.dataset.field;

    const fieldNames = {
      nationalId: 'الرقم القومي',
      birthDate: 'تاريخ الميلاد',
      phone: 'رقم الهاتف',
      gender: 'الجنس',
      email: 'البريد الإلكتروني'
    };

    const name = fieldNames[field] || 'هذه المعلومة';

    const confirmed = await showConfirm({
      title: 'تواصل مع الدعم',
      message: `لا يمكنك تعديل <strong>"${name}"</strong> بنفسك.<br><br>لتغيير هذه المعلومة، تواصل مع الدعم الفني.`,
      icon: 'fa-headset',
      iconType: 'warning',
      okText: 'الذهاب للدعم',
      cancelText: 'إلغاء',
      okType: 'warning'
    });

    if (confirmed) {
      window.location.href = 'daam.html';
    }
  });
});

// ============================================================
// 🖼️ تغيير الصورة
// ============================================================
$('avatarEditBtn').addEventListener('click', openAvatarModal);
$('avatarChangeBtn').addEventListener('click', openAvatarModal);

function openAvatarModal() {
  if (!currentUser) return;

  pendingAvatarType = 'url';
  uploadedAvatarBase64 = '';

  document.querySelectorAll('.avatar-tab').forEach(t => t.classList.remove('active'));
  document.querySelector('.avatar-tab[data-avatar-type="url"]').classList.add('active');
  document.querySelectorAll('.avatar-tab-content').forEach(c => c.classList.remove('active'));
  $('avatarType-url').classList.add('active');

  if (currentUser.avatarUrl && !currentUser.avatarUrl.startsWith('data:') && !currentUser.avatarUrl.startsWith('fsav:')) {
    $('avatarUrlInput').value = currentUser.avatarUrl;
  } else {
    $('avatarUrlInput').value = '';
  }
  $('avatarFileInput').value = '';
  $('avatarUploadStatus').style.display = 'none';

  updateAvatarPreview(currentUser.avatarUrl || '');

  $('avatarModal').classList.add('show');
}

function updateAvatarPreview(url) {
  const preview = $('avatarPreviewBig');
  if (url) {
    preview.innerHTML = `<img src="${url}" alt="Preview" onerror="this.parentNode.innerHTML='<i class=\\'fas fa-user\\'></i>'">`;
  } else {
    const name = currentUser?.fullName || currentUser?.username || 'مستخدم';
    const firstChar = (name || '؟').charAt(0).toUpperCase();
    preview.innerHTML = `<span>${firstChar}</span>`;
  }
}

document.querySelectorAll('.avatar-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const type = tab.dataset.avatarType;
    pendingAvatarType = type;

    document.querySelectorAll('.avatar-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.avatar-tab-content').forEach(c => c.classList.remove('active'));
    $(`avatarType-${type}`).classList.add('active');

    if (type === 'url') {
      const url = cleanInput($('avatarUrlInput').value);
      updateAvatarPreview(url);
    } else if (type === 'upload') {
      if (uploadedAvatarBase64) updateAvatarPreview(uploadedAvatarBase64);
      else updateAvatarPreview('');
    }
  });
});

$('avatarUrlInput').addEventListener('input', () => {
  if (pendingAvatarType === 'url') {
    const url = cleanInput($('avatarUrlInput').value);
    updateAvatarPreview(url);
  }
});

$('avatarFileInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    e.target.value = '';
    return showToast('الملف يجب أن يكون صورة', 'error');
  }
  if (file.size > MAX_AVATAR_BYTES) {
    e.target.value = '';
    return showToast('حجم الصورة أكبر من 2MB', 'error');
  }

  const reader = new FileReader();
  reader.onload = (ev) => {
    uploadedAvatarBase64 = ev.target.result;
    $('avatarUploadStatus').textContent = `✅ تم تحميل: ${file.name}`;
    $('avatarUploadStatus').style.display = 'block';
    updateAvatarPreview(uploadedAvatarBase64);
  };
  reader.readAsDataURL(file);
});

$('avatarCancel').addEventListener('click', () => {
  $('avatarModal').classList.remove('show');
});
$('avatarModal').addEventListener('click', (e) => {
  if (e.target === $('avatarModal')) $('avatarModal').classList.remove('show');
});

// ضغط الصورة (حتى 640px) ثم تقسيمها على عدة مستندات منفصلة داخل Firestore
function compressDataUrl(dataUrl, maxDim = 640, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const out = c.toDataURL('image/jpeg', quality);
      if (!out || out.length < 100) return reject(new Error('تعذّر معالجة الصورة'));
      resolve(out);
    };
    img.onerror = () => reject(new Error('تعذّر قراءة الصورة'));
    img.src = dataUrl;
  });
}

async function saveAvatarToDocs(dataUrl) {
  const data = await compressDataUrl(dataUrl);
  const CHUNK = 600000; // أقل بكثير من حد 1MB للمستند
  const parts = [];
  for (let i = 0; i < data.length; i += CHUNK) parts.push(data.slice(i, i + CHUNK));
  const ver = Date.now();
  await Promise.all(parts.map((part, i) =>
    setDoc(doc(db, collectionName, `avatar_${currentUser.id}_${ver}_${i}`), { data: part, i, userId: currentUser.id, updatedAt: serverTimestamp() })
  ));
  return `fsav:${collectionName}:${currentUser.id}:${ver}:${parts.length}`;
}

$('avatarSave').addEventListener('click', async () => {
  if (!currentUser) return;

  let finalUrl = '';

  if (pendingAvatarType === 'url') {
    finalUrl = cleanInput($('avatarUrlInput').value);
    if (!finalUrl) {
      return showToast('الرجاء إدخال رابط الصورة', 'error');
    }
    // صورة base64 مكتوبة في خانة الرابط بتتحفظ جوّه users/all وبتقرب المستند
    // من حده الأقصى (1MB). الصور من الجهاز ليها زر الرفع وبتتخزن مجزّأة.
    if (/^data:/i.test(finalUrl)) {
      return showToast('استخدم زر «رفع صورة» للصور من جهازك — الرابط هنا للصور على الإنترنت بس', 'error');
    }
    if (finalUrl.length > 300) {
      return showToast('الرابط طويل جدًا — استخدم زر «رفع صورة»', 'error');
    }
  } else if (pendingAvatarType === 'upload') {
    if (!uploadedAvatarBase64) {
      return showToast('الرجاء رفع صورة أولاً', 'error');
    }
    finalUrl = '__UPLOAD__';
  }

  const btn = $('avatarSave');
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';

  try {
    if (finalUrl === '__UPLOAD__') {
      finalUrl = await saveAvatarToDocs(uploadedAvatarBase64);
    }
    const snap = await getDoc(doc(db, collectionName, 'all'));

    if (!snap.exists()) throw new Error('لم يتم العثور على البيانات');

    const items = snap.data().items || [];
    const idx = items.findIndex(u => u.id === currentUser.id);
    if (idx === -1) throw new Error('لم يتم العثور على حسابك');

    items[idx] = {
      ...items[idx],
      avatarUrl: finalUrl,
      updatedAt: new Date().toISOString()
    };

    await setDoc(doc(db, collectionName, 'all'), {
      items,
      updatedAt: serverTimestamp()
    });

    mirrorUserPublic(db, items, currentUser.id).catch(() => {});

    $('avatarModal').classList.remove('show');
    showToast('تم حفظ الصورة ✓', 'success');

  } catch (err) {
    console.error(err);
    showToast('حدث خطأ: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
});

// ============================================================
// 🗑️ حذف الصورة
// ============================================================
$('avatarRemoveBtn').addEventListener('click', async () => {
  if (!currentUser) return;

  const confirmed = await showConfirm({
    title: 'حذف الصورة',
    message: 'هل تريد حذف صورة ملفك الشخصي؟',
    icon: 'fa-trash-can',
    iconType: 'danger',
    okText: 'حذف',
    cancelText: 'إلغاء'
  });
  if (!confirmed) return;

  try {
    const snap = await getDoc(doc(db, collectionName, 'all'));

    if (!snap.exists()) return;

    const items = snap.data().items || [];
    const idx = items.findIndex(u => u.id === currentUser.id);
    if (idx === -1) return;

    items[idx].avatarUrl = '';
    items[idx].updatedAt = new Date().toISOString();

    await setDoc(doc(db, collectionName, 'all'), {
      items,
      updatedAt: serverTimestamp()
    });

    mirrorUserPublic(db, items, currentUser.id).catch(() => {});

    showToast('تم حذف الصورة ✓', 'success');

  } catch (err) {
    console.error(err);
    showToast('حدث خطأ', 'error');
  }
});

// ============================================================
// 🚪 تسجيل الخروج
// ============================================================
$('logoutBtn').addEventListener('click', async () => {
  const confirmed = await showConfirm({
    title: 'تسجيل الخروج',
    message: 'هل تريد تسجيل الخروج من حسابك؟',
    icon: 'fa-sign-out-alt',
    iconType: 'warning',
    okText: 'خروج',
    cancelText: 'إلغاء',
    okType: 'warning'
  });

  if (!confirmed) return;
  forceLogout();
});

$('deleteAccBtn').addEventListener('click', async () => {
  if (!currentUser) return;
  const c1 = await showConfirm({ title: 'حذف الحساب', message: 'هل تريد حذف حسابك نهائياً؟<br>ستفقد بياناتك ونتائجك ولا يمكن التراجع.', icon: 'fa-user-xmark', iconType: 'danger', okText: 'نعم، متابعة', okType: 'danger' });
  if (!c1) return;
  const c2 = await showConfirm({ title: 'تأكيد أخير', message: '<b style="color:var(--error)">هذا هو التأكيد الأخير.</b><br>سيتم حذف حسابك فوراً وتسجيل خروجك. هل أنت متأكد تماماً؟', icon: 'fa-triangle-exclamation', iconType: 'danger', okText: 'احذف حسابي نهائياً', okType: 'danger' });
  if (!c2) return;
  const btn = $('deleteAccBtn'); btn.disabled = true;
  try {
    const ref = doc(db, collectionName, 'all'), snap = await getDoc(ref);
    const items = snap.exists() ? (snap.data().items || []) : [];
    const next = items.filter(u => String(u.id) !== String(currentUser.id));
    if (next.length === items.length) throw new Error('لم يتم العثور على حسابك');
    blockTriggered = true;
    await setDoc(ref, { items: next, updatedAt: serverTimestamp() });
    try { await deleteDoc(doc(db, 'user_access', String(currentUser.id))); } catch (e) {}
    showToast('تم حذف حسابك نهائياً', 'success');
    setTimeout(forceLogout, 1500);
  } catch (err) {
    blockTriggered = false;
    showToast('حدث خطأ: ' + err.message, 'error');
    btn.disabled = false;
  }
});

async function forceLogout() {
  if (window.__mzOut) return; window.__mzOut = true;
  const __tok = (() => { try { return localStorage.getItem('meezan_fcm_token'); } catch (e) { return null; } })();
  try { window.__mzLogoutStamp && window.__mzLogoutStamp(); } catch (e) {}
  try { window.__mzKillSession ? window.__mzKillSession() : sessionStorage.clear(); } catch (e) {}
  try { ['meezan_fcm_token', 'meezan_push_sig', 'meezan_persist', 'meezan_persist_v1', 'meezan_home_user_cache', 'meezan_home_buttons_cache', 'rsl_cfg', 'mz_last'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
  try { document.documentElement.style.visibility = 'hidden'; } catch (e) {}
  try { if (__tok) await Promise.race([deleteDoc(doc(db, 'push_tokens', __tok)).catch(() => {}), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
  try { clearSoraCache(); } catch (e) {}
  window.location.replace('login.html');
}

// ============================================================
// 🛡️ حماية
// ============================================================
window.addEventListener('pageshow', (e) => {
  if (e.persisted && sessionStorage.getItem('meezan_logged_in') !== 'true') {
    window.location.replace('login.html');
  }
});

// ============================================================
// 📰 منشوراتي + عدّاد المتابعين
// ============================================================
let mySocial = {};
let myPosts = [];
let myPostsLimit = 10;
const __tsd = (t) => t && t.toDate ? t.toDate() : (t && t.seconds ? new Date(t.seconds * 1000) : (t ? new Date(t) : null));
const __num = (n) => Number(n || 0).toLocaleString('ar-EG-u-nu-latn');
const __isPublished = (p) => (p.status || 'published') === 'published' && !p.isAd;

function renderSocialStats() {
  const pub = myPosts.filter(__isPublished).length;
  $('hsPosts').textContent = __num(pub);
  { const _s = Math.max(0, Number(mySocial.followersCount || 0) + Number(mySocial.followersAdj || 0)); $('hsFollowers').textContent = __num(window.__fcN ? window.__fcN('fw', _s) : _s); }
  { const _s = Math.max(0, Number(mySocial.followingCount || 0) + Number(mySocial.followingAdj || 0)); $('hsFollowing').textContent = __num(window.__fcN ? window.__fcN('fg', _s) : _s); }
  const __v = !!mySocial.verified;
  $('vbName').hidden = !__v;
  $('avVb').hidden = !__v;
}

function renderMyPosts() {
  const list = myPosts
    .filter(p => !p.isAd)
    .sort((a, b) => ((__tsd(b.createdAt) || 0) - (__tsd(a.createdAt) || 0)));
  $('mpCount').textContent = __num(list.length);
  const box = $('mpList');
  if (!list.length) {
    box.innerHTML = '<div class="mp-empty">لم تنشر أي منشور بعد<br><a href="post.html"><i class="fas fa-pen-to-square"></i> اكتب أول منشور</a></div>';
    return;
  }
  const stLabel = { pending: 'بانتظار المراجعة', rejected: 'مرفوض', hidden: 'مخفي' };
  const rows = list.slice(0, myPostsLimit).map(p => {
    const m = (p.media || [])[0];
    let th = '<i class="fas fa-align-right"></i>';
    if (m && m.type === 'image' && m.url) th = `<img src="${__escA(m.url)}" alt="" loading="lazy">`;
    else if (m && m.type === 'video') th = '<i class="fas fa-video"></i>';
    else if (m && m.type === 'audio') th = '<i class="fas fa-microphone-lines"></i>';
    else if (p.sharedPost) th = '<i class="fas fa-share"></i>';
    const text = (p.text || '').trim() || (m ? 'منشور بوسائط' : (p.sharedPost ? 'مشاركة منشور' : 'منشور'));
    const d = __tsd(p.createdAt);
    const when = d ? d.toLocaleDateString('ar-EG-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' }) : 'الآن';
    const st = (p.status || 'published') !== 'published' ? `<span class="mp-st">${stLabel[p.status] || 'غير منشور'}</span>` : '';
    return `<a class="mp-row" href="ard.html?id=${encodeURIComponent(p.id)}">
      <div class="mp-th">${th}</div>
      <div class="mp-body"><p>${__escA(text.slice(0, 140))}</p>
        <div class="mp-meta"><span><i class="far fa-clock"></i>${when}</span><span><i class="far fa-thumbs-up"></i>${__num(Object.keys(p.reactions || {}).length)}</span><span><i class="far fa-comment"></i>${__num(p.commentsCount || 0)}</span>${st}</div></div>
      <i class="fas fa-chevron-left mp-go"></i></a>`;
  }).join('');
  const __mpHtml = rows + (list.length > myPostsLimit ? `<button class="mp-more" id="mpMore">عرض المزيد (${__num(list.length - myPostsLimit)})</button>` : '');
  { const __t = document.createElement('template'); __t.innerHTML = __mpHtml; if (__t.innerHTML === box.innerHTML) { const __m = $('mpMore'); if (__m) __m.onclick = () => { myPostsLimit += 10; renderMyPosts(); }; return; } box.innerHTML = __mpHtml; }
  const more = $('mpMore');
  if (more) more.addEventListener('click', () => { myPostsLimit += 10; renderMyPosts(); });
}

function startSocialListener() {
  onSnapshot(doc(db, 'user_social', String(userId)), (snap) => {
    mySocial = snap.exists() ? snap.data() : {};
    renderSocialStats();
    if (FL.kind) flRender();
  }, (err) => console.log('social error:', err.message));
}

function startMyPostsListener() {
  onSnapshot(query(collection(db, 'posts'), where('authorId', '==', String(userId))), (snap) => {
    myPosts = snap.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
    renderSocialStats();
    renderMyPosts();
  }, (err) => console.log('posts error:', err.message));
}


/* ============================================================
   👥 قوائم المتابِعين / يتابع (مع إمكانية إلغاء المتابعة)
   المصدر: مجموعة follows + user_social (نفس نظام صفحة المنشورات)
   ============================================================ */
const FL={kind:null,A:new Set(),B:new Set(),un:[],q:'',f:{u:false,a:false,b:false}};
let flUM=null, flUMp=null;
const flEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flAr=n=>Number(n||0).toLocaleString('ar-EG-u-nu-latn');
const flNorm=s=>String(s||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
function flLoadUsers(){
  if(flUMp) return flUMp;
  flUMp=Promise.all(['users','teachers'].map(c=>getDoc(doc(db,c,'all')).then(s=>({c,items:s.exists()?(s.data().items||[]):[]})).catch(()=>({c,items:[]})))).then(r=>{
    const m={};
    r.forEach(({c,items})=>items.forEach(u=>{ const k=String(u.id); if(m[k])return;
      m[k]={name:u.fullName||u.name||u.username||'مستخدم',avatar:u.avatarUrl||u.avatar||'',sub:c==='teachers'?'معلم':(u.grade||'طالب')}; }));
    flUM=m; return m; });
  return flUMp; }
function flIds(){
  const t=String(FL_TARGET()), s=flTargetSoc()||{}, out=new Set(FL.A);
  FL.B.forEach(x=>out.add(x));
  if(FL.kind==='following') Object.keys(s.following||{}).forEach(k=>{ if(s.following[k]) out.add(String(k)); });
  out.delete(t); out.delete('meezan');
  return [...out]; }
function flRow(r){
  const id=r.id, u=r.u, name=r.name, mine=String(id)===String(FL_ME);
  const av=u&&u.avatar?`<img src="${flEsc(u.avatar)}" alt="" loading="lazy" onerror="this.style.display='none'">`:'';
  const inner=`<span class="fl-av"><b>${flEsc((name.trim().charAt(0))||'م')}</b>${av}</span><span class="fl-n"><b>${flEsc(name)}</b><small>${flEsc(u?u.sub:'')}</small></span>`;
  const link=u?`<a class="fl-i" href="${flEsc(flHref(id))}">${inner}</a>`:`<div class="fl-i">${inner}</div>`;
  let btn='';
  if(mine) btn='<span class="fl-me">أنت</span>';
  else{
    const on=flIsFol(id), own=flOwnList()&&FL.kind==='following';
    btn=`<button type="button" class="fl-b ${on?'on':''}" data-rid="${flEsc(id)}" data-on="${on?1:0}">${on?(own?'<i class="fas fa-user-minus"></i> إلغاء المتابعة':'<i class="fas fa-check"></i> متابَع'):'<i class="fas fa-plus"></i> متابعة'}</button>`; }
  return `<div class="fl-r">${link}${btn}</div>`; }
function flRender(){
  const ov=document.getElementById('flOv'); if(!ov||!ov.classList.contains('show')||!FL.kind) return;
  const L=ov.querySelector('#flL'), T=ov.querySelector('#flT');
  const loaded=FL.f.u&&FL.f.a&&(FL.kind==='following'||FL.f.b);
  const ids=flIds();
  T.textContent=(FL.kind==='following'?'يتابع':'المتابِعون')+(loaded?' ('+flAr(ids.length)+')':'');
  if(!loaded){ L.innerHTML='<div class="fl-e"><i class="fas fa-spinner fa-spin"></i> جارٍ التحميل…</div>'; return; }
  const um=flUM||{};
  let rows=ids.map(id=>{ const u=um[id]||null; return {id,u,name:u?u.name:'مستخدم غير متاح'}; });
  rows.sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  const q=flNorm(FL.q).trim(); if(q) rows=rows.filter(r=>flNorm(r.name).includes(q));
  ov.querySelector('.fl-s').style.display=ids.length>6?'':'none';
  if(!rows.length){ L.innerHTML='<div class="fl-e">'+(ids.length?'لا توجد نتائج مطابقة':(FL.kind==='following'?(flOwnList()?'أنت لا تتابع أحداً بعد':'لا يتابع أحداً بعد'):'لا يوجد متابِعون بعد'))+'</div>'; return; }
  L.innerHTML=rows.map(flRow).join(''); }
function flClose(){
  const ov=document.getElementById('flOv'); if(ov) ov.classList.remove('show');
  FL.un.forEach(f=>{ try{f()}catch(e){} }); FL.un=[]; FL.kind=null; document.body.style.overflow=''; }
function flOpen(kind){
  FL.un.forEach(f=>{ try{f()}catch(e){} }); FL.un=[];
  FL.kind=kind; FL.A=new Set(); FL.B=new Set(); FL.q=''; FL.f={u:false,a:false,b:kind==='following'};
  const t=String(FL_TARGET());
  let ov=document.getElementById('flOv');
  if(!ov){
    ov=document.createElement('div'); ov.id='flOv'; ov.className='fl-ov';
    ov.innerHTML='<div class="fl-box" role="dialog" aria-modal="true"><div class="fl-h"><b id="flT"></b><button type="button" class="fl-x" id="flX" aria-label="إغلاق"><i class="fas fa-xmark"></i></button></div><div class="fl-s"><i class="fas fa-magnifying-glass"></i><input id="flQ" type="search" placeholder="ابحث بالاسم…" autocomplete="off"></div><div class="fl-l" id="flL"></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click',e=>{ if(e.target===ov||e.target.closest('#flX')){ flClose(); return; } const b=e.target.closest('[data-rid]'); if(b) flToggle(b); });
    ov.querySelector('#flQ').addEventListener('input',e=>{ FL.q=e.target.value; flRender(); });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&ov.classList.contains('show')) flClose(); });
  }
  ov.querySelector('#flQ').value='';
  ov.classList.add('show'); document.body.style.overflow='hidden';
  flRender();
  flLoadUsers().then(()=>{ FL.f.u=true; flRender(); });
  const bad=k=>()=>{ FL.f[k]=true; flRender(); };
  if(kind==='following'){
    FL.un.push(onSnapshot(query(collection(db,'follows'),where('followerId','==',t)),s=>{ FL.A=new Set(); s.forEach(d=>{ const x=d.data(); if(x.followedId) FL.A.add(String(x.followedId)); }); FL.f.a=true; flRender(); },bad('a')));
  }else{
    FL.un.push(onSnapshot(query(collection(db,'follows'),where('followedId','==',t)),s=>{ FL.A=new Set(); s.forEach(d=>{ const x=d.data(); if(x.followerId) FL.A.add(String(x.followerId)); }); FL.f.a=true; flRender(); },bad('a')));
    FL.un.push(onSnapshot(query(collection(db,'user_social'),where(new FieldPath('following',t),'==',true)),s=>{ FL.B=new Set(); s.forEach(d=>FL.B.add(String(d.id))); FL.f.b=true; flRender(); },bad('b')));
  } }
async function flToggle(b){
  const rid=b.dataset.rid, on=b.dataset.on==='1'; if(b.disabled) return;
  if(on){ const nm=(flUM&&flUM[rid]&&flUM[rid].name)||'هذا المستخدم';
    if(!(await flConfirm('هل تريد إلغاء متابعة «'+nm+'»؟','إلغاء المتابعة'))) return; }
  b.disabled=true;
  try{ await flSetFollow(rid,!on); }
  catch(e){ console.error(e); flToast('تعذّر تنفيذ العملية','error'); }
  b.disabled=false; flRender(); }

const FL_ME=String(userId), FL_TARGET=()=>String(userId), flTargetSoc=()=>mySocial, flOwnList=()=>true;
let myFol={};
const flIsFol=t=>!!(myFol[t]||(mySocial.following||{})[t]);
const flHref=r=>'user.html?id='+encodeURIComponent(r);
const flToast=(t,ty)=>showToast(t,ty);
const flConfirm=(msg,ok)=>showConfirm({title:'إلغاء المتابعة',message:flEsc(msg),icon:'fa-user-minus',iconType:'danger',okText:ok,okType:'danger'});
async function flNotify(to,title,body,url){
  const me=String(userId); if(!me||!to||to===me||to==='meezan') return;
  const nid='notif_'+Date.now()+'_'+Math.random().toString(36).slice(2,7), now=new Date().toISOString(), myName=currentUser?.fullName||currentUser?.username||'مستخدم';
  try{
    await setDoc(doc(db,'notifications',nid),{id:nid,title,body,type:url?'page':'none',url:url||'',kind:'posts',mediaType:url?'page':'none',senderId:me,senderName:myName,createdAt:now,target:'custom',targetLabel:'المنشورات',recipients:[to]});
    await enqueueNotification(db, to, nid);
    fetch('https://vercel-server-nine-tau.vercel.app/api/send',{method:'POST',headers:{'Content-Type':'application/json','x-admin-key':'Meezan2026Secret'},body:JSON.stringify({notifId:nid,resend:false})}).catch(()=>{});
  }catch(e){} }
async function flSetFollow(t,want){
  const me=String(userId), b=writeBatch(db);
  b.set(doc(db,'user_social',me),{following:{[t]:want?true:deleteField()},followingCount:increment(want?1:-1)},{merge:true});
  b.set(doc(db,'user_social',t),{followersCount:increment(want?1:-1)},{merge:true});
  const fr=doc(db,'follows',me+'_'+t);
  if(want) b.set(fr,{followerId:me,followedId:t,by:'user',createdAt:serverTimestamp()}); else b.delete(fr);
  await b.commit();
  if(want) flNotify(t,'متابع جديد',`${currentUser?.fullName||currentUser?.username||'مستخدم'} بدأ بمتابعتك`,'user.html?id='+encodeURIComponent(me)); }
/* العدّادات من نفس مصدر القوائم (follows + following) عشان تطابق القائمة دائماً */
window.FLC = {A:null,B:null,M:null};
window.__fcN = (k, st) => { const C = window.FLC; if (k === 'fw') return (C.A && C.B) ? new Set([...C.A, ...C.B]).size : st; if (!C.M) return st; const s = new Set(C.M); Object.keys(mySocial.following || {}).forEach(t => { if (mySocial.following[t]) s.add(t); }); return s.size; };
onSnapshot(query(collection(db,'follows'),where('followedId','==',String(userId))),s=>{ FLC.A=new Set(); s.forEach(d=>{ const x=d.data(); if(x.followerId) FLC.A.add(String(x.followerId)); }); renderSocialStats(); },()=>{});
onSnapshot(query(collection(db,'user_social'),where(new FieldPath('following',String(userId)),'==',true)),s=>{ FLC.B=new Set(); s.forEach(d=>FLC.B.add(String(d.id))); renderSocialStats(); },()=>{});
/* حالة متابعتي من مجموعة follows (نفس صفحة المنشورات) */
onSnapshot(query(collection(db,'follows'),where('followerId','==',String(userId))),s=>{ myFol={}; s.forEach(d=>{ const x=d.data(); if(x.followedId) myFol[String(x.followedId)]=true; }); FLC.M=new Set(Object.keys(myFol)); renderSocialStats(); if(FL.kind) flRender(); },()=>{});
$('hsFollowersBtn').addEventListener('click',()=>flOpen('followers'));
$('hsFollowingBtn').addEventListener('click',()=>flOpen('following'));

// ============================================================
// 🚀 Init
// ============================================================

// ⚡ 1. اعرض من الكاش فوراً
applyFromCache();

requestAnimationFrame(() => document.body.classList.add('ready'));

// ⚡ 2. ابدأ listeners بالخلفية
startUserListener();
startCategoriesListener();
startExamsListener();
startExamSubsListener();
startHomeworksListener();
startHwSubsListener();
startSocialListener();
startMyPostsListener();


// ============================================================
// 👤 الجنس + مشاركة الملف + QR كود متغيّر كل 15 ثانية
// ============================================================
function normGenderKey(g) {
  const v = String(g == null ? '' : g).trim().toLowerCase();
  if (['male', 'm', 'ذكر', 'ولد', '1'].includes(v)) return 'male';
  if (['female', 'f', 'أنثى', 'انثى', 'أنثي', 'انثي', 'بنت', '2'].includes(v)) return 'female';
  return '';
}
function genderLabel(g) {
  const k = normGenderKey(g);
  if (k === 'male') return 'ذكر';
  if (k === 'female') return 'أنثى';
  const raw = String(g == null ? '' : g).trim();
  return raw ? raw : 'غير مسجل';
}
// النوع كما حدّده الأدمن (gender) ← sex ← استنتاج من الرقم القومي (الرقم الـ13: فردي = ذكر / زوجي = أنثى)
let genderProfiles = {};
function userGenderLabel(u) {
  u = u || {};
  // النوع يُقرأ من users/profiles (المحفوظ من الصفحة الرئيسية)
  const k = normGenderKey((genderProfiles[u.id] || {}).gender);
  return k ? genderLabel(k) : 'غير مسجل';
}
onSnapshot(doc(db, 'users', 'profiles'), (snap) => {
  genderProfiles = (snap.exists() && snap.data().map) || {};
  if (currentUser && $('lockGenderValue')) $('lockGenderValue').textContent = userGenderLabel(currentUser);
}, () => {});

const QR_DEFAULT_SEC = 15;             // القيمة الافتراضية لو الأدمن ما حدّدش
// إعدادات الـ QR بتيجي من الأدمن (users.html): qrFixed = ثابت / qrStepSec = مدة التغيير بالثواني
let qrGlobal = {};
onSnapshot(doc(db, 'settings', 'qr'), s => { qrGlobal = s.exists() ? s.data() : {}; try { const b = document.getElementById('qrShowBtn'); if (b) b.style.display = (qrGlobal.off === true) ? 'none' : ''; } catch (e) {} }, () => {});
function qrCfg(u) {
  u = u || currentUser || {};
  let s = Math.round(Number(u.qrStepSec));
  if (!(s >= 5)) s = Math.round(Number(qrGlobal.stepSec));
  if (!(s >= 5)) s = QR_DEFAULT_SEC;
  if (s > 604800) s = 604800;
  const qrFixedEff = (typeof u.qrFixed === "boolean") ? u.qrFixed : (qrGlobal.fixed !== false);
  return { fixed: qrFixedEff, step: s * 1000 };
}
function qrFmtDur(sec) {
  sec = Math.max(0, Math.round(sec));
  if (sec >= 86400) { const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600); return d + ' يوم' + (h ? ' و ' + h + ' ساعة' : ''); }
  if (sec >= 3600) { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h + ' ساعة' + (m ? ' و ' + m + ' دقيقة' : ''); }
  if (sec >= 60) { const m = Math.floor(sec / 60), r = sec % 60; return m + ' دقيقة' + (r ? ' و ' + r + ' ثانية' : ''); }
  return sec + ' ثانية';
}
const QR_SALT = 'MZN-QR-v1';           // لازم يكون نفس القيمة في user.html
function qrHash(str) {
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c; h1 = Math.imul(h1, 16777619);
    h2 = Math.imul(h2 ^ c, 2246822519); h2 ^= h2 >>> 13;
  }
  return ((h1 >>> 0).toString(36) + (h2 >>> 0).toString(36)).slice(0, 10);
}
const qrToken = (id, w) => qrHash(QR_SALT + '|' + id + '|' + w);

function profileUrl(extra) {
  return new URL('user.html?id=' + encodeURIComponent(userId) + (extra || ''), location.href).href;
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((res, rej) => {
    try {
      const t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(t); t.select();
      const ok = document.execCommand('copy');
      t.remove();
      ok ? res() : rej(new Error('copy failed'));
    } catch (e) { rej(e); }
  });
}

async function shareProfile() {
  const url = profileUrl();
  const name = (currentUser && (currentUser.fullName || currentUser.username)) || 'مستخدم';
  if (navigator.share) {
    try {
      await navigator.share({ title: 'MEEZAN | ' + name, text: 'الملف الشخصي لـ ' + name + ' على ميزان', url });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  try {
    await copyText(url);
    showToast('تم نسخ رابط الملف الشخصي', 'success');
  } catch (e) {
    showToast('تعذّر النسخ، الرابط: ' + url, 'error');
  }
}
$('shareProfileBtn').addEventListener('click', shareProfile);

// ---------- مكتبة QR (تتحمّل عند أول ضغطة فقط) ----------
let qrLibPromise = null;
function loadQRLib() {
  if (window.qrcode) return Promise.resolve();
  if (qrLibPromise) return qrLibPromise;
  const urls = [
    'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'
  ];
  qrLibPromise = new Promise((resolve, reject) => {
    let i = 0;
    const next = () => {
      if (i >= urls.length) return reject(new Error('qr lib'));
      const sc = document.createElement('script');
      sc.src = urls[i++];
      sc.onload = () => (window.qrcode ? resolve() : next());
      sc.onerror = () => { sc.remove(); next(); };
      document.head.appendChild(sc);
    };
    next();
  }).catch(e => { qrLibPromise = null; throw e; });
  return qrLibPromise;
}

// ---------- لوجو المنصة في منتصف الـ QR ----------
const QR_LOGO_SRC = 'meezan-logo.v1.webp';
let qrLogo = null;
(function () {
  const im = new Image();
  im.onload = () => { qrLogo = im; };
  im.src = QR_LOGO_SRC;
})();

function qrRoundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStyledQR(canvas, text) {
  const qr = qrcode(0, 'H');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 1;
  const total = n + quiet * 2;
  const css = canvas.clientWidth || 240;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = canvas.height = Math.round(css * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, css, css);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, css, css);

  const c = css / total;
  const grad = ctx.createLinearGradient(0, 0, css, css);
  grad.addColorStop(0, '#0B3D2E');
  grad.addColorStop(1, '#1E7A5A');

  // مساحة اللوجو في المنتصف (أقل من 5% من المساحة، والتصحيح H يتحمّل 30%)
  let logoMods = Math.floor(n * 0.22);
  if (logoMods % 2 === 0) logoMods++;
  const logoStart = (n - logoMods) / 2;
  const inLogo = (r, k) => r >= logoStart && r < logoStart + logoMods && k >= logoStart && k < logoStart + logoMods;
  const inFinder = (r, k) => (r < 7 && k < 7) || (r < 7 && k >= n - 7) || (r >= n - 7 && k < 7);

  // مربعات البيانات (مدوّرة)
  ctx.fillStyle = grad;
  ctx.beginPath();
  for (let r = 0; r < n; r++) {
    for (let k = 0; k < n; k++) {
      if (!qr.isDark(r, k) || inFinder(r, k) || inLogo(r, k)) continue;
      const x = (k + quiet) * c, y = (r + quiet) * c;
      qrRoundRect(ctx, x + c * 0.04, y + c * 0.04, c * 0.92, c * 0.92, c * 0.34);
    }
  }
  ctx.fill();

  // علامات الزوايا الثلاثة
  [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([r, k]) => {
    const x = (k + quiet) * c, y = (r + quiet) * c;
    ctx.fillStyle = '#0B3D2E';
    ctx.beginPath();
    qrRoundRect(ctx, x, y, 7 * c, 7 * c, 2.2 * c);
    qrRoundRect(ctx, x + c, y + c, 5 * c, 5 * c, 1.4 * c);
    ctx.fill('evenodd');
    ctx.fillStyle = '#145A43';
    ctx.beginPath();
    qrRoundRect(ctx, x + 2 * c, y + 2 * c, 3 * c, 3 * c, 1.0 * c);
    ctx.fill();
  });

  // اللوجو
  const lw = logoMods * c;
  const lx = (logoStart + quiet) * c, ly = (logoStart + quiet) * c;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  qrRoundRect(ctx, lx, ly, lw, lw, lw * 0.28);
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, c * 0.22);
  ctx.strokeStyle = '#C9A961';
  ctx.stroke();
  const pad = lw * 0.16;
  if (qrLogo) {
    ctx.save();
    ctx.beginPath();
    qrRoundRect(ctx, lx + pad, ly + pad, lw - pad * 2, lw - pad * 2, lw * 0.18);
    ctx.clip();
    ctx.drawImage(qrLogo, lx + pad, ly + pad, lw - pad * 2, lw - pad * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = '#0B3D2E';
    ctx.beginPath();
    qrRoundRect(ctx, lx + pad, ly + pad, lw - pad * 2, lw - pad * 2, lw * 0.18);
    ctx.fill();
    ctx.fillStyle = '#C9A961';
    ctx.font = '900 ' + Math.round(lw * 0.42) + 'px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('م', lx + lw / 2, ly + lw / 2 + lw * 0.03);
  }
}

// ---------- نافذة الـ QR ----------
let qrOv = null, qrTimer = null, qrWindow = -1;

function buildQROverlay() {
  if (qrOv) return qrOv;
  qrOv = document.createElement('div');
  qrOv.className = 'qr-ov';
  qrOv.innerHTML =
    '<div class="qr-card" role="dialog" aria-modal="true" aria-label="QR كود الملف الشخصي">' +
      '<button type="button" class="qr-x" id="qrClose" aria-label="إغلاق"><i class="fas fa-xmark"></i></button>' +
      '<div class="qr-head"><i class="fas fa-qrcode"></i><div><h3>QR كود ملفي الشخصي</h3><p>امسحه لعرض بياناتي على ميزان</p></div></div>' +
      '<div class="qr-body">' +
        '<div class="qr-frame"><canvas id="qrCanvas"></canvas><div class="qr-load" id="qrLoad"><i class="fas fa-spinner fa-spin"></i></div></div>' +
        '<div class="qr-name" id="qrName"></div>' +
        '<div class="qr-user" id="qrUser"></div>' +
        '<div class="qr-timer"><div class="qr-bar" id="qrBarWrap"><i id="qrBar"></i></div>' +
          '<span id="qrTxt"></span></div>' +
        '<div class="qr-note" id="qrNote"></div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(qrOv);
  qrOv.addEventListener('click', e => { if (e.target === qrOv) closeQR(); });
  qrOv.querySelector('#qrClose').addEventListener('click', closeQR);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && qrOv.classList.contains('show')) closeQR(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && qrOv.classList.contains('show')) qrTick(); });
  return qrOv;
}

function qrRender(w, fixed) {
  const canvas = $('qrCanvas');
  const url = fixed
    ? profileUrl('&q=f-' + qrToken(userId, 'fixed'))
    : profileUrl('&q=' + w.toString(36) + '-' + qrToken(userId, w));
  try {
    drawStyledQR(canvas, url);
    canvas.classList.remove('swap');
    void canvas.offsetWidth;
    canvas.classList.add('swap');
    $('qrLoad').hidden = true;
  } catch (e) {
    console.error('QR error:', e);
    showToast('تعذّر إنشاء الـ QR كود', 'error');
  }
}

function qrTick() {
  const cfg = qrCfg();
  const now = Date.now();
  const w = cfg.fixed ? 'fixed' : Math.floor(now / cfg.step);
  const sig = cfg.fixed ? 'fixed' : cfg.step + ':' + w;
  if (sig !== qrWindow) { qrWindow = sig; qrRender(w, cfg.fixed); }
  if (cfg.fixed) {
    $('qrBarWrap').style.display = 'none';
    $('qrTxt').innerHTML = '<i class="fas fa-lock"></i> الرمز ثابت ولا يتغير';
    $('qrNote').textContent = 'هذا الرمز ثابت وصالح دائمًا.';
    return;
  }
  const left = cfg.step - (now % cfg.step);
  $('qrBarWrap').style.display = '';
  $('qrBar').style.width = (left / cfg.step * 100).toFixed(1) + '%';
  $('qrTxt').innerHTML = '<i class="fas fa-rotate"></i> يتغير تلقائيًا بعد <b id="qrSec">' + qrFmtDur(Math.ceil(left / 1000)) + '</b>';
  $('qrNote').textContent = 'الرمز مؤقت وبيتجدد كل ' + qrFmtDur(cfg.step / 1000) + '، فلا يصلح لصورة قديمة منه.';
}

function closeQR() {
  clearInterval(qrTimer); qrTimer = null; qrWindow = -1;
  if (qrOv) qrOv.classList.remove('show');
  document.body.style.overflow = '';
}

async function openQR() {
  if (!currentUser) { showToast('انتظر لحظة حتى تُحمَّل بياناتك', 'error'); return; }
  const btn = $('qrShowBtn');
  btn.disabled = true;
  try {
    await loadQRLib();
  } catch (e) {
    btn.disabled = false;
    showToast('تعذّر تحميل مكتبة QR، تأكد من الاتصال بالإنترنت', 'error');
    return;
  }
  btn.disabled = false;
  buildQROverlay();
  $('qrName').textContent = currentUser.fullName || currentUser.username || '';
  $('qrUser').textContent = currentUser.username ? '@' + currentUser.username : '';
  $('qrLoad').hidden = false;
  qrOv.classList.add('show');
  document.body.style.overflow = 'hidden';
  qrWindow = -1;
  qrTick();
  clearInterval(qrTimer);
  qrTimer = setInterval(qrTick, 200);
}
$('qrShowBtn').addEventListener('click', openQR);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw1.js', { updateViaCache: 'none' }).catch(() => {});
  });
}

// ============================================================
// 🛡️ ربط ولي الأمر (الاتجاه: الطالب → ولي الأمر)
// ============================================================
(function initParentLinkCard(){
  const heldCard = document.getElementById('parentLinkCard');
  if (heldCard) heldCard.style.display = 'none';
  return; // Safety hold pending authenticated link-request backend.
  const card = $('parentLinkCard');
  if (!card) return;
  if (userRole !== 'student') { card.style.display = 'none'; return; }

  const myCode = () => (currentUser && currentUser.code) || '';
  const msg = (t, ok) => { const m = $('plMsg'); m.textContent = t; m.className = 'pl-msg ' + (ok ? 'ok' : 'err'); m.hidden = false; };

  // عرض الكود فور توفر بيانات المستخدم
  const codeWait = setInterval(() => {
    if (myCode()) { $('plMyCode').textContent = myCode(); clearInterval(codeWait); }
  }, 400);
  setTimeout(() => clearInterval(codeWait), 15000);

  $('plCopyBtn').addEventListener('click', async () => {
    const c = myCode(); if (!c) return;
    try { await navigator.clipboard.writeText(c); msg('تم نسخ الكود — أرسله لولي أمرك', true); }
    catch (e) { msg('تعذّر النسخ، انسخ الكود يدويًا', false); }
  });

  async function loadLinked(){
    const box = $('plLinkedList');
    try {
      const snap = await getDoc(doc(db, 'student_links', userId));
      const parents = snap.exists() ? (snap.data().parents || {}) : {};
      const uids = Object.keys(parents);
      if (!uids.length) { box.innerHTML = ''; return; }
      box.innerHTML = '';
      for (const puid of uids) {
        let name = 'ولي أمر';
        try {
          const p = await getDoc(doc(db, 'parents', puid));
          if (p.exists()) name = p.data().fullName || name;
        } catch (e) {}
        const row = document.createElement('div');
        row.className = 'pl-row';
        const ic = document.createElement('i'); ic.className = 'fas fa-user-shield';
        const nm = document.createElement('span'); nm.textContent = name;
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = 'إلغاء الربط';
        btn.addEventListener('click', () => unlinkParent(puid, name));
        row.appendChild(ic); row.appendChild(nm); row.appendChild(btn);
        box.appendChild(row);
      }
    } catch (e) { console.warn('pl load:', e); }
  }

  async function unlinkParent(puid, name){
    if (!confirm('إلغاء ربط ' + name + '؟ لن يتمكن من متابعة نتائجك بعد الآن.')) return;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'parent_links', puid), { children: { [userId]: deleteField() }, viaChildCode: myCode() }, { merge: true });
      batch.set(doc(db, 'student_links', userId), { parents: { [puid]: deleteField() }, viaChildCode: myCode() }, { merge: true });
      await batch.commit();
      msg('تم إلغاء الربط', true);
      loadLinked();
    } catch (e) { console.warn('pl unlink:', e); msg('تعذّر إلغاء الربط الآن', false); }
  }

  $('plLinkBtn').addEventListener('click', async () => {
    const btn = $('plLinkBtn');
    const code = ($('plCodeInput').value || '').trim().toUpperCase();
    if (!/^PAR-\d{6}$/.test(code)) { msg('الكود يجب أن يكون بصيغة PAR-000000', false); return; }
    if (!myCode()) { msg('بياناتك لم تُحمّل بعد، انتظر لحظة', false); return; }
    btn.disabled = true;
    try {
      const pcSnap = await getDoc(doc(db, 'parent_codes', code));
      if (!pcSnap.exists()) { msg('الكود غير صحيح — تأكد منه مع ولي أمرك', false); return; }
      const puid = pcSnap.data().uid;
      const pSnap = await getDoc(doc(db, 'parents', puid));
      if (!pSnap.exists() || pSnap.data().status !== 'approved') { msg('هذا الحساب غير مفعّل بعد', false); return; }
      const pName = pSnap.data().fullName || 'ولي أمر';

      const existing = await getDoc(doc(db, 'student_links', userId));
      if (existing.exists() && (existing.data().parents || {})[puid]) { msg('ولي الأمر هذا مربوط بك بالفعل', false); return; }

      const batch = writeBatch(db);
      batch.set(doc(db, 'parent_links', puid), {
        children: { [userId]: { studentId: userId, name: currentUser.fullName || currentUser.username || '', grade: currentUser.grade || '', code: myCode(), linkedBy: 'student', linkedAt: serverTimestamp() } },
        viaCode: code, viaChildCode: myCode(), updatedAt: serverTimestamp()
      }, { merge: true });
      batch.set(doc(db, 'student_links', userId), {
        studentId: userId,
        parents: { [puid]: { parentUid: puid, linkedBy: 'student', linkedAt: serverTimestamp() } },
        viaCode: code, viaChildCode: myCode(), updatedAt: serverTimestamp()
      }, { merge: true });
      await batch.commit();

      // إشعار داخل الموقع لولي الأمر
      try {
        const notifId = 'plink_' + puid + '_' + userId;
        const now = new Date().toISOString();
        await setDoc(doc(db, 'notifications', notifId), {
          id: notifId, title: 'تم ربط ابنك بحسابك',
          body: 'قام ' + (currentUser.fullName || currentUser.username || 'طالب') + ' بربط حسابه بحسابك. يمكنك الآن متابعة نتائجه.',
          type: 'page', url: 'parent.html', kind: 'parent', mediaType: 'page',
          senderId: 'system', senderName: 'MEEZAN', createdAt: now, target: 'custom', targetLabel: 'أولياء الأمور', recipients: [puid]
        });
        const uRef = doc(db, 'user_notifications', puid);
        const old = (await getDoc(uRef)).data() || {};
        let notifIds = old.notifIds || [], unread = old.unreadCount || 0;
        if (!notifIds.includes(notifId)) { notifIds = [notifId, ...notifIds].slice(0, 100); unread++; }
        await setDoc(uRef, { userId: puid, notifIds, unreadCount: unread, updatedAt: serverTimestamp() }, { merge: true });
      } catch (e) { console.warn('pl notif:', e); }

      msg('تم الربط بنجاح — ' + pName + ' أصبح يتابع نتائجك', true);
      $('plCodeInput').value = '';
      loadLinked();
    } catch (e) {
      console.warn('pl link:', e);
      msg('تعذّر الربط الآن — حاول مرة أخرى', false);
    } finally { btn.disabled = false; }
  });

  loadLinked();
})();
