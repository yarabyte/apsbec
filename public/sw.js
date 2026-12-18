/* Coque statique et page hors ligne. Aucune donnée de membre n'est stockée. */
const VERSION = "apsbec-coque-v2";
const COQUE = [
  "/offline.html",
  "/manifest.webmanifest",
  "/logo.svg",
  "/icons/icon-180.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-192-maskable.png",
  "/icons/icon-512-maskable.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(COQUE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cles) =>
        Promise.all(
          cles.filter((cle) => cle !== VERSION).map((cle) => caches.delete(cle)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function estFichierCoque(pathname) {
  return (
    COQUE.includes(pathname) ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/_next/static/")
  );
}

self.addEventListener("fetch", (event) => {
  const requete = event.request;
  if (requete.method !== "GET") return;

  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return;

  // Réponses personnalisées : réseau seul, jamais le cache.
  if (
    requete.headers.get("RSC") ||
    requete.headers.get("Next-Router-State-Tree") ||
    requete.headers.get("Next-Action") ||
    url.searchParams.has("_rsc") ||
    url.pathname.startsWith("/api/")
  ) {
    return;
  }

  if (requete.mode === "navigate") {
    event.respondWith(
      fetch(requete).catch(async () => {
        const cache = await caches.open(VERSION);
        const page = await cache.match("/offline.html");
        return page || Response.error();
      }),
    );
    return;
  }

  if (!estFichierCoque(url.pathname)) return;

  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const memo = await cache.match(requete);
      if (memo) return memo;
      const reponse = await fetch(requete);
      if (reponse.ok && url.pathname.startsWith("/_next/static/")) {
        await cache.put(requete, reponse.clone());
      }
      return reponse;
    }),
  );
});
