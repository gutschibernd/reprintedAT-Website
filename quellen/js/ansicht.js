/* 3D-Ansicht der Teile. Frei drehbar, mit weichem Schatten und feinen Druckschichten.
   Das rote Teil entsteht Schicht für Schicht und fügt sich danach in seine graue Umgebung ein (FILME). */
import * as T from 'three';

// Weicher Eigenschatten: 24 Proben auf einer Spiralscheibe, der Rand wird mit dem Abstand zum Schattenwerfer weicher
{
  const c = T.ShaderChunk, k = 'shadowmap_pars_fragment', a = c[k].indexOf('float getShadow(', c[k].indexOf('#else // SHADOWMAP_TYPE_BASIC'));
  const neu = `float rausch(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 sc ) {
    sc.xyz /= sc.w; sc.z += shadowBias; if (sc.x < 0. || sc.x > 1. || sc.y < 0. || sc.y > 1. || sc.z > 1.) return 1.;
    float d = rausch(gl_FragCoord.xy) * 6.2832, tief = 0., n = 0.;
    for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + .5) / 12.), w = float(i) * 2.39996 + d; float z = texture2D(shadowMap, sc.xy + vec2(cos(w), sin(w)) * r * .022).r; if (z < sc.z) { tief += z; n++; } }
    if (n < .5) return 1.;
    float weit = clamp((sc.z - tief / n) * .34, .0012, .02), h = 0.;
    for (int i = 0; i < 24; i++) { float r = sqrt((float(i) + .5) / 24.), w = float(i) * 2.39996 + d; h += step(sc.z - r * weit * .35, texture2D(shadowMap, sc.xy + vec2(cos(w), sin(w)) * r * weit).r); }
    return mix(1., h / 24., shadowIntensity);
  }
  `;
  // Abschnitt samt Vorbedingung ersetzen, die Hilfsfunktionen davor bleiben
  if (a > 0) { let t = 0, i = c[k].indexOf('{', a); do { if (c[k][i] === '{') t++; if (c[k][i] === '}') t--; i++; } while (t); c[k] = c[k].slice(0, a) + neu + c[k].slice(i); }
}
const SCHNITT_V = `attribute float ao; varying float vAo; varying float vHoch; varying vec3 vAchse; varying vec3 vOrt; varying vec3 vNo; varying vec3 vAuge;`;
const HOEHE = `uniform float uDruck;`;

async function entpacke(b64) {
  const roh = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  return new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/* Bewegungen. t = Sekunden seit Beginn, Wege in cm entlang der Achsen des Modells (z zeigt nach oben).
   Jeder Film endet im fertigen Zustand, bei reduzierter Bewegung wird nur dieser gezeigt. */
const teil = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const aus = q => 1 - (1 - q) ** 3, sanft = q => q * q * (3 - 2 * q), einrasten = q => q < 1 ? 1 + 2.1 * (q - 1) ** 3 + 1.1 * (q - 1) ** 2 : 1;
const FILME = {
  drache: { dauer: 2.7, spiele(o, t) { o.baue(teil(t, .1, 2.6)); } },
  adapter: { dauer: 3.1, spiele(o, t) {
    const zu = einrasten(teil(t, 2.2, 2.75)); o.zeigeUmgebung(teil(t, 0, .9));
    o.schiebe('schlauch', 0, 0, 1.5 + 4.5 * zu); o.schiebe('rohr', 0, 0, -5 * zu); o.baue(teil(t, .7, 2.1));
  } },
  fernbedienung: { dauer: 2.9, spiele(o, t) {
    o.schiebe('', 0, 0, -9 * (1 - aus(teil(t, 0, .7)))); o.zeigeUmgebung(teil(t, 0, .55)); o.baue(teil(t, .6, 1.7));
    o.schiebe('deckel', 0, 0, -3.6 * einrasten(teil(t, 1.95, 2.55)));
  } },
  pflanze: { dauer: 3.4, spiele(o, t) {
    o.zeigeUmgebung(teil(t, 0, .75)); o.baue(teil(t, .7, 1.8)); const h = 1 - einrasten(teil(t, 2, 2.6));
    o.schiebe('geraet', 0, -.09 * h, .36 * h, 1); o.leuchte(teil(t, 2.75, 3.3));
  } },
  butter: { dauer: 3.3, spiele(o, t) {
    o.baue(teil(t, .1, 1.35)); for (let i = 0; i < 3; i++) { const q = teil(t, 1.55 + i * .22, 2.7 + i * .22); o.zeigeGruppe('stueck' + i, t > 1.3); o.stuerze(i, sanft(q)); }
  } },
};
// Butter: Lage im Modell in cm, Drehung auf der Fläche, dazu die Mulde, aus der das Stück kommt
const STUECKE = [[-5, -5.4, 11, -4.9], [.1, -6.1, -7, 0], [5.1, -5.3, 15, 4.9]], GRAD = Math.PI / 180;

export class Ansicht {
  constructor(leinwand, { ruhig = false, basis = new URL('../modelle/', import.meta.url).href } = {}) {
    this.leinwand = leinwand; this.ruhig = ruhig; this.basis = basis;
    const r = this.r = new T.WebGLRenderer({ canvas: leinwand, antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .93;
    r.shadowMap.enabled = true; r.shadowMap.type = T.BasicShadowMap; r.setClearColor(0, 0);
    this.schaerfe = Math.min(devicePixelRatio || 1, 2);
    this.szene = new T.Scene(); this.kamera = new T.PerspectiveCamera(20, 1, .1, 60);
    this.halter = new T.Group(); this.szene.add(this.halter);
    this.teile = {}; this.aktiv = null; this.dreh = new T.Quaternion(); this.schwung = new T.Vector2(); this.ruhe = 0; this.zeit = 0;
    this.boden = -1; this.lage = { x: .5, y: .5, g: .8 };
    this._licht(); this._schatten();
  }

  /* Studio aus Leuchtflächen, daraus wird die Umgebung für Spiegelung und Grundhelligkeit berechnet */
  _licht() {
    const s = new T.Scene(), f = (b, h, x, y, z, k, w = 1) => { const m = new T.Mesh(new T.PlaneGeometry(b, h), new T.MeshBasicMaterial({ color: new T.Color(k, k * w, k * w * w), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: new T.Color(.42, .41, .42), side: T.BackSide })));
    f(9, 9, -7, 9, 5, 5.2, .97); f(4, 11, 11, 2, 1, 3.4); f(16, 2.2, 0, 5, -12, 3.2); f(14, 14, 0, -11, 0, .32, .95);
    const p = new T.PMREMGenerator(this.r); this.szene.environment = p.fromScene(s, .035).texture; this.szene.environmentIntensity = .82; p.dispose();
    const l = this.sonne = new T.DirectionalLight(0xfff4e8, 2.5); l.position.set(-3.4, 6, 3.6); l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0004; l.shadow.normalBias = .012;
    Object.assign(l.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 16 }); this.szene.add(l, l.target);
    const g = this.gegen = new T.DirectionalLight(0xffffff, .9); g.position.set(5, 2.2, -4); this.szene.add(g);
    const v = this.vorne = new T.DirectionalLight(0xfff6ee, 1.15); v.position.set(1.2, 1.1, 6); this.szene.add(v);
  }

  /* Bodenschatten: von unten aufnehmen, zweimal weichzeichnen, auf eine Fläche legen */
  _schatten() {
    const n = 512, z = () => new T.WebGLRenderTarget(n, n, { depthBuffer: true });
    this.sz = [z(), z()]; this.sb = 4.6;
    this.skam = new T.OrthographicCamera(-this.sb / 2, this.sb / 2, this.sb / 2, -this.sb / 2, 0, 1.7);
    this.smat = new T.ShaderMaterial({ uniforms: { uDruck: { value: 9 } }, side: T.DoubleSide,
      vertexShader: `varying float vT, vH; void main(){ vH = position.z; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); vT = p.z*.5+.5; gl_Position = p; }`,
      fragmentShader: `uniform float uDruck; varying float vT, vH; void main(){ if (vH > uDruck) discard; gl_FragColor = vec4(0.,0.,0., pow(1.-vT, 1.7)); }` });
    this.wmat = new T.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new T.Vector2() } }, depthTest: false, depthWrite: false, blending: T.NoBlending,
      vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 v; void main(){ float s=0., g=0.; for(int i=-12;i<=12;i++){ float k=exp(-float(i*i)/60.); s+=texture2D(t, v+d*float(i)).a*k; g+=k; } gl_FragColor=vec4(0.,0.,0., s/g); }` });
    this.wszene = new T.Scene(); this.wszene.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.wmat)); this.wkam = new T.Camera();
    this.fmat = new T.ShaderMaterial({ uniforms: { t: { value: this.sz[0].texture }, farbe: { value: new T.Color() }, k: { value: .8 } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 farbe; uniform float k; varying vec2 v; void main(){ float a = texture2D(t, vec2(v.x, v.y)).a * k; gl_FragColor = vec4(farbe, a);
#include <colorspace_fragment>
 }` });
    this.flaeche = new T.Mesh(new T.PlaneGeometry(this.sb, this.sb), this.fmat); this.flaeche.rotation.x = -Math.PI / 2; this.flaeche.renderOrder = -1; this.szene.add(this.flaeche);
  }
  _bodenschatten() {
    const r = this.r, s = this.szene, sm = r.shadowMap.enabled, um = s.environment;
    this.skam.position.set(0, this.boden, 0); this.skam.up.set(0, 0, -1); this.skam.lookAt(0, this.boden + 1, 0);
    this.flaeche.visible = false; s.overrideMaterial = this.smat; r.shadowMap.enabled = false; s.environment = null;
    r.setRenderTarget(this.sz[0]); r.clear(); r.render(s, this.skam); s.overrideMaterial = null;
    for (const w of [2.6, 1.1]) {
      this.wmat.uniforms.t.value = this.sz[0].texture; this.wmat.uniforms.d.value.set(w / 512, 0); r.setRenderTarget(this.sz[1]); r.render(this.wszene, this.wkam);
      this.wmat.uniforms.t.value = this.sz[1].texture; this.wmat.uniforms.d.value.set(0, w / 512); r.setRenderTarget(this.sz[0]); r.render(this.wszene, this.wkam);
    }
    r.setRenderTarget(null); this.flaeche.visible = true; r.shadowMap.enabled = sm; s.environment = um;
  }

  _stoff(o, opt, schichten) {
    const { glut = 0, rot, aomin = 0, ...farbe } = opt, u = rot ? o.u : o.uk, m = new T.MeshPhysicalMaterial({ side: T.DoubleSide, ...farbe });
    const lagen = schichten ? 1 : 0;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SCHNITT_V)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n vAo = mix(${aomin.toFixed(2)}, 1., ao); vHoch = position.z; vAchse = normalMatrix * vec3(0.,0.,1.); vOrt = position; vNo = normal; vAuge = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HOEHE + ' uniform vec3 uGlanz; uniform float uGlut; varying float vAo; varying float vHoch; varying vec3 vAchse; varying vec3 vOrt; varying vec3 vNo; varying vec3 vAuge;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vHoch > uDruck) discard;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          ${lagen ? `{ float q = vHoch * 105.; float w = fwidth(q); vec3 a = normalize(vAchse); a -= normal * dot(a, normal);
            normal = normalize(normal + a * cos(q * 6.2832) * .13 * (1. - smoothstep(.22, .62, w))); }` : ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float k = 1. - smoothstep(0., .022, uDruck - vHoch); totalEmissiveRadiance += uGlanz * k * 1.1; if (!gl_FrontFacing && uDruck > 8.) diffuseColor.rgb *= .62; ${glut ? 'vec3 zur = vec3(0.,0.,.52) - vOrt; float q = max(dot(normalize(vNo), normalize(zur)) + .12, 0.) / (1. + 7. * dot(zur, zur)); totalEmissiveRadiance += vec3(1.,.5,.16) * uGlut * q;' : ''} }`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= vAo; reflectedLight.directDiffuse *= mix(1., vAo, .45);');
      /* Solange das Teil wächst, zeigt der Schnitt die oberste Druckschicht: Sehstrahl mit der Schnitthöhe schneiden, dort die Bahnen zeichnen */
      if (rot) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `if (!gl_FrontFacing && uDruck < 8.) {
          vec2 p = (vAuge + (vOrt - vAuge) * ((uDruck - vAuge.z) / (vOrt.z - vAuge.z))).xy; float q = (p.x + (mod(floor(uDruck * 26.), 2.) * 2. - 1.) * p.y) * 34., w = fwidth(q);
          outgoingLight = diffuseColor.rgb * (1.12 + ${lagen ? '.34' : '.0'} * cos(q * 6.2832) * (1. - smoothstep(.3, .8, w))) + uGlanz * .05; }
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 't' + lagen + glut + '_' + aomin + !!rot;
    return m;
  }
  async lade(name, def) {
    if (this.teile[name]) return this.teile[name].bereit;
    const o = this.teile[name] = { name, def, u: { uDruck: { value: 9 }, uGlanz: { value: new T.Color('#fff2d8') }, uGlut: { value: 0 } }, uk: { uDruck: { value: 9 }, uGlanz: { value: new T.Color(0, 0, 0) }, uGlut: { value: 0 } }, g: new T.Group(), gruppen: {}, stoffe: {}, unten: 9, oben: -9 };
    o.g.visible = false;
    o.bereit = (async () => {
      const d = await (await fetch(this.basis + name + '.json')).json();
      const k = 1 / Math.hypot(d.r, d.h / 2) * (def.mass || 1); o.h = d.h; o.r = d.r; o.k = k;
      const cm = o.cm = d.cm || 1, m0 = d.mitte || [0, 0, 0], z = o.zentrum = def.zentrum ? def.zentrum.map((v, i) => (v - m0[i]) * cm) : [0, 0, d.h / 2]; o.m0 = m0;
      const tiefen = [o.uk, o.u].map(u => { const tiefe = new T.MeshDepthMaterial({ side: T.DoubleSide });
      tiefe.onBeforeCompile = s => { s.uniforms.uDruck = u.uDruck; s.vertexShader = 'varying float vHoch;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHoch = position.z;'); s.fragmentShader = 'uniform float uDruck; varying float vHoch;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if (vHoch > uDruck) discard;'); }; return tiefe; });
      const innen = new T.Group(); innen.rotation.x = -Math.PI / 2; innen.scale.setScalar(k); innen.position.set(-z[0] * k, -z[2] * k, z[1] * k); o.g.add(innen); o.innen = innen;
      for (const t of d.teile) {
        const b = await entpacke(t.daten), n = t.ecken; let p = 0;
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(new Int16Array(b, p, n * 3), 3, true)); p += n * 6;
        geo.setAttribute('normal', new T.BufferAttribute(new Int8Array(b, p, n * 3), 3, true)); p += n * 3;
        geo.setAttribute('ao', new T.BufferAttribute(new Uint8Array(b, p, n), 1, true)); p += n;
        geo.setIndex(new T.BufferAttribute(new Uint32Array(b.slice(p, p + t.indizes * 4)), 1));
        // Genauigkeit reicht als normierte Ganzzahl; Hülle für die Bodenhöhe
        geo.computeBoundingBox();
        const gn = def.gruppen?.[t.stoff] ?? t.gruppe, rot = !def.rot || def.rot.includes(t.stoff);
        const w = o.def.stoffe[t.stoff] || {}, m = new T.Mesh(geo, this._stoff(o, { roughness: .46, metalness: 0, rot, ...w }, !!def.lagen && (t.stoff === 'haupt' || t.stoff === 'akzent')));
        m.stoff = t.stoff; m.castShadow = t.stoff !== 'licht' && t.stoff !== 'led'; m.receiveShadow = true; m.customDepthMaterial = tiefen[+rot]; o.stoffe[t.stoff] = m.material;
        // Der Bodenschatten zeichnet alles mit einem Stoff, die Schnitthöhe kommt vom Teil
        const uh = (rot ? o.u : o.uk).uDruck; m.onBeforeRender = (_r, _s, _k, _g, st) => { if (st === this.smat) { st.uniforms.uDruck.value = uh.value; st.uniformsNeedUpdate = true; } };
        if (rot) { o.unten = Math.min(o.unten, geo.boundingBox.min.z); o.oben = Math.max(o.oben, geo.boundingBox.max.z); }
        const gr = o.gruppen[gn] ||= new T.Group(); gr.add(m); innen.add(gr);
        o.huelle = (o.huelle || new T.Box3()).union(geo.boundingBox);
      }
      this._handgriffe(o); this.halter.add(o.g); return o;
    })();
    return o.bereit;
  }

  /* Handgriffe für die FILME */
  _handgriffe(o) {
    const film = o.film = FILME[o.name] || { dauer: 1.5, spiele(o, t) { o.baue(teil(t, 0, 1.5)); } };
    o.baue = q => { o.u.uDruck.value = q >= 1 ? 9 : q <= 0 ? -9 : o.unten + (o.oben - o.unten + .03) * (1 - (1 - q) ** 1.5); };
    o.zeigeUmgebung = q => { o.uk.uDruck.value = q >= 1 ? 9 : q <= 0 ? -9 : o.huelle.min.z + (o.huelle.max.z - o.huelle.min.z) * aus(q); };
    o.zeigeGruppe = (n, an) => { o.gruppen[n].visible = an; };
    o.schiebe = (n, x, y, z, k = o.cm) => o.gruppen[n]?.position.set(x * k, y * k, z * k);
    o.leuchte = q => { const s = o.stoffe.licht; s.emissiveIntensity = 1.15 * q; s.color.set(o.def.stoffe.licht.color).lerp(new T.Color('#cfc4c0'), 1 - q); };
    o.stuerze = (i, q) => {                                  // aus der Mulde heben, nach vorn drehen, ablegen
      const [x, y, r, mx] = STUECKE[i], g = o.gruppen['stueck' + i], X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1), w = (x, y, z) => new T.Vector3(x - o.m0[0], y - o.m0[1], z - o.m0[2]).multiplyScalar(o.cm);
      const ziel = w(x, y, .725), ort = w(mx, -.125, 3.637).lerp(ziel, q ** 1.3).add(new T.Vector3(0, -.454, .891).multiplyScalar(5.2 * Math.sin(Math.PI * q ** .8) * o.cm));
      g.quaternion.setFromAxisAngle(Z, r * GRAD * q).multiply(new T.Quaternion().setFromAxisAngle(X, 207 * GRAD * (1 - sanft(teil(q, .18, .95))))).multiply(new T.Quaternion().setFromAxisAngle(Z, -r * GRAD));
      g.position.copy(ort).sub(ziel.applyQuaternion(g.quaternion));
    };
    film.spiele(o, 99);
  }

  ausrichten(def) { this.dreh.setFromEuler(new T.Euler(def.neige ?? .32, def.start ?? -.5, def.roll ?? 0, 'XYZ')); this.grund = this.dreh.clone(); this.wiege = 0; this.ruhe = 9; this.schwung.set(0, 0); }

  /* Das alte Teil wird schichtweise abgebaut */
  weg() {
    this.wunsch = null; const alt = this.aktiv; if (!alt) return; const t0 = performance.now(), von = Math.min(alt.oben, alt.u.uDruck.value), vk = Math.min(alt.huelle.max.z, alt.uk.uDruck.value), u = alt.huelle.min.z - .02;
    if (this.ruhig) { alt.g.visible = false; this.aktiv = null; this.r.clear(); return; }
    this.lauf = t => { const q = Math.min(1, (t - t0) / 300) ** 2; alt.u.uDruck.value = von + (u - von) * q; alt.uk.uDruck.value = vk + (u - vk) * q; if (q >= 1) { this.lauf = null; alt.g.visible = false; } }; this.weck();
  }
  /* Neues Teil zeigen und seinen Film abspielen */
  async zeige(name, def, sofort = false) {
    this.wunsch = name; const neu = await this.lade(name, def); if (this.wunsch !== name) return;
    if (this.aktiv) this.aktiv.g.visible = false;
    this.aktiv = neu; neu.g.visible = true; def = neu.def; this.ausrichten(def); this.boden = null; this.fmat.uniforms.farbe.value.set(def.schatten); this.fmat.uniforms.k.value = def.schattenstark ?? .7; neu.u.uDruck.value = neu.uk.uDruck.value = 9;
    if (sofort || this.ruhig) { neu.film.spiele(neu, 99); this.lauf = null; this.weck(); return; }
    const t0 = performance.now(); neu.film.spiele(neu, 0);
    this.lauf = t => { const s = Math.max(0, (t - t0) / 1000); if (s >= neu.film.dauer) { neu.film.spiele(neu, 99); this.lauf = null; } else neu.film.spiele(neu, s); };
    this.weck();
  }

  /* lage: Mitte des Teils im Bild (0 bis 1) und Größe als Anteil der Bildhöhe */
  messe(b, h, lage) {
    this.lage = lage || this.lage; this.b = b; this.hoch = h;
    this.r.setPixelRatio(this.schaerfe); this.r.setSize(b, h, false);
    const { x, y, g } = this.lage, k = this.kamera; k.aspect = b / h;
    const a = 1 / (Math.tan(T.MathUtils.degToRad(k.fov / 2)) * g); // Kugel mit Radius 1 füllt g der Höhe
    this.abstand = a; k.position.set(0, a * .3, a * .954); k.lookAt(0, 0, 0);
    k.setViewOffset(b, h, b * (.5 - x), h * (.5 - y), b, h); k.updateProjectionMatrix(); this.weck();
  }
  drehe(dx, dy) {
    const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), dx), p = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), dy);
    this.dreh.premultiply(q).premultiply(p).normalize(); this.weck();
  }
  schritt(dt, t) {
    this.zeit += dt; if (this.lauf) this.lauf(t);
    const o = this.aktiv; if (!o) return;
    if (!this.greift) {
      this.drehe(this.schwung.x * dt, this.schwung.y * dt); const b = Math.exp(-dt * 2.6); this.schwung.multiplyScalar(b);
      this.ruhe += dt;
      // Das Teil wiegt sich leicht um seine Ausgangslage. Nach dem Drehen bleibt es kurz stehen und kehrt dann zurück
      if (!this.ruhig && this.ruhe > 2.6) {
        this.wiege += dt; const w = Math.sin(this.wiege * .55) * (o.def.wiege ?? .3), ziel = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), w).multiply(this.grund);
        this.dreh.slerp(ziel, 1 - Math.exp(-dt * 1.6 * Math.min(1, (this.ruhe - 2.6) / 1.5)));
      }
    }
    o.g.quaternion.copy(this.dreh);
    this.szene.updateMatrixWorld();
    // Boden sitzt knapp unter dem tiefsten Punkt
    const b = o.huelle, v = new T.Vector3(); let tief = 9;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).multiplyScalar(o.k); v.set(v.x - o.zentrum[0] * o.k, v.z - o.zentrum[2] * o.k, o.zentrum[1] * o.k - v.y).applyQuaternion(this.dreh); tief = Math.min(tief, v.y); }
    const ziel = Math.max(tief, -(o.def.tief ?? 1.1)) - .05; this.boden = this.boden === null || this.boden === undefined ? ziel : this.boden + (ziel - this.boden) * (1 - Math.exp(-dt * 7)); this.flaeche.position.y = this.boden;
  }
  male() { if (!this.aktiv) return; this._bodenschatten(); this.r.render(this.szene, this.kamera); }
  weck() { this.wach = true; }
  starte(sichtbar) {
    let vor = performance.now(), summe = 0, n = 0;
    const tick = t => {
      requestAnimationFrame(tick); const roh = t - vor; vor = t; const dt = Math.min(.05, roh / 1000);
      if (!sichtbar() || (this.ruhig && !this.wach && !this.greift && this.schwung.lengthSq() < 1e-5)) return;
      this.wach = false; this.schritt(dt, t); this.male();
      // Zu langsam: Auflösung in Stufen zurücknehmen
      if (roh < 200) { summe += roh; if (++n === 45) { if (summe / n > 26 && this.schaerfe > 1) { this.schaerfe = Math.max(1, this.schaerfe * .8); this.messe(this.b, this.hoch); } summe = n = 0; } }
    };
    requestAnimationFrame(tick);
  }
}
