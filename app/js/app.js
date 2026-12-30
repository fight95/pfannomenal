/* Pfannomenal – App-Logik (ohne Framework) */
const REPO = 'fight95/pfannomenal';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('pf.' + k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem('pf.' + k, JSON.stringify(v))
};
// Rezept-Notizen liegen gesammelt unter „notizen“ (wird abgeglichen, die Eingangs-Aufgabe liest sie)
(() => { try { const n = store.get('notizen', null); if (n) return; const o = {};
  Object.keys(localStorage).filter(k => k.startsWith('pf.note.')).forEach(k => { const v = store.get(k.slice(3), ''); if (v) o[k.slice(8)] = v; });
  store.set('notizen', o); } catch { } })();
const notizGet = id => store.get('notizen', {})[id] || '';
const gesText = v => typeof v === 'string' ? v : v?.text || '';   // gesendete Notiz: alt nur Text, neu {text, t}
// Erledigt = Claude hat genau diesen gesendeten Text bearbeitet (und er wurde danach nicht nochmal gesendet)
const notizFertig = id => { const v = store.get('notizGesendet', {})[id], n = SB.stand?.().notizen?.[id], t = gesText(v).trim(); return !!t && !!n && (n.text || '').trim() === t && !(v.t > Date.parse(n.zeit)); };
// Erledigte Texte aus dem Notizfeld nehmen; neu Geschriebenes bleibt stehen
function notizAufraeumen() {
  const n = { ...store.get('notizen', {}) }, ges = store.get('notizGesendet', {}); let weg = false;
  Object.keys(n).forEach(id => { if (notizFertig(id) && (n[id] || '').trim() === gesText(ges[id]).trim()) { delete n[id]; weg = true; } });
  if (weg) store.set('notizen', n);
}
let notizNeu = null;
window.addEventListener('pf-sync', () => { notizAufraeumen(); notizNeu?.(); if (location.hash === '#/neu') aenderungen(); });
const notizSet = (id, t) => { const n = { ...store.get('notizen', {}) }; if (t.trim()) n[id] = t; else delete n[id]; store.set('notizen', n); };

/* ---------- Icons ---------- */
const P = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z M8 8h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cart: '<path d="M3 4h2l2 12h11l2-8H6"/><circle cx="9" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-6h16v6h-3M7 14h10v7H7z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', grid: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M10 4v16M3 10h7M3 15h7M15 4v16"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
  kamera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>',
  haus: '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M9 20v-5h6v5"/>'
};
const ic = (k, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[k]}</svg>`;
const LOGO = '<img class="logo" src="icons/icon-192.png" alt="">';
const brand = `<div class="brand">${LOGO}<b>PFANNOMENAL</b><span class="stamp">料</span></div>`;

// Reihenfolge wie ein Menü: Frühstück, Suppe, Salat, Hauptgang, Beilagen, Saucen, Brot & Backen, Süßes, Getränke, Vorrat
const KAT = { 'Frühstück': '朝食', 'Suppen': '汁物', 'Salate': '野菜', 'Hauptgerichte': '主菜', 'Pizza': 'ピザ', 'Beilagen': '副菜', 'Saucen': 'ソース', 'Brot': 'パン', 'Backen': '焼', 'Desserts': '甘味', 'Getränke': '飲物', 'Gewürze': '香', 'Grundrezepte': '基本' };
// Kategorie-Icons (Canva, Stil „Linie + roter Akzent“, transparent)
const KATICON = { 'Suppen': 'suppen', 'Salate': 'salate', 'Hauptgerichte': 'hauptgerichte', 'Pizza': 'pizza', 'Beilagen': 'beilagen', 'Saucen': 'saucen', 'Brot': 'brot', 'Backen': 'backen', 'Desserts': 'desserts', 'Getränke': 'getraenke', 'Gewürze': 'gewuerze', 'Grundrezepte': 'grundrezepte' };
const kanji = k => KAT[k] || '料';
const WT = [['月', 'Mo'], ['火', 'Di'], ['水', 'Mi'], ['木', 'Do'], ['金', 'Fr'], ['土', 'Sa'], ['日', 'So']];
const ABT = ['Obst & Gemüse', 'Fleisch', 'Fisch', 'Kühlregal', 'Tiefkühl', 'Brot & Backwaren', 'Konserven & Vorrat', 'Gewürze', 'Süßes & Snacks', 'Getränke', 'Drogerie', 'Baby', 'Haushalt', 'Sonstiges'];

/* ---------- Daten ---------- */
let R = [], DATA_VERSION = '';
const byId = id => R.find(r => r.id === id);
function setDaten(j) {
  R = j.rezepte || []; DATA_VERSION = j.version || ''; EK = j.einkauf || EK;
  ekIndex();
  const weg = store.get('geloescht', []);
  if (weg.length) R = R.filter(r => !weg.includes(r.id));
  R.sort((a, b) => (b.hinzugefuegt || '').localeCompare(a.hinzugefuegt || ''));
}
// Liefert true, wenn neue Rezeptdaten da sind
async function ladeNetz(ms) {
  const ab = new AbortController(), t = setTimeout(() => ab.abort(), ms);
  try {
    const res = await fetch('data/rezepte.json', { cache: 'no-cache', signal: ab.signal });
    if (!res.ok) return false;
    const j = await res.json(), alt = store.get('cache', null);
    if (alt && JSON.stringify(alt) === JSON.stringify(j)) return false;
    store.set('cache', j); setDaten(j); return true;
  } catch { return false; } finally { clearTimeout(t); }
}
// Gespeicherte Rezepte sofort zeigen, im Hintergrund nach neuen schauen. Nur beim allerersten Start aufs Netz warten.
async function loadData() {
  const alt = store.get('cache', null);
  if (!alt?.rezepte?.length) { if (!await ladeNetz(30000)) setDaten({ rezepte: [] }); return; }
  setDaten(alt);
  if (document.readyState === 'loading') await new Promise(ok => document.addEventListener('DOMContentLoaded', ok, { once: true }));  // sync.js muss geladen sein
  setTimeout(async () => {
    const vorher = R;
    if (!await ladeNetz(20000)) return;
    const a = document.activeElement, [, h = '', id] = (location.hash || '#/').split('/');
    if (a && /INPUT|TEXTAREA/.test(a.tagName) || document.querySelector('.sheet-bg') || ovZu.length) return;
    // Rezeptseite nur neu zeichnen, wenn sich genau dieses Rezept geändert hat
    const anders = h === 'rezept' && JSON.stringify(vorher.find(r => r.id === id)) !== JSON.stringify(byId(id));
    if (anders || ['', 'register', 'kategorie', 'region', 'plan', 'liste'].includes(h)) { const y = scrollY; route(); scrollTo(0, y); }
  }, 600);
}

/* ---------- Mengen ---------- */
const nf = v => String(v).replace('.', ',');
function fmt(m, e) {
  if (m == null || isNaN(m)) return '';
  e = e || '';
  if (e === 'g' && m >= 1000) return nf(Math.round(m / 100) / 10) + ' kg';
  if (e === 'ml' && m >= 1000) return nf(Math.round(m / 100) / 10) + ' l';
  if (e === 'g' || e === 'ml') return (m >= 10 ? Math.round(m) : nf(Math.round(m * 10) / 10)) + ' ' + e;
  const r = Math.round(m * 4) / 4, w = Math.floor(r), f = r - w;
  const fr = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[f] || '';
  const PL = { Tasse: 'Tassen', Dose: 'Dosen', Scheibe: 'Scheiben', Flasche: 'Flaschen', Prise: 'Prisen' };
  if (m > 1 && PL[e]) e = PL[e];
  return ((w || !fr ? w : '') + fr + ' ' + e).trim();
}
function fmtZ(z, loeffel) {
  if (z.menge == null) return '';
  if (z.menge_bis != null) {
    const e = z.einheit || '';
    if ((e === 'g' || e === 'ml') && z.menge_bis >= 1000) return `${nf(Math.round(z.menge / 10) / 100)}–${nf(Math.round(z.menge_bis / 10) / 100)} ${e === 'g' ? 'kg' : 'l'}`;
    return `${fmt(z.menge, '')}–${fmt(z.menge_bis, e)}`.trim();
  }
  if (loeffel && z.einheit === 'TL' && z.menge >= 3) {
    const el = Math.floor(z.menge / 3 + 1e-9), tl = Math.round((z.menge - el * 3) * 4) / 4;
    return `${el} EL${tl ? ' + ' + fmt(tl, 'TL') : ''}`;
  }
  return fmt(z.menge, z.einheit);
}
// Stückzutaten bei höchstens 1 in die Einzahl: „1 Apfel“ statt „1 Äpfel“
const einzahl = n => n.replace(/Eier$/, 'Ei').replace(/äpfel$/i, m => m[0] === 'Ä' ? 'Apfel' : 'apfel').replace(/blätter$/, 'blatt')
  .replace(/(tte|ate|ane|one|urke|elke|ote|ehe|öhre|ine|ange|ere|el)n$/, '$1');
const scaleIng = (z, f) => { const m = z.menge == null ? null : z.menge * f;
  return { ...z, name: m != null && m <= 1 && ['Stk.', 'Stk', '', undefined].includes(z.einheit) && !z.menge_bis ? einzahl(z.name) : z.name, menge: m, menge_bis: z.menge_bis == null ? null : z.menge_bis * f }; };

/* ---------- Toast & Sheet ---------- */
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2200); }
function sheet(html, onclick) {
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet">${html}</div>`;
  bg.addEventListener('click', e => { if (e.target === bg) bg.remove(); else onclick?.(e, () => bg.remove()); });
  document.body.append(bg); return bg;
}

/* ---------- Woche ---------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function monday(off = 0) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + off * 7); return d; }
function weekDays(off) { const m = monday(off); return [...Array(7)].map((_, i) => { const d = new Date(m); d.setDate(m.getDate() + i); return d; }); }
let weekOff = 0;
const planGet = () => store.get('plan', {});
function planAdd(date, id, port) { const p = planGet(); (p[date] ||= []).push({ id, port }); store.set('plan', p); }

/* ---------- Ansichten ---------- */
const view = () => $('#view');
const card = r => `<a class="item" href="#/rezept/${r.id}">${r.thumb ? `<img src="${r.thumb}" alt="" loading="lazy">` : '<span class="ph"></span>'}<div><b>${esc(r.titel)}</b><small>${[zeit(r), portKurz(r), kcalText(r)].filter(Boolean).join(' · ')}</small>${ampMini(r)}</div>${favs().includes(r.id) ? `<span class="favmark">${ic('heart', 15)}</span>` : ''}</a>`;
const favs = () => store.get('fav', []);
const kcalText = (r, lang) => {
  const h = r.nw ? `≈ ${r.nw.g[0]} kcal/100 g` : '', pro = r.kcal && r.kcal_basis !== 'gesamt' ? `${r.kcal} kcal pro ${r.kcal_basis}` : '';
  if (!h) return !r.kcal ? '' : `≈ ${r.kcal} kcal${lang ? (pro ? ' pro ' + r.kcal_basis : ' gesamt') : r.kcal_basis === 'Portion' ? '' : ' / ' + r.kcal_basis}`;
  return !lang ? '' : pro ? `${h} · ${pro}` : h;
};
const portKurz = r => r.rechner ? '' : r.skala === 'faktor' ? '' : r.portion_label ? '' : r.portionen + (r.portionen === 1 ? ' Portion' : ' Portionen');
function zeit(r) { const m = r.zeiten?.gesamt; if (!m) return ''; return m >= 60 ? `${Math.floor(m / 60)} Std.${m % 60 ? ' ' + (m % 60) : ''}` : `${m} Min.`; }
const kats = () => [...new Set(R.map(r => r.kategorie))];

function vStart() {
  const heute = (planGet()[iso(new Date())] || []).map(x => byId(x.id)).filter(Boolean);
  const fav = favs().map(byId).filter(Boolean).sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
  view().innerHTML = `<div class="wrap start">
    <form class="search suche" id="sf">${ic('search')}<input id="q" placeholder="Rezept oder Zutat suchen …" autocomplete="off" enterkeyhint="search"><span class="stamp">探</span></form>
    <div id="res"></div>
    <div id="home">
    <div id="buecher">${umschalter()}${buecher()}</div>
    ${heute.length ? `<div class="lbl">Heute im Plan <span class="k">今日</span></div>${heute.map(card).join('')}` : ''}
    ${dojoStapel()}
    <div class="lbl">Werkzeug <span class="k">道具</span></div>
    <a class="item tool" href="#/werkzeug/umrechner"><div><b>Umrechner</b><small>ml ↔ Gramm, Löffel, Tassen, Unzen, °F</small></div><span class="go">${ic('chev')}</span></a>
    <div class="lbl">Favoriten <span class="k">好物</span></div>
    ${fav.map(card).join('') || `<div class="empty">Noch keine Favoriten. Im Rezept auf „${ic('heart', 13)} Favorit“ tippen.</div>`}
    </div>
  </div>`;
  const run = () => {
    const q = $('#q').value.trim().toLowerCase();
    $('#home').hidden = !!q;
    if (!q) { $('#res').innerHTML = ''; return; }
    const hits = R.filter(r => [r.titel, r.untertitel, r.kategorie, ...(r.tags || []), ...r.zutaten.map(z => z.name)].join(' ').toLowerCase().includes(q));
    $('#res').innerHTML = `<div class="lbl" style="margin-top:0">${hits.length} ${hits.length === 1 ? 'Rezept' : 'Rezepte'}</div>` + (hits.map(card).join('') || '<div class="empty">Nichts gefunden. Probier eine Zutat, z. B. „Hähnchen“.</div>');
  };
  $('#q').addEventListener('input', run);
  $('#sf').addEventListener('submit', e => { e.preventDefault(); $('#q').blur(); });
  bindUmschalter();
}
// Kategorien in Bento-Reihenfolge (meiste Rezepte zuerst); der Stoffrücken je Kategorie folgt dieser Reihenfolge
// Pizza gibt es nur noch als Handwerk-Buch, nicht als Kategorie-Heft
const NUR_BUCH = ['Pizza'];
const katsBento = () => { const order = Object.keys(KAT), anz = k => R.filter(r => r.kategorie === k).length; return kats().filter(k => !NUR_BUCH.includes(k)).sort((a, b) => anz(b) - anz(a) || (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99)); };
const kanjiZahl = n => { const z = '〇一二三四五六七八九'; if (n < 10) return z[n]; const t = Math.floor(n / 10), e = n % 10; return (t > 1 ? z[t] : '') + '十' + (e ? z[e] : ''); };
// Kategorie-Bento (4 Spalten): oben „Alle Rezepte“, darunter je mehr Rezepte desto größer die Kachel (ab 10 groß, ab 4 breit)
const bentoTyp = n => n >= 10 ? 'gross' : n >= 4 ? 'breit' : 'klein';
function katKacheln() {
  const order = Object.keys(KAT), anz = k => R.filter(r => r.kategorie === k).length;
  const alle = `<a class="bk alle" href="#/register"><span class="kk">全</span><div><b>Alle Rezepte</b><small>A–Z · ${R.length}</small></div><span class="pf">→</span></a>`;
  const ns = katsBento().map(anz), lo = Math.min(...ns), hi = Math.max(...ns);
  // Papierstapel je nach Rezeptzahl: halb so dick (wenigste) bis anderthalbmal so dick (meiste)
  const dicke = n => hi > lo ? (0.5 + (n - lo) / (hi - lo)).toFixed(2) : 1;
  return alle + katsBento().map((k, i) => {
    const f = KATICON[k], n = anz(k), typ = bentoTyp(n), r = ` r${i % 5 + 1}" style="--d:${dicke(n)}`;
    const bild = f ? `<img src="icons/kat/${f}.png" alt="">` : `<span class="kk">${kanji(k)}</span>`;
    const text = `<b>${esc(k)}</b><small>${n} ${n === 1 ? 'Rezept' : 'Rezepte'}</small>`;
    const papier = '<span class="seiten s2" aria-hidden="true"></span><span class="seiten" aria-hidden="true"></span><span class="deckel" aria-hidden="true"></span>';
    return typ === 'klein' ? `<a class="bk klein${k.length > 11 ? ' lang' : ''}${r}" href="#/kategorie/${encodeURIComponent(k)}">${papier}${bild}${text}</a>`
      : `<a class="bk ${typ}${r}" href="#/kategorie/${encodeURIComponent(k)}">${papier}<div>${text}</div>${bild}</a>`;
  }).join('');
}
// Zeilenhöhe so wählen, dass das ganze Bento auf den ersten Bildschirm passt
function kachelnEinpassen() {
  const g = $('#kacheln'); if (!g || !g.offsetParent) return;
  // Kacheln so groß wie möglich, aber vollständig über der Navigation (gemessen statt geschätzt)
  const nav = $('#nav')?.getBoundingClientRect().top || window.innerHeight - 64;
  const grenze = nav + window.scrollY - 12;
  let u = 72;
  g.style.setProperty('--u', u + 'px');
  while (u > 30 && g.getBoundingClientRect().bottom + window.scrollY > grenze) { u -= 1; g.style.setProperty('--u', u + 'px'); }
}
// Japanisches Muster je Kategorie als Seitenhintergrund (blendet von unten ein), Start: Seigaiha-Wellen
const MUSTER = { 'Hauptgerichte': 'asanoha', 'Backen': 'sakura', 'Suppen': 'seigaiha', 'Saucen': 'nami', 'Beilagen': 'tatewaku', 'Brot': 'kikko', 'Salate': 'shippo', 'Desserts': 'ichimatsu', 'Getränke': 'yagasuri', 'Gewürze': 'uroko', 'Pizza': 'tsuru', 'Grundrezepte': 'sayagata', 'Frühstück': 'sakura' };
function seitenMuster(kat, art) {
  const m = kat && MUSTER[kat];
  document.body.dataset.muster = m ? art : art === 'start' ? 'start' : '';
  document.body.style.setProperty('--muster', m ? `url(${new URL(`bilder/muster/${m}.jpg`, location.href).href})` : 'none');
}
window.addEventListener('resize', kachelnEinpassen);

function katListe() {
  const order = Object.keys(KAT);
  return kats().sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99)).map(k => { const f = KATICON[k]; return `<a class="cat" href="#/kategorie/${encodeURIComponent(k)}"><span class="kb">${f ? `<img src="icons/kat/${f}.png" alt="">` : `<span class="kk">${kanji(k)}</span>`}</span><b>${esc(k)}</b><span class="kj">${kanji(k)}</span><span class="dots"></span><small>${R.filter(r => r.kategorie === k).length}</small></a>`; }).join('');
}
// Kategorie-/Registerseite als Edo-Buchseite (Variante B4): Doppelrahmen, Washi-Kanji-Leiste rechts, Rezepte als gerahmte Drucke
const druckTitel = t => esc(t).replace(/(\d) (°C|°F|g|kg|ml|l|Min\.)/g, '$1 $2');
const druck = r => `<a class="druck" href="#/rezept/${r.id}"><span class="bild">${r.bild ? `<img src="${r.bild}" alt="" loading="lazy">` : ''}</span><b>${druckTitel(r.titel)}</b><small>${[zeit(r), kcalText(r)].filter(Boolean).join(' · ')}${favs().includes(r.id) ? ` ${ic('heart', 11)}` : ''}</small>${ampMini(r)}</a>`;
const buchseite = (titel, kj, list) => `<section class="buchseite"><div class="bs-inhalt"><h1>${esc(titel)}</h1><div class="mk">— 目録 — Inhalt · ${list.length} ${list.length === 1 ? 'Rezept' : 'Rezepte'} —</div>
  ${list.length ? `<div class="drucke">${list.map(druck).join('')}</div>` : '<div class="empty">Noch leer.</div>'}</div>
  <div class="hashira"><span>${kj}</span><span>${kj}</span></div></section>`;
function vRegister(kat) {
  const zurueck = `<a class="back plain" href="#/">${ic('back', 16)} Start</a>`;
  const list = kat ? R.filter(r => r.kategorie === kat) : [...R];
  list.sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
  view().innerHTML = `<div class="wrap register">${zurueck}${buchseite(kat || 'Alle Rezepte', kat ? kanji(kat) : '全', list)}</div>`;
}

/* --- Rezept --- */
let timers = {};
// Nährwerte: Kacheln oben, genaue Tabelle unten, Ampel nach britischen Grenzwerten je 100 g
const NW_NAMEN = ['Energie', 'Fett', 'davon ges. Fettsäuren', 'Kohlenhydrate', 'davon Zucker', 'Ballaststoffe', 'Eiweiß', 'Salz'];
const AMP_I = [1, 2, 4, 7], AMP_K = ['F', 'gF', 'Z', 'S'], AMP_N = ['Fett', 'ges. Fett', 'Zucker', 'Salz'], STUFE = { g: 'niedrig', o: 'mittel', r: 'hoch' };
const ampHoch = r => r.kategorie === 'Getränke' ? [8.75, 2.5, 11.25, .75] : [17.5, 5, 22.5, 1.5];
const nwWert = (v, i) => i === 0 ? `${Math.round(v)} kcal` : `${nf(v < 10 ? v.toFixed(1) : Math.round(v))} g`;
const P_LO = [7, 2, 9, .6], P_HI = [21, 6, 27, 1.8];
const ampStufeP = (v, k) => v <= P_LO[k] ? 'g' : v <= P_HI[k] ? 'o' : 'r';
const ampPosP = (r, k) => { const x = r.nw.p[AMP_I[k]], lo = P_LO[k], hi = P_HI[k];
  return x <= lo ? x / lo * 33.3 : x <= hi ? 33.3 + (x - lo) / (hi - lo) * 33.3 : Math.min(98, 66.6 + (x - hi) / hi * 33.3); };
const ampMini = r => { if (!r.nw) return ''; const pp = !!r.nw.p, g = pp ? r.nw.p : r.nw.g, z = v => nf(v < 10 ? v.toFixed(1) : Math.round(v));
  const T = [['kcal', Math.round(g[0]), 'n'], ['Fett', z(g[1]), pp ? ampStufeP(g[1], 0) : 'n'], ['KH', z(g[3]), 'n'], ['Zucker', z(g[4]), pp ? ampStufeP(g[4], 2) : 'n'], ['Eiweiß', z(g[6]), 'n']];
  return `<span class="nwm" title="${pp ? 'pro Portion' : 'je 100 g'}">${T.map(([n, v, c]) => `<span class="${c}"><small>${n}</small><em>${v}</em></span>`).join('')}</span>`; };
const portG = x => x.nw?.p && x.nw.g[0] ? Math.round(x.nw.p[0] / x.nw.g[0] * 100 / 10) * 10 : 0;
const nwHinw = r => nwModus(r) === 'p' ? `${portG(r) ? `1 ${esc(r.nw.pl || 'Portion')} ≈ ${portG(r)} g. ` : ''}Skala pro Portion: grün bis 10 %, gelb bis 30 %, rot über 30 % vom Tagesbedarf. Aus den Zutaten geschätzt.` : 'Je 100 g, ohne Bewertung. Die Farben siehst du unter „Portion“. Aus den Zutaten geschätzt.';
const nwModus = r => r.nw.p && store.get('nwmodus', 'g') === 'p' ? 'p' : 'g';
const nwTg = r => r.nw.p ? `<div class="nw-tg noprint">${[['g', '100 g'], ['p', r.nw.pl]].map(([m, t]) => `<button data-m="${m}"${nwModus(r) === m ? ' class="on"' : ''}>${t}</button>`).join('')}</div>` : '<div class="nw-tg"><button class="on">100 g</button></div>';
const AMP_LO = [3, 1.5, 5, .3];
// Skala grün–gelb–rot (je 100 g): Strich an der Stelle des Gerichts, rechts endet die Skala beim Doppelten von „hoch“
const ampPos = (r, k) => { const x = r.nw.g[AMP_I[k]], lo = r.kategorie === 'Getränke' ? [1.5, .75, 2.5, .3][k] : AMP_LO[k], hi = ampHoch(r)[k];
  return x <= lo ? x / lo * 33.3 : x <= hi ? 33.3 + (x - lo) / (hi - lo) * 33.3 : Math.min(98, 66.6 + (x - hi) / hi * 33.3); };
const skala = (r, k) => `<div class="sk"><span></span><span></span><span></span><i style="left:${ampPosP(r, k).toFixed(1)}%"></i></div>`;
const nwKacheln = r => { const v = r.nw[nwModus(r)];
  const T = [['Energie', `${Math.round(v[0])} kcal <em>· ${Math.round(v[0] * 4.184)} kJ</em>`, -1, 1], ['Fett', nwWert(v[1], 1), 0], ['ges. Fett', nwWert(v[2], 2), 1], ['Kohlenhydrate', nwWert(v[3], 3), -1], ['davon Zucker', nwWert(v[4], 4), 2], ['Eiweiß', nwWert(v[6], 6), -1], ['Salz', nwWert(v[7], 7), 3]];
  const p = nwModus(r) === 'p';
  return `<div class="ra">${T.map(([n, x, k, w]) => `<div${w ? ' class="w2"' : ''}${p && k >= 0 ? ` title="${AMP_N[k]} pro Portion: ${STUFE[ampStufeP(r.nw.p[AMP_I[k]], k)]}"` : ''}><small>${n}</small><b>${x}</b>${p && k >= 0 ? skala(r, k) : ''}</div>`).join('')}</div>`; };
// einfache deutsche Silbentrennung mit weichen Trennstrichen (für schmale Tabellenkästen)
const ANLAUT = ['schw', 'schl', 'schm', 'schn', 'schr', 'spr', 'str', 'sch', 'chr', 'pfl', 'pfr', 'bl', 'br', 'dr', 'fl', 'fr', 'gl', 'gr', 'kl', 'kn', 'kr', 'pl', 'pr', 'tr', 'zw', 'sp', 'st', 'ch', 'ck', 'ph', 'pf', 'qu', 'th'];
const trennWort = w => {
  if (w.length < 7 || /[^a-zäöüß]/i.test(w)) return w;
  const V = c => 'aeiouäöüy'.includes(c.toLowerCase()), st = [];
  let i = 0; while (i < w.length && !V(w[i])) i++;
  while (i < w.length) {
    while (i < w.length && V(w[i])) i++;
    const a = i; while (i < w.length && !V(w[i])) i++;
    if (i >= w.length) break;
    const lauf = w.slice(a, i).toLowerCase();
    let k = lauf.length - 1; for (const o of ANLAUT) if (lauf.endsWith(o) && lauf.length - o.length < k + 1) { k = lauf.length - o.length; break; }
    const pos = a + Math.max(0, Math.min(k, lauf.length - 1)); if (pos >= 2 && w.length - pos >= 3) st.push(pos);
  }
  let o = '', l = 0; st.forEach(p => { o += w.slice(l, p) + '\u00AD'; l = p; }); return o + w.slice(l);
};
const trenn = t => t.replace(/[A-Za-zÄÖÜäöüß]+/g, trennWort);
// Rezept als Tabelle (Zutaten links, Arbeitsschritte als Kästen rechts daneben)
const QUER = matchMedia('(orientation: landscape) and (max-height: 600px)');
function tabelleHTML(r, port) {
  let nr = 0;
  const zell = (roh, notes) => {
    let [t, note] = roh.split(' * ');
    let h = esc(trenn(t)).replace(/⏱(\d+)/g, (_, m) => `<button class="timer" data-min="${m}" data-x="${esc(t.replace(/⏱\d+/, '').trim())}">${ic('clock', 11)}<span>${m}′</span></button>`);
    if (note) { nr++; notes.push([nr, note]); h += `<sup>*${nr}</sup>`; }
    return h;
  };
  return r.tabelle.map(t => {
    const notes = [], n = t.zeilen.length;
    const cells = (t.zellen || []).map(c => { const m = /^(\d+)(?:-(\d+))?\s+(\d+)(?:\+(\d+))?(!?)\s+(.*)$/.exec(c); return m && { r0: +m[1], r1: +(m[2] ?? m[1]), c: +m[3], cs: +(m[4] || 1), end: !!m[5], t: m[6] }; }).filter(Boolean);
    const C = Math.max(1, ...cells.map(c => c.c + c.cs - 1)), grid = Array.from({ length: n }, () => Array(C + 1).fill(null));
    cells.forEach(c => { for (let y = c.r0; y <= Math.min(c.r1, n - 1); y++) for (let x = c.c; x < c.c + c.cs && x <= C; x++) grid[y][x] = (y === c.r0 && x === c.c) ? c : 'x'; });
    const kopf = (t.kopf || []).map(k => `<tr><td class="kopf" colspan="${C + 1}">${zell(k, notes)}</td></tr>`).join('');
    const rows = t.zeilen.map((z, y) => {
      let zt;
      if (typeof z === 'number') { const s = scaleIng(r.zutaten[z], port / r.portionen), m = fmtZ(s, r.loeffel).replace(/ Stk\.$/, ''); zt = `<td class="z">${m ? `<b>${esc(m)}</b> ` : ''}${esc(trenn(s.name))}${s.hinweis ? `<small>${esc(s.hinweis)}</small>` : ''}</td>`; }
      else zt = `<td class="z frei">${esc(trenn(z))}</td>`;
      let h = '';
      for (let x = 1; x <= C; x++) { const g = grid[y][x]; if (g === 'x') continue; if (!g) { h += '<td class="o"></td>'; continue; } h += `<td class="a${g.end ? ' end' : ''}" rowspan="${g.r1 - g.r0 + 1}" colspan="${g.cs}">${zell(g.t, notes)}</td>`; }
      return `<tr>${zt}${h}</tr>`;
    }).join('');
    const fuss = (t.fuss || []).map(k => `<tr><td class="kopf" colspan="${C + 1}">${zell(k, notes)}</td></tr>`).join('');
    return `${t.titel ? `<div class="tb-titel">${esc(t.titel)}</div>` : ''}<div class="tb-wrap"><table class="rtab" lang="de">${kopf}${rows}${fuss}</table></div><div class="tb-mehr">seitlich wischen für alle Schritte →</div>${notes.length ? `<div class="tb-noten">${notes.map(([i, x]) => `<p><b>*${i}</b> ${esc(x)}</p>`).join('')}</div>` : ''}`;
  }).join('');
}
function vRezept(id) {
  const r = byId(id);
  if (!r) { view().innerHTML = `<div class="wrap">${brand}<h2>Rezept nicht gefunden</h2><a class="btn" href="#/">Zur Startseite</a></div>`; return; }
  const portKey = 'port.' + id;
  let port = store.get(portKey, r.portionen);
  notizAufraeumen();
  const note = notizGet(id);
  const rIng = () => { let g = null; return r.zutaten.map(z => { const s = scaleIng(z, port / r.portionen); const kopf = s.gruppe && s.gruppe !== g ? `<div class="grp">${esc(s.gruppe)}</div>` : ''; g = s.gruppe || g; return `${kopf}<div class="ing"><span>${esc(s.name)}${s.hinweis ? ` <small>${esc(s.hinweis)}</small>` : ''}</span><span class="dots"></span><em>${fmtZ(s, r.loeffel)}</em></div>`; }).join(''); };
  const faktor = r.skala === 'faktor', schritt = r.schritt || (faktor ? 0.5 : 1);
  const portText = p => faktor ? `Rezeptmenge ${nf(p)}×` : r.portion_label ? `${nf(p)} ${r.portion_label}` : p + (p === 1 ? ' Portion' : ' Portionen');
  const pair = (r.passt_dazu || []).map(p => { const t = p.id && byId(p.id); return t ? `<a href="#/rezept/${t.id}"><small>${esc(p.typ)}</small>${esc(t.titel)}</a>` : `<span><small>${esc(p.typ)}</small>${esc(p.name)}</span>`; }).join('');
  const backlinks = R.filter(x => x.id !== id && (x.passt_dazu || []).some(p => p.id === id));
  const tab = !r.rechner && r.tabelle?.length;
  const rTab = () => tabelleHTML(r, port);
  view().innerHTML = `<div class="wrap">
    <div class="rimg"><img src="${r.bild}" alt=""><button class="back" onclick="history.length>1?history.back():location.hash='#/'" aria-label="Zurück">${ic('back')}</button></div>
    <div class="lbl" style="margin-top:0">${esc(r.kategorie)} <span class="k">${kanji(r.kategorie)}</span></div>
    <div class="rt">${esc(r.titel)}</div>${r.untertitel ? `<p class="untertitel">${esc(r.untertitel)}</p>` : ''}
    <div class="meta">${[zeit(r), r.zeiten?.arbeit ? r.zeiten.arbeit + ' Min. Arbeit' : '', r.nw ? '' : kcalText(r, true)].filter(Boolean).join(' · ')}</div>
    <div class="actions">
      <button class="btn red" id="cookBtn">${ic('play', 14)} Kochmodus</button>
      <button class="btn" id="planBtn">${ic('cal', 14)} Einplanen</button>
      <button class="btn herz${favs().includes(id) ? ' on' : ''}" id="favBtn" aria-label="Merken">${ic('heart', 14)} <span>${favs().includes(id) ? 'Favorit' : 'Merken'}</span></button>
      <button class="btn" id="listBtn">${ic('cart', 14)} Auf die Liste</button>
      ${['Hauptgerichte', 'Suppen'].includes(r.kategorie) ? `<button class="btn" id="beilBtn">${ic('plus', 14)} Beilage dazu</button>` : ''}
    </div>
    ${r.rechner === 'pizzateig' ? `<div class="lbl" style="margin-top:0">Teigrechner <span class="k">計算</span></div><div id="rechner">${pizzaHTML(pizzaState())}</div><p class="info" style="margin-top:10px">Berechnung wie im Pizzateig-Rechner von pizzapastabros.ch.</p>` : `
    ${r.nw ? `<div class="nw" id="nwOben"><div class="kopf"><div class="lbl">Nährwerte <span class="k">栄養</span></div>${nwTg(r)}</div><div class="nwk">${nwKacheln(r)}</div><p class="hinw" id="nwHinw">${nwHinw(r)}</p><div id="nwBeil"></div></div>` : ''}
    <div class="stepper"><button id="pm" aria-label="Weniger">−</button><b id="pv">${portText(port)}</b><button id="pp" aria-label="Mehr">+</button></div>
    ${r.form ? `<p class="hint">Original für ${esc(r.form)}</p>` : ''}${r.ergibt ? `<p class="hint">${esc(r.ergibt)}</p>` : ''}
    ${tab ? `<div class="ansicht noprint"><button data-v="tabelle">${ic('grid', 14)} Tabelle</button><button data-v="schritte">${ic('list', 14)} Schritte</button></div>` : ''}
    <div id="klassisch"><div class="lbl">Zutaten <span class="k">材料</span></div><div id="ings">${rIng()}</div>`}
    <div class="lbl">Zubereitung <span class="k">作り方</span></div>
    ${r.schritte.map((s, i) => `<div class="st"><i>${String(i + 1).padStart(2, '0')}</i><div>${esc(s.text)}${s.timer_min ? `<br><button class="timer" data-t="${i}" data-min="${s.timer_min}">${ic('clock', 14)} <span>${s.timer_min} Min. Timer</span></button>` : ''}</div></div>`).join('')}
    ${!r.rechner ? '</div>' : ''}${tab ? `<div id="tabview"><div class="lbl">Rezept auf einen Blick <span class="k">一覧</span></div><button class="tb-gross-btn noprint" id="tabGrossBtn">⤢ Kochmodus</button><div id="tabs">${rTab()}</div><p class="tb-hint">Von links nach rechts lesen: Was in einem Kasten zusammensteht, kommt in diesem Schritt zusammen. Doppelt tippen öffnet den Kochmodus.</p></div>` : ''}
    <div id="beil"></div>
    ${r.tipps?.length ? `<div class="lbl">Tipps und Tricks <span class="k">技</span></div>${r.tipps.map(t => `<div class="tip"><span class="stamp">技</span><div>${esc(t)}</div></div>`).join('')}` : ''}
    ${pair || backlinks.length ? `<div class="lbl">Passt dazu <span class="k">相性</span></div><div class="pair">${pair}${backlinks.map(b => `<a href="#/rezept/${b.id}"><small>passt zu</small>${esc(b.titel)}</a>`).join('')}</div>` : ''}
    <div class="lbl noprint">Meine Notizen</div>
    <textarea class="note noprint" id="note" placeholder="z. B. „Beim nächsten Mal weniger Salz“">${esc(note)}</textarea>
    <div class="notiz-ges noprint" id="notizGes" hidden></div>
    <div class="notiz-senden noprint" id="notizLeiste"><button class="btn fill" id="notizSend">An Claude senden</button><p class="hinw" id="notizStatus"></p></div>
    ${r.originalfoto ? `<div class="lbl">Originalrezept</div><div class="origfoto"><img src="${r.originalfoto}" alt="Originalfoto" loading="lazy"></div>` : ''}
    <div class="quelle">${r.quelle?.url ? `Quelle: <a href="${esc(r.quelle.url)}" target="_blank" rel="noopener">${esc(r.quelle.name || r.quelle.url)}</a>` : r.quelle?.name ? 'Quelle: ' + esc(r.quelle.name) : ''}${r.quelle?.bewertung ? ' · ' + esc(r.quelle.bewertung) : ''}</div>
    <button class="del noprint" id="delBtn">Rezept löschen</button>
  </div>`;
  const setPort = v => { port = Math.max(schritt, Math.min(faktor ? 10 : 1000, Math.round(v / schritt) * schritt)); store.set(portKey, port); $('#pv').textContent = portText(port); $('#ings').innerHTML = rIng(); if (tab) { $('#tabs').innerHTML = rTab(); bindTabTimer(); } beilZeig?.(); };
  if (r.rechner === 'pizzateig') pizzaBind($('#rechner')); else { $('#pm').onclick = () => setPort(port - schritt); $('#pp').onclick = () => setPort(port + schritt); }
  const nwBind = () => view().querySelectorAll('.nw-tg button[data-m]').forEach(b => b.onclick = () => { store.set('nwmodus', b.dataset.m); view().querySelector('#nwOben .nwk').innerHTML = nwKacheln(r); $('#nwHinw').innerHTML = nwHinw(r); view().querySelectorAll('.nw-tg button[data-m]').forEach(x => x.classList.toggle('on', x.dataset.m === b.dataset.m)); beilZeig?.(); });
  if (r.nw) nwBind();
  // Notiz wird beim Tippen gespeichert; erst „An Claude senden“ gibt sie zum Umsetzen frei.
  // Danach ersetzt eine Karte das Feld, bis Claude fertig ist. Dann ist das Feld wieder leer.
  let notizT, notizEdit = false;
  const notizZeig = () => {
    const feld = $('#note'), v = store.get('notizGesendet', {})[id], ges = gesText(v).trim(), fertig = notizFertig(id), nst = SB.stand?.().notizen?.[id];
    if (fertig && feld.value.trim() === ges && !(notizEdit && document.activeElement === feld)) { clearTimeout(notizT); feld.value = ''; notizEdit = false; }
    const t = feld.value.trim(), wartet = !!ges && !fertig, karte = wartet && t === ges && !notizEdit;
    const datum = z => z ? ' am ' + new Date(z).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }) : '';
    feld.hidden = $('#notizLeiste').hidden = karte; $('#notizGes').hidden = !karte;
    if (karte) {
      const unterwegs = SB.stand?.().ausstehend;
      $('#notizGes').innerHTML = `<div class="kopf"><span class="st">送</span><b>${unterwegs ? 'Wird gesendet …' : '✓ Abgeschickt'}</b><small>${v?.t ? new Date(v.t).toLocaleString('de-DE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</small></div>
        <q>${esc(ges)}</q><div class="fuss"><small>${unterwegs && !navigator.onLine ? 'Kein Netz: geht raus, sobald du wieder online bist.' : 'Claude bearbeitet es ' + esc(naechsterLauf()) + '.'}</small><button id="notizAendern">Ändern</button></div>`;
      $('#notizAendern').onclick = () => { notizEdit = true; notizZeig(); feld.focus(); };
      return;
    }
    const btn = $('#notizSend');
    btn.disabled = !t || (wartet && t === ges);
    btn.textContent = wartet ? 'Änderung senden' : 'An Claude senden';
    $('#notizStatus').innerHTML = t ? (wartet && t === ges ? 'Schon abgeschickt.' : '<b class="offen">Noch nicht abgeschickt</b>')
      : nst ? `<span class="ok">✓ Erledigt${datum(nst.zeit)}: ${esc(nst.ergebnis || 'Rezept angepasst')}</span>`
      : 'Schreib eine Bemerkung und sende sie. Claude passt das Rezept dann an.';
  };
  notizNeu = () => { if ($('#note') && location.hash === '#/rezept/' + id) notizZeig(); };
  $('#note').oninput = e => { clearTimeout(notizT); const v = e.target.value; notizT = setTimeout(() => notizSet(id, v), 600); notizEdit = true; notizZeig(); };
  $('#notizSend').onclick = () => {
    if (!SB.auth?.()) { toast('Zum Senden bitte zuerst anmelden (Liste → „Nicht geteilt · anmelden“)'); return; }
    const v = $('#note').value; clearTimeout(notizT); notizSet(id, v);
    const g = { ...store.get('notizGesendet', {}) }; g[id] = { text: v.trim(), t: Date.now() }; store.set('notizGesendet', g);
    notizEdit = false; notizZeig();
  };
  notizZeig();
  $('#cookBtn').onclick = () => kochmodus(r, port);
  $('#listBtn').onclick = () => { const x = store.get('extra', []); x.push({ id, port }); store.set('extra', x); toast(r.rechner ? `${r.titel} ist auf der Liste` : `${r.titel} (${port} Port.) ist auf der Liste`); };
  $('#planBtn').onclick = () => planPicker(id, port, beilGet(id));
  const beilZeig = () => {
    const el = $('#beil'), liste = beilGet(id), knopf = $('#beilBtn'); if (!el) return;
    if (knopf) knopf.innerHTML = `${ic('plus', 14)} ${liste.length ? 'Beilagen ändern' : 'Beilage dazu'}`;
    const nb = $('#nwBeil'), alle = [r, ...liste], nwo = $('#nwOben'), mit = liste.length && alle.every(x => x.nw?.p);
    nwo?.classList.toggle('mit-beil', !!mit);
    if (nb) nb.innerHTML = mit ? (() => {
      const m = store.get('nwmodus', 'g') === 'p' ? 'p' : 'g', I = [0, 1, 2, 3, 4, 6, 7], H = ['kcal', 'Fett', 'ges. FS', 'KH', 'Zucker', 'Eiweiß', 'Salz'];
      const A = { 1: 0, 2: 1, 4: 2, 7: 3 };
      const fb = (v, i) => m === 'p' && i in A ? ampStufeP(v, A[i]) : '';
      const w = (v, i) => i === 0 ? Math.round(v) : nf(v < 10 ? v.toFixed(1) : Math.round(v));
      const gew = x => x.nw.p[0] / x.nw.g[0] * 100, G = alle.reduce((a, x) => a + gew(x), 0);
      const sumP = I.map(i => alle.reduce((a, x) => a + x.nw.p[i], 0)), sum = m === 'p' ? sumP : sumP.map(v => v / G * 100);
      const zeile = (name, v, kl, gr) => `<tr${kl ? ` class="${kl}"` : ''}><td>${name}${m === 'p' && gr ? `<small class="nwb-g">≈ ${gr} g</small>` : ''}</td>${I.map((i, j) => `<td class="${fb(v[j], i)}"><span>${w(v[j], i)}</span></td>`).join('')}</tr>`;
      return `<div class="nwb"><div class="nwb-t">Mit ${liste.length} Beilage${liste.length > 1 ? 'n' : ''} · ${m === 'p' ? 'pro Portion' : 'je 100 g'}</div><table><tr><th></th>${H.map(h => `<th>${h}</th>`).join('')}</tr>
        ${alle.map(x => zeile(esc(x.titel), I.map(i => x.nw[m][i]), '', portG(x))).join('')}${zeile('Zusammen', sum, 'sum', alle.reduce((a, x) => a + portG(x), 0))}</table>
        <p class="hinw">${m === 'p' ? 'Grün bis 10 %, gelb bis 30 %, rot über 30 % vom Tagesbedarf. Kalorien, Kohlenhydrate und Eiweiß werden nicht bewertet.' : 'Je 100 g, ohne Bewertung. Die Farben siehst du unter „Portion“.'} Werte in g, Energie in kcal.</p></div>`; })() : '';
    if (!liste.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="lbl">${liste.length > 1 ? 'Beilagen' : 'Beilage'} <span class="k">副菜</span></div>` + liste.map(b => {
      const bp = b.skala === 'faktor' ? b.portionen : port, bt = !b.rechner && b.tabelle?.length;
      let g = null; const ing = b.zutaten.map(z => { const x = scaleIng(z, bp / b.portionen); const k = x.gruppe && x.gruppe !== g ? `<div class="grp">${esc(x.gruppe)}</div>` : ''; g = x.gruppe || g; return `${k}<div class="ing"><span>${esc(x.name)}${x.hinweis ? ` <small>${esc(x.hinweis)}</small>` : ''}</span><span class="dots"></span><em>${fmtZ(x, b.loeffel)}</em></div>`; }).join('');
      return `<div class="bl" data-id="${b.id}"><div class="bl-kopf"><img src="${b.thumb}" alt=""><div><b>${esc(b.titel)}</b><small>${b.skala === 'faktor' ? '' : `für ${nf(bp)} Portionen · `}${zeit(b)}</small></div><a class="bl-auf" href="#/rezept/${b.id}">Öffnen</a><button class="bl-x" aria-label="Beilage entfernen">✕</button></div>
      ${bt ? `<div class="bl-tab">${tabelleHTML(b, bp)}</div>` : ''}
      <div class="bl-kl${bt ? '' : ' immer'}"><div class="ing-b">${ing}</div>${b.schritte.map((x, i) => `<div class="st"><i>${String(i + 1).padStart(2, '0')}</i><div>${esc(x.text)}</div></div>`).join('')}</div></div>`;
    }).join('');
    el.querySelectorAll('.bl-x').forEach(x => x.onclick = () => { const bid = x.closest('.bl').dataset.id; beilSet(id, beilGet(id).map(y => y.id).filter(y => y !== bid)); beilZeig(); });
    el.querySelectorAll('.bl-tab').forEach(x => x.addEventListener('dblclick', e => { if (!e.target.closest('.timer')) tabGross?.(); }));
    el.querySelectorAll('.bl-tab .timer').forEach(t => t.onclick = () => startTimer(t, +t.dataset.min, t.dataset.x));
  };
  beilZeig();
  $('#beilBtn')?.addEventListener('click', () => beilageWahl(r, () => { beilZeig(); $('#beil')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  $('#favBtn').onclick = e => { const f = favs(), b = e.currentTarget, an = !f.includes(id); store.set('fav', an ? [...f, id] : f.filter(x => x !== id)); b.classList.toggle('on', an); b.querySelector('span').textContent = an ? 'Favorit' : 'Merken'; toast(an ? 'Zu den Favoriten hinzugefügt' : 'Aus den Favoriten entfernt'); };
  view().querySelectorAll('#klassisch .timer').forEach(b => b.onclick = () => startTimer(b, +b.dataset.min, r.schritte[+b.dataset.t].text));
  const bindTabTimer = () => { view().querySelectorAll('#tabs .timer').forEach(b => b.onclick = () => startTimer(b, +b.dataset.min, b.dataset.x)); requestAnimationFrame(() => view().querySelectorAll('.tb-wrap').forEach(x => x.classList.toggle('mehr', x.scrollWidth > x.clientWidth + 8))); };
  const tabGross = () => kochmodus(r, port, 'tabelle');
  if (tab) {
    $('#tabs').addEventListener('dblclick', e => { if (!e.target.closest('.timer') && !e.currentTarget.closest('.tb-gross')) tabGross(); });
    $('#tabGrossBtn').onclick = tabGross;
    bindTabTimer();
    const w = view().querySelector('.wrap'), zeig = () => { const v = QUER.matches ? 'tabelle' : store.get('ansicht', 'tabelle'); w.classList.toggle('v-tab', v === 'tabelle'); w.classList.toggle('v-quer', QUER.matches); w.querySelectorAll('.ansicht button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); bindTabTimer(); };
    w.querySelectorAll('.ansicht button').forEach(b => b.onclick = () => { store.set('ansicht', b.dataset.v); zeig(); });
    QUER.onchange = () => { if (document.body.contains(w)) zeig(); }; zeig();
  }
  $('#delBtn').onclick = () => {
    if (!confirm(`„${r.titel}“ löschen?`)) return;
    if (!confirm(`Wirklich endgültig löschen?
„${r.titel}“ verschwindet aus dem Kochbuch, mit Foto.`)) return;
    store.set('geloescht', [...store.get('geloescht', []), id]);
    R = R.filter(x => x.id !== id);
    if (SB.auth()) SB.einreichen({ art: 'loeschen', rezept_id: id, notiz: r.titel }).catch(() => toast('Löschauftrag konnte nicht gesendet werden'));
    else window.open(`https://github.com/${REPO}/issues/new?labels=loeschen&title=${encodeURIComponent('Löschen: ' + r.titel)}&body=${encodeURIComponent('id: ' + id)}`, '_blank');
    toast('Gelöscht'); location.hash = '#/';
  };
}
// Tag wählen: diese und nächste Woche als Kacheln, belegte Tage mit Mini-Bild, Portionen direkt einstellbar
function tagWahl({ titel, unter, bild, port, knopf, onWahl, vorwahl }) {
  const plan = planGet(), heute = iso(new Date());
  let wahl = vorwahl || null;
  const reihe = off => `<div class="tage">${weekDays(off).map((d, i) => { const k = iso(d), e = (plan[k] || []).map(x => byId(x.id)).filter(Boolean);
    return `<button class="tg${k < heute ? ' vorbei' : ''}${k === heute ? ' heute' : ''}" data-d="${k}"><b>${WT[i][0]}</b><span>${d.getDate()}</span>${e.length ? `<img src="${e[0].thumb}" alt="">${e.length > 1 ? `<em>+${e.length - 1}</em>` : ''}` : ''}</button>`; }).join('')}</div>`;
  const bg = sheet(`<div class="grip"></div><div class="rk">${bild ? `<img src="${bild}" alt="">` : ''}<div><b>${esc(titel)}</b><small>${unter}</small></div></div>
    <div class="wl">Diese Woche</div>${reihe(0)}<div class="wl">Nächste Woche</div>${reihe(1)}
    ${port != null ? `<div class="portz"><span>Portionen</span><div class="st"><button data-p="-1" aria-label="weniger">−</button><b id="tp">${port}</b><button data-p="1" aria-label="mehr">+</button></div></div>` : ''}
    <button class="okb" id="tok" disabled>Tag wählen</button>`, (e, close) => {
    const t = e.target.closest('[data-d]'), pp = e.target.closest('[data-p]');
    if (t) { wahl = t.dataset.d; zeig(); }
    if (pp) { port = Math.max(1, port + +pp.dataset.p); $('#tp', bg).textContent = port; }
    if (e.target.closest('#tok') && wahl) { close(); onWahl(wahl, port); }
  });
  const zeig = () => {
    bg.querySelectorAll('.tg').forEach(x => x.classList.toggle('wahl', x.dataset.d === wahl));
    const ok = $('#tok', bg); ok.disabled = !wahl;
    if (wahl) { const d = new Date(wahl + 'T12:00'); ok.textContent = `${knopf} ${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'short' })}`; }
  };
  zeig();
}
// Meldung mit Bild und zwei Aktionen (z. B. Rückgängig, Zum Plan)
function meldung(text, bild, aktionen) {
  document.querySelector('.mtoast')?.remove();
  const d = document.createElement('div'); d.className = 'mtoast';
  d.innerHTML = `${bild ? `<img src="${bild}" alt="">` : ''}<span>${esc(text)}</span>${aktionen.map((a, i) => `<button data-a="${i}">${a[0]}</button>`).join('')}`;
  d.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { aktionen[+b.dataset.a][1](); d.remove(); } };
  document.body.append(d); setTimeout(() => d.remove(), 5000);
}
const tagName = k => new Date(k + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long' });
function planPicker(id, port, beil = []) {
  const r = byId(id), ids = [id, ...beil.map(x => x.id)];
  tagWahl({ titel: [r, ...beil].map(x => x.titel).join(' + '), unter: 'Wann gibt es das?', bild: r.thumb, port, knopf: 'Einplanen am', onWahl: (k, p) => {
    ids.forEach(x => planAdd(k, x, p));
    meldung(`${new Date(k + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })} eingeplant`, r.thumb, [['Rückgängig', () => { const pl = planGet(); ids.forEach(x => { const j = (pl[k] || []).findLastIndex(y => y.id === x); if (j >= 0) pl[k].splice(j, 1); }); if (!pl[k]?.length) delete pl[k]; store.set('plan', pl); toast('Zurückgenommen'); }],
      ['Zum Plan', () => { const m = monday(0), d = new Date(k + 'T12:00'); weekOff = Math.round((d - m) / 6048e5); location.hash = '#/plan'; }]]);
  } });
}

/* --- Timer --- */
function beep() { try { const a = new AudioContext(); [0, .35, .7].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.3, a.currentTime + t); o.start(a.currentTime + t); o.stop(a.currentTime + t + .2); }); } catch { } navigator.vibrate?.([300, 150, 300, 150, 300]); }
function startTimer(btn, min, text) {
  const key = text.slice(0, 40), lbl = btn.dataset.l ??= btn.querySelector('span').textContent;
  if (timers[key]) { clearInterval(timers[key]); delete timers[key]; btn.classList.remove('run'); btn.querySelector('span').textContent = lbl; return; }
  const end = Date.now() + min * 60000; btn.classList.add('run');
  const tick = () => {
    const s = Math.max(0, Math.round((end - Date.now()) / 1000));
    btn.querySelector('span').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (!s) { clearInterval(timers[key]); delete timers[key]; btn.classList.remove('run'); btn.querySelector('span').textContent = 'Fertig!'; beep(); toast('Timer abgelaufen: ' + text.slice(0, 40) + '…'); }
  };
  tick(); timers[key] = setInterval(tick, 1000);
}

/* --- Kochmodus --- */
async function kochmodus(r, port, ansicht) {
  let lock = null, zu = false;
  const hatTab = !r.rechner && r.tabelle?.length;
  let modus = ansicht || store.get('kochansicht', 'tabelle'); if (modus !== 'tabelle' || !hatTab) modus = hatTab && modus === 'tabelle' ? 'tabelle' : 'liste';
  const wach = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { } };
  const sicht = () => { if (document.visibilityState === 'visible' && !zu) wach(); };
  document.addEventListener('visibilitychange', sicht); wach();
  const el = document.createElement('div'); el.className = 'cook'; document.body.append(el); document.body.classList.add('tb-offen');
  const kopf = () => `<div class="top"><span>${esc(r.titel)}</span><div class="km-um">${(hatTab ? [['tabelle', 'Tabelle'], ['liste', 'Rezept']] : []).map(([k, l]) => `<button data-m="${k}" class="${modus === k ? 'on' : ''}">${l}</button>`).join('')}</div><button id="cx" aria-label="Beenden">✕</button></div>`;
  const tabelle = () => {
    const beil = beilGet(r.id).map(b => { const bp = b.skala === 'faktor' ? b.portionen : port;
      return `<div class="km-beil"><div class="km-bt">+ ${esc(b.titel)}</div>${!b.rechner && b.tabelle?.length ? tabelleHTML(b, bp) : `<ol class="km-li">${b.schritte.map(x => `<li>${esc(x.text)}</li>`).join('')}</ol>`}</div>`; }).join('');
    return `<div class="km-tab">${tabelleHTML(r, port)}${beil}</div>`;
  };
  const listeTeil = (x, xp) => { let g = null; const fx = xp / x.portionen;
    return `<div class="km-ing">${x.zutaten.map(z => { const y = scaleIng(z, fx); const k = y.gruppe && y.gruppe !== g ? `<div class="grp">${esc(y.gruppe)}</div>` : ''; g = y.gruppe || g; return `${k}<div class="ing"><span>${esc(y.name)}${y.hinweis ? ` <small>${esc(y.hinweis)}</small>` : ''}</span><span class="dots"></span><em>${fmtZ(y, x.loeffel)}</em></div>`; }).join('')}</div>
      ${x.schritte.map((st, j) => `<div class="km-st"><i>${j + 1}</i><div>${esc(st.text)}${st.timer_min ? `<br><button class="timer" data-min="${st.timer_min}" data-x="${esc(st.text.slice(0, 40))}">${ic('clock', 14)} <span>${st.timer_min} Min.</span></button>` : ''}</div></div>`).join('')}`; };
  const liste = () => `<div class="km-tab km-liste">${listeTeil(r, port)}${beilGet(r.id).map(b => `<div class="km-beil"><div class="km-bt">+ ${esc(b.titel)}</div>${listeTeil(b, b.skala === 'faktor' ? b.portionen : port)}</div>`).join('')}</div>`;
  const draw = () => {
    el.classList.add('km-t');
    el.innerHTML = kopf() + (modus === 'tabelle' ? tabelle() : liste());
    el.querySelectorAll('.km-tab .timer').forEach(t => t.onclick = () => startTimer(t, +t.dataset.min, t.dataset.x));
    $('#cx', el).onclick = close;
    el.querySelectorAll('.km-um button').forEach(b => b.onclick = () => { modus = b.dataset.m; store.set('kochansicht', modus); draw(); el.scrollTop = 0; });
  };
  const weg = () => { if (zu) return; zu = true; document.removeEventListener('visibilitychange', sicht); el.remove(); document.body.classList.remove('tb-offen'); lock?.release?.().catch(() => { }); };
  const close = overlayVerlauf(weg);
  draw();
}

/* --- Plan --- */
// Hauptgericht zuerst, Beilagen, Saucen, Salate und Desserts danach
const RANG = { Hauptgerichte: 0, Suppen: 1, Salate: 2, Beilagen: 3, Brot: 4, Saucen: 5, Desserts: 6, Backen: 7, Getränke: 8 };
// Kalenderwoche nach ISO 8601
const kw = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
const sortiert = e => e.map((x, j) => ({ ...x, j, r: byId(x.id) })).filter(x => x.r).sort((a, b) => (RANG[a.r.kategorie] ?? 5) - (RANG[b.r.kategorie] ?? 5));
function vPlan() {
  const plan = planGet(), days = weekDays(weekOff), today = iso(new Date());
  const range = `${days[0].getDate()}.${days[0].getMonth() !== days[6].getMonth() ? days[0].toLocaleDateString('de-DE', { month: 'short' }) : ''}–${days[6].toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}`;
  const liste = sammleListe(), zahl = liste.items.filter(([, x]) => !istVorrat(x)).length;
  view().innerHTML = `<div class="wrap plan">
    <div class="pkopf"><h1>Wochenplan</h1>${SB.pill()}</div>
    <div class="wkopf${weekOff ? '' : ' jetzt'}"><div class="kw"><b>KW ${kw(days[0])}</b><span><em>${{ '-1': 'Letzte Woche', 0: 'Diese Woche', 1: 'Nächste Woche' }[weekOff] || (weekOff < 0 ? 'Vor ' + -weekOff + ' Wochen' : 'In ' + weekOff + ' Wochen')}</em>${range}</span></div>
      <div class="pf">${weekOff ? '<button id="wh" class="zh">Heute</button>' : ''}<button id="wk" aria-label="Woche kopieren">${ic('copy', 15)}</button><button id="wp" aria-label="Woche früher">‹</button><button id="wn" aria-label="Woche später">›</button></div></div>
    <div class="raster">${days.map((d, i) => { const k = iso(d), e = sortiert(plan[k] || []), h = k === today ? ' heute' : '', vb = k < today ? ' vorbei' : '';
      const marke = `<span class="d"><b>${WT[i][0]}</b>${h ? 'Heute' : WT[i][1] + ' ' + d.getDate() + '.'}</span>`;
      if (!e.length) return `<button class="rz leer${h}${vb}" data-k="${k}">${marke}<span class="pl">+ einplanen</span></button>`;
      const n = Math.min(e.length, 4), alleGekocht = e.every(x => x.gekocht);
      return `<button class="rz${h}${vb}" data-k="${k}"><div class="mos m${n}">${e.slice(0, 4).map(x => `<img src="${x.r.thumb}" alt="">`).join('')}</div>${marke}
        ${alleGekocht ? '<span class="sumi">済</span>' : ''}${e.length > 4 ? `<span class="mehr">+${e.length - 4}</span>` : ''}
        <div class="t"><b>${esc(e[0].r.titel)}</b>${e.length > 1 ? `<small>+ ${e.slice(1).map(x => esc(x.r.titel)).join(', ')}</small>` : ''}</div></button>`; }).join('')}
      <a class="rz kauf" href="#/liste"><b>買</b><span>Einkaufsliste</span><small>${zahl ? zahl + ' Zutaten' : 'noch leer'}</small></a></div></div>`;
  if ($('#wh')) $('#wh').onclick = () => { weekOff = 0; vPlan(); };
  $('#wp').onclick = () => { weekOff--; vPlan(); }; $('#wn').onclick = () => { weekOff++; vPlan(); };
  $('#wk').onclick = () => {
    const p = planGet(), alt = weekDays(weekOff), neu = weekDays(weekOff + 1); let n = 0;
    alt.forEach((d, i) => (p[iso(d)] || []).forEach(x => { (p[iso(neu[i])] ||= []).push({ id: x.id, port: x.port }); n++; }));
    if (!n) { toast('Diese Woche ist noch leer'); return; }
    if (!confirm(`${n} ${n === 1 ? 'Gericht' : 'Gerichte'} in die Woche danach kopieren?`)) return;
    store.set('plan', p); weekOff++; vPlan(); toast('Woche kopiert');
  };
  view().querySelectorAll('.rz[data-k]').forEach(b => b.onclick = () => (planGet()[b.dataset.k] || []).length ? tagBlatt(b.dataset.k) : rezeptWahl(b.dataset.k));
}
// Tagesblatt: alle Gerichte des Tages mit Öffnen, Portionen, Gekocht, Verschieben, Entfernen
function tagBlatt(k) {
  const d = new Date(k + 'T12:00'), i = (d.getDay() + 6) % 7;
  const inhalt = () => { const e = sortiert(planGet()[k] || []);
    return `<div class="grip"></div><div class="rk"><div><b><span class="kj">${WT[i][0]}</span> ${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'short' })}</b><small>${e.length} ${e.length === 1 ? 'Gericht' : 'Gerichte'}</small></div></div>
    ${e.map(x => `<div class="tb${x.gekocht ? ' ok' : ''}"><a href="#/rezept/${x.r.id}" data-zu="1"><img src="${x.r.thumb}" alt="">${x.gekocht ? '<span class="sumi">済</span>' : ''}</a>
      <div class="tt"><a href="#/rezept/${x.r.id}" data-zu="1"><b>${esc(x.r.titel)}</b></a><small>${esc(x.r.kategorie)}${x.r.rechner ? '' : ` · <button data-port="${x.j}|-1">−</button> ${x.port} Port. <button data-port="${x.j}|1">+</button>`}</small>
        <div class="ta"><button data-gek="${x.j}">${x.gekocht ? 'Nicht gekocht' : '済 Gekocht'}</button><button data-mv="${x.j}">Verschieben</button><button data-del="${x.j}">Entfernen</button></div></div></div>`).join('')}
    <button class="okb hell" data-dazu="1">+ Gericht dazu</button>`; };
  const bg = sheet(inhalt(), (e, close) => {
    const p = planGet(), t = e.target.closest('button,a'); if (!t) return;
    if (t.dataset.zu) { close(); return; }
    const neu = () => { if (!p[k]?.length) delete p[k]; store.set('plan', p); if (!p[k]) { close(); vPlan(); return; } bg.querySelector('.sheet').innerHTML = inhalt(); vPlan(); };
    if (t.dataset.dazu) { close(); rezeptWahl(k); return; }
    if (t.dataset.port) { const [j, s] = t.dataset.port.split('|'); p[k][+j].port = Math.max(1, p[k][+j].port + +s); neu(); return; }
    if (t.dataset.gek) { const x = p[k][+t.dataset.gek]; if (x.gekocht) delete x.gekocht; else x.gekocht = true; neu(); return; }
    if (t.dataset.del) { p[k].splice(+t.dataset.del, 1); neu(); return; }
    if (t.dataset.mv) {
      const j = +t.dataset.mv, x = p[k][j], r = byId(x.id); close();
      tagWahl({ titel: r.titel, unter: 'Auf welchen Tag verschieben?', bild: r.thumb, knopf: 'Verschieben auf', onWahl: z => {
        const q = planGet(); const a = (q[k] || []).findIndex(y => y.id === x.id); if (a < 0) return;
        const [y] = q[k].splice(a, 1); if (!q[k].length) delete q[k]; (q[z] ||= []).push(y); store.set('plan', q); vPlan(); toast(`Auf ${tagName(z)} verschoben`); } });
    }
  });
}
// Rezept für einen Tag wählen: Suche, zuletzt geplant, Kategorien, Bildgitter
function rezeptWahl(k) {
  const d = new Date(k + 'T12:00'), i = (d.getDay() + 6) % 7, plan = planGet();
  const zul = [...new Set(Object.keys(plan).sort().reverse().flatMap(t => plan[t].map(x => x.id)))].map(byId).filter(Boolean).slice(0, 8);
  const KATS = Object.keys(KAT).filter(c => R.some(r => r.kategorie === c)).sort((a, b) => (RANG[a] ?? 5) - (RANG[b] ?? 5));
  let kat = 'Hauptgerichte', such = '';
  const gitter = () => { const q = such.toLowerCase(); const l = R.filter(r => q ? (r.titel + ' ' + (r.tags || []).join(' ')).toLowerCase().includes(q) : r.kategorie === kat).sort((a, c) => a.titel.localeCompare(c.titel, 'de'));
    return l.map(r => `<button data-id="${r.id}"><img src="${r.thumb}" alt="" loading="lazy"><span>${esc(r.titel)}</span></button>`).join('') || '<div class="empty">Nichts gefunden.</div>'; };
  const bg = sheet(`<div class="grip"></div><div class="rk"><div><b><span class="kj">${WT[i][0]}</span> ${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'short' })}</b><small>Was gibt es?</small></div></div>
    <label class="such">${ic('search', 16)}<input id="rs" type="search" placeholder="Rezept suchen…" autocomplete="off"></label>
    <div id="rw-oben">${zul.length ? `<div class="wl">Zuletzt geplant</div><div class="reihe">${zul.map(r => `<button data-id="${r.id}"><img src="${r.thumb}" alt=""><span>${esc(r.titel)}</span></button>`).join('')}</div>` : ''}
    <div class="wl">Alle</div><div class="kchips">${KATS.map(c => `<button data-kat="${esc(c)}" class="${c === kat ? 'on' : ''}">${esc(c)}</button>`).join('')}</div></div>
    <div class="gitter" id="rg">${gitter()}</div>`, (e, close) => {
    const o = e.target.closest('[data-id]'), c = e.target.closest('[data-kat]');
    if (c) { kat = c.dataset.kat; bg.querySelectorAll('[data-kat]').forEach(x => x.classList.toggle('on', x === c)); $('#rg', bg).innerHTML = gitter(); return; }
    if (!o) return; const r = byId(o.dataset.id); planAdd(k, r.id, store.get('port.' + r.id, r.portionen)); close(); vPlan(); toast(`${r.titel} am ${tagName(k)}`);
  });
  bg.querySelector('.sheet').classList.add('hoch');
  $('#rs', bg).oninput = e => { such = e.target.value.trim(); $('#rw-oben', bg).hidden = !!such; $('#rg', bg).innerHTML = gitter(); };
}

/* --- Einkaufsliste --- */
// Suppengrün: Möhren, Sellerie, Lauch usw. kauft der User immer als Bund
// Gleiche Zutaten zusammenfassen (Einzahl/Mehrzahl und Schreibweisen vereinheitlichen)
const GLEICH = { 'ei': 'eier', 'knoblauchzehen': 'knoblauchzehe', 'zwiebeln': 'zwiebel', 'tomate': 'tomaten', 'kartoffel': 'kartoffeln', 'schalotten': 'schalotte', 'lorbeerblätter': 'lorbeerblatt', 'zitronen': 'zitrone', 'limetten': 'limette', 'bananen': 'banane', 'chilis': 'chili', 'frühlingszwiebeln': 'frühlingszwiebel', 'sojasauce': 'sojasoße', 'vollmilch': 'milch', 'schlagsahne': 'sahne', 'champignons, weiß': 'champignons', 'gemüsebrühe': 'brühe', 'mungobohnensprossen': 'sprossen', 'mungbohnensprossen': 'sprossen', 'sojasprossen': 'sprossen' };
// Größen- und Sortenangaben weglassen, damit z. B. „Zwiebeln, groß“ und „kleine Zwiebel“ zusammenkommen
const normName = n => { const k = n.toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').replace(/,\s*(groß|klein|mittelgroß|weiß|fein|trocken)$/, '').replace(/^(kleine?|große?|mittelgroße?)\s+/, '').trim(); return GLEICH[k] || k; };
const sauber = n => !/[,(]/.test(n) && !/^(kleine?|große?|mittelgroße?)\s/i.test(n);
// Einkaufs-Wörterbuch (data/einkauf.json): Produkte mit Abteilung, Vorrat, Packung; Rezept-Zutat -> Produkt
let EK = { produkte: {}, namen: {} }, EK_LC = {};
const kompakt = n => (n || '').toLowerCase().replace(/[\s\-.]/g, ''); // „Käse aufschnitt“ = „Käseaufschnitt“
const ekIndex = () => { EK_LC = {}; Object.keys(EK.produkte).forEach(n => EK_LC[kompakt(n)] = n); };
const produkt = n => EK_LC[kompakt(n)] || EK_LC[kompakt(normName(n || ''))] || null;
const ziele = n => Object.hasOwn(EK.namen, n) ? [].concat(EK.namen[n] ?? []) : [produkt(n)];
// Eingetippten Text auf das Produkt im Wörterbuch bringen, auch bei Tippfehlern („Joguhrt“ → „Joghurt“)
const kanonisch = t => { const n = (t || '').trim(), p = produkt(n); if (p) return p; const m = Object.keys(EK.namen).find(k => kompakt(k) === kompakt(n)), z = m && EK.namen[m];
  return typeof z === 'string' && EK.produkte[z] ? z : null; };
const abteilungVon = t => EK.produkte[kanonisch(t)]?.a;
// Einheiten in Grundeinheit: g, ml, TL (1 EL = 3 TL), sonst die Einheit selbst
const basis = (m, e) => e === 'kg' ? [m * 1000, 'g'] : e === 'l' ? [m * 1000, 'ml'] : e === 'EL' ? [m * 3, 'TL'] : [m, e || ''];
function mengeText(m, e, exakt) {
  if (m == null) return '';
  if (exakt) return nf(Math.round(m * 100) / 100) + ' ' + e;
  if (e === 'TL') return m >= 3 && Math.abs(m / 3 * 4 - Math.round(m / 3 * 4)) < 0.01 ? fmt(m / 3, 'EL') : fmt(m, 'TL');
  return fmt(m, e);
}
function sammleListe() {
  const plan = planGet(), quellen = [];
  weekDays(weekOff).forEach(d => (plan[iso(d)] || []).forEach(x => quellen.push(x)));
  store.get('extra', []).forEach(x => quellen.push(x));
  const map = new Map(), titel = new Set(), ids = new Set();
  quellen.forEach(({ id, port }) => {
    const r = byId(id); if (!r) return; titel.add(r.titel); ids.add(r.id);
    (r.rechner === 'pizzateig' ? pizzaZutaten() : r.zutaten).forEach(z => {
      const s = scaleIng(z, r.rechner ? 1 : port / r.portionen);
      const zs0 = ziele(z.name), sg = zs0.length === 1 && zs0[0] === 'Suppengrün', zs = sg ? [null] : zs0;
      zs.forEach(t => {
        const key = sg ? 'suppengrün' : t ? t.toLowerCase() : normName(z.name), pd = t ? EK.produkte[t] : null;
        const cur = map.get(key) || { name: sg ? 'Suppengrün' : t || z.name, abteilung: sg ? 'Obst & Gemüse' : pd?.a || z.abteilung || 'Sonstiges', prod: pd, exakt: z.exakt, summe: {}, ohne: false, pro: [], sg, idset: new Set() };
        cur.idset.add(r.id);
        if (!sg && !t) { if (sauber(z.name) && !sauber(cur.name)) cur.name = z.name; if (z.name.toLowerCase() === key) cur.name = z.name; }
        if (sg) {
          if (s.einheit === 'Bund' && s.menge != null) cur.summe.Bund = (cur.summe.Bund || 0) + s.menge;
          cur.pro.push({ titel: r.titel, text: s.einheit === 'Bund' ? mengeText(s.menge, 'Bund') : z.name + (s.menge != null ? ' ' + fmt(s.menge, s.einheit) : '') });
        } else if (s.menge != null && zs.length === 1) {
          const [m, e] = basis(s.menge, s.einheit);
          cur.summe[e] = (cur.summe[e] || 0) + m;
          cur.pro.push({ titel: r.titel, m, e });
        } else { cur.ohne = true; cur.pro.push({ titel: r.titel, text: '' }); }
        map.set(key, cur);
      });
    });
  });
  map.forEach(x => {
    if (x.sg) x.summe = { Bund: Math.max(1, Math.ceil((x.summe.Bund || 0) - 0.01)) };
    // gleiche Rezepte in der Aufschlüsselung zusammenfassen
    const pr = new Map();
    x.pro.forEach(p => { const o = pr.get(p.titel) || { sum: {}, txt: [] }; if (p.e != null) o.sum[p.e] = (o.sum[p.e] || 0) + p.m; else if (p.text) o.txt.push(p.text); pr.set(p.titel, o); });
    x.pro = [...pr].map(([t, o]) => ({ titel: t, text: [...Object.entries(o.sum).map(([e, m]) => mengeText(m, e, x.exakt)), ...o.txt].join(' + ') }));
    x.von = new Set(x.pro.map(p => p.titel)); x.ids = [...x.idset];
    x.mengeText = Object.entries(x.summe).map(([e, m]) => mengeText(m, e, x.exakt)).join(' + ');
    // Einheiten des Produkts zusammenführen, z. B. Zehen und Gramm Knoblauch
    const u = x.prod?.u;
    if (u) Object.entries(u[1]).forEach(([e, f]) => { if (x.summe[e] != null) { x.summe[u[0]] = (x.summe[u[0]] || 0) + x.summe[e] * f; delete x.summe[e]; } });
  });
  // Suppengrün deckt nur kleine Mengen ab (pro Bund etwa 2 Karotten, 150 g Sellerie, ½ Lauch).
  // Was darüber hinausgeht, bleibt ein eigener Eintrag mit der vollen Menge.
  const sgx = map.get('suppengrün');
  if (sgx) {
    const n = sgx.summe.Bund || 1;
    [['karotten', 'Stk.', 2], ['knollensellerie', 'g', 150], ['lauch', 'Stk.', 0.5]].forEach(([k, e, cap]) => {
      const v = map.get(k); if (!v) return;
      const keys = Object.keys(v.summe);
      if (keys.length > 1 || (keys.length === 1 && (keys[0] !== e || v.summe[e] > n * cap * 1.05))) return;
      map.delete(k); v.ids.forEach(i => sgx.idset.add(i)); sgx.ids = [...sgx.idset];
      v.pro.forEach(p => sgx.pro.push({ titel: p.titel, text: v.name + (p.text ? ' ' + p.text : '') }));
    });
  }
  return { items: [...map.entries()], titel: [...titel], ids: [...ids] };
}
const VORRAT_STD = /(^|\s)(salz|pfeffer|wasser|zucker|öl)($|\s)/i;
const vKey = x => 'v:' + x.name.toLowerCase();
function istVorrat(x) {
  if (x.manual) return false;
  const v = store.get('vorrat', {})[vKey(x)];
  if (v != null) return !!v;
  if (x.prod) return !!x.prod.v;
  return x.abteilung === 'Gewürze' || VORRAT_STD.test(x.name);
}
// Kaufmengen: auf das runden, was man im Laden bekommt (genaue Menge steht im Detail)
const STUECK = ['Stk.', '', 'Bund', 'Pck.', 'Dose', 'Scheibe', 'Becher', 'Flasche', 'Glas', 'Zehe', 'Handvoll'];
const aufG = m => m < 50 ? Math.ceil(m / 10 - 0.01) * 10 : m <= 1000 ? Math.ceil(m / 50 - 0.01) * 50 : Math.ceil(m / 100 - 0.01) * 100;
function kaufText(x) {
  if (x.manual || x.sg || x.exakt) return x.mengeText || '';
  const p = x.prod?.p, b = x.prod?.u?.[0];
  return Object.entries(x.summe || {}).map(([e, m]) => {
    if (p && (b ? e === b : e === 'g' || e === 'ml')) { const n = Math.max(1, Math.ceil(m / p[0] - 0.05)); return ['l', 'kg'].includes(p[1]) ? `${n} ${p[1]}` : `${n} ${n > 1 ? p[2] : p[1]}`; }
    if (e === 'g' || e === 'ml') return fmt(aufG(m), e);
    if (STUECK.includes(e)) return fmt(Math.max(1, Math.floor(m + 0.7)), e); // ab einem Drittel aufrunden
    return mengeText(m, e, false);
  }).join(' + ');
}
const ABT_KJ = { 'Obst & Gemüse': '青', Fleisch: '肉', Fisch: '魚', Kühlregal: '冷', Tiefkühl: '氷', 'Brot & Backwaren': '麦', 'Konserven & Vorrat': '缶', Gewürze: '香', 'Süßes & Snacks': '菓', Getränke: '飲', Drogerie: '薬', Baby: '児', Haushalt: '家', Sonstiges: '他' };
// Edo-Farben je Gericht (bis 14): Ebicha, Yamabuki-cha, Tokusa, Ai, Edo-murasaki, Aotake, Kaki-cha, Toki, Hanada-nezumi, Koke, Kurumi, Fuji, Rikyū-cha, Sumi
const FARBEN = ['#9E3D3F', '#C89932', '#3E7B5A', '#2E4F8A', '#745399', '#2F7F7A', '#B5652A', '#C97586', '#5B7A99', '#6E8B3D', '#8C5A3C', '#8A7FB8', '#8C7F4C', '#4A4A48'];
const EIGEN = '#6E7955';  // Rikyū-nezumi: selbst hinzugefügte Einträge
// Washi-Muster je Abteilung: [Muster, Grundfarbe, Mustergröße]
const ABT_MUSTER = { 'Obst & Gemüse': ['seigaiha', '#1F3550', 60], Fleisch: ['asanoha', '#5B2C35', 70], Fisch: ['nami', '#203A5C', 90], Kühlregal: ['kikko', '#2F4A3A', 50], Tiefkühl: ['uroko', '#2E4250', 40], 'Brot & Backwaren': ['yagasuri', '#6A3B22', 46], 'Konserven & Vorrat': ['shippo', '#3A3550', 56], Gewürze: ['sakura', '#7A3443', 80], 'Süßes & Snacks': ['tsuru', '#4A3A5A', 90], Getränke: ['tatewaku', '#2A4A5A', 60], Drogerie: ['sayagata', '#3D4A3A', 50], Baby: ['ichimatsu', '#5C4A3A', 36], Haushalt: ['kikko', '#3D3A2A', 50], Sonstiges: ['uroko', '#4A4A48', 40] };
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
// Zeilen-Hintergrund: Pinselstrich in der Gerichtsfarbe, bei mehreren Gerichten geteilt
const pinsel = fs => fs.length === 1 ? `linear-gradient(90deg,${rgba(fs[0], .38)},${rgba(fs[0], .04)} 80%)`
  : `linear-gradient(90deg,${fs.map((f, i) => `${rgba(f, .36 - .16 * i / fs.length)} ${(i + .5) * 100 / fs.length}%`).join(',')})`;
const kurzTitel = t => { let x = t.replace(/\s*\(.*?\)/g, '').split(/\s+[–—-]\s+|[:,]/)[0].replace(/\s+(von|vom|mit|nach|à la|a la|aus|im|in|auf|&|und)\s.*$/i, '').trim(); if (x.length <= 14) return x; const w = x.split(' '), gross = w.filter(v => /^[A-ZÄÖÜ]/.test(v)); return (gross.length ? gross : w).pop(); };
let listeFokus = null, wagenAuf = false, ekNeu = null;
function listeDaten() {
  const { items, ids } = sammleListe(), done = store.get('done', {}), manual = store.get('manual', []), diesmal = store.get('diesmal', {}), weg = store.get('weg', {}), km = store.get('kmenge', {});
  const all = items.map(([k, v]) => ({ key: k, ...v })).concat(manual.map(m => ({ key: 'm:' + m.id, name: m.text, abteilung: abteilungVon(m.text) || m.abteilung || 'Sonstiges', manual: true, mid: m.id, ids: [] }))).filter(x => !weg[x.key]);
  all.forEach(x => { x.vorrat = istVorrat(x); x.kaufen = !x.vorrat || !!diesmal[vKey(x)]; x.kauf = km[x.key] ?? kaufText(x); x.drin = !!done[x.key]; });
  const liste = all.filter(x => x.kaufen), vorrat = all.filter(x => !x.kaufen).sort((p, q) => p.name.localeCompare(q.name, 'de'));
  const groups = ABT.map(a => [a, liste.filter(x => x.abteilung === a)]).filter(g => g[1].length);
  const farbe = Object.fromEntries(ids.map((id, i) => [id, FARBEN[i % FARBEN.length]]));
  return { all, liste, vorrat, groups, ids, farbe, done };
}
const setVorrat = (k, val) => { const v = store.get('vorrat', {}); v[k] = val; store.set('vorrat', v); const d = store.get('diesmal', {}); delete d[k]; store.set('diesmal', d); };
const abhaken = k => { const d = store.get('done', {}); d[k] ? delete d[k] : d[k] = 1; store.set('done', d); };
function vListe() {
  const { all, liste, vorrat, groups, ids, farbe } = listeDaten();
  if (listeFokus && !ids.includes(listeFokus)) listeFokus = null;
  const drin = liste.filter(x => x.drin), pct = liste.length ? Math.round(drin.length / liste.length * 100) : 0;
  const oft = store.get('oft', {}), hat = new Set(all.filter(x => x.manual).map(x => x.name.toLowerCase()));
  // Schnellvorschläge: eigene häufige Einträge, aufgefüllt mit den Dauerbrennern aus dem Wörterbuch
  const auf = new Set(all.map(x => x.name.toLowerCase()));
  const sug = [...new Set([...Object.entries(oft).sort((a, b) => b[1] - a[1]).map(([t]) => t), ...Object.entries(EK.produkte).filter(([, d]) => d.h).sort((a, b) => b[1].h - a[1].h).map(([t]) => t)])]
    .filter(t => !hat.has(t.toLowerCase()) && !auf.has(t.toLowerCase())).slice(0, 5);
  const zFarbe = x => { const fs = x.manual ? [] : (x.ids || []).map(id => farbe[id]).filter(Boolean); return fs.length ? ` style="background-image:url(bilder/washi.jpg),${pinsel(fs)}"` : ''; };
  const zeile = x => { const f = listeFokus ? ((x.ids || []).includes(listeFokus) ? ' hi' : ' dim') : '';
    return `<div class="zl${x.drin ? ' x' : ''}${f}" data-k="${esc(x.key)}"><div class="zi"${zFarbe(x)}><button class="hk" aria-label="Abhaken"><span class="bx"></span></button><span class="n">${esc(x.name)}${x.manual ? '<b class="eig" title="Selbst hinzugefügt">自</b>' : ''}</span><button class="mz" aria-label="Menge ändern"><span class="m">${esc(x.kauf) || '<i>Menge</i>'}</span></button>${x.manual ? '<span class="vh0"></span>' : `<button class="vh" aria-label="Hab ich meist da" title="Hab ich meist da">${ic('haus', 17)}</button>`}</div></div>`; };
  view().innerHTML = `<div class="wrap liste">
    <div class="pkopf"><h1>Einkaufsliste</h1>${SB.pill()}</div>
    ${liste.length ? `<div class="prog"><span><b>${drin.length}</b> von ${liste.length} im Wagen</span><span class="bar"><i style="width:${pct}%"></i></span><button id="ek" class="ekb">Einkaufen ›</button></div>` : ''}
    ${ids.length ? `<div class="gstr-l">KW ${kw(weekDays(weekOff)[0])} · ${ids.length} ${ids.length === 1 ? 'Gericht' : 'Gerichte'}${listeFokus ? ' · <button data-fokus="' + listeFokus + '">alle zeigen</button>' : ' · antippen = nur dessen Zutaten'}</div><div class="gstr${listeFokus ? ' fok' : ''}">${ids.map(id => { const r = byId(id); return `<button data-fokus="${id}" class="${listeFokus === id ? 'on' : ''}" style="--c:${farbe[id]}" title="${esc(r.titel)}"><span>${esc(kurzTitel(r.titel))}</span></button>`; }).join('')}</div>` : '<div class="sub">Plane Rezepte im Wochenplan ein oder setze sie über „Auf die Liste“ hierher.</div>'}
    <form class="add" id="af"><input id="ai" placeholder="Eintrag hinzufügen …" autocomplete="off" enterkeyhint="done"><button aria-label="Hinzufügen">+</button></form><div class="vs" id="vs"></div>
    ${sug.length ? `<div class="sug">${sug.map(t => `<button data-sug="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>` : ''}
    ${liste.length && !store.get('wischOk') ? '<p class="whint">Tipps: Kästchen = abhaken · Menge antippen = ändern · ⌂ = hab ich meist da · nach links wischen = löschen</p>' : ''}
    ${groups.map(([a, xs]) => { const off = xs.filter(x => !x.drin); const p = Math.round((xs.length - off.length) / xs.length * 100);
      const [mu, mf, mg] = ABT_MUSTER[a] || ABT_MUSTER.Sonstiges;
      return `<div class="kar${off.length ? '' : ' fertig'}"><div class="kh" style="--hb:${mf};background:${mf} url(bilder/muster/${mu}.jpg) center/${mg}px"><span class="kj">${ABT_KJ[a] || '他'}</span><b>${a}</b><small>${off.length ? off.length + ' offen' : '✓ alles im Wagen'}</small><span class="ring" style="--p:${p}%"></span></div>${off.map(zeile).join('')}</div>`; }).join('')}
    ${drin.length ? `<div class="kar wagen${wagenAuf ? '' : ' zu'}"><div class="kh" id="wg"><span class="kj ok">✓</span><b>Im Wagen</b><small>${drin.length}</small><span class="pf">${wagenAuf ? '▴' : '▾'}</span></div>${wagenAuf ? drin.map(zeile).join('') : ''}</div>` : ''}
    ${vorrat.length ? `<div class="vr"><div class="lbl">Hab ich meist da <span class="k">常備</span></div><p class="hint">Steht nicht auf der Liste. Antippen, wenn es diesmal fehlt.</p><div class="c">${vorrat.map(x => `<button data-dm="${esc(vKey(x))}">${esc(x.name)}</button>`).join('')}</div></div>` : ''}
    ${all.length ? `<div class="lfuss"><button class="btn" id="share">Teilen</button><button class="btn" id="cl2">Liste neu beginnen</button></div>` : ''}
  </div>`;
  const neu = () => vListe();
  // Abhaken nur über das Kästchen links, der Rest der Zeile öffnet das Detail (verhindert versehentliches Abhaken)
  view().querySelectorAll('.zl').forEach(z => {
    z.onclick = e => {
      if (Date.now() - (z._wisch || 0) < 400) return;
      if (e.target.closest('.hk')) { abhaken(z.dataset.k); neu(); return; }
      if (e.target.closest('.vh')) { const x = listeDaten().all.find(y => y.key === z.dataset.k); if (!x) return; setVorrat(vKey(x), 1); neu();
        meldung(`${x.name}: hab ich meist da`, '', [['Rückgängig', () => { setVorrat(vKey(x), 0); const v = store.get('vorrat', {}); delete v[vKey(x)]; store.set('vorrat', v); vListe(); }]]); return; }
      if (e.target.closest('.mz')) { mengeRad(z.dataset.k); return; }
      listeDetail(z.dataset.k);
    };
    wischen(z, () => { store.set('wischOk', 1); entfernen(z.dataset.k); });
  });
  view().querySelectorAll('[data-fokus]').forEach(b => b.onclick = () => { listeFokus = listeFokus === b.dataset.fokus ? null : b.dataset.fokus; neu(); });
  view().querySelector('.gstr button.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  view().querySelectorAll('[data-dm]').forEach(b => b.onclick = () => { const d = store.get('diesmal', {}); d[b.dataset.dm] = 1; store.set('diesmal', d); toast('Diesmal auf der Liste'); neu(); });
  const dazu = t => { const m = store.get('manual', []); m.push({ id: Date.now(), text: t, abteilung: 'Sonstiges' }); store.set('manual', m); const o = store.get('oft', {}); o[t] = (o[t] || 0) + 1; store.set('oft', o); neu(); };
  view().querySelectorAll('[data-sug]').forEach(b => b.onclick = () => dazu(b.dataset.sug));
  $('#af').onsubmit = e => { e.preventDefault(); const t = $('#ai').value.trim(); if (t) dazu(kanonisch(t) || t); };
  // Vorschläge beim Tippen: Wörterbuch und eigene häufige Einträge, Wortanfänge zuerst
  $('#ai').oninput = e => {
    const q = e.target.value.trim().toLowerCase(), vs = $('#vs');
    if (!q) { vs.innerHTML = ''; return; }
    const kand = new Set([...Object.keys(EK.produkte), ...Object.keys(oft)]);
    const wert = n => { const l = n.toLowerCase(), w = l.startsWith(q) ? 100 : l.split(/[\s-]/).some(x => x.startsWith(q)) ? 60 : l.includes(q) ? 20 : 0;
      return w && w + (oft[n] || 0) * 5 + (EK.produkte[n]?.h || 0); };
    const top = [...kand].map(n => [n, wert(n)]).filter(x => x[1]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de')).slice(0, 6);
    vs.innerHTML = top.map(([n]) => `<button type="button" data-vs="${esc(n)}"><span>${esc(n)}</span><small>${esc(EK.produkte[n]?.a || '')}</small></button>`).join('');
    vs.querySelectorAll('[data-vs]').forEach(b => b.onclick = () => dazu(b.dataset.vs));
  };
  if ($('#wg')) $('#wg').onclick = () => { wagenAuf = !wagenAuf; neu(); };
  if ($('#ek')) $('#ek').onclick = () => einkaufsModus();
  if (all.length) {
    $('#cl2').onclick = () => { if (!confirm('Abgehakte und eigene Einträge, geänderte Mengen und „Auf die Liste“-Rezepte entfernen? Der Wochenplan und dein Vorrat bleiben.')) return;
      ['done', 'diesmal', 'weg', 'kmenge'].forEach(k => store.set(k, {})); store.set('manual', []); store.set('extra', []); neu(); };
    $('#share').onclick = async () => {
      const txt = groups.map(([a, xs]) => [a, xs.filter(x => !x.drin)]).filter(g => g[1].length).map(([a, xs]) => a + ':\n' + xs.map(x => `- ${x.name}${x.kauf ? ' ' + x.kauf : ''}`).join('\n')).join('\n\n');
      if (navigator.share) navigator.share({ title: 'Einkaufsliste', text: txt }).catch(() => { }); else { await navigator.clipboard.writeText(txt); toast('Liste kopiert'); }
    };
  }
  ekNeu?.();
}
// Detail zu einem Eintrag: woher, genaue Menge, Vorrat, Menge ändern, Entfernen
function listeDetail(k) {
  const x = listeDaten().all.find(y => y.key === k); if (!x) return;
  const genau = !x.manual && x.mengeText && x.mengeText !== x.kauf ? `genau ${esc(x.mengeText)}` : x.manual ? 'Eigener Eintrag' : `aus ${x.pro.length} ${x.pro.length === 1 ? 'Rezept' : 'Rezepten'}`;
  const vb = x.manual ? '' : x.vorrat ? '<button data-a="doch">常 Doch da</button><button data-a="immer">Immer kaufen</button>' : '<button data-a="vorrat">常 Hab ich meist da</button>';
  sheet(`<div class="grip"></div><div class="ld"><h3>${esc(x.name)}${x.kauf ? ' · ' + esc(x.kauf) : ''}</h3><div class="q">${genau}</div>
    ${(x.pro || []).map(p => { const r = R.find(y => y.titel === p.titel); return `<div class="r">${r ? `<img src="${r.thumb}" alt="">` : ''}<span>${esc(p.titel)}</span><b>${esc(p.text || '')}</b></div>`; }).join('')}
    <div class="bt">${vb}<button data-a="menge">Menge ändern</button><button data-a="weg">Entfernen</button></div></div>`, (e, close) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'vorrat') { setVorrat(vKey(x), 1); toast('Kommt ab jetzt unter „Hab ich meist da“'); }
    if (a === 'immer') { setVorrat(vKey(x), 0); toast('Steht ab jetzt immer auf der Liste'); }
    if (a === 'doch') { const d = store.get('diesmal', {}); delete d[vKey(x)]; store.set('diesmal', d); }
    if (a === 'menge') { close(); mengeRad(k); return; }
    if (a === 'weg') { close(); entfernen(k); return; }
    close(); vListe();
  });
}
// Eintrag entfernen (Rezept-Zutat für diese Liste ausblenden, eigener Eintrag wird gelöscht), mit Rückgängig
function entfernen(k) {
  const x = listeDaten().all.find(y => y.key === k); if (!x) return;
  if (x.manual) store.set('manual', store.get('manual', []).filter(m => m.id !== x.mid)); else { const w = store.get('weg', {}); w[k] = 1; store.set('weg', w); }
  vListe();
  meldung(`${x.name} gelöscht`, '', [['Rückgängig', () => { if (x.manual) { const m = store.get('manual', []); m.push({ id: x.mid, text: x.name, abteilung: x.abteilung }); store.set('manual', m); } else { const w = store.get('weg', {}); delete w[k]; store.set('weg', w); } vListe(); }]]);
}
// Nach links wischen: Zeile folgt dem Finger, ab gut einem Drittel wird gelöscht
function wischen(z, fertig) {
  const zi = z.querySelector('.zi'); if (!zi) return;
  let x0 = 0, y0 = 0, dx = 0, an = false, aktiv = false;
  zi.addEventListener('pointerdown', e => { if (e.button) return; x0 = e.clientX; y0 = e.clientY; dx = 0; an = true; aktiv = false; });
  zi.addEventListener('pointermove', e => {
    if (!an) return; if (e.pointerType === 'mouse' && !e.buttons) { an = false; return; } const ddx = e.clientX - x0, ddy = e.clientY - y0;
    if (!aktiv) {
      z.classList.remove('zieht');
      if (Math.abs(ddy) > 10 && Math.abs(ddy) > Math.abs(ddx)) { an = false; return; }
      if (ddx < -12 && Math.abs(ddx) > Math.abs(ddy) * 1.3) { aktiv = true; try { zi.setPointerCapture(e.pointerId); } catch { } zi.style.transition = 'none'; z.classList.add('zieht'); } else return;
    }
    dx = Math.min(0, ddx); zi.style.transform = `translateX(${dx}px)`; z.classList.toggle('los', dx < -z.offsetWidth * 0.35);
  });
  const ende = () => {
    if (!an) return; an = false; if (!aktiv) return; z._wisch = Date.now(); zi.style.transition = '';
    if (dx < -z.offsetWidth * 0.35) { zi.style.transform = 'translateX(-105%)'; setTimeout(fertig, 170); } else { zi.style.transform = ''; z.classList.remove('los'); setTimeout(() => z.classList.remove('zieht'), 180); }
  };
  zi.addEventListener('pointerup', ende); zi.addEventListener('pointercancel', ende);
}
// Menge per Drehrad: links die Zahl, rechts die Einheit
const RAD_E = ['Stk.', 'g', 'kg', 'ml', 'l', 'Pkg.', 'Becher', 'Dose', 'Flasche', 'Glas', 'Bund', 'Tube', 'Knolle', 'Würfel', 'Netz', 'Kiste'];
const RAD_PL = { Dosen: 'Dose', Flaschen: 'Flasche', Knollen: 'Knolle', Tuben: 'Tube', Netze: 'Netz', Kisten: 'Kiste', Gläser: 'Glas' };
const radZahlen = e => e === 'g' || e === 'ml' ? [10, 20, 30, 40, 50, 60, 70, 80, 90, ...Array.from({ length: 19 }, (_, i) => 100 + i * 50), ...Array.from({ length: 20 }, (_, i) => 1100 + i * 100)]
  : e === 'kg' || e === 'l' ? [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10] : [0.5, ...Array.from({ length: 40 }, (_, i) => i + 1)];
const radText = (n, e) => { const PL = { Dose: 'Dosen', Flasche: 'Flaschen', Knolle: 'Knollen', Tube: 'Tuben', Netz: 'Netze', Kiste: 'Kisten', Glas: 'Gläser' }; return `${nf(n)} ${n > 1 && PL[e] ? PL[e] : e}`; };
function mengeRad(k) {
  const x = listeDaten().all.find(y => y.key === k); if (!x) return;
  const t = (x.kauf || '').split(' + ')[0].trim(), m = /^([\d.,]+)\s*(.*)$/.exec(t);
  let n = m ? parseFloat(m[1].replace(',', '.')) : 1, e = m ? (RAD_PL[m[2]] || m[2] || 'Stk.') : 'Stk.';
  const einheiten = RAD_E.includes(e) ? RAD_E : [e, ...RAD_E];
  const H = 44, spalte = (id, werte, txt) => `<div class="rad" id="${id}">${werte.map((w, i) => `<div data-i="${i}">${txt(w)}</div>`).join('')}</div>`;
  const bg = sheet(`<div class="grip"></div><div class="ld"><h3>${esc(x.name)}</h3><div class="q">${x.mengeText && !x.manual ? 'laut Rezepten genau ' + esc(x.mengeText) : 'Menge wählen'}</div></div>
    <div class="raeder"><div class="band"></div><div id="rz"></div>${spalte('re', einheiten, esc)}</div>
    <div class="ld"><div class="bt">${store.get('kmenge', {})[k] != null ? '<button data-a="std">Vorschlag</button>' : ''}<button data-a="ohne">Ohne Menge</button><button data-a="ok" class="ja">Übernehmen</button></div></div>`, (ev, close) => {
    const a = ev.target.closest('[data-a]')?.dataset.a, it = ev.target.closest('.rad [data-i]');
    if (it) { it.parentElement.scrollTo({ top: +it.dataset.i * H, behavior: 'smooth' }); return; }
    if (!a) return; const km = store.get('kmenge', {});
    if (a === 'ok') km[k] = radText(n, e); if (a === 'ohne') km[k] = ''; if (a === 'std') delete km[k];
    store.set('kmenge', km); close(); vListe();
  });
  bg.querySelector('.sheet').classList.add('radblatt');
  const wahl = (el, i) => el.querySelectorAll('[data-i]').forEach(d => d.classList.toggle('on', +d.dataset.i === i));
  const beob = (el, set) => { let tm; el.addEventListener('scroll', () => { const i = Math.round(el.scrollTop / H); wahl(el, i); clearTimeout(tm); tm = setTimeout(() => set(i), 90); }, { passive: true }); };
  const zahlen = () => {
    const ws = radZahlen(e), i = ws.reduce((b, w, j) => Math.abs(w - n) < Math.abs(ws[b] - n) ? j : b, 0);
    $('#rz', bg).outerHTML = spalte('rz', ws, w => nf(w)); const el = $('#rz', bg); n = ws[i];
    el.scrollTop = i * H; wahl(el, i); beob(el, j => { n = ws[Math.max(0, Math.min(ws.length - 1, j))]; });
  };
  zahlen();
  const re = $('#re', bg), ie = einheiten.indexOf(e); re.scrollTop = ie * H; wahl(re, ie);
  beob(re, j => { const neu = einheiten[Math.max(0, Math.min(einheiten.length - 1, j))]; if (neu === e) return;
    const alt = e; e = neu; if ((alt === 'kg' || alt === 'l') && (e === 'g' || e === 'ml')) n *= 1000; else if ((alt === 'g' || alt === 'ml') && (e === 'kg' || e === 'l')) n /= 1000; zahlen(); });
}
// Einkaufsmodus: Abteilung für Abteilung, große Zeilen, Bildschirm bleibt an
async function einkaufsModus() {
  let i = 0, lock = null; const el = document.createElement('div'); el.className = 'ek'; document.body.append(el);
  try { lock = await navigator.wakeLock?.request('screen'); } catch { }
  const zu = () => { ekNeu = null; el.remove(); lock?.release?.(); vListe(); };
  const draw = () => {
    const { liste, groups } = listeDaten(); if (!groups.length) return zu();
    i = Math.min(i, groups.length - 1); const [a, xs] = groups[i], off = xs.filter(x => !x.drin).length;
    el.innerHTML = `<div class="top"><span>Einkaufen · Bildschirm bleibt an</span><b>${liste.filter(x => x.drin).length} / ${liste.length}</b><button data-a="zu" aria-label="Schließen">×</button></div>
      <h2><span class="kj">${ABT_KJ[a] || '他'}</span>${a}</h2><div class="sub2">${i + 1} von ${groups.length} Abteilungen · ${off ? off + ' offen' : 'alles im Wagen'}</div>
      <div class="zn">${xs.map(x => `<div class="zl${x.drin ? ' x' : ''}" data-k="${esc(x.key)}"><button class="hk" aria-label="Abhaken"><span class="bx"></span></button><span class="n">${esc(x.name)}${x.pro ? `<small>${x.pro.map(p => esc(p.titel)).join(' · ')}</small>` : ''}</span><span class="m">${esc(x.kauf)}</span></div>`).join('')}</div>
      <div class="bot"><button data-a="zur"${i ? '' : ' disabled'}>‹ Zurück</button><button class="f" data-a="vor">${i < groups.length - 1 ? 'Weiter: ' + groups[i + 1][0] + ' ›' : 'Fertig'}</button></div>`;
  };
  el.onclick = e => {
    const z = e.target.closest('.hk')?.closest('.zl'), a = e.target.closest('[data-a]')?.dataset.a;
    if (z) { abhaken(z.dataset.k); const { groups } = listeDaten(); draw();
      const g = groups[i]; if (g && g[1].every(x => x.drin) && i < groups.length - 1) setTimeout(() => { if (groups.length && listeDaten().groups[i]?.[1].every(x => x.drin)) { i++; draw(); } }, 700); return; }
    if (a === 'zu') zu(); if (a === 'zur' && i) { i--; draw(); }
    if (a === 'vor') { const n = listeDaten().groups.length; if (i < n - 1) { i++; draw(); } else zu(); }
  };
  ekNeu = draw; draw();
}

/* --- Neu (Eingang) --- */
function vNeu() {
  if (SB.auth()) return vNeuGeteilt();
  const eingang = store.get('eingang', []);
  view().innerHTML = `<div class="wrap">${brand}<h1>Neues Rezept</h1>${SB.pill()}
    <div class="sub">Link, Foto aus einem Kochbuch oder ein handgeschriebenes Rezept: alles landet im Eingang und Claude pflegt es ins Kochbuch ein, mit Bild, Tipps und „Passt dazu“.</div>
    <label class="field"><span>Link zum Rezept</span><input id="nl" type="url" placeholder="https://www.chefkoch.de/rezepte/…" inputmode="url"></label>
    <label class="field"><span>Notiz (optional)</span><textarea id="nn" rows="3" placeholder="z. B. „Kategorie Beilagen“ oder „Bitte mit weniger Zucker“"></textarea></label>
    <button class="btn red full" id="ns">Ab in den Eingang</button>
    <div class="lbl">So geht's <span class="k">手順</span></div>
    <ol class="steps"><li>„Ab in den Eingang“ öffnet GitHub mit deinem Rezept als Eintrag. Einmal auf „Submit“ tippen.</li>
      <li>Für Fotos (Kochbuch, handgeschrieben): im GitHub-Eintrag einfach Bilder anhängen.</li>
      <li>Claude arbeitet den Eingang ab. Das neue Rezept erscheint danach automatisch in der App.</li></ol>
    ${eingang.length ? `<div class="lbl">Zuletzt gesendet</div>${eingang.slice(-6).reverse().map(e => `<div class="item"><div><b style="font-size:14px;word-break:break-all">${esc(e.link || e.notiz)}</b><small>${new Date(e.t).toLocaleDateString('de-DE')}</small></div></div>`).join('')}` : ''}
  </div>`;
  $('#ns').onclick = () => {
    const link = $('#nl').value.trim(), notiz = $('#nn').value.trim();
    if (!link && !notiz) { toast('Bitte einen Link oder eine Notiz eingeben'); return; }
    let host = ''; try { host = new URL(link).hostname.replace('www.', ''); } catch { }
    const title = 'Rezept: ' + (host || notiz.slice(0, 50));
    const body = `${link}\n\n${notiz}\n\n<!-- Fotos hier anhängen (Kochbuchseite, handgeschriebenes Rezept) -->`;
    const e = store.get('eingang', []); e.push({ link, notiz, t: Date.now() }); store.set('eingang', e);
    window.open(`https://github.com/${REPO}/issues/new?labels=rezept&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`, '_blank');
  };
}
// Gemeinsamer Eingang über Supabase: Kamera, Galerie oder Link, direkt aus der App, ohne GitHub
const LAEUFE = [8, 12, 16, 20, 22]; // Uhrzeiten der Eingangs-Aufgabe
const tagText = t => { const d = new Date(t), h = new Date(); const g = new Date(h); g.setDate(h.getDate() - 1);
  const z = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === h.toDateString() ? 'heute ' + z : d.toDateString() === g.toDateString() ? 'gestern ' + z : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }); };
const naechsterLauf = () => { const h = new Date().getHours(), n = LAEUFE.find(x => x > h); return n ? `ab ${n} Uhr` : `morgen ab ${LAEUFE[0]} Uhr`; };

// Rezeptänderungen aus den Notizen: offen oben, erledigte eingeklappt darunter (ganzer Verlauf)
function aenderungen() {
  const box = $('#na'); if (!box) return;
  const tag = z => z ? new Date(z).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const titel = id => byId(id)?.titel || id;
  const st = SB.stand?.() || {}, status = st.notizen || {}, ges = store.get('notizGesendet', {});
  const offen = Object.entries(ges).map(([id, v]) => ({ id, text: gesText(v), t: v?.t })).filter(x => x.text && !notizFertig(x.id)).sort((a, b) => (b.t || 0) - (a.t || 0));
  const fertig = [...(st.aenderungen || [])];
  Object.entries(status).forEach(([id, x]) => { if (!fertig.some(f => f.rezept === id && f.text === x.text)) fertig.push({ rezept: id, ...x }); });
  fertig.sort((a, b) => String(b.zeit || '').localeCompare(String(a.zeit || '')));
  if (!offen.length && !fertig.length) { box.innerHTML = ''; return; }
  const eintrag = (id, text, unten) => `<a class="ae" href="#/rezept/${encodeURIComponent(id)}"><b>${esc(titel(id))}</b><q>${esc(text)}</q>${unten}</a>`;
  box.innerHTML = `<div class="lbl">Rezeptänderungen <span class="k">改</span></div>
    ${offen.length ? offen.map(x => eintrag(x.id, x.text, `<small class="w">gesendet${x.t ? ' am ' + tag(x.t) : ''} · Claude ${naechsterLauf()}</small>`)).join('') : '<p class="hinw">Nichts offen.</p>'}
    ${fertig.length ? `<details class="aed"><summary>Erledigt (${fertig.length})</summary>${fertig.map(x => eintrag(x.rezept, x.text, `<small class="d">✓ geändert am ${tag(x.zeit)}: ${esc(x.ergebnis || 'Rezept angepasst')}</small>`)).join('')}</details>` : ''}`;
}
function vNeuGeteilt() {
  const seiten = [];
  view().innerHTML = `<div class="wrap neu">${brand}<h1>Neues Rezept</h1>${SB.pill()}
    <div class="karten">
      <button class="karte" id="kk"><img src="bilder/neu/kamera.webp" alt=""><span>Fotografieren</span></button>
      <button class="karte" id="kg"><img src="bilder/neu/galerie.webp" alt=""><span>Galerie</span></button>
    </div>
    <input type="file" id="fk" accept="image/*" capture="environment" hidden>
    <input type="file" id="fg" accept="image/*" multiple hidden>
    <div id="seiten"></div>
    <div class="feld zeile"><input id="nl" type="url" inputmode="url" placeholder="Link zum Rezept (optional)" autocomplete="off"><button class="mini" id="np">Einfügen</button></div>
    <div class="feld"><textarea id="nn" rows="2" placeholder="Notiz, z. B. „Kategorie Beilagen“ oder „mit weniger Zucker“"></textarea></div>
    <button class="senden" id="ns"><span class="st">送</span><b>Ab in den Eingang</b></button>
    <div class="eingang" id="nh"></div>
    <div class="aend" id="na"></div>
  </div>`;
  aenderungen();

  // Seiten (Fotos): kleine Vorschau-Leiste, einzeln entfernbar, „+“ öffnet wieder die Kamera
  const zeigeSeiten = () => {
    $('#seiten').innerHTML = !seiten.length ? '' : `<div class="seiten-f">${seiten.map((f, i) => `<div class="s"><img src="${f.url}" alt=""><button class="x" data-x="${i}" aria-label="Foto entfernen">×</button></div>`).join('')}
      <button class="s plus" id="plus" aria-label="Weitere Seite fotografieren">${ic('kamera', 20)}</button><small>${seiten.length} ${seiten.length === 1 ? 'Seite' : 'Seiten'}</small></div>`;
    $('#seiten').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { URL.revokeObjectURL(seiten[+b.dataset.x].url); seiten.splice(+b.dataset.x, 1); zeigeSeiten(); });
    if (seiten.length) $('#plus').onclick = () => $('#fk').click();
  };
  const dazu = files => { [...files].forEach(f => seiten.push(Object.assign(f, { url: URL.createObjectURL(f) }))); zeigeSeiten(); };
  $('#fk').onchange = e => { dazu(e.target.files); e.target.value = ''; };
  $('#fg').onchange = e => { dazu(e.target.files); e.target.value = ''; };
  $('#kk').onclick = () => $('#fk').click();
  $('#kg').onclick = () => $('#fg').click();
  // Link aus der Zwischenablage holen (klappt nicht überall, dann ins Feld springen)
  $('#np').onclick = async () => {
    try { const t = (await navigator.clipboard.readText()).trim(); if (/^https?:\/\//i.test(t)) { $('#nl').value = t; toast('Link eingefügt'); return; } } catch { }
    $('#nl').focus();
  };

  // Eingang: nur die letzten 3 Einsendungen, eine Zeile mit dem Stand
  const verlauf = async () => {
    if (location.hash !== '#/neu') return;
    const [w, l] = await Promise.all([SB.wartend(), SB.eingangListe().catch(() => null)]);
    if (location.hash !== '#/neu') return;
    const titel = e => e.art === 'loeschen' ? 'Löschen: ' + (e.notiz || e.rezept_id) : e.link ? (() => { try { return new URL(e.link).hostname.replace('www.', ''); } catch { return e.link; } })() : e.fotos?.length || e.blobs?.length ? 'Kochbuchseite' : (e.notiz || '').split('\n')[0].slice(0, 40);
    const zeile = (cls, t, st, href) => `<${href ? `a href="${href}"` : 'div'} class="e ${cls}"><i></i><b>${esc(t)}</b><small>${st}</small></${href ? 'a' : 'div'}>`;
    const zeilen = [
      ...w.map(e => zeile('w', titel(e), 'wartet auf Netz')),
      ...(l || []).map(e => {
        const r = e.erledigt && (byId(e.rezept_id) || (/^Rezept: (.+)$/.exec(e.ergebnis || '') && R.find(x => x.titel === /^Rezept: (.+)$/.exec(e.ergebnis)[1].trim())));
        if (!e.erledigt) return zeile('h', titel(e), `hochgeladen · Claude ${naechsterLauf()}`);
        if (r) return zeile('d', r.titel, 'online →', `#/rezept/${r.id}`);
        return zeile('d', titel(e), e.art === 'loeschen' ? 'gelöscht' : esc(e.ergebnis || 'erledigt'));
      })].slice(0, 3);
    $('#nh').innerHTML = zeilen.length ? `<div class="lbl">Eingang <span class="k">受付</span></div>${zeilen.join('')}` : '';
  };
  verlauf();
  window.onpfEingang && window.removeEventListener('pf-eingang', window.onpfEingang);
  window.onpfEingang = () => { verlauf(); aenderungen(); }; window.addEventListener('pf-eingang', window.onpfEingang);

  $('#ns').onclick = async () => {
    const link = $('#nl').value.trim(), frei = $('#nn').value.trim();
    if (!link && !frei && !seiten.length) { toast('Bitte fotografieren, Bilder wählen oder einen Link einfügen'); return; }
    const notiz = frei || null;
    const b = $('#ns'); b.disabled = true; b.querySelector('b').textContent = seiten.length ? 'Lade Fotos hoch…' : 'Sende…';
    try {
      const ok = await SB.einreichen({ link: link || null, notiz, dateien: seiten });
      toast(ok === 'gesendet' ? 'Im Eingang gelandet' : 'Kein Netz: wird automatisch gesendet');
      seiten.forEach(f => URL.revokeObjectURL(f.url)); seiten.length = 0;
      $('#nl').value = ''; $('#nn').value = ''; zeigeSeiten();
      verlauf();
    } catch (e) { toast('Senden fehlgeschlagen: ' + e.message); }
    b.disabled = false; b.querySelector('b').textContent = 'Ab in den Eingang';
  };
}

/* --- Pizzateig-Rechner (Formeln 1:1 wie pizzapastabros.ch), eingebettet im Rezept "Pizzateig" --- */
const PIZZA0 = { typ: 'nap', hefe: 'frisch', kuehl: '24', rt: '6', n: 4, ball: 280, h: 65, bl: 1, l: 40, b: 30, hr: 80 };
// Standardblech 40 x 30 cm; alte Einstellungen (40 x 20) einmalig übernehmen
const pizzaState = () => { const o = store.get('pizza2'); if (o) return { ...PIZZA0, ...o }; return { ...PIZZA0, ...store.get('pizza', {}), bl: 1, l: 40, b: 30 }; };
function pizzaCalc(s) {
  const nap = s.typ === 'nap', h = nap ? s.h : s.hr, prec = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
  const mehl = nap ? Math.floor((s.n * (s.ball + 10)) / (100 + h + 3 + 0.2) * 100) : (s.bl || 1) * Math.floor(((s.b * s.l) / 2) / (100 + h + 3 + 0.2) * 100);
  const wasser = Math.floor(mehl * (h / 100));
  const mult = { '24-6': 1, '99-6': 2, '24-2': 3, '99-2': 4 }[s.kuehl + '-' + s.rt];
  return { nap, h, mehl, wasser, salz: prec(mehl * 0.03, 1), hefe: prec(mehl * (s.hefe === 'frisch' ? 0.002 : 0.001) * mult, 2), oel: prec(wasser * (nap ? 0.03125 : 0.0625), 1) };
}
function pizzaZutaten() {
  const s = pizzaState(), c = pizzaCalc(s);
  return [
    { menge: c.mehl, einheit: 'g', name: 'Mehl Tipo 00', abteilung: 'Konserven & Vorrat', exakt: true },
    { menge: c.wasser, einheit: 'ml', name: 'Wasser', abteilung: 'Getränke', exakt: true },
    { menge: c.salz, einheit: 'g', name: 'Salz', abteilung: 'Gewürze', exakt: true },
    { menge: c.hefe, einheit: 'g', name: s.hefe === 'frisch' ? 'Frischhefe' : 'Trockenhefe', abteilung: s.hefe === 'frisch' ? 'Kühlregal' : 'Konserven & Vorrat', exakt: true },
    { menge: c.oel, einheit: 'g', name: 'Olivenöl', abteilung: 'Konserven & Vorrat', exakt: true }];
}
const pizzaHTML = s => `
    ${seg('typ', [['nap', 'Napoletana'], ['rom', 'Romana (Blech)']], s.typ)}
    ${seg('hefe', [['frisch', 'Frischhefe'], ['trocken', 'Trockenhefe']], s.hefe)}
    ${seg('kuehl', [['24', '24 h Kühlschrank'], ['99', 'Ohne Kühlschrank']], s.kuehl)}
    ${seg('rt', [['6', '6 h Zimmer'], ['2', '2 h Zimmer']], s.rt)}
    <div class="num" id="nap"><label>Anzahl Pizzen<input type="number" inputmode="numeric" data-k="n" value="${s.n}" min="1"></label><label>Teigkugel (g)<input type="number" inputmode="numeric" data-k="ball" value="${s.ball}" min="100"></label></div>
    <div class="num" id="rom"><label>Bleche<input type="number" inputmode="numeric" data-k="bl" value="${s.bl}" min="1"></label><label>Länge cm<input type="number" inputmode="numeric" data-k="l" value="${s.l}"></label><label>Breite cm<input type="number" inputmode="numeric" data-k="b" value="${s.b}"></label></div>
    <div class="lbl">Hydratation <b id="hv" style="color:var(--ink);letter-spacing:0"></b></div>
    <input type="range" min="50" max="100" step="1" id="hy">
    <p class="info" id="hinfo"></p>
    <div class="res" id="out"></div>`;
function pizzaBind(root) {
  const s = pizzaState();
  function calc() {
    const c = pizzaCalc(s);
    $('#nap', root).style.display = c.nap ? 'flex' : 'none'; $('#rom', root).style.display = c.nap ? 'none' : 'flex';
    $('#hv', root).textContent = c.h + ' %'; $('#hy', root).value = c.h;
    $('#hinfo', root).textContent = c.nap ? '280 g ergeben eine Pizza von ca. 32 cm. Empfohlen: 65 % Hydratation.' : `Eckige Pizza vom Blech, Mengen für ${s.bl || 1} ${(s.bl || 1) === 1 ? 'Blech' : 'Bleche'} à ${s.l} × ${s.b} cm. Empfohlen: 80 % Hydratation.`;
    const row = (n, v) => `<div><span>${n}</span><span class="dots"></span><b>${v}</b></div>`;
    $('#out', root).innerHTML = row('Mehl Tipo 00', c.mehl + ' g') + row('Wasser', c.wasser + ' ml') + row('Salz', nf(c.salz) + ' g') + row(s.hefe === 'frisch' ? 'Frischhefe' : 'Trockenhefe', nf(c.hefe) + ' g') + row('Olivenöl', nf(c.oel) + ' g');
    store.set('pizza2', s);
  }
  root.querySelectorAll('.seg').forEach(sg => sg.onclick = e => { const b = e.target.closest('button'); if (!b) return; s[sg.dataset.k] = b.dataset.v; sg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); if (sg.dataset.k === 'typ') { } calc(); });
  root.querySelectorAll('input[data-k]').forEach(i => i.oninput = () => { s[i.dataset.k] = +i.value || 0; calc(); });
  $('#hy', root).oninput = e => { s[s.typ === 'nap' ? 'h' : 'hr'] = +e.target.value; calc(); };
  calc();
}
const seg = (k, opts, v) => `<div class="seg" data-k="${k}">${opts.map(([val, t]) => `<button data-v="${val}" class="${val === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;

/* --- Einheiten-Umrechner --- */
// Dichte in g pro ml (Richtwerte, locker eingefüllt bzw. Flüssigkeit bei Raumtemperatur)
const DICHTE = [
  ['Flüssig', [['Wasser', 1.00], ['Milch', 1.03], ['Sahne', 1.00], ['Buttermilch', 1.03], ['Joghurt', 1.05], ['Brühe', 1.00], ['Wein', 0.99], ['Öl (Sonnenblume, Raps)', 0.92], ['Olivenöl', 0.91], ['Butter, geschmolzen', 0.91], ['Honig', 1.42], ['Ahornsirup', 1.32], ['Sojasauce', 1.15], ['Essig', 1.01]]],
  ['Zucker & Süßes', [['Zucker', 0.85], ['Puderzucker', 0.56], ['Brauner Zucker', 0.93], ['Kakaopulver', 0.42], ['Schokotropfen', 0.70]]],
  ['Mehl & Getreide', [['Mehl (Weizen)', 0.53], ['Vollkornmehl', 0.55], ['Speisestärke', 0.55], ['Grieß', 0.65], ['Haferflocken', 0.38], ['Reis (roh)', 0.85], ['Couscous', 0.75], ['Paniermehl', 0.45], ['Linsen (roh)', 0.85]]],
  ['Sonstiges', [['Butter, fest', 0.95], ['Salz (fein)', 1.20], ['Gemahlene Mandeln/Nüsse', 0.45], ['Geriebener Käse', 0.40], ['Backpulver', 0.90], ['Trockenhefe', 0.60], ['Rosinen', 0.65]]]
];
function vUmrechner() {
  const st = store.get('umr', { zutat: 'Milch', menge: 250, richtung: 'ml' });
  const opts = DICHTE.map(([g, xs]) => `<optgroup label="${g}">${xs.map(([n]) => `<option ${n === st.zutat ? 'selected' : ''}>${n}</option>`).join('')}</optgroup>`).join('');
  view().innerHTML = `<div class="wrap"><a class="back plain" href="#/">${ic('back', 16)} Zurück</a>
    <div class="lbl" style="margin-top:0">Werkzeug <span class="k">道具</span></div><h1>Umrechner</h1>
    <div class="sub">Milliliter in Gramm und zurück, für die gängigsten Zutaten.</div>
    <div class="lbl">ml und Gramm <span class="k">換算</span></div>
    ${seg('richtung', [['ml', 'ml → Gramm'], ['g', 'Gramm → ml']], st.richtung)}
    <div class="num"><label>Menge<input type="number" id="um" value="${st.menge}" inputmode="decimal" step="any"></label><label style="flex:2">Zutat<select id="uz">${opts}</select></label></div>
    <div class="res" id="uo"></div>
    <div class="lbl">Löffel und Tassen</div>
    <div class="res" id="ul" style="margin-top:0;border-top:0"></div>
    <div class="lbl">Amerikanische Angaben</div>
    <div class="num"><label>Unzen (oz)<input type="number" id="oz" value="8" inputmode="decimal"></label><label>Pfund (lb)<input type="number" id="lb" value="1" inputmode="decimal"></label><label>°F<input type="number" id="ff" value="350" inputmode="decimal"></label></div>
    <div class="res" id="wo"></div>
    <p class="info" style="margin-top:16px">Richtwerte bei locker eingefülltem Pulver. 1 EL = 15 ml, 1 TL = 5 ml, 1 US-Cup = 240 ml.</p></div>`;
  const row = (a, b) => `<div><span>${a}</span><span class="dots"></span><b>${b}</b></div>`;
  const r1 = v => nf(Math.round(v * 10) / 10);
  const dichte = n => DICHTE.flatMap(([, xs]) => xs).find(([x]) => x === n)[1];
  const c = () => {
    st.menge = +$('#um').value || 0; st.zutat = $('#uz').value; store.set('umr', st);
    const d = dichte(st.zutat), z = esc(st.zutat);
    $('#uo').innerHTML = st.richtung === 'ml'
      ? row(`${nf(st.menge)} ml ${z}`, `${r1(st.menge * d)} g`)
      : row(`${nf(st.menge)} g ${z}`, `${r1(st.menge / d)} ml`);
    $('#ul').innerHTML = row(`1 EL ${z}`, `${r1(15 * d)} g`) + row(`1 TL ${z}`, `${r1(5 * d)} g`) + row(`1 Tasse (240 ml) ${z}`, `${Math.round(240 * d)} g`);
    const oz = +$('#oz').value || 0, lb = +$('#lb').value || 0, f = +$('#ff').value || 0;
    $('#wo').innerHTML = row(`${nf(oz)} oz`, `${Math.round(oz * 28.35)} g`) + row(`${nf(lb)} lb`, `${Math.round(lb * 453.6)} g`) + row(`${f} °F`, `${Math.round((f - 32) * 5 / 9)} °C`);
  };
  view().querySelector('.seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.richtung = b.dataset.v; view().querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b)); c(); };
  view().querySelectorAll('input,select').forEach(e => e.oninput = c);
  c();
}

/* ---------- Handwerk 道場: Bücherstapel + Themenbücher ---------- */
// Neues Thema = ein Eintrag hier. Einband, Versatz und Seite ergeben sich automatisch; neue Bücher liegen oben auf dem Stapel.
// Optional pro Thema: bilder/dojo/sym-<id>.png (Tusche-Symbol); inhalt: true lädt data/dojo/<id>.json; werkzeug: eingebautes Werkzeug.
const DOJO = [
  { id: 'nudeln', t: 'Nudeln', k: '麺', untertitel: 'Vom Teig zur Nudel', kunst: 'der Nudel', inhalt: true },
  { id: 'brot', t: 'Brot', k: '麦', untertitel: 'Teig, Gare, Kruste', kunst: 'des Brotes', inhalt: true },
  { id: 'saucen', t: 'Saucen', k: '汁', untertitel: 'Ansetzen, reduzieren, binden', kunst: 'der Sauce', inhalt: true },
  { id: 'pizza', t: 'Pizza', k: '窯', untertitel: 'Teig, Gare, Ofen', kunst: 'der Pizza', werkzeug: 'pizza', inhalt: true },
  { id: 'frei-5', t: '', k: '', platzhalter: true }]; // freies Buch, wird noch befüllt (Reserve-Einbände 6–10: werkzeuge/buecher_reserve)
// Einbände aus dem gemalten Stapel (Canva): Seitenverhältnis, Etikett-Lage, natürlicher Versatz l/w (alles in %). Wechseln reihum.
const EINBAND = [{n: "1", ratio: "800/134", el: 31.8, ew: 29.9, et: 15.2, eh: 67.9, l: 0.4, w: 99.2}, {n: "2", ratio: "800/131", el: 32.7, ew: 29.0, et: 17.0, eh: 64.9, l: 0.5, w: 99.0}, {n: "3", ratio: "800/136", el: 32.2, ew: 29.8, et: 18.4, eh: 62.2, l: 0.5, w: 99.0}, {n: "4", ratio: "800/128", el: 32.1, ew: 28.7, et: 15.8, eh: 66.7, l: 0.0, w: 100.0}, {n: "5", ratio: "800/117", el: 34.1, ew: 29.1, et: 16.4, eh: 65.6, l: 0.0, w: 100.0}];
const ZAHL = ['壱', '弐', '参', '肆', '伍', '陸', '漆', '捌', '玖', '拾'], ORD = ['Erstes', 'Zweites', 'Drittes', 'Viertes', 'Fünftes', 'Sechstes', 'Siebtes', 'Achtes', 'Neuntes', 'Zehntes'];
const dojoNr = i => ZAHL[i] || String(i + 1);
const dojoEinband = i => EINBAND[i % EINBAND.length];
const dojoBild = (d, art) => `bilder/dojo/${art}-${art === 'sym' ? d.id + '.png' : d + '.jpg'}`;
function dojoStapel() {
  const buch = (d, i) => { const e = dojoEinband(i), w = e.w * [0.99, 0.955, 0.975, 0.94, 0.965][i % 5], l = (100 - w) / 2 + [0, 1.6, -0.9, 1.1, -1.3][i % 5];
    if (d.platzhalter) return `<div class="buch leer" style="margin-left:${l}%;width:${w}%;aspect-ratio:${e.ratio};z-index:${i + 2}" aria-hidden="true"><img class="ruecken" src="bilder/dojo/buch-${e.n}.png" alt=""></div>`;
    return `<a class="buch" href="#/dojo/${d.id}" data-i="${i}" style="margin-left:${l}%;width:${w}%;aspect-ratio:${e.ratio};z-index:${i + 2}" aria-label="${d.t}">
    <img class="ruecken" decoding="sync" src="bilder/dojo/buch-${e.n}.png" alt="">
    <span class="eti" style="left:${e.el}%;width:${e.ew}%;top:${e.et}%;height:${e.eh}%"><img src="${dojoBild(d, 'sym')}" alt="" onerror="this.remove()"><b>${d.t}</b></span></a>`; };
  return `<div class="lbl dojo">Handwerk <span class="k">道場</span></div>
  <div class="stapel">${DOJO.map(buch).reverse().join('')}<img class="brett" src="bilder/dojo/brett.png" alt="" onerror="this.remove()"></div>`;
}
// Animation: Buch rutscht heraus, wächst auf Bildschirmgröße, Deckel klappt auf
function dojoOeffnen(a) {
  const i = +a.dataset.i, d = DOJO[i], ziel = a.getAttribute('href');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) { location.hash = ziel; return; }
  a.classList.add('raus');
  const r = a.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const o = document.createElement('div'); o.className = 'buchauf';
  o.innerHTML = `<div class="seite"><div class="rahmen"></div></div>
    <div class="deckel" style="--stoff:url(${new URL(dojoBild(dojoEinband(i).n, 'stoff'), location.href).href})"><div class="vorn"><div class="heft"><i></i><i></i><i></i><i></i></div>
    <div class="daisen"><img src="${dojoBild(d, 'sym')}" alt=""><b>${d.t}</b><small>Handwerk · ${dojoNr(i)}之巻</small></div></div><div class="hinten"></div></div>`;
  document.body.append(o);
  const sx = r.width / W, sy = r.height / H;
  const wachsen = o.animate([{ transform: `translate(${r.left}px,${r.top}px) scale(${sx},${sy})`, opacity: .6 }, { transform: 'none', opacity: 1 }],
    { duration: 420, delay: 160, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'both' });
  wachsen.finished.then(() => o.querySelector('.deckel').animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(-168deg)' }],
    { duration: 620, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' }).finished).then(() => {
    location.hash = ziel;
    o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' }).finished.then(() => o.remove());
  });
}
// Heft-Kachel: wächst auf Bildschirmgröße, Washi-Deckel klappt am Stoffrücken auf, dann Kategorie
function heftOeffnen(a) {
  const ziel = a.getAttribute('href');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) { location.hash = ziel; return; }
  const r = a.getBoundingClientRect(), W = innerWidth, H = innerHeight, rn = (a.className.match(/ r(\d)/) || [, 1])[1];
  const img = a.querySelector('img')?.getAttribute('src'), titel = a.querySelector('b')?.textContent || '', klein = a.querySelector('small')?.textContent || '';
  const o = document.createElement('div'); o.className = 'heftauf';
  o.innerHTML = `<div class="seite"><span class="kj">${esc(kanji(titel))}</span></div>
    <div class="deckel"><div class="vorn">${img ? `<img src="${img}" alt="">` : ''}<b>${esc(titel)}</b><small>${esc(klein)}</small></div><div class="hinten"></div></div>
    <div class="ruecken r${rn}"></div>`;
  document.body.append(o);
  const wachsen = o.animate([{ transform: `translate(${r.left}px,${r.top}px) scale(${r.width / W},${r.height / H})`, opacity: .7 }, { transform: 'none', opacity: 1 }],
    { duration: 380, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'both' });
  wachsen.finished.then(() => o.querySelector('.deckel').animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(-172deg)' }],
    { duration: 560, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' }).finished).then(() => {
    location.hash = ziel;
    o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'both' }).finished.then(() => o.remove());
  });
}
document.addEventListener('click', e => {
  const a = e.target.closest('.bento .bk:not(.alle)');
  if (!a || e.ctrlKey || e.metaKey) return;
  e.preventDefault(); heftOeffnen(a);
});
document.addEventListener('click', e => {
  const a = e.target.closest('.stapel .buch');
  if (!a || e.ctrlKey || e.metaKey) return;
  e.preventDefault(); dojoOeffnen(a);
});
const KAP_NR = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
function dojoRahmen(d, i, innen) {
  return `<div class="wrap">${brand}
  <div class="edo" lang="de">
    <header class="deckel" style="--stoff:url(${new URL(dojoBild(dojoEinband(i).n, 'stoff'), location.href).href})"><div class="heft"><i></i><i></i><i></i><i></i></div>
      <div class="daisen"><img src="${dojoBild(d, 'sym')}" alt="" onerror="this.remove()"><b>${d.t}</b><small>Handwerk · ${dojoNr(i)}之巻</small></div><div class="stempel">${d.k}道</div></header>
    <article class="blatt"><div class="rahmen"><div class="hashira"><div class="fisch"></div><span>${d.k}之巻</span></div>
      <div class="text"><div class="kopf">${ORD[i] || (i + 1) + '.'} Buch · ${esc(d.untertitel || '')}</div>
      <h2>Die Kunst ${esc(d.kunst || d.t)}</h2>${innen}</div><div class="siegel">道場</div></div></article>
  </div></div>`;
}
const dojoP = xs => (xs || []).map(x => `<p>${esc(x)}</p>`).join('');
function dojoRezept(r) {
  const foto = r.bild || (r.id && byId(r.id)?.bild);
  return `<div class="ezept">${foto ? `<div class="ef"><img src="${foto}" alt="" loading="lazy"></div>` : ''}<div class="et">${esc(r.titel)}</div><div class="ez">Zubereitungszeit ${esc(r.zeit)}</div>
    <ul>${r.zutaten.map(z => z.endsWith(':') ? `<li class="zk">${esc(z.slice(0, -1))}</li>` : `<li>${esc(z)}</li>`).join('')}</ul>
    ${r.schritte.map((s, k) => `<div class="schritt"><span class="k">${ZAHL[k]}</span><p>${esc(s)}</p></div>`).join('')}
    ${r.hinweis ? `<p class="hw">${esc(r.hinweis)}</p>` : ''}${r.id && byId(r.id) ? `<a class="zumrezept" href="#/rezept/${r.id}">Als Rezept öffnen · Kochmodus &amp; Einkaufsliste →</a>` : ''}</div>`;
}
function dojoAbschnitt(a) {
  return `<h4>${esc(a.titel)}</h4>${dojoP(a.text)}
    ${a.tabelle ? `<div class="tab">${a.tabelle.map(([x, y]) => `<div><span>${esc(x)}</span><i></i><b>${esc(y)}</b></div>`).join('')}</div>` : ''}
    ${(a.rezepte || []).map(dojoRezept).join('')}
    ${a.schritte ? `<div class="bildfolge">${a.schritte.map(s => `<figure><img src="${s.bild}" alt="" loading="lazy" onerror="this.parentNode.classList.add('ohne')"><figcaption><b>${s.k}</b> ${esc(s.text)}</figcaption></figure>`).join('')}</div>` : ''}`;
}
async function vDojo(id) {
  const i = DOJO.findIndex(x => x.id === id), d = DOJO[i];
  if (!d) { location.hash = '#/'; return; }
  // Werkzeug-Kapitel (z. B. Pizza-Rechner) stehen vor den Buchkapiteln
  const wz = d.werkzeug === 'pizza' ? [{ id: 'rechner', titel: 'Der Teig-Rechner', kurz: 'Werkzeug', html: `<div id="rechner">${pizzaHTML(pizzaState())}</div>
      <a class="item tool" href="#/rezept/pizzateig"><div><b>Pizzateig mit langer Gare</b><small>Zubereitung, Tipps, Kochmodus und Einkaufsliste</small></div><span class="go">${ic('chev')}</span></a>` }] : [];
  const ein = d.werkzeug === 'pizza' ? 'Wie viel Mehl, Wasser, Hefe und Salz für wie viele Pizzen? Hier rechnet das Buch für dich, nach dem Pizzateig-Rechner von pizzapastabros.ch. Danach folgen Teig von Hand, Sugo und Belag Schritt für Schritt.' : '';
  const leer = `<p class="ein">Dieses Buch wird gerade geschrieben. Bald steht hier alles Wissen zum Thema ${esc(d.t)}: Grundlagen, Techniken Schritt für Schritt mit Bildern und die passenden Rezepte.</p><div class="orn">❦ ❦ ❦</div>`;
  const zeige = b => {
    const kap = [...wz, ...((b && b.kapitel) || [])];
    if (!kap.length) { view().innerHTML = dojoRahmen(d, i, leer); return; }
    view().innerHTML = dojoRahmen(d, i, `<p class="ein">${esc(ein || (b && b.einleitung) || '')}</p>
    <div class="mokuroku"><div class="t">目録 · INHALT</div>${kap.map((k, n) => `<a data-kap="${k.id}"><span class="nr">${KAP_NR[n]}</span>${esc(k.titel)}<i></i>${esc(k.kurz || '')}</a>`).join('')}</div>
    ${kap.map((k, n) => `<div class="orn">❦ ❦ ❦</div><h3 id="kap-${k.id}"><span class="nr">${KAP_NR[n]}</span>${esc(k.titel)}</h3>${k.html || k.abschnitte.map(dojoAbschnitt).join('')}`).join('')}
    <div class="orn">❦ ❦ ❦</div>${b && b.quelle ? `<p class="quelle">${esc(b.quelle)}</p>` : ''}`);
    view().querySelectorAll('.mokuroku a').forEach(a => a.onclick = () => $('#kap-' + a.dataset.kap).scrollIntoView({ behavior: 'smooth' }));
    if ($('#rechner')) pizzaBind($('#rechner'));
  };
  if (!d.inhalt) { zeige(null); return; }
  if (wz.length) zeige(null); else view().innerHTML = dojoRahmen(d, i, '<p class="ein">…</p>');
  const b = await fetch(`data/dojo/${d.id}.json`).then(r => r.json()).catch(() => null);
  if (location.hash !== `#/dojo/${id}`) return;
  if (b) zeige(b);
}


/* ---------- Bücher-Register: nach Region oder nach Art, Beilage dazu wählen ---------- */
const REGION = [['deutsch', 'Deutsche Küche', '独'], ['asien', 'Asien', '亜'], ['italien', 'Italien', '伊'], ['balkan', 'Balkan', '東']];
const BUCH_HELL = ['saucen', 'suppen', 'brot', 'r-deutsch', 'r-asien', 'r-italien', 'r-balkan'];
const BUCH_FARBE = { hauptgerichte: '#EFE6D2', backen: '#E3B04B', saucen: '#B9502F', suppen: '#1F3550', brot: '#2F6E78', beilagen: '#EFE6D2', 'r-deutsch': '#3E5B3A', 'r-asien': '#8E2B23', 'r-schwaben': '#D9C8A6', 'r-italien': '#6B7440', 'r-balkan': '#6E4A5E' };
const BUCH_GROSS = ['Hauptgerichte', 'Backen', 'Saucen', 'Brot', 'Suppen', 'Beilagen'];
const regRez = k => R.filter(r => r.region === k);
const anzKat = k => R.filter(r => r.kategorie === k).length;
const anzText = n => `${n} ${n === 1 ? 'Rezept' : 'Rezepte'}`;
function buch(key, name, n, href) {
  return `<a class="vb${BUCH_HELL.includes(key) ? ' hell' : ''}" href="${href}" style="--f:${BUCH_FARBE[key] || '#ddd'}"><img decoding="sync" src="bilder/buecher/${key}.webp" alt="" onerror="this.remove()"><span class="vt"><b>${esc(name)}</b><small>${anzText(n)}</small></span></a>`;
}
const knopf = (name, n, href, icon, kj) => `<a class="vk" href="${href}">${icon ? `<img decoding="sync" src="icons/kat/${icon}.png" alt="">` : `<span class="kk">${kj}</span>`}<b>${esc(name)}</b><small>${anzText(n)}</small></a>`;
const katKnopf = k => knopf(k, anzKat(k), `#/kategorie/${encodeURIComponent(k)}`, KATICON[k], kanji(k));
const alleKnopf = () => knopf('Alle A–Z', R.length, '#/register', null, '全');
function buecher() {
  if (store.get('regmodus', 'region') === 'art') {
    const rest = kats().filter(k => !BUCH_GROSS.includes(k) && !NUR_BUCH.includes(k));
    return `<div class="vb-r">${BUCH_GROSS.filter(anzKat).map(k => buch(KATICON[k], k, anzKat(k), `#/kategorie/${encodeURIComponent(k)}`)).join('')}</div>
      <div class="vk-r">${[...rest.map(katKnopf), alleKnopf()].join('')}</div>`;
  }
  return `<div class="vb-r">${REGION.filter(([k]) => regRez(k).length).map(([k, name]) => buch('r-' + k, name, regRez(k).length, `#/region/${k}`)).join('')}</div>
    <div class="lbl">Dazu &amp; mehr <span class="k">添</span></div><div class="vk-r">${[...['Beilagen', 'Saucen', 'Salate', 'Brot', 'Backen', 'Desserts', 'Getränke', 'Gewürze'].filter(anzKat).map(katKnopf), alleKnopf()].join('')}</div>`;
}
const umschalter = () => `<div class="vs-um">${[['region', 'Nach Region', '地域'], ['art', 'Nach Art', '種類']].map(([m, t, k]) => `<button data-rm="${m}" class="${store.get('regmodus', 'region') === m ? 'on' : ''}">${t} <span>${k}</span></button>`).join('')}</div>`;
function regWechsel(m, von) {
  if (store.get('regmodus', 'region') === m) return;
  store.set('regmodus', m); const el = $('#buecher'); el.innerHTML = umschalter() + buecher(); bindUmschalter();
  if (von) { el.classList.remove('rein-l', 'rein-r'); void el.offsetWidth; el.classList.add(von); }
}
function bindUmschalter() {
  view().querySelectorAll('[data-rm]').forEach(b => b.onclick = () => regWechsel(b.dataset.rm));
  const el = $('#buecher'); if (!el || el.dataset.wisch) return; el.dataset.wisch = 1;
  let x0 = null, y0 = 0;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) regWechsel(dx < 0 ? 'art' : 'region', dx < 0 ? 'rein-r' : 'rein-l'); }, { passive: true });
}
function vRegion(key) {
  const reg = REGION.find(x => x[0] === key); if (!reg) { location.replace('#/'); return; }
  const list = regRez(key).sort((a, b) => (a.kategorie === 'Suppen') - (b.kategorie === 'Suppen') || a.titel.localeCompare(b.titel, 'de'));
  view().innerHTML = `<div class="wrap register"><a class="back plain" href="#/">${ic('back', 16)} Start</a>${buchseite(reg[1], reg[2], list)}</div>`;
}
// Hauptgericht + Beilage zusammen auswählen und am selben Tag einplanen
// gewählte Beilage gilt nur, solange die App offen ist (sessionStorage)
const beilGet = id => { try { return (sessionStorage.getItem('beil.' + id) || '').split(',').map(byId).filter(Boolean); } catch { return []; } };
const beilSet = (id, l) => { try { l.length ? sessionStorage.setItem('beil.' + id, l.join(',')) : sessionStorage.removeItem('beil.' + id); } catch { } };
function beilageWahl(r, fertig) {
  const pd = [...(r.passt_dazu || []).map(x => x.id), ...R.filter(x => x.passt_dazu?.some(y => y.id === r.id)).map(x => x.id)];
  const pass = x => (pd.includes(x.id) ? 2 : 0) + ((x.regionen || []).includes(r.region) ? 1 : 0);
  const seiten = R.filter(x => ['Beilagen', 'Salate'].includes(x.kategorie) || x.id === 'fladenbrot').filter(x => !/grundrezept|nudelteig/.test(x.id))
    .sort((a, b) => pass(b) - pass(a) || a.titel.localeCompare(b.titel, 'de'));
  const wahl = beilGet(r.id).map(x => x.id);
  const bg = sheet(`<div class="grip"></div><div class="vs-kopf"><img src="${r.thumb}" alt=""><div><small>${esc(r.kategorie === 'Suppen' ? 'Suppe' : 'Hauptgericht')}</small><b>${esc(r.titel)}</b></div></div>
    <div class="lbl" style="margin-top:12px">Beilagen dazu <span class="k">副菜</span></div>
    <div class="vs-raster">${seiten.map(x => `<button class="vs-s${wahl.includes(x.id) ? ' on' : ''}" data-id="${x.id}"><img src="${x.thumb}" alt="" loading="lazy"><b>${esc(x.titel)}</b>${pass(x) >= 2 ? '<i>passt</i>' : ''}<u>✓</u></button>`).join('')}</div>
    <div class="vs-akt"><button class="btn" id="vsOhne">Keine</button><button class="btn pri" id="vsOk">Fertig</button></div>`, (e, close) => {
    const s = e.target.closest('.vs-s');
    if (s) { const i = wahl.indexOf(s.dataset.id); i < 0 ? wahl.push(s.dataset.id) : wahl.splice(i, 1); s.classList.toggle('on', i < 0); zahl(); }
    if (e.target.closest('#vsOhne')) { beilSet(r.id, []); close(); fertig?.(); }
    if (e.target.closest('#vsOk')) { beilSet(r.id, wahl); close(); fertig?.(); }
  });
  const zahl = () => { $('#vsOk', bg).textContent = wahl.length ? `Fertig (${wahl.length})` : 'Fertig'; }; zahl();
  bg.classList.add('vs-sheet');
}

/* ---------- Router ---------- */
const NAV = [['home', 'Start', '#/'], ['plus', 'Neu', '#/neu'], ['cal', 'Plan', '#/plan'], ['cart', 'Liste', '#/liste'], ['notizbuch', 'Notizen', '#/notizen']];
function route() {
  NE.zu(); nNeuZeichnen = null;
  const h = location.hash || '#/', [, a, b] = h.split('/');
  const tab = { '': 'Start', register: 'Start', kategorie: 'Start', region: 'Start', rezept: 'Start', dojo: 'Start', neu: 'Neu', sync: 'Liste', plan: 'Plan', liste: 'Liste', notizen: 'Notizen', notiz: 'Notizen', buch: 'Notizen', werkzeug: 'Start' }[a || ''] || 'Start';
  $('#nav').innerHTML = NAV.map(([i, l, u]) => `<a href="${u}" class="${l === tab ? 'on' : ''}">${ic(i, 22)}${l}</a>`).join('');
  ({ '': vStart, register: () => vRegister(), kategorie: () => vRegister(decodeURIComponent(b)), rezept: () => vRezept(b), dojo: () => vDojo(b), plan: vPlan, liste: vListe, notizen: () => vNotizen(b === 'buecher' ? 'buecher' : 'karten'), buch: () => vBuch(b), notiz: () => NE.seite(b), neu: vNeu, sync: () => vSync(), region: () => vRegion(b), werkzeug: () => b === 'umrechner' ? vUmrechner() : (location.replace('#/dojo/pizza')) }[a || ''] || vStart)();
  seitenMuster(a === 'kategorie' ? decodeURIComponent(b) : a === 'rezept' ? byId(b)?.kategorie : null, !a || a === 'register' ? 'start' : a === 'rezept' ? 'rezept' : a === 'dojo' ? 'dojo' : 'seite');
  window.scrollTo(0, 0);
}
// Zurück geht stufenweise: Rezept → Übersicht → Start → (2× zurück) App zu.
// Verlauf: [Wächter 0, Start 1, Übersicht 2, Rezept 3]; Überlagerungen (Kochmodus) bekommen einen eigenen Eintrag.
const stufe = h => { const a = (h || '#/').split('/')[1] || ''; return !a ? 0 : a === 'rezept' || a === 'notiz' ? 2 : a === 'buch' ? 1.5 : 1; };
let navAkt = null, navUm = null, wTimer = 0, navEben = 0, navTief = false;   // navTief: verlinkte Notiz liegt über der vorigen
const ovZu = [];
function navZiel(h, alt) {
  const l = stufe(h);
  if (l === 0) return 1;
  if (l === 1) return 2;
  if (navTief) { navTief = false; return alt.i + 1; }
  if (l === 1.5) return alt?.l === 1 ? 3 : alt?.l >= 1.5 ? alt.i : 2;
  return alt?.l === 1 || alt?.l === 1.5 ? alt.i + 1 : alt?.l === 2 ? alt.i : 2;
}
window.addEventListener('popstate', () => {
  const st = history.state;
  while (ovZu.length && !(st?.ov && st.ovN >= ovZu.length)) ovZu.pop()(true);
  document.querySelectorAll('.sheet-bg').forEach(x => x.remove());
  // Umleitung über den Verlauf (z. B. Liste → Start): hier erledigen, weil bei gleicher Adresse kein hashchange kommt
  if (navUm) { const u = navUm; navUm = null; history.replaceState({ i: u.i, l: stufe(u.h) }, '', u.h); navAkt = history.state; navEben = Date.now(); route(); return; }
  if (st?.i == null) return;
  navAkt = st;
  if (st.i === 0) { toast('Nochmal zurück zum Schließen'); clearTimeout(wTimer); wTimer = setTimeout(() => { if (history.state?.i === 0) { history.pushState({ i: 1, l: 0 }, '', '#/'); navAkt = history.state; } }, 2500); }
});
window.addEventListener('hashchange', () => {
  if (Date.now() - navEben < 300) return;   // schon im popstate erledigt
  const st = history.state;
  if (st && st.i != null) {   // Zurück/Vor im Verlauf
    navAkt = st; route(); return;
  }
  // neuer Link: Browser hat einen Eintrag bei navAkt.i + 1 angelegt
  const h = location.hash || '#/', neu = (navAkt?.i ?? 1) + 1, t = navZiel(h, navAkt);
  if (t === neu) { history.replaceState({ i: t, l: stufe(h) }, '', h); navAkt = history.state; route(); }
  else if (t < neu) { navUm = { h, i: t }; history.go(t - neu); }
  else { history.replaceState({ i: neu, l: 0 }, '', '#/'); history.pushState({ i: t, l: stufe(h) }, '', h); navAkt = history.state; route(); }
});
// Überlagerung mit Zurück schließbar machen; liefert schliessen() für eigene Knöpfe
function overlayVerlauf(zu) {
  history.pushState({ ...(history.state || {}), ov: 1, ovN: ovZu.length + 1 }, '', location.hash);
  ovZu.push(zu);
  return () => { if (history.state?.ov) history.back(); else { const j = ovZu.indexOf(zu); if (j >= 0) ovZu.splice(j, 1)[0](true); } };
}
// iOS ignoriert user-scalable=no: Zoom-Gesten zusätzlich abfangen
['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));

/* ---------- Schrift-Testmodus: ?font=Name&w=400 ---------- */
(() => {
  const q = new URLSearchParams(location.search), f = q.get('font');
  if (!f) return;
  const w = q.get('w') || '400';
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f)}:wght@${w}&display=swap`;
  document.head.append(l);
  document.documentElement.style.setProperty('--fh', `"${f}", Georgia, serif`);
  document.documentElement.style.setProperty('--fhw', w);
})();

/* ---------- Start ---------- */
(async () => {
  await loadData();
  if (!history.state || history.state.i == null) {
    const h = location.hash || '#/';
    history.replaceState({ i: 0, l: 0 }, '', '#/'); history.pushState({ i: 1, l: 0 }, '', '#/');
    if (stufe(h) > 0) history.pushState({ i: 2, l: stufe(h) }, '', h);
  }
  navAkt = history.state;
  route();
  if ('serviceWorker' in navigator) {
    const hatteSW = !!navigator.serviceWorker.controller;
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => null);
    // Bildervorrat für unterwegs vervollständigen, falls das Laden beim letzten Mal unterbrochen wurde
    const vorrat = () => { if (navigator.onLine) navigator.serviceWorker.ready.then(r => r.active?.postMessage('vorrat')).catch(() => { }); };
    setTimeout(vorrat, 3000); window.addEventListener('online', vorrat);
    // Neue Version übernimmt sofort: einmal automatisch neu laden
    let neu = false;
    // Nicht mitten im Tippen neu laden, sondern sobald das Feld verlassen wird
    const neuLaden = () => {
      const a = document.activeElement;
      if (a && (/INPUT|TEXTAREA/.test(a.tagName) || a.isContentEditable)) a.addEventListener('blur', () => location.reload(), { once: true });
      else location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatteSW && !neu) { neu = true; neuLaden(); } });
    // Beim Zurückkehren in die App und jede Minute, solange sie offen ist, nach Updates schauen
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg?.update().catch(() => { }); });
    setInterval(() => { if (document.visibilityState === 'visible') reg?.update().catch(() => { }); }, 60000);
  }
})();
