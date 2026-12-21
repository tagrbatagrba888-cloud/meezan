/* ============================================================
   app-shell.js — شريط تنقل سفلي ثابت على صفحات ميزان
   نفس عناصر الرئيسية ونفس كلاسات mizan.css (.c-tabbar/.c-tab)،
   فاللون والشكل هو المعتمد مش تصميم جديد.
   مفيش أي قراءة من Firestore هنا: DOM بس.
   ============================================================ */
(function () {
  var TABS = [
    ['index.html', 'الرئيسية', 'fa-house'],
    ['post.html', 'المنشورات', 'fa-bars-staggered'],
    ['rasael.html', 'الرسائل', 'fa-comment'],
    ['stor.html', 'المحفظة', 'fa-credit-card'],
    ['sora.html', 'حسابي', 'fa-user']
  ];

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
    nav.innerHTML = TABS.map(function (t) {
      var on = t[0] === cur;
      return '<a class="c-tab' + (on ? ' on' : '') + '" href="' + t[0] + '"' +
        (on ? ' aria-current="page"' : '') + '><i class="fas ' + t[2] + '"></i>' +
        '<span>' + t[1] + '</span></a>';
    }).join('');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
