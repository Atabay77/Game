/* Aşgabat sürüjisi – adamlar: türkmen eşikli modeller, kemik hereketleri (ekran kartynda), köp adam bir çyzgyda. */
(function () {
'use strict';
const T = THREE, C = CIZIM, S = SEHIR, NB = 26, D = Math.PI / 180, cos = Math.cos, sin = Math.sin;
/* kemikler: 0 leğen 1-3 omurga 4 boyun 5 baş 6-9 sol kol 10-13 sağ kol 14-17 sol bacak 18-21 sağ bacak 22-25 etek */
const UST = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20, 0, 0, 22, 23], LU = 7, LF = 8, RU = 11, RF = 12, LT = 14, LS = 15, LA = 16, LP = 17, RT = 18, RS = 19, RA = 20, RP = 21;
const tepe = (p, m, w) => { let d = Math.abs(p - m); d = Math.min(d, 1 - d) / w; return Math.exp(-d * d); }, ara = (p, L) => { for (let i = 1; i < L.length; i++) if (p <= L[i][0]) { const a = L[i - 1], b = L[i], t = (p - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * s; } return L[L.length - 1][1]; };
const TABAN = [[0, -18], [.08, 0], [.42, 0], [.60, 36], [.72, 24], [.90, -6], [1, -18]];
/* klip: [kare sayısı, süre sn, poz(t, k) -> {r: {kemik: [x,y,z] derece}, n: {kemik: dünya yönü}, dy}] ; k: kadın */
const yan = (th, fl, d = .13) => s => [[s * d, -cos(th * D), sin(th * D)], [s * (d - .05), -cos((th + fl) * D), sin((th + fl) * D)]];
function kollar(n, sol, sag) { const a = sol(1), b = sag(-1); n[LU] = a[0]; n[LF] = a[1]; n[RU] = b[0]; n[RF] = b[1]; }
const adim = (r, p, T_, S_, A_, P_, E_, Ea, g, diz) => { const th = (22 * cos(2 * Math.PI * p) + 4) * g, kn = 6 + 12 * tepe(p, .14, .09) + diz * tepe(p, .73, .13), fp = ara(p, TABAN); r[T_] = [-th, 0, 0]; r[S_] = [kn, 0, 0]; r[A_] = [fp + th - kn, 0, 0]; r[P_] = [p > .42 && p < .62 ? -Math.max(0, fp) * .8 : 0, 0, 0]; r[E_] = [-th * .82, 0, 0]; r[Ea] = [Math.max(kn * .62 + Math.min(0, th) * .2, 0), 0, 0]; };
const KLIP = {
  dur: [80, 4, (t, k) => { const a = 2 * Math.PI * t, w = 1.3 * sin(a), r = { 0: [0, 0, w], 14: [0, 0, -w], 18: [0, 0, -w], 2: [1 + .8 * sin(2 * a), 0, -w * .8], 5: [2 * sin(2 * a), 20 * sin(a + .6), 0] }, n = {}; if (k) { n[LU] = [.24, -.93, .24]; n[LF] = [-.60, -.34 + .02 * sin(2 * a), .72]; n[RU] = [-.24, -.93, .22]; n[RF] = [.60, -.28 + .02 * sin(2 * a), .72]; } else kollar(n, yan(2, 12), yan(4, 16)); return { r, n }; }],
  telefon: [60, 4, (t, k) => { const a = 2 * Math.PI * t, r = { 2: [6, 0, 0], 5: [24 + 2 * sin(a), -8 + 3 * sin(a), 0] }, n = {}; kollar(n, yan(2, 14), yan(4, 16)); n[RU] = [-.20, -.86, .42]; n[RF] = [.26, .30 + .02 * sin(6 * a), .88]; return { r, n }; }],
  yore: [36, 1.1, (t, k) => { const a = 2 * Math.PI * t, g = k ? .80 : 1, c = cos(a), r = { 0: [0, -5 * c * g, 1.6 * sin(a)], 2: [3, 9 * c * g, 0], 3: [0, 3 * c * g, 0], 5: [-2, -7 * c * g, 0] }, n = {}, d = k ? 34 : 56; adim(r, t, LT, LS, LA, LP, 22, 24, g, d); adim(r, (t + .5) % 1, RT, RS, RA, RP, 23, 25, g, d); const s = 21 * c * g; kollar(n, yan(3 - s, 14 + Math.max(0, -s) * .7), yan(3 + s, 14 + Math.max(0, s) * .7)); return { r, n }; }],
  ylga: [24, .62, (t, k) => { const a = 2 * Math.PI * t, r = { 0: [6, -8 * cos(a), 0], 2: [6, 14 * cos(a), 0], 5: [-10, -6 * cos(a), 0] }, n = {}; for (const [p, T_, S_, A_, E_, Ea] of [[t, LT, LS, LA, 22, 24], [(t + .5) % 1, RT, RS, RA, 23, 25]]) { const th = 40 * cos(2 * Math.PI * p) + 12, kn = 14 + 16 * tepe(p, .12, .09) + 84 * tepe(p, .70, .15); r[T_] = [-th, 0, 0]; r[S_] = [kn, 0, 0]; r[A_] = [10 + 22 * tepe(p, .45, .1), 0, 0]; r[E_] = [-th * .8, 0, 0]; r[Ea] = [kn * .7, 0, 0]; } const s = 36 * cos(a); kollar(n, yan(-s, 78), yan(s, 78)); return { r, n, dy: .05 * Math.max(0, sin(2 * a - .6)) }; }],
  el: [60, 2, (t, k) => { const a = 2 * Math.PI * t, w = sin(2 * a), r = { 0: [0, 0, -1.5], 2: [3, 6, 3], 5: [0, -6 + 4 * sin(a), 0] }, n = {}; kollar(n, yan(2, 14), yan(2, 14)); n[RU] = [-.72, .16 + .10 * w, .60]; n[RF] = [-.46, .52 + .34 * w, .70]; return { r, n }; }],
  hayys: [80, 3.2, (t, k) => { const a = 2 * Math.PI * t, w = sin(2 * a), r = { 1: [6, 0, 0], 2: [5 + 2 * w, 3 * sin(a), 0], 5: [4 + 6 * w, 8 * sin(a), 7 * sin(a)] }, n = {}; n[LU] = [.26, -.86, .42]; n[LF] = [-.34, .34 + .10 * w, .86]; n[RU] = [-.26, -.86, .42]; n[RF] = [.34, .34 + .10 * w, .86]; return { r, n }; }],
  geples: [90, 4.5, (t, k) => { const a = 2 * Math.PI * t, w = sin(3 * a), r = { 2: [2, 5 * sin(a), 0], 5: [3 * sin(4 * a), 12 * sin(a), 3 * sin(2 * a)] }, n = {}; kollar(n, yan(3, 14), yan(3, 14)); n[RU] = [-.28, -.90, .30]; n[RF] = [-.14 + .22 * sin(2 * a), .06 + .24 * w, .94]; return { r, n }; }],
  otur: [60, 4, (t, k) => { const a = 2 * Math.PI * t, r = { 2: [3 + sin(a), 0, 0], 5: [2, 24 * sin(a), 0], 14: [-85, 4, 0], 15: [83, 0, 0], 18: [-85, -4, 0], 19: [83, 0, 0], 22: [-80, 3, 0], 23: [-80, -3, 0], 24: [80, 0, 0], 25: [80, 0, 0] }, n = {}; n[LU] = [.16, -.86, .46]; n[LF] = [-.16, -.36, .92]; n[RU] = [-.16, -.86, .46]; n[RF] = [.16, -.36, .92]; return { r, n }; }],
  radar: [60, 4, (t, k) => { const a = 2 * Math.PI * t, r = { 2: [2, 5 * sin(a), 0], 5: [4, 0, -5] }, n = {}; n[RU] = [-.10, -.30, .95]; n[RF] = [.24, .22, .94]; n[LU] = [.12, -.52, .84]; n[LF] = [-.52, .22, .82]; return { r, n }; }],
  sakla: [40, 1.2, (t, k) => { const a = 2 * Math.PI * t, w = sin(a), r = { 2: [2, 6, 0], 5: [0, -6, 0] }, n = {}; kollar(n, yan(2, 14), yan(2, 14)); n[LU] = [.42, .10, .90]; n[LF] = [.10, .55, .82]; n[RU] = [-.66, .30 + .22 * w, .66]; n[RF] = [-.52, .46 + .34 * w, .70]; return { r, n }; }],
  boks: [40, 1.4, (t, k) => { const a = 2 * Math.PI * t, w = Math.max(0, sin(a)), q = 26 * Math.max(0, sin(a + Math.PI)), r = { 14: [-q, 0, 3], 15: [2 * q, 0, 0], 16: [-q, 0, 0], 18: [-q, 0, -3], 19: [2 * q, 0, 0], 20: [-q, 0, 0], 22: [-q, 0, 0], 23: [-q, 0, 0], 24: [q, 0, 0], 25: [q, 0, 0], 5: [-8, 0, 0] }, n = {}; n[LU] = [.62, .20 + .60 * w, .30]; n[LF] = [.42, .60 + .30 * w, .32]; n[RU] = [-.62, .20 + .60 * w, .30]; n[RF] = [-.42, .60 + .30 * w, .32]; return { r, n, dy: .26 * w }; }],
  supur: [60, 2.2, (t, k) => { const a = 2 * Math.PI * t, w = sin(a), r = { 1: [14, 8 * w, 0], 2: [12, 14 * w, 0], 5: [6, -12 * w, 0], 14: [-6, 0, 0], 15: [10, 0, 0], 18: [4, 0, 0], 19: [4, 0, 0] }, n = {}; n[LU] = [.10 + .22 * w, -.70, .62]; n[LF] = [-.20 + .36 * w, -.62, .68]; n[RU] = [-.20 + .22 * w, -.84, .42]; n[RF] = [.10 + .36 * w, -.44, .82]; return { r, n }; }]
};
const SIRA = {}; let KARE = 0; for (const k in KLIP) { SIRA[k] = [KARE, KLIP[k][0], KLIP[k][1]]; KARE += KLIP[k][0]; }

/* ---- 3x3 yardımcılar (satır düzeni) ---- */
const carp = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[3 * i + j] = a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]; return o; }, vur = (a, v) => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
const euler = ([x, y, z]) => { const a = cos(x * D), b = sin(x * D), c = cos(y * D), d = sin(y * D), e = cos(z * D), f = sin(z * D); return carp([c, 0, d, 0, 1, 0, -d, 0, c], carp([1, 0, 0, 0, a, -b, 0, b, a], [e, -f, 0, f, e, 0, 0, 0, 1])); };
const boylu = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
function kisa(a, b) { a = boylu(a); b = boylu(b); const v = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], k = 1 / (1 + Math.max(c, -.999)), [x, y, z] = v; return [x * x * k + c, x * y * k - z, x * z * k + y, y * x * k + z, y * y * k + c, y * z * k - x, z * x * k - y, z * y * k + x, z * z * k + c]; }
const COCUK_KEMIK = { 7: 8, 8: 9, 11: 12, 12: 13 };
/* her tür için kemik matrisleri dokusu: satır = kare, sütun = kemik x 3 */
function pisir(ek, kadin) {
  const d = new Float32Array(NB * 3 * 4 * KARE); let sat = 0;
  for (const ad in KLIP) { const [n, , f] = KLIP[ad]; for (let i = 0; i < n; i++, sat++) {
    const p = f(i / n, kadin), R = [], X = []; for (let b = 0; b < NB; b++) {
      const u = UST[b], ru = u < 0 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : R[u]; let m = ru; if (p.n && p.n[b]) { const c = ek[COCUK_KEMIK[b]], a = [c[0] - ek[b][0], c[1] - ek[b][1], c[2] - ek[b][2]]; m = carp(kisa(vur(ru, a), p.n[b]), ru); } else if (p.r && p.r[b]) m = carp(ru, euler(p.r[b]));
      R[b] = m; X[b] = u < 0 ? ek[b].slice() : vur(ru, [ek[b][0] - ek[u][0], ek[b][1] - ek[u][1], ek[b][2] - ek[u][2]]).map((q, j) => q + X[u][j]);
    }
    let en = 9; for (const [a, t] of [[LA, LP], [RA, RP]]) { const h = vur(R[a], [0, -ek[a][1], -.05]), q = vur(R[t], [0, -ek[t][1], .08]); en = Math.min(en, X[a][1] + h[1], X[t][1] + q[1]); } const dy = (p.dy || 0) - en; // en alçak ayak yere değsin
    for (let b = 0; b < NB; b++) { const m = R[b], v = vur(m, ek[b]), o = sat * NB * 12 + b * 12; for (let j = 0; j < 3; j++) { d[o + 4 * j] = m[3 * j]; d[o + 4 * j + 1] = m[3 * j + 1]; d[o + 4 * j + 2] = m[3 * j + 2]; d[o + 4 * j + 3] = X[b][j] - v[j] + (j === 1 ? dy : 0); } }
  } }
  const t = new T.DataTexture(d, NB * 3, KARE, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t;
}

/* ---- çizim ---- */
const VP = `attribute vec3 kb; attribute vec3 kw; attribute vec4 iP; attribute vec4 iQ; attribute vec4 iR; uniform highp sampler2D tK; varying vec2 vU; varying vec3 vT;
  void adam(out vec3 p, out vec3 n) { int r = int(iQ.x + .5); vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.); for (int i = 0; i < 3; i++) { float w = kw[i]; if (w > 0.) { int k = int(kb[i] + .5) * 3; a += texelFetch(tK, ivec2(k, r), 0) * w; b += texelFetch(tK, ivec2(k + 1, r), 0) * w; c += texelFetch(tK, ivec2(k + 2, r), 0) * w; } }
    vec4 q = vec4(position, 1.); p = vec3(dot(a, q), dot(b, q), dot(c, q)) * iQ.y; n = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)); float e = cos(iP.w), s = sin(iP.w); mat3 Y = mat3(e, 0., -s, 0., 1., 0., s, 0., e); p = Y * p + iP.xyz; n = normalize(Y * n); }`;
const TIP = { talypgyz: { k: 1 }, okgyz: { k: 1, c: 1 }, ayal: { k: 1, renk: [[.62, .10, .16], [.10, .34, .52], [.42, .12, .44], [.08, .42, .34], [.70, .32, .10], [.16, .18, .48]] }, gyz: { k: 1, renk: [[.86, .30, .42], [.20, .52, .62], [.72, .60, .30], [.52, .30, .62]] }, ene: { k: 1, renk: [[.34, .20, .22], [.20, .26, .30], [.36, .28, .18]] }, talyp: {}, okoglan: { c: 1 }, erkek: { renk: [[1, 1, 1], [.62, .74, .92], [.86, .82, .74], [.72, .78, .74]] }, erkek2: { renk: [[1, 1, 1], [.50, .62, .80], [.40, .42, .48], [.78, .66, .58]] }, yasuly: {}, erkek3: {}, polis: {} };
const AK = [1, 1, 1]; let hepsi = [];
function kume(parca, en, mal, gm) {
  const P = parca[0], K = parca[1], q = new T.InstancedBufferGeometry(); q.setAttribute('position', new T.BufferAttribute(P.v, 3)); q.setAttribute('normal', new T.BufferAttribute(P.n, 3, true)); q.setAttribute('uv', new T.BufferAttribute(P.uv, 2)); q.setIndex(new T.BufferAttribute(P.i, 1));
  q.setAttribute('kb', new T.BufferAttribute(Uint8Array.from(K.v, Math.round), 3)); const w = new Uint8Array(K.v.length); for (let i = 0; i < K.c.length / 4; i++) for (let j = 0; j < 3; j++) w[3 * i + j] = K.c[4 * i + j]; q.setAttribute('kw', new T.BufferAttribute(w, 3, true));
  const at = ['iP', 'iQ', 'iR'].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(4 * en), 4); a.setUsage(T.DynamicDrawUsage); q.setAttribute(k, a); return a; }); q.instanceCount = 0; const L = [];
  const kat = (m, s) => { const o = new T.Mesh(q, m); o.frustumCulled = false; o.matrixAutoUpdate = false; s.add(o); L.push(o); }; if (mal) kat(mal, C.sahne); if (gm) kat(gm, C.golge);
  let n = 0; return { sifirla() { n = 0; }, ekle(x, y, z, a, r, s, t) { if (n >= en) return; at[0].setXYZW(n, x, y, z, a); at[1].setXYZW(n, r, s, 0, 0); at[2].setXYZW(n, t[0], t[1], t[2], 0); n++; }, bitir() { q.instanceCount = n; for (const o of L) o.visible = n > 0; if (n) for (const a of at) { a.clearUpdateRanges(); a.addUpdateRange(0, 4 * n); a.needsUpdate = true; } } };
}
async function yukle(ad) {
  const t = TIP[ad]; if (t.soz) return t.soz; return t.soz = (async () => {
    const [v, img] = await Promise.all([INDIR(`veri/insan_${ad}.json`, 'json'), INDIR(`doku/insan_${ad}.webp`, 'blob').then(b => C.resim(ad, b))]), P = S.agCoz(v), tex = C.duzDoku(img, true); tex.flipY = false;
    const u = { tK: { value: pisir(v.ek, !!t.k) }, tD: { value: tex } }, mal = C.yama(new T.MeshLambertMaterial(), { ad: 'adam', u, vPar: VP, vNor: 'vec3 pp, objectNormal; adam(pp, objectNormal); vU = uv; vT = iR.rgb;', vPos: 'vec3 transformed = pp;', fPar: 'uniform sampler2D tD; varying vec2 vU; varying vec3 vT;', fRenk: 'vec4 d_ = texture2D(tD, vU); diffuseColor.rgb = d_.rgb * mix(vec3(1.), vT, clamp((1. - d_.a) * 2.22, 0., 1.));' });
    const gm = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, vertexShader: VP + '\nvoid main(){ vec3 p, n; adam(p, n); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' });
    t.yakin = kume(P.slice(0, 2), 14, mal); t.uzak = kume(P.slice(2, 4), 30, mal); t.golge = kume(P.slice(2, 4), 20, null, gm); t.var = true; hepsi.push(t);
  })().catch(h => { t.soz = null; console.warn(h); });
}
const kon = new T.Vector3(), don = new T.Vector3();
window.INSAN = {
  TIP, KLIP, yukle, kur: () => Promise.all(['erkek', 'ayal', 'talypgyz', 'talyp', 'polis'].map(yukle)), arkada: async () => { for (const a in TIP) { await yukle(a); await new Promise(o => setTimeout(o, 300)); } },
  sifirla() { for (const t of hepsi) { t.yakin.sifirla(); t.uzak.sifirla(); t.golge.sifirla(); } kon.copy(C.kam.position); C.kam.getWorldDirection(don); },
  /* ad, yer, yön (motor yönü h), klip, geçen süre (sn; yürürken yol/adım), renk no, boy */
  ekle(ad, x, y, z, h, klip, s, renk = 0, boy = 1) {
    const t = TIP[ad]; if (!t.var) { yukle(ad); return; } const dx = x - kon.x, dz = z - kon.z, m = Math.hypot(dx, dz); if (m > 170) return; const k = SIRA[klip] || SIRA.dur, f = s / k[2], r = k[0] + Math.floor((f - Math.floor(f)) * k[1]) % k[1], c = t.renk ? t.renk[renk % t.renk.length] : AK, a = h + Math.PI;
    if (m < 45) t.golge.ekle(x, y, z, a, r, boy, c); if (!INSAN.elemesiz && m > 4 && dx * don.x + dz * don.z < m * .25) return; (m < (C.kalite.adam || 26) ? t.yakin : t.uzak).ekle(x, y, z, a, r, boy, c);
  },
  bitir() { for (const t of hepsi) { t.yakin.bitir(); t.uzak.bitir(); t.golge.bitir(); } },
  /* heýkel üçin: bir pozada doňdurylan ýönekeý ag {v, n, i} (n: -127..127) */
  async heykel(ad, klip, f) {
    const v = await INDIR(`veri/insan_${ad}.json`, 'json'), P = S.agCoz(v), A = P[2], K = P[3], d = pisir(v.ek, !!TIP[ad].k).image.data, sat = SIRA[klip][0] + Math.floor(f * SIRA[klip][1]), V = new Float32Array(A.v.length), N = new Int8Array(A.v.length);
    for (let i = 0; i < V.length / 3; i++) for (let j = 0; j < 3; j++) { const w = K.c[4 * i + j] / 255; if (!w) continue; const o = sat * NB * 12 + Math.round(K.v[3 * i + j]) * 12; for (let r = 0; r < 3; r++) { const q = o + 4 * r; V[3 * i + r] += w * (d[q] * A.v[3 * i] + d[q + 1] * A.v[3 * i + 1] + d[q + 2] * A.v[3 * i + 2] + d[q + 3]); N[3 * i + r] += w * (d[q] * A.n[3 * i] + d[q + 1] * A.n[3 * i + 1] + d[q + 2] * A.n[3 * i + 2]); } }
    return { v: V, n: N, i: A.i };
  }
};
})();
