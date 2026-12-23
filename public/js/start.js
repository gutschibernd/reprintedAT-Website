/* Startbild: zuerst zeichnet sich die Vorlage des Kunden, dann zeigt ein Pfeil auf das Teil, das reprinted daraus fertigt.
   Auf der Startseite wechseln die Kacheln die Leistung, auf den Leistungsseiten sind sie Links. */
import { TEILE } from './teile.js';
const $ = s => document.querySelector(s), alle = s => [...document.querySelectorAll(s)];
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, schmal = matchMedia('(max-width:760px)');
const held = $('#held'), lw = $('#ansicht'), sz = $('#szene'), kacheln = alle('.wahl button');
let jetzt = held.dataset.teil, a = null, flaeche = lw, lauf = 0, bereit; const pause = ms => new Promise(f => setTimeout(f, ms)), da = new Promise(f => { bereit = f; });

/* Freie Bühne neben oder unter dem Text ausmessen, danach Vorlage, Pfeil, Teil und Schild anordnen */
function buehne() {
  const b = held.clientWidth, h = held.clientHeight, u = $('.unten'), an = $('.ansage'), rand = parseFloat(getComputedStyle(an).paddingLeft) || 20;
  if (schmal.matches) return { x: 14, y: flaeche.offsetTop, w: b - 28, h: flaeche.offsetHeight - (flaeche === lw ? 44 : 0) };
  if (b < 1081 && h > b) { const o = an.offsetTop + an.offsetHeight + 6; const hoch = u.offsetTop - o - 6, w = Math.min(b - 2 * rand, hoch * 1.9); return { x: (b - w) / 2, y: o, w, h: hoch }; }
  const l = held.getBoundingClientRect().left, m = document.createRange(); let r = 0;
  for (const e of alle('.ansage>h1,.ansage>p')) { m.selectNodeContents(e); r = Math.max(r, m.getBoundingClientRect().right - l); }
  r = Math.max(r, $('.paar').lastElementChild.getBoundingClientRect().right - l) + b * .022; const k = $('.kopf').offsetHeight - 6;
  return { x: r, y: k, w: b - rand * .6 - r, h: u.offsetTop - k + 6 };
}
function ordne() {
  const S = buehne(), T = TEILE[jetzt], P = { ...T.platz, ...(schmal.matches ? T.platzm : 0) }, fern = schmal.matches ? .8 : Math.min(1.4, Math.max(.85, S.w / 660)); if (S.w < 40 || S.h < 40) return;
  const kb = Math.min(330, Math.max(118, S.w * .35), S.h * .56), kh = kb * .75, D = Math.min(S.w * .82, S.h) * P.g, cx = S.x + S.w * P.x, cy = S.y + S.h * P.y, kx = S.x + kb * .53, ky = S.y + kh * .56 + S.h * .03;
  const gs = Math.min(S.w * .84 / kb, (S.h * .96 - 46) / kh, 560 / kb), setze = (n, w) => sz.style.setProperty(n, w + 'px');
  setze('--kb', kb); setze('--kx', kx); setze('--ky', ky); setze('--gx', S.x + S.w * .5); setze('--gy', S.y + S.h * .02 + (S.h * .96 - 46) / 2); sz.style.setProperty('--gs', gs.toFixed(3));
  const e = $('.etikett.zu'), zu = e.offsetWidth / 2 + 8; setze('--sx', Math.min(held.clientWidth - zu, Math.max(zu, cx + T.schild[0] * D / 2))); setze('--sy', Math.min(S.y + S.h - e.offsetHeight / 2 - (schmal.matches ? 0 : 14), cy + T.schild[1] * D / 2));
  /* Pfeil: rechts oder unter der Vorlage beginnen, am Teil in der angegebenen Richtung ankommen */
  const unten = T.pfeil.von === 'unten' && cy + T.pfeil.nach[1] * D / 2 > ky + kh * .5 + 46 * fern, Z = unten ? T.pfeil : T.pfeil.sonst || T.pfeil, w = Z.winkel * Math.PI / 180, zx = cx + Z.nach[0] * D / 2, zy = cy + Z.nach[1] * D / 2;
  const sx = unten ? kx - kb * .36 : kx + kb * .5 + 12 * fern, sy = unten ? ky + kh * .5 + 26 * fern : ky - kh * .12, l = Math.hypot(zx - sx, zy - sy) * .5, k = 15 * fern, p = v => v.map(q => q.toFixed(1)).join(' ');
  $('.bogen .linie').setAttribute('d', `M${p([sx, sy])}C${p(unten ? [sx, sy + l] : [sx + l, sy - l * .12])} ${p([zx - Math.cos(w) * l, zy - Math.sin(w) * l])} ${p([zx, zy])}`);
  $('.bogen .spitze').setAttribute('d', `M${p([zx - k * Math.cos(w - .62), zy - k * Math.sin(w - .62)])}L${p([zx, zy])}L${p([zx - k * Math.cos(w + .62), zy - k * Math.sin(w + .62)])}`); sz.style.setProperty('--strich', 5 * fern);
  if (a) { const b = lw.clientWidth, h = lw.clientHeight; if (b && h) a.messe(b, h, { x: (cx - lw.offsetLeft) / b, y: (cy - lw.offsetTop) / h, g: D / h }); }
  else if (flaeche !== lw) Object.assign(flaeche.style, schmal.matches
    ? { left: '', top: '', width: '', height: '', transform: `translate(${cx - S.x - S.w / 2}px,${cy - S.y - S.h / 2}px) scale(${Math.min(1, D / Math.min(S.w, S.h)) * .76})` }
    : { left: cx - D / 2 + 'px', top: cy - D / 2 + 'px', width: D + 'px', height: D + 'px', transform: '' });
}
/* Vorlage groß zeichnen, an ihren Platz legen, Pfeil und Teil folgen */
async function ablauf() {
  const n = ++lauf, name = jetzt; alle('.vorlage').forEach(v => v.classList.toggle('an', v.dataset.teil === name)); ordne();
  if (!ruhig) { sz.className = 'szene'; void sz.offsetWidth; sz.className = 'szene gross'; a?.weg(); }
  await Promise.all([ruhig ? 0 : pause(1500), da]); if (a) await a.lade(name, TEILE[name]); if (n !== lauf) return;
  sz.className = 'szene klein'; if (!ruhig) await pause(260); if (n === lauf) a?.zeige(name, TEILE[name]);
}

function faerbe(name, x, y) {
  const t = TEILE[name], g = $('.grund');
  held.classList.toggle('dunkel', !!t.dunkel); held.style.setProperty('--tinte', t.tinte); held.style.setProperty('--gegen', t.gegen);
  alle('.welle').slice(0, -1).forEach(w => w.remove());
  if (ruhig) { g.style.background = t.grund; return; }
  const w = document.createElement('div'); w.className = 'welle'; w.style.cssText = `background:${t.grund};--x:${x}px;--y:${y}px`; g.after(w);
  alle('.welle').forEach(q => { if (q !== w) q.after(w); });      // neueste Welle liegt oben
  w.addEventListener('animationend', () => { g.style.background = t.grund; w.remove(); });
}
function waehle(k) {
  const name = k.dataset.teil; if (name === jetzt) return ablauf(); jetzt = name;
  kacheln.forEach(b => b.setAttribute('aria-pressed', b === k));
  const r = held.getBoundingClientRect(), q = k.getBoundingClientRect();
  faerbe(name, q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top);
  const l = $('#legende'); l.querySelector('b').innerHTML = k.querySelector('span').innerHTML; l.querySelector('p').innerHTML = k.dataset.text.replace(/3D-\w+/, '<span class="nb">$&</span>');
  const v = l.querySelector('a'); v.href = k.dataset.ziel; v.querySelector('span').textContent = k.dataset.mehr;
  lw.setAttribute('aria-label', k.dataset.text + ' Mit den Pfeiltasten drehen.'); $('.etikett.zu').textContent = k.dataset.zu; ablauf();
}
kacheln.forEach(b => { b.addEventListener('click', () => waehle(b)); b.addEventListener('pointerenter', () => a?.lade(b.dataset.teil, TEILE[b.dataset.teil])); });

document.fonts?.ready.then(ordne); ablauf();

/* 3D-Ansicht; ohne WebGL bleibt ein Standbild */
try {
  const { Ansicht } = await import('./ansicht.js');
  a = new Ansicht(lw, { ruhig });
  new ResizeObserver(ordne).observe(held);
  a.starte(() => { const r = lw.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && !document.hidden; });
  bereit();
  if (kacheln.length) setTimeout(async () => { for (const b of kacheln) { await a.lade(b.dataset.teil, TEILE[b.dataset.teil]); await new Promise(r => setTimeout(r, 250)); } }, 3200);

  /* Drehen mit Maus, Finger und Pfeiltasten */
  let vor = null;
  lw.addEventListener('pointerdown', e => { vor = [e.clientX, e.clientY, performance.now()]; a.greift = true; a.schwung.set(0, 0); lw.setPointerCapture(e.pointerId); lw.classList.add('greift'); });
  lw.addEventListener('pointermove', e => {
    if (!vor) return; const t = performance.now(), dx = e.clientX - vor[0], dy = e.pointerType === 'touch' ? 0 : e.clientY - vor[1], dt = Math.max(8, t - vor[2]) / 1000, k = .0085;
    a.drehe(dx * k, dy * k); a.schwung.lerp({ x: dx * k / dt, y: dy * k / dt }, .35); vor = [e.clientX, e.clientY, t];
  });
  const los = () => { if (!vor) return; if (performance.now() - vor[2] > 90 || ruhig) a.schwung.set(0, 0); a.schwung.clampLength(0, 9); vor = null; a.greift = false; a.ruhe = 0; a.weck(); lw.classList.remove('greift'); };
  lw.addEventListener('pointerup', los); lw.addEventListener('pointercancel', los);
  lw.addEventListener('keydown', e => { const w = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!w) return; e.preventDefault(); a.ruhe = 0; if (ruhig) a.drehe(w[0] * .25, w[1] * .25); else { a.schwung.x += w[0] * 1.6; a.schwung.y += w[1] * 1.6; a.schwung.clampLength(0, 5); } });
} catch (f) {
  console.warn('Keine 3D-Ansicht:', f.message); a = null;
  const i = flaeche = new Image(); i.className = 'ohne'; i.alt = ''; const setze = () => { i.src = new URL(`../bilder/g-${jetzt}.webp`, import.meta.url).href; }; setze(); lw.replaceWith(i);
  kacheln.forEach(b => b.addEventListener('click', setze)); new ResizeObserver(ordne).observe(held); bereit(); ordne();
}
window.reprinted3d = () => a;
