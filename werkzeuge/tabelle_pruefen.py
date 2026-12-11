"""Prüft die Rezept-Tabellen (Feld "tabelle" in den Rezept-JSONs).
Format je Teil: {"titel"?, "kopf"?: [..], "zeilen": [Zutat-Index | "freier Text"], "zellen": ["r0-r1 c+cs! Text ⏱min * Fußnote"], "fuss"?: [..]}
Wird von build.py aufgerufen; gibt eine Liste von Warnungen zurück."""
import re
ZELLE = re.compile(r'^(\d+)(?:-(\d+))?\s+(\d+)(?:\+(\d+))?(!?)\s+(.*)$')

def pruefe(r):
    w, gesehen = [], []
    for ti, t in enumerate(r.get('tabelle') or []):
        n = len(t.get('zeilen', []))
        for z in t['zeilen']:
            if isinstance(z, int):
                if not 0 <= z < len(r['zutaten']): w.append(f'Teil {ti}: Zutat {z} gibt es nicht')
                gesehen.append(z)
        belegt = {}
        for c in t.get('zellen', []):
            m = ZELLE.match(c)
            if not m: w.append(f'Teil {ti}: Zelle unlesbar: {c}'); continue
            r0, r1, col, cs = int(m[1]), int(m[2] or m[1]), int(m[3]), int(m[4] or 1)
            if r1 >= n or r0 > r1 or col < 1: w.append(f'Teil {ti}: Zelle außerhalb: {c}')
            for y in range(r0, r1 + 1):
                for x in range(col, col + cs):
                    if (y, x) in belegt: w.append(f'Teil {ti}: Überlappung {c!r} mit {belegt[(y, x)]!r}')
                    belegt[(y, x)] = c
    if r.get('tabelle'):
        fehlt = [r['zutaten'][i]['name'] for i in range(len(r['zutaten'])) if i not in gesehen]
        doppelt = sorted({r['zutaten'][i]['name'] for i in gesehen if gesehen.count(i) > 1})
        if fehlt: w.append('fehlt in Tabelle: ' + ', '.join(fehlt))
        if doppelt: w.append('doppelt in Tabelle: ' + ', '.join(doppelt))
    return w
