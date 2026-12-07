"""Supabase-Eingang für die Eingangs-Aufgabe.

Der geheime Schlüssel liegt außerhalb von Repo und OneDrive in
C:\\Users\\Gmer\\.pfannomenal\\supabase.env (Zeile SUPABASE_SERVICE_KEY=...).
Das Skript gibt den Schlüssel nie aus.

  python werkzeuge/supabase_eingang.py liste                 offene Einträge als JSON
  python werkzeuge/supabase_eingang.py foto <pfad> <ziel>    Foto aus dem Eingang herunterladen
  python werkzeuge/supabase_eingang.py erledigt <id> [text]  Eintrag als erledigt markieren
"""
import json, os, sys, urllib.request, urllib.parse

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


def anfrage(pfad, methode='GET', daten=None, roh=False):
    k = schluessel()
    h = {'apikey': k}
    if daten is not None:
        h['Content-Type'] = 'application/json'
        h['Prefer'] = 'return=minimal'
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
        i = int(sys.argv[2])
        anfrage(f'/rest/v1/eingang?id=eq.{i}', 'PATCH',
                {'erledigt': True, 'ergebnis': (' '.join(sys.argv[3:]) or None)})
        print(f'Eintrag {i} erledigt')
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
