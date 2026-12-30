/* Pfannomenal – Sync über Supabase (Einkaufsliste, Wochenplan, Rezept-Eingang)
   Ohne Bibliothek: Auth- und REST-Aufrufe direkt per fetch. Offline-fähig:
   Änderungen bleiben lokal und werden beim nächsten Kontakt zusammengeführt. */
// In der Android-App fehlen dem eingebauten Browser Teilen und „Bildschirm an lassen“: Das übernimmt die App
if (window.PfApp) {
  if (!navigator.share) navigator.share = async d => PfApp.teilen(d.title || '', [d.text, d.url].filter(Boolean).join('\n'));
  if (!navigator.wakeLock) Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { PfApp.wach(true); return { release: async () => PfApp.wach(false), addEventListener() { } }; } } });
}
const SB_URL = 'https://wkrzcyrgswdemiyiwloz.supabase.co';
const SB_KEY = 'sb_publishable_pczdPL8VJGTwuHE0LzrOEA_CrqKpxAx';
// Diese lokalen Schlüssel werden zwischen beiden Geräten geteilt
const SYNC_KEYS = ['plan', 'extra', 'manual', 'done', 'diesmal', 'vorrat', 'weg', 'kmenge', 'oft', 'notizen', 'notizGesendet'];

const SB = (() => {
  const raw = {
    get: k => { try { return JSON.parse(localStorage.getItem('pfs.' + k)); } catch { return null; } },
    set: (k, v) => v == null ? localStorage.removeItem('pfs.' + k) : localStorage.setItem('pfs.' + k, JSON.stringify(v))
  };
  const lokal = k => { try { return JSON.parse(localStorage.getItem('pf.' + k)); } catch { return null; } };
  const lokalSetzen = (k, v) => v == null ? localStorage.removeItem('pf.' + k) : localStorage.setItem('pf.' + k, JSON.stringify(v));

  /* ---- Anmeldung ---- */
  const auth = () => raw.get('auth');
  async function token(req) {
    const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=${req.grant}`, {
      method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(req.body)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error_description || j.msg || j.message || 'Anmeldung fehlgeschlagen'), { status: r.status });
    const a = { access: j.access_token, refresh: j.refresh_token, bis: Date.now() + (j.expires_in || 3600) * 1000, email: j.user?.email, uid: j.user?.id };
    // In der Android-App verwaltet die App selbst die Anmeldung, weil auch das Widget sie braucht
    if (window.PfApp) { PfApp.anmelden(JSON.stringify(a)); raw.set('auth', { email: a.email, uid: a.uid }); }
    else raw.set('auth', a);
  }
  async function anmelden(email, passwort) {
    await token({ grant: 'password', body: { email, password: passwort } });
    raw.set('base', null); // erster Abgleich führt lokal und online zusammen
    await sync(); live();
  }
  function abmelden() { window.PfApp?.abmelden(); liveAus(); raw.set('auth', null); raw.set('base', null); }
  async function frischesToken() {
    const a = auth(); if (!a) return null;
    if (window.PfApp) { const t = PfApp.token(); if (t === 'abgemeldet') { abmelden(); return null; } return t || null; }
    if (a.bis - Date.now() > 60000) return a.access;
    try { await token({ grant: 'refresh_token', body: { refresh_token: a.refresh } }); return auth().access; }
    catch (e) { if (e.status === 400 || e.status === 401) abmelden(); return null; }
  }
  async function roh(pfad, opt = {}) {
    const t = await frischesToken(); if (!t) throw new Error('Nicht angemeldet');
    return fetch(SB_URL + pfad, { ...opt, headers: { apikey: SB_KEY, Authorization: 'Bearer ' + t, ...(opt.headers || {}) } });
  }
  async function api(pfad, opt = {}) {
    const r = await roh(pfad, opt);
    if (!r.ok) throw new Error(`Server ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r.status === 204 ? null : r.json().catch(() => null);
  }

  /* ---- Zusammenführen (3-Wege: letzter gemeinsamer Stand, lokal, online) ---- */
  const leer = v => v == null;
  const gleich = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const istObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function merge(b, l, r) {
    if (gleich(l, b)) return r;
    if (gleich(r, b)) return l;
    if (gleich(l, r)) return l;
    if (Array.isArray(l) || Array.isArray(r)) {
      // Listen als Mengen: online-Stand, minus lokal Entferntes, plus lokal Neues
      const zaehl = a => { const m = new Map(); (a || []).forEach(x => { const k = JSON.stringify(x); m.set(k, (m.get(k) || 0) + 1); }); return m; };
      const B = zaehl(b), L = zaehl(l), out = [];
      const weg = new Map(), neu = [];
      B.forEach((n, k) => { const d = n - (L.get(k) || 0); if (d > 0) weg.set(k, d); });
      L.forEach((n, k) => { for (let i = (B.get(k) || 0); i < n; i++) neu.push(JSON.parse(k)); });
      (r || []).forEach(x => { const k = JSON.stringify(x); if (weg.get(k) > 0) weg.set(k, weg.get(k) - 1); else out.push(x); });
      return out.concat(neu);
    }
    if (istObj(l) || istObj(r)) {
      const o = {}, B = istObj(b) ? b : {}, L = istObj(l) ? l : {}, R = istObj(r) ? r : {};
      new Set([...Object.keys(L), ...Object.keys(R), ...Object.keys(B)]).forEach(k => {
        const v = merge(B[k], L[k], R[k]); if (!leer(v)) o[k] = v;
      });
      return o;
    }
    return l; // gleichzeitige Änderung desselben Werts: dieses Gerät gewinnt
  }

  /* ---- Abgleich ---- */
  let laeuft = null, nochmal = false, zuletzt = 0, meta = {};
  async function sync() {
    if (!auth()) return false;
    if (laeuft) { nochmal = true; return laeuft; }
    laeuft = (async () => {
      let geaendert = false;
      try {
        const zeilen = await api('/rest/v1/sync?select=schluessel,wert');
        const online = Object.fromEntries((zeilen || []).map(z => [z.schluessel, z.wert]));
        // Einträge mit „_“ schreibt nur die Eingangs-Aufgabe (z. B. _lauf = letzter Blick in den Eingang)
        meta = Object.fromEntries(Object.entries(online).filter(([k]) => k.startsWith('_')));
        const base = raw.get('base') || {}, hoch = [], neueBase = { ...base };
        SYNC_KEYS.forEach(k => {
          const l = lokal(k), r = online[k] ?? null, m = merge(base[k] ?? null, l, r) ?? null;
          if (!gleich(m, l)) { lokalSetzen(k, m); geaendert = true; }
          if (!gleich(m, r)) hoch.push({ schluessel: k, wert: m, geaendert: new Date().toISOString() });
          neueBase[k] = m;
        });
        const w = widgetListe(meta._widget); if (w) hoch.push({ schluessel: '_widget', wert: w, geaendert: new Date().toISOString() });
        if (hoch.length) await api('/rest/v1/sync', {
          method: 'POST', body: JSON.stringify(hoch),
          headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }
        });
        raw.set('base', neueBase); raw.set('dirty', null); zuletzt = Date.now(); raw.set('zuletzt', zuletzt); raw.set('meta', meta);
        status('ok');
        warteschlange();
      } catch (e) { status(navigator.onLine ? 'fehler' : 'offline', e); }
      return geaendert;
    })();
    const g = await laeuft; laeuft = null;
    window.dispatchEvent(new Event('pf-sync'));
    if (nochmal) { nochmal = false; return (await sync()) || g; }
    if (g) neuZeichnen();
    return g;
  }
  // Fertige Einkaufsliste für das Android-Widget mitschreiben (nur wenn sich die Grundlage geändert hat)
  // Schlüssel sortiert, damit zwei Handys mit denselben Daten auch dieselbe Prüfsumme haben
  const fest = v => Array.isArray(v) ? v.map(fest) : istObj(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, fest(v[k])])) : v;
  let wZeiten = [];
  function widgetListe(alt) {
    if (typeof listeDaten !== 'function' || !R.length) return null;
    const grund = JSON.stringify([iso(monday(0)), ...['plan', 'extra', 'manual', 'done', 'diesmal', 'vorrat', 'weg', 'kmenge'].map(k => fest(lokal(k)))]);
    let h = 5381; for (let i = 0; i < grund.length; i++) h = (h * 33 ^ grund.charCodeAt(i)) >>> 0;
    if (alt?.sig === h && (alt.daten || '') >= DATA_VERSION) return null;
    const merk = weekOff; weekOff = 0;
    try {
      const { groups } = listeDaten(), items = groups.flatMap(([a, xs]) => xs.map(x => ({ k: x.key, n: x.name, m: x.kauf || '', a, x: !!x.drin })));
      if (alt?.items && JSON.stringify(fest(alt.items)) === JSON.stringify(fest(items))) return null;
      // Bremse: höchstens 6 Mal je Minute schreiben, damit nie eine Schleife zwischen Geräten entsteht
      wZeiten = wZeiten.filter(t => Date.now() - t < 60000); if (wZeiten.length >= 6) return null; wZeiten.push(Date.now());
      return { sig: h, daten: DATA_VERSION, items };
    }
    catch (e) { console.warn('Widget-Liste:', e); return null; }
    finally { weekOff = merk; }
  }

  /* ---- Sofort-Abgleich: Der Server meldet Änderungen, solange die App sichtbar ist ---- */
  let ws = null, herz = 0, anstoss = 0, wieder = 0;
  function liveAus() { clearInterval(herz); clearTimeout(wieder); const w = ws; ws = null; if (w) { w.onclose = null; w.close(); } }
  async function live() {
    if (ws || !auth() || document.visibilityState !== 'visible' || !navigator.onLine) return;
    const t = await frischesToken().catch(() => null); if (!t || ws) return;
    const w = ws = new WebSocket(`${SB_URL.replace('https', 'wss')}/realtime/v1/websocket?apikey=${SB_KEY}&vsn=1.0.0`);
    let ref = 1, tAlt = t; const senden = (topic, event, payload) => w.readyState === 1 && w.send(JSON.stringify({ topic, event, payload, ref: String(ref++), join_ref: '1' }));
    w.onopen = () => {
      senden('realtime:pf', 'phx_join', { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: ['sync', 'notizen'].map(table => ({ event: '*', schema: 'public', table })) }, access_token: t });
      herz = setInterval(async () => { senden('phoenix', 'heartbeat', {}); const n = await frischesToken().catch(() => null); if (n && n !== tAlt) { tAlt = n; senden('realtime:pf', 'access_token', { access_token: n }); } }, 25000);
    };
    w.onmessage = e => { try { if (JSON.parse(e.data).event === 'postgres_changes') { clearTimeout(anstoss); anstoss = setTimeout(sync, 150); } } catch { } };
    w.onclose = () => { if (ws === w) ws = null; clearInterval(herz); clearTimeout(wieder); wieder = setTimeout(live, 6000); };
  }

  let st = 'aus';
  function status(s, e) { st = s; if (e) console.warn('Sync:', e.message); const el = document.getElementById('syncpill'); if (el) el.outerHTML = pill(); }

  // Nach jeder lokalen Änderung eines geteilten Schlüssels kurz warten, dann abgleichen
  let timer;
  const orig = store.set;
  store.set = (k, v) => {
    orig(k, v);
    if (SYNC_KEYS.includes(k) && auth()) { raw.set('dirty', 1); clearTimeout(timer); timer = setTimeout(sync, 700); }
  };
  function neuZeichnen() {
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
    if (document.querySelector('.sheet-bg')) return;
    const h = (location.hash || '#/').split('/')[1] || '';
    if (['', 'plan', 'liste'].includes(h)) { const y = scrollY; route(); scrollTo(0, y); }
  }
  // Regelmäßig nachsehen, solange die App offen ist
  setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - zuletzt > 12000) sync(); }, 4000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { sync(); live(); } else liveAus(); });
  addEventListener('online', () => { sync(); live(); });
  const uhr = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const abgeglichen = () => zuletzt || raw.get('zuletzt') || 0;

  /* ---- Anzeige ---- */
  function pill() {
    const a = auth();
    if (!a) return `<a id="syncpill" class="syncpill aus" href="#/sync">Nicht geteilt · anmelden</a>`;
    const z = abgeglichen(), t = { ok: 'Geteilt', offline: 'Offline · wird nachgeholt', fehler: 'Sync-Problem', aus: 'Geteilt' }[st] + (z && st !== 'fehler' ? ' · abgeglichen ' + uhr(z) : '');
    return `<a id="syncpill" class="syncpill ${st}" href="#/sync">● ${t}</a>`;
  }

  /* ---- Rezept-Eingang ---- */
  async function verkleinern(datei, max = 2000) {
    const bmp = await createImageBitmap(datei).catch(() => null);
    if (!bmp) return datei;
    const f = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * f); c.height = Math.round(bmp.height * f);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(res => c.toBlob(b => res(b || datei), 'image/jpeg', 0.85));
  }
  async function hochladen({ art = 'rezept', link = null, notiz = null, rezept_id = null, blobs = [] }) {
    const a = auth(), fotos = [];
    for (let i = 0; i < blobs.length; i++) {
      const pfad = `${a.uid}/${Date.now()}-${i}.jpg`;
      await api(`/storage/v1/object/eingang/${pfad}`, { method: 'POST', body: blobs[i], headers: { 'Content-Type': 'image/jpeg' } });
      fotos.push(pfad);
    }
    await api('/rest/v1/eingang', {
      method: 'POST', body: JSON.stringify({ art, link, notiz, rezept_id, fotos }),
      headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }
    });
  }

  /* ---- Warteschlange: ohne Netz gesendete Einträge (mit Fotos) in IndexedDB ---- */
  const db = () => new Promise((res, rej) => {
    const r = indexedDB.open('pfannomenal', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('warte', { keyPath: 't' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  async function idb(modus, fn) {
    const d = await db();
    return new Promise((res, rej) => { const tx = d.transaction('warte', modus), st = tx.objectStore('warte'), r = fn(st); tx.oncomplete = () => res(r?.result); tx.onerror = () => rej(tx.error); });
  }
  const wartend = () => idb('readonly', st => st.getAll()).catch(() => []);
  let schickt = false;
  async function warteschlange() {
    if (schickt || !auth() || !navigator.onLine) return;
    schickt = true;
    try {
      for (const e of await wartend()) {
        try { await hochladen(e); await idb('readwrite', st => st.delete(e.t)); window.dispatchEvent(new Event('pf-eingang')); }
        catch { break; }
      }
    } finally { schickt = false; }
  }
  // Fotos vorher verkleinern; klappt das Senden nicht, landet alles in der Warteschlange
  async function einreichen({ dateien = [], ...rest }) {
    const blobs = [];
    for (const d of dateien) blobs.push(await verkleinern(d));
    const e = { ...rest, blobs, t: Date.now() };
    try { if (!navigator.onLine) throw new Error('offline'); await hochladen(e); return 'gesendet'; }
    catch { await idb('readwrite', st => st.put(e)); return 'wartet'; }
  }
  const eingangListe = () => api('/rest/v1/eingang?select=id,erstellt,von,art,link,notiz,rezept_id,fotos,erledigt,ergebnis&order=erstellt.desc&limit=8');
  const stand = () => ({ ausstehend: !!raw.get('dirty'), abgeglichen: abgeglichen(), lauf: (meta._lauf || raw.get('meta')?._lauf)?.zeit || null, notizen: (meta._notizen || raw.get('meta')?._notizen) || {}, aenderungen: (meta._aenderungen || raw.get('meta')?._aenderungen) || [] });

  setTimeout(() => { sync(); live(); }, 500);
  return { roh, api, merge, verkleinern, auth, anmelden, abmelden, sync, pill, einreichen, eingangListe, wartend, stand };
})();

/* --- Seite „Teilen & Sync“ --- */
function vSync() {
  const a = SB.auth();
  view().innerHTML = `<div class="wrap">${brand}<h1>Teilen</h1>
    <div class="sub">Einkaufsliste und Wochenplan sind auf allen angemeldeten Geräten gleich. Neue Rezepte und Fotos landen im gemeinsamen Eingang.</div>
    ${a ? `<div class="item"><div><b>Angemeldet</b><small>${esc(a.email || '')}</small></div></div>
      <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"><button class="btn fill" id="sj">Jetzt abgleichen</button><button class="btn" id="so">Abmelden</button></div>
      <p class="hint" style="margin-top:14px">Ohne Netz merkt sich die App alles und gleicht es ab, sobald wieder Verbindung besteht.</p>`
    : `<form id="sf">
      <label class="field"><span>E-Mail</span><input id="se" type="email" autocomplete="username" required></label>
      <label class="field"><span>Passwort</span><input id="sp" type="password" autocomplete="current-password" required></label>
      <button class="btn red full">Anmelden</button></form>
      <p class="hint" style="margin-top:14px">Die Zugänge werden im Supabase-Projekt angelegt. Einmal anmelden genügt, die App bleibt angemeldet.</p>`}
  </div>`;
  if (a) {
    $('#sj').onclick = async () => { await SB.sync(); toast('Abgeglichen'); };
    $('#so').onclick = () => { if (!confirm('Abmelden? Liste und Plan bleiben auf diesem Gerät, werden aber nicht mehr geteilt.')) return; SB.abmelden(); vSync(); };
  } else $('#sf').onsubmit = async e => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Melde an…';
    try { await SB.anmelden($('#se').value.trim(), $('#sp').value); toast('Angemeldet, Liste und Plan sind jetzt geteilt'); location.hash = '#/liste'; }
    catch (err) { toast(/invalid/i.test(err.message) ? 'E-Mail oder Passwort falsch' : err.message); b.disabled = false; b.textContent = 'Anmelden'; }
  };
}
