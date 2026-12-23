/* Shared fetch policy for the single messaging + offline service worker. */
(() => {
  const VERSION = 'meezan-v5-20261223';
  const SHELL = VERSION + '-shell';
  const DATA = VERSION + '-data';
  const BRAND = VERSION + '-brand';
  const BASE = new URL('./', self.location.href);
  const local = path => new URL(path, BASE).href;
  // All entries exist in the shipped repository. Optional content is lazy-loaded.
  const REQUIRED = ['index.html', 'login.html', 'manifest.json', 'presence.js'];
  const NET_TIMEOUT_PAGE = 6000;   // صفحة: نستنى الشبكة ٦ ثواني قبل ما نرجع للكاش
  const NET_TIMEOUT_ASSET = 3000;  // ملف كود: ٣ ثواني كفاية
  const MAX_PAGES = 40;
  const MAX_DATA = 16;
  async function store(name, request, response, max) {
    if (!response || response.status !== 200 || response.type === 'opaque') return;
    const cache = await caches.open(name);
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map(key => cache.delete(key)));
  }
  self.addEventListener('install', event => {
    // Fail installation if a required shell file is missing, leaving the old SW active.
    event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(REQUIRED.map(local))));
  });
  self.addEventListener('activate', event => {
    event.waitUntil((async () => {
      const names = await caches.keys();
      await Promise.all(names.filter(name => name.startsWith('meezan-') && name !== SHELL && name !== DATA && name !== BRAND).map(name => caches.delete(name)));
      // الصفحات المفتوحة تتحوّل للنسخة الجديدة من غير ما الطالب يعمل حاجة
      try { await self.clients.claim(); } catch (e) {}
    })());
  });
  self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
    const name = url.pathname.slice(BASE.pathname.length);
    const isPage = request.mode === 'navigate';
    const isCode = /\.(?:js|css|webmanifest)$/.test(name) || name === 'manifest.json';
    const isBrand = /^meezan-(?:logo|icon-\d+)\.v1\.(?:png|webp)$/.test(name);
    const isData = ['quran.json', 'tafsir.json', 'asbab.json', 'erab.json', 'lessons.json'].includes(name);
    if (!isPage && !isCode && !isData && !isBrand) return;
    const cacheName = isBrand ? BRAND : isData ? DATA : SHELL;
    async function network() {
      const response = await fetch(request, {cache: 'no-cache'});
      if (response.status >= 500) throw new Error('Server unavailable');
      await store(cacheName, request, response, isBrand ? 8 : isData ? MAX_DATA : MAX_PAGES);
      return response;
    }
    const responsePromise = (async () => {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(request);
      // Versioned branding is immutable.
      if (isBrand && cached) return cached;
      // JSON explicitly revalidated by the page must reach the network.
      if (isData && cached && request.cache !== 'no-cache' && request.cache !== 'reload') {
        network().catch(() => {});
        return cached;
      }
      // Pages and code: when the network answers, its answer wins — a new deploy lands on the
      // next load. The cache is only the fallback for offline or a slow connection.
      try {
        return await Promise.race([
          network(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('network-timeout')), isPage ? NET_TIMEOUT_PAGE : NET_TIMEOUT_ASSET))
        ]);
      } catch (err) {
        if (cached) return cached;
        // قبل ما نعرض شاشة الخطأ: جرّب نسخة مخزّنة لنفس الصفحة من غير الـquery
        // (الروابط اللي بتحمل ?v= أو ?t= مابيكونش ليها نسخة بنفس المفتاح)،
        // وبعدها جرّب الشبكة محاولة تانية هادية.
        if (isPage) {
          let fb = null;
          try { fb = await cache.match(request, { ignoreSearch: true }); } catch (e) {}
          if (fb) return fb;
          try { return await network(); } catch (e) {}
        }
        if (!isPage) return new Response('Offline', {status: 503});
        return new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>غير متصل</title><body><h1>لا يوجد اتصال بالإنترنت</h1><p>افتح هذه الصفحة مرة أثناء الاتصال، ثم حاول مجدداً.</p><button onclick="location.reload()">إعادة المحاولة</button></body></html>', {status: 503, headers: {'Content-Type':'text/html; charset=utf-8'}});
      }
    })();
    // Register the lifetime extension synchronously, before the first await.
    event.respondWith(responsePromise);
  });
})();
