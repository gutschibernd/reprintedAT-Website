// Worker für reprinted.at: leitet http:// und www. dauerhaft auf https://reprinted.at um,
// alles andere kommt unverändert aus public/. Jede Anfrage läuft zuerst hier durch (run_worker_first).
// Es werden keine Daten angenommen oder gespeichert, Anfragen gehen über das E-Mail-Programm der Besucher.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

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
    return env.ASSETS.fetch(request);
  },
};
