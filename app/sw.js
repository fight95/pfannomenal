/* Pfannomenal Service Worker: offline-fähig, Rezeptdaten immer frisch wenn online */
const VERSION = 'pf-20261129-181515';
const IMAGES = ["bilder/rezepte/bananenbrot.jpg", "bilder/rezepte/bananenbrot.thumb.jpg", "bilder/rezepte/champignon-rahmsauce-parmesan.jpg", "bilder/rezepte/champignon-rahmsauce-parmesan.thumb.jpg", "bilder/rezepte/champignon-rahmsauce.jpg", "bilder/rezepte/champignon-rahmsauce.thumb.jpg", "bilder/rezepte/crepes.jpg", "bilder/rezepte/crepes.thumb.jpg", "bilder/rezepte/einfache-kekse.jpg", "bilder/rezepte/einfache-kekse.thumb.jpg", "bilder/rezepte/fladenbrot.jpg", "bilder/rezepte/fladenbrot.thumb.jpg", "bilder/rezepte/franzuski-salat.jpg", "bilder/rezepte/franzuski-salat.thumb.jpg", "bilder/rezepte/fried-rice.jpg", "bilder/rezepte/fried-rice.thumb.jpg", "bilder/rezepte/gulasch-oma-magda.jpg", "bilder/rezepte/gulasch-oma-magda.thumb.jpg", "bilder/rezepte/gurkensalat-omi.jpg", "bilder/rezepte/gurkensalat-omi.thumb.jpg", "bilder/rezepte/hefekuchen-pudding-streusel.jpg", "bilder/rezepte/hefekuchen-pudding-streusel.thumb.jpg", "bilder/rezepte/huehnerfrikassee.jpg", "bilder/rezepte/huehnerfrikassee.thumb.jpg", "bilder/rezepte/kaesekuchen-pauli.jpg", "bilder/rezepte/kaesekuchen-pauli.thumb.jpg", "bilder/rezepte/kaiserschmarrn.jpg", "bilder/rezepte/kaiserschmarrn.thumb.jpg", "bilder/rezepte/kartoffelgratin.jpg", "bilder/rezepte/kartoffelgratin.thumb.jpg", "bilder/rezepte/kuerbiscremesuppe.jpg", "bilder/rezepte/kuerbiscremesuppe.thumb.jpg", "bilder/rezepte/linsen-mit-spaetzle.jpg", "bilder/rezepte/linsen-mit-spaetzle.thumb.jpg", "bilder/rezepte/linsensuppe-kokos-curry.jpg", "bilder/rezepte/linsensuppe-kokos-curry.thumb.jpg", "bilder/rezepte/lisas-curry.jpg", "bilder/rezepte/lisas-curry.thumb.jpg", "bilder/rezepte/lisas-lasagne.jpg", "bilder/rezepte/lisas-lasagne.thumb.jpg", "bilder/rezepte/mamas-waffeln.jpg", "bilder/rezepte/mamas-waffeln.thumb.jpg", "bilder/rezepte/mango-himbeer-smoothie.jpg", "bilder/rezepte/mango-himbeer-smoothie.thumb.jpg", "bilder/rezepte/mango-kokos-smoothie.jpg", "bilder/rezepte/mango-kokos-smoothie.thumb.jpg", "bilder/rezepte/ofen-haehnchen.jpg", "bilder/rezepte/ofen-haehnchen.thumb.jpg", "bilder/rezepte/omas-tortenboden.jpg", "bilder/rezepte/omas-tortenboden.thumb.jpg", "bilder/rezepte/one-pot-pasta.jpg", "bilder/rezepte/one-pot-pasta.thumb.jpg", "bilder/rezepte/pad-thai.jpg", "bilder/rezepte/pad-thai.thumb.jpg", "bilder/rezepte/pho-bo.jpg", "bilder/rezepte/pho-bo.thumb.jpg", "bilder/rezepte/pizzateig.jpg", "bilder/rezepte/pizzateig.thumb.jpg", "bilder/rezepte/pommes-gewuerzsalz.jpg", "bilder/rezepte/pommes-gewuerzsalz.thumb.jpg", "bilder/rezepte/ramen-nudeln-fleischwolf.jpg", "bilder/rezepte/ramen-nudeln-fleischwolf.thumb.jpg", "bilder/rezepte/ramen.jpg", "bilder/rezepte/ramen.thumb.jpg", "bilder/rezepte/rinderrouladen.jpg", "bilder/rezepte/rinderrouladen.thumb.jpg", "bilder/rezepte/roastbeef-80-grad.jpg", "bilder/rezepte/roastbeef-80-grad.thumb.jpg", "bilder/rezepte/rotwein-rosmarin-jus.jpg", "bilder/rezepte/rotwein-rosmarin-jus.thumb.jpg", "bilder/rezepte/sarma.jpg", "bilder/rezepte/sarma.thumb.jpg", "bilder/rezepte/sauerteig-broetchen.jpg", "bilder/rezepte/sauerteig-broetchen.thumb.jpg", "bilder/rezepte/sauerteig-fuettern.jpg", "bilder/rezepte/sauerteig-fuettern.thumb.jpg", "bilder/rezepte/schoko-tassenkuchen.jpg", "bilder/rezepte/schoko-tassenkuchen.thumb.jpg", "bilder/rezepte/schweinefilet-pfanne-ofen.jpg", "bilder/rezepte/schweinefilet-pfanne-ofen.thumb.jpg", "bilder/rezepte/senf-honig-dressing.jpg", "bilder/rezepte/senf-honig-dressing.thumb.jpg", "bilder/rezepte/taco-gewuerz.jpg", "bilder/rezepte/taco-gewuerz.thumb.jpg", "bilder/rezepte/tom-yum-goong.jpg", "bilder/rezepte/tom-yum-goong.thumb.jpg", "bilder/rezepte/vanillekipferl.jpg", "bilder/rezepte/vanillekipferl.thumb.jpg", "bilder/rezepte/waffelteig-klassisch.jpg", "bilder/rezepte/waffelteig-klassisch.thumb.jpg", "icons/kat/backen.png", "icons/kat/beilagen.png", "icons/kat/brot.png", "icons/kat/desserts.png", "icons/kat/getraenke.png", "icons/kat/gewuerze.png", "icons/kat/grundrezepte.png", "icons/kat/hauptgerichte.png", "icons/kat/pizza.png", "icons/kat/salate.png", "icons/kat/saucen.png", "icons/kat/suppen.png"];
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'data/rezepte.json'];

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
