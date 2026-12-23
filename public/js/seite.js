/* Auf allen Seiten: Menü, Schieber und Anfrage per E-Mail-Programm. */
(function () {
'use strict';
const $ = (s, e = document) => e.querySelector(s), alle = (s, e = document) => [...e.querySelectorAll(s)];
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Menü am Handy; ohne Skript führt der Knopf zu den Links in der Fußzeile */
const menue = $('#menue');
$('.menueknopf').addEventListener('click', e => { e.preventDefault(); menue.showModal(); });
menue.addEventListener('click', e => { if (e.target.closest('a,[data-zu]')) menue.close(); });
/* Auswahlliste „Leistungen" mit Esc schließen */
const mitListe = $('.haupt>div');
mitListe.addEventListener('keydown', e => { if (e.key === 'Escape') { mitListe.classList.add('zu'); mitListe.firstElementChild.focus(); } });
for (const w of ['pointerenter', 'focusout']) mitListe.addEventListener(w, () => mitListe.classList.remove('zu'));

/* Direkter Link auf eine Frage klappt sie auf */
const frage = () => { const f = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (f && f.matches('details')) { f.open = true; f.scrollIntoView(); } };
frage(); addEventListener('hashchange', frage);

/* Schieber: Zeiger, Finger oder Pfeiltasten. Die Leiste läuft dem Ziel weich nach. */
const schieber = window.reprintedSchieber = new Map();
alle('.vergleich').forEach(v => {
  const links = $('.links', v), rechts = $('.rechts', v);
  v.insertAdjacentHTML('beforeend', '<input type="range" min="0" max="100" value="50"><span class="leiste"><span class="griff"><svg width="30" height="18" viewBox="0 0 30 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2 2 9l7 7M21 2l7 7-7 7"/></svg></span></span>');
  const r = $('input', v); r.setAttribute('aria-label', v.dataset.name);
  const mitte = +v.dataset.start || 50; let ist = mitte, ziel = mitte, tempo = .22, laeuft = 0, zieht = false, start = null;
  const male = () => {
    laeuft = 0; ist += (ziel - ist) * (ruhig ? 1 : tempo); if (Math.abs(ziel - ist) < .02) ist = ziel;
    v.style.setProperty('--s', ist.toFixed(3)); links.style.opacity = ist < 14 ? 0 : 1; rechts.style.opacity = ist > 86 ? 0 : 1;
    if (ist !== ziel) laeuft = requestAnimationFrame(male);
  };
  const zu = (x, t = .3) => { ziel = Math.max(0, Math.min(100, x)); tempo = t; r.value = Math.round(ziel); if (!laeuft) laeuft = requestAnimationFrame(male); };
  const setze = w => { ist = ziel = w; v.style.setProperty('--s', w); r.value = w; };
  const ort = e => { const b = v.getBoundingClientRect(); return (e.clientX - b.left) / b.width * 100; };
  v.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') { start = [e.clientX, e.clientY]; return; }
    zieht = true; v.setPointerCapture(e.pointerId); v.classList.add('zieht'); zu(ort(e)); });
  v.addEventListener('pointermove', e => {
    if (start && !zieht && Math.abs(e.clientX - start[0]) > 5) { zieht = true; v.setPointerCapture(e.pointerId); v.classList.add('zieht'); }
    if (zieht) zu(ort(e), .45); });
  const ende = e => { if (start && !zieht && e.type === 'pointerup') zu(ort(e), .14); zieht = false; start = null; v.classList.remove('zieht'); };
  v.addEventListener('pointerup', ende); v.addEventListener('pointercancel', ende);
  r.addEventListener('input', () => zu(+r.value, .2));
  const zeige = () => { if (ruhig) return setze(mitte); setze(100); setTimeout(() => zu(mitte, .055), 350); };
  schieber.set(v, zeige);
  // Auf den Leistungsseiten startet der Schieber, sobald er zu sehen ist
  if (!v.closest('.eintrag')) { const b = new IntersectionObserver(q => { if (q[0].isIntersecting) { b.disconnect(); zeige(); } }, { threshold: .35 }); b.observe(v); }
});

/* Anfrage: öffnet das E-Mail-Programm mit vorbereitetem Text */
const post = $('#post');
if (post) {
  const waehle = n => { const f = $(`input[value="${n}"]`, post); if (f) f.checked = true; };
  if (location.hash) waehle(location.hash.slice(1).replace(/[^a-z]/g, ''));
  alle('[data-fuer]').forEach(k => k.addEventListener('click', () => waehle(k.dataset.fuer)));
  post.addEventListener('submit', e => {
    e.preventDefault(); const f = $('input[name=art]:checked', post);
    location.href = 'mailto:reprintedAT@proton.me?subject=' + encodeURIComponent(('Anfrage ' + (f.dataset.betreff || '')).trim()) + '&body=' + encodeURIComponent(`Hallo Florian, hallo Bernd,\n\n${$('#text').value.trim()}\n\n`);
  });
}
})();
