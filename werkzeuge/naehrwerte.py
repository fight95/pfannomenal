"""Schätzt Nährwerte aus den Zutaten (Richtwerte je 100 g aus gängigen Nährwerttabellen).
Wird von build.py aufgerufen:
  kcal(rezept)  -> (kcal_pro_portion | None, basis, fehlend)
  naehr(rezept) -> {'g': [8 Werte je 100 g], 'p': [8 Werte je Portion/Stück] | None, 'pl': 'Portion'|'Stück'|…, 'amp': 'ggor'} | None
Reihenfolge der 8 Werte: kcal, Fett, ges. Fettsäuren, Kohlenhydrate, Zucker, Ballaststoffe, Eiweiß, Salz.
Neue Zutaten in TAB ergänzen (erster passender Eintrag gewinnt, Muster = Regex auf den Namen, klein geschrieben).
Jede Zeile: Muster, (kcal, Fett, ges. FS, KH, Zucker, Ballaststoffe, Eiweiß, Salz), Gramm je Stück, Gramm je EL, Dichte g/ml"""
import re

N0 = (0, 0, 0, 0, 0, 0, 0, 0)
TAB = [
    (r'zuckerschoten|zuckererbsen', (42, .2, 0, 6, 4, 2.6, 3, 0), 8, 15, 1),
    # Salz zuerst (auch in „Salz und Pfeffer“)
    (r'kräutersalz|selleriesalz|salz', (0, 0, 0, 0, 0, 0, 0, 100), 1, 18, 1),
    (r'glutamat|msg', (0, 0, 0, 0, 0, 0, 0, 31), 1, 10, 1),
    # 0 kcal / vernachlässigbar
    (r'^wasser|mineralwasser|eiswürfel|gurkenwasser|vegeta-wasser|lorbeer|zimtstange|sternanis|kardamom|vanilleschote|rosmarin|salbei|thymian|kaffirlimette|galgant|zitronengras|pfeffer|muskat|natron|backpulver|küchengarn|oregano|kreuzkümmel|chilipulver|^curry$|^zimt|nelken|acerola|majoran', N0, 1, 7, 1),
    (r'paprikapulver|currypulver|zwiebelpulver|knoblauchpulver', (330, 13, 2, 54, 10, 35, 14, .1), 1, 7, 1),
    (r'^paprika', (30, .3, .1, 6, 4.2, 2, 1, 0), 150, 15, 1),
    (r'sesamsamen|^sesam$', (570, 50, 7, 12, .3, 12, 18, 0), 1, 9, 1),
    (r'currypaste', (120, 6, 1, 12, 5, 3, 2, 8), 1, 16, 1),
    (r'misopaste', (200, 6, 1, 26, 6, 5, 12, 12), 1, 18, 1),
    (r'tahin', (600, 54, 7.5, 10, .5, 9, 18, .1), 1, 15, 1),
    # Fette & Öle
    (r'butterschmalz|schmalz', (900, 99.5, 62, 0, 0, 0, 0, 0), 1, 13, .92),
    (r'halbfettmargarine', (360, 39, 12, .5, .5, 0, .2, .6), 1, 14, 1),
    (r'butterflöckchen|^butter|margarine|^rama$', (740, 82, 50, .6, .6, 0, .7, .05), 1, 15, 1),
    (r'frittier|zum ausbacken|fett zum', (884, 100, 11, 0, 0, 0, 0, 0), 1, 13, .92),
    (r'sesamöl|olivenöl|rapsöl|sonnenblumenöl|pflanzenöl|öl', (884, 100, 11, 0, 0, 0, 0, 0), 1, 13, .92),
    # Milchprodukte, Käse & Eier
    (r'cremefine', (160, 15, 10, 4, 3, 0, 2.5, .1), 1, 15, 1),
    (r'crème fraîche', (290, 30, 20, 2.5, 2.5, 0, 2.4, .1), 1, 15, 1),
    (r'schlagsahne|^sahne', (300, 30, 19, 3.3, 3.3, 0, 2.4, .08), 1, 15, 1),
    (r'schmand', (240, 24, 15, 3.5, 3.5, 0, 2.8, .1), 1, 18, 1),
    (r'frischkäse', (250, 24, 15, 3, 3, 0, 5.5, .8), 1, 18, 1),
    (r'quark', (70, .3, .2, 4, 4, 0, 12, .1), 1, 18, 1),
    (r'parmesan', (390, 28, 18, 0, 0, 0, 32, 1.6), 1, 6, 1),
    (r'mozzarella', (260, 22, 15, .5, .5, 0, 17, .5), 125, 15, 1),
    (r'romadur', (290, 22, 14, 0, 0, 0, 21, 2.5), 1, 15, 1),
    (r'bergkäse', (400, 32, 20, 0, 0, 0, 28, 1.3), 1, 6, 1),
    (r'streukäse|käse', (350, 27, 17, 0, 0, 0, 26, 1.5), 1, 6, 1),
    (r'kondensmilch', (130, 7.5, 4.5, 10, 10, 0, 6.5, .3), 1, 15, 1),  # ungesüßt
    (r'béchamel', (130, 8, 5, 9, 4, .3, 4, .7), 1, 15, 1),
    (r'vollmilch|^milch', (64, 3.5, 2.2, 4.8, 4.8, 0, 3.3, .1), 1, 15, 1.03),
    (r'eierlikör', (280, 6, 1.5, 26, 26, 0, 3.5, .1), 1, 15, 1),
    (r'eigelb', (330, 30, 9, .3, .3, 0, 16, .15), 18, 15, 1),
    (r'^eiweiß', (50, .2, 0, .7, .7, 0, 11, .45), 33, 15, 1),
    (r'^ei$|^eier', (155, 11, 3, .7, .7, 0, 13, .35), 55, 15, 1),
    (r'mayonnaise', (680, 75, 6, 1.5, 1, 0, 1.1, 1.5), 1, 15, 1),
    # Essig vor Reis (Reisessig)
    (r'essig', (20, 0, 0, .6, .6, 0, 0, 0), 1, 15, 1),
    # Grund-Beilagen (2026-12-12)
    (r'basmatireis|jasminreis|langkornreis', (350, .6, .2, 78, .1, 1.4, 7, 0), 1, 12, 1),
    (r'couscous', (360, 1.5, .3, 72, 1, 5, 12, 0), 1, 12, 1),
    (r'polenta|maisgrieß', (360, 1.5, .2, 77, 1, 4, 8, 0), 1, 12, 1),
    (r'knödelbrot', (260, 2, .5, 50, 3, 3, 8, 1.2), 1, 8, 1),
    (r'ajvar', (90, 6, .8, 7, 6, 2, 1.5, 1.2), 1, 15, 1),
    (r'pak choi', (13, .2, 0, 1.2, 1, 1, 1.5, .1), 150, 15, 1),
    (r'kopfsalat|eichblatt|blattsalat', (13, .2, 0, 1.1, 1, 1.4, 1.3, 0), 250, 15, 1),
    (r'radieschen', (16, .1, 0, 2, 2, 1.6, 1, 0), 15, 15, 1),
    (r'rotkohl', (25, .2, 0, 3.5, 3.3, 2.5, 1.5, 0), 1000, 15, 1),
    (r'^äpfel|^apfel$', (55, .2, 0, 13, 10, 2, .3, 0), 150, 15, 1),
    (r'preiselbeeren', (190, .3, 0, 45, 42, 2, .3, 0), 1, 20, 1),
    # Getreide, Mehl, Zucker, Backzutaten
    (r'reismehl', (360, 1, .3, 80, .1, 2, 6, 0), 1, 9, 1),
    (r'vollkorn|roggen', (325, 1.8, .3, 63, 1, 10, 9.5, 0), 1, 9, 1),
    (r'mehl', (350, 1.2, .2, 72, .5, 4, 10, 0), 1, 9, 1),
    (r'mondamin|maisstärke|speisestärke|kartoffelstärke|saucenbinder', (350, .1, 0, 86, 0, .9, .3, 0), 1, 9, 1),
    (r'puddingpulver|vanillepudding', (350, .1, 0, 85, 1, .3, .3, .4), 37, 9, 1),
    (r'vanillezucker', (400, 0, 0, 100, 100, 0, 0, 0), 8, 12, 1),
    (r'xucker', (240, 0, 0, 100, 0, 0, 0, 0), 1, 15, 1),
    (r'puderzucker|traubenzucker|rohrzucker|palmzucker|^zucker', (400, 0, 0, 100, 100, 0, 0, 0), 1, 15, 1),
    (r'honig', (305, 0, 0, 80, 75, 0, .4, 0), 1, 21, 1.4),
    (r'marmelade|konfitüre', (250, .1, 0, 60, 58, 1, .4, 0), 1, 20, 1),
    (r'kuvertüre', (530, 33, 20, 46, 40, 10, 7, 0), 1, 10, 1),
    (r'zitronenschale', (50, .3, 0, 16, 4, 10, 1.5, 0), 1, 6, 1),
    (r'sirup', (300, .1, 0, 75, 68, 0, 0, 0), 1, 20, 1.3),
    (r'kakaopulver', (360, 21, 13, 11, 1, 30, 20, .1), 1, 7, 1),
    (r'schokostückchen', (530, 32, 15, 50, 45, 6, 7, 0), 1, 10, 1),
    (r'pinienkerne', (670, 68, 5, 4, 3.6, 4, 14, 0), 1, 8, 1),
    (r'erdnüsse|erdnuss', (590, 49, 7, 13, 4, 8, 25, .5), 1, 9, 1),
    (r'walnüsse|haselnüsse|mandeln', (650, 62, 5, 7, 4, 8, 15, 0), 1, 8, 1),
    (r'rosinen', (300, .5, .1, 68, 59, 4, 3, 0), 1, 10, 1),
    (r'schokostreusel|streusel|glasur|zuckerguss', (450, 15, 9, 75, 70, 2, 3, .1), 1, 10, 1),
    (r'frischhefe', (100, 1.2, .2, 1, 0, 6, 16, .05), 42, 10, 1),
    (r'hefe', (325, 4.6, .6, 10, 0, 26, 40, .1), 7, 10, 1),
    (r'sauerteig|anstellgut', (180, .8, .1, 36, .5, 5, 4.5, 0), 1, 20, 1),
    (r'joghurt', (65, 3.5, 2.3, 4, 4, 0, 3.5, .1), 1, 15, 1),
    (r'sonnenblumenkerne|kürbiskerne|saaten', (580, 49, 5, 12, 2, 9, 24, 0), 1, 9, 1),
    (r'paniermehl|semmelbrösel', (370, 2, .5, 72, 4, 5, 11, 1.2), 1, 8, 1),
    (r'altes brot|brötchen', (260, 1.5, .3, 52, 3, 3, 9, 1.2), 60, 8, 1),
    (r'backmalz', (330, 1, .2, 70, 40, 7, 10, 0), 1, 10, 1),
    (r'frühlingsrollenteig', (290, 1, .2, 60, 1, 2, 9, 1), 15, 15, 1),
    (r'glasnudeln', (90, 0, 0, 22, 0, .3, 0, 0), 1, 10, 1),  # gekocht
    (r'reisbandnudeln|reisnudeln', (360, .6, .2, 80, 0, 1.6, 6, .1), 1, 10, 1),
    (r'lasagneplatten|^nudeln|ramen-nudeln', (350, 1.5, .3, 70, 3, 3, 12, 0), 1, 10, 1),
    (r'^reis', (350, .6, .2, 78, .1, 1.4, 7, 0), 1, 12, 1),
    (r'rote linsen|^linsen', (340, 1.5, .2, 50, 2, 13, 24, 0), 1, 12, 1),
    # Fleisch & Fisch
    (r'roastbeef|rinderfilet|rinderrouladen', (130, 4, 1.8, 0, 0, 0, 22, .15), 180, 15, 1),
    (r'schweinefilet', (110, 2, .7, 0, 0, 0, 22, .15), 1, 15, 1),
    (r'rindfleisch', (150, 6.5, 2.8, 0, 0, 0, 21, .15), 1, 15, 1),
    (r'hackfleisch', (250, 20, 8, 0, 0, 0, 18, .2), 1, 15, 1),
    (r'brät', (270, 24, 9, .5, 0, 0, 14, 1.8), 1, 15, 1),
    (r'hähnchenschlegel', (180, 11, 3, 0, 0, 0, 19, .2), 200, 15, 1),
    (r'hähnchenfleisch', (160, 6, 1.7, 0, 0, 0, 26, .2), 1, 15, 1),
    (r'steak', (220, 15, 6, 0, 0, 0, 21, .15), 200, 15, 1),
    (r'hähnchenbrust|hähnchenbrüste', (110, 1.5, .4, 0, 0, 0, 23, .15), 220, 15, 1),
    (r'speck', (400, 38, 14, 0, 0, 0, 15, 3.5), 20, 15, 1),
    (r'putenschinken', (110, 3, 1, 1, 1, 0, 20, 2.5), 15, 15, 1),
    (r'wiener würstchen', (270, 24, 9, .5, .5, 0, 12, 2), 50, 15, 1),
    (r'garnelen', (85, 1, .2, 0, 0, 0, 19, .6), 15, 15, 1),
    (r'^fleisch$', (150, 7, 2.5, 0, 0, 0, 21, .2), 1, 15, 1),
    (r'zander|fischfilet', (85, .7, .2, 0, 0, 0, 19, .15), 1, 15, 1),
    (r'tofu', (150, 9, 1.5, 1.5, .5, 1, 16, 1.2), 1, 15, 1),
    # Saucen & Würzen
    (r'austernsauce', (120, .3, 0, 25, 15, .3, 2.5, 11), 1, 18, 1.2),
    (r'dunkle sojasoße|sojasauce|sojasoße', (60, 0, 0, 6, 1, 0, 8, 15), 1, 16, 1.1),
    (r'fischsauce', (35, 0, 0, 3, 3, 0, 5, 24), 1, 18, 1.2),
    (r'worcester', (80, 0, 0, 19, 10, 0, 0, 4), 1, 15, 1),
    (r'ketchup', (110, .1, 0, 25, 23, .3, 1.2, 1.8), 1, 17, 1),
    (r'chilisoße', (200, .2, 0, 48, 45, 1, .5, 2), 1, 17, 1),
    (r'tomatenmark', (80, .5, .1, 13, 11, 3, 4.5, .3), 1, 17, 1),
    (r'senf', (90, 5, .3, 4, 3, 3, 6, 4), 1, 15, 1),
    (r'tamarinde', (240, .6, .3, 57, 40, 5, 3, .1), 1, 18, 1),
    (r'gemüsebrühepulver|vegeta|brühwürfel', (200, 8, 5, 25, 12, 1, 8, 50), 10, 8, 1),
    (r'brühe|fond', (5, .2, .1, .4, .2, 0, .5, .8), 1, 15, 1),
    (r'portwein', (160, 0, 0, 12, 12, 0, .2, 0), 1, 15, 1),
    (r'kirschwasser', (230, 0, 0, 0, 0, 0, 0, 0), 1, 15, 1),
    (r'rotwein|weißwein', (75, 0, 0, 2.5, .6, 0, .1, 0), 1, 15, 1),
    (r'kokosnussmark', (660, 64, 57, 10, 7, 9, 7, .05), 1, 15, 1),
    (r'kokosmilch', (190, 19, 17, 3, 2, 0, 2, .05), 1, 15, 1),
    (r'kokoswasser', (20, 0, 0, 4.5, 4, 0, .2, .05), 1, 15, 1),
    (r'tomatensauce', (50, 1.5, .2, 7, 5, 1, 1.5, .9), 1, 15, 1),
    # Obst & Gemüse
    (r'kartoffel', (75, .1, 0, 15, .8, 2, 2, 0), 150, 15, 1),
    (r'hokkaido|kürbis', (40, .2, 0, 8, 4, 2, 1.5, 0), 1000, 15, 1),
    (r'sauerkraut', (20, .3, 0, 1, .5, 2.5, 1.5, .8), 1200, 15, 1),
    (r'erbsen-möhren', (60, .4, .1, 9, 4, 4, 3.5, 0), 1, 15, 1),
    (r'karotte|möhre', (40, .2, 0, 7, 5, 3, 1, .1), 80, 15, 1),
    (r'erbsen', (80, .5, .1, 12, 5, 5, 6, 0), 1, 15, 1),
    (r'mais', (90, 1.2, .2, 16, 5, 2.5, 3, .5), 1, 15, 1),
    (r'frühlingszwiebel|schnittknoblauch', (30, .2, 0, 4.5, 2.5, 2, 1.8, 0), 15, 15, 1),
    (r'zwiebeln, groß', (40, .1, 0, 8, 5, 1.5, 1.2, 0), 150, 15, 1),
    (r'schalotten, groß', (40, .1, 0, 8, 5, 1.5, 1.2, 0), 50, 15, 1),
    (r'schalotte', (40, .1, 0, 8, 5, 1.5, 1.2, 0), 30, 15, 1),
    (r'zwiebel', (40, .1, 0, 8, 5, 1.5, 1.2, 0), 100, 15, 1),
    (r'petersilie|koriander|dill|minze|schnittlauch|salatkräuter|kerbel|basilikum|kräuter', (40, .7, .1, 5, 1, 3.5, 3, 0), 1, 4, 1),
    (r'knoblauch', (140, .1, 0, 28, 1, 2, 6, 0), 4, 15, 1),
    (r'ingwer', (80, .8, .2, 15, 1.7, 2, 1.8, 0), 15, 15, 1),
    (r'meerrettich|rettich', (60, .3, 0, 10, 7, 2.5, 1.5, .8), 1, 15, 1),
    (r'pilze|champignons', (22, .3, .1, .5, .3, 2, 3, 0), 20, 15, 1),
    (r'lauch', (30, .3, 0, 3.3, 2, 2.2, 2, 0), 200, 15, 1),
    (r'knollensellerie', (20, .3, .1, 2.3, 1.6, 4, 1.5, .2), 1, 15, 1),
    (r'suppengemüse|suppengrün', (30, .2, 0, 5, 3.5, 3, 1.3, .1), 1, 15, 1),
    (r'gewürzgurken|saure gurken', (20, .2, 0, 3, 2.5, 1, .5, 1.8), 40, 15, 1),
    (r'gurke', (15, .1, 0, 2, 1.6, .5, .6, 0), 400, 15, 1),
    (r'zucchini', (20, .3, .1, 2.5, 2.2, 1, 1.5, 0), 250, 15, 1),
    (r'brokkoli', (34, .4, .1, 3, 2, 3, 3.5, 0), 400, 15, 1),
    (r'spinat', (23, .4, .1, 1, .4, 2.2, 2.9, .2), 1, 15, 1),
    (r'sprossen', (30, .2, 0, 4, 3, 1.8, 3, 0), 1, 15, 1),
    (r'bananen', (90, .2, .1, 21, 17, 2, 1.1, 0), 120, 15, 1),
    (r'mango', (60, .4, .1, 13, 13, 1.6, .8, 0), 300, 15, 1),
    (r'himbeeren', (50, .6, 0, 5, 4.5, 6.5, 1.2, 0), 1, 15, 1),
    (r'zitronensaft|limettensaft', (25, .2, 0, 7, 2.5, .3, .4, 0), 1, 15, 1),
    (r'zitrone|limette', (30, .3, 0, 7, 2.5, 3, .7, 0), 80, 15, 1),
    (r'chili', (40, .4, 0, 7, 5, 1.5, 2, 0), 10, 15, 1),
    (r'^gemüse', (25, .3, .1, 3.5, 2.5, 2.5, 2, 0), 1, 15, 1),
    (r'tomaten', (22, .2, 0, 3.5, 3, 1, 1.1, .1), 80, 15, 1),
]
BUND = {'radieschen': 150, 'frühlingszwiebel': 100, 'petersilie': 30, 'koriander': 30, 'minze': 20, 'schnittlauch': 30, 'suppen': 400, 'kräuter': 30, 'basilikum': 30}
TASSE = {'mehl': 125, 'zucker': 200, 'butter': 225, 'kakao': 100, 'reis': 185, 'schoko': 150, 'milch': 245}
PCK = {'hefe': 7, 'backpulver': 15, 'pudding': 37, 'vanillezucker': 8}
IGNORIERT = re.compile(r'gewürze nach wahl|geräuchertes|milch und zucker|chili, limette')
FRITTIER = re.compile(r'frittier|zum ausbacken|fett zum')
# Ampel-Grenzwerte (britische Lebensmittelampel) je 100 g: (niedrig bis, hoch ab) für Fett, ges. FS, Zucker, Salz
AMPEL = [(3, 17.5), (1.5, 5), (5, 22.5), (.3, 1.5)]
AMPEL_GETRAENK = [(1.5, 8.75), (.75, 2.5), (2.5, 11.25), (.3, .75)]
# Gewichtsverlust beim Backen (Wasser verdampft)
AUSBEUTE = {'Brot': .87, 'Backen': .9}
SALZ_GESCHAETZT = .7  # g Salz je 100 g, wenn „Salz“ ohne Menge im Rezept steht (abschmecken)

def eintrag(name):
    n = name.lower()
    for muster, nw, stk, el, dichte in TAB:
        if re.search(muster, n):
            return nw, stk, el, dichte
    return None

def gramm(z, e):
    """Menge einer Zutat in Gramm (None, wenn nicht bestimmbar)."""
    nw, stk, el, dichte = e
    m, u, n = z.get('menge'), (z.get('einheit') or '').strip(), z['name'].lower()
    if m is None:
        return None
    if u in ('g', ''):
        return m if u == 'g' else m * stk
    if u == 'kg': return m * 1000
    if u == 'ml': return m * dichte
    if u == 'l': return m * 1000 * dichte
    if u == 'EL': return m * el
    if u == 'TL': return m * el / 3
    if u in ('Prise', 'Msp.'): return m * 0.3
    if u == 'Stk.': return m * stk
    if u == 'Tasse': return m * next((v for k, v in TASSE.items() if k in n), 240)
    if u == 'Pck.': return m * next((v for k, v in PCK.items() if k in n), 10)
    if u == 'Bund': return m * next((v for k, v in BUND.items() if k in n), 50)
    if u == 'Dose': return m * 400
    if u == 'Becher': return m * 200
    if u == 'Flasche': return m * 250
    if u == 'Scheibe': return m * stk
    if u == 'Glas': return m * 200 * dichte
    if u == 'Zehe': return m * 4
    return None

def _summe(r):
    """Summe der 8 Nährwerte, Gesamtgewicht in g, fehlende Zutaten, Salz ohne Menge?"""
    s, gewicht, fehlend, salz_offen = [0.0] * 8, 0.0, [], False
    # „nw_schaetz“ im Rezept: angenommene Gramm für Zutaten ohne Menge (Schlüssel = Index) und
    # Zusätzliches, das nicht in der Zutatenliste steht (Schlüssel = Name, z. B. "Wasser" fürs Quellen)
    sch = r.get('nw_schaetz', {})
    extra = [{'name': k, 'menge': v, 'einheit': 'g'} for k, v in sch.items() if not k.isdigit()]
    for i, z in enumerate(r['zutaten'] + extra):
        n = z['name'].lower()
        e = eintrag(n)
        if e is None:
            if not IGNORIERT.search(n): fehlend.append(z['name'])
            continue
        g = sch[str(i)] if str(i) in sch and i < len(r['zutaten']) else gramm(z, e)
        if g is None:
            if e[0][7] >= 50: salz_offen = True
            elif e[0][0] >= 100 and not FRITTIER.search(n): fehlend.append(z['name'] + ' (ohne Menge)')
            continue
        if FRITTIER.search(n):
            g *= .1  # vom Frittierfett bleibt nur ein kleiner Teil im Essen
        gewicht += g
        for i in range(8):
            s[i] += g * e[0][i] / 100
    return s, gewicht, fehlend, salz_offen

def _teiler(r):
    """(Anzahl, Bezeichnung) für „pro Portion/Stück“, sonst (None, 'gesamt')"""
    if r.get('stueck'):
        return r['stueck'][0], r['stueck'][1]
    if r.get('skala') == 'faktor' or r.get('portion_label'):
        return None, 'gesamt'
    return r['portionen'], 'Portion'

def ohne(r):
    return r.get('rechner') or r.get('kategorie') == 'Gewürze' or r.get('ohne_kcal')

def kcal(r):
    """(kcal pro Portion bzw. gesamt, 'Portion'|'gesamt'|Stück-Bezeichnung, [nicht berechnete Zutaten])"""
    if ohne(r):
        return None, None, []
    s, _, fehlend, _ = _summe(r)
    if s[0] < 20:
        return None, None, fehlend
    n, label = _teiler(r)
    return int(round(s[0] / (n or 1) / 10) * 10), label, fehlend

def _rund(v):
    return [round(v[0])] + [round(x, 1) for x in v[1:]]

def naehr(r):
    if ohne(r):
        return None
    s, gewicht, _, salz_offen = _summe(r)
    if s[0] < 20 or gewicht < 50:
        return None
    fertig = gewicht * r.get('nw_ausbeute', AUSBEUTE.get(r.get('kategorie'), 1))
    if salz_offen:
        s[7] += max(0, SALZ_GESCHAETZT * fertig / 100 - s[7])
    g100 = [x * 100 / fertig for x in s]
    n, label = _teiler(r)
    grenzen = AMPEL_GETRAENK if r.get('kategorie') == 'Getränke' else AMPEL
    amp = ''.join('g' if g100[i] <= lo else 'r' if g100[i] > hi else 'o' for i, (lo, hi) in zip((1, 2, 4, 7), grenzen))
    return {'g': _rund(g100), 'p': _rund([x / n for x in s]) if n else None, 'pl': label, 'amp': amp}
