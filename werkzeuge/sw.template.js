/* Pfannomenal Service Worker: offline-fähig, Rezeptdaten immer frisch wenn online */
const VERSION = 'pf-__BUILD__';
const IMAGES = __IMAGES__;
const SHELL = ['./', 'index.html', 'css/app.css', 'css/notizen.css', 'js/app.js', 'js/sync.js', 'js/notizen.js', 'js/notizen-seiten.js', 'js/notizen-schreiben.js', 'manifest.webmanifest', 'icons/icon-192.png', 'data/rezepte.json'];

const HASHES = 'hashes.json';  // merkt sich im Cache, welche Datei-Version gespeichert ist

// Bildervorrat auffüllen: lädt nur, was noch fehlt. Wird bei jedem Öffnen angestoßen, falls es beim letzten Mal abbrach
let laeuft = null;
const fuellen = () => laeuft || (laeuft = (async () => {
  const c = await caches.open(VERSION);
  const da = new Set((await c.keys()).map(r => r.url));
  const offen = Object.keys(IMAGES).filter(u => !da.has(new URL(u, self.registration.scope).href));
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (offen.length) { const u = offen.shift(); try { await c.add(new Request(u, { cache: 'reload' })); } catch (e) { if (!navigator.onLine) offen.length = 0; } }
  }));
})().catch(() => { }).finally(() => { laeuft = null; }));
self.addEventListener('message', e => { if (e.data === 'vorrat') e.waitUntil(fuellen()); });

self.addEventListener('install', e => {
  // cache: 'reload' umgeht den Browser-Cache (GitHub Pages hält Dateien sonst bis zu 10 Min.)
  const frisch = u => new Request(u, { cache: 'reload' });
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(SHELL.map(frisch));
    // Bilder: unveränderte aus dem alten Cache übernehmen, nur neue/geänderte laden
    const alte = (await caches.keys()).filter(k => k !== VERSION && k.startsWith('pf-'));
    let altH = {}, altC = null;
    for (const k of alte) {
      const x = await caches.open(k), r = await x.match(HASHES);
      if (r) { altH = await r.json().catch(() => ({})); altC = x; break; }
    }
    await Promise.all(Object.entries(IMAGES).map(async ([u, h]) => {
      const r = altC && altH[u] === h ? await altC.match(u) : null;
      if (r) await c.put(u, r);
    }));
    await c.put(HASHES, new Response(JSON.stringify(IMAGES), { headers: { 'Content-Type': 'application/json' } }));
    // Fehlende Bilder im Hintergrund nachladen, die neue Version wartet nicht darauf
    fuellen();
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Rezeptdaten: erst Netz, aber höchstens 2,5 s warten, dann gespeicherte Version (schlechtes Netz)
  if (url.pathname.endsWith('/data/rezepte.json')) {
    const netz = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put('data/rezepte.json', c)); } return r; });
    e.waitUntil(netz.catch(() => { }));
    e.respondWith((async () => {
      const alt = await caches.match('data/rezepte.json');
      if (!alt) return netz;
      if (!navigator.onLine) return alt;
      const zeit = new Promise(ok => setTimeout(() => ok(alt), 2500));
      return Promise.race([netz.then(r => r.ok ? r : alt).catch(() => alt), zeit]);
    })());
    return;
  }
  // Seitenaufruf: immer die gespeicherte App, nie aufs Netz warten
  if (e.request.mode === 'navigate' && url.origin === location.origin) {
    e.respondWith(caches.match('index.html').then(hit => hit || fetch(e.request)));
    return;
  }
  // Alles andere (App, Bilder, Schriften): erst Cache, dann Netz und merken
  if (url.origin === location.origin || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(e.request, { ignoreSearch: url.origin === location.origin }).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); }
      return r;
    })));
  }
});
