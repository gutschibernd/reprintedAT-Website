# reprinted – Website

Statische Website, ausgeliefert über einen Cloudflare Worker (Static Assets).
Jeder Push auf `main` deployt automatisch über Cloudflare Workers Builds.

## Struktur

```
wrangler.jsonc        Worker-Konfiguration (Name, Assets-Ordner, Domains)
src/worker.js         leitet http:// und www. auf https://reprinted.at um, sonst liefert er public/ aus
public/               alles, was öffentlich ausgeliefert wird
  index.html, */index.html, 404.html, sitemap.xml   erzeugt, nicht von Hand ändern
  js/ansicht.js       erzeugt (3D-Ansicht samt three.js)
  stil.css, js/       Stil und Skripte (von Hand gepflegt)
  bilder/ modelle/ schriften/   Bilder, 3D-Modelle und die selbst gehostete Schrift Gabarito
  _headers, _redirects, robots.txt, llms.txt, og.png, favicon.svg
quellen/
  baue.py             erzeugt die Seiten, hier stehen Menü, Fußzeile, Startbild, Leistungen und Schema.org
  seiten/             je Seite eine Datei mit Titel, Beschreibung, Adresse und Inhalt
  skizzen.py          die gezeichneten Vorlagen im Startbild
  js/ansicht.js       Quelle der 3D-Ansicht
  buendle.sh          bündelt js/ansicht.js nach public/js/ansicht.js
```

## Ändern

Texte nur in `quellen/seiten/` und `quellen/baue.py` ändern, dann bauen und `public/` mit committen.
Cloudflare selbst baut nichts, es liefert `public/` aus.

```bash
cd ~/Documents/GitHub/reprinted_Live_Website && python3 quellen/baue.py
```

Der Bau bricht ab, wenn eine Seite etwas von einem fremden Server lädt. Wer etwas ändert, das Daten betrifft
(Formular, Hosting, Postfach, Speichern im Browser), ändert `quellen/seiten/datenschutz.html` im selben Schritt.

## Lokal ansehen

```bash
cd ~/Documents/GitHub/reprinted_Live_Website && npx wrangler dev
```

## Cloudflare-Einstellungen (Workers Builds)

- Build command: leer
- Deploy command: `npx wrangler deploy`
- Root directory: `/`
- Production branch: `main`
- Network Error Logging muss ausgeschaltet sein (Domain, Network), die Datenschutzerklärung nennt es nicht

## Anfragen

Das Formular öffnet das E-Mail-Programm mit fertigem Text an reprintedAT@proton.me. Der Server nimmt keine Daten an.
