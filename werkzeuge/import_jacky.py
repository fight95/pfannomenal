"""Einmaliger Import: Rezepte aus „Jackys Kochbuch“ (Screenshots vom 27.11.2026)."""
import json, os

ZIEL = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'app', 'data', 'rezepte')
HEUTE = '2026-11-27'

ABT = [
    ('Fleisch', ['hack', 'rind', 'hähnchen', 'fleisch', 'speck', 'putenschinken', 'geräuchert', 'würstchen', 'roulade']),
    ('Fisch', ['garnele', 'fischsauce']),
    ('Kühlregal', ['milch', 'sahne', 'butter', 'margarine', 'rama', 'quark', 'frischkäse', 'ei', 'eier', 'hefe', 'cremefine', 'joghurt', 'skyr', 'tofu', 'eierlikör', 'kondensmilch', 'mayonnaise', 'streukäse', 'butterschmalz']),
    ('Tiefkühl', ['tk', 'gefroren', 'erbsen-möhren']),
    ('Obst & Gemüse', ['zwiebel', 'knoblauch', 'ingwer', 'möhre', 'karotte', 'kartoffel', 'kürbis', 'gurke', 'zitrone', 'limette', 'banane', 'mango', 'himbeer', 'tomaten', 'champignon', 'schalotte', 'zitronengras', 'galgant', 'kaffirlimette', 'chili', 'koriander', 'minze', 'petersilie', 'dill', 'schnittlauch', 'frühlingszwiebel', 'suppengrün', 'suppengemüse', 'sprossen', 'gemüse', 'zucchini', 'sauerkraut', 'erbsen', 'schnittknoblauch', 'kräuter']),
    ('Getränke', ['wasser', 'wein', 'kokoswasser']),
    ('Gewürze', ['salz', 'pfeffer', 'paprika', 'curry', 'kreuzkümmel', 'oregano', 'zimt', 'muskat', 'vegeta', 'msg', 'glutamat', 'sternanis', 'kardamom', 'lorbeer', 'gewürz', 'zwiebelpulver', 'knoblauchpulver', 'chilipulver', 'senf']),
]
def abteilung(name, hinweis=''):
    n = (name + ' ' + (hinweis or '')).lower()
    for a, keys in ABT:
        if any((k in n.replace(',', ' ').split()) if len(k) <= 3 else (k in n) for k in keys):
            return a
    return 'Konserven & Vorrat'

def z(menge, einheit, name, hinweis=None, gruppe=None, bis=None, abt=None):
    d = {'menge': menge, 'einheit': einheit, 'name': name}
    if bis is not None: d['menge_bis'] = bis
    if hinweis: d['hinweis'] = hinweis
    if gruppe: d['gruppe'] = gruppe
    d['abteilung'] = abt or abteilung(name, hinweis)
    return d

def gruppiert(gruppe, *zs):
    for x in zs: x['gruppe'] = gruppe
    return list(zs)

def s(text, timer=None):
    d = {'text': text}
    if timer: d['timer_min'] = timer
    return d

def rezept(id, titel, kategorie, seite, portionen, zutaten, schritte, tags=(), tipps=(), passt=(), zeiten=None, untertitel=None, quelle=None, **extra):
    r = {'id': id, 'titel': titel}
    if untertitel: r['untertitel'] = untertitel
    r.update({'kategorie': kategorie, 'tags': list(tags),
              'quelle': quelle or {'name': f'Jackys Kochbuch, S. {seite}'},
              'portionen': portionen})
    if zeiten: r['zeiten'] = zeiten
    r.update(extra)
    r.update({'zutaten': zutaten, 'schritte': schritte, 'tipps': list(tipps),
              'passt_dazu': [dict(typ=t, name=n, **({'id': i} if i else {})) for t, n, i in passt],
              'hinzugefuegt': HEUTE})
    return r

F = dict(skala='faktor')
R = []

R.append(rezept('waffelteig-klassisch', 'Waffelteig (klassisch)', 'Backen', 80, 1, [
    z(185, 'g', 'Margarine oder Butter'), z(112, 'g', 'Zucker', 'oder Xlight'), z(1.5, 'Pck.', 'Vanillezucker'),
    z(2, 'Prise', 'Salz'), z(4, 'Stk.', 'Eier'), z(375, 'g', 'Mehl'), z(3, 'TL', 'Backpulver'), z(300, 'ml', 'Milch oder Sojamilch')],
    [s('Alle Zutaten zu einem glatten Teig verrühren.'), s('Im heißen, leicht gefetteten Waffeleisen goldbraun ausbacken.')],
    tags=['Frühstück', 'Waffeln'], ergibt='Ergibt 8 Waffeln.',
    tipps=['Weiche Butter oder Margarine lässt sich viel leichter unterrühren.', 'Den Teig 10 Minuten ruhen lassen, dann werden die Waffeln lockerer.'],
    passt=[('Variante', 'Skyr-Waffeln', None), ('Variante', 'Mamas Waffeln', 'mamas-waffeln')], **F))

R.append(rezept('mamas-waffeln', 'Mamas Waffeln', 'Backen', 66, 1, [
    z(125, 'g', 'Halbfettmargarine'), z(40, 'g', 'Zucker'), z(250, 'g', 'Mehl'), z(4, 'Stk.', 'Eier'),
    z(250, 'ml', 'Milch', '0,1 % Fett'), z(1, 'TL', 'Backpulver'), z(1, 'EL', 'Rapsöl')],
    [s('Alle Zutaten zu einem glatten Teig verrühren.'), s('Im heißen Waffeleisen goldbraun backen.')],
    tags=['Frühstück', 'Waffeln', 'leicht'], ergibt='Ergibt ca. 11 Waffeln.',
    tipps=['Die leichte Variante mit Halbfettmargarine und fettarmer Milch.'],
    passt=[('Variante', 'Waffelteig (klassisch)', 'waffelteig-klassisch')], **F))

R.append(rezept('tom-yum-goong', 'Tom Yum Goong', 'Suppen', 19, 3,
    gruppiert('Chilipaste', z(7.5, 'g', 'Chilis', 'getrocknet'), z(30, 'g', 'Zitronengras'), z(30, 'g', 'Schalotten'),
              z(7.5, 'g', 'Galgant'), z(3.5, 'g', 'Kaffirlimettenblätter'), z(75, 'g', 'Pflanzenöl')) +
    gruppiert('Suppe', z(None, '', 'Garnelen'), z(None, '', 'Champignons'), z(None, '', 'Tomaten'), z(1, 'Stk.', 'Zwiebel, weiß', 'klein, in Spalten'),
              z(None, '', 'Galgant', 'daumengroßes Stück'), z(None, '', 'Kaffirlimettenblätter'), z(None, '', 'Knoblauchzehen', 'geschält'),
              z(None, '', 'Zitronengras'), z(None, '', 'Chilis'), z(None, '', 'Zitrone'), z(None, '', 'Fischsauce, Zucker'),
              z(None, '', 'Kondensmilch', 'ungesüßt'), z(None, '', 'Koriander', 'frisch')),
    [s('Für die Paste die Zutaten ohne Öl rösten, fein mörsern und dann im Öl kurz anbraten.'),
     s('Einen großen Topf Wasser aufkochen. Galgant in Scheiben, Kaffirlimettenblätter, Knoblauch, Zitronengras und Chilis hineingeben und kochen.', 10),
     s('Champignons, Tomaten und Zwiebel dazugeben, dann die Garnelen. Chilipaste nach Geschmack einrühren, mit Fischsauce und etwas Zucker würzen und kurz kochen.', 1),
     s('Abschmecken: Die Suppe soll richtig sauer und salzig sein.'),
     s('Zum Schluss Kondensmilch und Koriander unterrühren.')],
    tags=['Thai', 'Fisch', 'scharf'],
    tipps=['Aus dem Englischen übersetzt. Für die Suppe stehen im Original keine Mengen.', 'Galgant, Zitronengras und Kaffirlimettenblätter werden nicht mitgegessen, sie geben nur Aroma.']))

R.append(rezept('taco-gewuerz', 'Taco-Gewürz (Nachbau Santa Maria)', 'Gewürze', None, 100, [
    z(8, 'TL', 'Zwiebelpulver'), z(4, 'TL', 'Chilipulver, mild'), z(5, 'TL', 'Kreuzkümmel, gemahlen'), z(2, 'TL', 'Knoblauchpulver'),
    z(4, 'TL', 'Oregano, getrocknet'), z(3, 'TL', 'Salz, fein'), z(6, 'TL', 'Traubenzucker'),
    z(3, 'TL', 'Kartoffelstärke', 'ca. – mit Waage: Rest auf die Gesamtmenge auffüllen'),
    z(0.125, 'TL', 'MSG (Glutamat)', bis=0.25), z(0.5, 'TL', 'Paprikapulver, edelsüß', 'ca.')],
    [s('Alles gut vermischen und Klumpen zerdrücken.'), s('In einem dichten Glas trocken lagern.'),
     s('Zum Anwenden 28 g Mischung (gut 3 gestrichene EL) auf 400–500 g angebratenes Hackfleisch und 100 ml Wasser geben und köcheln lassen.', 5)],
    tags=['Gewürzmischung', 'Mexikanisch'], zeiten={'arbeit': 5, 'gesamt': 5},
    quelle={'name': 'eigenes Rezept'}, portion_label='g Mischung', schritt=25, loeffel=True,
    ergibt='28 g Mischung (gut 3 gestrichene EL) reichen für 400–500 g Hackfleisch. Löffel gestrichen, Richtwerte.',
    passt=[('Gericht', 'Tacos', None), ('Gericht', 'Nachos', None), ('Gericht', 'Burritos mit Hack', None)]))

R.append(rezept('senf-honig-dressing', 'Senf-Honig-Dressing', 'Saucen', 59, 3, [
    z(3.5, 'EL', 'Olivenöl'), z(1.5, 'EL', 'Essig'), z(0.5, 'TL', 'Senf'), z(0.5, 'EL', 'Honig'), z(56, 'ml', 'Wasser'),
    z(None, '', 'Salatkräuter'), z(None, '', 'Salz, Pfeffer')],
    [s('Alle Zutaten gut verrühren oder in einem Glas mit Deckel kräftig schütteln.')],
    tags=['Dressing', 'Vegetarisch'], tipps=['Senf verbindet Öl und Essig, so trennt sich das Dressing nicht so schnell.'],
    passt=[('Salat', 'Grüner Salat', None)]))

R.append(rezept('schoko-tassenkuchen', 'Schoko-Tassenkuchen', 'Backen', 96, 1, [
    z(2, 'Tasse', 'Mehl'), z(0.75, 'Tasse', 'Zucker'), z(0.75, 'Tasse', 'Butter'), z(0.5, 'Tasse', 'Kakaopulver'),
    z(1, 'Pck.', 'Backpulver'), z(2, 'Stk.', 'Eier'), z(1, 'Tasse', 'Milch', 'warm'), z(1, 'Tasse', 'Schokostückchen und Nüsse', 'nach Wahl')],
    [s('Alle Zutaten zu einem Teig vermengen und in eine gefettete Form füllen.'), s('Bei 200 °C backen.', 40)],
    tags=['Dessert', 'Kuchen', 'Schokolade'],
    tipps=['Eine Tasse für alles nehmen, dann stimmen die Verhältnisse. Gemeint ist eine normale Kaffeetasse (ca. 200–240 ml).', 'Stäbchenprobe: Bleibt kein Teig mehr am Holzstäbchen kleben, ist der Kuchen fertig.'], **F))

R.append(rezept('sauerteig-fuettern', 'Sauerteig füttern', 'Brot', 108, 1, [
    z(1, 'EL', 'Sauerteig', 'gut gehäuft'), z(60, 'ml', 'Wasser'), z(60, 'g', 'Mehl')],
    [s('Sauerteig mit dem Wasser gut verrühren, kurz warten und nochmal rühren.', 10),
     s('Mehl einrühren und mindestens 1 Stunde bei Zimmertemperatur stehen lassen, dann in den Kühlschrank stellen.', 60),
     s('Einmal pro Woche füttern.')],
    tags=['Sauerteig', 'Grundrezept'], passt=[('Verwendung', 'Sauerteig-Brötchen', 'sauerteig-broetchen')], **F))

R.append(rezept('sarma', 'Sarma (Krautwickel) von Mama', 'Hauptgerichte', 26, 3,
    gruppiert('Füllung', z(500, 'g', 'Hackfleisch', 'gemischt'), z(0.5, 'Tasse', 'Reis', 'vorher gewaschen'), z(1, 'Stk.', 'Ei'),
              z(1, 'Stk.', 'Zwiebel', 'gehackt'), z(1, 'Stk.', 'Knoblauchzehe'), z(0.5, 'EL', 'Salz'), z(0.5, 'TL', 'Pfeffer'),
              z(0.5, 'EL', 'Vegeta'), z(0.5, 'EL', 'Paprikapulver')) +
    gruppiert('Außerdem', z(1, 'Stk.', 'Sauerkrautkopf', 'ca. 2 kg, aus der Tüte'), z(0.5, 'EL', 'Öl'),
              z(None, '', 'Geräuchertes', 'z. B. Bauernbratwurst oder Schweinebauch'), z(None, '', 'Karotten'), z(500, 'ml', 'Wasser'),
              z(0.5, 'EL', 'Vegeta'), z(0.5, 'EL', 'Tomatenmark'), z(None, '', 'Mehl', 'zum Binden')),
    [s('Das Kraut aus der Tüte nehmen und gut waschen.'),
     s('Alle Zutaten für die Füllung mit der Hand verkneten. Jeweils etwas Masse auf ein Krautblatt legen und fest einrollen.'),
     s('Öl in einen Topf geben, die Wickel einschichten und gut anbraten. Geräuchertes und Karotten dazugeben.'),
     s('Wasser mit Vegeta und Tomatenmark verrühren und die Sarma damit ablöschen. Sie sollen gut bedeckt sein.'),
     s('Aufkochen, dann die Hitze reduzieren und köcheln lassen.', 60),
     s('2–3 Sarma herausnehmen. Etwas Wasser mit Mehl glatt rühren, in die kochende Soße rühren, aufkochen und abschmecken.')],
    tags=['Fleisch', 'Balkan', 'Familienrezept'], zeiten={'gesamt': 90},
    tipps=['Sarma schmeckt aufgewärmt am nächsten Tag noch besser.'],
    passt=[('Beilage', 'Kartoffelpüree', None), ('Beilage', 'Weißbrot', None)]))

R.append(rezept('sauerteig-broetchen', 'Sauerteig-Brötchen', 'Brot', 107, 1, [
    z(500, 'g', 'Mehl', 'Type 700'), z(250, 'ml', 'Wasser', 'handwarm'), z(12.5, 'g', 'Salz'), z(10, 'g', 'Sirup', bis=15),
    z(None, '', 'Sauerteig', 'aktiv')],
    [s('Mehl und Wasser 1 Minute auf Stufe 1 kneten und dann ruhen lassen.', 30),
     s('Sauerteig dazugeben und 30 Sekunden kneten, dann den Sirup. Nach etwa 2½ Minuten das Salz zugeben, der Teig soll nicht mehr kleben.'),
     s('Nach insgesamt 4½ Minuten den Fenstertest machen: Der Teig muss matt sein, sonst weiterkneten. Weizen braucht ca. 10 Minuten, Dinkel 4–5, Roggen 4.'),
     s('Zur Kugel formen und in einer gefetteten Box bei 30 °C ruhen lassen.', 60),
     s('Nach 1, 2 und 3 Stunden dehnen und falten, beim zweiten Mal schon die Brötchen formen. Insgesamt dauert es ca. 6 Stunden.'),
     s('Bei 230 °C mit Dampf 10 Minuten backen, dann bei 200 °C weitere 10 Minuten.', 20)],
    tags=['Sauerteig', 'Brötchen'], zeiten={'gesamt': 360}, ergibt='Ca. 8 Brötchen à 100 g.',
    tipps=['Ab dem Formen kann der Teig in den Kühlschrank. Danach 1 Stunde bei Raumtemperatur warten, bevor er in den Ofen kommt.',
           'Für Dampf eine ofenfeste Schale mit Wasser unten in den Ofen stellen.'],
    passt=[('Vorbereitung', 'Sauerteig füttern', 'sauerteig-fuettern')], **F))

R.append(rezept('ramen', 'Ramen', 'Suppen', 21, 3,
    gruppiert('Brühe', z(750, 'ml', 'Hühnerbrühe', bis=1100), z(0.5, 'EL', 'rote Misopaste', bis=1.5),
              z(0.25, 'EL', 'dunkle Sojasoße', 'dick, oder Marinade vom Fleisch', bis=1), z(None, '', 'Ramen-Nudeln', 'nach Packung')) +
    gruppiert('Fleisch & Marinade', z(None, '', 'Fleisch', 'Hähnchen, Schwein oder Rind'), z(0.5, 'EL', 'Sojasauce'), z(0.25, 'EL', 'Austernsauce'),
              z(0.25, 'EL', 'Honig', 'oder Zucker'), z(0.5, 'TL', 'Glutamat'), z(None, '', 'Salz, Pfeffer'), z(None, '', 'Ingwer', 'gerieben'), z(None, '', 'Knoblauch')) +
    gruppiert('Toppings', z(None, '', 'Mais', 'in Butter'), z(None, '', 'Mungbohnensprossen', 'angebraten'),
              z(None, '', 'Eier', 'gekocht, in dunkler Sojasauce eingelegt'), z(None, '', 'Frühlingszwiebeln'), z(None, '', 'Karotte')),
    [s('Fleisch in der Marinade ziehen lassen, anbraten und in Scheiben schneiden.'),
     s('Eier kochen, schälen und in dunkler Sojasauce einlegen.'),
     s('Brühe erhitzen, Miso und Sojasoße einrühren und abschmecken.'),
     s('Nudeln garen, auf Schüsseln verteilen, heiße Brühe darüber gießen und mit Fleisch und Toppings belegen.')],
    tags=['Japanisch', 'Fleisch', 'Nudeln'],
    tipps=['Nudeln und Zubereitung ergänzt, im Original sind nur die Zutaten notiert.', 'Die Eier am besten schon am Vortag einlegen, dann werden sie schön würzig.']))

R.append(rezept('pho-bo', 'Phở Bò', 'Suppen', 18, 3, [
    z(150, 'g', 'Rinderfilet', 'oder Tofu'), z(150, 'g', 'Reisbandnudeln'), z(22, 'g', 'Ingwer'), z(1, 'Stk.', 'Schalotte'),
    z(2, 'Stk.', 'Knoblauchzehen'), z(2, 'EL', 'Sonnenblumenöl'), z(1.5, 'EL', 'Sesamöl'), z(1.5, 'TL', 'Sojasauce'),
    z(1.5, 'TL', 'Rohrzucker'), z(1, 'Stk.', 'Zimtstange', abt='Gewürze'), z(1, 'Stk.', 'Kardamomkapsel'), z(1, 'Stk.', 'Sternanis'),
    z(1.5, 'EL', 'Fischsauce'), z(950, 'ml', 'Rinderbrühe'), z(1, 'Stk.', 'Limette'), z(0.5, 'Bund', 'Frühlingszwiebeln'),
    z(0.5, 'Bund', 'Minze'), z(0.5, 'Bund', 'Koriander'), z(150, 'g', 'Mungobohnensprossen'), z(1, 'Stk.', 'Chili')],
    [s('Filet trocken tupfen und ins Gefrierfach legen. Nudeln mit kochendem Wasser übergießen. Ingwer in Scheiben, Schalotte und Knoblauch in Streifen schneiden.', 30),
     s('Beide Öle erhitzen. Schalotte, Ingwer, Knoblauch, Zimt, Kardamom und Sternanis andünsten, den Zucker leicht karamellisieren lassen.', 3),
     s('Mit Brühe aufgießen und köcheln lassen. Mit Sojasauce abschmecken, durchsieben und heiß halten.', 12),
     s('Frühlingszwiebeln, Kräuter und Chili schneiden, Sprossen waschen, Limetten halbieren. Schüsseln vorwärmen.'),
     s('Das angefrorene Filet hauchdünn schneiden. Nudeln und Sprossen in die Schüsseln geben, heiße Brühe darüber, das rohe Fleisch hineinlegen.'),
     s('Mit Kräutern, Chili und Fischsauce abschmecken und Limetten dazu reichen.')],
    tags=['Vietnamesisch', 'Fleisch'], zeiten={'gesamt': 40},
    tipps=['Der Aufwand lohnt sich, versprochen!', 'Durch das Anfrieren lässt sich das Fleisch hauchdünn schneiden. Es gart dann in der heißen Brühe.']))

R.append(rezept('linsensuppe-kokos-curry', 'Orientalische Linsensuppe mit Kokosmilch & Curry', 'Suppen', 20, 3, [
    z(1, 'Stk.', 'Zwiebel'), z(1, 'Stk.', 'Knoblauchzehe'), z(1, 'Stk.', 'Ingwer', 'frisch'), z(1, 'Stk.', 'Möhre'),
    z(110, 'g', 'rote Linsen', abt='Konserven & Vorrat'), z(0.5, 'EL', 'Öl'), z(0.5, 'TL', 'Curry', bis=1.5), z(0.5, 'TL', 'Kreuzkümmel'),
    z(0.5, 'EL', 'Tomatenmark', abt='Konserven & Vorrat'), z(300, 'ml', 'Kokosmilch', abt='Konserven & Vorrat'), z(300, 'ml', 'Gemüsebrühe', bis=375, abt='Konserven & Vorrat'),
    z(None, '', 'Salz, Pfeffer, Chili'), z(None, '', 'Limettensaft', 'zum Abschmecken'), z(None, '', 'Petersilie', 'optional')],
    [s('Zwiebel, Knoblauch, Ingwer und Möhre schälen und klein würfeln.'),
     s('In Öl glasig dünsten. Curry, Kreuzkümmel und Tomatenmark kurz mitrösten.', 3),
     s('Linsen einrühren, mit Kokosmilch und Brühe aufgießen.'),
     s('Köcheln lassen, bis die Linsen weich sind. Nach Wunsch pürieren.', 18),
     s('Mit Salz, Pfeffer, Chili und Limettensaft abschmecken und mit Kräutern bestreuen.')],
    tags=['Vegetarisch', 'Vegan'], zeiten={'gesamt': 30},
    tipps=['Variationen: etwas Zimt oder Kurkuma, ein Schuss Sojasauce oder Miso, oder eine Kartoffel bzw. Süßkartoffel mitkochen.',
           'Rote Linsen müssen nicht eingeweicht werden.'],
    passt=[('Beilage', 'Fladenbrot', 'fladenbrot')]))

R.append(rezept('pad-thai', 'Pad Thai', 'Hauptgerichte', 36, 3,
    gruppiert('Soße', z(45, 'g', 'Tamarinde'), z(15, 'g', 'Palmzucker'), z(45, 'g', 'Fischsauce'), z(15, 'g', 'Chilisoße'),
              z(45, 'g', 'Ketchup'), z(None, '', 'Salz')) +
    gruppiert('Außerdem', z(None, '', 'Reisnudeln'), z(None, '', 'Garnelen', 'große und getrocknete'), z(None, '', 'Tofu'), z(None, '', 'Eier'),
              z(None, '', 'Knoblauch'), z(None, '', 'Sojasprossen'), z(None, '', 'Schnittknoblauch'), z(None, '', 'Öl'), z(None, '', 'Chili, Limette')),
    [s('Reisnudeln in kochend heißem Wasser einweichen, bis sie weich sind, dann abgießen.', 13),
     s('Die Zutaten für die Soße verrühren.'),
     s('Öl in der Pfanne stark erhitzen und den Knoblauch wenige Sekunden rühren.'),
     s('Garnelen und Tofu kurz braten, dann Soße und Nudeln dazugeben und garen, bis die Nudeln die Soße aufgesogen haben.', 1),
     s('Ei dazugeben, kurz stocken lassen, dann Sprossen und Schnittknoblauch unterrühren.'),
     s('Mit Limette und Chili servieren.')],
    tags=['Thai', 'Fisch', 'Nudeln'],
    tipps=['Aus dem Englischen übersetzt. Für Nudeln und Einlage stehen im Original keine Mengen.', 'Alles vorher bereitstellen, im Wok geht es dann sehr schnell.']))

R.append(rezept('omas-tortenboden', 'Omas Tortenboden (Biskuit)', 'Backen', 92, 1, [
    z(5, 'Stk.', 'Eier', '3 davon getrennt'), z(3, 'EL', 'Wasser'), z(3, 'EL', 'Eierlikör'), z(200, 'g', 'Puderzucker', 'gesiebt'),
    z(1, 'Pck.', 'Vanillezucker'), z(100, 'g', 'Mehl', 'gesiebt'), z(100, 'g', 'Mondamin', 'gesiebt', abt='Konserven & Vorrat'), z(1, 'TL', 'Backpulver', 'gestrichen')],
    [s('Die Eier (3 davon getrennt) mit Wasser, Eierlikör, Puderzucker und Vanillezucker schaumig schlagen. Die 3 Eiweiß separat steif schlagen.'),
     s('Mehl, Mondamin und Backpulver sieben und unterheben, zuletzt den Eischnee.'),
     s('Eine Springform mit Backpapier auslegen und bei 190 °C auf mittlerer Schiene backen.', 32)],
    tags=['Biskuit', 'Torte', 'Familienrezept'], zeiten={'kochen': 32},
    tipps=['Ablauf teilweise ergänzt, im Original sind nur Zutaten und Backzeit notiert.', 'Die Ofentür in den ersten 20 Minuten nicht öffnen, sonst fällt der Biskuit zusammen.'], **F))

R.append(rezept('one-pot-pasta', 'One-Pot-Pasta (Chef-Soße)', 'Hauptgerichte', 25, 3, [
    z(120, 'g', 'Nudeln'), z(150, 'g', 'Erbsen-Möhren-Mischung'), z(150, 'g', 'Frischkäse'), z(225, 'g', 'passierte Tomaten', abt='Konserven & Vorrat'),
    z(12, 'Scheibe', 'Putenschinken'), z(300, 'ml', 'Brühe', abt='Konserven & Vorrat'), z(None, '', 'Salz, Pfeffer')],
    [s('Alle Zutaten zusammen in einen Topf geben.'), s('Unter gelegentlichem Rühren kochen, bis die Nudeln gar sind.')],
    tags=['Fleisch', 'Schnell', 'Kinder'],
    tipps=['Öfter umrühren, damit nichts am Topfboden ansetzt. Ist es zu dick, einen Schuss Brühe nachgießen.']))

R.append(rezept('ofen-haehnchen', 'Ofen-Hähnchen', 'Hauptgerichte', 22, 3, [
    z(6, 'Stk.', 'Hähnchenschlegel', 'ca. 2 pro Person'), z(0.5, 'EL', 'Öl'), z(None, '', 'Gewürze nach Wahl'),
    z(None, '', 'Knoblauch'), z(None, '', 'Karotten'), z(None, '', 'Zucchini')],
    [s('Schlegel waschen, trocken tupfen und in eine Auflaufform legen.'),
     s('Mit Öl beträufeln und würzen. Knoblauch, Karotten und Zucchini dazulegen.'),
     s('Bei 150 °C im Ofen garen, zwischendurch evtl. etwas Öl oder Gewürze nachgeben.', 120)],
    tags=['Fleisch', 'Ofen'], zeiten={'gesamt': 120},
    tipps=['Die niedrige Temperatur macht das Fleisch besonders zart. Für knusprige Haut am Ende 10 Minuten auf 220 °C stellen.'],
    passt=[('Beilage', 'Backofen-Süßkartoffel', None), ('Beilage', 'Couscous (Grundrezept)', None)]))

R.append(rezept('mango-himbeer-smoothie', 'Mango-Himbeer-Smoothie (120 kcal)', 'Getränke', 117, 3, [
    z(225, 'g', 'Mango', 'gefroren', abt='Tiefkühl'), z(156, 'g', 'Himbeeren', 'gefroren', abt='Tiefkühl'), z(1.5, 'Stk.', 'Karotten'),
    z(1.5, 'Stk.', 'Zitronen'), z(3, 'Glas', 'Wasser'), z(6, 'EL', 'Xucker', abt='Konserven & Vorrat')],
    [s('Alles im Mixer fein mixen.')], tags=['Smoothie', 'leicht']))

R.append(rezept('mango-kokos-smoothie', 'Mango-Kokos-Smoothie', 'Getränke', '111 & 116', 3, [
    z(1, 'Stk.', 'Mango'), z(1, 'Stk.', 'Limette'), z(1.5, 'EL', 'Tahin', abt='Konserven & Vorrat'), z(750, 'ml', 'Kokoswasser'),
    z(None, '', 'Eiswürfel', 'nach Belieben', abt='Tiefkühl')],
    [s('Alles im Mixer fein pürieren.')], tags=['Smoothie']))

R.append(rezept('lisas-lasagne', 'Lisas Lasagne', 'Hauptgerichte', 35, 3,
    gruppiert('Soße', z(370, 'g', 'Hackfleisch'), z(1, 'Stk.', 'Zwiebel'), z(1, 'Stk.', 'Knoblauchzehe'), z(0.5, 'Bund', 'Petersilie'),
              z(0.5, 'EL', 'Tomatenmark', abt='Konserven & Vorrat'), z(1.5, 'Dose', 'geschälte Tomaten', abt='Konserven & Vorrat'),
              z(None, '', 'Rotwein', 'ein Schuss'), z(None, '', 'Öl, Salz')) +
    gruppiert('Béchamel', z(350, 'ml', 'Milch'), z(22, 'g', 'Butter'), z(30, 'g', 'Mehl'), z(None, '', 'Salz, Pfeffer, Muskat'),
              z(None, '', 'Zitronensaft', 'optional')) +
    gruppiert('Außerdem', z(225, 'g', 'Lasagneplatten'), z(None, '', 'Streukäse')),
    [s('Öl erhitzen und das Hack anbraten. Petersilie und Zwiebel dazugeben, dann Knoblauch und Tomatenmark mitbraten.'),
     s('Tomaten dazugeben, salzen, einen Schuss Rotwein dazu und köcheln lassen.', 30),
     s('Für die Béchamel Butter schmelzen, Mehl einrühren, Milch dazugießen und glatt rühren. Mit Salz, Pfeffer, Muskat und Zitronensaft würzen.'),
     s('Abwechselnd Soße, Platten und Béchamel in eine Form schichten und mit Käse bestreuen.'),
     s('Bei 180 °C backen.', 35)],
    tags=['Fleisch', 'Ofen', 'Familienrezept'],
    tipps=['Schichten und Backen ergänzt, im Original nicht notiert.', 'Nach dem Backen 10 Minuten ruhen lassen, dann lässt sie sich sauber schneiden.']))

R.append(rezept('lisas-curry', 'Lisas Curry (asiatisch)', 'Hauptgerichte', 23, 3, [
    z(None, '', 'Gemüse nach Wahl', 'z. B. Brokkoli, Bohnen, Paprika, Zucchini'), z(None, '', 'Öl'),
    z(1.5, 'TL', 'Currypaste', bis=4.5, abt='Konserven & Vorrat'), z(1.5, 'Dose', 'Kokosmilch', abt='Konserven & Vorrat'),
    z(None, '', 'Sojasoße, Sesamöl', 'optional', abt='Konserven & Vorrat'), z(None, '', 'Salz, Pfeffer'),
    z(None, '', 'Reis oder asiatische Nudeln')],
    [s('Gemüse klein schneiden und in Öl anbraten.'), s('Currypaste dazugeben und kurz mitbraten.'),
     s('Kokosmilch dazugießen und die Paste klümpchenfrei verrühren.'),
     s('Kurz aufkochen, mit Sesamöl, Sojasoße, Salz und Pfeffer würzen. Mit Reis oder Nudeln servieren.')],
    tags=['Vegetarisch', 'Asiatisch'], tipps=['Currypaste vorsichtig dosieren und nachschärfen, die Schärfe ist je nach Marke sehr unterschiedlich.']))

R.append(rezept('einfache-kekse', 'Einfache Kekse', 'Backen', 84, 1, [
    z(125, 'g', 'Mehl'), z(62, 'g', 'Halbfettmargarine'), z(37, 'g', 'Zucker'), z(16, 'g', 'Vanillezucker'),
    z(1, 'Stk.', 'Ei'), z(1, 'Prise', 'Salz')],
    [s('Alles zu einem Teig verkneten und kalt stellen.', 60), s('Ausrollen und ausstechen oder mit dem Löffel kleine Kleckse aufs Blech setzen.'),
     s('Bei ca. 180 °C backen.', 11)],
    tags=['Kekse'], ergibt='Ergibt 6 Kekse.', tipps=['Backtemperatur und -zeit ergänzt.', 'Die Kekse sind fertig, wenn die Ränder leicht goldbraun werden.'], **F))

R.append(rezept('crepes', 'Crêpes', 'Desserts', None, 2, [
    z(200, 'ml', 'Milch'), z(130, 'g', 'Mehl'), z(2, 'Stk.', 'Eier'), z(1, 'Prise', 'Salz'), z(None, '', 'Fett zum Ausbacken')],
    [s('Milch, Mehl, Eier und Salz zu einem glatten, dünnflüssigen Teig verrühren und kurz ruhen lassen.', 15),
     s('Eine Pfanne mit wenig Fett erhitzen, eine kleine Kelle Teig hineingeben und durch Schwenken dünn verteilen.'),
     s('Backen, bis der Rand sich löst, wenden und kurz fertig backen. Nach Wunsch füllen.')],
    tags=['Frühstück', 'Dessert'], quelle={'name': 'Jackys Kochbuch'},
    tipps=['Füllideen: Zimt und Zucker, Nuss-Nougat-Creme, Marmelade, Bananen oder Apfelmus.', 'Hinweis: Die Füllung aus dem Original fehlt noch.']))

R.append(rezept('bananenbrot', 'Einfaches Bananenbrot', 'Backen', 90, 1, [
    z(3, 'Stk.', 'Bananen', 'reif'), z(80, 'ml', 'Öl', 'neutral', abt='Konserven & Vorrat'), z(110, 'g', 'Zucker'), z(2, 'Stk.', 'Eier'),
    z(200, 'g', 'Mehl'), z(3, 'TL', 'Backpulver'), z(1, 'Prise', 'Salz'), z(1, 'Stk.', 'Vanilleschote', abt='Gewürze'), z(1, 'Prise', 'Zimt'),
    z(42, 'g', 'Walnüsse', abt='Konserven & Vorrat'), z(None, '', 'Butter', 'für die Form')],
    [s('Bananen zerdrücken und mit allen anderen Zutaten vermengen.'), s('In die gefettete Kastenform füllen und bei 180 °C Umluft backen.', 55)],
    tags=['Kuchen'], ergibt='1 Kastenform.',
    tipps=['Je brauner die Bananen, desto süßer und saftiger wird das Brot.'],
    passt=[('Variante', 'Bananenbrot (Dinkel)', None)], **F))

R.append(rezept('fladenbrot', 'Fladenbrot', 'Brot', 75, 3, [
    z(300, 'g', 'Mehl'), z(225, 'ml', 'Wasser'), z(0.75, 'TL', 'Salz')],
    [s('Alles zu einem geschmeidigen Teig verkneten und ruhen lassen.', 15),
     s('Kleine Fladen formen und in einer heißen Pfanne ohne Öl braten.'), s('Wenden, sobald der Fladen Blasen wirft.')],
    tags=['Beilage'], tipps=['Garlic Naan: fein gewürfelten Knoblauch in den Teig mischen.'],
    passt=[('Suppe', 'Orientalische Linsensuppe', 'linsensuppe-kokos-curry')]))

R.append(rezept('franzuski-salat', '„Franzuski“-Salat von Jacks Mama', 'Salate', 63, 3, [
    z(None, '', 'Kartoffeln', 'gekocht'), z(None, '', 'Eier', 'hartgekocht'), z(None, '', 'Vegeta-Wasser', 'warm', abt='Gewürze'),
    z(None, '', 'Mayonnaise'), z(None, '', 'saure Gurken', abt='Konserven & Vorrat'), z(None, '', 'Gurkenwasser', abt='Konserven & Vorrat'),
    z(None, '', 'Salz, Pfeffer')],
    [s('Kartoffeln und Eier kochen und würfeln.'), s('Mit warmem Vegeta-Wasser übergießen.'),
     s('Mayonnaise, saure Gurken, Gurkenwasser, Salz und Pfeffer unterrühren.')],
    tags=['Familienrezept', 'Kartoffelsalat'], tipps=['Zubereitung teilweise ergänzt, im Original nicht vollständig notiert.', 'Mindestens 1 Stunde durchziehen lassen.'],
    passt=[('Hauptgericht', 'Fleischküchle', None)]))

R.append(rezept('fried-rice', 'Fried Rice', 'Hauptgerichte', 37, 2, [
    z(None, '', 'Reis', 'am besten vom Vortag'), z(2, 'Stk.', 'Eier', bis=3), z(3, 'Stk.', 'Möhren', bis=4), z(None, '', 'Erbsen', 'TK', abt='Tiefkühl'),
    z(None, '', 'Frühlingszwiebeln', 'nur das Grüne'), z(1, 'TL', 'Butter'), z(1, 'EL', 'Austernsauce', bis=2, abt='Konserven & Vorrat'),
    z(1, 'EL', 'Sojasoße', bis=2, abt='Konserven & Vorrat'), z(1, 'TL', 'Sesamöl', abt='Konserven & Vorrat'), z(None, '', 'Limette')],
    [s('Eier zu Rührei braten und herausnehmen.'), s('Möhren würfeln und nach Wunsch weich dämpfen.'),
     s('Butter zerlassen und den Reis anbraten. Möhren, Erbsen, Ei und Frühlingszwiebeln dazugeben.'),
     s('Mit Austernsauce, Sojasoße und Sesamöl würzen. Ist es zu trocken, einen Schuss Wasser dazugeben.'), s('Mit Limette servieren.')],
    tags=['Asiatisch', 'Resteverwertung'], tipps=['Reis vom Vortag ist trockener und wird beim Braten nicht matschig.']))

R.append(rezept('gurkensalat-omi', 'Gurkensalat von Veits Omi', 'Salate', 44, 3, [
    z(1, 'Stk.', 'Gurke'), z(1, 'Stk.', 'Zwiebel'), z(1, 'Stk.', 'Zitrone', 'Saft'), z(37, 'ml', 'Sahne', bis=75),
    z(0.5, 'TL', 'Salz', 'mindestens'), z(0.5, 'TL', 'Pfeffer', 'grob gemahlen, mindestens'), z(0.5, 'EL', 'Zucker'), z(1.5, 'EL', 'Dill')],
    [s('Gurke schälen und in dünne Scheiben schneiden.'), s('Alle übrigen Zutaten darübergeben, umrühren und „gut ist!“')],
    tags=['Vegetarisch', 'Familienrezept'], tipps=['Erst kurz vor dem Essen anmachen, sonst zieht die Gurke viel Wasser.'],
    passt=[('Hauptgericht', 'Fleischküchle', None)]))

R.append(rezept('kaiserschmarrn', 'Kaiserschmarrn easy', 'Desserts', 105, 3, [
    z(3, 'Stk.', 'Eier', 'getrennt'), z(95, 'g', 'Mehl'), z(95, 'ml', 'Milch'), z(1, 'Prise', 'Salz'), z(0.5, 'TL', 'Backpulver'),
    z(30, 'g', 'Zucker'), z(0.5, 'Pck.', 'Vanillezucker', 'optional'), z(None, '', 'Butter', 'zum Braten'), z(None, '', 'Puderzucker')],
    [s('Eigelb mit Milch, Mehl, Salz, Backpulver und Zucker glatt rühren und ruhen lassen.', 10), s('Eiweiß steif schlagen und unterheben.'),
     s('In Butter bei mittlerer Hitze knusprig braten, wenden und in Stücke reißen.'), s('Mit Puderzucker bestäuben.')],
    tags=['Süß', 'Österreichisch'], tipps=['Für die karamellige Note am Ende etwas Zucker über die Stücke streuen und kurz mitbraten.'],
    passt=[('Beilage', 'Apfelmus', None)]))

R.append(rezept('hefekuchen-pudding-streusel', 'Hefekuchen vom Blech mit Pudding und Streuseln', 'Backen', None, 1,
    gruppiert('Hefeteig', z(500, 'g', 'Mehl'), z(100, 'g', 'Zucker'), z(250, 'ml', 'Milch'), z(80, 'g', 'Halbfettmargarine'),
              z(1, 'Pck.', 'Hefe'), z(1, 'Prise', 'Salz')) +
    gruppiert('Pudding', z(2, 'Pck.', 'Puddingpulver'), z(None, '', 'Milch und Zucker', 'laut Packung')) +
    gruppiert('Streusel', z(300, 'g', 'Mehl'), z(130, 'g', 'Zucker'), z(200, 'g', 'Butter', 'kalt'), z(2, 'Pck.', 'Vanillezucker'),
              z(1, 'TL', 'Honig'), z(None, '', 'Zimt')),
    [s('Milch lauwarm erwärmen und die Hefe darin auflösen. Mit Mehl, Zucker, Margarine und Salz glatt kneten und zugedeckt gehen lassen.', 45),
     s('Pudding nach Packung kochen und etwas abkühlen lassen.'), s('Die Streuselzutaten krümelig verkneten.'),
     s('Teig aufs gefettete Blech drücken, Pudding daraufstreichen und die Streusel darüber verteilen.'),
     s('Bei 180 °C backen.', 32)],
    tags=['Kuchen', 'Dessert'], quelle={'name': 'Jackys Kochbuch'}, ergibt='Ergibt 1 Blech.',
    tipps=['Zubereitung und Butter für die Streusel ergänzt, im Original nur Zutaten notiert.', 'Die Butter für die Streusel muss richtig kalt sein, sonst werden sie nicht krümelig.'], **F))

R.append(rezept('kaesekuchen-pauli', 'Käsekuchen (Pauli)', 'Backen', 73, 1,
    gruppiert('Teig', z(250, 'g', 'Mehl'), z(125, 'g', 'Rama'), z(65, 'g', 'Zucker'), z(1, 'Stk.', 'Ei'), z(1, 'Pck.', 'Vanillezucker'), z(1, 'TL', 'Backpulver')) +
    gruppiert('Füllung', z(750, 'g', 'Quark'), z(225, 'g', 'Zucker'), z(5, 'Stk.', 'Eier'), z(1, 'Pck.', 'Vanillezucker'),
              z(1, 'Pck.', 'Vanillepuddingpulver', abt='Konserven & Vorrat'), z(1, 'Becher', 'Sahne', 'geschlagen')),
    [s('Teigzutaten verkneten, in eine gefettete Springform drücken und einen Rand hochziehen.'),
     s('Zucker und Eier schaumig rühren, die übrigen Füllungszutaten langsam dazugeben, zuletzt die Sahne unterheben.'),
     s('Die Füllung auf den Boden geben und bei 150 °C auf der unteren Schiene backen.', 60)],
    tags=['Kuchen', 'Dessert'], tipps=['Zubereitung des Bodens ergänzt.', 'Im ausgeschalteten Ofen bei leicht geöffneter Tür abkühlen lassen, dann reißt die Oberfläche weniger.'], **F))

R.append(rezept('rinderrouladen', 'Klassische Rinderrouladen', 'Hauptgerichte', None, 3,
    gruppiert('Für die Rouladen', z(5, 'Stk.', 'Rinderrouladen', 'à ca. 160–200 g, Oberschale'), z(5, 'Scheibe', 'Speck, durchwachsen'),
              z(5, 'Stk.', 'Gewürzgurken', 'dick, längs halbiert', abt='Konserven & Vorrat'), z(10, 'TL', 'Dijon-Senf'),
              z(2, 'Stk.', 'Schalotten, groß', 'fein gewürfelt'), z(0.5, 'EL', 'Butterschmalz', 'zum Anbraten'), z(None, '', 'Salz, Pfeffer'),
              z(None, '', 'Küchengarn', abt='Sonstiges')) +
    gruppiert('Für die Soße', z(0.5, 'Bund', 'Suppengrün', 'Lauch, Möhre, Sellerie, klein geschnitten'), z(2, 'Stk.', 'Schalotten, groß', 'grob geschnitten'),
              z(0.5, 'EL', 'Tomatenmark', abt='Konserven & Vorrat'), z(0.5, 'EL', 'Zucker', abt='Konserven & Vorrat'),
              z(450, 'ml', 'Rotwein, trocken', 'oder roter Traubensaft (100 % Direktsaft)'), z(450, 'ml', 'Rinderfond', 'gute Qualität, z. B. aus dem Glas', abt='Konserven & Vorrat'),
              z(60, 'g', 'Butter', 'eiskalt, gewürfelt'), z(0.5, 'Bund', 'Schnittlauch', 'zum Garnieren'), z(None, '', 'Salz, Pfeffer')),
    [s('Alles schneiden und bereitstellen. Den Ofen auf 160 °C Umluft vorheizen.'),
     s('Rouladen zwischen Frischhaltefolie 0,5–1 cm dünn und gleichmäßig klopfen.'),
     s('Salzen, pfeffern und je 2 TL Senf aufstreichen. Je 1 Scheibe Speck, 1 halbierte Gurke und etwas Schalotte darauflegen.'),
     s('Die Seiten einschlagen, straff aufrollen und mit Küchengarn zu Päckchen binden.'),
     s('Butterschmalz im Bräter stark erhitzen, die Rouladen rundum kräftig anbraten und herausnehmen.'),
     s('Suppengrün, grobe Schalotten, Tomatenmark und Zucker anschwitzen. Rotwein in 3 Portionen angießen und jeweils einkochen lassen.', 5),
     s('Fond dazugeben und die Rouladen einlegen. Mit Deckel bei 160 °C auf mittlerer Schiene schmoren. Wird die Soße zu dunkel, mehr Flüssigkeit im Blick behalten und gegen Ende den Deckel drauflassen.', 90),
     s('Garprobe: Noch zäh? Dann weiter schmoren. Danach herausnehmen, Garn entfernen und warm halten.', 20),
     s('Die Soße durch ein Sieb passieren und einkochen. Vom Herd nehmen, die eiskalte Butter einrühren und abschmecken.', 4),
     s('Mit Schnittlauch bestreuen und servieren.')],
    tags=['Fleisch', 'Schmoren', 'Klassiker'], zeiten={'arbeit': 50, 'kochen': 90, 'gesamt': 140},
    quelle={'name': 'emmikochteinfach.de', 'url': 'https://emmikochteinfach.de/'},
    ergibt='1 Portion = 1½ Rouladen. Soße gegenüber dem Original um ca. 50 % erhöht.',
    tipps=['Der Fond ist der wichtigste Geschmacksträger, hier nicht sparen.',
           'Lässt sich vorkochen und einfrieren: im Kühlschrank auftauen, sanft auf dem Herd erwärmen, ggf. etwas Fond dazu.'],
    passt=[('Beilage', 'Kartoffelknödel', None), ('Beilage', 'Semmelknödel', None), ('Beilage', 'Spätzle', None),
           ('Beilage', 'Rotkohl', None), ('Beilage', 'Glasierte Möhren', None), ('Beilage', 'Salzkartoffeln', None)]))

R.append(rezept('kuerbiscremesuppe', 'Kürbiscremesuppe', 'Suppen', 16, 3, [
    z(1, 'Stk.', 'Hokkaido-Kürbis'), z(1, 'Stk.', 'Zwiebel'), z(0.5, 'Flasche', 'Rama Cremefine'), z(0.5, 'Bund', 'Suppengemüse'),
    z(2, 'Stk.', 'Kartoffeln', 'groß'), z(1, 'Stk.', 'Lorbeerblätter', bis=2), z(0.5, 'TL', 'Öl', abt='Konserven & Vorrat'),
    z(None, '', 'Gemüsebrühe', 'je nach Wassermenge', abt='Konserven & Vorrat'), z(None, '', 'Salz, Pfeffer, Muskat')],
    [s('Gemüse würfeln. Die Zwiebel mit ca. ¼ vom Kürbis anbraten.'), s('Restliches Gemüse dazugeben, gut mit Wasser bedecken und Brühe dazu.'),
     s('Kochen, bis alles weich ist.', 60), s('Pürieren, Cremefine, Lorbeer und Gewürze dazugeben und kurz aufkochen.')],
    tags=['Vegetarisch', 'Herbst'], tipps=['Lorbeerblätter vor dem Servieren herausnehmen.', 'Hokkaido muss nicht geschält werden, die Schale wird beim Kochen weich.']))

R.append(rezept('linsen-mit-spaetzle', 'Linsen mit Spätzle', 'Hauptgerichte', 27, 3,
    gruppiert('Linsen', z(225, 'g', 'Linsen', abt='Konserven & Vorrat'), z(0.5, 'Bund', 'Suppengemüse'), z(1, 'Stk.', 'Zwiebel'),
              z(None, '', 'Speckwürfel'), z(None, '', 'Brühwürfel', abt='Konserven & Vorrat'), z(0.5, 'EL', 'Essig', bis=1.5, abt='Konserven & Vorrat'),
              z(None, '', 'Wiener Würstchen', 'mit Senf')) +
    gruppiert('Mehlschwitze', z(1.5, 'EL', 'Mehl'), z(1.5, 'EL', 'Butter')) +
    gruppiert('Spätzle', z(185, 'g', 'Mehl'), z(2, 'Stk.', 'Eier'), z(0.5, 'TL', 'Salz'), z(None, '', 'Wasser')),
    [s('Zwiebel und Speck anbraten, Suppengemüse dazugeben und mit Brühe ablöschen.'),
     s('Linsen waschen (je nach Sorte vorher einweichen) und dazugeben. Etwa 2 Teile Wasser auf 1 Teil Linsen kochen.', 45),
     s('15 Minuten vor Ende die Würstchen mitziehen lassen.'),
     s('Mehl in Butter schön braun anschwitzen, in die Linsen rühren und mit Essig abschmecken.'),
     s('Für die Spätzle Mehl, Eier, Salz und Wasser zu einem Teig verrühren, nicht zu flüssig und nicht zu fest. Ruhen lassen und dabei öfter schlagen, bis er Blasen wirft.', 30),
     s('Teig vom Brett in kochendes Salzwasser schaben. Sobald die Spätzle oben schwimmen, sind sie fertig.')],
    tags=['Schwäbisch', 'Fleisch', 'Klassiker'],
    tipps=['Veits Tipp: Brett und Messer immer wieder ins kochende Wasser tauchen, dann lässt sich der Teig viel leichter schaben.']))

for r in R:
    if r['quelle'].get('name', '').endswith('S. None'):
        r['quelle'] = {'name': 'Jackys Kochbuch'}
    json.dump(r, open(os.path.join(ZIEL, r['id'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(R), 'Rezepte geschrieben')
