/* Pfannomenal: Notizen
   Schnelle Notizen und Notizbücher (Abschnitte, Seiten). Jede Notiz gehört einer Person und ist privat,
   bis sie geteilt wird. Lokal in IndexedDB (offline nutzbar), Abgleich über die Tabelle „notizen“.
   Eine Notiz besteht aus Blöcken: {id, t: p|h|todo|ul|ol, h: HTML, ok} oder Einlagen (img, zeichnung, audio, datei, tabelle, notiz). */

/* Symbole: Lucide (ISC-Lizenz) */
Object.assign(P, {
  notizbuch: '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>',
  schloss: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  leute: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13"/>',
  todo: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>',
  ol: '<path d="M10 12h11"/><path d="M10 18h11"/><path d="M10 6h11"/><path d="M4 10h2"/><path d="M4 6h1v4"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
  ul: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
  fett: '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
  kursiv: '<line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/>',
  unter: '<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>',
  durch: '<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" x2="20" y1="12" y2="12"/>',
  schrift: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
  bild: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  klammer: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  mikro: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
  ton: '<path d="M2 10v3"/><path d="M6 6v11"/><path d="M10 3v18"/><path d="M14 8v7"/><path d="M18 5v13"/><path d="M22 10v3"/>',
  tabelle: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
  stift: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  foto: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  mehr: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
  pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  muell: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  ordner: '<path d="M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1"/><path d="M2 13h10"/><path d="m9 16 3-3-3-3"/>',
  marker: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
  radier: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  teilen: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
  haken: '<path d="M20 6 9 17l-5-5"/>',
  seite: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  ueber: '<path d="M6 12h12"/><path d="M6 20V4"/><path d="M18 20V4"/>',
  zurueckh: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  papier: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>'
});

/* ---------- Speicher & Abgleich ---------- */
const NZ = (() => {
  const alle = new Map();
  const uid = () => SB.auth()?.uid || null;
  const nid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
  const kid = () => Math.random().toString(36).slice(2, 9);
  const kopie = x => x == null ? x : JSON.parse(JSON.stringify(x));
  // Die Datenbank liefert Felder in anderer Reihenfolge zurück, deshalb sortiert vergleichen
  const geordnet = x => Array.isArray(x) ? x.map(geordnet) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, geordnet(x[k])])) : x ?? null;
  const gleich = (a, b) => a === b || JSON.stringify(geordnet(a)) === JSON.stringify(geordnet(b));
  /* IndexedDB */
  let dbp;
  const db = () => dbp ||= new Promise((ok, nein) => {
    const r = indexedDB.open('pf-notizen', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('notizen', { keyPath: 'id' }); r.result.createObjectStore('dateien', { keyPath: 'f' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error);
  });
  async function idb(lager, modus, fn) {
    const d = await db();
    return new Promise((ok, nein) => { const tx = d.transaction(lager, modus), r = fn(tx.objectStore(lager)); tx.oncomplete = () => ok(r?.result); tx.onerror = tx.onabort = () => nein(tx.error); });
  }
  const sichern = r => idb('notizen', 'readwrite', s => s.put(r)).catch(e => { console.warn('Notiz speichern:', e); toast('Speichern auf dem Gerät klappt gerade nicht'); });
  const vergessen = id => { alle.delete(id); return idb('notizen', 'readwrite', s => s.delete(id)).catch(() => { }); };
  const bereit = idb('notizen', 'readonly', s => s.getAll()).then(l => (l || []).forEach(r => alle.set(r.id, r))).catch(e => console.warn('Notizen laden:', e));
  const mein = r => r.uid === uid() || r.uid == null;
  const liste = () => [...alle.values()].filter(mein);
  const get = id => { const r = alle.get(id); return r && mein(r) ? r : null; };
  const eigene = r => !r.besitzer || r.besitzer === uid();
  const melde = ids => window.dispatchEvent(new CustomEvent('pf-notizen', { detail: ids }));

  let timer;
  const bald = (ms = 500) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
  // erst = angelegt am: Neue Notizen liegen auf der Übersicht ganz oben
  function neu(typ, daten, geteilt = false, id = null) {
    if (typ === 'notiz' || typ === 'buch') daten = { ...daten, erst: Date.now() };
    const r = { id: id || nid(), typ, besitzer: uid(), uid: uid(), geteilt, geloescht: false, daten, rev: 0, basis: null, neu: true, dirty: true, v: 1, t: Date.now() };
    alle.set(r.id, r); sichern(r); bald(1200); return r;
  }
  function aendern(id, fn, ms) {
    const r = alle.get(id); if (!r) return;
    const stand = () => JSON.stringify(geordnet([r.daten, r.geteilt, r.geloescht])), vorher = stand(); fn(r.daten, r); // Feldreihenfolge zählt nicht, der Server sortiert um
    if (stand() === vorher) return;
    r.dirty = true; r.v = (r.v || 0) + 1; r.t = Date.now(); sichern(r); bald(ms);
  }

  /* Zusammenführen: Felder einzeln, Blöcke nach ihrer Kennung */
  function mergeBlock(b, l, r) {
    if (gleich(l, b)) return r; if (gleich(r, b)) return l;
    const o = {}; new Set([...Object.keys(r), ...Object.keys(l)]).forEach(k => {
      const v = k === 's' ? SB.merge(b?.[k], l[k], r[k]) : gleich(l[k], b?.[k]) ? r[k] : l[k]; if (v !== undefined) o[k] = v; });
    return o;
  }
  function mergeBloecke(b, l, r) {
    if (gleich(l, b)) return r; if (gleich(r, b)) return l;
    const M = a => new Map((a || []).map(x => [x.id, x])), B = M(b), L = M(l), Rr = M(r), out = [];
    (r || []).forEach(x => { if (L.has(x.id)) out.push(mergeBlock(B.get(x.id), L.get(x.id), x)); else if (!B.has(x.id) || !gleich(B.get(x.id), x)) out.push(x); });
    (l || []).forEach((x, i) => {
      if (Rr.has(x.id) || B.has(x.id) && gleich(B.get(x.id), x)) return;
      let j = -1; for (let k = i - 1; k >= 0 && j < 0; k--) j = out.findIndex(y => y.id === l[k].id);
      out.splice(j + 1, 0, x);
    });
    return out;
  }
  function mergeDaten(b, l, r) {
    b ||= {}; const o = {};
    new Set([...Object.keys(l), ...Object.keys(r)]).forEach(k => {
      const v = k === 'bloecke' || k === 'abschnitte' ? mergeBloecke(b[k], l[k], r[k]) : gleich(l[k], b[k]) ? r[k] : l[k]; if (v !== undefined && v !== null) o[k] = v; });
    return o;
  }

  let laeuft = null, nochmal = false;
  async function sync() {
    clearTimeout(timer);
    if (!uid() || !navigator.onLine) return;
    if (laeuft) { nochmal = true; return laeuft; }
    laeuft = lauf().catch(e => { console.warn('Notizen-Abgleich:', e.message); bald(15000); });
    await laeuft; laeuft = null;
    if (nochmal) { nochmal = false; return sync(); }
  }
  async function lauf() {
    await bereit; const ich = uid(), geaendert = [];
    // Vor der Anmeldung geschriebene Notizen gehören ab jetzt zu diesem Zugang
    alle.forEach(r => { if (r.uid == null) { r.uid = r.besitzer = ich; r.dirty = true; sichern(r); } });
    const kopf = await SB.api('/rest/v1/notizen?select=id,rev&limit=5000'); if (!Array.isArray(kopf)) return;
    const da = new Set(kopf.map(k => k.id)), holen = kopf.filter(k => { const r = alle.get(k.id); return !r || r.uid !== ich || r.rev !== k.rev; }).map(k => k.id);
    for (let i = 0; i < holen.length; i += 40) {
      const zeilen = await SB.api(`/rest/v1/notizen?select=id,typ,besitzer,geteilt,geloescht,daten,rev,geaendert&id=in.(${holen.slice(i, i + 40).join(',')})`);
      (zeilen || []).forEach(z => { einspielen(z, ich); geaendert.push(z.id); });
    }
    // Nicht mehr sichtbar: anderswo endgültig gelöscht oder nicht mehr geteilt
    for (const r of [...alle.values()]) if (r.uid === ich && !r.neu && !da.has(r.id)) { await vergessen(r.id); geaendert.push(r.id); }
    if (geaendert.length) melde(geaendert);
    const offen = [...alle.values()].filter(r => r.uid === ich && r.dirty).sort((a, b) => (b.typ === 'buch') - (a.typ === 'buch'));
    for (const r of offen) {
      const v = r.v, stand = kopie({ daten: r.daten, geteilt: r.geteilt, geloescht: r.geloescht });
      const kopfz = { 'Content-Type': 'application/json', Prefer: 'return=representation' }, sel = 'select=id,typ,besitzer,geteilt,geloescht,rev,geaendert';
      let z;
      if (r.neu) {
        try { z = await SB.api('/rest/v1/notizen?' + sel, { method: 'POST', headers: kopfz, body: JSON.stringify({ id: r.id, typ: r.typ, ...stand }) }); }
        catch (e) { if (!/Server 409/.test(e.message)) throw e; r.neu = false; r.rev = 0; r.basis = null; nochmal = true; continue; }  // Antwort ging verloren, liegt schon online
      } else z = await SB.api(`/rest/v1/notizen?id=eq.${r.id}&rev=eq.${r.rev}&${sel}`, { method: 'PATCH', headers: kopfz, body: JSON.stringify(stand) });
      if (!z?.length) { nochmal = true; continue; }  // inzwischen anderswo geändert: neu holen und zusammenführen
      Object.assign(r, { neu: false, rev: z[0].rev, besitzer: z[0].besitzer, geaendert: z[0].geaendert, basis: stand });
      if (r.v === v) r.dirty = false; else nochmal = true;
      if (alle.has(r.id)) await sichern(r);
    }
    await dateienHoch(ich);
    window.PfApp?.notizenGeaendert?.();
  }
  function einspielen(z, ich) {
    let r = alle.get(z.id);
    const online = { daten: z.daten, geteilt: z.geteilt, geloescht: z.geloescht };
    if (!r || r.uid !== ich) r = { id: z.id, typ: z.typ, uid: ich, v: 1 };
    if (r.dirty) {
      const b = r.basis || {};
      r.daten = mergeDaten(b.daten, r.daten, z.daten);
      if (gleich(r.geteilt, b.geteilt)) r.geteilt = z.geteilt; if (gleich(r.geloescht, b.geloescht)) r.geloescht = z.geloescht;
    } else { Object.assign(r, kopie(online)); r.t = Date.parse(z.geaendert); }
    Object.assign(r, { besitzer: z.besitzer, rev: z.rev, geaendert: z.geaendert, basis: online, neu: false });
    alle.set(r.id, r); sichern(r);
  }

  /* Dateien: erst lokal, dann hochladen; fremde beim ersten Ansehen holen und behalten */
  async function dateiNeu(notiz, blob, endung) {
    const f = nid() + (endung ? '.' + endung.replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase() : '');
    await idb('dateien', 'readwrite', s => s.put({ f, notiz, blob, hoch: false })); return f;
  }
  async function dateienHoch(ich) {
    const l = (await idb('dateien', 'readonly', s => s.getAll()).catch(() => []) || []).filter(d => !d.hoch);
    for (const d of l) {
      const r = alle.get(d.notiz); if (!r || r.neu || r.uid !== ich) continue;
      const a = await SB.roh(`/storage/v1/object/notizen/${d.notiz}/${d.f}`, { method: 'POST', body: d.blob, headers: { 'Content-Type': d.blob.type || 'application/octet-stream' } });
      if (a.ok || a.status === 409 || /Duplicate|already exists/i.test(await a.text())) await idb('dateien', 'readwrite', s => s.put({ ...d, hoch: true }));
      else console.warn('Datei hochladen:', a.status);
    }
  }
  const adressen = new Map();
  async function datei(notiz, f) {
    const d = await idb('dateien', 'readonly', s => s.get(f)).catch(() => null); if (d) return d.blob;
    const a = await SB.roh(`/storage/v1/object/authenticated/notizen/${notiz}/${f}`); if (!a.ok) throw new Error('Datei ' + a.status);
    const blob = await a.blob(); idb('dateien', 'readwrite', s => s.put({ f, notiz, blob, hoch: true })).catch(() => { }); return blob;
  }
  async function adresse(notiz, f) { if (!adressen.has(f)) adressen.set(f, URL.createObjectURL(await datei(notiz, f))); return adressen.get(f); }

  async function endgueltig(id) {
    const r = alle.get(id); if (!r) return;
    if (!r.neu) {
      if (!navigator.onLine || !uid()) throw new Error('Dafür brauchst du Internet');
      const l = await SB.api('/storage/v1/object/list/notizen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix: id, limit: 1000 }) }).catch(() => []);
      if (l?.length) await SB.api('/storage/v1/object/notizen', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: l.map(x => `${id}/${x.name}`) }) });
      await SB.api('/rest/v1/notizen?id=eq.' + id, { method: 'DELETE' });
    }
    const ds = (await idb('dateien', 'readonly', s => s.getAll()).catch(() => []) || []).filter(d => d.notiz === id);
    for (const d of ds) await idb('dateien', 'readwrite', s => s.delete(d.f));
    await vergessen(id);
  }
  window.addEventListener('pf-sync', () => sync());
  addEventListener('online', () => sync());
  const offen = () => [...alle.values()].some(r => mein(r) && r.dirty);
  return { bereit, liste, get, neu, aendern, sync, eigene, uid, kid, kopie, gleich, dateiNeu, datei, adresse, endgueltig, vergessen, offen, mergeDaten };
})();
