// Worker für reprinted.at: liefert die statische Website aus und nimmt die Formulare an.
// Jede Anfrage läuft zuerst hier durch (run_worker_first): http:// und www. werden auf
// https://reprinted.at umgeleitet, /api/* sind die Formulare, alles andere kommt aus public/.
//
// Anfragen gehen als E-Mail an reprintedAT@proton.me (Cloudflare Email Sending).
// Spam-Schutz ohne Tracker und ohne Drittanbieter: Herkunftsprüfung, verstecktes Feld,
// Mindest-Ausfüllzeit und eine Begrenzung pro IP-Adresse. Es wird nichts gespeichert.

const ZIEL = 'reprintedat@proton.me'; // klein geschrieben, so wie in Cloudflare bestätigt
const ABSENDER = { email: 'formular@reprinted.at', name: 'reprinted.at Formular' };
const ERLAUBTE_HERKUNFT = ['https://reprinted.at', 'https://www.reprinted.at'];
const MAX_DATEI = 20 * 1024 * 1024; // 20 MB, Cloudflare erlaubt 25 MiB je E-Mail
const MIN_SEKUNDEN = 3;              // schneller füllt kein Mensch ein Formular aus

const FORMULARE = {
  kontakt: 'Nachricht',
  anfrage: 'Anfrage',
};

// Felder, die wir annehmen, mit Beschriftung in der E-Mail und Höchstlänge
const FELDER = [
  ['service', 'Leistung', 40],
  ['thema', 'Thema', 80],
  ['name', 'Name', 200],
  ['email', 'E-Mail', 254],
  ['material', 'Werkstoff', 80],
  ['qualitaet', 'Schichthöhe', 80],
  ['fuellung', 'Füllung', 80],
  ['haerte', 'Härte', 80],
  ['farbe', 'Farbe', 120],
  ['stueck', 'Stückzahl', 20],
  ['modell', 'Datei / Maße', 400],
  ['richtpreis', 'Richtpreis', 120],
  ['notiz', 'Anmerkung', 5000],
  ['text', 'Nachricht', 10000],
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Eine Adresse für Suchmaschinen: http:// und www. dauerhaft auf https://reprinted.at.
    // Ob der Besucher über http kam, sagt Cloudflare in X-Forwarded-Proto bzw. CF-Visitor. Fehlen beide
    // (lokal mit wrangler dev), wird nicht umgeleitet, damit keine Schleife entsteht.
    const perHttp = request.headers.get('X-Forwarded-Proto') === 'http'
      || (request.headers.get('CF-Visitor') || '').includes('"scheme":"http"');
    if (url.hostname === 'www.reprinted.at' || (url.hostname === 'reprinted.at' && perHttp)) {
      url.protocol = 'https:';
      url.hostname = 'reprinted.at';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    const art = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '');

    if (!(art in FORMULARE)) return antwort(404, 'Nicht gefunden.');
    if (request.method !== 'POST') return antwort(405, 'Nur POST.', { Allow: 'POST' });

    const herkunft = request.headers.get('Origin');
    if (!ERLAUBTE_HERKUNFT.includes(herkunft) && herkunft !== url.origin) {
      return antwort(403, 'Unbekannte Herkunft.');
    }

    // Begrenzung: wenige Anfragen pro Minute und IP-Adresse
    if (env.LIMIT) {
      const ip = request.headers.get('CF-Connecting-IP') || 'unbekannt';
      const { success } = await env.LIMIT.limit({ key: ip });
      if (!success) return antwort(429, 'Zu viele Anfragen. Bitte in einer Minute noch einmal versuchen.');
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return antwort(400, 'Formular unlesbar.');
    }

    // Verstecktes Feld: Menschen sehen es nicht und lassen es leer
    if (String(form.get('website') || '').trim() !== '') return antwort(200, 'Danke, Ihre Nachricht ist bei uns angekommen.');
    // Mindest-Ausfüllzeit: das Formular setzt beim Laden die Startzeit
    const start = Number(form.get('t'));
    if (!start || Date.now() - start < MIN_SEKUNDEN * 1000) return antwort(200, 'Danke, Ihre Nachricht ist bei uns angekommen.');

    const werte = {};
    for (const [feld, , max] of FELDER) {
      const v = form.get(feld);
      if (typeof v === 'string' && v.trim()) werte[feld] = v.trim().slice(0, max);
    }
    if (!werte.name) return antwort(400, 'Bitte Ihren Namen angeben.');
    if (!werte.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(werte.email)) return antwort(400, 'Bitte eine gültige E-Mail-Adresse angeben.');
    if (!werte.text && !werte.notiz && !werte.modell) return antwort(400, 'Bitte eine Nachricht schreiben.');

    const anhang = [];
    const datei = form.get('datei');
    if (datei && typeof datei === 'object' && datei.size > 0) {
      if (datei.size > MAX_DATEI) return antwort(413, 'Die Datei ist größer als 20 MB. Bitte schicken Sie sie direkt per E-Mail.');
      anhang.push({
        content: await datei.arrayBuffer(),
        filename: sauber(datei.name || 'datei').slice(0, 150) || 'datei',
        type: datei.type || 'application/octet-stream',
        disposition: 'attachment',
      });
    }

    const zeilen = FELDER.filter(([f]) => werte[f] && f !== 'text' && f !== 'notiz').map(([f, label]) => `${label}: ${werte[f]}`);
    if (anhang.length) zeilen.push(`Anhang: ${anhang[0].filename} (${Math.round(datei.size / 1024)} KB)`);
    const langtext = [werte.notiz && `Anmerkung:\n${werte.notiz}`, werte.text && `Nachricht:\n${werte.text}`].filter(Boolean);
    const text = [...zeilen, '', ...langtext, '', '--', 'Gesendet über das Formular auf reprinted.at. Antworten geht direkt an den Absender.'].join('\n');

    const worum = werte.service || werte.thema || '';
    const betreff = sauber(`${FORMULARE[art]}${worum ? ' ' + worum : ''} von ${werte.name}`).slice(0, 200);

    try {
      await env.EMAIL.send({
        from: ABSENDER,
        to: ZIEL,
        replyTo: { email: werte.email, name: sauber(werte.name) },
        subject: betreff,
        text,
        attachments: anhang.length ? anhang : undefined,
      });
    } catch (e) {
      console.error('Versand fehlgeschlagen', e && e.code, e && e.message);
      return antwort(502, 'Senden hat nicht geklappt. Bitte schicken Sie uns eine E-Mail an ' + ZIEL + '.');
    }
    return antwort(200, 'Danke, Ihre Nachricht ist bei uns angekommen.');
  },
};

// Zeilenumbrüche und Steuerzeichen raus (Betreff, Namen, Dateinamen)
function sauber(s) {
  return String(s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function antwort(status, nachricht, extra = {}) {
  return new Response(JSON.stringify({ ok: status < 300, nachricht }), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });
}
