/* Startseite: Zeilen der Leistungstabelle auf- und zuklappen. Es ist immer höchstens eine Zeile offen. */
(function () {
'use strict';
const alle = s => [...document.querySelectorAll(s)], schieber = window.reprintedSchieber;
function oeffne(ein, auf) {
  alle('.eintrag').forEach(e => { const an = e === ein && auf; if (an && !e.classList.contains('offen')) schieber.get(e.querySelector('.vergleich'))(); e.classList.toggle('offen', an); e.querySelector('button').setAttribute('aria-expanded', an); });
}
alle('.eintrag').forEach(ein => ein.querySelector('button').addEventListener('click', () => {
  const auf = !ein.classList.contains('offen'), vorher = document.querySelector('.eintrag.offen');
  // Wird darüber eine Zeile geschlossen, bleibt die angeklickte an ihrem Platz
  const oben = ein.getBoundingClientRect().top, war = vorher && vorher !== ein && vorher.compareDocumentPosition(ein) & 4;
  oeffne(ein, auf);
  if (auf && war) {
    const t0 = performance.now(), halte = t => { const d = ein.getBoundingClientRect().top - Math.min(oben, Math.max(64, innerHeight * .12) + (oben - Math.max(64, innerHeight * .12)) * Math.max(0, 1 - (t - t0) / 600) ** 3); if (d) scrollBy({ top: d, behavior: 'instant' }); if (t - t0 < 720) requestAnimationFrame(halte); };
    requestAnimationFrame(halte);
  }
}));
})();
