#!/usr/bin/env python3
"""Baut die statischen Seiten von reprinted.at nach public/.

Quelle: src/seiten/_rahmen.html (Kopf, Menü, Fuß, Dialoge) und je Seite eine
HTML-Datei mit dem Inhalt. Aufruf aus dem Repo-Wurzelordner:

    python3 src/seiten/baue.py

Danach public/ committen. Texte nur in src/seiten/ ändern, nicht in public/.
"""
import json
import pathlib

HIER = pathlib.Path(__file__).resolve().parent
ZIEL = HIER.parent.parent / "public"
DOMAIN = "https://reprinted.at"
STAND = "2026-12-17"

FIRMA = {
    "@type": "ProfessionalService",
    "@id": DOMAIN + "/#firma",
    "name": "reprinted",
    "alternateName": ["reprinted.at", "reprinted Villach"],
    "legalName": "Florian Dorighi und Bernd Gutschi GesbR",
    "url": DOMAIN + "/",
    "logo": DOMAIN + "/favicon.svg",
    "email": "reprintedAT@proton.me",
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

# Datei, Pfad, Titel, Beschreibung, Menüpunkt, in Sitemap
SEITEN = [
    ("start", "/", "reprinted | Konstruktion und Fertigung von Teilen ab einem Stück, Villach",
     "Wir konstruieren und fertigen Teile ab einem Stück: CAD-Konstruktion nach Foto oder altem Teil, "
     "3D-Druck bis 350 mm und Silikonteile. Services kombinierbar, Angebot in 48 Stunden.", True),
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
    ("impressum", "/impressum/", "Impressum | reprinted", "Impressum von reprinted.", False),
    ("datenschutz", "/datenschutz/", "Datenschutz | reprinted", "Datenschutzerklärung von reprinted.", False),
]


def schema(datei, pfad, titel):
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
    if datei != "start":
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "reprinted", "item": DOMAIN + "/"},
            {"@type": "ListItem", "position": 2, "name": titel.split(" | ")[0], "item": url}]})
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=2)


def main():
    rahmen = (HIER / "_rahmen.html").read_text(encoding="utf-8")
    sitemap = []
    for datei, pfad, titel, beschreibung, in_sitemap in SEITEN:
        inhalt = (HIER / (datei + ".html")).read_text(encoding="utf-8")
        html = (rahmen.replace("{TITEL}", titel).replace("{OGTITEL}", titel)
                .replace("{BESCHREIBUNG}", beschreibung).replace("{PFAD}", pfad)
                .replace("{SEITE}", datei).replace("{SCHEMA}", schema(datei, pfad, titel))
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
