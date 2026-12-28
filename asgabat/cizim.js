/* Aşgabat sürüjisi – çizim: ışık, gölge, zemin, cepheler, gökyüzü, dağlar, sektör akışı.
   Işık hesabı telefon için hafif tutulur: ortam ışığı ve sis köşede, renk eğrisi 3B tabloda, yansıma küp dokuda,
   gölge haritaları yalnız yer değişince ve kare kare dilimlenerek yenilenir. */
(function () {
'use strict';
const T = THREE, S = SEHIR, KOK = 'asgabat/';
const PC = !matchMedia('(pointer:coarse)').matches; // kompýuter: jikme-jikler has uzaga çenli, kölege we dokumalar has inçe
const C = window.CIZIM = { pc: PC, kalite: { yaricap: 780, simge: 2200, trafik: 26, araba: 38, adam: 22, oy: 1 } }; // aralyklar (m) we sanlar; oy: ýakyn aralyklaryň essesi (diňe kompýuterde 1-den uly)

/* ---- ortak uniform'lar ---- */
const G = C.G = {
  gYakin: { value: null }, gUzak: { value: null }, gYM: { value: new T.Matrix4() }, gUS: { value: new T.Vector3(1, 1, 1) }, gUO: { value: new T.Vector3(9, 9, 0) },
  gGunes: { value: new T.Vector3(0, 1, 0) }, gYat: { value: new T.Vector2(1, 0) }, gEp: { value: new T.Vector3(1, 1, 1) }, gGok: { value: null }, gGokMx: { value: 1 }, gUfuk: { value: null }, gYer: { value: new T.Vector3(.4, .35, .3) },
  gKup: { value: null }, gTon: { value: null }, gBal: { value: new T.Vector3(1e9, 0, 0) }, gPus: { value: 1 / 15000 }, gZaman: { value: 0 }, gGur: { value: null }, gRas: { value: null }, gYuklu: { value: null }, gAlan: { value: new T.Vector4() }
};
/* renk eğrisi (AgX + biraz canlılık + sRGB) 32³ tabloda, logaritmik ölçekte: 2^-8 … 2^4.3 */
const TONLA = C.TONLA = 'uniform mediump sampler3D gTon; mediump vec3 tonla(mediump vec3 c) { return texture(gTon, log2(c + .0004) * .0787602 + .6457064).rgb; }\n';
function tonKur() {
  const n = 32, d = new Uint8Array(n * n * n * 4), c = [0, 0, 0], m = (M, v) => [0, 1, 2].map(i => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
  const R2 = [[.6274, .3293, .0433], [.0691, .9195, .0113], [.0164, .0880, .8956]], I = [[.856627153315983, .0951212405381588, .0482516061458583], [.137318972929847, .761241990602591, .101439036467562], [.11189821299995, .0767994186031903, .811302368396859]];
  const O = [[1.1271005818144368, -.11060664309660323, -.016493938717834573], [-.1413297634984383, 1.157823702216272, -.016493938717834257], [-.14132976349843826, -.11060664309660294, 1.2519364065950405]], R1 = [[1.6605, -.5876, -.0728], [-.1246, 1.1329, -.0083], [-.0182, -.1006, 1.1187]];
  const e = Array.from({ length: n }, (_, i) => 2 ** (-8 + 12.3 * i / (n - 1)) * 1.02); let q = 0;
  for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) {
    c[0] = e[r]; c[1] = e[g]; c[2] = e[b]; let v = m(I, m(R2, c)).map(x => { x = Math.min(1, Math.max(0, (Math.log2(Math.max(x, 1e-10)) + 12.47393) / 16.499999)); const x2 = x * x, x4 = x2 * x2; return Math.max(0, 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232) ** 1.16; });
    const l = .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; v = m(R1, m(O, v.map(x => Math.max(0, l + (x - l) * 1.16))).map(x => Math.max(0, x) ** 2.2)); const g_ = v.map(x => { x = Math.min(1, Math.max(0, x)); return x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055; }), t_ = Math.min(1, Math.max(0, (.299 * g_[0] + .587 * g_[1] + .114 * g_[2] - .3) / .45)), kz = 1.02 + .13 * t_ * t_ * (3 - 2 * t_); // açık tonlar fotoğraflardaki dağılıma göre yükseltilir
    for (const x of g_) d[q++] = Math.min(255, 255 * x * kz + .5); d[q++] = 255;
  }
  const t = G.gTon.value = new T.Data3DTexture(d, n, n, n); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
}
/* Aşgabat göğü tozlu ve açık renklidir (400 fotoğrafın ortası: göğün mavi/kırmızı oranı 1,56): temiz gök görüntüsüne ak pus eklenir */
const TOZ = 'vec3 toz(vec3 c, float y) { return c * 1.05 + vec3(.34, .38, .42) * (.55 + .45 * exp(-3. * max(y, 0.))); }\n';
/* gökyüzü + yer bilgisinden gelen dağınık ışık (÷π), güneşe göre ayarlı ikinci derece yaklaşım */
const ORTAM = `mediump vec3 ortam(mediump vec3 n) { mediump float y = n.y, s = dot(n.xz, gYat); return vec3(.584, .591, .614) + y * (vec3(-.069, -.041, .001) - y * vec3(.0618, .0663, .0714)) + s * (vec3(.1242, .1266, .1298) + s * vec3(.0850, .0877, .0909) + y * vec3(.0778, .0806, .0846)); }\n`;
const TEPE = `varying highp vec3 vDunya; varying highp vec3 vGA; varying mediump vec4 vPus; varying mediump vec3 vOrt; varying mediump vec3 vN;
uniform mat4 gYM; uniform vec3 gGunes; uniform vec2 gYat; uniform float gPus; uniform float gZaman; uniform sampler2D gUfuk;
${ORTAM}vec4 pusV(vec3 w) { vec3 d = w - cameraPosition; float L = length(d), t = 1. - exp(-max(0., L - 60.) * gPus * exp(-max(0., w.y - 60.) / 1500.)); return t < .002 ? vec4(0.) : vec4(textureLod(gUfuk, vec2(atan(d.z, d.x) * .15915494 + .5, .5), 0.).rgb * t, t); }
`;
const PARCA = `varying highp vec3 vDunya; varying highp vec3 vGA; varying mediump vec4 vPus; varying mediump vec3 vOrt; varying mediump vec3 vN;
uniform highp sampler2DShadow gYakin; uniform highp sampler2DShadow gUzak; uniform vec3 gUS; uniform vec3 gUO; uniform vec3 gGunes; uniform vec3 gEp; uniform vec2 gYat; uniform float gZaman; uniform mediump sampler2D gGur; uniform mediump sampler2D gRas; uniform mediump samplerCube gKup;
${TONLA}${ORTAM}mediump float gGolge = 1.;
mediump float golge() { // yakın ve uzak harita aynı yönde: uzak yer = yakın yer * ölçek + kayma
  vec2 e = abs(vGA.xy - .5); mediump float k = smoothstep(.41, .485, max(e.x, e.y)), s = 1.; vec3 dx = dFdx(vGA), dy = dFdy(vGA), a = dx * .38 + dy * .13, b = dy * .38 - dx * .13; vec2 q = max(abs(dx.xy), abs(dy.xy)); float g = max(q.x + q.y, 1e-6);
  if (k < 1.) { float f = min(1., .010 / g); vec3 u = a * f + vec3(.00046, .00020, 0.), v = b * f + vec3(-.00020, .00046, 0.); s = (texture(gYakin, vGA + u) + texture(gYakin, vGA - u) + texture(gYakin, vGA + v) + texture(gYakin, vGA - v)) * .25; }
  if (k > 0.) { vec3 c = vGA * gUS + gUO; vec2 h = abs(c.xy - .5); float f = min(1., .05 / g); vec3 u = a * gUS * f + vec3(.0003, .0001, 0.); mediump float m = smoothstep(.43, .49, max(h.x, h.y)); s = mix(s, mix((texture(gUzak, c + u) + texture(gUzak, c - u)) * .5, 1., m), k); }
  return s;
}
`;
/* malzeme: o = three ayarları (map, side, transparent…), d = {ad, u, vPar, vNor, vPos, vSon, kay, fTanim, fPar, fRenk, fNor, fSon, gunes, her} – normaller dünya uzayında */
function yama(o, d = {}) {
  const u = Object.assign({}, G, d.u || {}); if (o.map) u.map = { value: o.map };
  const mp = o.map ? 'varying vec2 vMapUv;\n' : '', gi = d.gunes || '1.';
  const m = new T.ShaderMaterial({ name: d.ad || 'ortak', uniforms: u, side: o.side === undefined ? T.FrontSide : o.side, transparent: !!o.transparent, depthWrite: o.depthWrite !== false, polygonOffset: !!o.polygonOffset, polygonOffsetFactor: o.polygonOffsetFactor || 0, polygonOffsetUnits: o.polygonOffsetUnits || 0, alphaToCoverage: !!o.alphaToCoverage, ...o.ek,
    vertexShader: `${TEPE}${mp}${d.vPar || ''}
void main() {
  ${o.map ? 'vMapUv = uv;' : ''} ${d.vNor || 'vec3 objectNormal = normal;'}
  ${d.vPos || 'vec3 transformed = position;'}
  vec4 w_ = modelMatrix * vec4(transformed, 1.); vec3 n_ = normalize(mat3(modelMatrix) * objectNormal); vDunya = w_.xyz; vN = n_; vOrt = ortam(n_);
  vGA = (gYM * vec4(w_.xyz + n_ * .07 + (${d.kay || 'vec3(0.)'}), 1.)).xyz; vPus = pusV(w_.xyz); gl_Position = projectionMatrix * (modelViewMatrix * vec4(transformed, 1.));
  ${d.vSon || ''}
}`,
    fragmentShader: `${PARCA}${mp}${o.map ? 'uniform sampler2D map;\n' : ''}${d.fTanim || ''}
${d.fPar || ''}
void main() {
  vec4 diffuseColor = vec4(1.); mediump vec3 totalEmissiveRadiance = vec3(0.);
  ${d.fRenk || (o.map ? 'diffuseColor = vec4(texture2D(map, vMapUv).rgb, 1.);' : '')}
${d.duz ? '  mediump vec3 outgoingLight = diffuseColor.rgb;' : `  mediump vec3 normal = normalize(vN), ort = vOrt;
  ${d.fNor || '#ifdef DOUBLE_SIDED\n  if (!gl_FrontFacing) normal = -normal;\n#endif'}
  mediump float ndl = dot(normal, gGunes); ${d.her ? '' : 'if (ndl > 0.) '}gGolge = golge();
  mediump vec3 outgoingLight = diffuseColor.rgb * (ort + gEp * (max(ndl, 0.) * gGolge * ${gi})) + totalEmissiveRadiance;`}
  ${d.fSon || ''}
  ${d.cikis || 'gl_FragColor = vec4(tonla(outgoingLight * (1. - vPus.a) + vPus.rgb), diffuseColor.a);'}
}` });
  Object.assign(m.userData, o.userData); return m;
}
C.yama = yama;

/* ---- kurulum ---- */
const hf = v => { const f = new Float32Array([v]), i = new Int32Array(f.buffer)[0], e = ((i >> 23) & 255) - 112; return v <= 0 || e <= 0 ? 0 : (e << 10) | ((i >> 13) & 1023); };
C.kur = (tuval, gok) => {
  const gl = tuval.getContext('webgl2', { alpha: false, depth: true, stencil: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('WEBGL'); // alfasız tuval: kapsama maskesi kenarları parlatmasın
  const r = C.r = new T.WebGLRenderer({ canvas: tuval, context: gl }), kb = gl.getExtension('WEBGL_debug_renderer_info');
  C.kart = String(kb ? gl.getParameter(kb.UNMASKED_RENDERER_WEBGL) : '').replace(/^ANGLE \([^,]*, *|, *(OpenGL|Vulkan|Direct3D|D3D).*$/g, ''); C.guclu = PC && /RTX|GTX (9[5-9]0|1[06]\d0)|\bRX \d{3}|Radeon Pro|Arc\(TM\) [AB]\d|Apple M\d/.test(C.kart); // aýratyn ekran karty
  r.debug.checkShaderErrors = /^(127\.|localhost)/.test(location.hostname); // barlag kompilýasiýany garaşdyrýar: diňe synagda
  r.toneMapping = T.NoToneMapping; r.info.autoReset = false; r.sortObjects = true;
  C.sahne = new T.Scene(); C.golge = new T.Scene(); C.golgeU = new T.Scene(); // golge: yakın (duran nesneler), golgeU: uzak
  C.sahne.matrixAutoUpdate = C.golge.matrixAutoUpdate = C.golgeU.matrixAutoUpdate = false;
  C.kam = new T.PerspectiveCamera(58, 1, .35, 60000);
  const L = G.gGunes.value.fromArray(gok.gunes).normalize(); G.gYat.value.set(L.x, L.z).normalize(); G.gEp.value.fromArray(gok.E).multiplyScalar(1 / Math.PI); G.gGokMx.value = gok.mx; G.gYer.value.fromArray(gok.zemin); tonKur();
  const uh = new Uint16Array(64 * 4); gok.ufuk.forEach((c, i) => { uh[4 * i] = hf(c[0] * 1.05 + .34); uh[4 * i + 1] = hf(c[1] * 1.05 + .38); uh[4 * i + 2] = hf(c[2] * 1.05 + .42); uh[4 * i + 3] = hf(1); });
  const ut = G.gUfuk.value = new T.DataTexture(uh, 64, 1, T.RGBAFormat, T.HalfFloatType); ut.wrapS = T.RepeatWrapping; ut.magFilter = ut.minFilter = T.LinearFilter; ut.needsUpdate = true;
  // gürültü dokusu (döşenebilir) ve 64² ak gürültü (dört ayrı sayı)
  const n = 256, a = new Uint8Array(n * n * 4), o = [8, 16, 32, 64];
  const kar = (x, y, p, k) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, s = t => t * t * (3 - 2 * t), h = (i, j) => S.karma((i % p + p) % p, (j % p + p) % p, k); const u1 = s(fx), v1 = s(fy); return (h(X, Y) * (1 - u1) + h(X + 1, Y) * u1) * (1 - v1) + (h(X, Y + 1) * (1 - u1) + h(X + 1, Y + 1) * u1) * v1; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let f = [0, 0], w = 0; o.forEach((p, q) => { const m = 1 / (q + 1.2); w += m; f[0] += m * kar(i / n * p, j / n * p, p, 3 + q); f[1] += m * kar(i / n * p, j / n * p, p, 13 + q); }); const k = 4 * (j * n + i); a[k] = f[0] / w * 255; a[k + 1] = f[1] / w * 255; a[k + 2] = S.karma(i, j, 5) * 255; a[k + 3] = 255; }
  const gt = G.gGur.value = new T.DataTexture(a, n, n); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.magFilter = T.LinearFilter; gt.minFilter = T.LinearMipmapLinearFilter; gt.generateMipmaps = true; gt.needsUpdate = true;
  const ra = new Uint8Array(64 * 64 * 4); for (let i = 0; i < ra.length; i++) ra[i] = S.karma(i & 255, i >> 8, 77) * 256; const rt = G.gRas.value = new T.DataTexture(ra, 64, 64); rt.wrapS = rt.wrapT = T.RepeatWrapping; rt.magFilter = rt.minFilter = T.NearestFilter; rt.needsUpdate = true;
  golgeKur(); return r;
};

/* ---- iki kademeli gölge: yalnız duran nesneler; harita arkada dilim dilim çizilir, bitince değiştirilir ---- */
const DM = {}; // derinlik malzemeleri
const GOL = {};
function golgeKur() {
  const yap = n => { const d = new T.DepthTexture(n, n, T.UnsignedShortType); d.compareFunction = 515; d.magFilter = d.minFilter = T.LinearFilter; const r = new T.WebGLRenderTarget(n, n, { depthTexture: d, depthBuffer: true, format: T.RedFormat, generateMipmaps: false }); r.texture.minFilter = r.texture.magFilter = T.NearestFilter; return r; };
  const kat = (yari, n, uzak, sahne, ad) => ({ yari, n, sahne, ad, kam: new T.OrthographicCamera(-yari, yari, yari, -yari, 1, uzak), on: yap(n), arka: yap(n), M: new T.Matrix4(), mer: new T.Vector3(1e9, 0, 0), is: null });
  const n = C.guclu ? 4096 : 2048; GOL.y = kat(66, n, 500, C.golge, 'gYakin'); GOL.u = kat(520, n, 2000, C.golgeU, 'gUzak'); G.gYakin.value = GOL.y.on.depthTexture; G.gUzak.value = GOL.u.on.depthTexture;
}
DM.duz = new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2.2, polygonOffsetUnits: 4 });
C.DM = DM;
const _v = new T.Vector3(), _m = new T.Matrix4(), _b = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), dilim = new T.Scene(); dilim.matrixAutoUpdate = dilim.matrixWorldAutoUpdate = false;
function golgeBasla(g, merkez) {
  const k = g.kam, L = G.gGunes.value, t = 2 * g.yari / g.n; k.up.set(0, 1, 0); k.position.copy(merkez).addScaledVector(L, k.far * .5); k.lookAt(merkez); k.updateMatrixWorld(true);
  _m.copy(k.matrixWorld).invert(); const e = k.matrixWorld.elements, q = _v.set(0, 0, 0).applyMatrix4(_m), sx = q.x - Math.floor(q.x / t) * t, sy = q.y - Math.floor(q.y / t) * t; // ışık uzayında teksele oturt: titremesin
  k.position.x += e[0] * sx + e[4] * sy; k.position.y += e[1] * sx + e[5] * sy; k.position.z += e[2] * sx + e[6] * sy; k.updateProjectionMatrix(); k.updateMatrixWorld(true);
  const L_ = []; g.sahne.updateMatrixWorld(); k.matrixWorldInverse.copy(k.matrixWorld).invert(); duzlemler(k); for (const o of g.sahne.children) { if (o.hc) sec(o); if (o.visible && (!o.geometry.isInstancedBufferGeometry || o.geometry.instanceCount)) L_.push(o); }
  g.is = { i: 0, L: L_, mer: merkez.clone() };
}
function golgeDilim(g, butce) { // bütçe: üçgen
  const s = g.is, r = C.r, L = dilim.children = []; if (!s.i) { r.setRenderTarget(g.arka); r.clear(false, true, false); }
  while (s.i < s.L.length && butce > 0) { const o = s.L[s.i++], q = o.geometry, n = o.hc ? o.toplam : Math.min(q.index ? q.index.count : 0, q.drawRange.count); if (!o.parent) continue; butce -= 60 + n / 3 * (q.isInstancedBufferGeometry ? q.instanceCount : 1); L.push(o); }
  r.setRenderTarget(g.arka); r.render(dilim, g.kam); r.setRenderTarget(null); dilim.children = [];
  if (s.i < s.L.length) return; const t = g.arka; g.arka = g.on; g.on = t; g.is = null; g.mer.copy(s.mer); g.M.copy(_b).multiply(g.kam.projectionMatrix).multiply(g.kam.matrixWorldInverse); G[g.ad].value = g.on.depthTexture;
  if (g === GOL.y) G.gYM.value.copy(g.M); const e = _m.copy(GOL.y.M).invert().premultiply(GOL.u.M).elements; G.gUS.value.set(e[0], e[5], e[10]); G.gUO.value.set(e[12], e[13], e[14]); C.golgeSayac = (C.golgeSayac || 0) + 1;
}
let uzakBoz = true; C.uzakGolgeBoz = () => { uzakBoz = true; }; C.kaliteKoy = q => { Object.assign(C.kalite, q); yakinM[0] = 1e9; C.esyaBoz(); }; C.yakinGolgeBoz = () => { GOL.y.boz = true; };
C.golgeler = (odak, yon) => {
  const r = C.r, y = GOL.y, u = GOL.u, m = new T.Vector3().copy(odak).addScaledVector(yon, 22), d = m.distanceTo(y.mer), D = u.mer.distanceTo(odak); r.autoClear = false;
  if (!y.is && (d > 8 || y.boz)) { y.boz = false; golgeBasla(y, m); }
  if (!u.is && (D > 90 || uzakBoz)) { uzakBoz = false; golgeBasla(u, new T.Vector3().copy(odak).addScaledVector(yon, 160)); }
  if (y.is && d > 60) { golgeBasla(y, m); golgeDilim(y, 1e9); } else if (y.is) golgeDilim(y, 26000); // ışınlanınca hemen bitir
  if (u.is && (D > 400)) golgeDilim(u, 1e9); else if (u.is && !y.is) golgeDilim(u, 26000); // sırayla: aynı karede ikisi birden değil
  r.autoClear = true;
};
C.GOL = GOL;

/* ---- dokular ---- */
C.resim = (ad, b) => new Promise((ok, hata) => { // b: Blob
  const u = URL.createObjectURL(b), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); hata(new Error('resim: ' + ad)); }; i.src = u;
});
function pikseller(img, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }
const dizi = (d, n, L, srgb) => { const t = new T.DataArrayTexture(d, n, n, L); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(PC ? 16 : 4, C.r.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
C.diziDoku = (img, n, L) => dizi(new Uint8Array(pikseller(img, n, n * L).buffer), n, L, true); // dikey dizilmiş kare katmanlar
/* cephe karoları: 6 sütunlu iki resim -> renk + duvar çarpanı, cam + perde kıvrımı + girinti */
C.karoDoku = (ri, mi) => {
  const n = 256, K = 6, W = n * K, V = n * 7, P = pikseller(ri, W, V), Q = pikseller(mi, W, V), L = K * 7, a = new Uint8Array(n * n * 4 * L), b = new Uint8Array(n * n * 4 * L);
  for (let l = 0, q = 0; l < L; l++) for (let y = 0; y < n; y++) { let k = 4 * (((l / K | 0) * n + y) * W + l % K * n); for (let x = 0; x < n; x++, k += 4, q += 4) { a[q] = P[k]; a[q + 1] = P[k + 1]; a[q + 2] = P[k + 2]; a[q + 3] = Q[k]; b[q] = Q[k + 1]; b[q + 1] = Q[k + 2]; b[q + 2] = Q[k] > 250 ? 0 : 255; b[q + 3] = 255; } }
  return [dizi(a, n, L, true), b, n, L];
};
C.duzDoku = (img, srgb, sar) => { const t = new T.Texture(img); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; if (sar) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = PC ? 16 : 4; t.needsUpdate = true; return t; };

/* ---- zemin malzemesi (kabartma ışığı dokuya pişmiş: güneş sabit, doku dünyaya oturuyor) ---- */
const M = C.M = {};
C.zeminMalzeme = (renk, seh) => {      // seh: şäher reňki kartasy (16 m): R asfaltyň açyklygy, G çimiň ýaşyllygy — suratlardan ölçelen
  // sınıf: asfalt, kaldırım, çim, kuru toprak, toprak, beton, su, saha, bordür, çiçek, beton yol, gölgelik altı   (katman, 1/ölçek, parlaklık)
  const SN = [[0, 1 / 3.1, .5], [1, 1 / 2.6, .22], [2, 1 / 2.7, 0], [3, 1 / 3.6, 0], [3, 1 / 4.2, 0], [4, 1 / 3, .15], [5, .2, 0], [5, 1 / 2.2, .1], [5, 1 / 1.3, .2], [2, 1 / 1.9, 0], [4, 1 / 3, .15], [4, 1 / 3, .1]].map(a => new T.Vector3(...a));
  const TN = [[.48, .485, .465], [1.04, 1.02, 1], [.70, .74, .98], [.80, .77, .70], [1, 1, 1], [1.05, 1.04, 1.02], [.2, .9, 1], [.34, .60, .95], [2.05, 2.0, 1.9], [.55, .72, .5], [1.05, 1.04, 1.0], [.30, .72, .50]].map(a => new T.Vector3(...a));
  return M.zemin = yama({}, {
    ad: 'zemin', u: { tR: { value: renk }, tS: { value: seh }, SN: { value: SN }, TN: { value: TN } },
    vPar: 'attribute vec4 a; uniform vec3 SN[12]; uniform vec3 TN[12]; flat varying highp int vS; flat varying mediump vec3 vTo; flat varying highp vec2 vOl; varying mediump vec3 vUf;',
    vNor: 'vec3 objectNormal = a.xyz; vS = int(a.w*127.+.5); vTo = TN[vS]; vOl = SN[vS].yx;',
    vSon: '{ vec3 d = w_.xyz - cameraPosition; vUf = SN[vS].z > 0. ? textureLod(gUfuk, vec2(atan(d.z, d.x) * .15915494 + .5, .5), 0.).rgb * SN[vS].z * .32 : vec3(0.); }',
    fPar: 'uniform mediump sampler2DArray tR; uniform mediump sampler2D tS; flat varying highp int vS; flat varying mediump vec3 vTo; flat varying highp vec2 vOl; varying mediump vec3 vUf;',
    fRenk: `
      vec2 q = vec2(vDunya.x, -vDunya.z); bool yk = vS == 8 && abs(vN.y) < .5; if (yk) q = vec2(vN.x * vDunya.z - vN.z * vDunya.x, vDunya.y);
      mediump vec3 r = vec3(.02, .16, .19);
      if (vS != 6) {
        mediump vec4 g1 = texture2D(gGur, q / 173.), g2 = texture2D(gGur, q / 29.); vec2 p = q * vOl.x;
        r = mix(texture(tR, vec3(p, vOl.y)).rgb, texture(tR, vec3(p.x * .296 - p.y * .222, p.x * .222 + p.y * .296, vOl.y)).rgb, .38) * vTo; mediump float mk = (g1.r - .5) * .55 + (g2.g - .5) * .45;
        mediump vec2 sh = vS == 0 || vS == 2 ? textureLod(tS, vec2((vDunya.x + 4608.) / 11264., 1. - (vDunya.z + 10496.) / 13824.), 0.).rg : vec2(.6, 0.);
        if (vS == 0) r *= sh.r * 1.6 * (1. + mk * .22 - .05 * smoothstep(.60, .72, g2.r));
        else if (vS == 2) { mediump float ny = clamp((g1.g * .45 + g2.r * .55 - .3) * 2.5, 0., 1.), ys = smoothstep(ny - .22, ny + .22, sh.g * 1.24 - .12); r = mix(vec3(.30, .245, .175) * (.55 + min(1.1, dot(r, vec3(2., 3.6, .7)))) * (1. + mk * .5), r * (1. + mk * .5), ys); }
        else if (vS == 9) { vec2 c = vDunya.xz / .17, ic = floor(c); mediump vec2 fc = fract(c) - .5; mediump vec4 h = texelFetch(gRas, ivec2(ic) & 63, 0); mediump float t = texture2D(gGur, vDunya.xz / 47.).r + .05 * (g2.r - .5) + .03 * (h.y - .5); mediump vec3 fl = t < .56 ? vec3(.44, .012, .045) : t < .63 ? vec3(.60, .09, .19) : t < .67 ? vec3(.66, .60, .54) : vec3(.40, .010, .030);
          vec2 fw = fwidth(vDunya.xz); mediump float m = length(fc - (h.yx - .5) * .5), f = (1. - smoothstep(.20, .36, m)) * step(.34, h.x), uz2 = smoothstep(.05, .16, fw.x + fw.y); r = mix(vec3(.040, .066, .026) * (1.15 - .5 * smoothstep(.2, .6, m)), fl * (.6 + .6 * h.y), mix(f, .24 + .14 * g1.g, uz2)); }
        else { r *= 1. + mk * .6; if (vS == 5) r = mix(r, vec3(.40, .37, .335), .6); else if (vS > 9) { mediump vec3 bt = mix(vec3(.40, .385, .335), r, .16) * (.90 + .20 * g2.r); vec2 c = abs(fract(q / vec2(5.2, 4.1)) - .5) * vec2(5.2, 4.1), fw = max(fwidth(q), vec2(.002)); vec2 e = clamp((vec2(.014) - (vec2(2.6, 2.05) - c)) / fw + .5, 0., 1.) * min(vec2(1.), .028 / fw); bt *= 1. - .34 * max(e.x, e.y); bt *= 1. - .16 * smoothstep(.55, .75, g2.b); r = vS == 11 ? bt * vec3(.50, .98, .72) : bt; } if (yk) { float fx = max(fwidth(q.x), .002); r *= .86 - .45 * clamp((.007 - abs(fract(q.x) - .5)) / fx + .5, 0., 1.) * min(1., .014 / fx); } } // bordür taşlarının derzi
      }
      diffuseColor.rgb = r;`,
    fNor: 'if (vS == 6) { vec2 w = vDunya.xz; mediump vec2 n1 = texture2D(gGur, w * .11 + gZaman * .013).rg + texture2D(gGur, w.yx * .17 - gZaman * .017).gr - 1.; normal = normalize(vec3(n1.x * .32, 1., n1.y * .32)); }',
    fSon: `
      { mediump vec3 vd = normalize(vDunya - cameraPosition); mediump float nv = abs(dot(normal, vd)), F = exp2((-5.55 * nv - 6.98) * nv);
        if (vS == 6) { mediump vec3 rf = reflect(vd, normal); rf.y = abs(rf.y); outgoingLight = outgoingLight * .8 + textureLod(gKup, rf, 1.).rgb * (.04 + .96 * F) + gEp * 7.8 * exp2(606. * (dot(rf, gGunes) - 1.)); }
        else outgoingLight += vUf * F; }`
  });
};

/* ---- yol çizgileri ---- */
C.cizgiMalzeme = () => {
  M.cizgi = yama({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }, {
    ad: 'cizgi', vPar: 'attribute vec4 b; attribute float s; varying vec3 vC; flat varying highp int vT;',
    vNor: 'vec3 objectNormal = vec3(0.,1.,0.);',
    vPos: `int tp = int(b.w*127.+.5); vT = tp; float hw = tp>5 ? 1. : tp==4 ? 2. : tp==5 ? .22 : tp==2 ? .27 : .075; vec3 wp = (modelMatrix*vec4(position,1.)).xyz; float ds = distance(wp, cameraPosition);
      float w = hw + ds*.0011; vC = vec3((b.z*127./126. > 0. ? 1. : -1.)*w, s, hw); vec3 transformed = position + vec3(b.x,0.,b.y)*(b.z > 0. ? w : -w); transformed.y += ds*.00012;`,
    fPar: 'varying vec3 vC; flat varying highp int vT;',
    fRenk: `
      float px = max(fwidth(vC.x), 1e-4), py = max(fwidth(vC.y), 1e-4), al;
      if (vT > 5) { // şerit okları: 6 düz, 7 sol, 8 sağ, 9 düz+sol, 10 düz+sağ
        int k = vT - 6; bool dz = k == 0 || k > 2; float d = min(.085 - abs(vC.x), min(vC.y, (dz ? 3.3 : 2.4) - vC.y)); if (dz) d = max(d, min(vC.y - 3.1, (5. - vC.y) * .22 - abs(vC.x)));
        if (k > 0) { vec2 q = vec2((k == 1 || k == 3 ? -.8 : .8) * vC.x, vC.y - (dz ? 1.2 : 2.28)); float u = (q.x + q.y) * .707, v = abs(q.y - q.x) * .707; d = max(d, max(min(.085 - v, min(u, .5 - u)), min(u - .4, (1.1 - u) * .42 - v))); }
        al = clamp(d / max(fwidth(d), 1e-4) + .5, 0., 1.) * (1. - smoothstep(.9, 2.4, py)); }
      else if (vT == 2) { float d = abs(abs(vC.x) - .18); al = clamp((.075 - d) / px + .5, 0., 1.) * min(1., .15 / px); }
      else al = clamp((vC.z - abs(vC.x)) / px + .5, 0., 1.) * min(1., 2. * vC.z / px);
      if (vT == 0) { float m = abs(mod(vC.y, 9.) - 1.5); al *= mix(clamp((1.5 - m) / py + .5, 0., 1.), .333, smoothstep(2., 6., py)); }
      else if (vT == 3) { float m = abs(mod(vC.y, 7.5) - 1.5); al *= mix(clamp((1.5 - m) / py + .5, 0., 1.), .4, smoothstep(2., 5., py)); }
      else if (vT == 4) { float m = abs(mod(vC.y + .25, 1.) - .5); al *= mix(clamp((m - .25) / py + .5, 0., 1.), .5, smoothstep(.4, 1., py)); }
      mediump float as = texture2D(gGur, vDunya.xz * .9).b * .5 + texture2D(gGur, vDunya.xz * .13).r * .6; al *= 1. - .55 * smoothstep(.55, .85, as);
      diffuseColor = vec4(vec3(.76, .76, .73), al * .92);`
  }); return M.cizgi;
};

/* ---- cephe: pencere, lojya, dükkân, kapı karoları önceden pişirilmiş (bir göz = aralık × kat); yakında karo duvarın içine derinliğiyle oturtulur ---- */
C.cepheMalzeme = (renk, karo) => {
  const L = BINA.TIP, k4 = i => L.map(t => new T.Vector4(t[i], t[i + 1], t[i + 2], t[i + 3])), [tK, mb, n, kn] = karo, tM = dizi(mb, n, kn, false);
  const u = { tR: { value: renk }, tK: { value: tK }, tM: { value: tM }, K1: { value: k4(0) }, K2: { value: k4(4) }, W0: { value: BINA.GOZ } };
  const vPar = `attribute vec4 a; attribute vec4 c; attribute vec4 f; uniform vec4 K1[${L.length}]; uniform vec4 K2[${L.length}]; uniform float W0[${L.length}];
    flat varying highp int vK; flat varying highp vec4 vRc; flat varying highp vec4 vLt; flat varying highp vec4 vBy; flat varying highp vec4 vDi; varying highp vec2 vF; varying highp vec3 vVt; varying mediump vec4 vR; vec3 Tg;`;
  const vNor = `vec3 objectNormal = a.xyz; vK = int(a.w*127.+.5); vF = f.xy * .01; vR = c * c; float sd = floor(f.w / 32.); int tp = int(f.w - sd * 32. + .5); if (vK == 0) vR.rgb *= vec3(1.13, 1.145, 1.17);
    Tg = normalize(vec3(a.z, 0., -a.x) + vec3(1e-5, 0., 0.)); { float w = max(f.z * .01, .5), ce = K2[tp].y, F = K2[tp].x, d = K1[tp].w, ow = (ce > 7.5 ? w : min(K1[tp].x, W0[tp] - .30) * w / W0[tp]); vec2 y = K1[tp].yz; vec3 l = vec3(dot(gGunes, Tg), gGunes.y, dot(gGunes, a.xyz));
      l.xy = l.z > .015 ? l.xy / l.z : vec2(0.); vLt = vec4(l.xy, d, l.z > .015 ? clamp(1. - d * abs(l.x) / max(ow, .1), 0., 1.) * clamp(1. - d * l.y / max(y.y - y.x, .1), 0., 1.) : 0.);
      vRc = vec4(ce > 7.5 ? -1e3 : (w - ow) * .5, ce == 3. && y.x < .01 ? -1e3 : y.x, ce > 7.5 ? 1e3 : (w + ow) * .5, ce == 3. && y.y > F - .01 ? 1e3 : y.y); vBy = vec4(w, F, vK == 2 || vK == 3 || vK == 6 || vK == 12 ? 1. / 4.2 : 1. / 3.6, sd);
      vDi = vec4(float(tp), ce == 2. && F < 3. && K2[tp].z == 0. ? 1. : ce == 4. ? -1. : 0., ce == 1. || ce == 2. || ce == 3. || ce > 7.5 ? 1. : 0., ow); }`;
  const vSon = '{ vec3 V = w_.xyz - cameraPosition; vVt = vec3(dot(V, Tg), V.y, -dot(V, a.xyz)); }';
  const fPar = `uniform mediump sampler2DArray tR; uniform mediump sampler2DArray tK; uniform mediump sampler2DArray tM; flat varying highp int vK; flat varying highp vec4 vRc; flat varying highp vec4 vLt; flat varying highp vec4 vBy; flat varying highp vec4 vDi; varying highp vec2 vF; varying highp vec3 vVt; varying mediump vec4 vR;
    float cUz; mediump float cG = 0., cSh = 1., cMt = 0.; mediump vec3 cN; mediump vec4 cR = vec4(.5); bool cY = false;
    mediump vec3 cephe() {
      mediump vec3 r; cN = vN; cUz = length(vVt); mediump float g1 = texture2D(gGur, vec2(vF.x + vDunya.x * .3 + vDunya.z * .3, vF.y) / 23.).r - .5;
      if (vK < 8 || vK > 11) { vec2 p = vF * vBy.z; r = texture(tR, vec3(p.x, -p.y, vK == 12 || vK == 14 ? 2. : vK == 13 ? 7. : float(vK))).rgb * vR.rgb * (1. + g1 * (vK < 2 ? .16 : .24)); cMt = vK < 2 ? .5 : vK == 4 || vK == 13 ? 1. : 0.;
        if (vK == 13) r = mix(r, textureLod(tR, vec3(p.x, -p.y, 7.), 8.).rgb * vR.rgb, .55);
        if (vK > 11) { vec2 c = vK > 12 ? vec2(1.5, .75) : vec2(vBy.x, vDi.x > .5 ? vBy.y : 2.9), q = abs(fract(vF / c) - .5) * c, w = max(fwidth(vF), vec2(.004)), l = clamp((q - c * .5 + .024) / w + .5, 0., 1.) * min(vec2(1.), .048 / w); r *= 1. - .36 * max(l.x, l.y); } } // panel jaýlaryň we granit diwarlaryň seplenen ýerleri
      else if (vK == 8) { float w = abs(fract(vF.x * 2.2) - .5) * 2., q = clamp(1. - fwidth(vF.x) * 2.64, 0., 1.); r = vR.rgb * mix(.93, .70 + .36 * smoothstep(.0, .3, w), q) * (1. + .3 * g1); }
      else if (vK == 9) { mediump vec4 g = texture2D(gGur, vF * .8), h = texture2D(gGur, vF * .13), y = texture2D(gGur, vF * 2.7); r = (vR.g < .36 ? vec3(.029, .018, .014) : vec3(.027, .050, .021)) * (.45 + 1.3 * g.b * g.r + .5 * h.r) * mix(.62 + .76 * y.b, 1., smoothstep(12., 45., cUz)); cN = normalize(vN + (y.rgb - .5) * (1. - smoothstep(20., 70., cUz)) * 1.1); cY = true; }
      else if (vK == 10) r = vR.rgb;
      else r = vR.rgb * (.72 + .4 * texture2D(gGur, vDunya.xz * .04).r) * .82;
      if (vDi.x > .5) {
        vec2 h = vF / vBy.xy, ci = floor(h), dx = dFdx(h), dy = dFdy(h), uv = h; ivec2 ic = ivec2(ci); int sd = int(vBy.w); cR = texelFetch(gRas, ivec2(ic.x * 7 + ic.y * 3 + sd * 5, ic.y * 13 + ic.x + sd) & 63, 0);
        float kt = vDi.x, d = vLt.z, t = 0.; mediump float sn = vLt.w; if (vDi.y > .5 && cR.x < .64) { kt = 32. + floor(cR.y * 3.99); d = .06; } else if (vDi.y < -.5 && cR.x < .66) kt = cR.x < .33 ? 36. : 37.;
#ifndef UZAK
        if (cUz < 60. && d > .01) { vec2 q = (h - ci) * vBy.xy;
          if (all(greaterThan(q, vRc.xy)) && all(lessThan(q, vRc.zw))) { // görünen nokta: girintinin arka yüzü mü, yan yüzü mü
            vec2 e = clamp(vVt.xy / max(vVt.z, .02), -14., 14.) + vec2(1e-4); mediump float ya = 1. - smoothstep(40., 60., cUz); float df = d * ya; vec2 tt = (mix(vRc.xy, vRc.zw, step(0., e)) - q) / e; t = min(df, min(tt.x, tt.y)); vec2 hp = q + e * t; uv = ci + hp / vBy.xy;
            vec2 s = hp + vLt.xy * t, i2 = min(s - vRc.xy, vRc.zw - s); sn = mix(sn, vLt.x == 0. ? 0. : smoothstep(-.02, .03, min(i2.x, i2.y)), ya);
            if (t < df - .0005) { cY = true; cN = tt.x < tt.y ? vec3(vN.z, 0., -vN.x) * -sign(e.x) : vec3(0., -sign(e.y), 0.); } } }
#endif
        mediump vec4 k = textureGrad(tK, vec3(uv, kt), dx, dy); mediump vec3 m = textureGrad(tM, vec3(uv, kt), dx, dy).rgb; if (cY) { k = vec4(0., 0., 0., .92 - .36 * clamp(t / max(d, .35), 0., 1.)); m = vec3(0., 0., 1.); }
        if (vDi.z > .5 && cR.z < .66) { mediump float ac = abs((fract(uv.x) - .5) * vBy.x / vDi.w) * 2., ak = step(cR.z, .46), po = mix(smoothstep(.48, .52, ac) * .6, smoothstep(cR.w * .7 - .02, cR.w * .7 + .02, ac) * .55, ak) * m.x * (1. - .7 * smoothstep(90., 170., cUz));
          mediump vec3 pr = mix((cR.w < .3 ? vec3(.34, .07, .06) : cR.w < .6 ? vec3(.46, .34, .16) : vec3(.40, .37, .31)) * (.5 + .5 * m.g), vec3(.60, .585, .55) * (.62 + .38 * m.g), ak); k.rgb = mix(k.rgb, pr * .85, po); }
        r = r * k.a + k.rgb; cG = m.x; cSh = mix(1., sn, m.b); cMt *= k.a;
      }
      return r * vR.a;
    }`;
  const fSon = `
    if (cG + cMt > .01 || vK == 10) { mediump vec3 vd = (vDunya - cameraPosition) / cUz, N = vN; mediump vec2 eg = (cR.yw - .5) * .035 * cG; N += vec3(N.z * eg.x, eg.y, -N.x * eg.x); mediump float nv = abs(dot(N, vd)), F = exp2((-5.55 * nv - 6.98) * nv); mediump vec3 rf = reflect(vd, N);
      mediump vec3 y = textureLod(gKup, rf, mix(3.5, .6, cG)).rgb;
      if (vK == 10) outgoingLight = outgoingLight * .55 + y * vR.rgb * 1.1;
      else { outgoingLight = outgoingLight * (1. - .15 * cG) + y * vR.a * (cG * (.09 + 1.6 * F) + cMt * (.018 + .22 * F)); outgoingLight += gEp * (18.8 * exp2(1300. * (dot(rf, gGunes) - 1.)) * cG * F * gGolge); } }`;
  const d = { ad: 'cephe', u, vPar, vNor, vSon, fPar, fRenk: 'diffuseColor.rgb = cephe();', fNor: 'normal = cN; if (cY) ort = ortam(cN);', fSon, gunes: 'cSh' };
  M.cephe = yama({}, d);
  // parmaklık: 0 bahçe demiri, 1 köprü korkuluğu (ak, çapraz süslü)
  M.parmak = yama({ side: T.DoubleSide, alphaToCoverage: true }, { ad: 'parmak', vPar: 'attribute vec4 a; attribute vec4 c; attribute vec4 f; flat varying highp int vK; varying highp vec2 vF; varying mediump vec4 vR;', vNor: 'vec3 objectNormal = a.xyz; vK = int(a.w*127.+.5); vF = f.xy * .01; vR = c;', fPar: 'flat varying highp int vK; varying highp vec2 vF; varying mediump vec4 vR;', fRenk: `
    { vec2 fw = max(fwidth(vF), vec2(1e-4)); float ka;
      if (vK == 0) { float per = 1. / 6., w = fw.x / per, x = abs(fract(vF.x / per) - .5), cb = clamp((.10 - x) / max(w, .001) + .5, 0., 1.); cb = mix(cb, .20, smoothstep(.5, 1.1, w));
        float yl = max(clamp((.12 - vF.y) / fw.y + .5, 0., 1.), max(clamp((.03 - abs(vF.y - 1.55)) / fw.y + .5, 0., 1.) * min(1., .06 / fw.y), clamp((.025 - abs(vF.y - .32)) / fw.y + .5, 0., 1.) * min(1., .05 / fw.y)));
        float dk = clamp((.05 - abs(fract(vF.x / 3.) - .5) * 3.) / fw.x + .5, 0., 1.) * min(1., .1 / fw.x); ka = 1. - (1. - cb) * (1. - yl) * (1. - dk); diffuseColor.rgb = vec3(.60, .60, .585); }
      else if (vK == 2) { ka = 1.; diffuseColor.rgb = vec3(.36, .38, .39) * (.90 + .10 * smoothstep(.012, .03, abs(fract(vF.x / 4.) - .5) * 4.)); }
      else if (vK == 3) { ka = clamp((.06 - abs(fract(vF.x * .5) - .5) * 2.) / fw.x + .5, 0., 1.) * min(1., .12 / fw.x); diffuseColor.rgb = vec3(.32, .34, .35); }
      else if (vK == 4) { // ak-altın süslü parmaklık: çerçeve, iç içe altın halkalar, direkler
        float f = max(fw.x, fw.y), y = vF.y - .24, ux = (fract(vF.x / .46) - .5) * .46, rl = max(clamp((.030 - abs(y - .86)) / f + .5, 0., 1.), clamp((.024 - abs(y - .10)) / f + .5, 0., 1.)) * min(1., .055 / f), h1 = abs(length(vec2(ux, y - .48)) - .27), h2 = abs(length(vec2(abs(ux) - .23, y - .48)) - .27), hl = clamp((.020 - min(h1, h2)) / f + .5, 0., 1.) * min(1., .04 / f), go = clamp((.055 - length(vec2(ux, y - .48))) / f + .5, 0., 1.), dk = clamp((.055 - abs(fract(vF.x / 2.76) - .5) * 2.76) / f + .5, 0., 1.) * min(1., .11 / f);
        ka = max(max(max(rl, hl), max(go, dk)), smoothstep(.06, .30, f) * .42); diffuseColor.rgb = mix(vec3(.80, .80, .78), vec3(.72, .47, .13), clamp(max(hl, go) - max(rl, dk), 0., 1.) + smoothstep(.06, .30, f) * .35); }
      else if (vK == 5) { float f = max(fw.x, fw.y), y = vF.y, bx = abs(fract(vF.x / .15) - .5) * .15, cb = clamp((.011 - bx) / fw.x + .5, 0., 1.) * min(1., .024 / fw.x) * step(.12, y) * step(y, .86), rl = max(max(clamp((.030 - abs(y - 1.08)) / f + .5, 0., 1.), clamp((.018 - abs(y - .86)) / f + .5, 0., 1.)), clamp((.018 - abs(y - .12)) / f + .5, 0., 1.)) * min(1., .045 / f), hx = (fract(vF.x / .30) - .5) * .30, hl = clamp((.012 - abs(length(vec2(hx, y - .97)) - .085)) / f + .5, 0., 1.) * min(1., .03 / f), dk = clamp((.035 - abs(fract(vF.x / 2.4) - .5) * 2.4) / f + .5, 0., 1.) * min(1., .07 / f);
        ka = max(max(max(cb, rl), max(hl, dk)), smoothstep(.05, .2, f) * .42); diffuseColor.rgb = vec3(.70, .71, .71); }
      else if (vK == 6) { // altyn günli germew: 2,1 m tagta, ortasynda gün, iki gapdalynda inçe polatlar
        float f = max(fw.x, fw.y), y = vF.y, ux = (fract(vF.x / 2.1) - .5) * 2.1, ax = abs(ux), r = length(vec2(ux, y - .52)), rl = max(max(clamp((.030 - abs(y - .97)) / f + .5, 0., 1.), clamp((.016 - abs(y - .82)) / f + .5, 0., 1.)), clamp((.024 - abs(y - .20)) / f + .5, 0., 1.)) * min(1., .055 / f), kc = min(min(abs(y - .36), abs(y - .52)), abs(y - .68)), cb = clamp((.013 - kc) / f + .5, 0., 1.) * step(.30, ax) * min(1., .03 / f), dk = clamp((.045 - abs(ax - 1.05)) / f + .5, 0., 1.) * min(1., .09 / f) * step(y, 1.10), kr = clamp((.05 - length(vec2(ax - .66, y - .52))) / f + .5, 0., 1.), an = atan(y - .52, ux), go = clamp((.215 + .045 * step(0., sin(an * 16.)) - r) / f + .5, 0., 1.);
        dk = max(dk, clamp((.055 - length(vec2(ax - 1.05, y - 1.08))) / f + .5, 0., 1.)); ka = max(max(max(rl, cb), max(dk, kr)), max(go, smoothstep(.06, .30, f) * .40)); diffuseColor.rgb = mix(vec3(.74, .75, .74), vec3(.80, .66, .40) * (.72 + .28 * smoothstep(.02, .05, abs(r - .13))), clamp(max(go, kr) - max(rl, dk) * step(.26, r), 0., 1.) + smoothstep(.06, .30, f) * .25); }
      else if (vK == 9) { // ak çarçuwa, ýaşyl gözenek, sary başly sütün (Ýunus Emre köçesi)
        float f = max(fw.x, fw.y), y = vF.y - .62, u = abs(fract(vF.x / 2.4) - .5) * 2.4, e = min(1., .03 / f), dk = clamp((.055 - u) / f + .5, 0., 1.) * min(1., .11 / f), rl = max(clamp((.026 - abs(y - .98)) / f + .5, 0., 1.), clamp((.022 - abs(y - .08)) / f + .5, 0., 1.)) * min(1., .05 / f) * step(y, 1.02), cb = clamp((.012 - abs(fract(vF.x / .4) - .5) * .4) / fw.x + .5, 0., 1.) * min(1., .024 / fw.x) * step(.08, y) * step(y, .98);
        vec2 q = abs(fract(vec2(vF.x + y, vF.x - y) / .46) - .5) * .46; float ys = clamp((.016 - min(q.x, q.y)) / f + .5, 0., 1.) * e * step(.10, y) * step(y, .80), uz = smoothstep(.05, .25, f); ka = max(max(max(dk * step(y, 1.12), rl), max(cb, ys)), uz * .5 * step(y, 1.)); diffuseColor.rgb = mix(mix(vec3(.74, .72, .62), vec3(.03, .30, .10), max(ys * (1. - max(max(dk, rl), cb)), uz * .45)), vec3(.78, .50, .06), step(1.02, y)); }
      else if (vK == 7) { // ak çapraz borulu zabor
        float f = max(fw.x, fw.y), y = vF.y, ux = fract(vF.x / 1.25) * 1.25, dd = mod(floor(vF.x / 1.25), 2.) < .5 ? ux : 1.25 - ux, cp = abs((y - .10) * 1.25 - dd * 1.04) * .615, rl = min(abs(y - 1.14), abs(y - .10)), dk = min(ux, 1.25 - ux);
        ka = max(clamp((.021 - cp) / f + .5, 0., 1.) * min(1., .042 / f), clamp((.030 - min(rl, dk)) / f + .5, 0., 1.) * min(1., .06 / f)); ka = max(ka, smoothstep(.05, .25, f) * .30); diffuseColor.rgb = vec3(.80, .81, .80); }
      else if (vK == 8) { // kara tel zabor
        float f = max(fw.x, fw.y), y = vF.y, dk = abs(fract(vF.x / 2.5) - .5) * 2.5, vb = abs(fract(vF.x / .055) - .5) * .055, hb = abs(fract(y / .2) - .5) * .2; ka = max(clamp((.034 - dk) / fw.x + .5, 0., 1.) * min(1., .068 / fw.x), max(clamp((.0028 - vb) / fw.x + .5, 0., 1.) * min(1., .0056 / fw.x), clamp((.004 - hb) / fw.y + .5, 0., 1.) * min(1., .008 / fw.y))); ka = max(ka, smoothstep(.008, .04, f) * .24); diffuseColor.rgb = vec3(.018, .022, .02); }
      else if (vK == 9) { // gölgelik makası
        float f = max(fw.x, fw.y), y = vF.y, tr = abs(fract(vF.x / .62) - .5) * 2., cp = abs(y - .03 - .36 * tr) * .65; ka = max(clamp((.018 - cp) / f + .5, 0., 1.) * min(1., .036 / f), clamp((.034 - min(abs(y - .03), abs(y - .39))) / f + .5, 0., 1.) * min(1., .068 / f)); ka = max(ka, smoothstep(.04, .2, f) * .42); diffuseColor.rgb = vec3(.80, .81, .80); }
      else { float f = max(fw.x, fw.y), ux = fract(vF.x / 1.2) * 1.2, y = vF.y; float cp = min(abs(ux - .6 - (y - .36) * 1.1), abs(ux - .6 + (y - .36) * 1.1)); vec2 o = vec2(ux - .6, y - .36); float hl = abs(length(o) - .17); float s = max(clamp((.022 - min(cp, hl)) / f + .5, 0., 1.) * min(1., .05 / f), max(clamp((.03 - abs(y - .68)) / f + .5, 0., 1.), clamp((.02 - abs(y - .05)) / f + .5, 0., 1.)) * min(1., .06 / f)); float dk = clamp((.045 - abs(ux - .6 + .6 * sign(.6 - ux))) / f + .5, 0., 1.) * min(1., .09 / f); ka = max(max(s, dk), smoothstep(.12, .35, f) * .34); diffuseColor.rgb = vec3(.80, .81, .80); }
      if (ka < .06) discard; diffuseColor.a = ka; diffuseColor.rgb *= vR.a * vR.a; }` });
  // ufuk: yüklü sektörlerde gizlenir
  M.ufuk = yama({}, { ...d, ad: 'ufuk', fTanim: '#define UZAK', vPar });
  // çıkma balkon ve klima: örneklenmiş küçük geometri
  const orn = 'float ca = cos(i1.w), sa = sin(i1.w); mat3 dn = mat3(ca, 0., -sa, 0., 1., 0., sa, 0., ca);';
  const bk = uz => ({ ad: 'balkon' + (uz ? 'U' : ''), u: { tR: u.tR, gBal: G.gBal }, vPar: 'attribute vec4 i1; attribute vec4 i2; attribute vec4 ao; varying vec4 vL; varying vec3 vB; uniform vec3 gBal;', vNor: orn + ' vec3 objectNormal = normalize(dn * (normal / vec3(i2.x, 1., i2.y)));', vPos: 'vec3 lp = position * vec3(i2.x, 1., i2.y); vec3 transformed = dn * lp + i1.xyz; vL = vec4(lp.x + lp.z, lp.y, i2.w, ao.x); vB = vec3(ao.y * i2.x, ao.z' + (uz ? ' * step(.5, i2.z)' : '') + ', ao.w);' + (uz ? ' if (distance((modelMatrix * vec4(i1.xyz, 1.)).xz, gBal.xy) < gBal.z) transformed.y -= 900.;' : ''), fPar: 'uniform mediump sampler2DArray tR; varying vec4 vL; varying vec3 vB; vec3 bN;', fRenk: `bN = normalize(vN); float bo = 1.;
    if (vB.y > .5) { float P = .165, x = (fract(vB.x / P) - .5) * P, y = (vL.y - .04) / .82, ry = y < .12 || y > .9 ? .052 : mix(.030, .058, smoothstep(.12, .34, y) * (1. - smoothstep(.40, .85, y))), f = fwidth(vB.x); if (f < .05) { if (abs(x) > ry && y > 0. && y < 1.) discard; float k = x / ry; bN = normalize(cross(vec3(0., 1., 0.), bN) * k + bN * sqrt(max(.02, 1. - k * k))); bo = .72 + .28 * sqrt(1. - k * k); } else bo = .70; }
    diffuseColor.rgb = texture(tR, vec3(vL.x / 3.6, -vL.y / 3.6, 0.)).rgb * vL.z * vL.z * vL.w * bo;`, fNor: 'normal = bN;' });
  M.balkon = yama({}, bk(false)); M.balkonU = yama({}, bk(true)); // U: uzaktaki hâli, yakındakileri gizler
  M.klima = yama({}, { ad: 'klima', vPar: 'attribute vec4 i1; varying vec3 vL; varying vec3 vN2;', vNor: orn + ' vec3 objectNormal = dn * normal; vN2 = normal;', vPos: 'vec3 transformed = dn * position + i1.xyz; vL = position;', fPar: 'varying vec3 vL; varying vec3 vN2;', fRenk: 'float iz = vN2.z > .5 ? smoothstep(.24, .22, length(vL.xy - vec2(-.10, .28))) : 0.; float hl = .5 + .5 * sin(length(vL.xy - vec2(-.10, .28)) * 150.); diffuseColor.rgb = mix(vec3(.66, .65, .61), vec3(.12) + .12 * hl, iz);' });
  DM.balkon = new T.ShaderMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, vertexShader: 'attribute vec4 i1; attribute vec4 i2; void main(){ ' + orn + ' gl_Position = projectionMatrix * modelViewMatrix * vec4(dn * (position * vec3(i2.x, 1., i2.y)) + i1.xyz, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' });
  return M.cephe;
};
/* çıkma balkon geometrisi: hafif kavisli önü, döşemesi ve korkuluğu olan birim parça. tur 0 dolu korkuluk, 1 babalı; uzak: önü ve altı olan 12 üçgenlik kutu */
C.balkonGeo = (tur, uzak) => {
  const p = [], n = [], a = [], I = [], v = (x, y, z, nx, ny, nz, o, s = 0, b = 0) => { const l = Math.hypot(nx, ny, nz) || 1; p.push(x, y, z); n.push(nx / l, ny / l, nz / l); a.push(o, s, b, 0); return p.length / 3 - 1; }, q = (A, B, D, E) => I.push(A, B, D, A, D, E);
  const N = uzak ? 2 : 6, K = d => [[-.5 + d, 0], ...Array.from({ length: N + 1 }, (_, k) => { const x = -1 + 2 * k / N; return [x * (.5 - d), .74 + .26 * (1 - x * x) - d * 1.4]; }), [.5 - d, 0]];
  const serit = (d, y0, y1, ic, o0, o1, b) => { const Q = K(d); let s = 0; for (let i = 0; i + 1 < Q.length; i++) { const [x, z] = Q[i], [X, Z] = Q[i + 1], y = ic ? -1 : 1, nx = -(Z - z) * y, nz = (X - x) * y, l = Math.hypot(X - x, (Z - z) * .45), A = v(x, y0, z, nx, 0, nz, o0, s, b), B = v(X, y0, Z, nx, 0, nz, o0, s + l, b), D = v(X, y1, Z, nx, 0, nz, o1, s + l, b), E = v(x, y1, z, nx, 0, nz, o1, s, b); s += l; ic ? q(B, A, E, D) : q(A, B, D, E); } };
  const kapak = (d0, d1, y, o) => { const A = K(d0), B = K(d1); for (let i = 0; i + 1 < A.length; i++) q(...[A[i], A[i + 1], B[i + 1], B[i]].map(([x, z]) => v(x, y, z, 0, 1, 0, o))); };
  const taban = (d, y, ust, o) => { const A = K(d), m = v(0, y, .3, 0, ust ? 1 : -1, 0, o); let on = v(A[0][0], y, A[0][1], 0, ust ? 1 : -1, 0, o); for (let i = 1; i < A.length; i++) { const s = v(A[i][0], y, A[i][1], 0, ust ? 1 : -1, 0, o); ust ? I.push(m, on, s) : I.push(m, s, on); on = s; } };
  if (uzak) { serit(-.01, -.18, .99, false, .8, 1, 1); taban(-.01, -.18, false, .55); }
  else { serit(-.02, -.18, .04, false, .7, .9); taban(-.02, -.18, false, .55); taban(0, .04, true, .6); if (tur) { serit(.02, .04, .87, false, .85, 1, 1); serit(.035, .04, .87, true, .5, .8, 1); serit(-.005, .86, .98, false, .9, 1); serit(.045, .86, .98, true, .8, .9); } else { serit(0, .04, .98, false, .9, 1); serit(.035, .04, .98, true, .5, .8); } kapak(-.012, .05, .99, 1); serit(-.012, .95, .99, false, 1, 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('ao', new T.Float32BufferAttribute(a, 4)); g.setIndex(I); return g;
};
/* yakındaki çıkma balkonlar (ayrıntılı ağ), klimalar ve balkon gölgeleri: tek örnek kümeleri, yer değiştikçe toplanır */
const BR = 46, KLR = 85, yakinM = [1e9, 0];
function balkonKur() {
  const kume = (b, en, mat, sahne) => { const g = new T.InstancedBufferGeometry(); g.index = b.index; for (const q in b.attributes) g.setAttribute(q, b.attributes[q]); const [A, B] = ['i1', 'i2'].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(4 * en), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; sahne.add(m); let n = 0;
    return { sifirla() { n = 0; }, ekle(d, i, ox, oz, iki) { if (n < en) { A.setXYZW(n, d[i] + ox, d[i + 1], d[i + 2] + oz, d[i + 3]); if (iki) B.setXYZW(n, d[i + 4], d[i + 5], d[i + 6], d[i + 7]); n++; } }, bitir() { g.instanceCount = n; m.visible = n > 0; A.needsUpdate = B.needsUpdate = true; } }; };
  const k = new T.BoxGeometry(.82, .56, .30), u = C.balkonGeo(1, true); k.translate(0, .28, .17); C.bg = { uzak: u, y: [0, 1].map(t => kume(C.balkonGeo(t), PC ? 1300 : 260, M.balkon, C.sahne)), k: kume(k, PC ? 2500 : 500, M.klima, C.sahne), g: kume(C.balkonGeo(0, true), 360, DM.balkon, C.golge) };
}
C.balkonYakin = (x, z) => {
  if (Math.hypot(x - yakinM[0], z - yakinM[1]) < 6 || !M.balkon) return; yakinM[0] = x; yakinM[1] = z; if (!C.bg) balkonKur(); const { y, k, g } = C.bg, L = [...y, k, g]; L.forEach(q => q.sifirla()); const br = BR * C.kalite.oy, kr = KLR * C.kalite.oy; G.gBal.value.set(x, z, br);
  for (const s of C.sek.values()) { const X = x - s.ox, Z = z - s.oz; if (X < -kr - 5 || X > kr + 517 || Z < -kr - 5 || Z > kr + 517) continue; const d = s.balkon, e = s.klima;
    for (let i = 0; i < d.length; i += 8) { const m = Math.hypot(d[i] - X, d[i + 2] - Z); if (m < 74) g.ekle(d, i, s.ox, s.oz, true); if (m < br) y[d[i + 6] > 0 ? 1 : 0].ekle(d, i, s.ox, s.oz, true); }
    for (let i = 0; i < e.length; i += 4) if (Math.hypot(e[i] - X, e[i + 2] - Z) < kr) k.ekle(e, i, s.ox, s.oz); }
  L.forEach(q => q.bitir());
};

/* ---- gökyüzü ---- */
C.gokKur = img => {
  const t = G.gGok.value = new T.Texture(img); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new T.ShaderMaterial({ uniforms: { gGok: G.gGok, gGokMx: G.gGokMx, gGunes: G.gGunes, gYer: G.gYer, tersP: { value: new T.Matrix4() }, gGur: G.gGur, gTon: G.gTon }, depthWrite: false,
    vertexShader: 'uniform mat4 tersP; varying vec3 y; void main(){ vec4 p = tersP * vec4(position.xy, 1., 1.); y = p.xyz / p.w; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: TONLA + TOZ + `uniform sampler2D gGok; uniform float gGokMx; uniform vec3 gGunes, gYer; uniform sampler2D gGur; varying vec3 y;
      void main(){ vec3 d = normalize(y); vec2 u = vec2(atan(d.z, d.x) * .15915494 + .5, 1. - acos(clamp(d.y, .002, 1.)) * .63661977);
        vec3 c = toz(texture2D(gGok, u).rgb * gGokMx, d.y); float s = dot(d, gGunes); c += vec3(1., .93, .8) * (smoothstep(.99995, .99998, s) * 60. + pow(max(s, 0.), 1400.) * 5. + pow(max(s, 0.), 90.) * .35);
        c += (texture2D(gGur, gl_FragCoord.xy / 256.).b - .5) * .006; gl_FragColor = vec4(c, 1.);
        gl_FragColor.rgb = tonla(gl_FragColor.rgb);
      }` });
  const o = C.gok = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 900; o.onBeforeRender = (r, s, k) => { const v = k.matrixWorldInverse.clone(); v.setPosition(0, 0, 0); m.uniforms.tersP.value.multiplyMatrices(k.projectionMatrix, v).invert(); }; C.sahne.add(o);
};
/* yansıma küpü: gökyüzü + zemin + ufukta ağaç/bina şeridi; pürüzlülük mip düzeyiyle */
C.ortamKur = () => {
  const n = 256, kt = new T.WebGLCubeRenderTarget(n, { type: T.HalfFloatType, format: T.RGBAFormat, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), r = C.r;
  const m = new T.ShaderMaterial({ uniforms: { gGok: G.gGok, gGokMx: G.gGokMx, gYer: G.gYer, gGunes: G.gGunes, gGur: G.gGur, yz: { value: 0 } }, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: TOZ + `uniform sampler2D gGok; uniform float gGokMx; uniform vec3 gYer, gGunes; uniform sampler2D gGur; uniform int yz; varying vec2 u;
      void main(){ float s = u.x, t = u.y; vec3 d = normalize(yz == 0 ? vec3(1., -t, -s) : yz == 1 ? vec3(-1., -t, s) : yz == 2 ? vec3(s, 1., t) : yz == 3 ? vec3(s, -1., -t) : yz == 4 ? vec3(s, -t, 1.) : vec3(-s, -t, -1.)); float az = atan(d.z, d.x) * .15915494 + .5; vec3 c = toz(textureLod(gGok, vec2(az, 1. - acos(clamp(d.y, .002, 1.)) * .63661977), 0.).rgb * gGokMx, d.y);
        float g = dot(d, gGunes); c += vec3(1., .93, .8) * (smoothstep(.9975, .9995, g) * 14. + pow(max(g, 0.), 90.) * .35);
        float ag = .030 + .05 * textureLod(gGur, vec2(az * 2., .3), 0.).r, bk = floor(az * 46.) / 46., bi = step(.52, textureLod(gGur, vec2(bk, .7), 0.).r) * (.07 + .12 * textureLod(gGur, vec2(bk, .1), 0.).g);
        vec3 bn = vec3(1.15, 1.08, .98) * (.55 + .45 * step(.45, fract(d.y * 70.))) * .8 * (.75 + .5 * fract(bk * 17.3)); c = mix(bn, c, smoothstep(bi - .004, bi + .004, d.y)); c = mix(vec3(.05, .07, .035) * 1.7, c, smoothstep(ag - .01, ag + .01, d.y));
        c = mix(mix(gYer * .75, vec3(.16, .16, .17), smoothstep(-.05, -.35, d.y)), c, smoothstep(-.01, .005, d.y)); gl_FragColor = vec4(c, 1.); }` });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const o = new T.Mesh(g, m), s = new T.Scene(); o.frustumCulled = false; s.add(o);
  for (let i = 0; i < 6; i++) { m.uniforms.yz.value = i; m.uniformsNeedUpdate = true; kt.texture.generateMipmaps = i === 5; r.setRenderTarget(kt, i); r.render(s, C.kam); } r.setRenderTarget(null); G.gKup.value = kt.texture; m.dispose(); g.dispose();
};

/* ---- uzak zemin, dağlar, ufuk ---- */
/* hücreli ağ: tek çizim çağrısında yalnız görünen dizin aralıkları gider (çoklu çizim uzantısı; yoksa three aynı aralıkları sırayla çizer) */
const HC = new Set();
function hucreli(m, hc, uz) { // uz: parça başına en çok uzaklık (m)
  const n = hc.length / 7; Object.assign(m, { isBatchedMesh: true, _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0, _multiDrawInstances: null, _colorsTexture: null, colorTexture: null, _matricesTexture: null, _indirectTexture: null, hc, hu: uz, frustumCulled: false }); return m;
}
const _dz = new Float64Array(24), _pm = new T.Matrix4();
function duzlemler(kam) { // görüş hacminin altı düzlemi
  const e = _pm.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse).elements; let q = 0;
  for (const [r, g] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const x = e[3] + g * e[r], y = e[7] + g * e[4 + r], z = e[11] + g * e[8 + r], w = e[15] + g * e[12 + r], l = Math.hypot(x, y, z); _dz[q++] = x / l; _dz[q++] = y / l; _dz[q++] = z / l; _dz[q++] = w / l; }
}
function sec(m, kx, kz) { // görünen hücreleri birleşik aralıklara yaz; m.lod varsa yalnız uzaklığa uyan parça
  if (m.gizli) { m.visible = false; m.toplam = 0; return; }
  let pr = -1; if (m.lod) { pr = m.lod.golge; if (kx !== undefined) { const d = Math.hypot(kx - m.position.x - m.lod.x, kz - m.position.z - m.lod.z) - m.lod.r, U = m.lod.uz; pr = 0; for (let i = 0; i < U.length; i++) if (d > U[i] * C.kalite.oy) pr = i + 1; } pr = m.lod.p[pr]; }
  const yk = m.sekt && G.gYuklu.value.image.data, h = m.hc, X = m.position.x, Y = m.position.y, Z = m.position.z, B = m._multiDrawStarts, S = m._multiDrawCounts, by = m.geometry.index.array.BYTES_PER_ELEMENT; let n = 0, son = -1;
  dis: for (let i = 0; i < h.length; i += 7) {
    if (yk && yk[m.sekt[i / 7]]) continue; // sektör yüklü: uzak hâli gereksiz
    const x = h[i + 2] + X, y = h[i + 3] + Y, z = h[i + 4] + Z, r = h[i + 5]; if (pr >= 0) { if (h[i + 6] !== pr) continue; } else if (kx !== undefined) { const u = m.hu[h[i + 6]] * C.kalite.oy + r, a = x - kx, b = z - kz; if (a * a + b * b > u * u) continue; }
    for (let q = 0; q < 24; q += 4) if (_dz[q] * x + _dz[q + 1] * y + _dz[q + 2] * z + _dz[q + 3] < -r) continue dis;
    if (son === h[i]) S[n - 1] += h[i + 1]; else { B[n] = h[i] * by; S[n++] = h[i + 1]; } son = h[i] + h[i + 1];
  }
  let t = 0; for (let i = 0; i < n; i++) t += S[i]; m.toplam = t; m._multiDrawCount = n; m.visible = n > 0;
}
C.hucreli = hucreli; C.HC = HC;
/* bütün gölgelendiriciler ve dokular sürüşten önce hazır olsun: ilk görünüşte takılma olmasın */
C.hazirla = async ek => { // ek: sahneye sonradan girecek malzemeler
  const r = C.r, S = new T.Group(), D = new Set(), ara = () => new Promise(o => setTimeout(o, 40)), P = []; for (const m of ek) S.add(new T.Mesh(new T.PlaneGeometry(1, 1), m));
  for (const [s, h] of [[C.sahne, null], [S, null], [C.golge, GOL.y.arka], [C.golgeU, GOL.u.arka]]) { r.setRenderTarget(h); P.push(r.compileAsync(s, C.kam, s === S ? C.sahne : s)); r.setRenderTarget(null); await ara(); }
  await Promise.all(P); C.sahne.traverse(o => { if (o.isMesh && o.material.map) D.add(o.material.map); }); for (const t of D) { r.initTexture(t); await ara(); }
};
C.kirp = kam => { duzlemler(kam); const k = kam.position; for (const m of HC) sec(m, k.x, k.z); };

/* uzak zemin: arazi ızgarasından, hatası eşikten küçük en seyrek üçgen ağı (sağ açılı ikili ağaç) */
function seyrek(H, n, esik) { // n = 2^k + 1
  const t = n - 1, nT = t * t * 2 - 2, nP = nT - t * t, E = new Float32Array(n * n), K = new Uint16Array(nT * 4), no = new Int32Array(n * n).fill(-1), V = [], I = [];
  for (let i = 0; i < nT; i++) { let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = t; else ax = ay = cy = t; while ((id >>= 1) > 1) { const mx = ax + bx >> 1, my = ay + by >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; } K[4 * i] = ax; K[4 * i + 1] = ay; K[4 * i + 2] = bx; K[4 * i + 3] = by; }
  for (let i = nT - 1; i >= 0; i--) { const ax = K[4 * i], ay = K[4 * i + 1], bx = K[4 * i + 2], by = K[4 * i + 3], mx = ax + bx >> 1, my = ay + by >> 1, cx = mx + my - ay, cy = my + ax - mx, m = my * n + mx; let e = Math.max(E[m], Math.abs((H(ax, ay) + H(bx, by)) / 2 - H(mx, my))); if (i < nP) e = Math.max(e, E[(ay + cy >> 1) * n + (ax + cx >> 1)], E[(by + cy >> 1) * n + (bx + cx >> 1)]); E[m] = e; }
  const kose = (x, y) => { const k = y * n + x; if (no[k] < 0) { no[k] = V.length / 2; V.push(x, y); } return no[k]; }, bol = (ax, ay, bx, by, cx, cy) => { const mx = ax + bx >> 1, my = ay + by >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * n + mx] > esik) { bol(cx, cy, ax, ay, mx, my); bol(bx, by, cx, cy, mx, my); } else I.push(kose(ax, ay), kose(cx, cy), kose(bx, by)); };
  bol(0, 0, t, t, t, 0); bol(t, t, 0, 0, 0, t); return [V, I];
}
const tekAg = (g, mat, sira, adim, n, x0, z0, yer) => { const P = S.hucrele({ p: g.attributes.position.array, i: g.index.array }, x0, z0, adim, n, [1e9], yer); g.setIndex(new T.BufferAttribute(P.i, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), 1e6); const m = hucreli(new T.Mesh(g, mat), P.hc, [1e9]); m.matrixAutoUpdate = false; m.renderOrder = sira; HC.add(m); C.sahne.add(m); return m; };
C.uzakZemin = img => {
  const A = S.AR, [V, L] = seyrek((x, y) => A.h[Math.min(y, A.nz - 1) * A.nx + Math.min(x, A.nx - 1)], 257, 1.1), n = V.length / 2, p = new Float32Array(3 * n), N = new Float32Array(3 * n), u = new Float32Array(2 * n), e = [0, 0], I = [];
  for (let k = 0; k < n; k++) { const i = Math.min(V[2 * k], A.nx - 1), j = Math.min(V[2 * k + 1], A.nz - 1), x = A.x0 + i * 64, z = A.z0 + j * 64; p[3 * k] = x; p[3 * k + 1] = A.h[j * A.nx + i] - .4; p[3 * k + 2] = z; S.egim(x, z, e); const l = Math.hypot(e[0], 1, e[1]); N[3 * k] = -e[0] / l; N[3 * k + 1] = 1 / l; N[3 * k + 2] = -e[1] / l; u[2 * k] = (x - C.X0) / (C.NX * 512); u[2 * k + 1] = 1 - (z - C.Z0) / (C.NZ * 512); }
  for (let k = 0; k < L.length; k += 3) { const [a, b, c] = [L[k], L[k + 1], L[k + 2]], alan = (p[3 * b] - p[3 * a]) * (p[3 * c + 2] - p[3 * a + 2]) - (p[3 * c] - p[3 * a]) * (p[3 * b + 2] - p[3 * a + 2]); if (alan < 0) I.push(a, b, c); else if (alan > 0) I.push(a, c, b); } // ızgara dışında kalan sıfır alanlılar atılır
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(I), 1));
  const t = C.duzDoku(img, true); t.anisotropy = 8; const m = yama({ map: t }, { ad: 'uzakz', fPar: 'uniform sampler2D gYuklu; uniform vec4 gAlan;', fRenk: `if (texture2D(gYuklu, (vDunya.xz - gAlan.xy) * gAlan.zw / 512.).r > .5) discard; vec2 kn = min(vMapUv, 1. - vMapUv); vec3 dc = vec3(.39,.315,.225) * (.8 + .4 * texture2D(gGur, vDunya.xz / 900.).r); diffuseColor.rgb = mix(dc, texture2D(map, vMapUv).rgb, smoothstep(0., .004, min(kn.x, kn.y)));` });
  return C.uz = tekAg(g, m, 5, 2304, 7, A.x0, A.z0);
};
C.dagKur = (d, img) => { // kutupsal ızgaranın seyreltilmiş hâli: köşe = ızgara sırası + yükseklik
  const r = S.Okur(S.coz(d)), W = d.NA + 1, n = r.u(), p = new Float32Array(n * 3), u = new Float32Array(n * 2), [x0, x1, z0, z1] = d.kutu, K = []; let q = 0; for (let v = 0; v < n; v++) K.push(q += r.u());
  for (let v = 0, y = 0; v < n; v++) { const i = K[v] % W, k = K[v] / W | 0, a = i / d.NA * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), b = Math.min(Math.abs(c > 0 ? x1 / Math.max(c, 1e-9) : x0 / Math.min(c, -1e-9)), Math.abs(s > 0 ? z1 / Math.max(s, 1e-9) : z0 / Math.min(s, -1e-9))), R = b * Math.pow(d.RM / b, k / d.NR); y += r.s(); p[3 * v] = R * c; p[3 * v + 1] = y - (k ? 0 : 12); p[3 * v + 2] = R * s; u[2 * v] = i / d.NA; u[2 * v + 1] = 1 - k / d.NR; }
  const m3 = r.u(), I = new Uint16Array(3 * m3); for (let k = 0, a = 0; k < m3; k++) { a += r.u(); const b = a + r.s(); I[3 * k] = a; I[3 * k + 1] = b; I[3 * k + 2] = b + r.s(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(3 * n).fill(1), 3)); g.setIndex(new T.BufferAttribute(I, 1));
  const t = C.duzDoku(img, true); t.wrapS = T.RepeatWrapping; t.anisotropy = 8;
  const m = yama({ map: t }, { ad: 'dag', duz: true, u: { mx: { value: d.mx } }, fPar: 'uniform float mx;', fRenk: 'diffuseColor.rgb = texture2D(map, vMapUv).rgb * mx;' });
  return C.dag = tekAg(g, m, 6, 11500, 8, -46000, -46000);
};
C.ufukCiz = q => {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(q.p, 3)); g.setAttribute('f', new T.BufferAttribute(q.f, 4)); g.setAttribute('a', new T.BufferAttribute(q.a, 4, true)); g.setAttribute('c', new T.BufferAttribute(q.c, 4, true)); g.setIndex(new T.BufferAttribute(q.i, 1));
  const o = C.ufuk = tekAg(g, M.ufuk, 4, 512, 28, 0, 0, k => { const v = 2 * q.i[3 * k]; return q.s[v + 1] * 28 + q.s[v]; }), J = g.index.array; o.sekt = Uint32Array.from({ length: o.hc.length / 7 }, (_, c) => { const v = 2 * J[o.hc[7 * c]]; return 4 * (q.s[v + 1] * C.NX + q.s[v]); }); o.position.set(C.X0, 0, C.Z0); o.updateMatrix(); return o;
};

/* ---- sektörler ---- */
C.X0 = -4608; C.Z0 = -10496; C.NX = 22; C.NZ = 27;
C.sek = new Map(); // 'ix,iz' -> {o, ag:[mesh], golge:[mesh], durum}
const agYap = (P, ad, mat, ox, oz, kr) => { const g = new T.BufferGeometry(); for (const [k, a, n, nr] of ad) g.setAttribute(k, new T.BufferAttribute(a, n, nr)); g.setIndex(new T.BufferAttribute(P.i, 1)); g.boundingSphere = kr; const m = new T.Mesh(g, mat); m.position.set(ox, 0, oz); m.updateMatrix(); m.matrixAutoUpdate = false; return m; };
C.sektorEkle = o => {
  let y0 = 1e9, y1 = -1e9; const zp = o.zemin.p; for (let i = 1; i < zp.length; i += 3) { if (zp[i] < y0) y0 = zp[i]; if (zp[i] > y1) y1 = zp[i]; } const bp = o.bina.p; for (let i = 1; i < bp.length; i += 3) if (bp[i] > y1) y1 = bp[i];
  const kr = new T.Sphere(new T.Vector3(256, (y0 + y1 + 12) / 2, 256), Math.hypot(256, 256, (y1 + 12 - y0) / 2) + 20), k = o.ix + ',' + o.iz, s = { ix: o.ix, iz: o.iz, ox: o.ox, oz: o.oz, ag: [], golge: [], maske: o.maske, duvar: o.duvar, agac: o.agac, lamba: o.lamba, nokta: o.nokta, park: o.park, tabela: o.tabela, balkon: o.balkon, klima: o.klima, katT: o.katT, katD: o.katD, kr, cx: o.ox + 256, cz: o.oz + 256 };
  const ekle = (P, ad, mat, uz) => { const m = hucreli(agYap(P, ad, mat, o.ox, o.oz, kr), P.hc, uz); HC.add(m); s.ag.push(m); return m; }, cephe = P => [['position', P.p, 3], ['f', P.f, 4], ['a', P.a, 4, true], ['c', P.c, 4, true]];
  ekle(o.zemin, [['position', o.zemin.p, 3], ['a', o.zemin.a, 4, true]], M.zemin, [1e9, 95]).renderOrder = 2; // bordürler yakında
  if (o.cizgi.i.length) ekle(o.cizgi, [['position', o.cizgi.p, 3], ['b', o.cizgi.b, 4, true], ['s', o.cizgi.s, 1]], M.cizgi, [420]).renderOrder = 1;
  if (o.bina.i.length) { const b = ekle(o.bina, cephe(o.bina), M.cephe, [1e9, 125]), sg = s.gg = new T.BufferGeometry(); sg.setAttribute('position', b.geometry.attributes.position); sg.setIndex(b.geometry.index); sg.boundingSphere = kr; const t = o.bina.hc.filter((v, i, a) => a[(i / 7 | 0) * 7 + 6] === 0); /* gölge: söve ve silmeler olmadan */ for (const g of [C.golge, C.golgeU]) { const d = hucreli(new T.Mesh(sg, DM.duz), t, [1e9]); d.position.copy(b.position); d.updateMatrix(); d.matrixAutoUpdate = false; s.golge.push([g, d]); } }
  if (o.parmak.i.length) ekle(o.parmak, cephe(o.parmak), M.parmak, [260]);
  if (o.balkon.length) { // uzak balkonlar; yakındakiler C.balkonYakin'de ayrıntılı
    if (!C.bg) balkonKur(); const g = new T.InstancedBufferGeometry(), b = C.bg.uzak; g.index = b.index; for (const q in b.attributes) g.setAttribute(q, b.attributes[q]); const i = new T.InstancedInterleavedBuffer(o.balkon, 8); g.setAttribute('i1', new T.InterleavedBufferAttribute(i, 4, 0)); g.setAttribute('i2', new T.InterleavedBufferAttribute(i, 4, 4)); g.instanceCount = o.balkon.length / 8; g.boundingSphere = kr; const m = s.balk = new T.Mesh(g, M.balkonU); m.position.set(o.ox, 0, o.oz); m.updateMatrix(); m.matrixAutoUpdate = false; s.ag.push(m);
  }
  if (C.tabelaKur) C.tabelaKur(s);
  if (C.agacEkle) C.agacEkle(s);
  for (const m of s.ag) C.sahne.add(m); for (const [g, d] of s.golge) g.add(d); yakinM[0] = 1e9;
  C.sek.set(k, s); yukluYaz(o.ix, o.iz, 255); C.uzakGolgeBoz(); C.yakinGolgeBoz(); return s;
};
C.sektorSil = k => { const s = C.sek.get(k); if (!s) return; for (const m of s.ag) { HC.delete(m); C.sahne.remove(m); m.geometry.dispose(); } if (s.gg) s.gg.dispose(); for (const [g, d] of s.golge) { g.remove(d); if (d.userData.sil) d.geometry.dispose(); } if (C.tabelaSil) C.tabelaSil(s); C.sek.delete(k); yukluYaz(s.ix, s.iz, 0); };
{ const t = G.gYuklu.value = new T.DataTexture(new Uint8Array(C.NX * C.NZ * 4), C.NX, C.NZ); t.magFilter = t.minFilter = T.NearestFilter; t.needsUpdate = true; G.gAlan.value.set(C.X0, C.Z0, 1 / C.NX, 1 / C.NZ); }
function yukluYaz(i, j, v) { const t = G.gYuklu.value; t.image.data[4 * (j * C.NX + i)] = v; t.needsUpdate = true; }
/* sektör ayrıntısı: uzaktakilerde tabela ve balkon çizilmez */
C.ayrinti = (x, z) => { for (const s of C.sek.values()) { const d = s.uz = Math.hypot(Math.max(0, Math.abs(x - s.cx) - 256), Math.max(0, Math.abs(z - s.cz) - 256)); if (s.balk) s.balk.visible = d < 420 * C.kalite.oy; if (s.tab) s.tab.visible = d < 260 * C.kalite.oy; if (s.kartY) s.kartY.visible = d < 150; } };

/* ---- ağaçlar: yakında gerçek ağ, uzakta 8 yönlü resim ---- */
C.model = p => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p.v, 3)); g.setAttribute('normal', new T.BufferAttribute(p.n, 3, true)); if (p.uv) g.setAttribute('uv', new T.BufferAttribute(p.uv, 2)); if (p.c) g.setAttribute('c', new T.BufferAttribute(p.c, 4, true)); g.setIndex(new T.BufferAttribute(p.i, 1)); return g; };
C.AY = 26; const YAG = PC ? 700 : 160;   // bu uzaklıktan yakın ağaçlar gerçek ağ; tür başına en çok YAG
C.agacKur = (parca, img) => {
  const tex = C.duzDoku(img, true); tex.flipY = false; tex.anisotropy = 4; const n = parca.length, KOL = 8, PX = PC ? 256 : 128, W = KOL * PX, HH = n * PX;
  const geo = parca.map(C.model), olcu = geo.map(g => { g.computeBoundingBox(); const b = g.boundingBox; return [Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * 1.02, b.max.y, Math.min(0, b.min.y)]; });
  // resimleri çalışma anında pişir: renk ve normal
  const rt = () => { const r = new T.WebGLRenderTarget(W, HH, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, type: T.UnsignedByteType, colorSpace: T.NoColorSpace }); return r; };
  const R1 = rt(), R2 = rt(), vs = 'attribute vec4 c; varying vec2 u; varying vec3 n; varying float ao; void main(){ u = uv; n = normalize(mat3(modelViewMatrix)*normal); ao = c.r; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const m1 = new T.ShaderMaterial({ uniforms: { t: { value: tex } }, side: T.DoubleSide, vertexShader: vs, fragmentShader: 'uniform sampler2D t; varying vec2 u; varying float ao; varying vec3 n; void main(){ vec4 k = texture2D(t,u); if (k.a<.4) discard; gl_FragColor = vec4(sqrt(k.rgb*ao), 1.); }' });
  const m2 = new T.ShaderMaterial({ uniforms: { t: { value: tex } }, side: T.DoubleSide, vertexShader: vs, fragmentShader: 'uniform sampler2D t; varying vec2 u; varying float ao; varying vec3 n; void main(){ if (texture2D(t,u).a<.4) discard; gl_FragColor = vec4(normalize(n)*.5+.5, 1.); }' });
  const sc = new T.Scene(), k = new T.OrthographicCamera(-1, 1, 1, 0, .1, 60), r = C.r, cc = new T.Color(); r.getClearColor(cc); const ca = r.getClearAlpha(); r.autoClear = false;
  for (const [R, mt] of [[R1, m1], [R2, m2]]) {
    r.setRenderTarget(R); r.setClearColor(0, 0); r.clear();
    geo.forEach((g, i) => { const m = new T.Mesh(g, mt); sc.add(m); const [w, h, y0] = olcu[i]; k.left = -w; k.right = w; k.top = h; k.bottom = y0; k.updateProjectionMatrix(); for (let j = 0; j < KOL; j++) { const a = j / KOL * Math.PI * 2; k.position.set(Math.sin(a) * 20, 0, Math.cos(a) * 20); k.lookAt(0, 0, 0); k.updateMatrixWorld(); R.viewport.set(j * PX + 1, i * PX + 1, PX - 2, PX - 2); r.setRenderTarget(R); r.render(sc, k); } sc.remove(m); });
  }
  r.setRenderTarget(null); r.setClearColor(cc, ca); r.autoClear = true;
  G.gMerkez = { value: new T.Vector3(1e9, 0, 0) };
  const u = { tI: { value: R1.texture }, tI2: { value: R2.texture }, OL: { value: olcu.map(o => new T.Vector3(...o)) }, gMerkez: G.gMerkez, AY: C.AYu = { value: C.AY } };
  const donus = 'float aci = fract(sin(dot(inst.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853; int tr = int(floor(inst.w / 10.)); float ol = inst.w - 10. * float(tr), hek = step(4., ol); ol -= 5. * hek;';
  const kartV = `${donus} vec3 kok = (modelMatrix * vec4(inst.xyz, 1.)).xyz; vec3 L = OL[tr]; vec3 sg = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec3 on = vec3(-sg.z, 0., sg.x);
    vec3 bak = isOrtho ? on : normalize(vec3(cameraPosition.x - kok.x, 0., cameraPosition.z - kok.z)); if (!isOrtho) { sg = vec3(bak.z, 0., -bak.x); }
    float gz = atan(bak.x, bak.z) - aci; float kl = mod(floor(gz / 6.2831853 * 8. + .5), 8.); float gen = mix(.88, 1.16, fract(aci * 3.7));
    vec3 transformed = inst.xyz + (sg * position.x * L.x * gen + vec3(0., mix(L.z, L.y, position.y), 0.)) * ol; if (distance(kok.xz, gMerkez.xz) < AY) transformed.y -= 500.;
    vIU = vec2((kl + .01 + (position.x * .5 + .5) * .98) / 8., (float(tr) + .01 + position.y * .98) / ${n}.);`;
  M.kart = yama({ side: T.DoubleSide, alphaToCoverage: true }, {
    ad: 'kart', u, her: true, kay: 'gGunes * (L.x * ol * 1.15)', vPar: `attribute vec4 inst; uniform vec3 OL[${n}]; uniform vec3 gMerkez; uniform float AY; varying highp vec2 vIU; flat varying mediump vec3 vSg; flat varying mediump vec3 vOn; flat varying mediump vec4 vTon; varying mediump float vHek; const bool isOrtho = false;`, vNor: 'vec3 objectNormal = vec3(0.,1.,0.);', vPos: kartV + ' vHek = hek > .5 ? transformed.y - inst.y : 9.; vSg = sg; vOn = bak; float gc = max(dot(normalize(kok - cameraPosition), gGunes), 0.); vTon = vec4(mix(vec3(.60, .56, .66), vec3(.88, .74, .80), fract(aci * 9.1)), gc * gc * .55 + .06);',
    fPar: 'uniform mediump sampler2D tI; uniform mediump sampler2D tI2; varying highp vec2 vIU; flat varying mediump vec3 vSg; flat varying mediump vec3 vOn; flat varying mediump vec4 vTon; varying mediump float vHek;',
    fRenk: `mediump vec4 k = texture2D(tI, vIU); vec2 pd = fwidth(vIU * vec2(${W}., ${HH}.)); float ek = 1. + .35 * max(0., log2(max(pd.x, pd.y))), ka = k.a * ek; ka = clamp((ka - .42) / max(fwidth(ka), .15) + .5, 0., 1.); if (ka < .1) discard; diffuseColor.a = ka;
      mediump vec3 kr = k.rgb / max(k.a, .01); diffuseColor.rgb = vHek < 1.2 ? vec3(.62, .61, .57) : kr * kr * vTon.rgb;`,
    fNor: 'mediump vec4 k2 = texture2D(tI2, vIU); mediump vec3 nn = k2.rgb / max(k2.a, .01) * 2. - 1.; normal = normalize(vSg * nn.x + vec3(0., nn.y, 0.) + vOn * nn.z + gGunes * .5); ort = ortam(normal);',
    fSon: 'outgoingLight += diffuseColor.rgb * gEp * mix(.2, vTon.a, gGolge);'
  });
  const kartGolge = mk => new T.ShaderMaterial({ uniforms: { ...u, gMerkez: mk }, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, vertexShader: `attribute vec4 inst; uniform vec3 OL[${n}]; uniform vec3 gMerkez; uniform float AY; varying vec2 vIU; const bool isOrtho = true; void main(){ ${kartV} gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.); }`, fragmentShader: 'uniform sampler2D tI; varying vec2 vIU; void main(){ if (textureLod(tI, vIU, 0.).a < .4) discard; gl_FragColor = vec4(1.); }' });
  DM.kart = kartGolge({ value: new T.Vector3(1e9, 0, 0) }); DM.kartY = kartGolge(G.gMerkez); // yakın haritada, gerçek ağ olan ağaçlar atlanır
  C.kartGeo = new T.BufferGeometry(); C.kartGeo.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); C.kartGeo.setIndex([0, 1, 2, 0, 2, 3]);
  // yakın ağaç ağları
  const govV = `${donus} float ca = cos(aci), sa = sin(aci); mat3 dn = mat3(ca, 0., -sa, 0., 1., 0., sa, 0., ca); float gen = mix(.88, 1.16, fract(aci * 3.7));`;
  M.agac = yama({ side: T.DoubleSide, alphaToCoverage: true }, {
    ad: 'agac', her: true, kay: 'gGunes * .3', u: { tA: { value: tex } }, vPar: 'attribute vec4 inst; attribute vec4 c; varying highp vec2 vAU; varying mediump vec2 vAo; flat varying mediump vec3 vTon; varying mediump vec2 vHek;', vNor: govV + ' vec3 objectNormal = normalize(normalize(dn * normal) + gGunes * .5 * c.a);',
    vPos: 'vec3 pp = position; float sl = sin(gZaman * 1.3 + inst.x * .21 + position.y * .6) * .012 + sin(gZaman * 3.1 + position.x * 2.3 + inst.z) * .006; pp.xz += sl * position.y * c.a; vec3 transformed = dn * (pp * vec3(gen, 1., gen)) * ol + inst.xyz; vAU = uv; vAo = vec2(c.r, c.a); vTon = mix(vec3(.60, .56, .66), vec3(.88, .74, .80), fract(aci * 9.1)); { float gc = max(dot(normalize(transformed - cameraPosition), gGunes), 0.); vHek = vec2(hek > .5 ? position.y * ol : 9., gc * gc * .55 + .06); }',
    fPar: 'uniform mediump sampler2D tA; varying highp vec2 vAU; varying mediump vec2 vAo; flat varying mediump vec3 vTon; varying mediump vec2 vHek;',
    fRenk: 'mediump vec4 k = texture2D(tA, vAU); vec2 pd = fwidth(vAU * 1024.); float ka = k.a * (1. + .3 * max(0., log2(max(pd.x, pd.y)))); ka = clamp((ka - .45) / max(fwidth(ka), .1) + .5, 0., 1.); if (ka < .1) discard; diffuseColor.a = ka; diffuseColor.rgb = k.rgb * vAo.x * vTon; if (vHek.x < 1.2 && vAo.y < .25) diffuseColor.rgb = vec3(.66, .65, .61) * vAo.x * (.72 + 1.1 * dot(k.rgb, vec3(.33)));',
    fNor: ' ',
    fSon: 'outgoingLight += diffuseColor.rgb * gEp * (mix(.2, vHek.y, gGolge) * vAo.y);'
  });
  DM.agac = new T.ShaderMaterial({ uniforms: { tA: { value: tex }, gZaman: G.gZaman }, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3, vertexShader: `attribute vec4 inst; varying vec2 vAU; void main(){ ${govV} vec3 p = dn * (position * vec3(gen, 1., gen)) * ol + inst.xyz; vAU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, fragmentShader: 'uniform sampler2D tA; varying vec2 vAU; void main(){ if (texture2D(tA, vAU).a < .45) discard; gl_FragColor = vec4(1.); }' });
  C.yakinAgac = geo.map(g => { const q = new T.InstancedBufferGeometry(); q.index = g.index; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); const a = new T.InstancedBufferAttribute(new Float32Array(4 * YAG), 4); a.setUsage(T.DynamicDrawUsage); q.setAttribute('inst', a); q.instanceCount = 0; const m = new T.Mesh(q, M.agac), d = new T.Mesh(q, DM.agac); m.frustumCulled = d.frustumCulled = false; m.matrixAutoUpdate = d.matrixAutoUpdate = false; C.sahne.add(m); C.golge.add(d); return { q, a }; });
  C.agacEkle = agacEkle; for (const s of C.sek.values()) { agacEkle(s, true); } return R1;
};
function agacEkle(s, sonra) {
  if (!s.agac.length || s.kart) return; const q = new T.InstancedBufferGeometry(); q.index = C.kartGeo.index; q.setAttribute('position', C.kartGeo.attributes.position); q.setAttribute('inst', new T.InstancedBufferAttribute(s.agac, 4)); q.instanceCount = s.agac.length / 4; q.boundingSphere = s.kr;
  const yap = mt => { const m = new T.Mesh(q, mt); m.position.set(s.ox, 0, s.oz); m.updateMatrix(); m.matrixAutoUpdate = false; return m; };
  s.kart = yap(M.kart); s.kart.renderOrder = 3; s.ag.push(s.kart); const d = yap(DM.kart), dy = s.kartY = yap(DM.kartY); s.golge.push([C.golgeU, d], [C.golge, dy]); if (sonra) { C.sahne.add(s.kart); C.golgeU.add(d); C.golge.add(dy); }
}
C.agacYakin = (x, z) => {                // yakındaki ağaçları gerçek ağ listesine topla
  if (!C.yakinAgac) return; const n = C.yakinAgac.map(() => 0), R = C.AYu.value = C.AY * C.kalite.oy; C.engelAgac = [];
  for (const s of C.sek.values()) { if (Math.abs(x - s.cx) > 256 + R || Math.abs(z - s.cz) > 256 + R) continue; const a = s.agac, lx = x - s.ox, lz = z - s.oz; for (let i = 0; i < a.length; i += 4) { const dx = a[i] - lx, dz = a[i + 2] - lz; if (dx * dx + dz * dz > R * R) continue; const t = Math.floor(a[i + 3] / 10), k = C.yakinAgac[t]; if (t !== 4 && t !== 7) C.engelAgac.push(s.ox + a[i], s.oz + a[i + 2]); if (n[t] < YAG) { k.a.array.set([s.ox + a[i], a[i + 1], s.oz + a[i + 2], a[i + 3]], 4 * n[t]++); } } }
  C.yakinAgac.forEach((k, t) => { k.q.instanceCount = n[t]; k.a.needsUpdate = true; }); G.gMerkez.value.set(x, 0, z);
};
})();
