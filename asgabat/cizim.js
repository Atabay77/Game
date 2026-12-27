/* Aşgabat sürüjisi – çizim: ışık, gölge, zemin, cepheler, gökyüzü, dağlar, sektör akışı. */
(function () {
'use strict';
const T = THREE, S = SEHIR, KOK = 'asgabat/';
const C = window.CIZIM = { kalite: { golge: 2048, yaricap: 1050, dpr: 1.5 } };

/* ---- ortak uniform'lar ---- */
const G = C.G = {
  gYakin: { value: null }, gUzak: { value: null }, gYM: { value: new T.Matrix4() }, gUM: { value: new T.Matrix4() },
  gGunes: { value: new T.Vector3(0, 1, 0) }, gE: { value: new T.Vector3(1, 1, 1) }, gGok: { value: null }, gGokMx: { value: 1 }, gUfuk: { value: null }, gYer: { value: new T.Vector3(.4, .35, .3) },
  gPus: { value: 1 / 15000 }, gZaman: { value: 0 }, gGur: { value: null }, gYuklu: { value: null }, gAlan: { value: new T.Vector4() }
};
/* ---- three.js parçalarına gölge ve pus ekle ---- */
const SC = T.ShaderChunk;
SC.tonemapping_pars_fragment = SC.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );', 'color = agxDefaultContrastApprox( color ); color = pow(max(color, vec3(0.)), vec3(1.16)); { float l_ = dot(color, vec3(.2126, .7152, .0722)); color = max(vec3(0.), l_ + (color - l_) * 1.16); }'); // biraz daha canlı ve karşıt
SC.fog_pars_vertex = 'varying vec3 vDunya;';
SC.fog_vertex = `
#ifdef USE_INSTANCING
  vDunya = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
#else
  vDunya = (modelMatrix * vec4(transformed, 1.)).xyz;
#endif`;
const ORTAK = `
#ifndef GOLGE_KAY
#define GOLGE_KAY vec3(0.)
#endif
varying vec3 vDunya;
uniform highp sampler2DShadow gYakin; uniform highp sampler2DShadow gUzak; uniform mat4 gYM; uniform mat4 gUM;
uniform sampler2D gGok; uniform float gGokMx; uniform sampler2D gUfuk; uniform vec3 gYer; uniform vec3 gGunes; uniform vec3 gE; uniform float gPus; uniform float gZaman; uniform sampler2D gGur;
float golgeOrnek(highp sampler2DShadow s, vec3 c, vec3 x, vec3 y, float t) { // x, y: ekran pikselinin haritadaki izi; pikselden ince gölgeler kesik görünmesin
  float r = texture(s, c - x * .38 - y * .13 + vec3(-.94, -.40, 0.) * t) + texture(s, c + x * .13 - y * .38 + vec3(.40, -.94, 0.) * t)
          + texture(s, c + x * .38 + y * .13 + vec3(.94, .40, 0.) * t) + texture(s, c - x * .13 + y * .38 + vec3(-.40, .94, 0.) * t);
  return r * .25;
}
float gGolge = 1.; // son hesaplanan gölge payı (ikinci kez hesaplamamak için)
float golgeAl() {
  vec3 jx = dFdx(vDunya), jy = dFdy(vDunya), gn = normalize(cross(jx, jy)), w = vDunya + GOLGE_KAY; float jl = max(length(jx), length(jy)); vec3 a = (gYM * vec4(w + gn * .07, 1.)).xyz; vec2 e = abs(a.xy - .5) * 2.; float k = 1. - smoothstep(.80, .97, max(e.x, e.y)); float s = 1.;
  if (k < 1.) { mat3 U = mat3(gUM) * min(1., 6. / jl); vec3 b = (gUM * vec4(w + gn * .5, 1.)).xyz; vec2 f = abs(b.xy - .5) * 2.; float m = 1. - smoothstep(.86, .98, max(f.x, f.y)); s = mix(1., golgeOrnek(gUzak, b, U * jx, U * jy, 1.1 / 2048.), m); }
  if (k > 0.) { mat3 N = mat3(gYM) * min(1., 1.5 / jl); s = mix(s, golgeOrnek(gYakin, a, N * jx, N * jy, 1.3 / 2048.), k); }
  return gGolge = s;
}
vec3 gokAl(vec3 d) { // gökyüzü ışıması; ufuk altı zemin rengi
  vec2 u = vec2(atan(d.z, d.x) * .15915494 + .5, 1. - acos(clamp(d.y, 0.004, 1.)) * .63661977);
  vec3 c = textureLod(gGok, u, 0.).rgb * gGokMx; return mix(gYer * .8, c, smoothstep(-.03, .03, d.y));
}
vec3 pus(vec3 c) {
  vec3 d = vDunya - cameraPosition; float L = length(d);
  float t = 1. - exp(-max(0., L - 60.) * gPus * exp(-max(0., vDunya.y - 60.) / 1500.)); if (t < .002) return c;
  vec3 u = texture(gUfuk, vec2(atan(d.z, d.x) * .15915494 + .5, .5)).rgb; return mix(c, u, t);
}`;
SC.fog_pars_fragment = ORTAK; SC.fog_fragment = '';
SC.opaque_fragment = SC.opaque_fragment + '\n#ifndef PUSSUZ\n gl_FragColor.rgb = pus(gl_FragColor.rgb);\n#endif\n';
SC.lights_fragment_begin = SC.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= golgeAl() * GUNES_CARP;');
/* malzemeyi yamala: d = {vPar, vNor, vPos, fPar, fRenk, fNor, fSon, u, tanim} */
function yama(mat, d = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, d.u || {});
    let v = s.vertexShader, f = s.fragmentShader;
    if (d.vPar) v = v.replace('#include <common>', '#include <common>\n' + d.vPar);
    if (d.vNor) v = v.replace('#include <beginnormal_vertex>', d.vNor);
    if (d.vPos) v = v.replace('#include <begin_vertex>', d.vPos);
    f = f.replace('#include <common>', '#include <common>\n#define GUNES_CARP ' + (d.gunes || '1.') + '\n' + (d.fTanim || ''));
    if (d.fPar) f = f.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + d.fPar);
    if (d.fRenk) f = f.replace('#include <map_fragment>', d.fRenk);
    if (d.fNor) f = f.replace('#include <normal_fragment_maps>', d.fNor);
    if (d.fSon) f = f.replace('#include <opaque_fragment>', d.fSon + '\n#include <opaque_fragment>');
    s.vertexShader = v; s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => d.ad || 'ortak'; return mat;
}
C.yama = yama;

/* ---- kurulum ---- */
C.kur = (tuval, gok) => {
  const gl = tuval.getContext('webgl2', { alpha: false, depth: true, stencil: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('WEBGL'); // alfasız tuval: kapsama maskesi kenarları parlatmasın
  const r = C.r = new T.WebGLRenderer({ canvas: tuval, context: gl });
  r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1.02; r.info.autoReset = false;
  r.sortObjects = true;
  C.sahne = new T.Scene(); C.golge = new T.Scene(); C.golgeU = new T.Scene(); // golge: yakın, golgeU: uzak (seyrek çizilen)
  C.sahne.matrixAutoUpdate = C.golge.matrixAutoUpdate = C.golgeU.matrixAutoUpdate = false;
  C.kam = new T.PerspectiveCamera(58, 1, .35, 60000);
  G.gGunes.value.fromArray(gok.gunes); G.gE.value.fromArray(gok.E); G.gGokMx.value = gok.mx; G.gYer.value.fromArray(gok.zemin);
  const g = new T.DirectionalLight(0xffffff, 1); g.color.setRGB(...gok.E, T.LinearSRGBColorSpace); g.position.copy(G.gGunes.value).multiplyScalar(100); C.sahne.add(g);
  const sh = new T.SphericalHarmonics3(); sh.fromArray(gok.sh.map(([r, g, b]) => { const l = .25 * r + .6 * g + .15 * b, k = .42; return [l + (r - l) * k + l * .03, l + (g - l) * k, l + (b - l) * k]; }).flat()); C.sahne.add(new T.LightProbe(sh, 1.25));
  const u = new Float32Array(64 * 4); gok.ufuk.forEach((c, i) => { u[4 * i] = c[0]; u[4 * i + 1] = c[1]; u[4 * i + 2] = c[2]; u[4 * i + 3] = 1; });
  const uh = new Uint16Array(u.length); const hf = v => { const f = new Float32Array([v]), i = new Int32Array(f.buffer)[0]; const e = ((i >> 23) & 255) - 112; return v <= 0 ? 0 : e <= 0 ? 0 : (e << 10) | ((i >> 13) & 1023); }; for (let i = 0; i < u.length; i++) uh[i] = hf(u[i]);
  const ut = G.gUfuk.value = new T.DataTexture(uh, 64, 1, T.RGBAFormat, T.HalfFloatType); ut.wrapS = T.RepeatWrapping; ut.magFilter = ut.minFilter = T.LinearFilter; ut.needsUpdate = true;
  // gürültü dokusu (döşenebilir)
  const n = 256, a = new Uint8Array(n * n * 4), o = [8, 16, 32, 64];
  const kar = (x, y, p, k) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, s = t => t * t * (3 - 2 * t), h = (i, j) => S.karma((i % p + p) % p, (j % p + p) % p, k); const u1 = s(fx), v1 = s(fy); return (h(X, Y) * (1 - u1) + h(X + 1, Y) * u1) * (1 - v1) + (h(X, Y + 1) * (1 - u1) + h(X + 1, Y + 1) * u1) * v1; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let f = [0, 0], w = 0; o.forEach((p, q) => { const m = 1 / (q + 1.2); w += m; f[0] += m * kar(i / n * p, j / n * p, p, 3 + q); f[1] += m * kar(i / n * p, j / n * p, p, 13 + q); }); const k = 4 * (j * n + i); a[k] = f[0] / w * 255; a[k + 1] = f[1] / w * 255; a[k + 2] = S.karma(i, j, 5) * 255; a[k + 3] = 255; }
  const gt = G.gGur.value = new T.DataTexture(a, n, n); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.magFilter = T.LinearFilter; gt.minFilter = T.LinearMipmapLinearFilter; gt.generateMipmaps = true; gt.needsUpdate = true;
  golgeKur(); return r;
};

/* ---- iki kademeli gölge ---- */
const DM = {}; // derinlik malzemeleri
function golgeKur() {
  const n = C.kalite.golge, yap = () => { const d = new T.DepthTexture(n, n, T.UnsignedIntType); d.compareFunction = 515; d.magFilter = d.minFilter = T.LinearFilter; const r = new T.WebGLRenderTarget(n, n, { depthTexture: d, depthBuffer: true, format: T.RedFormat, generateMipmaps: false }); r.texture.minFilter = r.texture.magFilter = T.NearestFilter; return r; };
  C.gy = yap(); C.gu = yap(); G.gYakin.value = C.gy.depthTexture; G.gUzak.value = C.gu.depthTexture;
  C.gyk = new T.OrthographicCamera(-60, 60, 60, -60, 1, 700); C.guk = new T.OrthographicCamera(-520, 520, 520, -520, 1, 2400);
}
DM.duz = new T.ShaderMaterial({ vertexShader: 'void main(){ vec4 p = vec4(position,1.);\n#ifdef USE_INSTANCING\n p = instanceMatrix*p;\n#endif\n gl_Position = projectionMatrix*modelViewMatrix*p; }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2.2, polygonOffsetUnits: 4 });
C.DM = DM;
const _v = new T.Vector3(), _m = new T.Matrix4(), _b = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
function golgeCiz(hedef, kam, sahne, merkez, yari, mat) {
  const n = C.kalite.golge, g = G.gGunes.value;
  kam.left = -yari; kam.right = yari; kam.top = yari; kam.bottom = -yari; kam.updateProjectionMatrix();
  kam.up.set(0, 1, 0); kam.position.copy(merkez).addScaledVector(g, kam.far * .5); kam.lookAt(merkez); kam.updateMatrixWorld(true);
  // titremeyi önle: ışık uzayında teksele oturt
  _m.copy(kam.matrixWorld).invert(); const t = 2 * yari / n;
  const q = _v.set(0, 0, 0).applyMatrix4(_m), sx = q.x - Math.floor(q.x / t) * t, sy = q.y - Math.floor(q.y / t) * t;
  kam.position.x += kam.matrixWorld.elements[0] * sx + kam.matrixWorld.elements[4] * sy; kam.position.y += kam.matrixWorld.elements[1] * sx + kam.matrixWorld.elements[5] * sy; kam.position.z += kam.matrixWorld.elements[2] * sx + kam.matrixWorld.elements[6] * sy;
  kam.updateMatrixWorld(true);
  mat.copy(_b).multiply(kam.projectionMatrix).multiply(kam.matrixWorldInverse);
  const r = C.r, tm = r.toneMapping; r.toneMapping = T.NoToneMapping; r.setRenderTarget(hedef); r.clear(false, true, false); r.render(sahne, kam); r.setRenderTarget(null); r.toneMapping = tm;
}
let uzakM = new T.Vector3(1e9, 0, 0); C.uzakGolgeBoz = () => { uzakM.set(1e9, 0, 0); };
C.golgeler = (odak, yon) => {
  C.r.autoClear = false;
  _v.copy(odak).addScaledVector(yon, 26); const m = _v.clone(); golgeCiz(C.gy, C.gyk, C.golge, m, 58, G.gYM.value);
  if (uzakM.distanceTo(odak) > 70) { uzakM.copy(odak); golgeCiz(C.gu, C.guk, C.golgeU, odak.clone().addScaledVector(yon, 200), 520, G.gUM.value); C.uzakSayac = (C.uzakSayac || 0) + 1; }
  C.r.autoClear = true;
};

/* ---- dokular ---- */
C.resim = (ad, b) => new Promise((ok, hata) => { // b: Blob
  const u = URL.createObjectURL(b), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); hata(new Error('resim: ' + ad)); }; i.src = u;
});
function pikseller(img, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }
C.diziDoku = (resimler, n, kat, srgb) => { // dikey dizilmiş kare katmanlar -> doku dizisi
  const L = resimler.length * kat, d = new Uint8Array(n * n * 4 * L); resimler.forEach((im, i) => d.set(pikseller(im, n, n * kat), i * n * n * 4 * kat));
  const t = new T.DataArrayTexture(d, n, n, L); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, C.r.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
};
C.duzDoku = (img, srgb, sar) => { const t = new T.Texture(img); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; if (sar) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };

/* ---- zemin malzemesi ---- */
const M = C.M = {};
C.zeminMalzeme = (renk, nor) => {
  // sınıf: asfalt, kaldırım, çim, kuru toprak, toprak, beton, su, saha, bordür   (katman, 1/ölçek, kabartma, parlaklık)
  const SN = [[0, 1 / 3.1, 1, .5], [1, 1 / 2.6, 1, .22], [2, 1 / 2.7, 1.1, 0], [3, 1 / 3.6, 1, 0], [3, 1 / 4.2, .9, 0], [4, 1 / 3, .7, .15], [5, .2, 0, 1], [5, 1 / 2.2, .5, .1], [5, 1 / 1.3, .3, .2], [2, 1 / 1.9, 1.4, 0]].map(a => new T.Vector4(...a));
  const TN = [[.72, .735, .70], [1.04, 1.02, 1], [.70, .74, .98], [.80, .77, .70], [1, 1, 1], [1.05, 1.04, 1.02], [.2, .9, 1], [.34, .60, .95], [2.05, 2.0, 1.9], [.55, .72, .5]].map(a => new T.Vector3(...a));
  M.zemin = yama(new T.MeshLambertMaterial(), {
    ad: 'zemin', u: { tR: { value: renk }, tN: { value: nor }, SN: { value: SN }, TN: { value: TN } },
    vPar: 'attribute vec4 a; flat varying int vS; varying vec3 vN2;', vNor: 'vec3 objectNormal = a.xyz; vS = int(a.w*127.+.5); vN2 = a.xyz;',
    fTanim: 'precision highp sampler2DArray;',
    fPar: 'uniform sampler2DArray tR; uniform sampler2DArray tN; uniform vec4 SN[10]; uniform vec3 TN[10]; flat varying int vS; varying vec3 vN2; float gUz;',
    fRenk: `
      vec4 sn = SN[vS]; vec2 q = vS == 8 && abs(vN2.y) < .5 ? vec2(vN2.x * vDunya.z - vN2.z * vDunya.x, vDunya.y) : vec2(vDunya.x, -vDunya.z); gUz = distance(vDunya, cameraPosition);
      vec4 g1 = texture2D(gGur, q / 173.), g2 = texture2D(gGur, q / 29.);
      vec3 r1 = texture(tR, vec3(q * sn.y, sn.x)).rgb, r2 = texture(tR, vec3(mat2(.8, .6, -.6, .8) * q * sn.y * .37, sn.x)).rgb;
      vec3 r = mix(r1, r2, .38) * TN[vS]; float mk = (g1.r - .5) * .55 + (g2.g - .5) * .45;
      if (vS == 0) r *= 1. + mk * .22 - .05 * smoothstep(.60, .72, g2.r);
      else if (vS == 2) r = mix(r, r * vec3(1.9, 1.35, 1.2), smoothstep(.50, .74, g1.g * .6 + g2.r * .4)) * (1. + mk * .5);
      else if (vS == 6) r = vec3(.02, .16, .19);
      else if (vS == 9) { vec2 c = vDunya.xz / .17, ic = floor(c), fc = fract(c) - .5; float h = texture2D(gGur, (ic + .5) / 256.).b, h2 = texture2D(gGur, (ic + 37.5) / 256.).b, t = texture2D(gGur, vDunya.xz / 47.).r + .05 * (g2.r - .5) + .03 * (h2 - .5); vec3 fl = t < .40 ? vec3(.60, .03, .03) : t < .47 ? vec3(.74, .70, .62) : t < .535 ? vec3(.62, .05, .05) : t < .60 ? vec3(.78, .47, .04) : t < .67 ? vec3(.70, .20, .32) : vec3(.36, .16, .46);
        float m = length(fc - (vec2(h2, h) - .5) * .5), f = (1. - smoothstep(.20, .36, m)) * step(.34, h), uz2 = smoothstep(.05, .16, fwidth(vDunya.x) + fwidth(vDunya.z)); r = mix(r * .62 * (1.15 - .5 * smoothstep(.2, .6, m)), fl * (.6 + .6 * h2), mix(f, .30 + .16 * g1.g, uz2)); }
      else r *= 1. + mk * .6;
      if (vS == 5) r = mix(r, vec3(.40, .37, .335), .6);
      if (vS == 8 && abs(vN2.y) < .5) { float fx = fwidth(q.x); r *= .86 - .45 * clamp((.007 - abs(fract(q.x) - .5)) / max(fx, .002) + .5, 0., 1.) * min(1., .014 / max(fx, .002)); } // bordür taşlarının derzi
      diffuseColor.rgb = r;`,
    fNor: `
      if (vS == 6) { vec2 w = vec2(vDunya.x, vDunya.z); vec2 n1 = texture2D(gGur, w * .11 + gZaman * .013).rg + texture2D(gGur, w.yx * .17 - gZaman * .017).gr - 1.; normal = normalize((viewMatrix * vec4(normalize(vec3(n1.x * .32, 1., n1.y * .32)), 0.)).xyz); }
      else if (gUz < 140.) { vec3 nm = texture(tN, vec3(vec2(vDunya.x, -vDunya.z) * SN[vS].y, SN[vS].x)).xyz * 2. - 1.; float k = SN[vS].z * (1. - smoothstep(60., 140., gUz)); vec3 wn = normalize(vN2 + vec3(nm.x, 0., -nm.y) * k); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz); }`,
    fSon: `
      { vec3 wn = normalize((vec4(normal, 0.) * viewMatrix).xyz), vd = normalize(cameraPosition - vDunya); float F = pow(1. - max(dot(wn, vd), 0.), 5.);
        if (vS == 6) { vec3 rf = reflect(-vd, wn); rf.y = abs(rf.y); outgoingLight = outgoingLight * .8 + gokAl(rf) * (.04 + .96 * F) + gE * pow(max(dot(rf, gGunes), 0.), 420.) * 2.5; }
        else if (SN[vS].w > 0.) { vec3 u = texture(gUfuk, vec2(atan(-vd.z, -vd.x) * .15915494 + .5, .5)).rgb; outgoingLight += u * F * SN[vS].w * .32; } }`
  });
  return M.zemin;
};

/* ---- yol çizgileri ---- */
C.cizgiMalzeme = () => {
  M.cizgi = yama(new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), {
    ad: 'cizgi', vPar: 'attribute vec4 b; attribute float s; varying vec3 vC; flat varying int vT;',
    vNor: 'vec3 objectNormal = vec3(0.,1.,0.);',
    vPos: `int tp = int(b.w*127.+.5); vT = tp; float hw = tp>5 ? 1. : tp==4 ? 2. : tp==5 ? .22 : tp==2 ? .27 : .075; vec3 wp = (modelMatrix*vec4(position,1.)).xyz; float ds = distance(wp, cameraPosition);
      float w = hw + ds*.0011; vC = vec3((b.z*127./126. > 0. ? 1. : -1.)*w, s, hw); vec3 transformed = position + vec3(b.x,0.,b.y)*(b.z > 0. ? w : -w); transformed.y += ds*.00012;`,
    fPar: 'varying vec3 vC; flat varying int vT;',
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
      float as = texture2D(gGur, vDunya.xz * .9).b * .5 + texture2D(gGur, vDunya.xz * .13).r * .6; al *= 1. - .55 * smoothstep(.55, .85, as);
      diffuseColor = vec4(vec3(.62, .62, .60), al * .92);`
  }); return M.cizgi;
};

/* ---- cephe malzemesi: pencere, lojya, dükkân, kapı girintileri duvarın içinde ışın izlenerek gerçek derinlikle çizilir ---- */
C.cepheMalzeme = (renk, nor) => {
  const L = BINA.TIP, K1 = L.map(t => new T.Vector4(t[0], t[1], t[2], t[3])), K2 = L.map(t => new T.Vector4(t[4], t[5], t[6], t[7])), K3 = L.map(t => new T.Vector4(t[8], t[9], t[10], t[11]));
  const u = { tR: { value: renk }, tN: { value: nor }, K1: { value: K1 }, K2: { value: K2 }, K3: { value: K3 } };
  const vPar = 'attribute vec4 a; attribute vec4 c; attribute vec4 f; flat varying int vK; flat varying vec3 vG; varying vec3 vN2; varying vec2 vF; varying vec4 vR;', vNor = 'vec3 objectNormal = a.xyz; vK = int(a.w*127.+.5); vN2 = a.xyz; vF = f.xy * .01; { float q = floor(f.w / 32.); vG = vec3(f.z * .01, f.w - q * 32., q); } vR = c;';
  const fPar = `uniform sampler2DArray tR; uniform sampler2DArray tN; uniform vec4 K1[${L.length}]; uniform vec4 K2[${L.length}]; uniform vec4 K3[${L.length}]; flat varying int vK; flat varying vec3 vG; varying vec3 vN2; varying vec2 vF; varying vec4 vR;
    float cUz, cG = 0., cSh = 1., cMt = 0.; vec3 cN;
    float kh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
    float ent(float x, float P, float a, float b) { float k = floor(x / P); return k * (b - a) + clamp(x - k * P - a, 0., b - a); }
    float kapla(float x, float P, float a, float b, float f) { return (ent(x + f * .5, P, a, b) - ent(x - f * .5, P, a, b)) / f; }
    float kemer(vec2 q, vec4 rc, float t) { float r = (rc.z - rc.x) * .5; vec2 c = vec2((rc.x + rc.z) * .5, t > 1.5 ? (rc.y + rc.w) * .5 : rc.w - r); return q.y > c.y || t > 1.5 ? length(q - c) - r : max(abs(q.x - c.x) - r, rc.y - q.y); }
    vec3 yansi(vec3 d) { // camda gök ve karşı binalar
      vec3 c = gokAl(d); float az = floor((atan(d.z, d.x) * .15915494 + .5) * 64.) / 64.; float b = .06 + .20 * texture2D(gGur, vec2(az, .37)).g * step(.46, texture2D(gGur, vec2(az, .71)).r);
      vec3 s = d.y < .045 ? vec3(.10, .12, .07) : vec3(.92, .89, .83) * .80; return mix(s, c, smoothstep(b - .008, b + .008, d.y)); }
    vec3 cercR(float i) { return i < .5 ? vec3(.74, .75, .74) : i < 1.5 ? vec3(.13, .085, .055) : i < 2.5 ? vec3(.30, .31, .32) : i < 3.5 ? vec3(.62, .44, .16) : vec3(.05, .052, .055); }
    vec3 camR(float i) { return i < .5 ? vec3(.030, .034, .038) : i < 1.5 ? vec3(.022, .055, .12) : i < 2.5 ? vec3(.06, .042, .026) : vec3(.10, .075, .055); }
    vec3 cephe() {
      vec3 N = normalize(vN2), nt = vec3(0., 0., 1.), tn = vR.rgb * vR.rgb, r; cN = N; cUz = distance(vDunya, cameraPosition); float ao = vR.a * vR.a;
      vec4 g1 = texture2D(gGur, vec2(vF.x + vDunya.x * .3 + vDunya.z * .3, vF.y) / 23.);
      if (vK < 8) {
        vec2 p = vF / (vK == 2 || vK == 3 || vK == 6 ? 4.2 : 3.6); r = texture(tR, vec3(p.x, -p.y, float(vK))).rgb; if (cUz < 90.) { nt = texture(tN, vec3(p.x, -p.y, float(vK))).xyz * 2. - 1.; nt.xy *= 1. - smoothstep(50., 90., cUz); }
        r *= tn * (1. + (g1.r - .5) * (vK < 2 ? .16 : .24)); if (vK == 0) r = min(r * vec3(1.13, 1.145, 1.17), vec3(.95)); cMt = vK < 2 ? .5 : vK == 4 ? 1. : 0.;
      }
      else if (vK == 8) { float w = abs(fract(vF.x * 2.2) - .5) * 2., q = clamp(1. - fwidth(vF.x * 2.2) * 1.2, 0., 1.); r = tn * mix(.93, .70 + .36 * smoothstep(.0, .3, w), q) * (.84 + .3 * g1.r); }
      else if (vK == 9) { vec4 g = texture2D(gGur, vF * .8), h = texture2D(gGur, vF * .13); vec4 y = texture2D(gGur, vF * 2.7); r = (vR.g < .6 ? vec3(.029, .018, .014) : vec3(.027, .050, .021)) * (.45 + 1.3 * g.b * g.r + .5 * h.r) * mix(.62 + .76 * y.b, 1., smoothstep(12., 45., cUz)); cN = normalize(N + (vec3(y.r, y.g, y.b) - .5) * (1. - smoothstep(20., 70., cUz)) * 1.1); }
      else if (vK == 10) r = tn;
      else r = tn * (.72 + .4 * texture2D(gGur, vDunya.xz * .04).r) * .82;
      vec3 Tg = normalize(vec3(N.z, 0., -N.x) + vec3(1e-5, 0., 0.)); int tp = int(vG.y + .5);
      if (vK < 8 && abs(N.y) < .5) cN = normalize(Tg * nt.x + vec3(0., 1., 0.) * nt.y + N * max(nt.z, .2));
      if (tp > 0) {
        vec4 a = K1[tp], b = K2[tp], c = K3[tp]; float w = vG.x, F = b.x, gi = floor(vF.x / w), ki = floor(vF.y / F); vec2 q = vec2(vF.x - gi * w, vF.y - ki * F), fw = max(fwidth(vF), vec2(1e-4)); float f1 = max(fw.x, fw.y);
        float ow = b.y > 7.5 ? w : min(a.x, w - .30), d = a.w, ce = b.y; vec4 rc = vec4((w - ow) * .5, a.y, (w + ow) * .5, a.z); vec3 hs = vec3(kh(vec3(gi + 1., ki + 3., vG.z)), kh(vec3(ki + 7., gi + 2., vG.z + 5.)), kh(vec3(gi * 3. + 1., vG.z, ki + 11.)));
        bool aa = ce == 3. && a.y < .01, ua = ce == 3. && a.z > F - .01, camli = ce == 2. && F < 3. && b.z == 0. && hs.x < .64;
        if (camli) { d = .06; float pn = kapla(vF.x, w, rc.x, rc.z, fw.x) * kapla(vF.y, F, .10, rc.y - .03, fw.y); vec3 pr = hs.y < .4 ? vec3(.68, .67, .64) : hs.y < .6 ? vec3(.34, .42, .47) : hs.y < .8 ? vec3(.50, .40, .29) : vec3(.62, .60, .50); r = mix(r, pr * (.88 + .16 * step(.5, fract(vF.x * 5.))), pn * .85); }
        float ka = kapla(vF.x, w, rc.x, rc.z, fw.x) * kapla(vF.y, F, rc.y, rc.w, fw.y); bool yak = f1 < .22;
        if (b.z > 0. && f1 < .6) ka *= clamp(.5 - kemer(q, rc, b.z) / f1, 0., 1.);
        if (c.z > 0. && f1 < .4 && ka < .99) { // pervaz ve denizlik
          float dr = b.z > 0. ? kemer(q, rc, b.z) : max(max(rc.x - q.x, q.x - rc.z), max(rc.y - q.y, q.y - rc.w)), m = clamp((c.z - dr) / f1 + .5, 0., 1.), k2 = clamp(1. - abs(dr - c.z) / (.02 + f1), 0., 1.); r = mix(r, vec3(.80, .79, .765), m * .5); r *= 1. - .30 * k2 * (1. - smoothstep(.1, .4, f1));
          if (ce == 1.) { float dz = clamp((.10 - abs(q.y - rc.y + .06)) / f1 + .5, 0., 1.) * step(rc.x - .12, q.x) * step(q.x, rc.z + .12); r = mix(r, vec3(.82, .81, .78), dz * .8); float al = clamp((.05 - abs(q.y - rc.y + .21)) / f1 + .5, 0., 1.) * step(rc.x - .12, q.x) * step(q.x, rc.z + .12); r *= 1. - .42 * al; }
        }
        if (ka > .004) {
          vec3 V = normalize(vDunya - cameraPosition); vec3 vt = vec3(dot(V, Tg), V.y, max(-dot(V, N), .07)); vec2 e = vt.xy / vt.z, qc = clamp(q, rc.xy + .012, rc.zw - .012); e += vec2(1e-5);
          vec2 tt = (mix(rc.xy, rc.zw, step(0., e)) - qc) / e; if ((e.y < 0. && aa) || (e.y > 0. && ua)) tt.y = 1e3; if (ce == 8.) tt.x = 1e3;
          float t = min(d, min(tt.x, tt.y)); int yz = t >= d - 1e-4 ? 0 : tt.x < tt.y ? 1 : 2; vec2 h = qc + e * t; vec3 ni = N;
          if (yz == 1) ni = Tg * -sign(e.x); else if (yz == 2) ni = vec3(0., -sign(e.y), 0.);
          if (b.z > 0. && yak && kemer(h, rc, b.z) > .004) { float lo = 0., hi = t; for (int i = 0; i < 6; i++) { float m = (lo + hi) * .5; if (kemer(qc + e * m, rc, b.z) > 0.) hi = m; else lo = m; } t = lo; h = qc + e * t; float R = (rc.z - rc.x) * .5; vec2 cm = vec2((rc.x + rc.z) * .5, b.z > 1.5 ? (rc.y + rc.w) * .5 : rc.w - R), nn = normalize(cm - h); if (b.z < 1.5 && h.y < cm.y) nn = vec2(-sign(e.x), 0.); ni = Tg * nn.x + vec3(0., nn.y, 0.); yz = 3; }
          vec3 lt = vec3(dot(gGunes, Tg), gGunes.y, dot(gGunes, N)); float sh = 0.;
          if (lt.z > .015) { vec2 s = h + lt.xy / lt.z * t; float ic = ce == 8. ? 1e3 : min(s.x - rc.x, rc.z - s.x); if (!aa) ic = min(ic, s.y - rc.y); if (!ua) ic = min(ic, rc.w - s.y); if (b.z > 0.) ic = min(ic, -kemer(s, rc, b.z)); float yu = .015 + t * .025 + f1 * .5; sh = smoothstep(-yu, yu, ic); }
          vec2 uu = h - rc.xy, sz = rc.zw - rc.xy; if (ce == 8.) uu.x = mod(uu.x, sz.x); float ke = min(uu.x, sz.x - uu.x); if (!ua) ke = min(ke, sz.y - uu.y); float gol = yz == 0 ? .50 + .50 * smoothstep(0., d * .9 + .05, ke) : 1. - .48 * clamp(t / max(d, .35), 0., 1.);
          vec3 al = r * .96, cr = cercR(c.w), cm = camR(c.y); float cam = 0.;
          if (yz == 0) {
            float kw = sz.x / b.w, mx = abs(uu.x - kw * floor(uu.x / kw + .5)), my = c.x > 0. ? abs(uu.y - sz.y * (1. - c.x)) : 9., mk = min(uu.y, sz.y - uu.y), ci = .05; vec2 hi = h + e * .20;
            float kv = .5 + .5 * sin(hi.x * 44. + 2.5 * sin(hi.y * .9 + hs.z * 6.)); kv = mix(kv, .5, smoothstep(.02, .10, f1));
            vec3 ic = cm; { float ac = abs(uu.x / sz.x - .5) * 2.; // perdeler
              if (hs.y < .46) ic = mix(cm, vec3(.60, .585, .55) * (.62 + .38 * kv), smoothstep(hs.z * .7 - .02, hs.z * .7 + .02, ac) * .55); else if (hs.y < .66) ic = mix(cm, (hs.z < .3 ? vec3(.34, .07, .06) : hs.z < .6 ? vec3(.46, .34, .16) : vec3(.40, .37, .31)) * (.5 + .5 * kv), smoothstep(.48, .52, ac) * .6); }
            float cer = 1. - smoothstep(ci - .5 * f1, ci + .5 * f1, min(mk, min(mx, my))); cer *= min(1., 2. * ci / f1 + .15);
            if (ce == 1.) { al = mix(ic, cr, cer); cam = 1. - cer; }
            else if (ce == 2.) { // lojya arka duvarı: balkon kapısı + pencere
              if (camli) { al = mix(ic, cr, cer); cam = (1. - cer) * .9; }
              else { float by = h.y; vec2 k1 = vec2(rc.x + .28, rc.x + 1.12), k2 = vec2(rc.x + 1.3, rc.z - .3); float ik = step(k1.x, h.x) * step(h.x, k1.y) * step(by, 2.45), ip = step(k2.x, h.x) * step(h.x, k2.y) * step(by, 2.45); float ku = ik > .5 ? min(h.x - k1.x, k1.y - h.x) : min(h.x - k2.x, k2.y - h.x); ku = min(ku, 2.45 - by); if (ip > .5) ku = min(ku, abs(h.x - (k2.x + k2.y) * .5) + .01); float c2 = 1. - smoothstep(.045 - f1 * .5, .045 + f1 * .5, ku); al = r * .92; if (ik + ip > .5) { al = mix(ic, cr, c2); cam = (1. - c2) * .8; } } }
            else if (ce == 3.) { float y = aa ? q.y + e.y * t : uu.y; y = aa ? mod(y, F) : y; float sp = aa ? smoothstep(.86 + f1, .86 - f1, y) : 0.; float yf = aa ? min(y, min(F - y, abs(y - .86))) : min(mk, my); float cf = 1. - smoothstep(.035 - .5 * f1, .035 + .5 * f1, min(mx, yf)); cf *= min(1., .07 / f1 + .12); al = mix(mix(cm, cm * 1.7 + .01, sp), cr, cf); cam = 1. - cf; }
            else if (ce == 4.) { // vitrin: içeride raflar ve ışık
              vec2 s = h + e * 1.5; vec2 hc = floor(vec2(s.x / .17, s.y / .40)); float rn = kh(vec3(hc, vG.z)), rf = step(.12, fract(s.y / .40)); vec3 ml = mix(vec3(.5, .46, .40), vec3(kh(vec3(hc.yx, 3.)), kh(vec3(hc, 9.)), kh(vec3(hc.x, 5., hc.y))) * .8, .6) * step(.18, rn); float yy = s.y; ml = yy < 1.9 ? ml * rf * .45 : vec3(.42, .40, .36); ml += vec3(.9, .85, .75) * smoothstep(.06, .0, abs(yy - 2.75)) * .8; ml = mix(ml, vec3(.18, .17, .16), smoothstep(.03, .14, f1));
              float kp = step(kw, uu.x) * step(uu.x, 2. * kw) , ck = 1. - smoothstep(.04 - f1 * .5, .04 + f1 * .5, min(min(mx, my), kp > .5 ? min(mk, abs(uu.x - 1.5 * kw)) : mk)); if (kp > .5 && abs(abs(uu.x - 1.5 * kw) - .13) < .018 && abs(uu.y - .95) < .22) ck = 1.; al = mix(ml * .55, cr, ck); cam = (1. - ck) * .85; }
            else if (ce == 5.) { float cu = uu.y > sz.y * (1. - c.x) && c.x > 0. ? 1. : 0.; vec3 kr = c.y < 1.5 ? cm : vec3(.16, .085, .045) * (.75 + .5 * texture2D(gGur, vec2(h.x * .9, h.y * .06)).r); float pn = 0.; if (c.y > 1.5) { vec2 pk = vec2(fract(uu.x / kw), fract(uu.y / max(.9, sz.y * .33))); pn = smoothstep(.10, .13, min(min(pk.x, 1. - pk.x), min(pk.y, 1. - pk.y) * .9)); kr *= .8 + .3 * pn; } float c5 = 1. - smoothstep(.05 - .5 * f1, .05 + .5 * f1, min(min(mx, my), min(uu.y, sz.y - uu.y))); al = mix(cu > .5 ? cm : kr, cr, c5); cam = (cu > .5 || c.y < 1.5 ? 1. : .06) * (1. - c5); if (abs(abs(uu.x - sz.x * .5) - .12) < .02 && abs(uu.y - 1.05) < .16) { al = vec3(.7, .55, .25); cam = .2; } }
            else if (ce == 6.) { float y = fract(uu.y / sz.y * 4.); float ya = smoothstep(.30, .36, y) * smoothstep(1., .94, y); al = mix(r * .9, vec3(.03), ya); cam = 0.; }
            else if (ce == 7.) { al = vec3(.48, .50, .51) * (.80 + .22 * sin(h.y * 55.) * (1. - smoothstep(.02, .08, f1))); }
            else if (ce == 8.) { float cf = 1. - smoothstep(.03 - .5 * f1, .03 + .5 * f1, min(min(uu.x, sz.x - uu.x), min(min(uu.y, sz.y - uu.y), rc.y < .01 ? abs(uu.y - .95) : 9.))); cf *= min(1., .06 / f1 + .1); al = mix(uu.y < .95 && rc.y < .01 ? cm * 1.8 + .012 : cm, cr, cf); cam = 1. - cf; }
          }
          r = mix(r, al, ka); cN = normalize(mix(cN, ni, ka) + N * .001); cSh = mix(1., sh, ka); cG = cam * ka; ao *= mix(1., gol, ka); cMt *= 1. - ka;
          if (d < .01) { cSh = 1.; }
        }
      }
      return r * ao;
    }`;
  const fRenk = 'diffuseColor.rgb = cephe();', fNor = 'normal = normalize((viewMatrix * vec4(cN, 0.)).xyz);';
  const fSon = `
    { vec3 vd = normalize(cameraPosition - vDunya), N = normalize(vN2);
      if (cG > .01) { vec2 pn = vec2(floor(vF.x / max(vG.x, .5) * 2.), floor(vF.y / 1.6)); float h1 = kh(vec3(pn, vG.z)), h2 = fract(h1 * 57.31); vec3 t = vec3(N.z, 0., -N.x), gn = normalize(N + t * (h1 - .5) * .035 + vec3(0., (h2 - .5) * .035, 0.));
        float F = .055 + .945 * pow(1. - max(dot(gn, vd), 0.), 5.); vec3 rf = reflect(-vd, gn); outgoingLight = mix(outgoingLight, outgoingLight * .85 + yansi(rf) * F * 1.7 * vR.a, cG); outgoingLight += gE * pow(max(dot(rf, gGunes), 0.), 900.) * cG * F * 6. * gGolge; }
      else if (vK == 10) { vec3 rf = reflect(-vd, N); outgoingLight = outgoingLight * .55 + gokAl(rf) * vR.rgb * vR.rgb * 1.1; }
      else if (cMt > 0.) { float F = pow(1. - max(dot(cN, vd), 0.), 5.); outgoingLight += gokAl(reflect(-vd, cN)) * (.018 + .22 * F) * cMt * vR.a; } }`;
  const d = { ad: 'cephe', u, vPar, vNor, fPar, fRenk, fNor, fSon, gunes: 'cSh', fTanim: 'precision highp sampler2DArray;' };
  M.cephe = yama(new T.MeshLambertMaterial(), d);
  // parmaklık: 0 bahçe demiri, 1 köprü korkuluğu (ak, çapraz süslü)
  M.parmak = yama(new T.MeshLambertMaterial({ side: T.DoubleSide, alphaToCoverage: true }), { ad: 'parmak', u: {}, vPar, vNor, fPar: 'flat varying int vK; varying vec2 vF; varying vec4 vR; varying vec3 vN2;', fRenk: `
    { vec2 fw = max(fwidth(vF), vec2(1e-4)); float ka;
      if (vK == 0) { float per = 1. / 6., w = fw.x / per, x = abs(fract(vF.x / per) - .5), cb = clamp((.10 - x) / max(w, .001) + .5, 0., 1.); cb = mix(cb, .20, smoothstep(.5, 1.1, w));
        float yl = max(clamp((.12 - vF.y) / fw.y + .5, 0., 1.), max(clamp((.03 - abs(vF.y - 1.55)) / fw.y + .5, 0., 1.) * min(1., .06 / fw.y), clamp((.025 - abs(vF.y - .32)) / fw.y + .5, 0., 1.) * min(1., .05 / fw.y)));
        float dk = clamp((.05 - abs(fract(vF.x / 3.) - .5) * 3.) / fw.x + .5, 0., 1.) * min(1., .1 / fw.x); ka = 1. - (1. - cb) * (1. - yl) * (1. - dk); diffuseColor.rgb = vec3(.60, .60, .585); }
      else if (vK == 2) { ka = 1.; diffuseColor.rgb = vec3(.56, .58, .59) * (.90 + .10 * smoothstep(.012, .03, abs(fract(vF.x / 4.) - .5) * 4.)); }
      else if (vK == 3) { ka = clamp((.06 - abs(fract(vF.x * .5) - .5) * 2.) / fw.x + .5, 0., 1.) * min(1., .12 / fw.x); diffuseColor.rgb = vec3(.48, .50, .51); }
      else if (vK == 4) { // ak-altın süslü parmaklık: çerçeve, iç içe altın halkalar, direkler
        float f = max(fw.x, fw.y), y = vF.y - .24, ux = (fract(vF.x / .46) - .5) * .46, rl = max(clamp((.030 - abs(y - .86)) / f + .5, 0., 1.), clamp((.024 - abs(y - .10)) / f + .5, 0., 1.)) * min(1., .055 / f), h1 = abs(length(vec2(ux, y - .48)) - .27), h2 = abs(length(vec2(abs(ux) - .23, y - .48)) - .27), hl = clamp((.020 - min(h1, h2)) / f + .5, 0., 1.) * min(1., .04 / f), go = clamp((.055 - length(vec2(ux, y - .48))) / f + .5, 0., 1.), dk = clamp((.055 - abs(fract(vF.x / 2.76) - .5) * 2.76) / f + .5, 0., 1.) * min(1., .11 / f);
        ka = max(max(max(rl, hl), max(go, dk)), smoothstep(.06, .30, f) * .42); diffuseColor.rgb = mix(vec3(.80, .80, .78), vec3(.72, .47, .13), clamp(max(hl, go) - max(rl, dk), 0., 1.) + smoothstep(.06, .30, f) * .35); }
      else if (vK == 5) { float f = max(fw.x, fw.y), y = vF.y, bx = abs(fract(vF.x / .15) - .5) * .15, cb = clamp((.011 - bx) / fw.x + .5, 0., 1.) * min(1., .024 / fw.x) * step(.12, y) * step(y, .86), rl = max(max(clamp((.030 - abs(y - 1.08)) / f + .5, 0., 1.), clamp((.018 - abs(y - .86)) / f + .5, 0., 1.)), clamp((.018 - abs(y - .12)) / f + .5, 0., 1.)) * min(1., .045 / f), hx = (fract(vF.x / .30) - .5) * .30, hl = clamp((.012 - abs(length(vec2(hx, y - .97)) - .085)) / f + .5, 0., 1.) * min(1., .03 / f), dk = clamp((.035 - abs(fract(vF.x / 2.4) - .5) * 2.4) / f + .5, 0., 1.) * min(1., .07 / f);
        ka = max(max(max(cb, rl), max(hl, dk)), smoothstep(.05, .2, f) * .26); diffuseColor.rgb = vec3(.70, .71, .71); }
      else if (vK == 6) { // altyn günli germew: 2,1 m tagta, ortasynda gün, iki gapdalynda inçe polatlar
        float f = max(fw.x, fw.y), y = vF.y, ux = (fract(vF.x / 2.1) - .5) * 2.1, ax = abs(ux), r = length(vec2(ux, y - .52)), rl = max(max(clamp((.030 - abs(y - .97)) / f + .5, 0., 1.), clamp((.016 - abs(y - .82)) / f + .5, 0., 1.)), clamp((.024 - abs(y - .20)) / f + .5, 0., 1.)) * min(1., .055 / f), kc = min(min(abs(y - .36), abs(y - .52)), abs(y - .68)), cb = clamp((.013 - kc) / f + .5, 0., 1.) * step(.30, ax) * min(1., .03 / f), dk = clamp((.045 - abs(ax - 1.05)) / f + .5, 0., 1.) * min(1., .09 / f) * step(y, 1.10), kr = clamp((.05 - length(vec2(ax - .66, y - .52))) / f + .5, 0., 1.), an = atan(y - .52, ux), go = clamp((.215 + .045 * step(0., sin(an * 16.)) - r) / f + .5, 0., 1.);
        dk = max(dk, clamp((.055 - length(vec2(ax - 1.05, y - 1.08))) / f + .5, 0., 1.)); ka = max(max(max(rl, cb), max(dk, kr)), max(go, smoothstep(.06, .30, f) * .40)); diffuseColor.rgb = mix(vec3(.74, .75, .74), vec3(.80, .66, .40) * (.72 + .28 * smoothstep(.02, .05, abs(r - .13))), clamp(max(go, kr) - max(rl, dk) * step(.26, r), 0., 1.) + smoothstep(.06, .30, f) * .25); }
      else { float f = max(fw.x, fw.y), ux = fract(vF.x / 1.2) * 1.2, y = vF.y; float cp = min(abs(ux - .6 - (y - .36) * 1.1), abs(ux - .6 + (y - .36) * 1.1)); vec2 o = vec2(ux - .6, y - .36); float hl = abs(length(o) - .17); float s = max(clamp((.022 - min(cp, hl)) / f + .5, 0., 1.) * min(1., .05 / f), max(clamp((.03 - abs(y - .68)) / f + .5, 0., 1.), clamp((.02 - abs(y - .05)) / f + .5, 0., 1.)) * min(1., .06 / f)); float dk = clamp((.045 - abs(ux - .6 + .6 * sign(.6 - ux))) / f + .5, 0., 1.) * min(1., .09 / f); ka = max(max(s, dk), smoothstep(.12, .35, f) * .34); diffuseColor.rgb = vec3(.80, .81, .80); }
      if (ka < .06) discard; diffuseColor.a = ka; diffuseColor.rgb *= vR.a * vR.a; }`, fNor: 'normal = normalize((viewMatrix * vec4(normalize(vN2) * (gl_FrontFacing ? 1. : -1.), 0.)).xyz);' });
  // ufuk: yüklü sektörlerde gizlenir
  M.ufuk = yama(new T.MeshLambertMaterial(), { ...d, ad: 'ufuk', vPar: vPar + ' attribute vec2 sek; uniform sampler2D gYuklu; uniform vec4 gAlan;',
    vPos: 'vec3 transformed = position; if (texture2D(gYuklu, (sek + .5) * gAlan.zw).r > .5) transformed = vec3(0., -900., 0.);' });
  // çıkma balkon ve klima: örneklenmiş küçük geometri
  const orn = 'float ca = cos(i1.w), sa = sin(i1.w); mat3 dn = mat3(ca, 0., -sa, 0., 1., 0., sa, 0., ca);';
  M.balkon = yama(new T.MeshLambertMaterial(), { ad: 'balkon', u: { tR: u.tR }, vPar: 'attribute vec4 i1; attribute vec4 i2; attribute vec4 ao; varying vec4 vL; varying vec3 vB; varying vec3 vN2;', vNor: orn + ' vec3 objectNormal = normalize(dn * (normal / vec3(i2.x, 1., i2.y))); vN2 = objectNormal;', vPos: 'vec3 lp = position * vec3(i2.x, 1., i2.y); vec3 transformed = dn * lp + i1.xyz; vL = vec4(lp.x + lp.z, lp.y, i2.w, ao.x); vB = vec3(ao.y * i2.x, ao.z, ao.w);', fTanim: 'precision highp sampler2DArray;', fPar: 'uniform sampler2DArray tR; varying vec4 vL; varying vec3 vB; varying vec3 vN2; vec3 bN;', fRenk: `bN = normalize(vN2); float bo = 1.;
    if (vB.y > .5) { float P = .165, x = (fract(vB.x / P) - .5) * P, y = (vL.y - .04) / .82, ry = y < .12 || y > .9 ? .052 : mix(.030, .058, smoothstep(.12, .34, y) * (1. - smoothstep(.40, .85, y))), f = fwidth(vB.x); if (f < .05) { if (abs(x) > ry) discard; float k = x / ry; bN = normalize(cross(vec3(0., 1., 0.), bN) * k + bN * sqrt(max(.02, 1. - k * k))); bo = .72 + .28 * sqrt(1. - k * k); } else bo = .70; }
    diffuseColor.rgb = texture(tR, vec3(vL.x / 3.6, -vL.y / 3.6, 0.)).rgb * vL.z * vL.z * vL.w * bo;`, fNor: 'normal = normalize((viewMatrix * vec4(bN, 0.)).xyz);' });
  M.klima = yama(new T.MeshLambertMaterial(), { ad: 'klima', vPar: 'attribute vec4 i1; varying vec3 vL; varying vec3 vN2;', vNor: orn + ' vec3 objectNormal = dn * normal; vN2 = normal;', vPos: 'vec3 transformed = dn * position + i1.xyz; vL = position;', fPar: 'varying vec3 vL; varying vec3 vN2;', fRenk: 'float iz = vN2.z > .5 ? smoothstep(.24, .22, length(vL.xy - vec2(-.10, .28))) : 0.; float hl = .5 + .5 * sin(length(vL.xy - vec2(-.10, .28)) * 150.); diffuseColor.rgb = mix(vec3(.66, .65, .61), vec3(.12) + .12 * hl, iz);' });
  DM.balkon = new T.ShaderMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, vertexShader: 'attribute vec4 i1; attribute vec4 i2; void main(){ ' + orn + ' gl_Position = projectionMatrix * modelViewMatrix * vec4(dn * (position * vec3(i2.x, 1., i2.y)) + i1.xyz, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' });
  return M.cephe;
};
/* çıkma balkon geometrisi: hafif kavisli önü, döşemesi ve korkuluğu olan birim parça. tur 0 dolu korkuluk, 1 babalı; uzak: iç yüzleri olmayan hafif hâli */
C.balkonGeo = (tur, uzak) => {
  const p = [], n = [], a = [], I = [], v = (x, y, z, nx, ny, nz, o, s = 0, b = 0) => { const l = Math.hypot(nx, ny, nz) || 1; p.push(x, y, z); n.push(nx / l, ny / l, nz / l); a.push(o, s, b, 0); return p.length / 3 - 1; }, q = (A, B, D, E) => I.push(A, B, D, A, D, E);
  const N = uzak ? 3 : 6, K = d => [[-.5 + d, 0], ...Array.from({ length: N + 1 }, (_, k) => { const x = -1 + 2 * k / N; return [x * (.5 - d), .74 + .26 * (1 - x * x) - d * 1.4]; }), [.5 - d, 0]];
  const serit = (d, y0, y1, ic, o0, o1, b) => { const Q = K(d); let s = 0; for (let i = 0; i + 1 < Q.length; i++) { const [x, z] = Q[i], [X, Z] = Q[i + 1], y = ic ? -1 : 1, nx = -(Z - z) * y, nz = (X - x) * y, l = Math.hypot(X - x, (Z - z) * .45), A = v(x, y0, z, nx, 0, nz, o0, s, b), B = v(X, y0, Z, nx, 0, nz, o0, s + l, b), D = v(X, y1, Z, nx, 0, nz, o1, s + l, b), E = v(x, y1, z, nx, 0, nz, o1, s, b); s += l; ic ? q(B, A, E, D) : q(A, B, D, E); } };
  const kapak = (d0, d1, y, o) => { const A = K(d0), B = K(d1); for (let i = 0; i + 1 < A.length; i++) q(...[A[i], A[i + 1], B[i + 1], B[i]].map(([x, z]) => v(x, y, z, 0, 1, 0, o))); };
  const taban = (d, y, ust, o) => { const A = K(d), m = v(0, y, .3, 0, ust ? 1 : -1, 0, o); let on = v(A[0][0], y, A[0][1], 0, ust ? 1 : -1, 0, o); for (let i = 1; i < A.length; i++) { const s = v(A[i][0], y, A[i][1], 0, ust ? 1 : -1, 0, o); ust ? I.push(m, on, s) : I.push(m, s, on); on = s; } };
  serit(-.02, -.18, .04, false, .7, .9); taban(-.02, -.18, false, .55);
  if (uzak) { serit(0, .04, .98, false, .9, 1, tur ? 1 : 0); kapak(-.012, .05, .99, 1); }
  else { taban(0, .04, true, .6); if (tur) { serit(.02, .04, .87, false, .85, 1, 1); serit(.035, .04, .87, true, .5, .8, 1); serit(-.005, .86, .98, false, .9, 1); serit(.045, .86, .98, true, .8, .9); } else { serit(0, .04, .98, false, .9, 1); serit(.035, .04, .98, true, .5, .8); } kapak(-.012, .05, .99, 1); serit(-.012, .95, .99, false, 1, 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('ao', new T.Float32BufferAttribute(a, 4)); g.setIndex(I); return g;
};
/* yakındaki balkonların gölgesi: tek küçük örnek kümesi */
let balG = null; const balM = [1e9, 0];
C.balkonGolge = (x, z) => {
  if (Math.hypot(x - balM[0], z - balM[1]) < 12 || !M.balkon) return; balM[0] = x; balM[1] = z;
  if (!balG) { const g = new T.InstancedBufferGeometry(), b = C.balkonGeo(0, true); g.index = b.index; g.setAttribute('position', b.attributes.position); for (const k of ['i1', 'i2']) { const a = new T.InstancedBufferAttribute(new Float32Array(4 * 360), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } balG = new T.Mesh(g, DM.balkon); balG.frustumCulled = false; C.golge.add(balG); }
  const g = balG.geometry, A = g.attributes.i1, B = g.attributes.i2; let n = 0;
  for (const s of C.sek.values()) { if (Math.abs(s.cx - x) > 330 || Math.abs(s.cz - z) > 330) continue; const d = s.balkon; for (let i = 0; i < d.length && n < 360; i += 8) if (Math.hypot(d[i] + s.ox - x, d[i + 2] + s.oz - z) < 74) { A.setXYZW(n, d[i] + s.ox, d[i + 1], d[i + 2] + s.oz, d[i + 3]); B.setXYZW(n++, d[i + 4], d[i + 5], 0, 1); } }
  g.instanceCount = n; balG.visible = n > 0; A.needsUpdate = B.needsUpdate = true;
};

/* ---- gökyüzü ---- */
C.gokKur = img => {
  const t = G.gGok.value = new T.Texture(img); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new T.ShaderMaterial({ uniforms: { gGok: G.gGok, gGokMx: G.gGokMx, gGunes: G.gGunes, gYer: G.gYer, tersP: { value: new T.Matrix4() }, gGur: G.gGur }, depthWrite: false,
    vertexShader: 'uniform mat4 tersP; varying vec3 y; void main(){ vec4 p = tersP * vec4(position.xy, 1., 1.); y = p.xyz / p.w; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `uniform sampler2D gGok; uniform float gGokMx; uniform vec3 gGunes, gYer; uniform sampler2D gGur; varying vec3 y;
      void main(){ vec3 d = normalize(y); vec2 u = vec2(atan(d.z, d.x) * .15915494 + .5, 1. - acos(clamp(d.y, .002, 1.)) * .63661977);
        vec3 c = texture2D(gGok, u).rgb * gGokMx; float s = dot(d, gGunes); c += vec3(1., .93, .8) * (smoothstep(.99995, .99998, s) * 60. + pow(max(s, 0.), 1400.) * 5. + pow(max(s, 0.), 90.) * .35);
        c += (texture2D(gGur, gl_FragCoord.xy / 256.).b - .5) * .006; gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = C.gok = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 900; o.onBeforeRender = (r, s, k) => { const v = k.matrixWorldInverse.clone(); v.setPosition(0, 0, 0); m.uniforms.tersP.value.multiplyMatrices(k.projectionMatrix, v).invert(); }; C.sahne.add(o);
};
/* yansıma ortamı: gökyüzü + zemin + ufukta ağaç/bina şeridi */
C.ortamKur = () => {
  const m = new T.ShaderMaterial({ uniforms: { ...G }, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 y; void main(){ y = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D gGok; uniform float gGokMx; uniform vec3 gYer, gGunes, gE; uniform sampler2D gGur; varying vec3 y;
      void main(){ vec3 d = normalize(y); float az = atan(d.z, d.x) * .15915494 + .5; vec3 c = texture2D(gGok, vec2(az, 1. - acos(clamp(d.y, .002, 1.)) * .63661977)).rgb * gGokMx;
        c += vec3(1., .93, .8) * smoothstep(.9985, .9995, dot(d, gGunes)) * 40.;
        float ag = .035 + .05 * texture2D(gGur, vec2(az * 2., .3)).r, bi = step(.62, texture2D(gGur, vec2(floor(az * 46.) / 46., .7)).r) * (.07 + .10 * texture2D(gGur, vec2(floor(az * 46.) / 46., .1)).g);
        if (d.y < bi) c = vec3(1.15, 1.08, .98) * (.65 + .5 * step(.5, fract(d.y * 90.))) * .8; if (d.y < ag) c = vec3(.05, .07, .035) * 1.6;
        if (d.y < 0.) c = mix(gYer * .75, vec3(.16, .16, .17), smoothstep(-.05, -.35, d.y)); gl_FragColor = vec4(c, 1.); }` });
  const s = new T.Scene(), k = new T.Mesh(new T.SphereGeometry(10, 48, 24), m); s.add(k); const p = new T.PMREMGenerator(C.r); const tm = C.r.toneMapping; C.ortam = p.fromScene(s, 0, .1, 30).texture; C.r.toneMapping = tm; p.dispose(); return C.ortam;
};

/* ---- uzak zemin, dağlar, ufuk ---- */
/* büyük ağı hücrelere böl (köşeler ortak, dizin ayrı): yalnız görünen hücreler çizilir */
function bolekle(g, mat, sira, anahtar) {
  const P = g.attributes.position.array, I = g.index.array, B = new Map(), gr = new T.Group(); gr.matrixAutoUpdate = false;
  for (let q = 0; q < I.length; q += 3) { const a = 3 * I[q], k = anahtar(P[a], P[a + 2]); let L = B.get(k); if (!L) B.set(k, L = []); L.push(I[q], I[q + 1], I[q + 2]); }
  for (const L of B.values()) {
    const h = new T.BufferGeometry(), k = new T.Box3().makeEmpty(), v = new T.Vector3(); for (const ad in g.attributes) h.setAttribute(ad, g.attributes[ad]); h.setIndex(new T.BufferAttribute(P.length / 3 > 65535 ? new Uint32Array(L) : new Uint16Array(L), 1));
    for (const i of L) k.expandByPoint(v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2])); h.boundingBox = k; h.boundingSphere = k.getBoundingSphere(new T.Sphere()); const m = new T.Mesh(h, mat); m.matrixAutoUpdate = false; m.renderOrder = sira; gr.add(m);
  }
  C.sahne.add(gr); return gr;
}
const hucre = n => (x, z) => Math.floor(x / n) * 4096 + Math.floor(z / n);
C.uzakZemin = img => {
  const A = S.AR, p = new Float32Array(A.nx * A.nz * 3), n = new Float32Array(A.nx * A.nz * 3), u = new Float32Array(A.nx * A.nz * 2), I = new Uint32Array((A.nx - 1) * (A.nz - 1) * 6), e = [0, 0];
  for (let j = 0, k = 0; j < A.nz; j++) for (let i = 0; i < A.nx; i++, k++) { const x = A.x0 + i * 64, z = A.z0 + j * 64; p[3 * k] = x; p[3 * k + 1] = A.h[k] - .4; p[3 * k + 2] = z; S.egim(x, z, e); const l = Math.hypot(e[0], 1, e[1]); n[3 * k] = -e[0] / l; n[3 * k + 1] = 1 / l; n[3 * k + 2] = -e[1] / l; u[2 * k] = (x - C.X0) / (C.NX * 512); u[2 * k + 1] = 1 - (z - C.Z0) / (C.NZ * 512); }
  let q = 0; for (let j = 0; j < A.nz - 1; j++) for (let i = 0; i < A.nx - 1; i++) { const k = j * A.nx + i; I[q++] = k; I[q++] = k + A.nx + 1; I[q++] = k + 1; I[q++] = k; I[q++] = k + A.nx; I[q++] = k + A.nx + 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setIndex(new T.BufferAttribute(I, 1));
  const t = C.duzDoku(img, true); t.anisotropy = 8; const m = yama(new T.MeshLambertMaterial({ map: t }), { ad: 'uzakz', fPar: 'uniform sampler2D gYuklu; uniform vec4 gAlan;', fRenk: `if (texture2D(gYuklu, (vDunya.xz - gAlan.xy) * gAlan.zw / 512.).g > .5) discard; vec2 kn = min(vMapUv, 1. - vMapUv); vec3 dc = vec3(.39,.315,.225) * (.8 + .4 * texture2D(gGur, vDunya.xz / 900.).r); diffuseColor.rgb = mix(dc, texture2D(map, vMapUv).rgb, smoothstep(0., .004, min(kn.x, kn.y)));` });
  return C.uz = bolekle(g, m, 5, hucre(2048));
};
C.dagKur = (d, img) => {
  const r = S.Okur(S.coz(d)), W = d.NA + 1, N = d.NR + 1, p = new Float32Array(W * N * 3), u = new Float32Array(W * N * 2), I = [], [x0, x1, z0, z1] = d.kutu;
  for (let k = 0; k < N; k++) { let y = 0; const Y = []; for (let i = 0; i < d.NA; i++) Y.push(y += r.s()); for (let i = 0; i < W; i++) { const a = i / d.NA * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), b = Math.min(Math.abs(c > 0 ? x1 / Math.max(c, 1e-9) : x0 / Math.min(c, -1e-9)), Math.abs(s > 0 ? z1 / Math.max(s, 1e-9) : z0 / Math.min(s, -1e-9))), R = b * Math.pow(d.RM / b, k / d.NR), q = k * W + i; p[3 * q] = R * c; p[3 * q + 1] = Y[i % d.NA] - (k === 0 ? 12 : 0); p[3 * q + 2] = R * s; u[2 * q] = i / d.NA; u[2 * q + 1] = 1 - k / d.NR; } }
  for (let k = 0; k < d.NR; k++) for (let i = 0; i < d.NA; i++) { const q = k * W + i; I.push(q, q + W + 1, q + W, q, q + 1, q + W + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setIndex(I); g.computeVertexNormals();
  const t = C.duzDoku(img, true); t.wrapS = T.RepeatWrapping; t.anisotropy = 8;
  const m = yama(new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }), { ad: 'dag', u: { mx: { value: d.mx } }, fPar: 'uniform float mx;', fRenk: 'diffuseColor.rgb = texture2D(map, vMapUv).rgb * mx;' });
  return C.dag = bolekle(g, m, 6, (x, z) => Math.floor((Math.atan2(z, x) / Math.PI + 1) * 6 - 1e-6));
};
C.ufukCiz = q => {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(q.p, 3)); g.setAttribute('f', new T.BufferAttribute(q.f, 4)); g.setAttribute('a', new T.BufferAttribute(q.a, 4, true)); g.setAttribute('c', new T.BufferAttribute(q.c, 4, true)); g.setAttribute('sek', new T.BufferAttribute(q.s, 2)); g.setIndex(new T.BufferAttribute(q.i, 1));
  const o = C.ufuk = bolekle(g, M.ufuk, 4, hucre(1536)); for (const m of o.children) { m.position.set(C.X0, 0, C.Z0); m.updateMatrix(); } return o;
};

/* ---- sektörler ---- */
C.X0 = -4608; C.Z0 = -10496; C.NX = 22; C.NZ = 27;
C.sek = new Map(); // 'ix,iz' -> {o, ag:[mesh], golge:[mesh], durum}
const agYap = (P, ad, mat, ox, oz, kr) => { const g = new T.BufferGeometry(); for (const [k, a, n, nr] of ad) g.setAttribute(k, new T.BufferAttribute(a, n, nr)); g.setIndex(new T.BufferAttribute(P.i, 1)); g.boundingSphere = kr; const m = new T.Mesh(g, mat); m.position.set(ox, 0, oz); m.updateMatrix(); m.matrixAutoUpdate = false; return m; };
C.sektorEkle = o => {
  let y0 = 1e9, y1 = -1e9; const zp = o.zemin.p; for (let i = 1; i < zp.length; i += 3) { if (zp[i] < y0) y0 = zp[i]; if (zp[i] > y1) y1 = zp[i]; } const bp = o.bina.p; for (let i = 1; i < bp.length; i += 3) if (bp[i] > y1) y1 = bp[i];
  const kr = new T.Sphere(new T.Vector3(256, (y0 + y1 + 12) / 2, 256), Math.hypot(256, 256, (y1 + 12 - y0) / 2) + 20), k = o.ix + ',' + o.iz, s = { ix: o.ix, iz: o.iz, ox: o.ox, oz: o.oz, ag: [], golge: [], maske: o.maske, duvar: o.duvar, agac: o.agac, lamba: o.lamba, nokta: o.nokta, tabela: o.tabela, balkon: o.balkon, katT: o.katT, katD: o.katD, kr, cx: o.ox + 256, cz: o.oz + 256 };
  const z = agYap(o.zemin, [['position', o.zemin.p, 3], ['a', o.zemin.a, 4, true]], M.zemin, o.ox, o.oz, kr); z.renderOrder = 2; s.zemin = z; s.yalin = o.zemin.yalin; s.tam = o.zemin.i.length; s.ag.push(z);
  if (o.cizgi.i.length) { const c = agYap(o.cizgi, [['position', o.cizgi.p, 3], ['b', o.cizgi.b, 4, true], ['s', o.cizgi.s, 1]], M.cizgi, o.ox, o.oz, kr); c.renderOrder = 1; s.cizgi = c; s.ag.push(c); }
  if (o.bina.i.length) { const b = agYap(o.bina, [['position', o.bina.p, 3], ['f', o.bina.f, 4], ['a', o.bina.a, 4, true], ['c', o.bina.c, 4, true]], M.cephe, o.ox, o.oz, kr); s.ag.push(b); s.bina = b; s.byalin = o.bina.yalin; s.btam = o.bina.i.length; const sg = new T.BufferGeometry(); sg.setAttribute('position', b.geometry.attributes.position); sg.setIndex(b.geometry.index); sg.setDrawRange(0, s.byalin); sg.boundingSphere = kr; s.gg = sg; /* gölge: pencere ayrıntısı olmadan */ for (const g of [C.golge, C.golgeU]) { const d = new T.Mesh(sg, DM.duz); d.position.copy(b.position); d.updateMatrix(); d.matrixAutoUpdate = false; s.golge.push([g, d]); } }
  if (o.parmak.i.length) { const b = agYap(o.parmak, [['position', o.parmak.p, 3], ['f', o.parmak.f, 4], ['a', o.parmak.a, 4, true], ['c', o.parmak.c, 4, true]], M.parmak, o.ox, o.oz, kr); s.ag.push(b); s.parmak = b; }
  // çıkma balkonlar ve klimalar
  const orn = (geo, mat, dizi, k, sec) => { const v1 = [], v2 = []; for (let i = 0; i < dizi.length; i += k) { if (sec && !sec(dizi[i + 6])) continue; v1.push(dizi[i], dizi[i + 1], dizi[i + 2], dizi[i + 3]); if (k > 4) v2.push(dizi[i + 4], dizi[i + 5], dizi[i + 6], dizi[i + 7]); } if (!v1.length) return null; const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const q in geo.attributes) g.setAttribute(q, geo.attributes[q]); g.setAttribute('i1', new T.InstancedBufferAttribute(new Float32Array(v1), 4)); if (v2.length) g.setAttribute('i2', new T.InstancedBufferAttribute(new Float32Array(v2), 4)); g.instanceCount = v1.length / 4; g.boundingSphere = kr; const m = new T.Mesh(g, mat); m.position.set(o.ox, 0, o.oz); m.updateMatrix(); m.matrixAutoUpdate = false; return m; };
  C.bg = C.bg || [[C.balkonGeo(0), C.balkonGeo(0, true)], [C.balkonGeo(1), C.balkonGeo(1, true)]]; if (!C.kg) { C.kg = new T.BoxGeometry(.82, .56, .30); C.kg.translate(0, .28, .17); }
  s.balk = [0, 1].flatMap(tur => { const f = t => (t > 0 ? 1 : 0) === tur, m = orn(C.bg[tur][0], M.balkon, o.balkon, 8, f); if (!m) return []; const g = new T.InstancedBufferGeometry(), b = C.bg[tur][1]; g.index = b.index; for (const q in b.attributes) g.setAttribute(q, b.attributes[q]); g.setAttribute('i1', m.geometry.attributes.i1); g.setAttribute('i2', m.geometry.attributes.i2); g.instanceCount = m.geometry.instanceCount; g.boundingSphere = kr; const u = new T.Mesh(g, M.balkon); u.position.copy(m.position); u.updateMatrix(); u.matrixAutoUpdate = false; m.uz = 0; u.uz = 1; return [m, u]; }); s.ag.push(...s.balk); balM[0] = 1e9;
  s.klim = orn(C.kg, M.klima, o.klima, 4); if (s.klim) s.ag.push(s.klim);
  if (C.tabelaKur) C.tabelaKur(s);
  if (C.agacEkle) C.agacEkle(s);
  for (const m of s.ag) C.sahne.add(m); for (const [g, d] of s.golge) g.add(d);
  C.sek.set(k, s); yukluYaz(o.ix, o.iz, 255, o.katT.length ? 255 : 0); C.uzakGolgeBoz(); return s;
};
C.sektorSil = k => { const s = C.sek.get(k); if (!s) return; for (const m of s.ag) { C.sahne.remove(m); m.geometry.dispose(); } if (s.gg) s.gg.dispose(); for (const [g, d] of s.golge) { g.remove(d); if (d.userData.sil) d.geometry.dispose(); } if (C.tabelaSil) C.tabelaSil(s); C.sek.delete(k); yukluYaz(s.ix, s.iz, 0, 0); };
{ const t = G.gYuklu.value = new T.DataTexture(new Uint8Array(C.NX * C.NZ * 4), C.NX, C.NZ); t.magFilter = t.minFilter = T.NearestFilter; t.needsUpdate = true; G.gAlan.value.set(C.X0, C.Z0, 1 / C.NX, 1 / C.NZ); }
function yukluYaz(i, j, v, w) { const t = G.gYuklu.value, k = 4 * (j * C.NX + i); t.image.data[k] = v; t.image.data[k + 1] = w; t.needsUpdate = true; }
/* sektör ayrıntısı: uzaktakiler bordürsüz, çizgiler ve parmaklıklar yakında */
C.ayrinti = (x, z) => { const kq = C.kalite.yaricap / 1050; for (const s of C.sek.values()) { const d = Math.max(0, Math.hypot(Math.max(0, Math.abs(x - s.cx) - 256), Math.max(0, Math.abs(z - s.cz) - 256))); s.uz = d; s.zemin.geometry.setDrawRange(0, d < 230 * kq ? s.tam : s.yalin); if (s.parmak) s.parmak.visible = d < 380 * kq; if (s.bina) s.bina.geometry.setDrawRange(0, d < 420 * kq ? s.btam : s.byalin); for (const m of s.balk) m.visible = m.uz ? d >= 60 && d < C.kalite.yaricap * .5 : d < 60; if (s.klim) s.klim.visible = d < 170; if (s.tab) s.tab.visible = d < 260; if (s.kartY) s.kartY.visible = d < 150; } };

/* ---- ağaçlar: yakında gerçek ağ, uzakta 8 yönlü resim ---- */
C.model = p => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p.v, 3)); g.setAttribute('normal', new T.BufferAttribute(p.n, 3, true)); if (p.uv) g.setAttribute('uv', new T.BufferAttribute(p.uv, 2)); if (p.c) g.setAttribute('c', new T.BufferAttribute(p.c, 4, true)); g.setIndex(new T.BufferAttribute(p.i, 1)); return g; };
C.AY = 34;                               // bu uzaklıktan yakın ağaçlar gerçek ağ
C.agacKur = (parca, img) => {
  const tex = C.duzDoku(img, true); tex.flipY = false; tex.anisotropy = 4; const n = parca.length, KOL = 8, PX = 128, W = KOL * PX, HH = n * PX;
  const geo = parca.map(C.model), olcu = geo.map(g => { g.computeBoundingBox(); const b = g.boundingBox; return [Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * 1.02, b.max.y, Math.min(0, b.min.y)]; });
  // resimleri çalışma anında pişir: renk ve normal
  const rt = () => { const r = new T.WebGLRenderTarget(W, HH, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, type: T.UnsignedByteType, colorSpace: T.NoColorSpace }); return r; };
  const R1 = rt(), R2 = rt(), vs = 'attribute vec4 c; varying vec2 u; varying vec3 n; varying float ao; void main(){ u = uv; n = normalize(mat3(modelViewMatrix)*normal); ao = c.r; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const m1 = new T.ShaderMaterial({ uniforms: { t: { value: tex } }, side: T.DoubleSide, vertexShader: vs, fragmentShader: 'uniform sampler2D t; varying vec2 u; varying float ao; varying vec3 n; void main(){ vec4 k = texture2D(t,u); if (k.a<.4) discard; gl_FragColor = vec4(sqrt(k.rgb*ao), 1.); }' });
  const m2 = new T.ShaderMaterial({ uniforms: { t: { value: tex } }, side: T.DoubleSide, vertexShader: vs, fragmentShader: 'uniform sampler2D t; varying vec2 u; varying float ao; varying vec3 n; void main(){ if (texture2D(t,u).a<.4) discard; gl_FragColor = vec4(normalize(n)*.5+.5, 1.); }' });
  const sc = new T.Scene(), k = new T.OrthographicCamera(-1, 1, 1, 0, .1, 60), r = C.r, cc = new T.Color(); r.getClearColor(cc); const ca = r.getClearAlpha(), tm = r.toneMapping; r.toneMapping = T.NoToneMapping; r.autoClear = false;
  for (const [R, mt] of [[R1, m1], [R2, m2]]) {
    r.setRenderTarget(R); r.setClearColor(0, 0); r.clear();
    geo.forEach((g, i) => { const m = new T.Mesh(g, mt); sc.add(m); const [w, h, y0] = olcu[i]; k.left = -w; k.right = w; k.top = h; k.bottom = y0; k.updateProjectionMatrix(); for (let j = 0; j < KOL; j++) { const a = j / KOL * Math.PI * 2; k.position.set(Math.sin(a) * 20, 0, Math.cos(a) * 20); k.lookAt(0, 0, 0); k.updateMatrixWorld(); R.viewport.set(j * PX + 1, i * PX + 1, PX - 2, PX - 2); r.setRenderTarget(R); r.render(sc, k); } sc.remove(m); });
  }
  r.setRenderTarget(null); r.setClearColor(cc, ca); r.toneMapping = tm; r.autoClear = true;
  G.gMerkez = { value: new T.Vector3(1e9, 0, 0) };
  const u = { tI: { value: R1.texture }, tI2: { value: R2.texture }, OL: { value: olcu.map(o => new T.Vector3(...o)) }, gMerkez: G.gMerkez, AY: { value: C.AY } };
  const donus = 'float aci = fract(sin(dot(inst.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853; int tr = int(floor(inst.w / 10.)); float ol = inst.w - 10. * float(tr), hek = step(4., ol); ol -= 5. * hek;';
  const kartV = `${donus} vec3 kok = (modelMatrix * vec4(inst.xyz, 1.)).xyz; vec3 L = OL[tr]; vec3 sg = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec3 on = vec3(-sg.z, 0., sg.x);
    vec3 bak = isOrtho ? on : normalize(vec3(cameraPosition.x - kok.x, 0., cameraPosition.z - kok.z)); if (!isOrtho) { sg = vec3(bak.z, 0., -bak.x); }
    float gz = atan(bak.x, bak.z) - aci; float kl = mod(floor(gz / 6.2831853 * 8. + .5), 8.); float gen = mix(.88, 1.16, fract(aci * 3.7));
    vec3 transformed = inst.xyz + (sg * position.x * L.x * gen + vec3(0., mix(L.z, L.y, position.y), 0.)) * ol; if (distance(kok.xz, gMerkez.xz) < AY) transformed.y -= 500.;
    vIU = vec2((kl + .01 + (position.x * .5 + .5) * .98) / 8., (float(tr) + .01 + position.y * .98) / ${n}.);`;
  M.kart = yama(new T.MeshLambertMaterial({ side: T.DoubleSide, alphaToCoverage: true }), {
    ad: 'kart', u, fTanim: 'varying float vKr;\n#define GOLGE_KAY gGunes * vKr', vPar: `varying float vKr; attribute vec4 inst; uniform vec3 OL[${n}]; uniform vec3 gMerkez; uniform float AY; varying vec2 vIU; varying vec3 vSg; varying vec3 vOn; varying float vTon; varying float vHek; const bool isOrtho = false;`, vNor: 'vec3 objectNormal = vec3(0.,1.,0.);', vPos: kartV + ' vHek = hek > .5 ? transformed.y - inst.y : 9.; vKr = L.x * ol * 1.15; vSg = sg; vOn = bak; vTon = fract(aci * 9.1);',
    fPar: 'uniform sampler2D tI; uniform sampler2D tI2; varying vec2 vIU; varying vec3 vSg; varying vec3 vOn; varying float vTon; varying float vHek; vec3 kN;',
    fRenk: `vec4 k = texture2D(tI, vIU); vec2 pd = fwidth(vIU * vec2(${W}., ${HH}.)); float ek = 1. + .35 * max(0., log2(max(pd.x, pd.y))), ka = k.a * ek; ka = clamp((ka - .42) / max(fwidth(ka), .15) + .5, 0., 1.); if (ka < .1) discard; diffuseColor.a = ka;
      vec4 k2 = texture2D(tI2, vIU); vec3 nn = k2.rgb / max(k2.a, .01) * 2. - 1.; kN = normalize(normalize(vSg * nn.x + vec3(0., 1., 0.) * nn.y + vOn * nn.z) + gGunes * .5); vec3 kr = k.rgb / max(k.a, .01); diffuseColor.rgb = kr * kr * mix(vec3(.60, .56, .66), vec3(.88, .74, .80), vTon); if (vHek < 1.2) diffuseColor.rgb = vec3(.62, .61, .57);`,
    fNor: 'normal = normalize((viewMatrix * vec4(kN, 0.)).xyz);',
    fSon: '{ vec3 vd = normalize(vDunya - cameraPosition); float g = max(dot(vd, gGunes), 0.); outgoingLight += diffuseColor.rgb * gE * .3183 * ((g * g * .55 + .06) * gGolge + .2 * (1. - gGolge)); }'
  });
  const kartGolge = mk => new T.ShaderMaterial({ uniforms: { ...u, gMerkez: mk }, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, vertexShader: `attribute vec4 inst; uniform vec3 OL[${n}]; uniform vec3 gMerkez; uniform float AY; varying vec2 vIU; const bool isOrtho = true; void main(){ ${kartV} gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.); }`, fragmentShader: 'uniform sampler2D tI; varying vec2 vIU; void main(){ if (textureLod(tI, vIU, 0.).a < .4) discard; gl_FragColor = vec4(1.); }' });
  DM.kart = kartGolge({ value: new T.Vector3(1e9, 0, 0) }); DM.kartY = kartGolge(G.gMerkez); // yakın haritada, gerçek ağ olan ağaçlar atlanır
  C.kartGeo = new T.BufferGeometry(); C.kartGeo.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); C.kartGeo.setIndex([0, 1, 2, 0, 2, 3]);
  // yakın ağaç ağları
  const govV = `${donus} float ca = cos(aci), sa = sin(aci); mat3 dn = mat3(ca, 0., -sa, 0., 1., 0., sa, 0., ca); float gen = mix(.88, 1.16, fract(aci * 3.7));`;
  M.agac = yama(new T.MeshLambertMaterial({ side: T.DoubleSide, alphaToCoverage: true }), {
    ad: 'agac', fTanim: '#define GOLGE_KAY gGunes * .3', u: { tA: { value: tex } }, vPar: 'attribute vec4 inst; attribute vec4 c; varying vec2 vAU; varying vec2 vAo; varying vec3 vWN; varying float vTon; varying float vHek;', vNor: govV + ' vec3 objectNormal = dn * normal; vWN = objectNormal;',
    vPos: 'vec3 pp = position; float sl = sin(gZaman * 1.3 + inst.x * .21 + position.y * .6) * .012 + sin(gZaman * 3.1 + position.x * 2.3 + inst.z) * .006; pp.xz += sl * position.y * c.a; vec3 transformed = dn * (pp * vec3(gen, 1., gen)) * ol + inst.xyz; vAU = uv; vAo = vec2(c.r, c.a); vTon = fract(aci * 9.1); vHek = hek > .5 ? position.y * ol : 9.;',
    fPar: 'uniform sampler2D tA; varying vec2 vAU; varying vec2 vAo; varying vec3 vWN; varying float vTon; varying float vHek;',
    fRenk: 'vec4 k = texture2D(tA, vAU); vec2 pd = fwidth(vAU * 1024.); float ka = k.a * (1. + .3 * max(0., log2(max(pd.x, pd.y)))); ka = clamp((ka - .45) / max(fwidth(ka), .1) + .5, 0., 1.); if (ka < .1) discard; diffuseColor.a = ka; diffuseColor.rgb = k.rgb * vAo.x * mix(vec3(.60, .56, .66), vec3(.88, .74, .80), vTon); if (vHek < 1.2 && vAo.y < .25) diffuseColor.rgb = vec3(.66, .65, .61) * vAo.x * (.72 + 1.1 * dot(k.rgb, vec3(.33)));',
    fNor: 'normal = normalize((viewMatrix * vec4(normalize(vWN) + gGunes * .5 * vAo.y, 0.)).xyz);',
    fSon: '{ vec3 vd = normalize(vDunya - cameraPosition); float g = max(dot(vd, gGunes), 0.); outgoingLight += diffuseColor.rgb * gE * .3183 * ((g * g * .55 + .06) * gGolge + .2 * (1. - gGolge)) * vAo.y; }'
  });
  M.agac.uniforms = {}; const oc = M.agac.onBeforeCompile; M.agac.onBeforeCompile = s => { oc(s); s.vertexShader = 'uniform float gZaman;\n' + s.vertexShader; };
  DM.agac = new T.ShaderMaterial({ uniforms: { tA: { value: tex }, gZaman: G.gZaman }, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3, vertexShader: `attribute vec4 inst; varying vec2 vAU; void main(){ ${govV} vec3 p = dn * (position * vec3(gen, 1., gen)) * ol + inst.xyz; vAU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, fragmentShader: 'uniform sampler2D tA; varying vec2 vAU; void main(){ if (texture2D(tA, vAU).a < .45) discard; gl_FragColor = vec4(1.); }' });
  C.yakinAgac = geo.map(g => { const q = new T.InstancedBufferGeometry(); q.index = g.index; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); const a = new T.InstancedBufferAttribute(new Float32Array(4 * 160), 4); a.setUsage(T.DynamicDrawUsage); q.setAttribute('inst', a); q.instanceCount = 0; const m = new T.Mesh(q, M.agac), d = new T.Mesh(q, DM.agac); m.frustumCulled = d.frustumCulled = false; m.matrixAutoUpdate = d.matrixAutoUpdate = false; C.sahne.add(m); C.golge.add(d); return { q, a }; });
  C.agacEkle = agacEkle; for (const s of C.sek.values()) { agacEkle(s, true); } return R1;
};
function agacEkle(s, sonra) {
  if (!s.agac.length || s.kart) return; const q = new T.InstancedBufferGeometry(); q.index = C.kartGeo.index; q.setAttribute('position', C.kartGeo.attributes.position); q.setAttribute('inst', new T.InstancedBufferAttribute(s.agac, 4)); q.instanceCount = s.agac.length / 4; q.boundingSphere = s.kr;
  const yap = mt => { const m = new T.Mesh(q, mt); m.position.set(s.ox, 0, s.oz); m.updateMatrix(); m.matrixAutoUpdate = false; return m; };
  s.kart = yap(M.kart); s.kart.renderOrder = 3; s.ag.push(s.kart); const d = yap(DM.kart), dy = s.kartY = yap(DM.kartY); s.golge.push([C.golgeU, d], [C.golge, dy]); if (sonra) { C.sahne.add(s.kart); C.golgeU.add(d); C.golge.add(dy); }
}
C.agacYakin = (x, z) => {                // yakındaki ağaçları gerçek ağ listesine topla
  if (!C.yakinAgac) return; const n = C.yakinAgac.map(() => 0), R = C.AY; C.engelAgac = [];
  for (const s of C.sek.values()) { if (Math.abs(x - s.cx) > 256 + R || Math.abs(z - s.cz) > 256 + R) continue; const a = s.agac, lx = x - s.ox, lz = z - s.oz; for (let i = 0; i < a.length; i += 4) { const dx = a[i] - lx, dz = a[i + 2] - lz; if (dx * dx + dz * dz > R * R) continue; const t = Math.floor(a[i + 3] / 10), k = C.yakinAgac[t]; if (t !== 4 && t !== 7) C.engelAgac.push(s.ox + a[i], s.oz + a[i + 2]); if (n[t] < 160) { k.a.array.set([s.ox + a[i], a[i + 1], s.oz + a[i + 2], a[i + 3]], 4 * n[t]++); } } }
  C.yakinAgac.forEach((k, t) => { k.q.instanceCount = n[t]; k.a.needsUpdate = true; }); G.gMerkez.value.set(x, 0, z);
};
})();
