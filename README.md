# reprinted – Website

Statische Website, ausgeliefert über einen Cloudflare Worker (Static Assets).
Jeder Push auf `main` deployt automatisch über Cloudflare Workers Builds.

## Struktur

```
wrangler.jsonc      Worker-Konfiguration (Name, Assets-Ordner)
public/             alles, was öffentlich ausgeliefert wird
  index.html        Startseite
  404.html          Fehlerseite
  _headers          Sicherheits-Header
```

Neue Seiten, Bilder, CSS einfach in `public/` ablegen. Kein Build-Schritt nötig.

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
