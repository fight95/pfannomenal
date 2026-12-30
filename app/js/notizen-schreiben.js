/* Pfannomenal: Notizen, Teil 3: Schreibseite, Zeichnen, Einfügen
   Jede Zeile ist ein eigenes Element .z mit data-t (Art) und data-id. Einlagen (Bild, Tabelle …) sind .z.ein und nicht direkt beschreibbar. */
const NE = (() => {
  let id = null, wurzel = null, txt = null, titelEl = null, tSpeich = 0, tUndo = 0, stapel = [], stelle = -1, letzteWahl = null, zoom = 1, vvAus = null;
  const api = { start: null, stil, erledigteWeg, zu, seite };
  const rec = () => NZ.get(id);

  /* ---- Blöcke <-> Seite ---- */
  function einlage(b) {
    if (b.t === 'img') return `<img data-f="${esc(b.f)}" data-n="${id}" alt="${esc(b.name || 'Foto')}">`;
    if (b.t === 'zeichnung') return nStriche(b);
    if (b.t === 'audio') return `<button class="ekn" data-spiel="1" aria-label="Abspielen">${ic('play', 20)}</button><span><b>Aufnahme</b><small>${Math.floor(nNr(b.dauer) / 60)}:${String(nNr(b.dauer) % 60).padStart(2, '0')}</small></span>`;
    if (b.t === 'datei') return `<span class="ekn">${ic('klammer', 20)}</span><span><b>${esc(b.name || 'Datei')}</b><small>${nGroesse(nNr(b.gr))}</small></span>`;
    if (b.t === 'notiz') { const z = NZ.get(b.n); return `<span class="ekn">${ic('seite', 20)}</span><span><b>${esc(z && !z.geloescht ? nTitel(z) : 'Notiz nicht (mehr) sichtbar')}</b><small>Notiz öffnen</small></span>`; }
    if (b.t === 'tabelle') return `<div class="tw"><table>${(b.z || [['']]).map(z => `<tr>${z.map(c => `<td contenteditable="true">${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    return '';
  }
  function zuEl(b) {
    const d = document.createElement('div'); d.className = 'z'; d.dataset.id = b.id || NZ.kid();
    if (T_ZEILE.includes(b.t)) { d.dataset.t = b.t; if (b.ok) d.dataset.ok = '1'; d.innerHTML = nSauber(b.h) || '<br>'; return d; }
    d.classList.add('ein'); d.contentEditable = 'false'; d.dataset.t = ['img', 'zeichnung', 'audio', 'datei', 'notiz', 'tabelle'].includes(b.t) ? b.t : 'unbekannt';
    d.innerHTML = `<div class="ei">${einlage(b)}</div><button class="ew" aria-label="Optionen">${ic('mehr', 17)}</button>`; d._b = NZ.kopie(b); return d;
  }
  function vonEl(d) {
    if (d.classList.contains('ein')) { const b = { ...d._b, id: d.dataset.id }; if (b.t === 'tabelle') b.z = [...d.querySelectorAll('tr')].map(z => [...z.children].map(c => c.innerText.replace(/\n+$/, ''))); return b; }
    return { id: d.dataset.id, t: d.dataset.t || 'p', h: nSauber(d.innerHTML), ...(d.dataset.ok ? { ok: 1 } : {}) };
  }
  const lesen = () => [...txt.children].map(vonEl);
  /* Abgehaktes rutscht ans Ende seiner Liste, Offenes bleibt oben. Eine Liste sind direkt aufeinander folgende To-dos */
  const sortiert = bl => { const aus = []; let fertig = []; (bl || []).forEach(b => { if (b.t !== 'todo') { aus.push(...fertig, b); fertig = []; } else (b.ok ? fertig : aus).push(b); }); return [...aus, ...fertig]; };
  const istTodo = e => e?.dataset.t === 'todo';
  // Zeile an die Grenze zwischen offen und erledigt legen: gerade Abgehaktes oben im Erledigten, wieder Offenes unten im Offenen
  function anGrenze(z) {
    let e = z; while (istTodo(e.previousElementSibling)) e = e.previousElementSibling;
    while (istTodo(e) && (e === z || !e.dataset.ok)) e = e.nextElementSibling;
    if (e === z.nextElementSibling) return; if (e) e.before(z); else txt.append(z);
  }
  function abhaken(z) {
    const vor = new Map([...txt.children].map(e => [e, e.offsetTop]));
    const s = getSelection(), g = s.rangeCount && z.contains(s.anchorNode) ? [s.anchorNode, s.anchorOffset] : null;
    if (z.dataset.ok) delete z.dataset.ok; else z.dataset.ok = '1'; anGrenze(z); if (g) s.collapse(...g); navigator.vibrate?.(8); geaendert(true);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) vor.forEach((y, e) => { const d = y - e.offsetTop; if (d && e.isConnected) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease' }); });
  }
  // Browser legen beim Tippen manchmal eigene Elemente an: wieder in saubere Zeilen bringen
  function ordnen() {
    const da = new Set();
    [...txt.childNodes].forEach(n => {
      if (n.nodeType === 1 && n.classList.contains('z')) {
        if (n.classList.contains('ein')) { if (!n._b) n.remove(); else da.add(n.dataset.id); return; }
        const innen = n.querySelectorAll(':scope > div:not(.z), :scope > .z, :scope > p');
        if (innen.length) { let nach = n; innen.forEach(k => { k.className = 'z'; k.dataset.t ||= n.dataset.t; k.dataset.id = NZ.kid(); nach.after(k); nach = k; }); if (!n.childNodes.length) n.innerHTML = '<br>'; }
        if (!n.dataset.id || da.has(n.dataset.id)) { n.dataset.id = NZ.kid(); delete n.dataset.ok; }
        n.dataset.t ||= 'p'; da.add(n.dataset.id); return;
      }
      if (n.nodeType === 3 && !n.data.trim() || n.nodeType === 8) { if (txt.childNodes.length > 1) n.remove(); return; }
      const d = zuEl({ t: 'p', h: '' }); d.innerHTML = ''; n.replaceWith(d); if (n.nodeName !== 'BR') d.append(n); else d.innerHTML = '<br>'; if (n.nodeType === 1 && /^(DIV|P)$/.test(n.nodeName)) d.innerHTML = nSauber(n.innerHTML) || '<br>';
    });
    if (!txt.children.length) txt.append(zuEl({ t: 'p', h: '' }));
  }
  const speichern = () => {
    clearTimeout(tSpeich); if (!txt || !rec()) return;
    ordnen(); const bl = lesen(), ti = titelEl.value.replace(/\n/g, ' ');
    NZ.aendern(id, d => { d.titel = ti; d.bloecke = bl; });
  };
  function geaendert(sofort) {
    leerZeigen(); clearTimeout(tSpeich); tSpeich = setTimeout(speichern, sofort ? 0 : 280);
    clearTimeout(tUndo); if (sofort) merken(); else tUndo = setTimeout(merken, 500);
  }
  const leerZeigen = () => { if (txt) txt.classList.toggle('leer', txt.children.length <= 1 && !txt.textContent.trim() && !txt.querySelector('.ein') && (txt.firstElementChild?.dataset.t || 'p') === 'p'); };

  /* ---- Rückgängig ---- */
  function merken() {
    clearTimeout(tUndo); if (!txt) return; ordnen();
    const s = JSON.stringify({ titel: titelEl.value, bl: lesen() }); if (stapel[stelle] === s) return;
    stapel = stapel.slice(Math.max(0, stelle - 80), stelle + 1); stapel.push(s); stelle = stapel.length - 1; knoepfe();
  }
  function springen(r) {
    if (r < 0) merken(); const n = stelle + r; if (n < 0 || n >= stapel.length) return;
    stelle = n; const s = JSON.parse(stapel[n]); titelEl.value = s.titel; titelHoch(); zeichnen(s.bl); leerZeigen(); speichern(); knoepfe();
  }
  const knoepfe = () => { if (!wurzel) return; $('#nu', wurzel).disabled = stelle <= 0; $('#nr', wurzel).disabled = stelle >= stapel.length - 1; };
  // Nur geänderte Zeilen austauschen, damit Cursor und Tastatur bleiben
  function zeichnen(bl) {
    const alt = new Map([...txt.children].map(e => [e.dataset.id, e])), hier = zeile(); let vor = null;
    (bl.length ? bl : [nBlock()]).forEach(b => {
      let e = alt.get(b.id);
      if (e && !NZ.gleich(vonEl(e), b)) { const n = zuEl(b); e.replaceWith(n); if (e === hier) setTimeout(() => ende(n), 0); e = n; } else if (!e) e = zuEl(b);
      alt.delete(b.id); const soll = vor ? vor.nextElementSibling : txt.firstElementChild;
      if (soll !== e) { if (vor) vor.after(e); else txt.prepend(e); } vor = e;
    });
    alt.forEach(e => e.remove()); nachladen();
  }
  function nachladen() { nBilder(txt); txt.querySelectorAll('.ein').forEach(raster); }
  // Einlagen auf ganze Zeilen aufrunden, damit der Text danach wieder auf der Linie sitzt
  const ro = window.ResizeObserver ? new ResizeObserver(l => l.forEach(x => raster(x.target.closest('.ein')))) : null;
  function raster(e) {
    if (!e) return; const i = e.firstElementChild, lh = parseFloat(getComputedStyle(e).getPropertyValue('--lh')) || 30;
    e.style.height = Math.ceil((i.offsetHeight + 10) / lh) * lh + 'px'; if (!e._ro) { e._ro = 1; ro?.observe(i); }
  }

  /* ---- Cursor ---- */
  const zeile = () => { const s = getSelection(); let n = s.rangeCount ? s.getRangeAt(0).startContainer : null; if (!n || !txt?.contains(n)) return null; if (n === txt) n = txt.children[Math.min(s.getRangeAt(0).startOffset, txt.children.length - 1)]; while (n && n.parentNode !== txt) n = n.parentNode; return n?.nodeType === 1 ? n : null; };
  const zeilen = () => { const s = getSelection(); if (!s.rangeCount || !zeile()) return []; const r = s.getRangeAt(0); return [...txt.children].filter(e => r.intersectsNode(e) && !e.classList.contains('ein')); };
  function setzen(el, anfang) { const r = document.createRange(); r.selectNodeContents(el); r.collapse(anfang); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  const ende = el => { if (!txt) return; txt.focus({ preventScroll: true }); setzen(el, !el.textContent); el.scrollIntoView({ block: 'nearest' }); };
  const amAnfang = z => { const r = getSelection().getRangeAt(0).cloneRange(); if (!r.collapsed) return false; const v = document.createRange(); v.selectNodeContents(z); v.setEnd(r.startContainer, r.startOffset); return !v.toString(); };
  function dahinter(b) {
    let z = zeile() || (letzteWahl && txt.contains(letzteWahl) ? letzteWahl : txt.lastElementChild); const e = zuEl(b);
    if (z && !z.classList.contains('ein') && !z.textContent.trim() && z.dataset.t === 'p') z.replaceWith(e); else if (z) z.after(e); else txt.append(e);
    if (e.classList.contains('ein')) { let n = e.nextElementSibling; if (!n || n.classList.contains('ein')) { n = zuEl({ t: 'p', h: '' }); e.after(n); } letzteWahl = n; getSelection().removeAllRanges(); }
    nachladen(); geaendert(true); return e;
  }

  /* ---- Tippen ---- */
  function vorEingabe(e) {
    if (e.target.closest?.('td')) return;
    const z = zeile(); if (!z || z.classList.contains('ein')) return;
    if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') {
      e.preventDefault(); if (!getSelection().isCollapsed) document.execCommand('delete');
      const y = zeile() || z;
      if (!y.textContent.trim() && ['todo', 'ul', 'ol'].includes(y.dataset.t)) { y.dataset.t = 'p'; delete y.dataset.ok; geaendert(); return; }
      const r = getSelection().getRangeAt(0), rest = document.createRange(); rest.setStart(r.startContainer, r.startOffset); rest.setEnd(y, y.childNodes.length);
      const n = zuEl({ t: y.dataset.t === 'h' ? 'p' : y.dataset.t, h: '' }); const f = rest.extractContents(); n.innerHTML = '';
      n.append(f); if (!n.textContent) n.innerHTML = '<br>'; if (!y.textContent) y.innerHTML = '<br>';
      y.after(n); if (y.dataset.ok) anGrenze(n); setzen(n, true); n.scrollIntoView({ block: 'nearest' }); geaendert(); return;
    }
    if (e.inputType === 'deleteContentBackward' && getSelection().isCollapsed && amAnfang(z)) {
      merken();
      if (z.dataset.t !== 'p') { e.preventDefault(); z.dataset.t = 'p'; delete z.dataset.ok; geaendert(); return; }
      const v = z.previousElementSibling;
      if (!v) { e.preventDefault(); return; }
      if (v.classList.contains('ein')) { e.preventDefault(); if (!z.textContent && z.nextElementSibling) { z.remove(); geaendert(); } return; }
      e.preventDefault(); if (!v.textContent) v.innerHTML = ''; const letzter = v.lastChild, n0 = v.childNodes.length;
      if (z.textContent) { if (letzter?.nodeName === 'BR') letzter.remove(); v.append(...z.childNodes); }
      const r = document.createRange(); if (z.textContent || v.childNodes.length > n0) r.setStart(v, Math.min(n0, v.childNodes.length)); else r.setStart(v, v.childNodes.length);
      z.remove(); if (!v.childNodes.length) v.innerHTML = '<br>'; r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); geaendert();
    }
  }
  function einfuegenText(t) {
    const l = t.replace(/\r/g, '').split('\n'); if (l.length > 1 && !l[l.length - 1]) l.pop();
    const link = x => /^https?:\/\/\S+$/i.test(x.trim()) ? `<a href="${esc(x.trim())}">${esc(x.trim())}</a>&nbsp;` : esc(x);
    if (!zeile()) ende(txt.lastElementChild);
    let z = zeile(); const art = z?.dataset.t === 'h' ? 'p' : z?.dataset.t || 'p';
    const neu = x => { const m = /^\s*(?:(?:[-*•]\s*)?(\[[ xX]?\]|☐|☑)|([-*•])|(\d+)[.)])\s+(.*)$/.exec(x); return zuEl(m ? { t: m[1] ? 'todo' : m[2] ? 'ul' : 'ol', h: esc(m[4]), ...(/[xX☑]/.test(m[1] || '') ? { ok: 1 } : {}) } : { t: art, h: link(x) }); };
    // In eine leere Zeile gehört auch die erste Zeile als Aufzählung oder To-do
    if (l.length > 1 && z && !z.textContent.trim()) { const n = neu(l[0]); z.replaceWith(n); z = n; } else { document.execCommand('insertHTML', false, link(l[0])); z = zeile(); }
    l.slice(1).forEach(x => { const n = neu(x); z.after(n); z = n; });
    if (l.length > 1) setzen(z, false); geaendert(true);
  }
  // Zeilenart umschalten; bei mehreren markierten Zeilen für alle
  function art(t) {
    let l = zeilen(); if (!l.length) { const z = letzteWahl && txt.contains(letzteWahl) && !letzteWahl.classList.contains('ein') ? letzteWahl : [...txt.children].reverse().find(e => !e.classList.contains('ein')); if (!z) return; ende(z); l = [z]; }
    const weg = l.every(e => e.dataset.t === t); l.forEach(e => { e.dataset.t = weg ? 'p' : t; if (t !== 'todo' || weg) delete e.dataset.ok; }); geaendert(true); zustand();
  }
  function form(bef, wert) { if (!zeile()) { const z = letzteWahl && txt.contains(letzteWahl) ? letzteWahl : txt.lastElementChild; ende(z); } document.execCommand('styleWithCSS', false, bef === 'hiliteColor'); document.execCommand(bef, false, wert); geaendert(true); zustand(); }
  function zustand() {
    if (!wurzel || !txt) return; const z = zeile(); if (z) letzteWahl = z;
    wurzel.querySelectorAll('[data-art]').forEach(b => b.classList.toggle('on', z?.dataset.t === b.dataset.art));
    wurzel.querySelectorAll('[data-form]').forEach(b => { let an = false; try { an = !!z && document.queryCommandState(b.dataset.form); } catch { } b.classList.toggle('on', an); });
  }

  /* ---- Seite ---- */
  function seite(nid) {
    zu(); const los = () => {
      id = nid; const r = rec();
      if (!r && SB.auth() && navigator.onLine && api.gesucht !== nid) { api.gesucht = nid; id = null; view().innerHTML = '<div class="wrap"><p class="sub">Notiz wird geladen …</p></div>'; NZ.sync().then(() => { if (location.hash === '#/notiz/' + nid) seite(nid); }); return; }
      api.gesucht = null; if (!r || r.geloescht) { id = null; view().innerHTML = '<div class="wrap"><h2>Notiz nicht gefunden</h2><p class="sub">Sie wurde gelöscht oder ist nicht mehr geteilt.</p><a class="btn" href="#/notizen">Zu den Notizen</a></div>'; return; }
      view().innerHTML = '';
      wurzel = document.createElement('div'); wurzel.className = 'ne';
      const kn = (a, i, t) => `<button ${a} aria-label="${t}" title="${t}">${ic(i, 20)}</button>`;
      wurzel.innerHTML = `<header class="nek"><button id="nb" aria-label="Zurück">${ic('back', 24)}</button><button class="ort" id="no"></button><button id="nu" aria-label="Rückgängig" disabled>${ic('undo', 21)}</button><button id="nr" aria-label="Wiederholen" disabled>${ic('redo', 21)}</button><button id="nt" aria-label="Teilen"></button><button id="nm" aria-label="Mehr">${ic('mehr', 21)}</button></header>
        <div class="nes"><div class="blatt"><textarea class="tit" rows="1" placeholder="Titel" enterkeyhint="next" maxlength="200"></textarea><div class="txt" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Notiz"></div><div class="unten"></div></div></div>
        <div class="nef" hidden><div>${kn('data-art="h"', 'ueber', 'Überschrift')}${kn('data-form="strikeThrough"', 'durch', 'Durchgestrichen')}<button data-gr="2" aria-label="Klein" style="font-size:12px">A</button><button data-gr="3" aria-label="Normal" style="font-size:16px">A</button><button data-gr="5" aria-label="Groß" style="font-size:22px">A</button>${Object.values(N_SCHRIFT).map(v => `<button data-sf="${esc(v[1].split(',')[0].replace(/"/g, ''))}" style="font-family:${esc(v[1].replace(/"/g, "'"))}" aria-label="${v[0]}">Ag</button>`).join('')}</div>
          <div>${ic('schrift', 16)}<button data-fc="" class="fb ohne" aria-label="Normale Farbe"></button>${N_STIFT.map(c => `<button class="fb" data-fc="${c}" style="background:${c}" aria-label="Schriftfarbe"></button>`).join('')}<span class="tr"></span>${ic('marker', 16)}<button data-mk="transparent" class="fb ohne" aria-label="Kein Marker"></button>${N_MARKER.map(c => `<button class="fb" data-mk="${c}" style="background:${c}" aria-label="Marker"></button>`).join('')}</div></div>
        <footer class="nel">${kn('id="ne"', 'plus', 'Einfügen')}${kn('data-art="todo"', 'todo', 'To-do')}${kn('data-art="ul"', 'ul', 'Liste')}${kn('data-art="ol"', 'ol', 'Nummeriert')}<button id="ns" aria-label="Papier und Schrift"><b>Aa</b></button>${kn('data-form="bold"', 'fett', 'Fett')}${kn('data-form="italic"', 'kursiv', 'Kursiv')}${kn('data-form="underline"', 'unter', 'Unterstrichen')}${kn('id="nf"', 'marker', 'Farbe und Größe')}</footer>`;
      document.body.append(wurzel); document.body.classList.add('ne-offen');
      txt = $('.txt', wurzel); titelEl = $('.tit', wurzel); titelEl.value = r.daten.titel || '';
      aussehen(); (r.daten.bloecke?.length ? sortiert(r.daten.bloecke) : [nBlock()]).forEach(b => txt.append(zuEl(b))); nachladen(); kopf(); leerZeigen(); titelHoch();
      stapel = []; stelle = -1; letzteWahl = null; merken(); ereignisse();
      const st = api.start; api.start = null;
      if (st === 'zeichnung') zeichenflaeche(); else if (st === 'foto') foto(true); else if (st === 'diktat') { ende(txt.firstElementChild); diktat(); } else if (st) ende(txt.firstElementChild);
      if (document.fonts) { const f = N_SCHRIFT[nStil(r.daten).schrift][1].split(',')[0]; document.fonts.load(`17px ${f}`).then(() => { if (id === nid) aussehen(); }).catch(() => { }); }
    };
    NZ.bereit.then(los);
  }
  function kopf() {
    const r = rec(); if (!r || !wurzel) return; const b = r.daten.buch && NZ.get(r.daten.buch), a = b?.daten.abschnitte?.find(x => x.id === r.daten.abschnitt);
    $('#no', wurzel).innerHTML = b ? `${ic('notizbuch', 14)}<span>${esc(b.daten.titel)}${a ? ' · ' + esc(a.titel) : ''}</span>` : '<span>Schnelle Notiz</span>';
    $('#nt', wurzel).innerHTML = ic(r.geteilt ? 'leute' : 'schloss', 20); $('#nt', wurzel).classList.toggle('an', r.geteilt);
  }
  function aussehen() {
    const r = rec(), bl = wurzel && $('.blatt', wurzel); if (!r || !bl) return; const frei = r.daten.ansicht === 'frei';
    bl.className = 'blatt ' + nKlassen(r.daten); bl.style.cssText = nZeile(r.daten); wurzel.className = 'ne ' + nKlassen(r.daten) + (frei ? ' frei' : '');
    if (!frei) zoom = 1; bl.style.zoom = zoom; bl.style.width = frei ? $('.nes', wurzel).clientWidth + 'px' : '';
    titelHoch(); txt?.querySelectorAll('.ein').forEach(raster);
  }
  function titelHoch() { if (!titelEl) return; const lh = parseFloat(titelEl.parentNode.style.getPropertyValue('--lh')) || 30; titelEl.style.height = lh * 2 + 'px'; const h = Math.max(2, Math.ceil((titelEl.scrollHeight - 2) / lh)); titelEl.style.height = h * lh + 'px'; }
  function ereignisse() {
    const w = wurzel;
    $('#nb', w).onclick = () => history.back();
    $('#no', w).onclick = () => { speichern(); nOrt(id, kopf); };
    $('#nu', w).onclick = () => springen(-1); $('#nr', w).onclick = () => springen(1);
    $('#nt', w).onclick = () => { speichern(); nTeilen(id, kopf); };
    $('#nm', w).onclick = () => { speichern(); nMenue(id, () => { if (!rec()) return; kopf(); aussehen(); }, true); };
    titelEl.oninput = () => { titelHoch(); geaendert(); };
    titelEl.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ende(txt.firstElementChild); } };
    txt.addEventListener('beforeinput', vorEingabe);
    txt.addEventListener('input', () => { if ([...txt.childNodes].some(n => n.nodeType !== 1 || !n.classList.contains('z') || n.querySelector(':scope > div:not(.ei), :scope > p')) || !txt.children.length) { ordnen(); if (!zeile()) ende(txt.lastElementChild); } geaendert(); });
    txt.addEventListener('paste', e => {
      if (e.target.closest('td')) return; e.preventDefault(); const fs = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
      if (fs.length) bilderDazu(fs); else einfuegenText(e.clipboardData?.getData('text/plain') || '');
    });
    txt.addEventListener('drop', e => e.preventDefault());
    // Haken setzen: links vom Text tippen, ohne die Tastatur zu öffnen
    const imRand = e => { const z = e.target.closest?.('.z[data-t="todo"]'); if (!z) return null; const r = z.getBoundingClientRect(); return (e.clientX - r.left) < parseFloat(getComputedStyle(z).paddingLeft) * (parseFloat($('.blatt', w).style.zoom) || 1) - 2 ? z : null; };
    ['pointerdown', 'mousedown', 'touchstart'].forEach(n => txt.addEventListener(n, e => { if (n !== 'touchstart' && imRand(e)) e.preventDefault(); }, { passive: n === 'touchstart' }));
    txt.addEventListener('click', e => {
      const z = imRand(e); if (z) { abhaken(z); return; }
      const a = e.target.closest('a[href]'); if (a) { e.preventDefault(); window.open(a.href, '_blank', 'noopener'); return; }
      const ein = e.target.closest('.ein'); if (ein) einlageTipp(ein, e);
    });
    $('.unten', w).onclick = () => { let l = txt.lastElementChild; if (l.classList.contains('ein') || l.textContent && l.dataset.t !== 'p') { const n = zuEl({ t: ['todo', 'ul', 'ol'].includes(l.dataset.t) ? l.dataset.t : 'p', h: '' }); l.after(n); if (l.dataset.ok) anGrenze(n); l = n; geaendert(); } ende(l); };
    // Leisten: Tippen darf Markierung und Tastatur nicht verlieren
    [$('.nel', w), $('.nef', w)].forEach(l => { l.addEventListener('mousedown', e => e.preventDefault()); l.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') e.preventDefault(); }); });
    w.querySelectorAll('[data-art]').forEach(b => b.onclick = () => art(b.dataset.art));
    w.querySelectorAll('[data-form]').forEach(b => b.onclick = () => form(b.dataset.form));
    w.querySelectorAll('[data-gr]').forEach(b => b.onclick = () => form('fontSize', b.dataset.gr));
    w.querySelectorAll('[data-sf]').forEach(b => b.onclick = () => form('fontName', b.dataset.sf));
    w.querySelectorAll('[data-fc]').forEach(b => b.onclick = () => { form('foreColor', b.dataset.fc || '#010203'); if (!b.dataset.fc) { txt.querySelectorAll('font[color="#010203"]').forEach(f => f.removeAttribute('color')); geaendert(true); } });
    w.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => form('hiliteColor', b.dataset.mk));
    $('#nf', w).onclick = () => { const f = $('.nef', w); f.hidden = !f.hidden; $('#nf', w).classList.toggle('on', !f.hidden); };
    $('#ns', w).onclick = () => { speichern(); stil(); };
    $('#ne', w).onclick = () => { speichern(); einfuegen(); };
    // Fenster an die Tastatur anpassen
    const vv = window.visualViewport, passt = () => { if (!wurzel) return; wurzel.style.height = vv.height + 'px'; wurzel.style.top = vv.offsetTop + 'px'; const z = zeile(); if (z && document.activeElement === txt) z.scrollIntoView({ block: 'nearest' }); };
    if (vv) { vv.addEventListener('resize', passt); vv.addEventListener('scroll', passt); passt(); }
    document.addEventListener('selectionchange', zustand);
    vvAus = () => { vv?.removeEventListener('resize', passt); vv?.removeEventListener('scroll', passt); document.removeEventListener('selectionchange', zustand); };
    zoomGesten($('.nes', w));
  }
  // Frei zoomen: zwei Finger; der Punkt zwischen den Fingern bleibt stehen
  function zoomGesten(s) {
    let d0 = 0, z0 = 1; const ab = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), frei = () => rec()?.daten.ansicht === 'frei';
    const auf = (n, mx, my) => { n = Math.min(3, Math.max(.5, n)); const r = s.getBoundingClientRect(), x = (s.scrollLeft + mx - r.left) / zoom, y = (s.scrollTop + my - r.top) / zoom; zoom = n; $('.blatt', s).style.zoom = n; s.scrollLeft = x * n - (mx - r.left); s.scrollTop = y * n - (my - r.top); };
    s.addEventListener('touchstart', e => { if (e.touches.length === 2 && frei()) { d0 = ab(e.touches); z0 = zoom; } }, { passive: true });
    s.addEventListener('touchmove', e => { if (e.touches.length === 2 && frei() && d0) { e.preventDefault(); auf(z0 * ab(e.touches) / d0, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2); } }, { passive: false });
    s.addEventListener('touchend', e => { if (e.touches.length < 2) d0 = 0; });
    s.addEventListener('wheel', e => { if (e.ctrlKey && frei()) { e.preventDefault(); auf(zoom * Math.exp(-e.deltaY / 300), e.clientX, e.clientY); } }, { passive: false });
  }
  function zu() {
    if (!wurzel) return; if (ton) { ton.pause(); ton = null; } aufnahmeEnde?.(true);
    speichern(); clearTimeout(tUndo); vvAus?.(); vvAus = null; wurzel.remove(); document.body.classList.remove('ne-offen');
    const r = rec(); wurzel = txt = titelEl = null; id = null; zoom = 1;
    // Eine nie beschriebene Notiz nicht aufheben
    if (r && r.neu && nLeer(r)) NZ.vergessen(r.id);
  }
  // Änderung vom anderen Gerät: offene Seite nachziehen
  window.addEventListener('pf-notizen', e => {
    if (!id || !wurzel) { const h = (location.hash.split('/')[1] || ''); const a = document.activeElement; if (['notizen', 'buch'].includes(h) && !document.querySelector('.sheet-bg') && !(a && a.id === 'nq')) { const y = scrollY; nNeuZeichnen?.(); scrollTo(0, y); } return; }
    if (!e.detail.includes(id)) return; const r = rec();
    if (!r || r.geloescht) { toast('Diese Notiz ist nicht mehr da'); const n = wurzel; vvAus?.(); vvAus = null; n.remove(); document.body.classList.remove('ne-offen'); wurzel = txt = titelEl = null; id = null; history.back(); return; }
    // Noch nicht gespeicherte Tipperei zuerst mit dem neuen Stand zusammenführen
    ordnen(); const hier = { titel: titelEl.value, bloecke: lesen() }, alt = JSON.parse(stapel[stelle] || '{}');
    const m = NZ.mergeDaten({ titel: alt.titel, bloecke: alt.bl }, hier, { titel: r.daten.titel || '', bloecke: r.daten.bloecke || [] }); m.bloecke = sortiert(m.bloecke);
    if (titelEl.value !== m.titel) { titelEl.value = m.titel || ''; titelHoch(); } if (!NZ.gleich(m.bloecke, hier.bloecke)) zeichnen(m.bloecke || []);
    aussehen(); kopf(); leerZeigen(); speichern(); merken();
  });
  addEventListener('pagehide', speichern); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') speichern(); });

  /* ---- Papier & Schrift ---- */
  function stil() {
    const html = () => { const d = rec().daten, s = nStil(d), frei = d.ansicht === 'frei';
      return `<div class="grip"></div><h3>Papier &amp; Schrift <span class="kj">紙</span></h3><div class="nst">Papier</div><div class="npap">${N_MUSTER.map(([k, n]) => `<button data-m="${k}" class="${s.muster === k ? 'on' : ''}"><i class="pm-${k} pf-${s.farbe}" style="--lh:13px;--lo:0px"></i>${n}</button>`).join('')}</div>
        <div class="nst">Farbe</div><div class="npap farb">${N_FARBE.map(([k, n]) => `<button data-p="${k}" class="${s.farbe === k ? 'on' : ''}"><i class="pf-${k}"></i>${n}</button>`).join('')}</div>
        <div class="nst">Schrift</div><div class="nsch">${Object.entries(N_SCHRIFT).map(([k, v]) => `<button data-s="${k}" class="${s.schrift === k ? 'on' : ''}" style="font-family:${esc(v[1].replace(/"/g, "'"))}">${v[0]}</button>`).join('')}</div>
        <div class="nst">Textgröße</div><label class="ngr"><span style="font-size:13px">A</span><input type="range" min="13" max="30" step="1" value="${s.groesse}" aria-label="Textgröße"><span style="font-size:23px">A</span></label>
        <div class="nst">Ansicht</div><div class="ntab"><button data-v="fest" class="${frei ? '' : 'on'}">Seite fest</button><button data-v="frei" class="${frei ? 'on' : ''}">Frei zoomen</button></div>`; };
    const setz = fn => { NZ.aendern(id, fn); const d = rec().daten; store.set('notizStil', Object.fromEntries(['muster', 'farbe', 'schrift', 'groesse', 'ansicht'].filter(k => d[k] != null).map(k => [k, d[k]]))); aussehen(); };
    const bg = sheet(html(), e => {
      const b = e.target.closest('button'); if (!b) return; const { m, p, s, v } = b.dataset;
      setz(d => { if (m) d.muster = m; if (p) d.farbe = p; if (s) d.schrift = s; if (v) d.ansicht = v; });
      const o = $('.sheet', bg).scrollTop; $('.sheet', bg).innerHTML = html(); $('.sheet', bg).scrollTop = o; regler();
    });
    const regler = () => { $('input[type=range]', bg).oninput = e => setz(d => { d.groesse = +e.target.value; }); }; regler(); bg.classList.add('hell');
  }
  function erledigteWeg() { const l = [...txt.children].filter(e => e.dataset.ok); if (!l.length) { toast('Nichts abgehakt'); return; } merken(); l.forEach(e => e.remove()); ordnen(); geaendert(true); toast(`${l.length} ${l.length === 1 ? 'Eintrag' : 'Einträge'} entfernt`); }

  /* ---- Einfügen ---- */
  function einfuegen() {
    sheet(`<div class="grip"></div><h3>Einfügen <span class="kj">挿</span></h3><div class="ngross"><button data-a="zeichnen">${ic('stift', 24)}Zeichnen</button><button data-a="kamera">${ic('foto', 24)}Kamera</button><button data-a="diktat">${ic('mikro', 24)}Sprache</button></div>
      <button class="opt" data-a="bild">${ic('bild')} Bild</button><button class="opt" data-a="datei">${ic('klammer')} Datei</button><button class="opt" data-a="audio">${ic('ton')} Audio-Aufnahme</button><button class="opt" data-a="link">${ic('link')} Link</button><button class="opt" data-a="tabelle">${ic('tabelle')} Tabelle</button><button class="opt" data-a="notiz">${ic('seite')} Notiz verlinken</button>`, (e, zu2) => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; zu2();
      ({ zeichnen: () => zeichenflaeche(), kamera: () => foto(true), bild: () => foto(false), datei: dateiWahl, audio: aufnehmen, diktat, link, notiz: notizWahl, tabelle: () => { const t = dahinter(nBlock('tabelle', { z: [['', ''], ['', ''], ['', '']] })); t.querySelector('td').focus(); } })[a]();
    });
  }
  function waehlen(accept, kamera, mehrere, fn) { const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept; if (kamera) i.capture = 'environment'; i.multiple = mehrere; i.style.display = 'none'; document.body.append(i); i.onchange = () => { const f = [...i.files]; i.remove(); if (f.length) fn(f); }; i.click(); }
  const foto = kamera => waehlen('image/*', kamera, !kamera, bilderDazu);
  async function bilderDazu(fs) { const n = id; for (const f of fs) { const blob = await SB.verkleinern(f), d = await NZ.dateiNeu(n, blob, blob.type === 'image/jpeg' ? 'jpg' : (f.name.split('.').pop() || 'jpg')); if (id !== n) return; dahinter(nBlock('img', { f: d, name: f.name })); } }
  const dateiWahl = () => waehlen('', false, true, async fs => {
    const n = id; for (const f of fs) { if (f.size > 26214400) { toast(`${f.name} ist zu groß (höchstens 25 MB)`); continue; }
      const d = await NZ.dateiNeu(n, f, f.name.includes('.') ? f.name.split('.').pop() : ''); if (id !== n) return; dahinter(nBlock('datei', { f: d, name: f.name, typ: f.type, gr: f.size })); } });
  function link() {
    const w = getSelection().toString(), bg = sheet(`<div class="grip"></div><h3>Link</h3><form id="lf"><label class="field"><span>Adresse</span><input id="lu" inputmode="url" placeholder="www.beispiel.at" autocomplete="off" autocapitalize="off"></label><label class="field"><span>Text (freiwillig)</span><input id="lt" value="${esc(w)}" autocomplete="off"></label><button class="btn red full">Einfügen</button></form>`);
    setTimeout(() => $('#lu', bg).focus(), 60);
    $('#lf', bg).onsubmit = e => { e.preventDefault(); let u = $('#lu', bg).value.trim(); if (!u) return; if (!/^(https?:|mailto:|tel:)/i.test(u)) u = /^\S+@\S+\.\S+$/.test(u) ? 'mailto:' + u : 'https://' + u; const t = $('#lt', bg).value.trim() || u.replace(/^(https?:\/\/|mailto:)/, ''); bg.remove(); dahinter({ id: NZ.kid(), t: 'p', h: `<a href="${esc(u)}">${esc(t)}</a>` }); };
  }
  function notizWahl() {
    const l = nSort(nAlle().filter(r => r.id !== id)), zeigen = q => l.filter(r => !q || nInhalt(r).includes(q)).slice(0, 40).map(r => { const b = r.daten.buch && NZ.get(r.daten.buch); return `<button class="opt" data-n="${r.id}">${ic('seite')}<span>${esc(nTitel(r))}<small>${b ? esc(b.daten.titel) : nWann(r.t)}</small></span></button>`; }).join('');
    const bg = sheet(`<div class="grip"></div><h3>Notiz verlinken</h3><button class="opt" data-neu="1">${ic('plus')} Neue Notiz anlegen und verlinken</button><label class="nsuch">${ic('search', 16)}<input id="nw" type="search" placeholder="Suchen …" autocomplete="off"></label><div id="nwl">${zeigen('')}</div>`, (e, zu2) => {
      if (e.target.closest('[data-neu]')) { zu2(); nFrage('Name der neuen Notiz', '', t => { const d = rec().daten, n = nNeu('todo', d.buch ? { buch: d.buch, abschnitt: d.abschnitt } : {}); NZ.aendern(n.id, (x, r) => { x.titel = t; if (rec().geteilt) r.geteilt = true; }); dahinter(nBlock('notiz', { n: n.id })); }); return; }
      const n = e.target.closest('[data-n]')?.dataset.n; if (n) { zu2(); dahinter(nBlock('notiz', { n })); if (rec().geteilt && !NZ.get(n).geteilt) toast('Die verlinkte Notiz ist noch privat'); }
    });
    $('#nw', bg).oninput = e => { $('#nwl', bg).innerHTML = zeigen(e.target.value.trim().toLowerCase()); };
  }

  /* ---- Einlagen antippen ---- */
  let ton = null;
  function einlageTipp(el, e) {
    const b = el._b; if (e.target.closest('.ew')) { einlageMenue(el); return; }
    if (b.t === 'img') { NZ.adresse(id, b.f).then(u => { const o = document.createElement('div'); o.className = 'ngb'; o.innerHTML = `<img src="${u}" alt="">`; document.body.append(o); const weg = overlayVerlauf(() => o.remove()); o.onclick = weg; }).catch(() => toast('Das Bild ist noch nicht geladen')); }
    if (b.t === 'zeichnung') zeichenflaeche(el);
    if (b.t === 'notiz') { const z = NZ.get(b.n); if (z && !z.geloescht) { navTief = true; location.hash = '#/notiz/' + b.n; } else toast('Diese Notiz ist gelöscht oder nicht für dich freigegeben'); }
    if (b.t === 'datei') dateiOeffnen(b);
    if (b.t === 'audio') {
      if (ton && ton._f === b.f) { if (ton.paused) ton.play(); else ton.pause(); return; } ton?.pause();
      NZ.adresse(id, b.f).then(u => { ton = new Audio(u); ton._f = b.f; const k = el.querySelector('[data-spiel]'); ton.onplay = () => k.classList.add('an'); ton.onpause = ton.onended = () => k.classList.remove('an'); return ton.play(); }).catch(() => toast('Die Aufnahme lässt sich hier nicht abspielen'));
    }
  }
  async function dateiOeffnen(b) {
    let blob; try { blob = await NZ.datei(id, b.f); } catch { toast('Die Datei ist noch nicht geladen'); return; }
    const name = (b.name || 'Datei').replace(/[\\/:*?"<>|]/g, '_');
    if (window.PfApp) { const r = new FileReader(); r.onload = () => PfApp.datei(name, b.typ || 'application/octet-stream', String(r.result).split(',')[1] || ''); r.readAsDataURL(blob); return; }
    const f = new File([blob], name, { type: b.typ || blob.type });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (x) { if (x.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  function einlageMenue(el) {
    const t = el._b.t === 'tabelle';
    sheet(`<div class="grip"></div>${t ? `<button class="opt" data-a="z+">${ic('plus')} Zeile dazu</button><button class="opt" data-a="s+">${ic('plus')} Spalte dazu</button><button class="opt" data-a="z-">${ic('x')} Letzte Zeile weg</button><button class="opt" data-a="s-">${ic('x')} Letzte Spalte weg</button>` : ''}${['img', 'datei', 'audio'].includes(el._b.t) ? `<button class="opt" data-a="raus">${ic('teilen')} Speichern oder weitergeben</button>` : ''}<button class="opt" data-a="hoch">↑ Nach oben</button><button class="opt" data-a="runter">↓ Nach unten</button><button class="opt rot" data-a="weg">${ic('muell')} Entfernen</button>`, (e, zu2) => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; zu2(); merken();
      if (a === 'weg') { el.remove(); ordnen(); }
      if (a === 'hoch') el.previousElementSibling?.before(el); if (a === 'runter') el.nextElementSibling?.after(el);
      if (a === 'raus') { const b = el._b; dateiOeffnen({ ...b, name: b.t === 'audio' ? 'Aufnahme.' + b.f.split('.')[1] : b.name || 'Foto.jpg', typ: b.typ || (b.t === 'img' ? 'image/jpeg' : 'audio/' + b.f.split('.')[1]) }); return; }
      if (/^[zs][+-]$/.test(a)) { const z = vonEl(el).z; if (a === 'z+') z.push(z[0].map(() => '')); if (a === 's+') z.forEach(r => r.push('')); if (a === 'z-' && z.length > 1) z.pop(); if (a === 's-' && z[0].length > 1) z.forEach(r => r.pop()); const n = zuEl({ ...el._b, z }); el.replaceWith(n); raster(n); }
      geaendert(true);
    });
  }

  /* ---- Sprache: Diktat und Aufnahme ---- */
  function diktat() {
    const rein = t => { if (!t || !txt) return; const z = zeile() || (letzteWahl && txt.contains(letzteWahl) && !letzteWahl.classList.contains('ein') ? letzteWahl : null) || [...txt.children].reverse().find(e => !e.classList.contains('ein')); if (!z) { dahinter({ id: NZ.kid(), t: 'p', h: esc(t) }); return; } if (z.textContent.trim()) z.append(' ' + t); else z.textContent = t; letzteWahl = z; geaendert(true); };
    if (window.PfApp) { window.pfDiktat = rein; PfApp.diktat(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { toast('Hier bitte das Mikrofon auf der Tastatur benutzen'); return; }
    const s = new SR(); s.lang = 'de-DE'; s.interimResults = true; let fertig = '';
    const bg = sheet(`<div class="grip"></div><div class="nhoer"><span class="puls">${ic('mikro', 30)}</span><p id="ndt">Sprich jetzt …</p><button class="btn full" data-f="1">Fertig</button></div>`, e => { if (e.target.closest('[data-f]')) s.stop(); });
    s.onresult = e => { fertig = [...e.results].map(r => r[0].transcript).join(' ').trim(); const p = $('#ndt', bg); if (p) p.textContent = fertig || 'Sprich jetzt …'; };
    s.onerror = e => { if (e.error !== 'aborted' && e.error !== 'no-speech') toast(e.error === 'not-allowed' ? 'Das Mikrofon ist nicht erlaubt' : 'Spracherkennung geht gerade nicht'); };
    s.onend = () => { bg.remove(); rein(fertig); }; s.start();
  }
  let aufnahmeEnde = null;
  async function aufnehmen() {
    let strom; try { strom = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast('Das Mikrofon ist nicht erlaubt'); return; }
    const n = id, typ = ['audio/mp4', 'audio/webm'].find(t => window.MediaRecorder?.isTypeSupported(t)), m = new MediaRecorder(strom, typ ? { mimeType: typ, audioBitsPerSecond: 64000 } : {}), teile = [], t0 = Date.now(); let weg = false;
    const bg = sheet(`<div class="nhoer"><span class="puls">${ic('mikro', 30)}</span><p id="nat">0:00</p><button class="btn red full" data-f="1">Aufnahme beenden</button><button class="opt" data-w="1">Verwerfen</button></div>`, e => { if (e.target.closest('[data-f]')) m.stop(); if (e.target.closest('[data-w]')) { weg = true; m.stop(); } });
    const uhr = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), p = $('#nat', bg); if (p) p.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (!bg.isConnected && m.state === 'recording') m.stop(); if (s > 2700) m.stop(); }, 300);
    aufnahmeEnde = v => { weg = weg || v; if (m.state === 'recording') m.stop(); };
    m.ondataavailable = e => { if (e.data.size) teile.push(e.data); };
    m.onstop = async () => { clearInterval(uhr); aufnahmeEnde = null; strom.getTracks().forEach(t => t.stop()); bg.remove(); if (weg || !teile.length || id !== n) return; const mt = (m.mimeType || typ || 'audio/webm').split(';')[0], blob = new Blob(teile, { type: mt }), f = await NZ.dateiNeu(n, blob, mt.includes('mp4') ? 'm4a' : 'webm'); dahinter(nBlock('audio', { f, dauer: Math.max(1, Math.round((Date.now() - t0) / 1000)), typ: mt })); };
    m.start(1000);
  }

  /* ---- Zeichnen ---- */
  function zeichenflaeche(el) {
    const b = el?._b, striche = NZ.kopie(b?.s) || [], zurueck = []; let farbe = N_STIFT[0], art2 = 'stift', dicke = 5, akt = null, finger = null;
    const o = document.createElement('div'); o.className = 'nz ' + nKlassen(rec().daten); if (/pf-(nacht|schwarz)/.test(o.className)) farbe = '#FFFFFF';
    o.innerHTML = `<header><button data-a="weg">Abbrechen</button><button data-a="undo" aria-label="Rückgängig">${ic('undo', 21)}</button><button data-a="redo" aria-label="Wiederholen">${ic('redo', 21)}</button><button data-a="ok" class="ok">Fertig</button></header><div class="fl blatt ${nKlassen(rec().daten)}" style="${esc(nZeile(rec().daten))}"><canvas></canvas></div>
      <footer><div>${N_STIFT.map(c => `<button class="fb" data-c="${c}" style="background:${c}" aria-label="Farbe"></button>`).join('')}</div><div><button data-w="stift" aria-label="Stift">${ic('stift', 22)}</button><button data-w="marker" aria-label="Marker">${ic('marker', 22)}</button><button data-w="radier" aria-label="Radierer">${ic('radier', 22)}</button><span class="tr"></span>${[3, 5, 10, 18].map(d => `<button data-d="${d}" aria-label="Dicke ${d}"><i style="width:${4 + d}px;height:${4 + d}px"></i></button>`).join('')}</div></footer>`;
    document.body.append(o); const schliessen = overlayVerlauf(() => { removeEventListener('resize', mass); o.remove(); });
    const c = $('canvas', o), x = c.getContext('2d'); let f = 1;
    const kurve = s => { const p = s.p; x.globalAlpha = s.m ? .4 : 1; x.strokeStyle = s.c; x.lineWidth = s.w * f; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(p[0] * f, p[1] * f); if (p.length < 4) x.lineTo(p[0] * f + .1, p[1] * f); for (let i = 2; i < p.length - 2; i += 2) x.quadraticCurveTo(p[i] * f, p[i + 1] * f, (p[i] + p[i + 2]) / 2 * f, (p[i + 1] + p[i + 3]) / 2 * f); if (p.length >= 4) x.lineTo(p[p.length - 2] * f, p[p.length - 1] * f); x.stroke(); };
    const malen = () => { x.clearRect(0, 0, c.width, c.height); striche.forEach(kurve); if (akt) kurve(akt); x.globalAlpha = 1; };
    function mass() { const r = c.parentNode.getBoundingClientRect(), q = Math.min(3, devicePixelRatio || 1); c.width = r.width * q; c.height = r.height * q; f = c.width / 1000; malen(); }
    const wo = e => { const r = c.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1000), Math.round((e.clientY - r.top) / r.width * 1000)]; };
    const radieren = ([px, py]) => { for (let i = striche.length - 1; i >= 0; i--) { const p = striche[i].p; for (let k = 0; k < p.length; k += 2) if (Math.hypot(p[k] - px, p[k + 1] - py) < 22 + striche[i].w / 2) { zurueck.push(['weg', i, striche.splice(i, 1)[0]]); break; } } };
    c.onpointerdown = e => { if (finger != null) return; finger = e.pointerId; try { c.setPointerCapture(e.pointerId); } catch { } const p = wo(e); if (art2 === 'radier') radieren(p); else akt = { c: farbe, w: art2 === 'marker' ? dicke * 4 : dicke, p, ...(art2 === 'marker' ? { m: 1 } : {}) }; malen(); };
    c.onpointermove = e => { if (e.pointerId !== finger) return; (e.getCoalescedEvents?.() || [e]).concat(e.getCoalescedEvents?.().length === 0 ? [e] : []).forEach(q => { const p = wo(q); if (art2 === 'radier') radieren(p); else if (akt) { const l = akt.p; if (Math.hypot(l[l.length - 2] - p[0], l[l.length - 1] - p[1]) > 3) l.push(...p); } }); malen(); };
    c.onpointerup = c.onpointercancel = e => { if (e.pointerId !== finger) return; finger = null; if (akt) { akt.id = NZ.kid(); striche.push(akt); zurueck.length = 0; akt = null; } malen(); };
    const wahl = () => { o.querySelectorAll('[data-c]').forEach(k => k.classList.toggle('on', k.dataset.c === farbe)); o.querySelectorAll('[data-w]').forEach(k => k.classList.toggle('on', k.dataset.w === art2)); o.querySelectorAll('[data-d]').forEach(k => k.classList.toggle('on', +k.dataset.d === dicke)); };
    o.addEventListener('click', e => {
      const k = e.target.closest('button'); if (!k) return; const d = k.dataset;
      if (d.c) { farbe = d.c; if (art2 === 'radier') art2 = 'stift'; } if (d.w) art2 = d.w; if (d.d) dicke = +d.d;
      if (d.a === 'undo') { const l = zurueck[zurueck.length - 1]; if (l?.[0] === 'weg') { zurueck.pop(); striche.splice(l[1], 0, l[2]); } else if (striche.length) zurueck.push(['strich', 0, striche.pop()]); }
      if (d.a === 'redo') { const l = zurueck[zurueck.length - 1]; if (l?.[0] === 'strich') striche.push(zurueck.pop()[2]); }
      if (d.a === 'weg') { schliessen(); return; }
      if (d.a === 'ok') {
        schliessen(); if (!striche.length) { if (el) { el.remove(); ordnen(); geaendert(true); } return; }
        let unten = 0, oben = 1e9; striche.forEach(s => { for (let i = 1; i < s.p.length; i += 2) { unten = Math.max(unten, s.p[i] + s.w); oben = Math.min(oben, s.p[i] - s.w); } });
        // Leeren Rand oben abschneiden
        const ab = Math.max(0, Math.round(oben - 25)); if (ab) { unten -= ab; striche.forEach(s => { s.p = s.p.map((v, i) => i % 2 ? v - ab : v); }); }
        const n = { ...(b || nBlock('zeichnung')), s: striche, hoch: Math.max(120, Math.round(unten + 25)) }; if (el?.isConnected) { const e2 = zuEl(n); el.replaceWith(e2); nachladen(); geaendert(true); } else dahinter(n); return;
      }
      wahl(); malen();
    });
    addEventListener('resize', mass); mass(); wahl();
  }
  return api;
})();
