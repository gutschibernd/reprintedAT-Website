#!/usr/bin/env python3
"""Baut die Website von reprinted nach public/.

Je Seite liegt eine Datei in quellen/seiten/. Oben stehen die Angaben (titel, beschreibung, pfad ...),
nach der Zeile --- folgt der Inhalt. Namen und Beispiele der fünf Leistungen stehen nur in LEISTUNGEN,
damit Startbild, Tabelle, Menü und Unterseiten immer übereinstimmen.

    python3 quellen/baue.py                      echte Website, für den eigenen Server
    python3 quellen/baue.py --vorschau <ordner>  dasselbe mit relativen Links, zum Herumzeigen
"""
import html as htmlmod, json, pathlib, re, shutil, sys
from skizzen import SKIZZEN

HIER = pathlib.Path(__file__).resolve().parent
ZIEL = HIER.parent / 'public'
DOMAIN, STAND, MAIL, TELEFON = 'https://reprinted.at', '2026-12-23', 'reprintedAT@proton.me', '+43 664 996 40 96'
# Bestätigung der Inhaberschaft für Google Search Console und Bing Webmaster Tools, muss auf der Startseite bleiben
GOOGLE, BING = 'FInfY_BhS7cdh1ToNcsrff_ckktnxlKcfWKX1Kjz-rE', 'B98EEAAEBF74735168A340CC6E3A098D'

# Schlüssel: wort (re: ...), pfad, 3D-Teil, Fläche dahinter, dunkel, Bildtext, Schilder von/zu im Startbild, Linktext, Betreff, Tabelle, Schieber
LEISTUNGEN = {
 'drucken': dict(pfad='/3d-druck/', teil='drache', flaeche='#ffffff', kurz='3D-Druck nach Ihrer Datei', bild='Wir drucken das Teil nach Ihrer 3D-Datei, hier einen beweglichen Drachen.', von='Ihre 3D-Datei', zu='Ihr gedrucktes Teil', mehr='Mehr zum 3D-Druck', betreff='3D-Druck',
   schickt='eine 3D-Datei oder den Link zum Modell', wir='Druck', schilder=('3D-Datei', 'gedruckt'), name='Überblenden zwischen 3D-Datei und gedrucktem Teil', fokus='52%', fokusm='74%',
   vor='Gelenkdrache als Drahtgitter in einer 3D-Datei', nach='Derselbe Drache gedruckt, mit Hörnern und beweglichen Gliedern',
   text='Wir prüfen Ihre Datei, stimmen Werkstoff und Farbe mit Ihnen ab und drucken das Teil. Der Drache im Bild kommt beweglich und in einem Stück aus dem Drucker.',
   angaben=[('Werkstoffe', 'PLA, PETG, ASA, TPU'), ('Größe', 'bis 350 mm, darüber in Segmenten')]),
 'konstruieren': dict(pfad='/konstruktion/', teil='adapter', flaeche='#55263d', dunkel=True, kurz='CAD-Modell nach Vorlage', bild='Wir konstruieren und drucken das Teil nach Ihrer Skizze, hier einen Schlauchadapter.', von='Ihre Skizze', zu='Ihr Adapter', mehr='Mehr zur Konstruktion', betreff='Konstruktion',
   schickt='eine Skizze, ein Foto oder Maße', wir='Konstruktion und Druck', schilder=('Skizze', 'eingebaut'), name='Überblenden zwischen Skizze und eingebautem Teil', fokus='46%', fokusm='46%',
   vor='Handskizze des Adapters auf Karopapier mit den Maßen 100, 70 und 140 Millimeter', nach='Gedruckter Adapter verbindet einen dicken schwarzen Schlauch mit einem dünneren weißen Rohr',
   text='Aus Ihrer Vorlage erstellen wir ein 3D-Modell und fertigen danach das Teil. Der Adapter im Bild verbindet einen Schlauch mit 100 mm und ein Rohr mit 70 mm Durchmesser.',
   angaben=[('Vorlage', 'Skizze, Foto, Maße oder Muster'), ('Daten', 'STEP und STL')]),
 'ersetzen': dict(pfad='/ersatzteil-nachfertigen/', teil='fernbedienung', flaeche='#f5e8cc', kurz='Ersatzteile nach Muster', bild='Wir messen das gebrochene Teil aus und fertigen es neu, hier einen Batteriedeckel.', von='Ihr altes Teil', zu='Ihr neuer Deckel', mehr='Mehr zu Ersatzteilen', betreff='Ersatzteil',
   schickt='das alte Teil oder Fotos mit Maßen', wir='Aufmaß, Konstruktion und Druck', schilder=('gebrochen', 'ersetzt'), name='Überblenden zwischen gebrochenem und neuem Deckel', fokus='50%', fokusm='50%',
   vor='Fernbedienung ohne Batteriedeckel, davor der gebrochene Deckel in zwei Stücken', nach='Dieselbe Fernbedienung mit neuem, gedrucktem Batteriedeckel',
   text='Sie schicken uns das alte Teil oder das Gerät, in das es eingebaut wird. Fotos mit den wichtigsten Maßen reichen ebenfalls. Wir zeichnen das Teil nach und fertigen es neu.',
   angaben=[('Werkstoffe', 'PETG, ASA oder TPU, je nach Einsatz'), ('Stückzahl', 'ab einem Stück')]),
 'entwickeln': dict(pfad='/prototyp-kleinserie/', teil='pflanze', flaeche='#2e1020', dunkel=True, kurz='Prototypen mit Elektronik', bild='Wir bauen aus Ihrer Idee einen Prototyp, hier einen Sensor, der bei trockener Erde leuchtet.', von='Ihre Idee', zu='Ihr Prototyp', mehr='Mehr zu Prototypen', betreff='Prototyp',
   schickt='eine Produktidee', wir='Konstruktion, Elektronik und Druck', schilder=('Idee', 'Prototyp'), name='Überblenden zwischen Ideenskizze und Prototyp', fokus='50%', fokusm='50%',
   vor='Handskizze eines Pflanzensensors im Blumentopf mit Notizen: leuchtet, wenn die Erde trocken ist, misst Feuchtigkeit, Gehäuse gedruckt in zwei Teilen', nach='Fertiger Pflanzensensor im Topf mit leuchtendem Tropfen, daneben Deckel und Unterteil mit Platine',
   text='Wir entwickeln Gehäuse und Elektronik, bis Sie Ihre Idee in der Hand halten und testen können. Das Gerät im Bild misst die Feuchtigkeit der Erde und leuchtet, wenn die Pflanze Wasser braucht.',
   angaben=[('Umfang', 'Gehäuse, Platine, Tasten, Anzeige'), ('Weiterführung', 'Überarbeitung und Kleinserie')]),
 'silikon': dict(pfad='/silikonteile/', teil='butter', flaeche='#f8ddd6', kurz='Formen und Dichtungen', bild='Wir gießen eine Silikonform mit Ihrem Motiv, hier für Butter mit Edelweiß.', von='Ihr Motiv', zu='Ihre Silikonform', mehr='Mehr zu Silikonformen', betreff='Silikon',
   schickt='ein Logo, ein Motiv oder ein Muster', wir='Konstruktion und Silikonguss', schilder=('Silikonform', 'Butter'), name='Überblenden zwischen Silikonform und Butterstücken', fokus='50%', fokusm='50%',
   vor='Rote Silikonform mit acht Mulden, am Boden jeder Mulde ein Edelweiß', nach='Acht Butterstücke mit erhabenem Edelweiß',
   text='Wir gießen Silikonformen mit Ihrem Motiv und fertigen Dichtungen nach Muster. Die Form im Bild prägt ein Edelweiß in acht Butterstücke.',
   angaben=[('Härte', 'Shore A 20 bis 60'), ('Größe', 'bis etwa 300 mm')]),
}
SPITZ = '<svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h15M11 2l6 6-6 6"/></svg>'
LOGO = '<span>re</span><span class="p">p</span><span>rinte</span><span class="p d">p</span>'
wort = lambda w: f'<span class="re">re<i class="dp"></i></span> {w}'
WEITERE = [('Über uns', '/ueber-uns/'), ('Häufige Fragen', '/faq/'), ('Kontakt', '/kontakt/')]


def bild(name, alt, sizes, b, h, klasse='', traege=True, klein=1100):
    return f'<img{" class=" + chr(34) + klasse + chr(34) if klasse else ""} src="/bilder/{name}.webp" srcset="/bilder/{name}-klein.webp {klein}w, /bilder/{name}.webp {b}w" sizes="{sizes}" alt="{alt}" width="{b}" height="{h}"{" loading=" + chr(34) + "lazy" + chr(34) if traege else ""}>'


def vergleich(p, traege=True):
    r = LEISTUNGEN[p]; g = '(max-width:760px) 130vw, 96vw'
    return (f'<div class="vergleich{" hoch" if p == "ersetzen" else ""}" data-name="{r["name"]}" style="--fokus:{r["fokus"]};--fokusm:{r["fokusm"]}">{bild(p + "-nach", r["nach"], g, 2400, 1200, "nach", traege)}{bild(p + "-vor", r["vor"], g, 2400, 1200, "vor", traege)}'
            f'<span class="schild links">{r["schilder"][0]}</span><span class="schild rechts">{r["schilder"][1]}</span></div>')


angaben = lambda l: '<dl>' + ''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in l) + '</dl>'


def tabelle():
    z = []
    for i, (p, r) in enumerate(LEISTUNGEN.items()):
        z.append(f'''    <article class="eintrag{' offen' if i == 0 else ''}">
      <h3><button class="zeile" type="button" aria-expanded="{'true' if i == 0 else 'false'}" aria-controls="p-{p}"><span class="wort">{wort(p)}</span><span class="hat">{r['schickt']}</span><span class="bekommt">{r['wir']}</span><img class="mini" src="/bilder/t-{r['teil']}.webp" alt="" width="300" height="300"><i class="auf" aria-hidden="true"></i></button></h3>
      <div class="falte" id="p-{p}"><div>
        {vergleich(p, i > 0)}
        <div class="dazu"><p>{r['text']}</p>{angaben(r['angaben'])}<div class="stapel"><a class="knopf" href="{r['pfad']}">{r['mehr']}</a><a class="knopf leise" href="#anfrage" data-fuer="{p}">Anfrage senden</a></div></div>
      </div></div>
    </article>''')
    return '\n'.join(z)


def kopf(start, pfad):
    li = ''.join(f'<a href="{r["pfad"]}"><img src="/bilder/t-{r["teil"]}.webp" alt="" width="300" height="300" loading="lazy"><span><b>{wort(p)}</b>{r["kurz"]}</span></a>' for p, r in LEISTUNGEN.items())
    hier = lambda p: ' aria-current="page"' if p == pfad else ''
    return f'''<header class="kopf">
      <a class="logo" href="/" aria-label="reprinted, Startseite">{LOGO}</a>
      <nav class="haupt" aria-label="Hauptmenü"><div><a href="/#leistungen">Leistungen<svg width="14" height="10" viewBox="0 0 14 10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 2 5 5 5-5"/></svg></a><div class="liste">{li}</div></div><a href="/silikonteile/"{hier('/silikonteile/')}>Silikonformen</a><a href="/prototyp-kleinserie/"{hier('/prototyp-kleinserie/')}>Prototypen</a><a href="/ueber-uns/"{hier('/ueber-uns/')}>Über uns</a></nav>
      <a class="knopf klein" href="{'#anfrage' if start or pfad == '/kontakt/' else '/kontakt/'}">Anfrage senden</a>
      <a class="menueknopf" href="#fuss">Menü</a>
    </header>'''


def menue():
    return f'''<dialog class="menue" id="menue" aria-label="Menü"><div><a class="logo" href="/" aria-label="reprinted, Startseite">{LOGO}</a><button class="menueknopf" type="button" data-zu>Schließen</button></div>
<ul>{''.join(f'<li><a href="{r["pfad"]}"><span>{wort(p)}</span><img src="/bilder/t-{r["teil"]}.webp" alt="" width="300" height="300" loading="lazy"></a></li>' for p, r in LEISTUNGEN.items())}</ul>
<a class="knopf" href="/kontakt/">Anfrage senden</a><p class="mehr">{''.join(f'<a href="{z}">{n}</a>' for n, z in WEITERE)}</p></dialog>'''


def vorlage(p, an):
    """Was der Kunde schickt: Datei, Skizze, Foto, Idee oder Motiv. Liegt im Startbild links neben dem Teil"""
    foto = lambda n, h: f'<img src="/bilder/v-{n}.webp" alt="" width="800" height="{h}"{"" if an else " loading=" + chr(34) + "lazy" + chr(34)}>'
    inhalt, art = {'drucken': lambda: ('<b>drache.stl</b>' + foto('drache', 500), ' datei'), 'konstruieren': lambda: (SKIZZEN['adapter'](), ''), 'ersetzen': lambda: (foto('bruch', 600) + SKIZZEN['bruch'](), ' foto'),
                   'entwickeln': lambda: (SKIZZEN['sensor'](), ''), 'silikon': lambda: (SKIZZEN['edelweiss'](), '')}[p]()
    r = LEISTUNGEN[p]
    return f'<div class="vorlage{" an" if an else ""}" data-teil="{r["teil"]}"><div class="zettel{art}">{inhalt}</div><span class="etikett">{r["von"]}</span></div>'


def szene(aktiv, alle):
    v = ''.join(vorlage(p, p == aktiv) for p in LEISTUNGEN if alle or p == aktiv)
    return f'<div class="szene" id="szene" aria-hidden="true">{v}<svg class="bogen"><path class="linie" pathLength="1"/><path class="spitze"/></svg><span class="etikett zu">{LEISTUNGEN[aktiv]["zu"]}</span></div>'


def held(start, h1, vorspann, aktiv, pfad):
    r = LEISTUNGEN[aktiv]
    if start:
        ka = ''.join(f'<button type="button" data-teil="{q["teil"]}" data-text="{q["bild"]}" data-zu="{q["zu"]}" data-ziel="{q["pfad"]}" data-mehr="{q["mehr"]}" aria-pressed="{"true" if p == aktiv else "false"}"><img src="/bilder/t-{q["teil"]}.webp" alt="" width="300" height="300"><span>{wort(p)}</span></button>' for p, q in LEISTUNGEN.items())
        wahl = f'<div class="wahl" role="group" aria-label="Beispiel auswählen">{ka}</div>'
        knoepfe = '<a class="knopf" href="#anfrage">Anfrage senden</a><a class="knopf leise" href="#leistungen">Leistungen ansehen</a>'
        leg = f'<b>{wort(aktiv)}</b><p>{r["bild"]}</p><a class="pfeil" href="{r["pfad"]}"><span>{r["mehr"]}</span>{SPITZ}</a>'
    else:
        ka = ''.join(f'<a href="{q["pfad"]}"{" aria-current=" + chr(34) + "page" + chr(34) if p == aktiv else ""}><img src="/bilder/t-{q["teil"]}.webp" alt="" width="300" height="300"><span>{wort(p)}</span></a>' for p, q in LEISTUNGEN.items())
        wahl = f'<nav class="wahl" aria-label="Alle Leistungen">{ka}</nav>'
        knoepfe = f'<a class="knopf" href="/kontakt/#{aktiv}">Anfrage senden</a><a class="knopf leise" href="#mehr">Mehr erfahren</a>'
        leg = f'<b>{wort(aktiv)}</b><p>{r["bild"]}</p>'
    dunkel = r.get('dunkel')
    return f'''  <section class="held{'' if start else ' unter'}{' dunkel' if dunkel else ''}" id="held" data-teil="{r['teil']}" style="--flaeche:{r['flaeche']};--tinte:{'#fff' if dunkel else '#2e1020'};--gegen:{'#2e1020' if dunkel else '#fff'}">
    <div class="grund" aria-hidden="true"></div>
    <canvas id="ansicht" tabindex="0" role="img" aria-label="{r['bild']} Mit den Pfeiltasten drehen."></canvas>
    {szene(aktiv, start)}
    <noscript><img class="ohne" src="/bilder/g-{r['teil']}.webp" alt=""></noscript>
    {kopf(start, pfad)}
    <div class="ansage">
      <h1>{h1}</h1>
      <p>{vorspann}</p>
      <div class="paar">{knoepfe}</div>
    </div>
    <div class="unten">
      <div class="legende" id="legende" aria-live="polite">{leg}</div>
      {wahl}
    </div>
  </section>'''


def anfrage(ebene='h2'):
    chips = ''.join(f'<label><input type="radio" name="art" value="{p}" data-betreff="{r["betreff"]}"><span>{p}</span></label>' for p, r in LEISTUNGEN.items())
    kontakt = '' if ebene == 'h2' else angaben([('E-Mail', f'<a href="mailto:{MAIL}">{MAIL}</a>'), ('Telefon', f'<a href="tel:{TELEFON.replace(" ", "")}">{TELEFON}</a>'), ('Versand', 'Österreich und EU')])
    return f'''  <section id="anfrage" class="anfrage">
    <div><{ebene}>Anfrage</{ebene}><p>Eine kurze Beschreibung genügt für den Anfang. Werkstoff, Maße und Stückzahl klären wir danach gemeinsam mit Ihnen.</p>{kontakt}</div>
    <form id="post">
      <fieldset><legend>Leistung</legend>{chips}<label><input type="radio" name="art" value="offen" checked><span>noch offen</span></label></fieldset>
      <label class="gross" for="text">Beschreibung</label>
      <textarea id="text" rows="6" placeholder="Zum Beispiel: Silikonform für Eiswürfel mit unserem Logo, Würfel 5 × 5 cm, vier Formen."></textarea>
      <div class="ende"><button class="knopf" type="submit">E-Mail öffnen</button><p>Ihr E-Mail-Programm öffnet sich mit diesem Text. Fotos und Dateien hängen Sie dort an. Falls sich nichts öffnet, schreiben Sie uns an <a href="mailto:{MAIL}">{MAIL}</a>.</p></div>
      <p class="recht">Teile und Formen, die wir nach Ihren Vorgaben anfertigen, sind vom Rücktrittsrecht für Verbraucher ausgenommen (§ 18 Abs. 1 Z 3 FAGG). Mehr dazu in den <a href="/faq/#ruecktritt">häufigen Fragen</a>.</p>
    </form>
  </section>'''


def ende_leistung(aktiv, a):
    n = list(LEISTUNGEN); p = n[(n.index(aktiv) + 1) % len(n)]; r = LEISTUNGEN[p]
    return f'''  <a class="weiter" href="{r['pfad']}"><span><small>Nächste Leistung: {r['kurz']}</small><span class="wort">{wort(p)}</span></span><img src="/bilder/t-{r['teil']}.webp" alt="" width="300" height="300" loading="lazy"></a>
  <section class="band"><h2>{a['anfrage']}</h2><div><p>{a['anfragetext']}</p><a class="knopf" href="/kontakt/#{aktiv}">Anfrage senden</a></div></section>'''


def fuss():
    l = ''.join(f'<a href="{r["pfad"]}">{wort(p)}</a>' for p, r in LEISTUNGEN.items())
    return f'''<footer class="fuss" id="fuss">
  <nav aria-label="Fußzeile"><div>{l}</div><div>{''.join(f'<a href="{z}">{t}</a>' for t, z in WEITERE)}<a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a></div><div><span>Florian Dorighi und Bernd Gutschi GesbR, Villach</span><a href="mailto:{MAIL}">{MAIL}</a><a href="tel:{TELEFON.replace(' ', '')}">{TELEFON}</a></div></nav>
  <a class="logo riesig" href="/" aria-label="reprinted, Startseite">{LOGO}</a>
</footer>'''


# ---------- Angaben für Suchmaschinen ----------
FIRMA = {"@type": "ProfessionalService", "@id": DOMAIN + "/#firma", "name": "reprinted", "alternateName": ["reprinted.at", "reprinted Villach"], "legalName": "Florian Dorighi und Bernd Gutschi GesbR",
  "url": DOMAIN + "/", "logo": DOMAIN + "/favicon.svg", "image": DOMAIN + "/og.png", "email": MAIL, "telephone": TELEFON.replace(" ", ""),
  "description": "3D-Druck, Konstruktion, Ersatzteile, Prototypen mit Elektronik und Silikonformen aus Villach. Fertigung ab einem Stück, Versand in Österreich und der EU.",
  "address": {"@type": "PostalAddress", "addressLocality": "Villach", "postalCode": "9500", "addressRegion": "Kärnten", "addressCountry": "AT"},
  "areaServed": [{"@type": "Country", "name": "Österreich"}, {"@type": "Country", "name": "Deutschland"}, {"@type": "Place", "name": "Europäische Union"}],
  "founder": [{"@type": "Person", "name": "Bernd Gutschi"}, {"@type": "Person", "name": "Florian Dorighi"}],
  "knowsAbout": ["3D-Druck", "FDM", "Silikonguss", "Silikonformen", "CAD-Konstruktion", "Prototypenbau", "Ersatzteile nachfertigen", "STEP", "STL"],
  "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Leistungen", "itemListElement": [{"@type": "Offer", "itemOffered": {"@id": DOMAIN + r["pfad"] + "#service"}} for r in LEISTUNGEN.values()]}}
FRAGE = re.compile(r'<details[^>]*><summary>(.*?)(?:<i class="auf"[^>]*></i>)?</summary>(.*?)</details>', re.S)
klartext = lambda s: re.sub(r'\s+', ' ', htmlmod.unescape(re.sub(r'<[^>]+>', ' ', s))).strip().replace(' .', '.').replace(' ,', ',')


def schema(a, inhalt):
    url, start = DOMAIN + a['pfad'], a['pfad'] == '/'
    g = [FIRMA, {"@type": "WebSite", "@id": DOMAIN + "/#website", "url": DOMAIN + "/", "name": "reprinted", "inLanguage": "de-AT", "publisher": {"@id": FIRMA["@id"]}}] if start else [{"@type": "ProfessionalService", "@id": FIRMA["@id"], "name": "reprinted", "url": DOMAIN + "/"}]
    if a.get('serviceart'):
        g.append({"@type": "Service", "@id": url + "#service", "name": a.get('h1') or klartext(re.search(r'<h1>(.*?)</h1>', inhalt)[1]), "serviceType": a['serviceart'], "description": a['beschreibung'], "url": url, "provider": {"@id": FIRMA["@id"]}, "areaServed": "AT"})
    if a['pfad'] == '/ueber-uns/':
        g.append({"@type": "AboutPage", "@id": url + "#seite", "url": url, "name": "Über uns", "inLanguage": "de-AT", "about": {"@id": FIRMA["@id"]}})
    f = FRAGE.findall(inhalt)
    if f:
        g.append({"@type": "FAQPage", "@id": url + "#fragen", "inLanguage": "de-AT", "mainEntity": [{"@type": "Question", "name": klartext(q), "acceptedAnswer": {"@type": "Answer", "text": klartext(w)}} for q, w in f]})
    if not start:
        g.append({"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "reprinted", "item": DOMAIN + "/"}, {"@type": "ListItem", "position": 2, "name": a['titel'].split(' | ')[0], "item": url}]})
    return json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False)


# ---------- Seite zusammensetzen ----------
# {{bild name|Alternativtext|sizes|breite|höhe|breite klein}}  {{schieber drucken}}  {{wort drucken}}  {{tabelle}}  {{anfrage}}  {{leistung drucken}}
def ersetze(m):
    k, _, w = m.group(1).partition(' ')
    if k == 'bild': n, alt, s, b, h, kl = w.split('|'); return bild(n, alt, s, int(b), int(h), klein=int(kl))
    if k == 'schieber': return vergleich(w)
    if k == 'wort': return wort(w)
    if k == 'tabelle': return tabelle()
    if k == 'anfrage': return anfrage(w or 'h2')
    if k == 'leistung': r = LEISTUNGEN[w]; return f'<div class="dazu"><p>{r["text"]}</p>{angaben(r["angaben"])}</div>'
    if k == 'pfeil': z, t = w.split('|'); return f'<a class="pfeil" href="{z}"><span>{t}</span>{SPITZ}</a>'
    raise ValueError(k)


def lies(d):
    kopfteil, inhalt = d.read_text(encoding='utf-8').split('\n---\n', 1)
    return dict(z.split(': ', 1) for z in kopfteil.strip().splitlines()), re.sub(r'\{\{(.+?)\}\}', ersetze, inhalt).replace('<summary>', '<summary><span>').replace('</summary>', '</span><i class="auf" aria-hidden="true"></i></summary>')


def seite(a, inhalt, schrift):
    start, l = a['pfad'] == '/', a.get('leistung'); e = lambda s: s.replace('"', '&quot;')
    oben = held(start, a['h1'], a['vorspann'], l, a['pfad']) if l else kopf(False, a['pfad'])
    unten = ende_leistung(l, a) if l and not start else ''
    skripte = '<script src="/js/seite.js" defer></script>' + ('<script src="/js/tabelle.js" defer></script>' if start else '') + ('<script type="module" src="/js/start.js"></script>' if l else '')
    extra = f'<meta name="google-site-verification" content="{GOOGLE}">\n<meta name="msvalidate.01" content="{BING}">\n' if start else '<meta name="robots" content="noindex, follow">\n' if a.get('noindex') else ''
    ganz = l or a.get('voll')
    return f'''<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>{a['titel']}</title>
<meta name="description" content="{e(a['beschreibung'])}">
<meta name="viewport" content="width=device-width, initial-scale=1">
{extra}<meta name="theme-color" content="{LEISTUNGEN[l]['flaeche'] if l else '#ffffff'}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="canonical" href="{DOMAIN}{a['pfad']}">
<meta property="og:type" content="website"><meta property="og:site_name" content="reprinted"><meta property="og:locale" content="de_AT">
<meta property="og:url" content="{DOMAIN}{a['pfad']}"><meta property="og:title" content="{e(a['titel'])}"><meta property="og:description" content="{e(a['beschreibung'])}">
<meta property="og:image" content="{DOMAIN}{a.get('ogbild', '/og.png')}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
{schrift}
<link rel="stylesheet" href="/stil.css">
{'<link rel="modulepreload" href="/js/ansicht.js">' if l else ''}
<script type="application/ld+json">{schema(a, inhalt)}</script>
{skripte}
</head>
<body>
<a class="sprung" href="#mehr">Zum Inhalt</a>
{'' if l else oben + chr(10)}<main>
{oben if l else ''}
{'<div id="mehr">' if ganz else '<div id="mehr" class="schlicht">'}
{inhalt.strip()}
</div>
{unten}
</main>
{menue()}
{fuss()}
</body>
</html>
'''


def zusammen(html):
    """„3D-Datei" und Ähnliches nicht am Bindestrich umbrechen, nur im sichtbaren Text"""
    kopfteil, rest = html.split('<body>', 1)
    return kopfteil + '<body>' + re.sub(r'(<a class="knopf[^>]*)?>([^<]+)(?=<)', lambda m: m[0] if m[1] else '>' + re.sub(r'\b(3D-\w+|40-fach)', r'<span class="nb">\1</span>', m[2]), rest)


def relativ(html, pfad):
    """Vorschau: absolute Pfade der Website in relative umschreiben"""
    hoch = '../' * (0 if pfad in ('/', '/404.html') else pfad.strip('/').count('/') + 1)
    def um(p):
        weg, _, anker = p.partition('#'); weg = weg[1:]
        if weg == '' or weg.endswith('/'): weg += 'index.html'
        return hoch + weg + ('#' + anker if anker else '')
    html = re.sub(r'(href|src|data-ziel)="(/[^"]*)"', lambda m: f'{m[1]}="{um(m[2])}"', html)
    return re.sub(r'srcset="([^"]*)"', lambda m: 'srcset="' + ', '.join(um(t.split()[0]) + ' ' + t.split()[1] for t in m[1].split(', ')) + '"', html)


def pruefe_recht(ziel):
    """Bricht ab, wenn eine Seite etwas von Dritten lädt."""
    laden = re.compile(r'<(?:link|script|img|iframe|source|video|audio)\b[^>]*?(?:href|src|srcset)="(https?:)?//([^"/]+)[^>]*>|url\(["\']?(https?:)?//|@import')
    for d in [*ziel.rglob('*.html'), *ziel.rglob('*.css')]:
        for m in laden.finditer(d.read_text(encoding='utf-8')):
            if 'rel="canonical"' not in m[0]: sys.exit(f'ABBRUCH: {d.name} lädt etwas von Dritten: {m[0][:120]}')
    print('Nichts wird von Dritten geladen.')


def main():
    vorschau = pathlib.Path(sys.argv[2]) if sys.argv[1:2] == ['--vorschau'] else None
    ziel = vorschau or ZIEL
    # Die Schrift kommt immer vom eigenen Server, nie von Google. Ohne die Datei wird nicht gebaut.
    if not (ZIEL / 'schriften/gabarito.woff2').exists(): sys.exit('ABBRUCH: public/schriften/gabarito.woff2 fehlt.')
    schrift = '<link rel="preload" href="/schriften/gabarito.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="stylesheet" href="/schriften/gabarito.css">'
    karte = []
    for d in sorted((HIER / 'seiten').glob('*.html')):
        a, inhalt = lies(d); html = zusammen(seite(a, inhalt, schrift))
        z = ziel / (a['pfad'].strip('/') + '/index.html' if a['pfad'].endswith('/') else a['pfad'].strip('/')); z = ziel / 'index.html' if a['pfad'] == '/' else z
        z.parent.mkdir(parents=True, exist_ok=True); z.write_text(relativ(html, a['pfad']) if vorschau else html, encoding='utf-8')
        if not a.get('noindex'): karte.append((a['pfad'], a.get('stand', STAND)))
    if vorschau:
        for o in ('bilder', 'js', 'modelle', 'schriften'): shutil.copytree(ZIEL / o, ziel / o, dirs_exist_ok=True)
        for f in ('stil.css', 'favicon.svg'): shutil.copy(ZIEL / f, ziel / f)
    else:
        (ziel / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{DOMAIN}{p}</loc><lastmod>{am}</lastmod></url>\n' for p, am in sorted(karte)) + '</urlset>\n', encoding='utf-8')
    print('gebaut:', len(list((HIER / 'seiten').glob('*.html'))), 'Seiten nach', ziel)
    pruefe_recht(ziel)


if __name__ == '__main__':
    main()
