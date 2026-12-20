// Hors ligne : tous les fichiers de l'app sont copiés à l'installation. VERSION est recalculée par outils/version.mjs.
const VERSION = "3c02b1d429", CACHE = "fittrack-" + VERSION;
const FILES = ["./", "css/app.css", "manifest.webmanifest", "data/ciqual.json", "vendor/zxing-reader.js", "vendor/zxing_reader.wasm", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", ...["theme", "main", "engine", "store", "catalog", "model", "foods", "scan", "ui", "morph", "info", "view-day", "view-session", "view-track", "view-settings", "view-setup", "gym"].map((f) => `js/${f}.js`)];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("fittrack-") && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
