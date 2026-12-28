/* Aşgabat sürüjisi – araba parky: modeller, AG belgileri, trafikdäki we oýunçynyň maşyny. */
(function () {
'use strict';
const T = THREE, C = CIZIM, M = C.M, S = SEHIR, F = window.FILO = {};
/* ad, görünýän ady, bahasy (manat), 0–100 (s), iň ýokary tizlik (km/sag), trafikde ýygylyk */
const L = [
  ['vaz2107', 'Lada VAZ-2107', 0, 17, 150, 4], ['vaz2106', 'Lada VAZ-2106', 800, 17.5, 145, 2], ['niva', 'Lada Niva', 1500, 18, 137, 2], ['corolla', 'Toyota Corolla', 2500, 11.5, 175, 9],
  ['cclass', 'Mercedes-Benz C-Class', 3000, 11, 203, 2], ['lancer', 'Mitsubishi Lancer', 3500, 10.4, 190, 3], ['cruze', 'Chevrolet Cruze', 4200, 10.8, 190, 3], ['chr', 'Toyota C-HR', 6000, 10, 185, 2], ['optima', 'Kia Optima', 6500, 8.9, 210, 5],
  ['altima', 'Nissan Altima', 7000, 8, 210, 4], ['sportage', 'Kia Sportage', 7500, 9.6, 188, 3], ['civic', 'Honda Civic', 7800, 8.2, 200, 3], ['malibu', 'Chevrolet Malibu', 8000, 8.2, 220, 3], ['tucson', 'Hyundai Tucson', 8500, 9.4, 192, 4],
  ['accord', 'Honda Accord', 9000, 7.4, 215, 2], ['rav4', 'Toyota RAV4', 10000, 8.6, 190, 5], ['k5', 'Kia K5', 11500, 7.9, 215, 4], ['camry', 'Toyota Camry', 13000, 7.2, 218, 20], ['4runner', 'Toyota 4Runner', 14000, 8.4, 180, 3], ['tacoma', 'Toyota Tacoma', 15500, 8.1, 180, 2],
  ['es', 'Lexus ES', 17000, 7.1, 220, 5], ['rx', 'Lexus RX', 19000, 7.7, 205, 4], ['bmw3', 'BMW 3 Series', 20000, 5.9, 245, 2], ['bmw5', 'BMW 5 Series', 22000, 5.8, 250, 3], ['eclass', 'Mercedes-Benz E-Class', 23000, 6.2, 245, 4],
  ['tahoe', 'Chevrolet Tahoe', 24000, 7.3, 190, 1], ['tundra', 'Toyota Tundra', 25000, 6.9, 180, 1], ['patrol', 'Nissan Patrol', 26000, 6.8, 210, 2], ['q7', 'Audi Q7', 28000, 6.3, 240, 1], ['lc200', 'Toyota Land Cruiser', 32000, 7.2, 210, 6],
  ['x5', 'BMW X5', 34000, 5.6, 243, 3], ['bmw7', 'BMW 7 Series', 38000, 5, 250, 1], ['a8', 'Audi A8', 42000, 5.6, 250, 1], ['gls', 'Mercedes-Benz GLS', 46000, 6.1, 240, 1], ['a6', 'Audi A6 (RS6)', 48000, 4.2, 250, 1],
  ['sclass', 'Mercedes-Benz S-Class', 52000, 4.8, 250, 1], ['gklas', 'Mercedes-Benz G-Class', 65000, 5.4, 220, 1],
  ['taksi', 'Taksi', -1, 11.5, 175, 7], ['otobus', 'Awtobus', -1, 26, 85, 0], ['polis', 'Polisiýa', -1, 7.2, 218, 0]
];
F.L = L.map(([ad, isim, fiyat, t100, azami, sik], i) => ({ i, ad, isim, fiyat, t100, azami, sik, d: null })); F.bul = ad => F.L.find(t => t.ad === ad);
const ILK = ['camry', 'corolla', 'taksi', 'lc200', 'vaz2107', 'es'];
const RENK = [[.80, .80, .79, 9], [.78, .78, .76, 4], [.80, .79, .77, 3], [.52, .54, .56, 3], [.60, .61, .62, 2], [.62, .54, .40, 1], [.70, .66, .56, 1], [.30, .34, .40, .6], [.34, .06, .06, .3]], RT = RENK.reduce((s, r) => s + r[3], 0);
F.renk = () => { let q = Math.random() * RT; for (const r of RENK) if ((q -= r[3]) <= 0) return r; return RENK[0]; };

/* ---- belgiler: ak, "AB 1234 AG" ---- */
const PN = 80, KOL = 4, SAT = 20, PW = 256, PH = 51; let pt = null, pk = null, pg = null;
const HARF = 'ABCDEHKMOPTX', ras = n => Math.random() * n | 0; F.belgi = () => HARF[ras(12)] + HARF[ras(12)] + ' ' + String(1000 + ras(9000)) + ' AG';
function belgiCiz(x, bx, by, yazi) {
  x.save(); x.translate(bx, by); x.fillStyle = '#f4f5f2'; x.fillRect(0, 0, PW, PH); x.strokeStyle = '#17181a'; x.lineWidth = 2.5; x.strokeRect(3, 3, PW - 6, PH - 6);
  x.drawImage(F.bayrakK, 9, 9, 24, 16); x.fillStyle = '#17181a'; x.font = '700 14px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('TM', 21, 41); x.fillRect(38, 6, 1.5, PH - 12);
  const [a, b, c] = yazi.split(' '); x.font = '700 40px "Arial Narrow", "Roboto Condensed", Arial, sans-serif'; const w = x.measureText(a + b + c).width, k = Math.min(1, 182 / w); x.save(); x.translate(144, 40); x.scale(k, 1); x.fillText(a + ' ' + b + ' ' + c, 0, 0); x.restore(); x.restore();
}
F.belgiKur = () => {
  F.bayrakK = C.bayrakCiz(96); pk = document.createElement('canvas'); pk.width = KOL * PW; pk.height = 1024; const x = pk.getContext('2d'); F.yazi = [];
  for (let i = 0; i < PN; i++) { F.yazi.push(F.belgi()); belgiCiz(x, (i % KOL) * PW, (i / KOL | 0) * PH, F.yazi[i]); }
  pt = new T.CanvasTexture(pk); pt.colorSpace = T.SRGBColorSpace; pt.anisotropy = 8; pt.flipY = false;
  const q = new T.InstancedBufferGeometry(), g = new T.PlaneGeometry(1, 1); q.index = g.index; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); const N = C.pc ? 360 : 120, at = ['iP', 'iQ', 'iR'].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(4 * N), 4); a.setUsage(T.DynamicDrawUsage); q.setAttribute(k, a); return a; }); q.instanceCount = 0;
  const m = C.yama({ map: pt }, { ad: 'belgi', vPar: `attribute vec4 iP, iQ, iR; mat3 eks(vec3 a) { float y = a.x, p = a.y, r = a.z; mat3 Y = mat3(cos(y),0.,-sin(y), 0.,1.,0., sin(y),0.,cos(y)); mat3 P = mat3(1.,0.,0., 0.,cos(p),sin(p), 0.,-sin(p),cos(p)); mat3 R = mat3(cos(r),sin(r),0., -sin(r),cos(r),0., 0.,0.,1.); return Y * P * R; }`,
    vNor: 'mat3 Rn = eks(vec3(iP.w, iQ.x, iQ.y)); float uc_ = iR.y; vec3 nl = vec3(0., sin(iR.z), uc_ * cos(iR.z)); vec3 objectNormal = Rn * nl;',
    vPos: `vec3 yl = vec3(position.x * .52 * uc_, position.y * .108 * cos(iR.z), -position.y * .108 * sin(iR.z) * uc_) + vec3(0., iQ.z, iQ.w + uc_ * .012); vec3 transformed = Rn * yl + iP.xyz; vMapUv = vec2((mod(iR.x, ${KOL}.) + position.x + .5) / ${KOL}., (floor(iR.x / ${KOL}.) + .5 - position.y) * ${PH}. / 1024.);` });
  const o = new T.Mesh(q, m); o.frustumCulled = false; C.sahne.add(o); let n = 0;
  pg = { sifirla() { n = 0; }, ekle(c, plaka, no) { for (let k = 0; k < 2; k++) { if (n >= N) return; const p = plaka[k]; at[0].setXYZW(n, c[0], c[1], c[2], c[3]); at[1].setXYZW(n, c[4], c[5], p[0], p[1]); at[2].setXYZW(n++, no, k ? 1 : -1, p[2], 0); } }, bitir() { q.instanceCount = n; o.visible = n > 0; at.forEach(a => { a.clearUpdateRanges(); a.addUpdateRange(0, 4 * n); a.needsUpdate = true; }); } };
};
/* oýunçynyň belgisi 0-njy gözde */
F.belgim = yazi => { F.yazi[0] = yazi; belgiCiz(pk.getContext('2d'), 0, 0, yazi); pt.needsUpdate = true; };

/* ---- görnüşleri ýükle ---- */
const olcu = (t, v) => { t.r = v.r; t.on = v.on; t.arka = v.arka; t.en = v.boy[0]; t.yuk = v.boy[1]; t.plaka = v.plaka; t.dg = Math.abs(v.teker[1][2] - v.teker[0][2]) || 2.7; t.yb = v.boy[2] / 2; t.eb = Math.min(.95, v.boy[0] / 2 - .1); if (t.ad === 'otobus') t.eb = 1.25; };
F.yukle = t => t.yuk_ || (t.yuk_ = INDIR(`veri/araba_${t.ad}.json`, 'json').then(v => { olcu(t, v); const K = C.arabaKur(v); t.yakin = K.yakin; t.uzak = K.uzak; t.kutu = K.kutu; t.d = true; return t; }).catch(h => { t.yuk_ = null; console.warn(h); }));
F.kur = async () => { F.belgiKur(); await Promise.all(ILK.map(a => F.yukle(F.bul(a)))); };
let sira = null; F.arkada = async () => { if (sira) return; const on = t => DURAN.includes(t.ad) ? 99 : t.sik || (t.fiyat < 0 ? 30 : 0); sira = F.L.filter(t => !t.d).sort((a, b) => on(b) - on(a)); for (const t of sira) { await F.yukle(t); await new Promise(o => setTimeout(o, 500)); } };
/* trafik üçin tötän görnüş */
F.sec = () => { let s = 0; for (const t of F.L) if (t.d) s += t.sik; let q = Math.random() * s; for (const t of F.L) if (t.d && (q -= t.sik) <= 0) return t; return F.L[0]; };

/* ---- oýunçynyň maşyny ---- */
const bar = new Map(); // ad -> kurulan maşyn (iň köp 3)
F.ana = async t => {
  if (bar.has(t.ad)) { const a = bar.get(t.ad); bar.delete(t.ad); bar.set(t.ad, a); return a; }
  const v = await INDIR(`veri/oto_${t.ad}.json`, 'json'), a = C.arabaKur(v, 'ana'); olcu(t, v); a.t = t; a.ic = v.ic; a.gor = g => { a.o.visible = g; if (a.cam) a.cam.visible = g; }; a.gor(false); bar.set(t.ad, a);
  if (bar.size > 3) { const [k, e] = bar.entries().next().value; bar.delete(k); for (const m of [e.o, e.cam]) if (m) { m.parent.remove(m); m.geometry.dispose(); if (m.material) m.material.dispose(); } } return a;
};

/* ---- çyzgy ---- */
F.sifirla = () => { for (const t of F.L) if (t.d) { t.yakin.sifirla(); t.uzak.sifirla(); } pg.sifirla(); };
F.ekle = (t, uz, x, y, z, h, p, r, spin, dir, renk, fren, no) => { (uz < C.kalite.araba * (t.yb > 4 ? 1.6 : 1) ? t.yakin : t.uzak).ekle(x, y, z, h, p, r, spin % 6.28318, dir, renk[0], renk[1], renk[2], fren); if (uz < 55 * C.kalite.oy) pg.ekle([x, y, z, h, p, r], t.plaka, no); };
F.benEkle = (t, x, y, z, h, p, r) => pg.ekle([x, y, z, h, p, r], t.plaka, 0);
/* ---- duran arabalar: iň golaýdakylar ulag modeli bilen, galany ýeňil göwre bilen çyzylýar ---- */
const DURAN = ['camry', 'corolla', 'vaz2107', 'optima', 'rav4', 'lc200', 'es', 'vaz2106'], GOWRE = [0, 1, 2, 0, 3, 4, 0, 2]; let gw = null, dL = [], dM = [1e9, 0, 0];
F.duranKur = v => { gw = S.agCoz(v).map(p => ({ k: C.Kume(p, 90, { mal: C.esyaMal(), golge: false }), kutu: C.golgeKutu(p.v) })); };
F.duran = (kp, yon, alti) => {
  if (!gw) return; const oy = C.kalite.oy; if (Math.hypot(kp.x - dM[0], kp.z - dM[1]) > 9 || C.sek.size !== dM[2]) { dM = [kp.x, kp.z, C.sek.size]; dL = []; for (const s of C.sek.values()) { if (Math.abs(s.cx - kp.x) > 255 + 235 * oy || Math.abs(s.cz - kp.z) > 255 + 235 * oy) continue; const p = s.park; for (let i = 0; i < p.length; i += 7) { const m = Math.hypot(p[i] - kp.x, p[i + 2] - kp.z); if (m < 235 * oy) dL.push([m, p, i]); } } dL.sort((a, b) => a[0] - b[0]); }
  let ny = 0, nu = 0, na = 0, n = 0; for (const g of gw) g.k.sifirla();
  for (const [, p, i] of dL) {
    const x = p[i], y = p[i + 1], z = p[i + 2], kx = kp.x - x, kz = kp.z - z, m = Math.hypot(kx, kz); if (m > 9 && kx * yon.x + kz * yon.z > -.45 * m) continue; const h = p[i + 3], P = p[i + 4], R = p[i + 5], M_ = p[i + 6] >> 4, c = RENK[p[i + 6] & 15], t = F.bul(DURAN[M_]), g = gw[GOWRE[M_]], fx = -Math.sin(h), fz = -Math.cos(h);
    if (m < 4 && Math.abs(kx * fx + kz * fz) < 2.9 && Math.abs(kx * -fz + kz * fx) < 1.5 && kp.y - y < 2) continue; if (++n > 150 * oy) break;
    if (t.d && (m < 10 * oy && ny < 3 * oy || m < 55 * oy && nu < 22 * oy)) { if (m < 10 * oy && ny < 3 * oy) { ny++; t.yakin.ekle(x, y, z, h, P, R, 0, 0, c[0], c[1], c[2], 0); } else { nu++; t.uzak.ekle(x, y, z, h, P, R, 0, 0, c[0], c[1], c[2], 0); } if (m < 30 * oy) pg.ekle([x, y, z, h, P, R], t.plaka, 1 + (i * 7 + p.length) % (PN - 1)); } else g.k.ekle(x, y, z, h, P, R, 0, 0, c[0], c[1], c[2], 0);
    if (m < 110 * oy && na < 90 * oy) { na++; const a = Math.tan(P), b = Math.tan(R); alti.ekle(x, y, z, h, fx * a - fz * b, fz * a + fx * b, g.kutu); }
  }
  for (const g of gw) g.k.bitir();
};
F.bitir = () => { for (const t of F.L) if (t.d) { t.yakin.bitir(); t.uzak.bitir(); } pg.bitir(); }; F.PN = PN;
})();
