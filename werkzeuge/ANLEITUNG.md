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
  "kategorie": "Hauptgerichte | Beilagen | Suppen | Salate | Saucen | Brot | Backen | Desserts | Frühstück | Getränke | Gewürze",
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

## 2b. Rezept-Tabelle (Feld `tabelle`)
Jedes Rezept bekommt zusätzlich eine Tabellen-Ansicht (Zutaten links, Arbeitsschritte als Kästen rechts daneben, von links nach rechts zu lesen). Ausnahmen: Rechner-Rezepte (`rechner`) und reine Mehrtages-Abläufe wie „Sauerteig ansetzen“ bekommen keine.
`tabelle` ist eine Liste von Teilen. Ein Rezept mit Gruppen (Soße, Béchamel, …) bekommt pro Gruppe einen Teil, dazu oft einen Teil „Zusammensetzen“.
```json
"tabelle": [{"titel": "Soße", "kopf": ["Ofen auf 180 °C"], "zeilen": [7, 0, 1, "Soße von oben"],
  "zellen": ["0-1 1 Hack anbraten", "0-3 2 köcheln ⏱30 * Fußnote mit Details", "0-3 3! backen ⏱35"]}]
```
- `zeilen`: Reihenfolge der Zeilen. Eine Zahl ist der Index in `zutaten`. Ein Text ist eine freie Zeile, z. B. ein vorheriger Teil. Jede Zutat genau einmal über alle Teile.
- `zellen`: `"<von>-<bis> <spalte>[+<breite>][!] <Text>"`. Zeilen zählen ab 0, Spalten ab 1. `!` markiert den letzten Schritt (dunkel). `⏱15` wird ein Timer-Knopf. Was nach ` * ` steht, wird eine Fußnote mit Sternchen unter der Tabelle (für Details, die nicht in den Kasten passen). Leere Stellen bleiben frei.
- `kopf` und `fuss`: Zeilen über die ganze Breite, z. B. „Ofen vorheizen“.
- Kästen kurz halten (2–5 Wörter), höchstens 5 Spalten pro Teil, damit es hochkant aufs Handy passt.
- `python werkzeuge/build.py` prüft die Tabellen und meldet Fehler als „Tabelle <id>: …“ (fehlende/doppelte Zutaten, Überlappungen). Diese immer beheben.

## 2c. Nährwerte
`build.py` berechnet Kalorien und Nährwerte (je 100 g und je Portion) samt Ampel automatisch aus den Zutaten über `werkzeuge/naehrwerte.py`. Meldet der Build „Kalorien <id>: ohne Werte für …“, die Zutat in `TAB` von naehrwerte.py ergänzen (Werte je 100 g: kcal, Fett, ges. FS, KH, Zucker, Ballaststoffe, Eiweiß, Salz).
Stehen Hauptzutaten ohne Menge im Rezept (z. B. „Reis“, „Garnelen“), im Rezept `"nw_schaetz": {"<Index>": <Gramm>}` mit üblichen Mengen eintragen. Quellwasser, das nicht in der Zutatenliste steht (Reis, Nudeln, Linsen), als `"Wasser": <Gramm>` dazu. Bei starkem Wasserverlust (z. B. Pommes) `"nw_ausbeute": 0.55`.

## 2d. Region (Startseite „Nach Region“)
- Hauptgerichte und Suppen bekommen `"region"`: `deutsch` (Deutsche Küche, auch Schwaben und Alpen), `asien`, `italien` oder `balkan`. Ohne Region erscheint das Gericht nur unter „Nach Art“.
- Beilagen und Salate bekommen `"regionen": ["deutsch", …]`. Passende Beilagen stehen in der Auswahl „Beilage dazu“ weiter vorne; `passt_dazu` zählt noch stärker.
- Neue Region: in `REGION` in app/js/app.js eintragen und ein Cover `entwuerfe/buecher/A/r-<key>.png` (1536 × 1024, Azulejo-Buch, über Codex) anlegen. Jede Region ist ein großes Buch. Cover-Hintergrund mit `python werkzeuge/buch_freistellen.py 30` entfernen.

## 3. Bild (Stil P5 „Wabi-Sabi“, immer gleich)
fal-Konnektor, Modell `meta/muse-image/text-to-image` (0,01 $ pro Bild), `aspect_ratio` "4:3", `output_format` "jpeg". Reicht das Ergebnis nicht, einmal mit `microsoft/mai-image-2.7/text-to-image` (`image_size` "landscape_4_3") erzeugen. Nano Banana Pro oder GPT Sunburst nur, wenn der User zugestimmt hat. Prompt-Vorlage:
> `<Gericht mit kurzer Beschreibung>` in/auf einer rauen handgemachten graublauen Wabi-Sabi-Keramikschale (bzw. -teller), leicht schräg von der Seite fotografiert, vor einer cremefarbenen Lehmputzwand, warmes seitliches Licht, ruhige Stimmung, minimalistisch japanisch, realistisches Food-Foto, keine Schrift

Die Bild-URL aus dem Ergebnis direkt mit `python werkzeuge/bild_einsetzen.py <id> "<url>"` einsetzen. Das Skript verkleinert das Bild auf 1200 × 900 und legt es als `app/bilder/rezepte/<id>.jpg` ab.

## 4. Bauen und veröffentlichen
```
python werkzeuge/build.py
git add -A && git commit -m "Rezept: <Titel>" && git push
```
Die Issue-Nummer in `werkzeuge/eingang-status.json` unter "erledigt" eintragen. Die geplante Aufgabe „pfannomenal-eingang“ (täglich 8, 12, 16, 20, 22 Uhr) arbeitet den Eingang automatisch ab.

## 2e. Rezept-Notizen
- Das Feld „Meine Notizen“ im Rezept wird unter dem Sync-Schlüssel `notizen` ({rezept-id: text}) zwischen beiden Nutzern abgeglichen.
- Gesendet wird eine Notiz erst mit dem Knopf „An Claude senden“ (Sync-Schlüssel `notizGesendet`). `python werkzeuge/supabase_eingang.py notizen` zeigt unbearbeitete gesendete Notizen, `notiz-erledigt <id> "<was geändert>"` markiert sie (Schlüssel `_notizen`); die App zeigt den Text unter der Notiz.

- Seite „Neu“ zeigt unter „Rezeptänderungen“ offene gesendete Notizen und eingeklappt alle erledigten. `notiz-erledigt` schreibt dafür jeden Eintrag zusätzlich in den Verlauf `_aenderungen`.
