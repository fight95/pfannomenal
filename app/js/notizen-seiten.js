/* Pfannomenal: Notizen, Teil 2: Aussehen, Übersicht, Notizbücher, Papierkorb */

/* ---------- Aussehen: Papier, Farbe, Schrift ---------- */
const N_MUSTER = [['leer', 'Leer'], ['liniert', 'Liniert'], ['kariert', 'Kariert'], ['punkte', 'Punkte']];
const N_FARBE = [['washi', 'Washi'], ['weiss', 'Weiß'], ['nacht', 'Nacht'], ['schwarz', 'Schwarz'], ['salbei', 'Salbei'], ['sakura', 'Sakura'], ['himmel', 'Himmel'], ['ocker', 'Ocker']];
const N_SCHRIFT = { modern: ['Modern', '"Zen Kaku Gothic New",sans-serif'], elegant: ['Elegant', '"Shippori Mincho",Georgia,serif'], hand: ['Handschrift', 'Caveat,cursive', 1.2], block: ['Druckschrift', '"Patrick Hand",cursive', 1.06], maschine: ['Maschine', '"Courier Prime",monospace'] };
const N_STIFT = ['#1F3550', '#C8432B', '#3E7B5A', '#2E6FB8', '#B9822B', '#745399', '#FFFFFF', '#111111'];
const N_MARKER = ['#F6DE7A', '#F3B7B0', '#B9DDB8', '#B5D3EE'];
const N_EINBAND = [['gruen', '#40522F'], ['blau', '#23415F'], ['ocker', '#A8772E'], ['violett', '#6E6390'], ['kohle', '#3B3B3D']];
const nStil = d => ({ muster: N_MUSTER.some(m => m[0] === d.muster) ? d.muster : 'leer', farbe: N_FARBE.some(m => m[0] === d.farbe) ? d.farbe : 'washi', schrift: N_SCHRIFT[d.schrift] ? d.schrift : 'modern', groesse: Math.min(34, Math.max(12, +d.groesse || 17)) });
const nKlassen = d => { const s = nStil(d); return `pm-${s.muster} pf-${s.farbe}`; };
// Zeilenhöhe und Linien passend zur Schrift: Die Linie sitzt knapp unter der Grundlinie des Textes
let nCtx;
function nZeile(d, klein) {
  const s = nStil(d), [, fam, f = 1] = N_SCHRIFT[s.schrift], fs = Math.round((klein ? 14 : s.groesse) * f), lh = klein ? 23 : Math.round(s.groesse * 1.75);
  nCtx ||= document.createElement('canvas').getContext('2d'); nCtx.font = `${fs}px ${fam}`;
  const m = nCtx.measureText('Hg'), a = m.fontBoundingBoxAscent ?? fs * .9, b = m.fontBoundingBoxDescent ?? fs * .3;
  const grund = (lh - (a + b)) / 2 + a;
  return `--nf:${fam.replace(/"/g, "'")};--nfs:${fs}px;--lh:${lh}px;--lo:${Math.round(grund + Math.max(3, fs * .17)) - lh}px`;
}

/* ---------- Inhalt sicher machen: nur erlaubte Formatierung ---------- */
function nSauber(html) {
  const t = document.createElement('template'); t.innerHTML = String(html ?? '');
  const FARB = /^(#[0-9a-f]{3,8}|rgba?\([\d., %]+\)|transparent)$/i;
  const rein = (von, nach) => von.childNodes.forEach(n => {
    if (n.nodeType === 3) { nach.append(n.data.replace(/\u200b/g, '')); return; }
    if (n.nodeType !== 1) return;
    const N = n.nodeName.toUpperCase();
    if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'TEMPLATE', 'SVG', 'MATH'].includes(N)) return;
    if (N === 'BR') { nach.append(document.createElement('br')); return; }
    let el = null;
    if (['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL'].includes(N)) el = document.createElement({ STRONG: 'b', EM: 'i', STRIKE: 's', DEL: 's' }[N] || N);
    else if (N === 'FONT') {
      el = document.createElement('font');
      const c = n.getAttribute('color'), z = n.getAttribute('size'), f = n.getAttribute('face');
      if (c && FARB.test(c)) el.setAttribute('color', c);
      if (/^[1-7]$/.test(z || '')) el.setAttribute('size', z);
      const g = f && Object.values(N_SCHRIFT).find(v => v[1].replace(/["']/g, '').split(',')[0] === f.replace(/["']/g, '').split(',')[0].trim());
      if (g) el.setAttribute('face', g[1].split(',')[0].replace(/"/g, ''));
    } else if (N === 'A') { const u = n.getAttribute('href') || ''; if (/^(https?:|mailto:|tel:)/i.test(u)) { el = document.createElement('a'); el.setAttribute('href', u); el.rel = 'noopener'; el.target = '_blank'; } }
    const bg = n.style?.backgroundColor, c = n.style?.color, bgOk = bg && FARB.test(bg), cOk = c && FARB.test(c);
    if (!el && (bgOk || cOk)) el = document.createElement('span');
    if (el && bgOk) el.style.backgroundColor = bg;
    if (el && cOk) el.style.color = c;
    if (el) { rein(n, el); nach.append(el); } else rein(n, nach);
  });
  const aus = document.createElement('div'); rein(t.content, aus);
  return aus.innerHTML.replace(/(<br>)+$/, '');
}
const nText = h => { const t = document.createElement('template'); t.innerHTML = String(h ?? '').replace(/<br\s*\/?>/gi, ' '); return t.content.textContent; };
const T_ZEILE = ['p', 'h', 'todo', 'ul', 'ol'];
const nTitel = r => (r.daten.titel || '').trim() || (r.daten.bloecke || []).map(b => T_ZEILE.includes(b.t) ? nText(b.h).trim() : '').find(Boolean) || { img: 'Foto', zeichnung: 'Zeichnung', audio: 'Aufnahme', datei: 'Datei', tabelle: 'Tabelle' }[(r.daten.bloecke || []).find(b => !T_ZEILE.includes(b.t))?.t] || 'Ohne Titel';
const nLeer = r => !(r.daten.titel || '').trim() && !(r.daten.bloecke || []).some(b => !T_ZEILE.includes(b.t) || nText(b.h).trim());
const nWann = t => {
  const d = new Date(t || Date.now()), h = new Date(), g = new Date(h - 864e5);
  return d.toDateString() === h.toDateString() ? 'Heute ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : d.toDateString() === g.toDateString() ? 'Gestern'
    : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', ...(d.getFullYear() !== h.getFullYear() ? { year: 'numeric' } : {}) });
};
const nGroesse = n => n > 1048576 ? nf((n / 1048576).toFixed(1)) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const nNr = x => Number.isFinite(+x) ? Math.round(+x) : 0;
// Zeichnung aus den gespeicherten Strichen des Nutzers: Koordinaten auf einer 1000 breiten Fläche
function nStriche(b) {
  const farbe = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#1F3550', h = Math.min(4000, Math.max(100, nNr(b.hoch) || 700));
  const weg = p0 => {
    const p = p0.map(nNr); if (p.length < 4) return `M${p[0] || 0} ${p[1] || 0}h.1`;
    let d = `M${p[0]} ${p[1]}`; for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
    return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
  };
  return `<svg viewBox="0 0 1000 ${h}" fill="none" stroke-linecap="round" stroke-linejoin="round">${(b.s || []).map(s => `<path d="${weg(s.p || [0, 0])}" stroke="${farbe(s.c)}" stroke-width="${Math.min(80, Math.max(1, nNr(s.w)))}"${s.m ? ' opacity=".4"' : ''}/>`).join('')}</svg>`;
}
function nBilder(el) {
  el.querySelectorAll('img[data-f]').forEach(i => {
    const { f, n } = i.dataset; i.removeAttribute('data-f');
    NZ.adresse(n, f).then(u => { i.src = u; }).catch(() => { i.alt = 'Bild ist noch nicht geladen'; i.classList.add('fehlt'); });
  });
}

/* ---------- Übersicht ---------- */
const nGeteilt = r => r.geteilt ? `<span class="ngt">${ic('leute', 14)}${NZ.eigene(r) ? 'Geteilt' : 'Mit dir geteilt'}</span>` : `<span class="ngp" title="Nur für dich">${ic('schloss', 13)}</span>`;
function nKarte(r) {
  const d = r.daten, bl = (d.bloecke || []).filter(b => !T_ZEILE.includes(b.t) || nText(b.h).trim()), titel = (d.titel || '').trim();
  let nr = 0;
  const zeile = b => {
    if (b.t !== 'ol') nr = 0;
    if (b.t === 'img') return `<img data-f="${esc(b.f)}" data-n="${r.id}" alt="">`;
    if (b.t === 'zeichnung') return `<div class="kz">${nStriche(b)}</div>`;
    if (b.t === 'audio') return `<div class="ke">${ic('ton', 14)} Aufnahme</div>`;
    if (b.t === 'datei') return `<div class="ke">${ic('klammer', 14)} ${esc(b.name)}</div>`;
    if (b.t === 'tabelle') return `<div class="ke">${ic('tabelle', 14)} ${esc((b.z?.[0] || []).filter(Boolean).join(', ') || 'Tabelle')}</div>`;
    if (b.t === 'notiz') { const z = NZ.get(b.n); return `<div class="ke">${ic('seite', 14)} ${esc(z ? nTitel(z) : 'Notiz')}</div>`; }
    const m = b.t === 'todo' ? '<i></i>' : b.t === 'ul' ? '<u>•</u>' : b.t === 'ol' ? `<u>${++nr}.</u>` : '';
    return `<div class="kl ${T_ZEILE.includes(b.t) ? b.t : 'p'}${b.ok ? ' ok' : ''}">${m}<span>${esc(nText(b.h))}</span></div>`;
  };
  const zeigen = [...bl.filter(b => !b.ok), ...bl.filter(b => b.ok)], buch = d.buch && NZ.get(d.buch);
  return `<a class="nk ${nKlassen(d)}" href="#/notiz/${r.id}" data-id="${r.id}" style="${esc(nZeile(d, true))}">
    <div class="nkk">${titel ? `<b>${esc(titel)}</b>` : ''}<span class="nks">${d.pin ? ic('pin', 13) : ''}${nGeteilt(r)}</span></div>
    <div class="nki">${zeigen.slice(0, 8).map(zeile).join('')}${zeigen.length > 8 ? `<div class="kl m">+ ${zeigen.length - 8} weitere</div>` : ''}${!bl.length && !titel ? '<div class="kl m">Leere Notiz</div>' : ''}</div>
    ${buch ? `<small class="nkb">${ic('notizbuch', 12)} ${esc(buch.daten.titel)}</small>` : ''}</a>`;
}
let nSuche = '', nNeuZeichnen = null;
const nSort = l => l.sort((a, b) => !!b.daten.pin - !!a.daten.pin || (b.t || 0) - (a.t || 0));
const nAlle = () => NZ.liste().filter(r => r.typ === 'notiz' && !r.geloescht);
const nBuecher = () => NZ.liste().filter(r => r.typ === 'buch' && !r.geloescht).sort((a, b) => (a.daten.titel || '').localeCompare(b.daten.titel || '', 'de'));
const nInhalt = r => (nTitel(r) + ' ' + (r.daten.bloecke || []).map(b => (b.h ? nText(b.h) : '') + ' ' + (b.name || '') + ' ' + (b.z || []).flat().join(' ')).join(' ')).toLowerCase();
// Zwei Spalten: jede Karte kommt in die gerade kürzere
function nRaster(l) {
  const sp = [[], []], h = [0, 0];
  l.forEach(r => {
    const b = r.daten.bloecke || [], g = 3 + Math.min(9, b.length) + b.slice(0, 8).reduce((s, x) => s + (x.t === 'img' ? 5 : x.t === 'zeichnung' ? 4 : Math.floor(nText(x.h).length / 22)), 0);
    const i = h[0] <= h[1] ? 0 : 1; sp[i].push(nKarte(r)); h[i] += g;
  });
  return `<div class="nraster"><div>${sp[0].join('')}</div><div>${sp[1].join('')}</div></div>`;
}
function vNotizen(tab = 'karten') {
  const buecher = tab === 'buecher';
  view().innerHTML = `<div class="wrap notizen"><div class="nkopf"><h1>Notizen</h1><span class="stamp">記</span><button class="nmehr" id="nMehr" aria-label="Mehr">${ic('mehr', 20)}</button></div>
    <label class="nsuch">${ic('search', 17)}<input id="nq" type="search" placeholder="Notizen suchen …" autocomplete="off" value="${esc(nSuche)}"></label>
    <div class="ntab"><a class="${buecher ? '' : 'on'}" href="#/notizen">Schnelle Notizen</a><a class="${buecher ? 'on' : ''}" href="#/notizen/buecher">Notizbücher</a></div>
    ${SB.auth() ? '' : '<a class="nhinw" href="#/sync">Deine Notizen liegen nur auf diesem Gerät. Zum Sichern und Teilen anmelden ›</a>'}
    <div id="nl"></div></div><button class="nplus" id="nPlus" aria-label="Neue Notiz">${ic('plus', 26)}</button>`;
  view().querySelectorAll('.ntab a').forEach(a => a.onclick = e => {
    e.preventDefault(); if (a.classList.contains('on')) return;
    history.replaceState(history.state, '', a.getAttribute('href')); vNotizen(buecher ? 'karten' : 'buecher');
  });
  const zeig = () => {
    const q = nSuche.trim().toLowerCase(), el = $('#nl'); if (!el) return;
    if (q) {
      const tr = nSort(nAlle().filter(r => q.split(/\s+/).every(w => nInhalt(r).includes(w))));
      el.innerHTML = tr.length ? nRaster(tr) : '<div class="empty">Nichts gefunden.</div>';
    } else if (buecher) {
      const l = nBuecher();
      el.innerHTML = l.map(b => {
        const n = nAlle().filter(r => r.daten.buch === b.id).length, e = N_EINBAND.find(x => x[0] === b.daten.farbe) || N_EINBAND[1];
        return `<a class="nbuch" href="#/buch/${b.id}" style="background-color:${e[1]};background-image:url(bilder/notizbuch/${e[0]}.jpg)"><b>${esc(b.daten.titel || 'Notizbuch')}</b><small>${n} ${n === 1 ? 'Seite' : 'Seiten'}</small>${b.geteilt ? `<span>${ic('leute', 14)} ${NZ.eigene(b) ? 'Geteilt' : 'Mit dir geteilt'}</span>` : ''}</a>`;
      }).join('') + (l.length ? '' : '<div class="empty">Noch kein Notizbuch. Ein Buch hat Abschnitte, und jeder Abschnitt hat seine Seiten.</div>') + `<button class="btn full" id="nbNeu">${ic('plus')} Neues Notizbuch</button>`;
      $('#nbNeu').onclick = () => nBuchForm();
    } else {
      // Seiten aus Notizbüchern bleiben in ihrem Buch; angeheftete zeigen sich auch hier
      const l = nSort(nAlle().filter(r => !r.daten.buch || !NZ.get(r.daten.buch) || r.daten.pin)), pin = l.filter(r => r.daten.pin), rest = l.filter(r => !r.daten.pin);
      el.innerHTML = l.length ? (pin.length ? `<div class="lbl">Angeheftet</div>${nRaster(pin)}${rest.length ? '<div class="lbl">Weitere</div>' : ''}` : '') + nRaster(rest)
        : '<div class="empty">Noch keine Notizen. Mit dem Plus unten rechts geht es los.</div>';
    }
    nBilder(el);
    el.querySelectorAll('.nk').forEach(k => nHalten(k, () => nMenue(k.dataset.id, zeig)));
    el.querySelectorAll('.nbuch').forEach(k => nHalten(k, () => nBuchMenue(k.getAttribute('href').split('/')[2])));
  };
  $('#nq').oninput = e => { nSuche = e.target.value; zeig(); };
  $('#nPlus').onclick = () => nNeuWahl();
  $('#nMehr').onclick = () => {
    const weg = NZ.liste().filter(r => r.geloescht && NZ.eigene(r));
    sheet(`<div class="grip"></div><h3>Notizen</h3><button class="opt" data-a="weg">${ic('muell')} Papierkorb<small class="r">${weg.length}</small></button><button class="opt" data-a="sync">${ic('zurueckh')} Jetzt abgleichen</button>${window.PfApp ? `<button class="opt" data-a="widget">${ic('grid')} Widget und Sofort-Abgleich</button>` : ''}`, async (e, zu) => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; zu();
      if (a === 'weg') nPapierkorb();
      else if (a === 'widget') PfApp.einstellungen();
      else if (!SB.auth()) location.hash = '#/sync';
      else { await SB.sync(); await NZ.sync(); toast(NZ.offen() ? 'Noch nicht alles übertragen' : 'Abgeglichen'); }
    });
  };
  nNeuZeichnen = zeig; NZ.bereit.then(zeig);
}
// Lange drücken öffnet das Menü einer Karte
function nHalten(el, fn) {
  let t, x, y; const aus = () => clearTimeout(t);
  el.addEventListener('pointerdown', e => { x = e.clientX; y = e.clientY; t = setTimeout(() => { el._lang = Date.now(); navigator.vibrate?.(12); fn(); }, 520); });
  el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 9) aus(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, aus));
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('click', e => { if (Date.now() - (el._lang || 0) < 900) { e.preventDefault(); e.stopPropagation(); } }, true);
}

/* ---------- Neue Notiz, Menü, Teilen, Verschieben ---------- */
const nBlock = (t = 'p', mehr) => ({ id: NZ.kid(), t, ...(T_ZEILE.includes(t) ? { h: '' } : {}), ...mehr });
// Das Aussehen der zuletzt eingestellten Notiz wird übernommen
function nNeu(art = 'p', wo = {}) {
  const buch = wo.buch && NZ.get(wo.buch);
  return NZ.neu('notiz', { titel: '', bloecke: [nBlock(T_ZEILE.includes(art) ? art : 'p')], ...store.get('notizStil', {}), ...wo }, !!buch?.geteilt);
}
function nNeuWahl(wo = {}) {
  sheet(`<div class="grip"></div><h3>Neue ${wo.buch ? 'Seite' : 'Notiz'}</h3><div class="ngross"><button data-a="p">${ic('schrift', 24)}Text</button><button data-a="todo">${ic('todo', 24)}To-do</button><button data-a="ul">${ic('ul', 24)}Liste</button><button data-a="zeichnung">${ic('stift', 24)}Zeichnen</button><button data-a="foto">${ic('foto', 24)}Foto</button><button data-a="diktat">${ic('mikro', 24)}Sprache</button></div>
    ${wo.buch ? '' : `<button class="opt" data-a="buch">${ic('notizbuch')} Neues Notizbuch</button>`}`, (e, zu) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; zu();
    if (a === 'buch') return nBuchForm();
    const r = nNeu(a, wo); NE.start = a; location.hash = '#/notiz/' + r.id;
  });
}
const nAlsText = r => r.typ === 'buch' ? nAlle().filter(s => s.daten.buch === r.id).map(nAlsText).join('\n\n')
  : [r.daten.titel, ...(r.daten.bloecke || []).map(b => b.t === 'tabelle' ? (b.z || []).map(z => z.join(' | ')).join('\n') : T_ZEILE.includes(b.t) ? ({ todo: b.ok ? '☑ ' : '☐ ', ul: '• ', ol: '• ' }[b.t] || '') + nText(b.h) : '')].filter(Boolean).join('\n');
function nTeilen(id, fertig) {
  const r = NZ.get(id); if (!r) return;
  const buch = r.typ === 'buch', an = r.geteilt, darf = NZ.eigene(r), name = buch ? r.daten.titel : nTitel(r);
  sheet(`<div class="grip"></div><h3>${esc(name)}</h3><p class="hint">${!darf ? 'Diese Notiz wurde mit dir geteilt. Ihr könnt beide lesen und schreiben.' : an ? 'Gerade geteilt: Ihr könnt beide lesen und schreiben.' : `Gerade privat: Nur du siehst ${buch ? 'dieses Buch' : 'diese Notiz'}. Geteilt könnt ihr beide lesen und schreiben.`}</p>
    ${darf ? `<button class="btn full ${an ? '' : 'red'}" data-a="um">${ic(an ? 'schloss' : 'leute')} ${an ? 'Wieder privat machen' : 'Mit der anderen Person teilen'}</button>` : ''}${window.PfApp || navigator.share ? `<button class="opt" data-a="text">${ic('teilen')} Als Text verschicken</button>` : ''}`, (e, zu) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; zu();
    if (a === 'text') { const t = nAlsText(r); if (window.PfApp) PfApp.teilen(name, t); else navigator.share({ title: name, text: t }).catch(() => { }); return; }
    if (!SB.auth()) { toast('Zum Teilen erst anmelden'); location.hash = '#/sync'; return; }
    NZ.aendern(id, (d, x) => { x.geteilt = !an; }, 50);
    if (buch) nAlle().filter(s => s.daten.buch === id && NZ.eigene(s)).forEach(s => NZ.aendern(s.id, (d, x) => { x.geteilt = !an; }, 50));
    toast(an ? 'Jetzt nur noch für dich' : 'Geteilt'); fertig?.();
  });
}
function nLoeschen(id, fertig) {
  const r = NZ.get(id); if (!r) return;
  NZ.aendern(id, (d, x) => { x.geloescht = true; }); fertig?.();
  meldung(`${nTitel(r)}: im Papierkorb`, '', [['Rückgängig', () => { NZ.aendern(id, (d, x) => { x.geloescht = false; }); nNeuZeichnen?.(); }]]);
}
function nMenue(id, fertig, offen) {
  const r = NZ.get(id); if (!r) return;
  sheet(`<div class="grip"></div><h3>${esc(nTitel(r))}</h3>
    <button class="opt" data-a="pin">${ic('pin')} ${r.daten.pin ? 'Nicht mehr anheften' : 'Oben anheften'}</button>
    <button class="opt" data-a="teilen">${ic(r.geteilt ? 'leute' : 'schloss')} ${r.geteilt ? 'Geteilt' : 'Teilen'}</button>
    <button class="opt" data-a="ort">${ic('ordner')} ${r.daten.buch && NZ.get(r.daten.buch) ? 'Verschieben' : 'In ein Notizbuch legen'}</button>
    <button class="opt" data-a="kopie">${ic('copy')} Kopie anlegen</button>
    ${offen ? `<button class="opt" data-a="stil">${ic('papier')} Papier &amp; Schrift</button><button class="opt" data-a="erl">${ic('haken')} Erledigte entfernen</button>` : ''}
    ${NZ.eigene(r) ? `<button class="opt rot" data-a="weg">${ic('muell')} Löschen</button>` : ''}`, (e, zu) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; zu();
    if (a === 'pin') { NZ.aendern(id, d => { if (d.pin) delete d.pin; else d.pin = true; }); fertig?.(); }
    if (a === 'teilen') nTeilen(id, fertig);
    if (a === 'ort') nOrt(id, fertig);
    if (a === 'stil') NE.stil();
    if (a === 'erl') NE.erledigteWeg();
    if (a === 'kopie') nKopie(r).then(() => { toast('Kopie angelegt'); fertig?.(); }).catch(() => toast('Die Dateien der Notiz sind noch nicht geladen'));
    if (a === 'weg') nLoeschen(id, () => { if (offen) history.back(); else fertig?.(); });
  });
}
async function nKopie(r) {
  const d = NZ.kopie(r.daten), dateien = []; d.titel = nTitel(r) + ' (Kopie)'; delete d.pin;
  for (const b of d.bloecke || []) { b.id = NZ.kid(); if (b.f) dateien.push([b, await NZ.datei(r.id, b.f)]); }
  if (d.buch && !NZ.eigene(r)) { delete d.buch; delete d.abschnitt; }
  const n = NZ.neu('notiz', { ...d, bloecke: d.bloecke.filter(b => !b.f) }, false);
  for (const [b, blob] of dateien) b.f = await NZ.dateiNeu(n.id, blob, b.f.split('.')[1]);
  if (dateien.length) NZ.aendern(n.id, x => { x.bloecke = d.bloecke; });
  return n;
}
function nOrt(id, fertig) {
  const r = NZ.get(id), l = nBuecher();
  sheet(`<div class="grip"></div><h3>Wohin?</h3><button class="opt" data-b="">${ic('seite')} Schnelle Notizen (ohne Buch)</button>${l.map(b => `<div class="north"><b>${esc(b.daten.titel)}</b>${(b.daten.abschnitte || []).map(a => `<button class="opt${r.daten.buch === b.id && r.daten.abschnitt === a.id ? ' on' : ''}" data-b="${b.id}" data-s="${esc(a.id)}"><i style="background:${nAbFarbe(a)}"></i>${esc(a.titel)}</button>`).join('')}</div>`).join('')}<button class="opt" data-neu="1">${ic('plus')} Neues Notizbuch</button>`, (e, zu) => {
    if (e.target.closest('[data-neu]')) { zu(); nBuchForm(null, b => { nHin(id, b.id, b.daten.abschnitte[0].id); fertig?.(); }); return; }
    const o = e.target.closest('[data-b]'); if (!o) return; zu(); nHin(id, o.dataset.b, o.dataset.s); fertig?.();
  });
}
function nHin(id, buch, abschnitt) {
  const b = buch && NZ.get(buch), r = NZ.get(id), teil = b?.geteilt && !r.geteilt && NZ.eigene(r);
  if (teil && !confirm(`„${b.daten.titel}“ ist geteilt. Dann sieht die andere Person diese Notiz auch. Trotzdem hineinlegen?`)) return;
  NZ.aendern(id, (d, x) => { if (b) { d.buch = buch; d.abschnitt = abschnitt; } else { delete d.buch; delete d.abschnitt; } if (teil) x.geteilt = true; });
  toast(b ? `Liegt jetzt in „${b.daten.titel}“` : 'Liegt jetzt bei den schnellen Notizen');
}
function nPapierkorb() {
  const l = () => NZ.liste().filter(r => r.geloescht && NZ.eigene(r)).sort((a, b) => b.t - a.t);
  const html = () => `<div class="grip"></div><h3>Papierkorb</h3>${l().map(r => `<div class="npk"><span><b>${esc(r.typ === 'buch' ? 'Buch: ' + r.daten.titel : nTitel(r))}</b><small>${nWann(r.t)}</small></span><button data-z="${r.id}">Zurückholen</button><button class="rot" data-w="${r.id}" aria-label="Endgültig löschen">${ic('muell', 17)}</button></div>`).join('') || '<div class="empty">Der Papierkorb ist leer.</div>'}`;
  const bg = sheet(html(), async e => {
    const z = e.target.closest('[data-z]')?.dataset.z, w = e.target.closest('[data-w]')?.dataset.w; if (!z && !w) return;
    if (z) { NZ.aendern(z, (d, r) => { r.geloescht = false; }); toast('Wieder da'); }
    if (w) {
      const r = NZ.get(w); if (!r || !confirm(`„${r.typ === 'buch' ? r.daten.titel : nTitel(r)}“ endgültig löschen? Das lässt sich nicht rückgängig machen.`)) return;
      try { await NZ.endgueltig(w); toast('Endgültig gelöscht'); } catch (f) { toast(/Internet/.test(f.message) ? f.message : 'Löschen hat nicht geklappt'); }
    }
    $('.sheet', bg).innerHTML = html(); nNeuZeichnen?.();
  });
}

/* ---------- Notizbuch: Abschnitte links, Seiten rechts ---------- */
const AB_FARBE = ['#4F6B3A', '#54608F', '#7A3650', '#B0722F', '#2F7470', '#8A5C3E', '#5C5C60'];
const nAbFarbe = a => AB_FARBE[Math.abs(nNr(a.farbe)) % AB_FARBE.length];
const nAbAkt = {};
// Kleines Eingabefeld statt prompt(), damit es zur App passt
function nFrage(titel, wert, ok) {
  const bg = sheet(`<div class="grip"></div><h3>${esc(titel)}</h3><form id="nfr"><label class="field"><input id="nfw" maxlength="60" value="${esc(wert || '')}" autocomplete="off" enterkeyhint="done"></label><button class="btn red full">Fertig</button></form>`);
  const f = $('#nfw', bg); setTimeout(() => { f.focus(); f.select(); }, 60);
  $('#nfr', bg).onsubmit = e => { e.preventDefault(); const t = f.value.trim(); if (!t) return; bg.remove(); ok(t); };
}
function nBuchForm(id, fertig) {
  const b = id && NZ.get(id); let farbe = b?.daten.farbe || N_EINBAND[nBuecher().length % N_EINBAND.length][0];
  const bg = sheet(`<div class="grip"></div><h3>${b ? 'Notizbuch ändern' : 'Neues Notizbuch'}</h3><label class="field"><span>Name</span><input id="bn" maxlength="40" value="${esc(b?.daten.titel || '')}" placeholder="z. B. Zuhause" autocomplete="off"></label>
    <div class="neinb">${N_EINBAND.map(([k, c]) => `<button type="button" data-f="${k}" class="${k === farbe ? 'on' : ''}" style="background-color:${c};background-image:url(bilder/notizbuch/${k}.jpg)" aria-label="Einband ${k}"></button>`).join('')}</div>
    <button class="btn red full" data-ok="1">${b ? 'Speichern' : 'Anlegen'}</button>`, (e, zu) => {
    const f = e.target.closest('[data-f]'); if (f) { farbe = f.dataset.f; bg.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === f)); return; }
    if (!e.target.closest('[data-ok]')) return;
    const n = $('#bn', bg).value.trim(); if (!n) { $('#bn', bg).focus(); return; } zu();
    if (b) { NZ.aendern(id, d => { d.titel = n; d.farbe = farbe; }); nNeuZeichnen?.(); return; }
    const neu = NZ.neu('buch', { titel: n, farbe, abschnitte: [{ id: NZ.kid(), titel: 'Allgemein', farbe: 0 }] });
    if (fertig) fertig(neu); else location.hash = '#/buch/' + neu.id;
  });
  if (!b) setTimeout(() => $('#bn', bg)?.focus(), 60);
}
function nBuchMenue(id, offen) {
  const b = NZ.get(id); if (!b) return;
  sheet(`<div class="grip"></div><h3>${esc(b.daten.titel)}</h3><button class="opt" data-a="form">${ic('stift')} Name und Einband</button><button class="opt" data-a="teilen">${ic(b.geteilt ? 'leute' : 'schloss')} ${b.geteilt ? 'Geteilt' : 'Ganzes Buch teilen'}</button>${NZ.eigene(b) ? `<button class="opt rot" data-a="weg">${ic('muell')} Buch löschen</button>` : ''}`, (e, zu) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; zu();
    if (a === 'form') nBuchForm(id);
    if (a === 'teilen') nTeilen(id, () => nNeuZeichnen?.());
    if (a === 'weg') {
      const s = nAlle().filter(r => r.daten.buch === id && NZ.eigene(r));
      if (!confirm(`„${b.daten.titel}“ mit ${s.length} ${s.length === 1 ? 'Seite' : 'Seiten'} in den Papierkorb legen?`)) return;
      [b, ...s].forEach(r => NZ.aendern(r.id, (d, x) => { x.geloescht = true; })); toast('Liegt im Papierkorb');
      if (offen) history.back(); else nNeuZeichnen?.();
    }
  });
}
function vBuch(id) {
  const zeig = () => {
    const b = NZ.get(id);
    if (!b || b.geloescht) { view().innerHTML = '<div class="wrap"><h2>Notizbuch nicht gefunden</h2><a class="btn" href="#/notizen">Zu den Notizen</a></div>'; return; }
    const abs = b.daten.abschnitte || [], akt = abs.find(a => a.id === nAbAkt[id]) || abs[0], seiten = nSort(nAlle().filter(r => r.daten.buch === id));
    const drin = a => seiten.filter(r => (abs.some(x => x.id === r.daten.abschnitt) ? r.daten.abschnitt : abs[0]?.id) === a.id);
    view().innerHTML = `<div class="wrap nbo"><div class="nkopf"><button class="nzur" id="nz" aria-label="Zurück">${ic('back', 22)}</button><h1>${esc(b.daten.titel)}</h1>${b.geteilt ? nGeteilt(b) : ''}<button class="nmehr" id="bm" aria-label="Mehr">${ic('mehr', 20)}</button></div>
      <div class="nbt"><div class="nba">${abs.map(a => `<button data-s="${esc(a.id)}" class="${a === akt ? 'on' : ''}" style="background-color:${nAbFarbe(a)}">${esc(a.titel)}<small>${drin(a).length}</small></button>`).join('')}<button class="neu" id="an">+ Abschnitt</button></div>
      <div class="nbs">${akt ? `<div class="nbk"><i style="background:${nAbFarbe(akt)}"></i><h2>${esc(akt.titel)}</h2><button id="am" aria-label="Abschnitt ändern">${ic('mehr', 17)}</button></div>${drin(akt).map(r => `<a class="nse" href="#/notiz/${r.id}" data-id="${r.id}"><b>${esc(nTitel(r))}</b><small>${r.daten.pin ? ic('pin', 11) + ' ' : ''}${nWann(r.t)}</small></a>`).join('') || '<div class="empty">Noch keine Seite.</div>'}<button class="btn nsneu" id="sn">+ Seite</button>` : '<div class="empty">Lege links einen Abschnitt an.</div>'}</div></div></div>`;
    $('#nz').onclick = () => history.back();
    $('#bm').onclick = () => nBuchMenue(id, true);
    view().querySelectorAll('[data-s]').forEach(k => k.onclick = () => { nAbAkt[id] = k.dataset.s; zeig(); });
    view().querySelectorAll('.nse').forEach(k => nHalten(k, () => nMenue(k.dataset.id, zeig)));
    $('#an').onclick = () => nFrage('Neuer Abschnitt', '', n => { const a = { id: NZ.kid(), titel: n, farbe: abs.length }; NZ.aendern(id, d => { (d.abschnitte ||= []).push(a); }); nAbAkt[id] = a.id; zeig(); });
    if (!akt) return;
    $('#sn').onclick = () => nNeuWahl({ buch: id, abschnitt: akt.id });
    $('#am').onclick = () => sheet(`<div class="grip"></div><h3>${esc(akt.titel)}</h3><button class="opt" data-a="name">${ic('stift')} Umbenennen</button><div class="nfarb">${AB_FARBE.map((c, i) => `<button data-c="${i}" class="${nAbFarbe(akt) === c ? 'on' : ''}" style="background:${c}" aria-label="Farbe ${i + 1}"></button>`).join('')}</div>${abs.length > 1 ? `<button class="opt rot" data-a="weg">${ic('muell')} Abschnitt entfernen</button>` : ''}`, (e, zu) => {
      const a = e.target.closest('[data-a]')?.dataset.a, c = e.target.closest('[data-c]')?.dataset.c; if (!a && c == null) return; zu();
      const ab = d => d.abschnitte.find(x => x.id === akt.id) || {};
      if (c != null) NZ.aendern(id, d => { ab(d).farbe = +c; });
      if (a === 'name') { nFrage('Abschnitt umbenennen', akt.titel, n => { NZ.aendern(id, d => { ab(d).titel = n; }); zeig(); }); return; }
      if (a === 'weg') {
        const ziel = abs.find(x => x !== akt), s = drin(akt);
        if (!confirm(`Abschnitt entfernen?${s.length ? ` ${s.length === 1 ? 'Die Seite kommt' : `Die ${s.length} Seiten kommen`} nach „${ziel.titel}“.` : ''}`)) return;
        s.forEach(r => NZ.aendern(r.id, d => { d.abschnitt = ziel.id; }));
        NZ.aendern(id, d => { d.abschnitte = d.abschnitte.filter(x => x.id !== akt.id); });
      }
      zeig();
    });
  };
  nNeuZeichnen = zeig; NZ.bereit.then(zeig);
}
