/* Pfannomenal Service Worker: offline-fähig, Rezeptdaten immer frisch wenn online */
const VERSION = 'pf-__BUILD__';
const IMAGES = __IMAGES__;
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/sync.js', 'manifest.webmanifest', 'icons/icon-192.png', 'data/rezepte.json'];

self.addEventListener('install', e => {
  // cache: 'reload' umgeht den Browser-Cache (GitHub Pages hält Dateien sonst bis zu 10 Min.), damit wirklich die neue Version gespeichert wird
  const frisch = u => new Request(u, { cache: 'reload' });
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(frisch)).then(() => Promise.allSettled(IMAGES.map(u => c.add(frisch(u)))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Rezeptdaten: erst Netz, dann Cache
  if (url.pathname.endsWith('/data/rezepte.json')) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
    return;
  }
  // Alles andere (App, Bilder, Schriften): erst Cache, dann Netz und merken
  if (url.origin === location.origin || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); }
      return r;
    })));
  }
});
