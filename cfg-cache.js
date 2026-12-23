// ============================================================
// كاش إعدادات الصفحات — يقلّل قراءات Firestore عند فتح الصفحة.
// الإعدادات هنا عامة لكل الطلاب (ثيم، أزرار، قوائم، نصوص)، ومفيش أي
// بيانات طالب محفوظة في هذا الكاش: المفتاح هو مسار المستند فقط.
// أي مستند فيه حالة طالب (نتائج، محفظة، تسليمات، رسائل) لا يمر من هنا.
// ============================================================
window.CFG_TTL_MS = 10 * 60 * 1000;   // الرقم الوحيد: عشر دقائق

(function () {
  var PREFIX = 'mzc:';
  var KEY = 'AIzaSyAmkCOrSaklhUiDdDfZCpSDQNmMYP-Gdw0';
  var BASE = 'https://firestore.googleapis.com/v1/projects/qanon-c716d/databases/(default)/documents/';
  function dec(v){ if(!v||typeof v!=='object') return null; if(v.stringValue!==undefined) return v.stringValue; if(v.integerValue!==undefined) return Number(v.integerValue); if(v.doubleValue!==undefined) return v.doubleValue; if(v.booleanValue!==undefined) return v.booleanValue; if(v.nullValue!==undefined) return null; if(v.timestampValue!==undefined) return v.timestampValue; if(v.arrayValue) return (v.arrayValue.values||[]).map(dec); if(v.mapValue) return decFields(v.mapValue.fields||{}); return null; }
  function decFields(f){ var o={}; for(var k in f) if(Object.prototype.hasOwnProperty.call(f,k)) o[k]=dec(f[k]); return o; }

  function fresh(path) {
    try {
      var raw = localStorage.getItem(PREFIX + path);
      if (!raw) return null;
      var box = JSON.parse(raw);
      if (!box || typeof box.t !== 'number') return null;
      if (Date.now() - box.t > window.CFG_TTL_MS) return null;
      return box.v;
    } catch (e) { return null; }
  }

  function save(path, value) {
    try { localStorage.setItem(PREFIX + path, JSON.stringify({ t: Date.now(), v: value })); } catch (e) {}
  }

  // ⏳ التوكن: لازم نستنى Firebase Auth يخلص (بما فيه signInAnonymously) قبل
  // أي قراءة. من غير كده أول فتح بياخد 403 ويفتكر إن مفيش محتوى.
  var AUTH_URL = 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
  function waitAuth(db, ms) {
    return new Promise(function (resolve) {
      var started = Date.now();
      function tick() {
        var app = db && db.app;
        if (!app) return resolve(null);
        import(AUTH_URL).then(function (M) {
          var a;
          try { a = M.getAuth(app); } catch (e) { return resolve(null); }
          if (a.currentUser) return a.currentUser.getIdToken().then(resolve, function () { resolve(null); });
          if (Date.now() - started > ms) return resolve(null);
          setTimeout(tick, 200);
        }).catch(function () { resolve(null); });
      }
      var ready = window.__mzAuthReady;
      if (ready && typeof ready.then === 'function') ready.then(tick, tick); else tick();
    });
  }

  function fetchCfg(db, path) {
    return waitAuth(db, 6000).then(function (tok) {
      var h = tok ? { Authorization: 'Bearer ' + tok } : {};
      return fetch(BASE + path + '?key=' + KEY, { cache: 'no-store', headers: h });
    });
  }

  // إعادة محاولة هادية قبل ما نعتبره فشل: 3 محاولات على مدى ~4 ثواني.
  function fetchCfgRetry(db, path, left) {
    return fetchCfg(db, path).then(function (r) {
      if ((r.status === 403 || r.status === 401 || r.status >= 500) && left > 0) {
        return new Promise(function (res) { setTimeout(res, 1200); }).then(function () { return fetchCfgRetry(db, path, left - 1); });
      }
      return r;
    });
  }

  // فرق واضح بين "مفيش محتوى" و"فشل تحميل": لو القراءة فشلت بنبيّن شريط
  // صغير فيه زر إعادة محاولة، بدل ما الصفحة تفضل فاضية وكأنها مقطوعة.
  var errShown = false;
  function showLoadError() {
    try {
      if (errShown || !document.body) return;
      // صفحة الدخول إعداداتها مش أساسية — مفيش شريط خالص
      try { if (/\/login(\.html)?$/i.test(location.pathname)) return; } catch (e) {}
      errShown = true;
      var d = document.createElement('div');
      d.id = 'mzCfgErr';
      d.setAttribute('dir', 'rtl');
      d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:99998;display:flex;align-items:center;gap:10px;justify-content:space-between;padding:11px 14px;border-radius:14px;font:700 13.5px/1.5 Cairo,system-ui,sans-serif;background:#3a2018;color:#ffe9dd;border:1px solid #7a4433;box-shadow:0 8px 24px rgba(0,0,0,.35)';
      d.innerHTML = '<span>تعذّر تحميل المحتوى — تحقق من الاتصال</span>';
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = 'إعادة المحاولة';
      b.style.cssText = 'border:0;border-radius:10px;padding:7px 13px;font:800 13px Cairo,system-ui,sans-serif;background:#ffe9dd;color:#3a2018;cursor:pointer';
      b.onclick = function () { try { location.reload(); } catch (e) {} };
      d.appendChild(b);
      document.body.appendChild(d);
    } catch (e) {}
  }
  window.__mzCfgError = showLoadError;

  // نفس شكل onSnapshot: يُرجع دالة إلغاء، ويقبل رد نداء خطأ اختياريًا.
  window.cfgWatch = function (db, path, onData, onError) {
    var cached = fresh(path);
    if (cached !== null) {
      onData({ exists: function () { return true; }, data: function () { return cached; }, metadata: { fromCache: true } });
      return function () {};
    }
    var dead = false;
    fetchCfgRetry(db, path, 3).then(function (r) {
      if (r.status === 404) return { exists: function () { return false; }, data: function () { return {}; } };
      if (!r.ok) throw new Error('settings read ' + r.status);
      return r.json().then(function (doc) { return { exists: function () { return true; }, data: function () { return decFields(doc.fields || {}); } }; });
    }).then(function (snap) {
      if (dead) return;
      if (!snap.exists()) {
        onData({ exists: function () { return false; }, data: function () { return {}; }, metadata: { fromCache: false } });
        return;
      }
      var value = snap.data();
      save(path, value);
      onData({ exists: function () { return true; }, data: function () { return value; }, metadata: { fromCache: false } });
    }).catch(function (err) { showLoadError(); if (onError) onError(err); });
    return function () { dead = true; };
  };
})();
