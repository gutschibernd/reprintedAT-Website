/* reprinted: Ansichten, 3D-Vorschau und Richtpreis. Läuft vollständig im Browser, ohne externe Dienste. */
(function () {
'use strict';
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var eur = function (n) { return n.toLocaleString('de-AT', { maximumFractionDigits: 0 }); };
var num = function (n, d) { return n.toLocaleString('de-AT', { maximumFractionDigits: d == null ? 1 : d }); };

/* ---------- Richtpreis: alle Sätze sind Annahmen und werden vor dem Livegang von reprinted festgelegt ---------- */
var PREIS = {
  spanne: 0.15,
  druck: {
    ruesten: 12, proStueck: 2, maschineProStunde: 4, mindest: 15, bauraum: [350, 350, 350], wand: 1.2,
    material: { pla: { name: 'PLA', dichte: 1.24, proGramm: 0.08 }, petg: { name: 'PETG', dichte: 1.27, proGramm: 0.09 },
      asa: { name: 'ASA', dichte: 1.07, proGramm: 0.12 }, tpu: { name: 'TPU', dichte: 1.21, proGramm: 0.14 } },
    qualitaet: { fein: { name: '0,12 mm', cm3h: 8 }, standard: { name: '0,20 mm', cm3h: 14 }, schnell: { name: '0,28 mm', cm3h: 20 } }
  },
  silikon: { formFix: 45, formProCm3: 0.05, silikonProCm3: 0.12, gussProStueck: 9, mindest: 60, maxMass: 300 }
};

/* ---------- Geometrie ---------- */
function stats(pos) {
  var mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30], vol = 0, area = 0;
  for (var i = 0; i < pos.length; i += 9) {
    var ax = pos[i], ay = pos[i + 1], az = pos[i + 2], bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5], cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];
    for (var k = 0; k < 9; k++) { var v = pos[i + k], d = k % 3; if (v < mn[d]) mn[d] = v; if (v > mx[d]) mx[d] = v; }
    vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
    var ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az;
    var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    area += Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
  }
  return { min: mn, max: mx, dim: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]], vol: Math.abs(vol), area: area, tris: pos.length / 9 };
}
function flatNormals(pos) {
  var nor = new Float32Array(pos.length);
  for (var i = 0; i < pos.length; i += 9) {
    var ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2];
    var wx = pos[i + 6] - pos[i], wy = pos[i + 7] - pos[i + 1], wz = pos[i + 8] - pos[i + 2];
    var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    for (var k = 0; k < 9; k += 3) { nor[i + k] = nx / l; nor[i + k + 1] = ny / l; nor[i + k + 2] = nz / l; }
  }
  return nor;
}
function smoothNormals(pos) {
  var flat = flatNormals(pos), map = {}, nor = new Float32Array(pos.length), i, key;
  var q = function (j) { return Math.round(pos[j] * 500) + '_' + Math.round(pos[j + 1] * 500) + '_' + Math.round(pos[j + 2] * 500); };
  for (i = 0; i < pos.length; i += 3) { key = q(i); var a = map[key] || (map[key] = [0, 0, 0]); a[0] += flat[i]; a[1] += flat[i + 1]; a[2] += flat[i + 2]; }
  for (i = 0; i < pos.length; i += 3) { var n = map[q(i)], l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1; nor[i] = n[0] / l; nor[i + 1] = n[1] / l; nor[i + 2] = n[2] / l; }
  return nor;
}
/* Drehkörper aus geschlossenem Profil [[r,z],...]; rmod(theta, r, z) verändert den Radius (Rändelung) */
function lathe(profile, seg, rmod) {
  var out = [], n = profile.length;
  var pt = function (p, j) { var t = j / seg * Math.PI * 2, r = rmod ? rmod(t, p[0], p[1]) : p[0]; return [r * Math.cos(t), r * Math.sin(t), p[1]]; };
  for (var i = 0; i < n; i++) {
    var p = profile[i], q = profile[(i + 1) % n];
    if (p[0] === 0 && q[0] === 0) continue;
    for (var j = 0; j < seg; j++) {
      var a = pt(p, j), b = pt(p, j + 1), c = pt(q, j + 1), d = pt(q, j);
      if (p[0] !== 0) out.push.apply(out, a.concat(b, c));
      if (q[0] !== 0) out.push.apply(out, a.concat(c, d));
    }
  }
  return new Float32Array(out);
}
var TEILE = {
  knopf: function () {
    var prof = [[0, 0], [23, 0], [23, 2.5], [18.5, 4], [17.5, 24], [15.5, 26], [0, 26], [0, 22], [4.2, 22], [4.2, 3], [0, 3]];
    var pos = lathe(prof, 180, function (t, r, z) {
      if (z < 3.9 || r < 15 || z > 25) return r;
      var k = 1 + 0.05 * Math.max(-0.6, Math.cos(t * 20));
      return r * k;
    });
    return { pos: pos, nor: flatNormals(pos) };
  },
  zahnrad: function () {
    var out = [], N = 480, h = 9, T = 18;
    var ro = function (t) { var c = Math.cos(t * T); return 24 + 3.2 * Math.max(-1, Math.min(1, c * 2.4)); };
    var ri = 5;
    for (var j = 0; j < N; j++) {
      var t0 = j / N * 6.2831853, t1 = (j + 1) / N * 6.2831853, a = ro(t0), b = ro(t1);
      var o0 = [a * Math.cos(t0), a * Math.sin(t0)], o1 = [b * Math.cos(t1), b * Math.sin(t1)];
      var i0 = [ri * Math.cos(t0), ri * Math.sin(t0)], i1 = [ri * Math.cos(t1), ri * Math.sin(t1)];
      var quad = function (p, q, r, s) { out.push.apply(out, p.concat(q, r, p, r, s)); };
      quad([o0[0], o0[1], h], [o1[0], o1[1], h], [i1[0], i1[1], h], [i0[0], i0[1], h]);
      quad([o1[0], o1[1], 0], [o0[0], o0[1], 0], [i0[0], i0[1], 0], [i1[0], i1[1], 0]);
      quad([o0[0], o0[1], 0], [o1[0], o1[1], 0], [o1[0], o1[1], h], [o0[0], o0[1], h]);
      quad([i1[0], i1[1], 0], [i0[0], i0[1], 0], [i0[0], i0[1], h], [i1[0], i1[1], h]);
    }
    var pos = new Float32Array(out);
    return { pos: pos, nor: flatNormals(pos) };
  },
  balg: function () {
    var outer = [[11, 0], [11, 6]], inner = [], w = 1.6, folds = 5, z = 6, i, steps = 10;
    for (i = 0; i <= folds * steps; i++) { var u = i / steps, r = 15.5 + 5.5 * -Math.cos(u * Math.PI * 2) * 0.5 + 2.75; outer.push([r, z + u * 6.4]); }
    z = 6 + folds * 6.4; outer.push([11, z + 0.6], [11, z + 7]);
    for (i = outer.length - 1; i >= 0; i--) inner.push([outer[i][0] - w, outer[i][1]]);
    var pos = lathe(outer.concat(inner), 144);
    return { pos: pos, nor: smoothNormals(pos) };
  },
  ring: function () {
    var prof = [], R = 21, r = 3.4, i;
    for (i = 0; i < 36; i++) { var a = -i / 36 * 6.2831853; prof.push([R + r * Math.cos(a), r + r * Math.sin(a)]); }
    var pos = lathe(prof, 160);
    return { pos: pos, nor: smoothNormals(pos) };
  }
};
function box(mn, mx) {
  var c = [[mn[0], mn[1], mn[2]], [mx[0], mn[1], mn[2]], [mx[0], mx[1], mn[2]], [mn[0], mx[1], mn[2]], [mn[0], mn[1], mx[2]], [mx[0], mn[1], mx[2]], [mx[0], mx[1], mx[2]], [mn[0], mx[1], mx[2]]];
  var f = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]], out = [];
  f.forEach(function (t) { t.forEach(function (i) { out.push.apply(out, c[i]); }); });
  return new Float32Array(out);
}

/* ---------- Dateien lesen ---------- */
function parseSTL(buf) {
  var dv = new DataView(buf), n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0, pos, i;
  if (buf.byteLength === 84 + n * 50 && n > 0) {
    pos = new Float32Array(n * 9);
    for (i = 0; i < n; i++) for (var k = 0; k < 9; k++) pos[i * 9 + k] = dv.getFloat32(84 + i * 50 + 12 + k * 4, true);
    return pos;
  }
  var txt = new TextDecoder().decode(buf), re = /vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g, m, out = [];
  while ((m = re.exec(txt))) out.push(+m[1], +m[2], +m[3]);
  return new Float32Array(out.slice(0, out.length - out.length % 9));
}
function parseOBJ(buf) {
  var lines = new TextDecoder().decode(buf).split('\n'), v = [], out = [];
  lines.forEach(function (l) {
    var p = l.trim().split(/\s+/);
    if (p[0] === 'v') v.push([+p[1], +p[2], +p[3]]);
    else if (p[0] === 'f') {
      var idx = p.slice(1).map(function (s) { var i = parseInt(s, 10); return i < 0 ? v.length + i : i - 1; });
      for (var i = 1; i + 1 < idx.length; i++) [idx[0], idx[i], idx[i + 1]].forEach(function (j) { if (v[j]) out.push(v[j][0], v[j][1], v[j][2]); });
    }
  });
  return new Float32Array(out.slice(0, out.length - out.length % 9));
}
function parse3MF(buf) {
  var dv = new DataView(buf), u8 = new Uint8Array(buf), eocd = -1, i;
  for (i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return Promise.reject(new Error('zip'));
  var count = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), entry = null;
  for (i = 0; i < count; i++) {
    var nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    var name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    if (/\.model$/i.test(name) && (!entry || /3dmodel/i.test(name))) entry = { method: dv.getUint16(p + 10, true), csize: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
    p += 46 + nl + el + cl;
  }
  if (!entry) return Promise.reject(new Error('model'));
  var start = entry.off + 30 + dv.getUint16(entry.off + 26, true) + dv.getUint16(entry.off + 28, true);
  var data = u8.subarray(start, start + entry.csize);
  var text = entry.method === 0 ? Promise.resolve(new TextDecoder().decode(data))
    : new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  return text.then(function (xml) {
    var out = [], objs = xml.split(/<object\b/).slice(1);
    objs.forEach(function (o) {
      var v = [], m, rv = /<vertex\s+x="([^"]+)"\s+y="([^"]+)"\s+z="([^"]+)"/g, rt = /<triangle\s+v1="(\d+)"\s+v2="(\d+)"\s+v3="(\d+)"/g;
      while ((m = rv.exec(o))) v.push([+m[1], +m[2], +m[3]]);
      while ((m = rt.exec(o))) [m[1], m[2], m[3]].forEach(function (j) { var q = v[+j]; if (q) out.push(q[0], q[1], q[2]); });
    });
    return new Float32Array(out.slice(0, out.length - out.length % 9));
  });
}
function parseSTEP(buf) {
  var txt = new TextDecoder().decode(buf), re = /CARTESIAN_POINT\s*\(\s*'[^']*'\s*,\s*\(\s*([-+\d.eE]+)\s*,\s*([-+\d.eE]+)\s*,\s*([-+\d.eE]+)\s*\)/g, m;
  var mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30], c = 0;
  while ((m = re.exec(txt))) { c++; for (var d = 0; d < 3; d++) { var v = +m[d + 1]; if (v < mn[d]) mn[d] = v; if (v > mx[d]) mx[d] = v; } }
  if (c < 2) throw new Error('step');
  return box(mn, mx);
}
function readFile(file) {
  var ext = (file.name.split('.').pop() || '').toLowerCase();
  return file.arrayBuffer().then(function (buf) {
    if (ext === 'stl') return { pos: parseSTL(buf) };
    if (ext === 'obj') return { pos: parseOBJ(buf) };
    if (ext === '3mf') return parse3MF(buf).then(function (p) { return { pos: p }; });
    if (ext === 'step' || ext === 'stp') return { pos: parseSTEP(buf), approx: true };
    throw new Error('format');
  }).then(function (m) {
    if (!m.pos || m.pos.length < 9) throw new Error('leer');
    m.nor = flatNormals(m.pos); m.name = file.name; m.stats = stats(m.pos);
    if (m.approx) m.stats.vol = m.stats.dim[0] * m.stats.dim[1] * m.stats.dim[2] * 0.35;
    return m;
  });
}

/* ---------- 3D-Ansicht ---------- */
var VS = 'attribute vec3 p;attribute vec3 n;uniform mat4 m;uniform mat4 pr;varying vec3 vN;varying float vZ;void main(){vec4 q=m*vec4(p,1.);vN=mat3(m)*n;vZ=p.z;gl_Position=pr*q;}';
var FS = 'precision mediump float;varying vec3 vN;varying float vZ;uniform vec3 col;uniform float mode;uniform float layer;' +
  'void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 a=normalize(vec3(-.55,.75,.6));vec3 b=normalize(vec3(.8,.1,.45));' +
  'float d=max(dot(n,a),0.)*.78+max(dot(n,b),0.)*.2;vec3 c=col*(.24+d);' +
  'if(mode<.5){float s=fract(vZ/layer);float l=smoothstep(0.,.3,s)*smoothstep(1.,.7,s);c*=mix(.74,1.04,l);}' +
  'else if(mode<1.5){vec3 h=normalize(a+vec3(0.,0.,1.));c+=vec3(pow(max(dot(n,h),0.),48.))*.5;c+=col*pow(1.-max(n.z,0.),3.)*.4;}' +
  'gl_FragColor=vec4(c,1.);}';
function hex(c) { c = (c || '#888888').trim(); if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; var v = parseInt(c.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; }
function Viewer(canvas, opt) {
  opt = opt || {};
  var gl = canvas.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: !!opt.keep });
  if (!gl) { this.ok = false; return; }
  this.ok = true; this.gl = gl; this.canvas = canvas; this.yaw = opt.yaw == null ? -0.6 : opt.yaw; this.pitch = opt.pitch == null ? 1.05 : opt.pitch;
  this.mode = opt.mode || 0; this.color = opt.color; this.count = 0; this.r = 1; this.c = [0, 0, 0]; this.h = 1;
  var sh = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  var pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg); gl.useProgram(pg);
  this.pg = pg; this.bp = gl.createBuffer(); this.bn = gl.createBuffer(); gl.enable(gl.DEPTH_TEST);
  var self = this, drag = null;
  canvas.addEventListener('pointerdown', function (e) { drag = [e.clientX, e.clientY]; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
  canvas.addEventListener('pointermove', function (e) { if (!drag) return; self.yaw += (e.clientX - drag[0]) * 0.01; self.pitch = Math.max(0.05, Math.min(3.09, self.pitch + (e.clientY - drag[1]) * 0.01)); drag = [e.clientX, e.clientY]; self.draw(); });
  var up = function () { drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', function (e) {
    var k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key]; if (!k) return;
    e.preventDefault(); self.yaw += k[0]; self.pitch = Math.max(0.05, Math.min(3.09, self.pitch + k[1])); self.draw();
  });
  if (window.ResizeObserver) new ResizeObserver(function () { self.draw(); }).observe(canvas);
}
Viewer.prototype.set = function (mesh) {
  var gl = this.gl, s = mesh.stats || stats(mesh.pos);
  gl.bindBuffer(gl.ARRAY_BUFFER, this.bp); gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, this.bn); gl.bufferData(gl.ARRAY_BUFFER, mesh.nor, gl.STATIC_DRAW);
  this.count = mesh.pos.length / 3; this.c = [(s.min[0] + s.max[0]) / 2, (s.min[1] + s.max[1]) / 2, (s.min[2] + s.max[2]) / 2];
  this.r = Math.sqrt(s.dim[0] * s.dim[0] + s.dim[1] * s.dim[1] + s.dim[2] * s.dim[2]) / 2 || 1; this.h = Math.max(s.dim[0], s.dim[1], s.dim[2]) || 1;
  this.draw();
};
Viewer.prototype.draw = function () {
  if (!this.ok) return;
  var gl = this.gl, cv = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = Math.round((cv.clientWidth || cv.width) * dpr), h = Math.round((cv.clientHeight || cv.height) * dpr);
  if (cv.dataset.fixed) { w = cv.width; h = cv.height; } else if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (!this.count) return;
  var cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), s = 1 / this.r, c = this.c;
  /* Modell: zentrieren, skalieren, um Z drehen (yaw), dann um X kippen (pitch); Z zeigt im Bild nach oben */
  var r = [cy, sy * cp, -sy * sp, -sy, cy * cp, -cy * sp, 0, sp, cp];
  var m = new Float32Array([r[0] * s, r[1] * s, r[2] * s, 0, r[3] * s, r[4] * s, r[5] * s, 0, r[6] * s, r[7] * s, r[8] * s, 0, 0, 0, 0, 1]);
  m[12] = -(c[0] * m[0] + c[1] * m[4] + c[2] * m[8]); m[13] = -(c[0] * m[1] + c[1] * m[5] + c[2] * m[9]); m[14] = -(c[0] * m[2] + c[1] * m[6] + c[2] * m[10]);
  var asp = w / h, z = 1.12, sx = asp >= 1 ? z / asp : z, syy = asp >= 1 ? z : z * asp;
  var pr = new Float32Array([sx, 0, 0, 0, 0, syy, 0, 0, 0, 0, -0.5, 0, 0, 0, 0, 1]);
  var pg = this.pg, lp = gl.getAttribLocation(pg, 'p'), ln = gl.getAttribLocation(pg, 'n');
  gl.bindBuffer(gl.ARRAY_BUFFER, this.bp); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, this.bn); gl.enableVertexAttribArray(ln); gl.vertexAttribPointer(ln, 3, gl.FLOAT, false, 0, 0);
  gl.uniformMatrix4fv(gl.getUniformLocation(pg, 'm'), false, m); gl.uniformMatrix4fv(gl.getUniformLocation(pg, 'pr'), false, pr);
  var col = this.color || getComputedStyle(cv).getPropertyValue('--part') || '#999999';
  gl.uniform3fv(gl.getUniformLocation(pg, 'col'), hex(col)); gl.uniform1f(gl.getUniformLocation(pg, 'mode'), this.mode);
  gl.uniform1f(gl.getUniformLocation(pg, 'layer'), this.h / 46);
  gl.drawArrays(gl.TRIANGLES, 0, this.count);
};

/* ---------- Richtpreis ---------- */
function preisDruck(s, f) {
  var P = PREIS.druck, mat = P.material[f.material] || P.material.pla, q = P.qualitaet[f.qualitaet] || P.qualitaet.standard;
  var fill = (+f.fuellung || 15) / 100, n = Math.max(1, +f.stueck || 1);
  var shell = Math.min(s.vol, s.area * P.wand), cm3 = (shell + (s.vol - shell) * fill) / 1000;
  var stueck = cm3 * mat.dichte * mat.proGramm + cm3 / q.cm3h * P.maschineProStunde + P.proStueck;
  var gesamt = Math.max(P.mindest, P.ruesten + stueck * n);
  return { gesamt: gesamt, n: n, gramm: cm3 * mat.dichte, stunden: cm3 / q.cm3h };
}
function preisSilikon(s, f) {
  var P = PREIS.silikon, n = Math.max(1, +f.stueck || 1), bb = s.dim[0] * s.dim[1] * s.dim[2] / 1000;
  var form = P.formFix + bb * P.formProCm3, stueck = s.vol / 1000 * P.silikonProCm3 + P.gussProStueck;
  return { gesamt: Math.max(P.mindest, form + stueck * n), n: n, form: form };
}

/* ---------- Konfigurator ---------- */
var pending = null, konfigs = {};
function Konfig(root) {
  var kind = root.dataset.konfig, self = this, cv = $('canvas', root), form = $('form', root), mesh = null, file = null;
  var view = new Viewer(cv, { mode: kind === 'silikon' ? 1 : 0 });
  var drop = $('[data-drop]', root), input = $('input[type=file]', root), msg = $('[data-msg]', root);
  var say = function (t) { msg.textContent = t || ''; msg.hidden = !t; };
  function values() { var o = {}; new FormData(form).forEach(function (v, k) { o[k] = v; }); return o; }
  function price() {
    var out = $('[data-preis]', root), det = $('[data-detail]', root);
    if (!mesh) { out.textContent = 'Richtpreis nach dem Hochladen'; det.textContent = ''; return; }
    var f = values(), p = kind === 'silikon' ? preisSilikon(mesh.stats, f) : preisDruck(mesh.stats, f), sp = mesh.approx ? 0.3 : PREIS.spanne;
    var lo = Math.floor(p.gesamt * (1 - sp)), hi = Math.ceil(p.gesamt * (1 + sp));
    out.textContent = 'ca. ' + eur(lo) + ' bis ' + eur(hi) + ' Euro';
    det.textContent = (p.n > 1 ? 'für ' + p.n + ' Stück, das sind ca. ' + eur(Math.round(p.gesamt / p.n)) + ' Euro je Stück. ' : 'für ein Stück. ') +
      (kind === 'silikon' ? 'Darin enthalten: die Gussform, einmalig ca. ' + eur(Math.round(p.form)) + ' Euro. ' : 'Gewicht ca. ' + num(p.gramm, 0) + ' g, Druckzeit ca. ' + num(p.stunden) + ' Std. je Stück. ') +
      'Zuzüglich Versand.';
  }
  function load(m, f) {
    mesh = m; file = f || null; root.classList.add('has-file'); say('');
    if (view.ok) view.set(m);
    var s = m.stats, d = s.dim.slice().sort(function (a, b) { return b - a; });
    $('[data-datei]', root).textContent = m.name;
    $('[data-masse]', root).textContent = num(d[0]) + ' × ' + num(d[1]) + ' × ' + num(d[2]) + ' mm' + (m.approx ? ' (Außenmaße aus der STEP-Datei)' : ', Volumen ' + num(s.vol / 1000) + ' cm³');
    var warn = '';
    if (m.approx) warn = 'Bei STEP-Dateien schätzen wir aus den Außenmaßen. Die Preisspanne ist deshalb größer, die Vorschau zeigt nur den Hüllquader.';
    else if (kind === 'druck' && (d[0] > 350 || d[1] > 350 || d[2] > 350)) warn = 'Das Teil ist größer als unser Bauraum von 350 mm. Wir drucken es in Teilen oder melden uns mit einem Vorschlag.';
    else if (kind === 'silikon' && d[0] > PREIS.silikon.maxMass) warn = 'Für Teile über 300 mm melden wir uns mit einem eigenen Vorschlag zur Form.';
    else if (d[0] < 3) warn = 'Das Teil ist kleiner als 3 mm. Wir gehen von Millimetern aus. Stimmt die Einheit der Datei?';
    say(warn); price();
  }
  this.take = function (f) {
    say('Datei wird gelesen …');
    readFile(f).then(function (m) { load(m, f); }).catch(function (e) {
      say(e.message === 'format' ? 'Dieses Format lesen wir hier nicht. Bitte STL, STEP, OBJ oder 3MF verwenden, oder die Datei per E-Mail schicken.' : 'Die Datei ließ sich nicht lesen. Schicken Sie sie uns bitte per E-Mail, wir rechnen von Hand.');
    });
  };
  this.file = function () { return file; };
  input.addEventListener('change', function () { if (input.files[0]) self.take(input.files[0]); });
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-over'); }); });
  drop.addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files[0]; if (f) self.take(f); });
  $$('[data-demo]', root).forEach(function (b) { b.addEventListener('click', function () {
    var m = TEILE[kind === 'silikon' ? 'balg' : 'knopf'](); m.stats = stats(m.pos); m.name = kind === 'silikon' ? 'Beispiel: Faltenbalg' : 'Beispiel: Drehknopf'; load(m, null);
  }); });
  $$('[data-neu]', root).forEach(function (b) { b.addEventListener('click', function () { mesh = null; file = null; input.value = ''; root.classList.remove('has-file', 'is-done'); say(''); price(); }); });
  form.addEventListener('input', price);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!mesh) { say('Bitte zuerst eine 3D-Datei hochladen oder das Beispielteil laden.'); drop.scrollIntoView({ block: 'center' }); return; }
    var f = values(), btn = $('button[type=submit]', form);
    var opt = function (n) { var el = form.querySelector('[name=' + n + ']:checked'); return el ? el.parentNode.querySelector('strong').textContent : f[n]; };
    var service = kind === 'silikon' ? 'silicon' : '3Dprinting', modell = (file ? file.name : mesh.name) + ' (' + $('[data-masse]', root).textContent + ')';
    var fd = new FormData();
    fd.append('service', service); fd.append('name', f.name || ''); fd.append('email', f.email || '');
    fd.append('modell', modell); fd.append('richtpreis', $('[data-preis]', root).textContent);
    if (kind === 'silikon') fd.append('haerte', opt('haerte'));
    else { fd.append('material', opt('material')); fd.append('qualitaet', opt('qualitaet')); fd.append('fuellung', opt('fuellung') + ' (' + (f.fuellung || 15) + ' % Füllung)'); }
    fd.append('farbe', f.farbe || ''); fd.append('stueck', f.stueck || 1); fd.append('notiz', f.notiz || ''); fd.append('website', f.website || '');
    if (file) fd.append('datei', file, file.name);
    btn.disabled = true; say('Wird gesendet …');
    sende('anfrage', fd).then(function (r) {
      btn.disabled = false;
      if (!r.ok) { say(r.nachricht); return; }
      say('');
      $('[data-zusammen]', root).textContent = modell + ', ' + (f.stueck || 1) + ' Stück, ' + $('[data-preis]', root).textContent + '. Wir antworten binnen 48 Stunden an ' + f.email + '.';
      $('[data-status]', root).textContent = 'Gesendet.';
      root.classList.add('is-done'); $('.k-done', root).focus();
    });
  });
  price();
}


/* Formular an den Worker schicken (/api/kontakt, /api/anfrage). Antwort: { ok, nachricht } */
var T0 = Date.now();
function sende(art, fd) {
  fd.append('t', T0);
  return fetch('/api/' + art, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
    .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
    .catch(function () { return { ok: false }; })
    .then(function (j) {
      if (!j || !j.nachricht) j = { ok: false, nachricht: 'Senden hat nicht geklappt. Bitte schreiben Sie uns an ' + document.documentElement.dataset.mail + '.' };
      return j;
    });
}

/* Datei zwischen Seiten mitnehmen: IndexedDB speichert File-Objekte direkt, nur für diese Sitzung gedacht */
var mitnahme = (function () {
  function db(cb) {
    try { var r = indexedDB.open('rp-mitnahme', 1); r.onupgradeneeded = function () { r.result.createObjectStore('f'); }; r.onsuccess = function () { cb(r.result); }; r.onerror = function () { cb(null); }; } catch (e) { cb(null); }
  }
  return {
    ablegen: function (f, fertig) { db(function (d) { if (!d) return fertig(); try { var tx = d.transaction('f', 'readwrite'); tx.objectStore('f').put({ f: f, t: Date.now() }, 'datei'); tx.oncomplete = fertig; tx.onerror = fertig; } catch (e) { fertig(); } }); },
    holen: function (cb) { db(function (d) { if (!d) return cb(null); try { var tx = d.transaction('f', 'readwrite'), st = tx.objectStore('f'), g = st.get('datei'); g.onsuccess = function () { var v = g.result; st.delete('datei'); cb(v && Date.now() - v.t < 600000 ? v.f : null); }; g.onerror = function () { cb(null); }; } catch (e) { cb(null); } }); }
  };
})();

function init() {
  /* Alte Links mit #druck usw. auf die neuen Seiten umleiten */
  var ALT = { druck: '/3d-druck/', silikon: '/silikonteile/', design: '/konstruktion/', kontakt: '/kontakt/', impressum: '/impressum/', datenschutz: '/datenschutz/' };
  var h0 = (location.hash || '').slice(1);
  if (location.pathname === '/' && ALT[h0]) { location.replace(ALT[h0]); return; }
  document.documentElement.classList.add('js');
  $$('[data-konfig]').forEach(function (r) { konfigs[r.dataset.konfig] = new Konfig(r); });
  /* Datei von einer Seite zur nächsten mitnehmen (Startseite, Druck, Silikon) */
  var keys = Object.keys(konfigs);
  if (keys.length) mitnahme.holen(function (f) { if (f) konfigs[keys[0]].take(f); });
  function weiter(f, url) { mitnahme.ablegen(f, function () { location.href = url; }); }
  $$('[data-carry]').forEach(function (a) { a.addEventListener('click', function (e) {
    var k = keys.length ? konfigs[keys[0]].file() : null;
    if (k) { e.preventDefault(); weiter(k, a.getAttribute('href')); }
  }); });
  var ZIELE = { druck: '/3d-druck/', silikon: '/silikonteile/' };
  $$('[data-startdrop]').forEach(function (z) {
    var inp = $('input[type=file]', z), go = function (f) { weiter(f, ZIELE[z.dataset.startdrop] || '/3d-druck/'); };
    if (inp) inp.addEventListener('change', function () { if (inp.files[0]) go(inp.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) { z.addEventListener(ev, function (e) { e.preventDefault(); z.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { z.addEventListener(ev, function (e) { e.preventDefault(); z.classList.remove('is-over'); }); });
    z.addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files[0]; if (f) go(f); });
  });
  /* Thema aus einem Dialog ins Kontaktformular übernehmen */
  try { var th = sessionStorage.getItem('rp-thema'), sel = document.getElementById('kontakt-thema'); if (th && sel) { sel.value = th; sessionStorage.removeItem('rp-thema'); } } catch (e) {}
  /* Dialoge für die Leistungen in Vorbereitung */
  $$('[data-dialog]').forEach(function (b) { b.addEventListener('click', function () { var d = document.getElementById(b.dataset.dialog); if (d && d.showModal) d.showModal(); else if (d) d.setAttribute('open', ''); }); });
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    $$('[data-close]', d).forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
  });
  /* einfache Anfrageformulare (design, Kontakt) */
  $$('form[data-anfrage]').forEach(function (f) { f.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('button[type=submit]', f), d = $('.a-done', f.parentNode), fd = new FormData(f);
    var art = (f.getAttribute('action') || '').indexOf('kontakt') > -1 ? 'kontakt' : 'anfrage';
    btn.disabled = true; btn.dataset.text = btn.dataset.text || btn.textContent; btn.textContent = 'Wird gesendet …';
    sende(art, fd).then(function (r) {
      btn.disabled = false; btn.textContent = btn.dataset.text;
      if (!d) return;
      $('h3', d).textContent = r.ok ? 'Danke!' : 'Nicht gesendet';
      $('p', d).textContent = r.ok ? 'Ihre Nachricht ist bei uns angekommen. Wir antworten binnen 48 Stunden.' : r.nachricht;
      if (r.ok) { f.classList.add('is-done'); }
      d.hidden = false; d.focus();
    });
  }); });
  /* Formular zurücksetzen, Dialog führt zum Kontaktformular */
  $$('[data-again]').forEach(function (b) { b.addEventListener('click', function () { var d = b.closest('.a-done'), f = d && $('form', d.parentNode); if (f) { f.reset(); f.classList.remove('is-done'); d.hidden = true; } }); });
  $$('[data-goto]').forEach(function (b) { b.addEventListener('click', function () { var d = b.closest('dialog'); if (d) d.close(); var t = document.getElementById('kontakt-thema'); if (t && b.dataset.goto) { t.value = b.dataset.goto; t.focus(); return; } try { sessionStorage.setItem('rp-thema', b.dataset.goto || ''); } catch (e) {} location.href = '/kontakt/'; }); });
  /* kleine Erklärungen hinter dem Fragezeichen */
  $$('.tip').forEach(function (b) { b.addEventListener('click', function (ev) { ev.preventDefault(); var t = document.getElementById(b.getAttribute('aria-controls')); if (!t) return; t.hidden = !t.hidden; b.setAttribute('aria-expanded', t.hidden ? 'false' : 'true'); }); });
  /* Häufige Fragen durchsuchen: ohne Script bleiben alle Fragen sichtbar */
  $$('[data-faq-suche]').forEach(function (inp) {
    var box = inp.closest('.faq'), leer = $('[data-faq-leer]', box), feld = inp.closest('.faq-suche');
    if (feld) feld.hidden = false;
    inp.addEventListener('input', function () {
      var q = inp.value.trim().toLowerCase(), n = 0;
      $$('details', box).forEach(function (d) { var ok = !q || d.textContent.toLowerCase().indexOf(q) > -1; d.hidden = !ok; if (ok) n++; });
      $$('h2', box).forEach(function (h) { var el = h.nextElementSibling, da = false; while (el && el.tagName === 'DETAILS') { if (!el.hidden) da = true; el = el.nextElementSibling; } h.hidden = !da; });
      if (leer) leer.hidden = n > 0;
    });
  });
  /* Menü am Telefon */
  $$('[data-menu]').forEach(function (b) { b.addEventListener('click', function () { var o = document.body.classList.toggle('menu-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); }); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('nav a')) document.body.classList.remove('menu-open'); });
  /* Einblenden beim Scrollen: Inhalte bleiben ohne Script sichtbar */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    $$('[data-rise]').forEach(function (el, i) { el.classList.add('rise'); io.observe(el); });
  }
}
window.RP = { TEILE: TEILE, Viewer: Viewer, stats: stats, readFile: readFile, PREIS: PREIS };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
