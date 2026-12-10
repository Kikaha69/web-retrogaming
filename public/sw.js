// Service worker minimal : rend l'application installable et affiche une page claire hors connexion.
// Il ne met JAMAIS en cache les pages ni l'API : les données affichées sont toujours celles du serveur.
// Si offline.html change un jour, incrémente ce numéro de version pour forcer la mise à jour du cache.
const CACHE = "retro-offline-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE_URL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  // Seules les navigations sont interceptées, et seulement si le réseau échoue.
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});
