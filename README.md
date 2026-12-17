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
