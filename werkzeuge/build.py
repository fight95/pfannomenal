"""Pfannomenal – Build
Fasst alle Rezepte aus app/data/rezepte/*.json zu app/data/rezepte.json zusammen,
erzeugt fehlende Vorschaubilder und schreibt app/sw.js mit neuer Version.
Aufruf:  python werkzeuge/build.py
"""
import hashlib, json, glob, os, datetime
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import naehrwerte, tabelle_pruefen
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, 'app')
PFLICHT = ['id', 'titel', 'kategorie', 'portionen', 'zutaten', 'schritte']

def main():
    rezepte, bilder = [], []
    for f in sorted(glob.glob(os.path.join(APP, 'data', 'rezepte', '*.json'))):
        r = json.load(open(f, encoding='utf-8'))
        fehlt = [k for k in PFLICHT if k not in r]
        if fehlt:
            raise SystemExit(f'{os.path.basename(f)}: es fehlt {fehlt}')
        jpg = f"bilder/rezepte/{r['id']}.jpg"
        if os.path.exists(os.path.join(APP, jpg)):
            thumb = f"bilder/rezepte/{r['id']}.thumb.jpg"
            tp = os.path.join(APP, thumb)
            if not os.path.exists(tp):
                Image.open(os.path.join(APP, jpg)).convert('RGB').resize((240, 180), Image.LANCZOS).save(tp, quality=80)
            r['bild'], r['thumb'] = jpg, thumb
            bilder += [jpg, thumb]
        else:
            print(f"Hinweis: kein Bild für {r['id']}")
            r['bild'] = r['thumb'] = 'icons/icon-512.png'
        if r.get('originalfoto'):
            bilder.append(r['originalfoto'])
        k, basis, fehlt = naehrwerte.kcal(r)
        if k:
            r['kcal'], r['kcal_basis'] = k, basis
        nw = naehrwerte.naehr(r)
        if nw:
            r['nw'] = nw
        if fehlt:
            print(f"Kalorien {r['id']}: ohne Werte für {', '.join(fehlt)}")
        for w in tabelle_pruefen.pruefe(r):
            print(f"Tabelle {r['id']}: {w}")
        rezepte.append(r)
    ids = {r['id'] for r in rezepte}
    for r in rezepte:
        for p in r.get('passt_dazu', []):
            if p.get('id') and p['id'] not in ids:
                print(f"Hinweis: {r['id']} verweist auf unbekanntes Rezept {p['id']}")
    # Kategorie-Icons offline mitnehmen
    kat = os.path.join(APP, 'icons', 'kat')
    if os.path.isdir(kat):
        bilder += sorted('icons/kat/' + f for f in os.listdir(kat) if f.endswith('.png'))
    bilder.append('bilder/washi.jpg')
    bilder += sorted('bilder/muster/' + f for f in os.listdir(os.path.join(APP, 'bilder', 'muster')))
    # Handwerk-Dōjō: Buchbilder (rekursiv) und Buchinhalte offline mitnehmen
    for wurzel in ('bilder/dojo', 'data/dojo', 'bilder/heft', 'bilder/neu', 'bilder/buecher', 'bilder/notizbuch', 'fonts'):
        for d, _, fs in os.walk(os.path.join(APP, wurzel)):
            bilder += sorted(os.path.relpath(os.path.join(d, f), APP).replace(os.sep, '/') for f in fs)
    version = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    einkauf = json.load(open(os.path.join(APP, 'data', 'einkauf.json'), encoding='utf-8'))
    json.dump({'version': version, 'rezepte': rezepte, 'einkauf': einkauf}, open(os.path.join(APP, 'data', 'rezepte.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    sw = open(os.path.join(ROOT, 'werkzeuge', 'sw.template.js'), encoding='utf-8').read()
    # Pro Datei ein kurzer Inhalts-Hash: das Handy lädt bei Updates nur geänderte Dateien neu
    hashes = {}
    for b in bilder:
        f = os.path.join(APP, b.replace('/', os.sep))
        if os.path.isfile(f):
            hashes[b] = hashlib.md5(open(f, 'rb').read()).hexdigest()[:10]
    sw = sw.replace('__BUILD__', version).replace('__IMAGES__', json.dumps(hashes))
    open(os.path.join(APP, 'sw.js'), 'w', encoding='utf-8').write(sw)
    print(f'{len(rezepte)} Rezepte, {len(bilder)} Bilder, Version {version}')

if __name__ == '__main__':
    main()
