"""Schätzt Kalorien pro Portion aus den Zutaten (Richtwerte, kcal je 100 g aus gängigen Nährwerttabellen).
Wird von build.py aufgerufen: kcal(rezept) -> (kcal_pro_portion | None, basis, fehlend)
Neue Zutaten einfach in TAB ergänzen (erster passender Eintrag gewinnt, Muster = Regex auf den Namen, klein geschrieben)."""
import re

# Muster, kcal/100 g, Gramm je Stück, Gramm je EL, Dichte g/ml
TAB = [
    # 0 kcal / vernachlässigbar
    (r'^wasser|mineralwasser|eiswürfel|gurkenwasser|vegeta-wasser|lorbeer|zimtstange|sternanis|kardamom|vanilleschote|rosmarin|salbei|thymian|kaffirlimette|galgant|zitronengras|salz|pfeffer|muskat|glutamat|msg|natron|backpulver|küchengarn|kräutersalz|selleriesalz|oregano|kreuzkümmel|chilipulver|^curry$|^zimt', 0, 1, 7, 1),
    (r'paprikapulver|currypulver|zwiebelpulver|knoblauchpulver', 330, 1, 7, 1),
    (r'^paprika', 30, 150, 15, 1), (r'sesamsamen|^sesam$', 570, 1, 9, 1),
    (r'currypaste', 120, 1, 16, 1), (r'misopaste', 200, 1, 18, 1), (r'tahin', 600, 1, 15, 1),
    # Fette & Öle
    (r'butterschmalz|schmalz', 900, 1, 13, .92), (r'halbfettmargarine', 360, 1, 14, 1),
    (r'butterflöckchen|^butter|margarine|^rama$', 740, 1, 15, 1),
    (r'sesamöl|olivenöl|rapsöl|sonnenblumenöl|pflanzenöl|öl|fett zum', 884, 1, 13, .92),
    # Milchprodukte & Eier
    (r'cremefine', 200, 1, 15, 1), (r'schlagsahne|^sahne', 300, 1, 15, 1), (r'schmand', 240, 1, 18, 1),
    (r'frischkäse', 250, 1, 18, 1), (r'quark', 70, 1, 18, 1), (r'parmesan', 390, 1, 6, 1), (r'streukäse', 350, 1, 6, 1),
    (r'kondensmilch', 320, 1, 15, 1), (r'vollmilch|^milch', 64, 1, 15, 1.03), (r'eierlikör', 280, 1, 15, 1),
    (r'^ei$|^eier', 155, 55, 15, 1), (r'mayonnaise', 680, 1, 15, 1),
    # Getreide, Mehl, Zucker
    (r'mehl|weizenmehl', 350, 1, 9, 1), (r'mondamin|maisstärke|speisestärke|kartoffelstärke|saucenbinder', 350, 1, 9, 1),
    (r'puddingpulver|vanillepudding', 350, 37, 9, 1), (r'vanillezucker', 400, 8, 12, 1),
    (r'puderzucker|traubenzucker|rohrzucker|palmzucker|^zucker', 400, 1, 15, 1), (r'xucker', 240, 1, 15, 1),
    (r'honig', 305, 1, 21, 1.4), (r'marmelade|konfitüre', 250, 1, 20, 1), (r'kuvertüre', 530, 1, 10, 1), (r'zitronenschale', 50, 1, 6, 1), (r'sirup', 300, 1, 20, 1.3), (r'kakaopulver', 360, 1, 7, 1),
    (r'schokostückchen', 530, 1, 10, 1), (r'walnüsse|haselnüsse|mandeln', 650, 1, 8, 1), (r'eigelb', 330, 18, 15, 1), (r'schokostreusel|streusel|glasur', 450, 1, 10, 1),
    (r'hefe', 300, 7, 10, 1), (r'sauerteig|anstellgut', 220, 1, 20, 1), (r'joghurt', 65, 1, 15, 1), (r'sonnenblumenkerne|kürbiskerne|saaten', 580, 1, 9, 1), (r'altes brot|paniermehl|semmelbrösel', 370, 1, 8, 1), (r'backmalz', 330, 1, 10, 1),
    (r'reisbandnudeln|reisnudeln', 360, 1, 10, 1), (r'lasagneplatten|^nudeln|ramen-nudeln', 350, 1, 10, 1),
    (r'^reis', 350, 1, 12, 1), (r'rote linsen|^linsen', 340, 1, 12, 1),
    # Fleisch & Fisch
    (r'roastbeef|rinderfilet', 130, 1, 15, 1), (r'schweinefilet', 110, 1, 15, 1), (r'rinderrouladen', 130, 180, 15, 1), (r'rindfleisch', 150, 1, 15, 1),
    (r'hackfleisch', 250, 1, 15, 1), (r'hähnchenschlegel', 180, 200, 15, 1), (r'hähnchenfleisch', 160, 1, 15, 1), (r'steak', 250, 200, 15, 1), (r'hähnchenbrust|hähnchenbrüste', 190, 220, 15, 1),
    (r'kapernwasser|gurkenwasser', 0, 1, 15, 1), (r'erdnüsse|erdnüsse|erdnuss', 590, 1, 9, 1), (r'rettich', 40, 1, 15, 1), (r'nelken|worcester', 0, 1, 15, 1), (r'pilze', 22, 1, 15, 1), (r'lauch', 30, 200, 15, 1), (r'crème fraîche', 290, 1, 15, 1),
    (r'speck', 400, 20, 15, 1), (r'putenschinken', 110, 15, 15, 1), (r'wiener würstchen', 270, 50, 15, 1),
    (r'garnelen', 85, 15, 15, 1), (r'tofu', 120, 1, 15, 1),
    # Saucen & Würzen
    (r'austernsauce', 120, 1, 18, 1.2), (r'dunkle sojasoße|sojasauce|sojasoße', 60, 1, 16, 1.1), (r'fischsauce', 35, 1, 18, 1.2),
    (r'ketchup', 110, 1, 17, 1), (r'chilisoße', 150, 1, 17, 1), (r'tomatenmark', 80, 1, 17, 1),
    (r'senf', 90, 1, 15, 1), (r'essig', 20, 1, 15, 1), (r'tamarinde', 240, 1, 18, 1),
    (r'gemüsebrühepulver|vegeta|brühwürfel', 200, 10, 8, 1),
    (r'brühe|fond', 5, 1, 15, 1), (r'portwein', 160, 1, 15, 1), (r'rotwein|weißwein', 80, 1, 15, 1),
    (r'kokosmilch', 190, 1, 15, 1), (r'kokoswasser', 20, 1, 15, 1),
    (r'geschälte tomaten|passierte tomaten|^tomaten', 22, 80, 15, 1),
    # Obst & Gemüse
    (r'kartoffel', 75, 150, 15, 1), (r'hokkaido|kürbis', 40, 1000, 15, 1), (r'sauerkraut', 20, 1200, 15, 1),
    (r'karotte|möhre|erbsen-möhren', 40, 80, 15, 1), (r'erbsen', 80, 1, 15, 1), (r'mais', 90, 1, 15, 1),
    (r'zwiebeln, groß', 40, 150, 15, 1), (r'schalotten, groß', 40, 50, 15, 1), (r'schalotte', 40, 30, 15, 1), (r'zwiebel', 40, 100, 15, 1),
    (r'frühlingszwiebel', 30, 15, 15, 1), (r'knoblauch', 140, 4, 15, 1), (r'ingwer', 80, 15, 15, 1),
    (r'champignons', 22, 20, 15, 1), (r'knollensellerie', 20, 1, 15, 1), (r'suppengemüse|suppengrün', 30, 1, 15, 1),
    (r'gurke', 15, 400, 15, 1), (r'gewürzgurken|saure gurken', 20, 40, 15, 1), (r'zucchini', 20, 250, 15, 1),
    (r'sprossen', 30, 1, 15, 1), (r'bananen', 90, 120, 15, 1), (r'mango', 60, 300, 15, 1), (r'himbeeren', 50, 1, 15, 1),
    (r'zitronensaft|limettensaft', 25, 1, 15, 1), (r'zitrone|limette', 30, 80, 15, 1), (r'^chili', 40, 10, 15, 1),
    (r'petersilie|koriander|dill|minze|schnittlauch|salatkräuter', 40, 1, 4, 1), (r'tomaten', 20, 80, 15, 1),
]
BUND = {'frühlingszwiebel': 100, 'petersilie': 30, 'koriander': 30, 'minze': 20, 'schnittlauch': 30, 'suppen': 400}
TASSE = {'mehl': 125, 'zucker': 200, 'butter': 225, 'kakao': 100, 'reis': 185, 'schoko': 150, 'milch': 245}
PCK = {'hefe': 7, 'backpulver': 15, 'pudding': 37, 'vanillezucker': 8}
IGNORIERT = re.compile(r'nach wahl|^fleisch$|geräuchertes|^gemüse|milch und zucker|chili, limette|sojasoße, sesamöl|fischsauce, zucker|öl, salz')

def eintrag(name):
    n = name.lower()
    for muster, kcal, stk, el, dichte in TAB:
        if re.search(muster, n):
            return kcal, stk, el, dichte
    return None

def gramm(z, e):
    """Menge einer Zutat in Gramm (None, wenn nicht bestimmbar)."""
    kcal, stk, el, dichte = e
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
    if u == 'Prise': return m * 0.3
    if u == 'Stk.': return m * stk
    if u == 'Tasse': return m * next((v for k, v in TASSE.items() if k in n), 240)
    if u == 'Pck.': return m * next((v for k, v in PCK.items() if k in n), 10)
    if u == 'Bund': return m * next((v for k, v in BUND.items() if k in n), 50)
    if u == 'Dose': return m * 400
    if u == 'Becher': return m * 200
    if u == 'Flasche': return m * 250
    if u == 'Scheibe': return m * stk
    if u == 'Glas': return m * 200 * dichte
    return None

def kcal(r):
    """(kcal pro Portion bzw. gesamt, 'Portion'|'gesamt', [nicht berechnete Zutaten])"""
    if r.get('rechner') or r.get('kategorie') == 'Gewürze' or r.get('ohne_kcal'):
        return None, None, []
    if r.get('kcal_manuell'):  # Schätzung von Hand, wenn im Rezept Hauptzutaten ohne Menge stehen
        return r['kcal_manuell'], 'Portion', []
    summe, fehlend = 0.0, []
    for z in r['zutaten']:
        e = eintrag(z['name'])
        if e is None:
            if not IGNORIERT.search(z['name'].lower()): fehlend.append(z['name'])
            continue
        g = gramm(z, e)
        if g is None:
            if e[0] >= 100: fehlend.append(z['name'] + ' (ohne Menge)')
            continue
        summe += g * e[0] / 100
    if summe < 20:
        return None, None, fehlend
    if r.get('stueck'):  # z. B. [12, "Stück"]: Kuchen, Waffeln
        n, label = r['stueck']
        return int(round(summe / n / 10) * 10), label, fehlend
    if r.get('skala') == 'faktor' or r.get('portion_label'):
        return int(round(summe / 10) * 10), 'gesamt', fehlend
    return int(round(summe / r['portionen'] / 10) * 10), 'Portion', fehlend
