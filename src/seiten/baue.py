#!/usr/bin/env python3
"""Baut die statischen Seiten von reprinted.at nach public/.

Quelle: src/seiten/_rahmen.html (Kopf, Menü, Fuß, Dialoge) und je Seite eine
HTML-Datei mit dem Inhalt. Aufruf aus dem Repo-Wurzelordner:

    python3 src/seiten/baue.py

Danach public/ committen. Texte nur in src/seiten/ ändern, nicht in public/.
"""
import html as htmlmod
import json
import pathlib
import re

HIER = pathlib.Path(__file__).resolve().parent
ZIEL = HIER.parent.parent / "public"
DOMAIN = "https://reprinted.at"
STAND = "2026-12-21"
TELEFON = "+43 664 996 40 96"
# Bestätigung der Inhaberschaft für die Google Search Console (Property https://reprinted.at/).
# Muss auf der Startseite stehen bleiben, sonst verfällt die Bestätigung.
GOOGLE_BESTAETIGUNG = "FInfY_BhS7cdh1ToNcsrff_ckktnxlKcfWKX1Kjz-rE"
# Dasselbe für die Bing Webmaster Tools.
BING_BESTAETIGUNG = "B98EEAAEBF74735168A340CC6E3A098D"

FIRMA = {
    "@type": "ProfessionalService",
    "@id": DOMAIN + "/#firma",
    "name": "reprinted",
    "alternateName": ["reprinted.at", "reprinted Villach"],
    "legalName": "Florian Dorighi und Bernd Gutschi GesbR",
    "url": DOMAIN + "/",
    "logo": DOMAIN + "/favicon.svg",
    "image": DOMAIN + "/og.png",
    "email": "reprintedAT@proton.me",
    "telephone": TELEFON.replace(" ", ""),
    "description": "Konstruktion und Fertigung von Teilen ab einem Stück in Villach: "
                   "CAD-Konstruktion nach Foto, Skizze oder Musterteil, 3D-Druck (FDM bis 350 mm) "
                   "und Silikonguss in gedruckten Formen (Shore A 20 bis 60). Die Services lassen sich kombinieren.",
    "address": {"@type": "PostalAddress", "addressLocality": "Villach", "postalCode": "9500",
                "addressRegion": "Kärnten", "addressCountry": "AT"},
    "areaServed": [{"@type": "Country", "name": "Österreich"}, {"@type": "Country", "name": "Deutschland"},
                   {"@type": "Place", "name": "Europäische Union"}],
    "founder": [{"@type": "Person", "name": "Bernd Gutschi"}, {"@type": "Person", "name": "Florian Dorighi"}],
    "knowsAbout": ["3D-Druck", "FDM", "Silikonguss", "Silikonformen", "CAD-Konstruktion",
                   "Reverse Engineering", "Ersatzteile nachfertigen", "STEP", "STL"],
    "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Services", "itemListElement": [
        {"@type": "Offer", "itemOffered": {"@id": DOMAIN + "/3d-druck/#service"}},
        {"@type": "Offer", "itemOffered": {"@id": DOMAIN + "/silikonteile/#service"}},
        {"@type": "Offer", "itemOffered": {"@id": DOMAIN + "/konstruktion/#service"}},
    ]},
}

SERVICES = {
    "3d-druck": {
        "name": "3D-Druck ab einem Stück (3Dprinting by reprinted)",
        "serviceType": "3D-Druck-Service",
        "description": "FDM-3D-Druck nach Ihrer Datei (STL, STEP, OBJ, 3MF) in PLA, PETG, ASA und TPU, "
                       "bis 350 mm, größere Teile in Segmenten. Ab einem Stück bis zur Kleinserie, "
                       "Richtpreis online, Angebot in 48 Stunden. Ohne Datei zuerst Konstruktion.",
    },
    "silikonteile": {
        "name": "Silikonteile und Gießformen ab einem Stück (silicon by reprinted)",
        "serviceType": "Silikonguss, Einzelanfertigung und Kleinserie",
        "description": "Silikonteile und Silikon-Gießformen, gegossen in 3D-gedruckten Formen, Shore A 20 bis 60, "
                       "bis ca. 300 mm. Die Form bleibt bei uns, Nachbestellungen kosten nur den Guss.",
    },
    "konstruktion": {
        "name": "CAD-Konstruktion nach Foto, Skizze oder Musterteil (design by reprinted)",
        "serviceType": "CAD-Konstruktion und Reverse Engineering von Ersatzteilen",
        "description": "Aus Skizze, Foto, Maßen oder dem alten Teil entsteht eine STEP- und STL-Datei, "
                       "auf Wunsch mit Zeichnung als PDF und gleich anschließender Fertigung im 3D-Druck "
                       "oder Silikonguss. Fixpreis im Angebot, die Datei gehört dem Kunden.",
    },
}

# Datei, Pfad, Titel, Beschreibung, in Sitemap
SEITEN = [
    ("start", "/", "3D-Druck, Silikonteile und Konstruktion aus Österreich | reprinted",
     "reprinted aus Villach fertigt Teile ab einem Stück: 3D-Druck, Silikonteile und CAD-Konstruktion nach Foto "
     "oder altem Teil. Versand in Österreich und der EU, Angebot in 48 Stunden.", True),
    ("3d-druck", "/3d-druck/", "3D-Druck ab einem Stück | 3Dprinting by reprinted",
     "3D-Druck nach Ihrer Datei in PLA, PETG, ASA oder TPU, bis 350 mm. Datei hochladen, Richtpreis sofort, "
     "Angebot in 48 Stunden. Keine Datei? Wir konstruieren das Teil.", True),
    ("silikonteile", "/silikonteile/", "Silikonteile und Gießformen ab einem Stück | silicon by reprinted",
     "Silikonteile und Silikonformen einzeln oder als Kleinserie, Shore A 20 bis 60, gegossen in gedruckten "
     "Formen. Nachbestellung kostet nur den Guss. Angebot in 48 Stunden.", True),
    ("konstruktion", "/konstruktion/", "Konstruktion nach Foto, Skizze oder altem Teil | design by reprinted",
     "Aus Foto, Skizze oder dem alten Teil wird eine STEP- und STL-Datei. Auf Wunsch gleich gedruckt oder in "
     "Silikon gegossen. Fixpreis vorab, Angebot in 48 Stunden.", True),
    ("kontakt", "/kontakt/", "Kontakt | reprinted",
     "Schreiben Sie uns: Anfrage zu 3D-Druck, Silikonteilen, Konstruktion oder einer Kombination. "
     "Antwort binnen 48 Stunden.", True),
    ("ersatzteil-nachfertigen", "/ersatzteil-nachfertigen/", "Ersatzteil nachfertigen lassen im 3D-Druck | reprinted",
     "Das Ersatzteil gibt es nicht mehr zu kaufen? Wir messen das alte Teil aus, konstruieren es neu und "
     "drucken es ab einem Stück. Foto oder Teil schicken, Fixpreis in 48 Stunden.", True),
    ("3d-modell-erstellen-lassen", "/3d-modell-erstellen-lassen/", "3D-Modell erstellen lassen: STL und STEP | reprinted",
     "Sie brauchen eine Datei für den 3D-Druck? Wir konstruieren Ihr Teil nach Foto, Skizze, Maßen oder Muster "
     "und liefern STEP und STL. Fixpreis vorab, die Datei gehört Ihnen.", True),
    ("prototyp-kleinserie", "/prototyp-kleinserie/", "Prototyp und Kleinserie im 3D-Druck | reprinted",
     "Ein Stück zum Testen, danach die Kleinserie aus derselben Datei: 3D-Druck in PLA, PETG, ASA und TPU "
     "oder Silikonguss. Richtpreis online, Angebot in 48 Stunden.", True),
    ("3d-druck-villach", "/3d-druck-villach/", "3D-Druck in Villach und Kärnten | reprinted",
     "3D-Druck-Service aus Villach: Datei hochladen oder Teil beschreiben, Angebot in 48 Stunden, "
     "Versand in ganz Kärnten. Auch telefonisch unter +43 664 996 40 96.", True),
    ("3d-druck-oesterreich", "/3d-druck-oesterreich/", "3D-Druck aus Österreich mit Versand in die EU | reprinted",
     "3D-Druck, Silikonteile und Konstruktion aus Villach, per Post nach Wien, Graz, Linz, Salzburg, Innsbruck "
     "und in die EU. Ab einem Stück, Richtpreis online, Angebot in 48 Stunden.", True),
    ("ueber-uns", "/ueber-uns/", "Über uns: Florian Dorighi und Bernd Gutschi | reprinted",
     "reprinted sind Florian Dorighi und Bernd Gutschi aus Villach. Im Studium haben wir viel gemeinsam "
     "3D-gedruckt, jetzt fertigen wir Teile für andere: günstig, schnell, in Österreich.", True),
    ("faq", "/faq/", "Häufige Fragen zu 3D-Druck und Silikonteilen | reprinted",
     "Antworten zu Ablauf, Preis, Dateien, Werkstoffen, Silikonguss und Versand bei reprinted. "
     "Fragen auch per Telefon unter +43 664 996 40 96.", True),
    ("impressum", "/impressum/", "Impressum | reprinted", "Impressum von reprinted.", False),
    ("datenschutz", "/datenschutz/", "Datenschutz | reprinted", "Datenschutzerklärung von reprinted.", False),
]


# Fragen stehen in den Seiten als <details><summary>Frage</summary>Antwort</details>
FRAGE = re.compile(r"<details[^>]*><summary>(.*?)</summary>(.*?)</details>", re.S)


def klartext(s):
    return re.sub(r"\s+", " ", htmlmod.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def schema(datei, pfad, titel, inhalt):
    url = DOMAIN + pfad
    graph = [FIRMA] if datei == "start" else [{"@type": "ProfessionalService", "@id": FIRMA["@id"],
                                                 "name": "reprinted", "url": DOMAIN + "/"}]
    if datei == "start":
        graph.append({"@type": "WebSite", "@id": DOMAIN + "/#website", "url": DOMAIN + "/",
                      "name": "reprinted", "inLanguage": "de-AT", "publisher": {"@id": FIRMA["@id"]}})
    if datei in SERVICES:
        s = dict(SERVICES[datei])
        graph.append({"@type": "Service", "@id": url + "#service", **s, "url": url,
                      "provider": {"@id": FIRMA["@id"]}, "areaServed": "AT"})
    if datei == "ueber-uns":
        graph.append({"@type": "AboutPage", "@id": url + "#seite", "url": url, "name": titel.split(" | ")[0],
                      "inLanguage": "de-AT", "about": {"@id": FIRMA["@id"]}})
    fragen = FRAGE.findall(inhalt)
    if fragen:
        graph.append({"@type": "FAQPage", "@id": url + "#fragen", "inLanguage": "de-AT", "mainEntity": [
            {"@type": "Question", "name": klartext(f),
             "acceptedAnswer": {"@type": "Answer", "text": klartext(a)}} for f, a in fragen]})
    if datei != "start":
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "reprinted", "item": DOMAIN + "/"},
            {"@type": "ListItem", "position": 2, "name": titel.split(" | ")[0], "item": url}]})
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=2)


# Seiten mit der Anschrift sollen nicht in Suchergebnissen erscheinen (Bernd, 2026-12-21).
# Sie bleiben auf der Website erreichbar, Links darauf werden weiter verfolgt.
NOINDEX = {"impressum", "datenschutz"}
KOPF_NOINDEX = '<meta name="robots" content="noindex, follow">\n'

KOPF_START = (f'<meta name="google-site-verification" content="{GOOGLE_BESTAETIGUNG}">\n'
              f'<meta name="msvalidate.01" content="{BING_BESTAETIGUNG}">\n')


def main():
    rahmen = (HIER / "_rahmen.html").read_text(encoding="utf-8")
    sitemap = []
    for datei, pfad, titel, beschreibung, in_sitemap in SEITEN:
        inhalt = (HIER / (datei + ".html")).read_text(encoding="utf-8")
        html = (rahmen.replace("{TITEL}", titel).replace("{OGTITEL}", titel)
                .replace("{BESCHREIBUNG}", beschreibung).replace("{PFAD}", pfad)
                .replace("{KOPF}", KOPF_START if datei == "start" else KOPF_NOINDEX if datei in NOINDEX else "")
                .replace("{SEITE}", datei).replace("{SCHEMA}", schema(datei, pfad, titel, inhalt))
                .replace("{INHALT}", inhalt.rstrip()))
        # aktuellen Menüpunkt markieren (nicht den Button)
        if pfad != "/":
            html = html.replace(f'<a href="{pfad}">', f'<a href="{pfad}" aria-current="page">')
        ziel = ZIEL / pfad.strip("/") / "index.html" if pfad != "/" else ZIEL / "index.html"
        ziel.parent.mkdir(parents=True, exist_ok=True)
        ziel.write_text(html, encoding="utf-8")
        if in_sitemap:
            sitemap.append(f"  <url><loc>{DOMAIN}{pfad}</loc><lastmod>{STAND}</lastmod></url>")
    (ZIEL / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(sitemap) + "\n</urlset>\n",
        encoding="utf-8")
    print("gebaut:", ", ".join(p for _, p, *_ in SEITEN))


if __name__ == "__main__":
    main()
