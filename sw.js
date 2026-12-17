// YILDIZ OS service worker: uygulama kabuğunu önbelleğe alır, veriyi asla.
// - Supabase ve diğer dış adresler hiç önbelleğe alınmaz (giriş ve veri her zaman canlı gelir).
// - Sayfa (HTML) önce ağdan istenir; ağ yoksa son kaydedilen kabuk açılır.
// - /_next/static/ dosyaları içerik özetli adlara sahiptir; önbellekten verilir.
const CACHE = "yildiz-os-v0.6";
const SHELL = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase vb.: dokunma

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("./", copy)); return res; })
        .catch(() => caches.match("./")),
    );
    return;
  }

  if (url.pathname.includes("/_next/static/")) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })),
    );
  }
});
