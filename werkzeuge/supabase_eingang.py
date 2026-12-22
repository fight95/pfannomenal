"""Supabase-Eingang für die Eingangs-Aufgabe.

Der geheime Schlüssel liegt außerhalb von Repo und OneDrive in
C:\\Users\\Gmer\\.pfannomenal\\supabase.env (Zeile SUPABASE_SERVICE_KEY=...).
Das Skript gibt den Schlüssel nie aus.

  python werkzeuge/supabase_eingang.py liste                 offene Einträge als JSON
  python werkzeuge/supabase_eingang.py foto <pfad> <ziel>    Foto aus dem Eingang herunterladen
  python werkzeuge/supabase_eingang.py erledigt <id> [text] [--rezept <rezept-id>]
                                                            Eintrag als erledigt markieren
  python werkzeuge/supabase_eingang.py notizen               Rezept-Notizen, die noch nicht bearbeitet sind (JSON)
  python werkzeuge/supabase_eingang.py notiz-erledigt <rezept-id> <text>
                                                            Notiz als bearbeitet markieren (Text erscheint in der App)
  python werkzeuge/supabase_eingang.py eintraege             eigene Einkaufslisten-Einträge, die im
                                                            Wörterbuch app/data/einkauf.json fehlen

`liste` meldet zugleich den Lauf (für „Claude war zuletzt da“ in der App).
"""
import datetime, json, os, sys, urllib.request, urllib.parse

URL = 'https://wkrzcyrgswdemiyiwloz.supabase.co'
ENV = os.path.join(os.path.expanduser('~'), '.pfannomenal', 'supabase.env')


def schluessel():
    try:
        for z in open(ENV, encoding='utf-8-sig'):
            k, _, v = z.strip().partition('=')
            if k.strip() == 'SUPABASE_SERVICE_KEY' and v.strip():
                return v.strip().strip('"\'')
    except FileNotFoundError:
        pass
    sys.exit(f'Kein Schlüssel: {ENV} fehlt oder enthält keine Zeile SUPABASE_SERVICE_KEY=...')


def anfrage(pfad, methode='GET', daten=None, roh=False, prefer='return=minimal'):
    k = schluessel()
    h = {'apikey': k}
    if daten is not None:
        h['Content-Type'] = 'application/json'
        h['Prefer'] = prefer
        daten = json.dumps(daten).encode()
    req = urllib.request.Request(URL + pfad, data=daten, method=methode, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            b = r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f'Supabase-Fehler {e.code}: {e.read()[:300].decode(errors="replace")}')
    return b if roh else (json.loads(b) if b else None)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    cmd = sys.argv[1]
    if cmd == 'liste':
        jetzt = datetime.datetime.now(datetime.timezone.utc).isoformat()
        anfrage('/rest/v1/sync', 'POST', {'schluessel': '_lauf', 'wert': {'zeit': jetzt}},
                prefer='resolution=merge-duplicates,return=minimal')
        z = anfrage('/rest/v1/eingang?erledigt=eq.false&order=erstellt.asc'
                    '&select=id,erstellt,art,link,notiz,rezept_id,fotos')
        print(json.dumps(z, ensure_ascii=False, indent=1))
    elif cmd == 'foto' and len(sys.argv) == 4:
        pfad = sys.argv[2]
        if '..' in pfad or pfad.startswith('/'):
            sys.exit('Ungültiger Pfad')
        b = anfrage('/storage/v1/object/eingang/' + urllib.parse.quote(pfad), roh=True)
        os.makedirs(os.path.dirname(os.path.abspath(sys.argv[3])), exist_ok=True)
        open(sys.argv[3], 'wb').write(b)
        print(f'{len(b)} Bytes -> {sys.argv[3]}')
    elif cmd == 'erledigt' and len(sys.argv) >= 3:
        i, rest, rid = int(sys.argv[2]), sys.argv[3:], None
        if '--rezept' in rest:
            j = rest.index('--rezept'); rid = rest[j + 1] if j + 1 < len(rest) else None; rest = rest[:j] + rest[j + 2:]
            if rid and not all(c.isalnum() and c.islower() or c.isdigit() or c == '-' for c in rid):
                sys.exit('Ungültige Rezept-ID')
        daten = {'erledigt': True, 'ergebnis': (' '.join(rest) or None)}
        if rid:
            daten['rezept_id'] = rid
        anfrage(f'/rest/v1/eingang?id=eq.{i}', 'PATCH', daten)
        print(f'Eintrag {i} erledigt')
    elif cmd in ('notizen', 'notiz-erledigt'):
        z = anfrage('/rest/v1/sync?schluessel=in.(notizGesendet,_notizen,_aenderungen)&select=schluessel,wert') or []
        d = {e['schluessel']: (e.get('wert') or {}) for e in z}
        roh, status = d.get('notizGesendet') or {}, d.get('_notizen') or {}  # nur per Knopf gesendete Notizen
        notizen = {k: (v.get('text') if isinstance(v, dict) else v) for k, v in roh.items()}
        gesendet = {k: v.get('t') for k, v in roh.items() if isinstance(v, dict)}
        if cmd == 'notizen':
            def fertig(k, v):
                st = status.get(k) or {}
                if st.get('text') != v:
                    return False
                # gleicher Text nach der Erledigung nochmal gesendet: wieder offen
                t, zeit = gesendet.get(k), st.get('zeit')
                return not (t and zeit and t / 1000 > datetime.datetime.fromisoformat(zeit).timestamp())
            offen = {k: v for k, v in notizen.items() if isinstance(v, str) and v.strip() and not fertig(k, v)}
            print(json.dumps(offen, ensure_ascii=False, indent=1))
        else:
            if len(sys.argv) < 4:
                sys.exit(__doc__)
            rid = sys.argv[2]
            if rid not in notizen:
                sys.exit(f'Keine Notiz zu {rid}')
            status[rid] = {'text': notizen[rid], 'ergebnis': ' '.join(sys.argv[3:]),
                           'zeit': datetime.datetime.now(datetime.timezone.utc).isoformat()}
            anfrage('/rest/v1/sync', 'POST', {'schluessel': '_notizen', 'wert': status},
                    prefer='resolution=merge-duplicates,return=minimal')
            # Verlauf aller Änderungen (für die Liste „Rezeptänderungen“ in der App)
            verlauf = d.get('_aenderungen') or []
            verlauf.append({'rezept': rid, 'text': notizen[rid], 'gesendet': gesendet.get(rid),
                            'ergebnis': status[rid]['ergebnis'], 'zeit': status[rid]['zeit']})
            anfrage('/rest/v1/sync', 'POST', {'schluessel': '_aenderungen', 'wert': verlauf},
                    prefer='resolution=merge-duplicates,return=minimal')
            print(f'Notiz {rid} erledigt')
    elif cmd == 'eintraege':
        z = anfrage('/rest/v1/sync?schluessel=in.(manual,oft)&select=schluessel,wert') or []
        texte = set()
        for e in z:
            w = e.get('wert') or {}
            if e['schluessel'] == 'manual' and isinstance(w, list):
                texte |= {str(m.get('text', '')).strip() for m in w if isinstance(m, dict)}
            elif e['schluessel'] == 'oft' and isinstance(w, dict):
                texte |= {str(k).strip() for k in w}
        wb = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'data', 'einkauf.json')
        kompakt = lambda x: ''.join(c for c in x.lower() if c not in ' -.')
        d = json.load(open(wb, encoding='utf-8')); bekannt = {kompakt(k) for k in list(d['produkte']) + list(d['namen'])}
        print(json.dumps(sorted(t for t in texte if t and kompakt(t) not in bekannt), ensure_ascii=False))
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
