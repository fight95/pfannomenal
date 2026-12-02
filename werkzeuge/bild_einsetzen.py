"""Lädt ein erzeugtes Bild (fal-URL) herunter und setzt es als Rezeptbild ein.
Aufruf: python werkzeuge/bild_einsetzen.py <rezept-id> <export-url>
Speichert app/bilder/rezepte/<id>.jpg (1200x900) und eine 400px-Vorschau zum Prüfen im Scratchpad."""
import sys, os, io, json, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rid, url = sys.argv[1], sys.argv[2]
data = urllib.request.urlopen(url, timeout=60).read()
im = Image.open(io.BytesIO(data)).convert('RGB')
w, h = im.size
# auf 4:3 zuschneiden, falls nötig
if abs(w / h - 4 / 3) > 0.01:
    nw = min(w, int(h * 4 / 3)); nh = int(nw * 3 / 4)
    im = im.crop(((w - nw) // 2, (h - nh) // 2, (w - nw) // 2 + nw, (h - nh) // 2 + nh))
im.resize((1200, 900), Image.LANCZOS).save(os.path.join(ROOT, 'app', 'bilder', 'rezepte', rid + '.jpg'), quality=82, optimize=True, progressive=True)
vor = os.environ.get('VORSCHAU_DIR')
if vor:
    im.resize((400, 300)).save(os.path.join(vor, rid + '.jpg'))
st = os.path.join(ROOT, 'werkzeuge', 'eingang-status.json')
s = json.load(open(st, encoding='utf-8'))
s['ohne_bild'] = [x for x in s['ohne_bild'] if x != rid]
json.dump(s, open(st, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(rid, 'ok', (w, h), 'noch ohne Bild:', len(s['ohne_bild']))
