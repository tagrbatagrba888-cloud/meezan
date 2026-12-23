/* ============================================================
   app-shell.js — شريط تنقل سفلي ثابت على صفحات ميزان
   نفس عناصر الرئيسية ونفس كلاسات mizan.css (.c-tabbar/.c-tab)،
   فاللون والشكل هو المعتمد مش تصميم جديد.
   خانة «الرسائل» تظهر بس للي مسموح له في settings/messaging —
   زي الرئيسية بالظبط: المغلق هو الأصل، والقراءة من السيرفر كل مرة.
   ============================================================ */
(function () {
  var TABS = [
    ['index.html', 'الرئيسية', 'fa-house'],
    ['post.html', 'المنشورات', 'fa-bars-staggered'],
    ['rasael.html', 'الرسائل', 'fa-comment'],
    ['stor.html', 'المحفظة', 'fa-credit-card'],
    ['sora.html', 'حسابي', 'fa-user']
  ];
  var MSG_URL = 'rasael.html';
  var MSG_DOC = 'https://firestore.googleapis.com/v1/projects/qanon-c716d/databases/(default)/documents/settings/messaging?key=AIzaSyAmkCOrSaklhUiDdDfZCpSDQNmMYP-Gdw0';

  // القراءة دي كانت من غير توكن → 403 في الكونسول على كل صفحة فيها الشل.
  function msgToken() {
    var started = Date.now();
    function attempt() {
      try {
        return import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js').then(function (A) {
          var apps = A.getApps();
          if (!apps.length) {
            if (Date.now() - started > 5000) return null;
            return new Promise(function (r) { setTimeout(r, 200); }).then(attempt);
          }
          return import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js').then(function (M) {
            var a = M.getAuth(apps[0]), u = a.currentUser;
            if (u) return u.getIdToken();
            if (Date.now() - started > 5000) return null;
            return new Promise(function (r) { setTimeout(r, 200); }).then(attempt);
          });
        }).catch(function () { return null; });
      } catch (e) { return Promise.resolve(null); }
    }
    return Promise.resolve(attempt());
  }
  function msgFetch(left) {
    return msgToken().then(function (tok) {
      return fetch(MSG_DOC, { cache: 'no-store', headers: tok ? { Authorization: 'Bearer ' + tok } : {} });
    }).then(function (r) {
      if (r.status === 403 && left > 0) {
        return new Promise(function (s) { setTimeout(s, 900); }).then(function () { return msgFetch(left - 1); });
      }
      return r;
    });
  }

  var msgOk = false; // مغلق لحد ما نعرف — نفس قاعدة الرئيسية

  function me() {
    try { return sessionStorage.getItem('meezan_user_id') || ''; } catch (e) { return ''; }
  }
  function pick(c) {
    if (!c) return null;
    var ov = c.overrides || {}, id = me();
    return (id in ov) ? !!ov[id] : !!c.allowAll;
  }
  function dec(v) {
    if (!v || typeof v !== 'object') return null;
    if (v.stringValue !== undefined) return v.stringValue;
    if (v.integerValue !== undefined) return Number(v.integerValue);
    if (v.doubleValue !== undefined) return v.doubleValue;
    if (v.booleanValue !== undefined) return v.booleanValue;
    if (v.nullValue !== undefined) return null;
    if (v.arrayValue) return (v.arrayValue.values || []).map(dec);
    if (v.mapValue) {
      var o = {}, f = v.mapValue.fields || {};
      Object.keys(f).forEach(function (k) { o[k] = dec(f[k]); });
      return o;
    }
    return null;
  }
  function decFields(f) {
    var o = {}, src = f || {};
    Object.keys(src).forEach(function (k) { o[k] = dec(src[k]); });
    return o;
  }

  function here() {
    var p = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    return p || 'index.html';
  }

  function build() {
    var cur = here();
    var nav = document.querySelector('.c-tabbar');
    if (!nav) {
      nav = document.createElement('nav');
      nav.className = 'c-tabbar';
      nav.setAttribute('aria-label', 'التنقل');
      document.body.appendChild(nav);
    }
    var list = TABS.filter(function (t) { return t[0] !== MSG_URL || msgOk; });
    nav.innerHTML = list.map(function (t) {
      var on = t[0] === cur;
      return '<a class="c-tab' + (on ? ' on' : '') + '" href="' + t[0] + '"' +
        (on ? ' aria-current="page"' : '') + '><i class="fas ' + t[2] + '"></i>' +
        '<span>' + t[1] + '</span></a>';
    }).join('');
  }

  /* الكاش بيدي قرار فوري (لو موجود)، والسيرفر هو اللي يحسم بعد كده */
  try {
    var cached = JSON.parse(localStorage.getItem('rsl_cfg') || 'null');
    var fromCache = pick(cached);
    if (fromCache !== null) msgOk = fromCache;
  } catch (e) {}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();

  msgFetch(2)
    .then(function (r) {
      if (r.status === 404) return { fields: {} };
      if (!r.ok) throw new Error('msg settings ' + r.status);
      return r.json();
    })
    .then(function (d) {
      var cfg = decFields(d.fields);
      var ok = pick(cfg) === true;
      try { localStorage.setItem('rsl_cfg', JSON.stringify(Object.assign({}, cfg, { _t: Date.now() }))); } catch (e) {}
      if (ok !== msgOk) { msgOk = ok; build(); }
    })
    .catch(function () {});
})();
