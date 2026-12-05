const CACHE = "reader-app-v2";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const same = url.origin === self.location.origin;
  const lib = url.hostname === "cdnjs.cloudflare.com";
  if (!same && !lib) return;

  if (lib) { // مكتبة PDF: من الكاش أولاً ثم الشبكة
    e.respondWith(caches.match(e.request).then(c => c || fetch(e.request).then(r => {
      const copy = r.clone(); caches.open(CACHE).then(ch => ch.put(e.request, copy)); return r;
    })));
    return;
  }
  // ملفات التطبيق: الشبكة أولاً (لتصلك تحديثات GitHub) ثم الكاش عند انقطاع الاتصال
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(ch => ch.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request).then(c => c || caches.match("./index.html"))));
});
