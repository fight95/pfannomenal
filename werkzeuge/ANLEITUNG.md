# Rezept einpflegen (Arbeitsanleitung für Claude)

## 1. Quelle lesen
- Links im Chrome des Users öffnen (Claude in Chrome) und Rezept, Zutaten, Schritte und Kommentare/Tipps lesen.
- Fotos aus Kochbüchern oder handgeschriebene Rezepte abschreiben. Das Originalfoto unter `app/bilder/original/<id>.jpg` ablegen und im Rezept als `"originalfoto"` eintragen.
- Schritte und Tipps **in eigenen Worten** schreiben, nichts wörtlich kopieren.

## 2. Rezeptdatei `app/data/rezepte/<id>.json`
```json
{
  "id": "kleinbuchstaben-mit-bindestrich",
  "titel": "…", "untertitel": "…",
  "kategorie": "Hauptgerichte | Beilagen | Suppen | Salate | Saucen | Backen | Desserts | Frühstück | Pizza | Getränke | Grundrezepte",
  "tags": ["…"],
  "quelle": { "name": "chefkoch.de (autor)", "url": "…", "bewertung": "4,8 / 5 (2427)" },
  "portionen": 4,
  "form": "Springform 26 cm (optional, nur bei Backrezepten)",
  "zeiten": { "arbeit": 15, "kochen": 30, "gesamt": 45 },
  "schwierigkeit": "einfach | normal | anspruchsvoll",
  "zutaten": [ { "menge": 200, "einheit": "g", "name": "Mehl", "hinweis": "Type 405", "abteilung": "Konserven & Vorrat" } ],
  "schritte": [ { "text": "…", "timer_min": 10 } ],
  "tipps": ["… (aus Kommentaren zusammengefasst)"],
  "passt_dazu": [ { "typ": "Beilage", "name": "Reis", "id": "reis-optional-wenn-im-kochbuch" } ],
  "hinzugefuegt": "JJJJ-MM-TT"
}
```
- Einheiten: `g`, `ml`, `Stk.`, `EL`, `TL`, `Prise`, `Bund`, `Dose`, `Pck.`. Liter und Kilo immer als ml/g speichern.
- `menge: null` für „nach Geschmack“.
- Abteilungen (Einkaufsliste): Obst & Gemüse, Fleisch, Fisch, Kühlregal, Tiefkühl, Brot & Backwaren, Konserven & Vorrat, Gewürze, Getränke, Sonstiges.
- „Passt dazu“: Wenn das passende Gericht im Kochbuch ist, `id` setzen. Die App zeigt die Verknüpfung dann in beiden Rezepten.

## 3. Bild (Stil P5 „Wabi-Sabi“, immer gleich)
Canva `generate-image`, Seitenverhältnis `LANDSCAPE_4_3`, Prompt-Vorlage:
> `<Gericht mit kurzer Beschreibung>` in/auf einer rauen handgemachten graublauen Wabi-Sabi-Keramikschale (bzw. -teller), leicht schräg von der Seite fotografiert, vor einer cremefarbenen Lehmputzwand, warmes seitliches Licht, ruhige Stimmung, minimalistisch japanisch, realistisches Food-Foto, keine Schrift

Volle Auflösung: `create-design` mit dem Medien-ID als Referenz („nur das Foto vollflächig, keine Texte“), dann `export-design` als JPG (Breite 1600) herunterladen und auf 1200 × 900 verkleinern → `app/bilder/rezepte/<id>.jpg`.

## 4. Bauen und veröffentlichen
```
python werkzeuge/build.py
git add -A && git commit -m "Rezept: <Titel>" && git push
```
Die Issue-Nummer in `werkzeuge/eingang-status.json` unter "erledigt" eintragen. Die geplante Aufgabe „pfannomenal-eingang“ (täglich 8, 12, 16, 20, 22 Uhr) arbeitet den Eingang automatisch ab.
