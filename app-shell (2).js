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
  var msgOk = false; // مغلق لحد ما نعرف — نفس قاعدة الرئيسية

  function me() {
    try { return sessionStorage.getItem('meezan_user_id') || ''; } catch (e) { return ''; }
  }
  function pick(c) {
    if (!c) return null;
    var ov = c.overrides || {}, id = me();
    return (id in ov) ? !!ov[id] : !!c.allowAll;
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

  /* القراءة عبر Firebase نفسه (مش REST) — قراءة الإعدادات بقت محتاجة تسجيل دخول */
  function waitApp() {
    return new Promise(function (res) {
      var n = 0;
      (function tick() {
        import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js').then(function (A) {
          var app = (A.getApps() || []).filter(function (x) { return x.name === '[DEFAULT]'; })[0];
          if (app) return res(app);
          if (++n > 40) return res(null);
          setTimeout(tick, 150);
        }).catch(function () { res(null); });
      })();
    });
  }

  waitApp().then(function (app) {
    if (!app) return null;
    return Promise.all([
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js')
    ]).then(function (mods) {
      var M = mods[0], F = mods[1], auth = M.getAuth(app);
      function read() {
        return F.getDocFromServer(F.doc(F.getFirestore(app), 'settings', 'messaging')).then(function (s) {
          var cfg = s.exists() ? s.data() : {};
          var ok = pick(cfg) === true;
          try { localStorage.setItem('rsl_cfg', JSON.stringify(Object.assign({}, cfg, { _t: Date.now() }))); } catch (e) {}
          if (ok !== msgOk) { msgOk = ok; build(); }
        });
      }
      if (auth.currentUser) return read();
      return M.signInAnonymously(auth).then(read).catch(read);
    });
  }).catch(function () {});
})();
