// Mes prix — service worker : garde l'application dans le téléphone pour qu'elle s'ouvre sans internet.
// Pour publier une mise à jour, change le numéro de VERSION.
const VERSION = "mes-prix-v3";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // Hors connexion d'abord : on sert la copie gardée, et on la rafraîchit en arrière-plan quand le réseau est là.
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true }) ||
                  (req.mode === "navigate" ? await cache.match("./index.html") : undefined);
      const net = fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => undefined);
      if (hit) { e.waitUntil(net); return hit; }
      const res = await net;
      return res || new Response("Hors connexion", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    })
  );
});
