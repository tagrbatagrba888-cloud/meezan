// ============================================================
// كاش إعدادات الصفحات — يقلّل قراءات Firestore عند فتح الصفحة.
// الإعدادات هنا عامة لكل الطلاب (ثيم، أزرار، قوائم، نصوص)، ومفيش أي
// بيانات طالب محفوظة في هذا الكاش: المفتاح هو مسار المستند فقط.
// أي مستند فيه حالة طالب (نتائج، محفظة، تسليمات، رسائل) لا يمر من هنا.
// ============================================================
window.CFG_TTL_MS = 10 * 60 * 1000;   // الرقم الوحيد: عشر دقائق

(function () {
  var PREFIX = 'mzc:';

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

  // نفس شكل onSnapshot: يُرجع دالة إلغاء، ويقبل رد نداء خطأ اختياريًا.
  window.cfgWatch = function (db, path, onData, onError) {
    var cached = fresh(path);
    if (cached !== null) {
      onData({ exists: function () { return true; }, data: function () { return cached; }, metadata: { fromCache: true } });
      return function () {};
    }
    var dead = false;
    db.doc(path).get().then(function (snap) {
      if (dead) return;
      if (!snap.exists()) {
        onData({ exists: function () { return false; }, data: function () { return {}; }, metadata: { fromCache: false } });
        return;
      }
      var value = snap.data();
      save(path, value);
      onData({ exists: function () { return true; }, data: function () { return value; }, metadata: { fromCache: false } });
    }).catch(function (err) { if (onError) onError(err); });
    return function () { dead = true; };
  };
})();
