# Pfannomenal 料

Mein persönliches Kochbuch als Web-App: Rezepte, Wochenplan, Einkaufsliste, Kochmodus, Pizzateig-Rechner und Einheiten-Umrechner. Funktioniert offline und lässt sich auf iPhone und Android zum Home-Bildschirm hinzufügen.

- **App:** `app/` (reines HTML, CSS und JavaScript, kein Framework)
- **Rezepte:** `app/data/rezepte/<id>.json`, ein Rezept pro Datei
- **Bilder:** `app/bilder/rezepte/<id>.jpg` (1200 × 900)
- **Build:** `python werkzeuge/build.py` fasst alles zu `app/data/rezepte.json` zusammen und aktualisiert den Offline-Speicher
- **Veröffentlichung:** jeder Push auf `main` geht über GitHub Actions auf GitHub Pages

Neue Rezepte kommen über „Neu“ in der App in den Eingang (GitHub-Issues mit Label `rezept`). Wie ein Rezept eingepflegt wird, steht in [werkzeuge/ANLEITUNG.md](werkzeuge/ANLEITUNG.md).
