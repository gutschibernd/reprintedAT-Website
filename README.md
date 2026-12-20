# reprinted – Website

Statische Website, ausgeliefert über einen Cloudflare Worker (Static Assets).
Jeder Push auf `main` deployt automatisch über Cloudflare Workers Builds.

## Struktur

```
wrangler.jsonc      Worker-Konfiguration (Name, Assets-Ordner)
public/             alles, was öffentlich ausgeliefert wird
  index.html        Startseite (erzeugt)
  3d-druck/ silikonteile/ konstruktion/ kontakt/ impressum/ datenschutz/   Unterseiten (erzeugt)
  ueber-uns/ faq/ ersatzteil-nachfertigen/ 3d-modell-erstellen-lassen/ prototyp-kleinserie/
  3d-druck-villach/ 3d-druck-oesterreich/                                  Unterseiten (erzeugt)
  og.png            Vorschaubild für geteilte Links (1200 × 630)
  sitemap.xml       erzeugt
  app.js, *.css     Script und Stil (von Hand gepflegt)
  robots.txt, llms.txt, 404.html, _headers
src/seiten/         Quelle der Seiten: _rahmen.html (Kopf, Menü, Fuß) und je Seite eine Datei
  baue.py           erzeugt public/*/index.html und sitemap.xml, Titel/Beschreibung/Schema.org stehen hier
```

Texte der Seiten nur in `src/seiten/` ändern, dann `python3 src/seiten/baue.py` ausführen und `public/` mit committen. Cloudflare selbst baut nichts, es liefert `public/` aus.

## Lokal ansehen

```bash
cd ~/Documents/GitHub/reprinted_Live_Website
npx wrangler dev
```

## Cloudflare-Einstellungen (Workers Builds)

- Build command: leer
- Deploy command: `npx wrangler deploy`
- Root directory: `/`
- Production branch: `main`

## Quelle der Seite

Die Dateien in `public/` (index.html, app.js, base.css, style.css, fonts/, favicon.svg, 404.html, robots.txt, sitemap.xml)
werden aus den Bauskripten in der Projektablage erzeugt (RP-01-304, `src/build_d.py`). Alle Seiten liegen in
`index.html` und werden per Anker aufgerufen (`/#druck`, `/#silikon`, `/#design`, `/#kontakt`, `/#impressum`, `/#datenschutz`).
Anfragen öffnen vorerst das E-Mail-Programm mit fertigem Text an reprintedAT@proton.me; ein Formular-Endpunkt im Worker folgt.
