/* Aşgabat sürüjisi – binalar: duvarları katlara ve gözlere ayırır (pencere, lojya, cam şerit, dükkân, giriş),
   silme, sütun, saçak, portik gibi çıkıntıları gerçek geometri olarak kurar. İşçide çalışır;
   TIP çizelgesini cephe gölgelendiricisi de okur (girintiler orada ışın izlenerek derinleşir). */
(function (kok) {
'use strict';
const S = kok.SEHIR, H = S.H, karma = S.karma;
const T = {}, TIP = [];
/* tür: genişlik, alt, üst, derinlik | kat yüksekliği, çeşit, kemer, kanat | vasistas, cam, pervaz, çerçeve rengi
   çeşit: 0 düz, 1 pencere, 2 lojya, 3 cam şerit, 4 dükkân, 5 kapı, 6 yarık, 7 kepenk, 8 giydirme cam
   cam: 0 açık 1 mavi 2 bronz 3 koyu   çerçeve: 0 ak 1 kahve 2 gri 3 altın 4 siyah */
const tip = (ad, ...v) => { T[ad] = TIP.length; TIP.push(v); };
tip('DUZ', 0, 0, 0, 0, 3.2, 0, 0, 1, 0, 0, 0, 0);
tip('PEN', 1.55, .92, 2.62, .26, 3.2, 1, 0, 2, .30, 0, .14, 0);
tip('LOC', 2.75, 1.04, 2.78, 1.3, 3.2, 2, 0, 3, .3, 0, 0, 0);
tip('CAM', 2.35, 0, 3.2, .3, 3.2, 3, 0, 3, .30, 1, .16, 0);
tip('KEM', 1.6, .8, 2.86, .26, 3.2, 1, 1, 2, .3, 0, .15, 0);
tip('TEP', 2.35, 0, 2.85, .3, 3.2, 3, 1, 3, .30, 1, .16, 0);
tip('OFI', 2.5, .55, 3.5, .46, 3.9, 1, 0, 3, .28, 1, .14, 1);
tip('SPE', 1.5, .86, 2.36, .15, 2.9, 1, 0, 2, 0, 0, 0, 0);
tip('SLO', 2.75, 1.08, 2.62, 1.15, 2.9, 2, 0, 4, 0, 0, 0, 0);
tip('SME', 1.5, .5, 2.5, .3, 2.9, 6, 0, 1, 0, 3, 0, 0);
tip('EVP', 1.45, .95, 2.42, .18, 3.1, 1, 0, 2, 0, 0, .12, 1);
tip('EKA', 1.15, .1, 2.35, .22, 3.1, 5, 0, 1, 0, 3, .12, 1);
tip('OKU', 2.7, .95, 2.9, .22, 3.6, 1, 0, 3, .3, 0, .1, 0);
tip('PER', 1.8, 0, 3.9, .0, 3.9, 8, 0, 1, .24, 1, 0, 2);
tip('DUK', 3.1, .3, 3.05, .38, 4.4, 4, 0, 3, .26, 0, 0, 4);
tip('GIR', 2.1, .12, 3.05, .7, 4.4, 5, 0, 2, .25, 3, .16, 1);
tip('ZKE', 2.35, .35, 3.7, .5, 4.4, 1, 1, 2, .3, 0, .18, 1);
tip('OZE', 2.6, .3, 3.95, .75, 4.6, 3, 0, 3, .3, 1, 0, 1);
tip('SZE', 1.5, 1.1, 2.5, .15, 3.0, 1, 0, 2, 0, 0, 0, 0);
tip('SGI', 1.7, .12, 2.4, .5, 3.0, 5, 0, 2, 0, 3, 0, 1);
tip('GAR', 2.7, 0, 2.6, .14, 3.1, 7, 0, 1, 0, 0, 0, 2);
tip('YUV', 2.25, .5, 2.75, 1.1, 2.9, 2, 2, 3, 0, 0, .14, 0);
tip('BUY', 3.0, .7, 6.6, .5, 7.8, 3, 0, 3, .2, 1, .16, 1);
tip('KMB', 2.6, .4, 7.0, .55, 7.8, 3, 1, 3, .2, 1, .2, 1);
tip('BAL', 1.75, .1, 2.5, .22, 3.2, 1, 0, 2, .24, 0, .12, 0);
tip('ZPE', 1.6, 1.35, 3.3, .3, 4.4, 1, 0, 2, .28, 0, .14, 0);
tip('OGI', 3.0, .1, 4.0, .9, 4.6, 5, 0, 3, .3, 1, 0, 3);
tip('KUC', .8, 1.5, 2.6, .2, 3.2, 1, 0, 1, 0, 0, .1, 0);
tip('YUK', 2.7, .1, 3.0, .7, 3.6, 5, 0, 2, .28, 1, .14, 0);
tip('BNT', 1.8, 1.25, 3.2, .16, 3.9, 8, 0, 1, 0, 0, 0, 2); // uzyn aýna zolagy
tip('PNJ', 2.4, .1, 2.8, 0, 2.9, 9, 0, 1, 0, 0, 0, 0);     // ak deşikli panjara
tip('SCB', 2.95, .98, 2.62, .1, 2.9, 1, 0, 5, .3, 1, 0, 0); // aýnaly balkon zolagy

function Ag() {
  let cap = 12000, nv = 0, P = new Float32Array(3 * cap), A = new Int8Array(4 * cap), C = new Uint8Array(4 * cap), F = new Int16Array(4 * cap);
  const I = S.Tampon(Uint32Array, 40000), J = S.Tampon(Uint32Array, 20000); let K = I;
  const buyu = () => { cap *= 2; const g = (T, a, k) => { const y = new T(k * cap); y.set(a); return y; }; P = g(Float32Array, P, 3); A = g(Int8Array, A, 4); C = g(Uint8Array, C, 4); F = g(Int16Array, F, 4); };
  const kose = (x, y, z, nx, ny, nz, k, t, ao, fx, fy, fw, tp) => {
    if (nv === cap) buyu(); const i = 3 * nv, j = 4 * nv; P[i] = x; P[i + 1] = y; P[i + 2] = z; A[j] = nx * 126; A[j + 1] = ny * 126; A[j + 2] = nz * 126; A[j + 3] = k;
    C[j] = t[0]; C[j + 1] = t[1]; C[j + 2] = t[2]; C[j + 3] = ao; F[j] = fx * 100; F[j + 1] = fy * 100; F[j + 2] = (fw || 0) * 100; F[j + 3] = tp || 0; return nv++;
  };
  return { get nv() { return nv; }, kose, detay(b) { K = b ? J : I; }, kare(a, b, c, d) { K.ekle(a, b, c, a, c, d); }, uc(a, b, c) { K.ekle(a, b, c); },
    son() { const i = I.al(), j = J.al(), q = new Uint32Array(i.length + j.length); q.set(i); q.set(j, i.length); return { p: P.slice(0, 3 * nv), a: A.slice(0, 4 * nv), c: C.slice(0, 4 * nv), f: F.slice(0, 4 * nv), i: q, yalin: i.length }; } };
}

/* malzeme katmanı: 0 ak mermer 1 kaymak mermer 2 sıva 3 beton 4 granit 5 kiremit 6 kaba beton 7 açık granit | 8 sac 9 çit 10 kubbe 11 düz çatı */
const AK = [[250, 249, 246], [247, 245, 240], [252, 249, 242], [244, 244, 243]], KAYMAK = [[250, 246, 238], [246, 240, 230], [252, 250, 244]];
const PANEL = [[236, 212, 142], [240, 226, 196], [240, 238, 230], [232, 214, 170], [226, 210, 184], [214, 214, 208], [238, 220, 160]];
const EV = [[246, 242, 234], [240, 226, 204], [232, 214, 184], [214, 224, 226], [226, 232, 212], [238, 212, 194], [228, 216, 202]];
const CATI = [[128, 128, 126], [128, 70, 58], [138, 138, 134], [84, 108, 92], [150, 146, 138], [116, 94, 78], [92, 108, 126]]; // çoğu gri şifer, kalanı solgun boyalı sac
const STIL = [{ F: 3.2, B: 3.4, G: 4.4, m: 0 }, { F: 3.2, B: 3.4, G: 4.4, m: 1 }, { F: 3.9, B: 3.6, G: 4.6, m: 0 }, { F: 2.9, B: 3.2, G: 3.0, m: 2 }, { F: 3.1, B: 3.3, G: 3.1, m: 2 }, { F: 3.6, B: 3.6, G: 3.6, m: 0 }, { F: 3.9, B: 3.6, G: 3.9, m: 0 }, { F: 3.6, B: 3.6, G: 0, m: 0 }, { F: 3.6, B: 3.6, G: 0, m: 0 }, { F: 3.9, B: 1.9, G: 4.6, m: 0 }];
/* suratlardan alnan görnüşler (b.v): 1 suwag 2-4 gat, 2 panel 3-5 gat, 3 ak plitka, 4 dokuz gat, 5 on iki gat minara, 6 kottej, 7 jaý
   b.v = görnüş + 16*diwar reňki + 256*üçek + 4096*panjara + 8192*alynlyk */
const GST = [0, { F: 3.4, B: 3.5, G: 3.4, m: 2 }, { F: 2.85, B: 3.1, G: 2.85, m: 2 }, { F: 3.1, B: 3.3, G: 3.6, m: 0 }, { F: 2.95, B: 3.1, G: 2.95, m: 2 }, { F: 3.0, B: 3.2, G: 3.2, m: 2 }, { F: 3.3, B: 3.4, G: 3.3, m: 0 }, { F: 3.1, B: 3.3, G: 3.1, m: 2 }];
const DUVAR = [0, [243, 235, 213], [253, 239, 176], [248, 247, 243], [231, 218, 191], [204, 230, 222], [237, 213, 193], [210, 210, 205], [240, 210, 152]];
const CATR = [0, [66, 138, 108], [156, 78, 76], [140, 142, 137], [142, 108, 130], [118, 76, 64], [150, 145, 136], [205, 203, 198]];
const YASYL = [[24, 142, 84], [46, 150, 74], [30, 128, 96], [122, 164, 58], [52, 140, 104]];
const PANO = [['SPE', 'SCB', 'SCB', 'SPE', 'SPE'], ['SPE', 'SPE', 'PNJ', 'SCB', 'SCB', 'PNJ'], ['SPE', 'SPE', 'SME', 'SPE'], ['SPE', 'SPE', 'YUV', 'SPE', 'SPE'], ['SPE', 'SPE', 'SLO', 'SPE', 'SPE'], ['OKU', 'PNJ', 'SCB', 'KUC']];
const KONUT = [['PEN', 'LOC', 'PEN', 'CAM', 'PEN', 'LOC'], ['PEN', 'PEN', 'CAM', 'PEN', 'LOC', 'LOC'], ['LOC', 'PEN', 'PEN', 'CAM', 'CAM', 'PEN'], ['PEN', 'BAL', 'PEN', 'PEN', 'CAM', 'PEN'], ['KEM', 'PEN', 'LOC', 'PEN', 'KEM', 'CAM'], ['PEN', 'PEN', 'LOC', 'PEN', 'BAL', 'PEN']];
const SOVYET = [['SPE', 'SLO', 'SLO', 'SPE'], ['SPE', 'YUV', 'SPE', 'SME'], ['SPE', 'SPE', 'SLO', 'SPE'], ['SPE', 'SLO', 'SPE', 'SLO', 'SME']];

function binalar(ox, oz, L, CP, dis_, kaba) {
  const M = Ag(), { kose, kare, uc } = M, D = dis_ || {}, balkon = D.balkon = [], klima = D.klima = [], tabela = D.tabela = [], dukkan = D.dukkan || [], mk = D.maske;
  const alan = r => { let s = 0; for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; s += r[i] * r[j + 1] - r[j] * r[i + 1]; } return s / 2; };
  const asf = (x, z) => mk && x >= 0 && z >= 0 && x < 512 && z < 512 && mk[(z | 0) * 512 + (x | 0)] === 1;
  /* duvara bağlı kutu: s boyunca, d dışarı; y bit maskesi: 1 ön 2 yanlar 4 üst 8 alt */
  const kutu = (e, s0, s1, d0, d1, y0, y1, k, t, yz, ao) => {
    const p = (s, d) => [e.x + e.dx * s + e.nx * d, e.z + e.dz * s + e.nz * d], a = p(s0, d1), b = p(s1, d1), c = p(s1, d0), f = p(s0, d0), h = y1 - y0, l = s1 - s0, w = d1 - d0; ao = ao || 245;
    if (yz & 1) kare(kose(a[0], y0, a[1], e.nx, 0, e.nz, k, t, ao, 0, 0), kose(b[0], y0, b[1], e.nx, 0, e.nz, k, t, ao, l, 0), kose(b[0], y1, b[1], e.nx, 0, e.nz, k, t, 255, l, h), kose(a[0], y1, a[1], e.nx, 0, e.nz, k, t, 255, 0, h));
    if (yz & 2) { kare(kose(b[0], y0, b[1], e.dx, 0, e.dz, k, t, ao, 0, 0), kose(c[0], y0, c[1], e.dx, 0, e.dz, k, t, ao * .8, w, 0), kose(c[0], y1, c[1], e.dx, 0, e.dz, k, t, 210, w, h), kose(b[0], y1, b[1], e.dx, 0, e.dz, k, t, 255, 0, h));
      kare(kose(f[0], y0, f[1], -e.dx, 0, -e.dz, k, t, ao * .8, 0, 0), kose(a[0], y0, a[1], -e.dx, 0, -e.dz, k, t, ao, w, 0), kose(a[0], y1, a[1], -e.dx, 0, -e.dz, k, t, 255, w, h), kose(f[0], y1, f[1], -e.dx, 0, -e.dz, k, t, 210, 0, h)); }
    if (yz & 4) kare(kose(a[0], y1, a[1], 0, 1, 0, k, t, 255, 0, 0), kose(b[0], y1, b[1], 0, 1, 0, k, t, 255, l, 0), kose(c[0], y1, c[1], 0, 1, 0, k, t, 225, l, w), kose(f[0], y1, f[1], 0, 1, 0, k, t, 225, 0, w));
    if (yz & 8) kare(kose(f[0], y0, f[1], 0, -1, 0, k, t, 170, 0, 0), kose(c[0], y0, c[1], 0, -1, 0, k, t, 170, l, 0), kose(b[0], y0, b[1], 0, -1, 0, k, t, 205, l, w), kose(a[0], y0, a[1], 0, -1, 0, k, t, 205, 0, w));
  };
  const cati = (hal, y, k, t, alt) => {
    const duz = [], del = []; let n = 0; hal.forEach((r, q) => { if (q) del.push(n); for (const v of r) duz.push(v); n += r.length / 2; });
    const Q = kok.KUT.earcut(duz, del.length ? del : null, 2), b = M.nv;
    for (let i = 0; i < n; i++) kose(duz[2 * i], y, duz[2 * i + 1], 0, alt ? -1 : 1, 0, k, t, alt ? 160 : 235, duz[2 * i] % 300, duz[2 * i + 1] % 300);
    for (let i = 0; i < Q.length; i += 3) { const p = Q[i], q = Q[i + 1], r = Q[i + 2], s = (duz[2 * q] - duz[2 * p]) * (duz[2 * r + 1] - duz[2 * p + 1]) - (duz[2 * q + 1] - duz[2 * p + 1]) * (duz[2 * r] - duz[2 * p]); if (s > 0 === !alt) uc(b + p, b + r, b + q); else uc(b + p, b + q, b + r); }
  };
  const dikd = r => { let en = null; const n = r.length / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1], l = Math.hypot(dx, dz); if (l < 1.5) continue;
      const ux = dx / l, uz = dz / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = 0; k < n; k++) { const a = r[2 * k] * ux + r[2 * k + 1] * uz, b = -r[2 * k] * uz + r[2 * k + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
      const al = (a1 - a0) * (b1 - b0); if (!en || al < en.al) en = { al, ux, uz, a0, a1, b0, b1 }; } return en; };
  const egik = (R, y, yuk, k, t, sacak) => {
    let { ux, uz, a0, a1, b0, b1 } = R; a0 -= sacak; a1 += sacak; b0 -= sacak; b1 += sacak; if (a1 - a0 < b1 - b0) { [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; [ux, uz] = [-uz, ux]; }
    const w = (b1 - b0) / 2, bm = (b0 + b1) / 2, s0 = Math.min(a0 + w, (a0 + a1) / 2), s1 = Math.max(a1 - w, (a0 + a1) / 2), W = (a, b, Y) => [a * ux - b * uz, Y, a * uz + b * ux];
    const A0 = W(a0, b0, y), A1 = W(a1, b0, y), A2 = W(a1, b1, y), A3 = W(a0, b1, y), R0 = W(s0, bm, y + yuk), R1 = W(s1, bm, y + yuk);
    const yuz = (...q) => { const e1 = q[1].map((v, i) => v - q[0][i]), e2 = q[2].map((v, i) => v - q[0][i]); let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); if (n[1] < 0) { q.reverse(); n = n.map(v => -v); }
      const hl = Math.hypot(n[0], n[2]) || 1, tx = n[2] / hl, tz = -n[0] / hl, v = q.map(p => kose(p[0], p[1], p[2], n[0], n[1], n[2], k, t, 255, (p[0] * tx + p[2] * tz) % 300, (p[1] - y) / Math.max(.2, hl))); for (let i = 2; i < v.length; i++) uc(v[0], v[i - 1], v[i]); };
    yuz(A0, A1, R1, R0); yuz(A2, A3, R0, R1); yuz(A1, A2, R1); yuz(A3, A0, R0);
    const Q = [A0, A1, A2, A3], tk = t.map(v => v * .8), n4 = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    for (let i = 0; i < 4; i++) { const p = Q[i], q = Q[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1; let nx = (q[2] - p[2]) / l, nz = -(q[0] - p[0]) / l; if ((p[0] + q[0] - A0[0] - A2[0]) * nx + (p[2] + q[2] - A0[2] - A2[2]) * nz < 0) { nx = -nx; nz = -nz; } const v = [[p, -.2], [q, -.2], [q, 0], [p, 0]].map(([c, h]) => kose(c[0], c[1] + h, c[2], nx, 0, nz, 8, tk, 255, 0, 0)); uc(v[0], v[1], v[2]); uc(v[0], v[2], v[3]); uc(v[0], v[2], v[1]); uc(v[0], v[3], v[2]); }
    const v = [A3, A2, A1, A0].map(c => kose(c[0], y - .2, c[2], 0, -1, 0, 2, [235, 232, 226], 170, 0, 0)); uc(v[0], v[1], v[2]); uc(v[0], v[2], v[3]); uc(v[0], v[2], v[1]); uc(v[0], v[3], v[2]);
  };
  const kubbe = (cx, cz, y, r, t) => { const n = 16, m = 7; let on = []; for (let j = 0; j <= m; j++) { const f = j / m * Math.PI / 2, y1 = Math.sin(f) * 1.08, r1 = Math.cos(f), s = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.28318; s.push(kose(cx + Math.cos(a) * r * r1, y + y1 * r, cz + Math.sin(a) * r * r1, Math.cos(a) * r1, y1 / 1.08, Math.sin(a) * r1, 10, t, 255, 0, 0)); } if (j) for (let i = 0; i < n; i++) kare(on[i], s[i], s[i + 1], on[i + 1]); on = s; }
    const c = [cx, y + r * 1.08, cz]; for (let q = 0; q < 3; q++) { const g = 6; for (let i = 0; i < g; i++) { const a = i / g * 6.28318, b = (i + 1) / g * 6.28318, w = .09; kare(kose(c[0] + Math.cos(a) * w, c[1] - .1, c[2] + Math.sin(a) * w, Math.cos(a), 0, Math.sin(a), 10, [230, 180, 80], 255, 0, 0), kose(c[0] + Math.cos(b) * w, c[1] - .1, c[2] + Math.sin(b) * w, Math.cos(b), 0, Math.sin(b), 10, [230, 180, 80], 255, 0, 0), kose(c[0], c[1] + 2.2, c[2], 0, 1, 0, 10, [230, 180, 80], 255, 0, 0), kose(c[0], c[1] + 2.2, c[2], 0, 1, 0, 10, [230, 180, 80], 255, 0, 0)); } break; } };
  const sutun = (x, z, y0, y1, r, k, t, n = 12) => { const dn = [], up = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, c = Math.cos(a), s = Math.sin(a); dn.push(kose(x + c * r, y0, z + s * r, c, 0, s, k, t, 215, i / n * r * 6.28, 0)); up.push(kose(x + c * r * .88, y1, z + s * r * .88, c, 0, s, k, t, 235, i / n * r * 6.28, y1 - y0)); } for (let i = 0; i < n; i++) kare(dn[i], up[i], up[i + 1], dn[i + 1]); };
  /* sütunlu giriş */
  const portik = (e, sm, gen, der, yer, yuk, k, t, alin) => {
    const n = Math.max(2, Math.min(8, Math.round(gen / 3.2) + 1)), r = Math.min(.46, yuk * .075), s0 = sm - gen / 2, s1 = sm + gen / 2, ust = yer + yuk;
    for (let i = 0; i < 3; i++) kutu(e, s0 - .9 + i * .3, s1 + .9 - i * .3, 0, der + 1.5 - i * .38, yer - (i ? 0 : 1.5) + i * .15, yer + .15 + i * .15, 7, [235, 235, 232], 7, 220);
    const y0 = yer + .45, en = Math.max(.9, yuk * .13);
    for (let i = 0; i < n; i++) { const s = s0 + .5 + (gen - 1) * i / (n - 1), d = der - .55, x = e.x + e.dx * s + e.nx * d, z = e.z + e.dz * s + e.nz * d, q = r * 1.35; kutu(e, s - q, s + q, d - q, d + q, y0, y0 + .32, 7, t, 7); sutun(x, z, y0 + .32, ust - en - .3, r, k, t); kutu(e, s - q, s + q, d - q, d + q, ust - en - .3, ust - en, k, t, 15); }
    kutu(e, s0, s1, 0, der, ust - en, ust, k, t, 15); kutu(e, s0 - .3, s1 + .3, 0, der + .3, ust, ust + .22, k, t, 15);
    if (alin) { const h = gen * .16, m = (s0 + s1) / 2, p = (s, d, y) => [e.x + e.dx * s + e.nx * d, y, e.z + e.dz * s + e.nz * d], u = ust + .22, a = p(s0 - .3, der + .2, u), b = p(s1 + .3, der + .2, u), c = p(m, der + .2, u + h), g = p(m, 0, u + h), a2 = p(s0 - .3, 0, u), b2 = p(s1 + .3, 0, u);
      const N = (q, nx, ny, nz, kk, tt) => q.map((v, i) => kose(v[0], v[1], v[2], nx, ny, nz, kk, tt, 250, i, v[1] - u)); let v = N([a, b, c], e.nx, 0, e.nz, k, t); uc(v[0], v[1], v[2]);
      const l = Math.hypot(gen / 2, h), nh = h / l, nu = gen / 2 / l; v = N([a, c, g, a2], -e.dx * nh, nu, -e.dz * nh, 7, t); kare(v[0], v[1], v[2], v[3]); v = N([c, b, b2, g], e.dx * nh, nu, e.dz * nh, 7, t); kare(v[0], v[1], v[2], v[3]); }
    return ust;
  };
  /* otopark gölgeliği: güney yanı alçak, kuzey yanı asma kemerli yeşil levha; her 3 m'de ak kafes makas */
  const golgelik = (dis, tb, pm) => {
    const R = dikd(dis); if (!R) return; let { ux, uz, a0, a1, b0, b1 } = R; if (a1 - a0 < b1 - b0) { [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; [ux, uz] = [-uz, ux]; }
    const q = ux > 0 ? 1 : -1, f = (b1 - b0) / 7.5, gx = q * uz, gz = -q * ux, N = (a, d, y) => { const c = q > 0 ? b1 - d : b0 + d; return [a * ux - c * uz, tb + y, a * uz + c * ux]; }, AKB = [244, 245, 243];
    const P = [[-.5, 2.2], [.35, 2.95], [1.5, 3.62], [2.9, 4.12], [4.4, 4.42], [5.9, 4.5], [7.5, 4.32]].map(([d, h]) => [d * f, h]), n = P.length, NR = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-gx * (b[1] - a[1]) / l, (b[0] - a[0]) / l, -gz * (b[1] - a[1]) / l]; });
    const yuz = (m, p, w, k, t, ao, u) => { const [a, b, c] = p, e = [0, 1, 2].map(i => b[i] - a[i]), g = [0, 1, 2].map(i => c[i] - a[i]), s = (e[1] * g[2] - e[2] * g[1]) * w[0][0] + (e[2] * g[0] - e[0] * g[2]) * w[0][1] + (e[0] * g[1] - e[1] * g[0]) * w[0][2], v = p.map((r, i) => m.kose(r[0], r[1], r[2], ...w[i], k, t, ao, u ? u[i][0] : 0, u ? u[i][1] : 0)); if (s > 0) m.kare(...v); else m.kare(...v.reverse()); };
    const nr = Math.max(2, Math.round((a1 - a0) / 3)), ters = v => v.map(c => -c);
    for (let i = 0; i + 1 < n; i++) { const p = [N(a0 - .3, ...P[i]), N(a1 + .3, ...P[i]), N(a1 + .3, ...P[i + 1]), N(a0 - .3, ...P[i + 1])], w = [NR[i], NR[i], NR[i + 1], NR[i + 1]]; yuz(M, p, w, 10, [22, 72, 52], 255); yuz(M, p.map(c => [c[0], c[1] - .03, c[2]]), w.map(ters), 2, [36, 140, 92], 255);
      M.detay(true); for (let k = 0; k <= nr; k++) { const a = a0 + (a1 - a0) * k / nr; yuz(M, [N(a - .05, P[i][0], P[i][1] + .025), N(a + .05, P[i][0], P[i][1] + .025), N(a + .05, P[i + 1][0], P[i + 1][1] + .025), N(a - .05, P[i + 1][0], P[i + 1][1] + .025)], w, 2, AKB, 255); } M.detay(false); }
    for (let k = 0; k <= nr; k++) { const a = a0 + (a1 - a0) * k / nr; let u = 0; for (let i = 0; i + 1 < n; i++) { const [d, h] = P[i], [D, H_] = P[i + 1], l = Math.hypot(D - d, H_ - h), nn = [ux, 0, uz]; yuz(pm, [N(a, d, h - .44), N(a, D, H_ - .44), N(a, D, H_ - .02), N(a, d, h - .02)], [nn, nn, nn, nn], 9, AKB, 255, [[u, 0], [u + l, 0], [u + l, .42], [u, .42]]); u += l; }
      if (k % 2 === 0 || k === nr) for (const [d0, y0, d1, y1] of [[.2 * f, -.8, .2 * f, 2.75]]) { const r = .06, c = [[r, r], [-r, r], [-r, -r], [r, -r]]; for (let i = 0; i < 4; i++) { const p = c[i], g = c[(i + 1) % 4], nn = [(p[0] + g[0]) / 2 / r * ux + (p[1] + g[1]) / 2 / r * gx, 0, (p[0] + g[0]) / 2 / r * uz + (p[1] + g[1]) / 2 / r * gz]; yuz(M, [N(a + p[0], d0 + p[1], y0), N(a + g[0], d0 + g[1], y0), N(a + g[0], d1 + g[1], y1), N(a + p[0], d1 + p[1], y1)], [nn, nn, nn, nn], 2, AKB, 250); } } }
  };
  /* halka boyunca silme: köşelerde gönyeli */
  const silme = (E, y0, y1, d, k, t, ic) => {
    const n = E.length; if (!E.g) { E.g = E.map((e, i) => { const o = E[(i + n - 1) % n]; let mx = e.nx + o.nx, mz = e.nz + o.nz; const l = Math.hypot(mx, mz); if (l < .35) return [e.nx, e.nz]; const q = Math.min(2, 2 / l) / l; return [mx * q, mz * q]; }); }
    for (let i = 0; i < n; i++) { const e = E[i], a = E.g[i], b = E.g[(i + 1) % n], X = e.x + e.dx * e.l, Z = e.z + e.dz * e.l, ax = e.x + a[0] * d, az = e.z + a[1] * d, bx = X + b[0] * d, bz = Z + b[1] * d, h = y1 - y0;
      if (d > .02) kare(kose(e.x, y0, e.z, 0, -1, 0, k, t, 165, 0, 0), kose(X, y0, Z, 0, -1, 0, k, t, 165, e.l, 0), kose(bx, y0, bz, 0, -1, 0, k, t, 215, e.l, d), kose(ax, y0, az, 0, -1, 0, k, t, 215, 0, d));
      kare(kose(ax, y0, az, e.nx, 0, e.nz, k, t, 240, 0, 0), kose(bx, y0, bz, e.nx, 0, e.nz, k, t, 240, e.l, 0), kose(bx, y1, bz, e.nx, 0, e.nz, k, t, 255, e.l, h), kose(ax, y1, az, e.nx, 0, e.nz, k, t, 255, 0, h));
      const g = ic ? -ic : 0, cx = e.x + a[0] * g, cz = e.z + a[1] * g, fx = X + b[0] * g, fz = Z + b[1] * g;
      kare(kose(ax, y1, az, 0, 1, 0, k, t, 255, 0, 0), kose(bx, y1, bz, 0, 1, 0, k, t, 255, e.l, 0), kose(fx, y1, fz, 0, 1, 0, k, t, 235, e.l, d - g), kose(cx, y1, cz, 0, 1, 0, k, t, 235, 0, d - g));
      if (ic) kare(kose(fx, y0, fz, -e.nx, 0, -e.nz, k, t, 190, 0, 0), kose(cx, y0, cz, -e.nx, 0, -e.nz, k, t, 190, e.l, 0), kose(cx, y1, cz, -e.nx, 0, -e.nz, k, t, 245, e.l, h), kose(fx, y1, fz, -e.nx, 0, -e.nz, k, t, 245, 0, h)); }
  };
  /* burç üsti: islendik görnüşli jaýyň daş gyrasy boýunça eňňit üçek (içi tekiz) */
  const yhD = b => b.h1 - b.h0; let HLs = null;
  const etek = (HL, y, al, t) => { let P = 0; for (const E of HL) for (const e of E) P += e.l; const d = Math.min(6.5, al / Math.max(1, P) * .92), h = d * .42, s = .6, AKA = [238, 236, 230], ust = [];
    for (const E of HL) { const n = E.length; if (!E.g) silme(E, y - .02, y, .01, 8, t); const ic = [];
      for (let i = 0; i < n; i++) { const e = E[i], a = E.g[i], b = E.g[(i + 1) % n], X = e.x + e.dx * e.l, Z = e.z + e.dz * e.l; let px = e.x - a[0] * d, pz = e.z - a[1] * d, qx = X - b[0] * d, qz = Z - b[1] * d; if ((qx - px) * e.dx + (qz - pz) * e.dz < 0) { px = qx = (px + qx) / 2; pz = qz = (pz + qz) / 2; } ic.push(px, pz);
        const ax = e.x + a[0] * s, az = e.z + a[1] * s, bx = X + b[0] * s, bz = Z + b[1] * s, ya = y - s * .42 + .12, m = Math.hypot(1, .42), nx = e.nx * .42 / m, ny = 1 / m, nz = e.nz * .42 / m, L = e.l;
        kare(kose(ax, ya, az, nx, ny, nz, 8, t, 255, 0, 0), kose(bx, ya, bz, nx, ny, nz, 8, t, 255, L, 0), kose(qx, y + h, qz, nx, ny, nz, 8, t, 255, L - d, d + s), kose(px, y + h, pz, nx, ny, nz, 8, t, 255, d, d + s));
        kare(kose(ax, ya - .16, az, e.nx, 0, e.nz, 8, t, 230, 0, 0), kose(bx, ya - .16, bz, e.nx, 0, e.nz, 8, t, 230, L, 0), kose(bx, ya, bz, e.nx, 0, e.nz, 8, t, 255, L, .16), kose(ax, ya, az, e.nx, 0, e.nz, 8, t, 255, 0, .16));
        kare(kose(e.x, ya - .16, e.z, 0, -1, 0, 2, AKA, 165, 0, 0), kose(X, ya - .16, Z, 0, -1, 0, 2, AKA, 165, L, 0), kose(bx, ya - .16, bz, 0, -1, 0, 2, AKA, 205, L, s), kose(ax, ya - .16, az, 0, -1, 0, 2, AKA, 205, 0, s)); }
      ust.push(Float64Array.from(ic)); }
    cati(ust, y + h, 8, t); };
  for (const b of L) {
    const g_ = (b.v || 0) & 15, dr = DUVAR[(b.v || 0) >> 4 & 15], cr = (b.v || 0) >> 8 & 15, ct = cr === 1 && b.s === 4 ? YASYL[b.c % 5] : CATR[cr], KAF = (b.v || 0) >> 12 & 1, ALN = (b.v || 0) >> 13 & 1, st = g_ ? GST[g_] : STIL[b.s], hal = b.r.map(r => { const n = r.length / 2, o = new Float64Array(2 * n); for (let i = 0; i < n; i++) { o[2 * i] = r[2 * (n - 1 - i)]; o[2 * i + 1] = r[2 * (n - 1 - i) + 1]; } return o; });
    const dis = hal[0], ev = b.s === 4, tb = b.taban, al = Math.abs(alan(dis)), tur = b.t || 0, V = b.c % 6, c3 = b.c >> 3, sanayi = tur === 13;
    let mal = sanayi ? 3 : st.m, t = b.s === 3 ? PANEL[b.c % 7] : ev ? EV[b.c % 7] : sanayi ? [214, 216, 218] : mal === 1 ? KAYMAK[b.c % 3] : AK[b.c & 3];
    if (b.s === 5 && b.c % 5 === 4 && !dr) { mal = 2; t = EV[b.c % 3]; }
    if (g_) { mal = st.m; if (!mal) t = AK[b.c & 3]; } if (dr) { t = dr; if (b.s !== 6 && g_ !== 3) mal = g_ === 2 || g_ === 4 ? 12 : 2; }
    let alt = 1e9; for (let i = 0; i < dis.length; i += 2) alt = Math.min(alt, H(ox + dis[i], oz + dis[i + 1])); alt -= .4;
    if (CP && b.h0 < 2.5 && b.k < 2 && b.s !== 7) for (const r of hal) for (let i = 0, n = r.length; i < n; i += 2) CP.push(r[i], r[i + 1], r[(i + 2) % n], r[(i + 3) % n], 1);
    if (b.s === 7 && tur === 19) { golgelik(dis, tb, D.pm); continue; }
    if (b.s === 7) {                    // sundurma
      const y1 = tb + b.h1; cati(hal, y1, 11, [225, 225, 222]); cati(hal, y1 - .35, 2, [240, 240, 238], true);
      for (const r of hal) for (let i = 0, n = r.length; i < n; i += 2) { const x = r[i], z = r[i + 1], X = r[(i + 2) % n], Z = r[(i + 3) % n], l = Math.hypot(X - x, Z - z) || 1; kutu({ x, z, dx: (X - x) / l, dz: (Z - z) / l, nx: -(Z - z) / l, nz: (X - x) / l }, 0, l, -.1, 0, y1 - .4, y1 + .06, 2, tur === 10 ? [60, 150, 90] : [245, 245, 243], 1); }
      const R = dikd(dis); if (R) { const nx = Math.max(2, Math.round((R.a1 - R.a0) / 9) + 1), nz = R.b1 - R.b0 > 6 ? 2 : 1; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = R.a0 + (R.a1 - R.a0) * (.07 + .86 * i / (nx - 1)), c = R.b0 + (R.b1 - R.b0) * (nz === 1 ? .5 : .15 + .7 * j); sutun(a * R.ux - c * R.uz, a * R.uz + c * R.ux, alt, y1 - .3, .14, 2, [238, 238, 236], 8); } }
      continue;
    }
    const y0 = tb + b.h0, y1 = tb + b.h1, yh = y1 - y0, parca = b.k === 1 && b.h0 > 1;
    if (parca && b.h0 > 3 && !kaba) cati(hal, y0, mal, t, true);
    /* halkalar -> kenarlar -> duvar grupları */
    const HL = HLs = []; let W = [];
    for (const r of hal) {
      const n = r.length / 2, E = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1], l = Math.hypot(dx, dz); if (l > .04) E.push({ x: r[2 * i], z: r[2 * i + 1], l, dx: dx / l, dz: dz / l, nx: -dz / l, nz: dx / l }); }
      const m = E.length; if (m < 3) continue; HL.push(E); const kir = i => { const a = E[(i + m - 1) % m], c = E[i]; return a.dx * c.dx + a.dz * c.dz < .92; };
      let bas = 0; for (let i = 0; i < m; i++) if (kir(i)) { bas = i; break; }
      for (let i = 0; i < m;) { const Z = [E[(bas + i) % m]]; let top = Z[0].l; i++; while (i < m && !kir((bas + i) % m)) { const e = E[(bas + i) % m]; Z.push(e); top += e.l; i++; }
        let s = 0; Z.forEach((e, q) => { e.s = s; s += e.l; const o = Z[q - 1], g = Z[q + 1], yn = o => { if (!o) return [e.nx, e.nz]; const ax = e.nx + o.nx, az = e.nz + o.nz, l = Math.hypot(ax, az) || 1; return [ax / l, az / l]; }; e.na = yn(o); e.nc = yn(g); }); W.push({ Z, top, duz: Z.length === 1 }); }
    }
    let ux = 1, uz = 0; { let en = 0, A = 0, B = 0; for (const w of W) for (const e of w.Z) if (e.l > en) { en = e.l; ux = e.dx; uz = e.dz; } for (const w of W) for (const e of w.Z) if (Math.abs(e.dx * ux + e.dz * uz) > .7) A += e.l; else B += e.l; if (B > A) { const q = ux; ux = -uz; uz = q; } }
    const yan = w => al > 240 && w.top < 16 && Math.abs(w.Z[0].dx * ux + w.Z[0].dz * uz) < .7; // gapdal (ujy) diwar
    if (kaba) {                         // ufuk: duvar başına bir dörtgen
      const tp = b.k === 2 || b.s === 8 ? 0 : g_ ? [0, T.PEN, T.SPE, T.SPE, T.SPE, T.SPE, T.PEN, T.EVP][g_] : [T.PEN, T.PEN, T.OFI, T.SPE, T.EVP, T.OKU, T.PER, 0, 0, T.BNT][b.s], K = Math.max(1, Math.round(yh / TIP[tp][4]));
      for (const w of W) { const n = Math.max(1, Math.round(w.top / st.B)), g = w.top / n; for (const e of w.Z) { const X = e.x + e.dx * e.l, Z = e.z + e.dz * e.l, kt = w.top < 2 || g_ > 1 && g_ < 4 && yan(w) ? 0 : tp, h = tp ? K * TIP[tp][4] : yh, sd = tp + 32 * (b.c % 900); kare(kose(e.x, y0, e.z, e.na[0], 0, e.na[1], mal, t, 200, e.s % 200, 0, g, kt ? sd : 0), kose(X, y0, Z, e.nc[0], 0, e.nc[1], mal, t, 200, e.s % 200 + e.l, 0, g, kt ? sd : 0), kose(X, y1, Z, e.nc[0], 0, e.nc[1], mal, t, 255, e.s % 200 + e.l, h, g, kt ? sd : 0), kose(e.x, y1, e.z, e.na[0], 0, e.na[1], mal, t, 255, e.s % 200, h, g, kt ? sd : 0)); } }
    } else {
      /* yola bakan duvar ve dükkânlar */
      for (const w of W) { const e = w.Z[w.Z.length >> 1], mx = e.x + e.dx * e.l / 2, mz = e.z + e.dz * e.l / 2; w.yol = 99; for (const d of [4, 7, 10, 14, 19, 25, 32]) if (asf(mx + e.nx * d, mz + e.nz * d)) { w.yol = d; break; } w.d = []; }
      let var_ = false; for (const q of dukkan) { if (q.al) continue; for (const w of W) { if (q.al) break; for (const e of w.Z) { const dx = q.x - e.x, dz = q.z - e.z, s = dx * e.dx + dz * e.dz, d = dx * e.nx + dz * e.nz; if (s > -.3 && s < e.l + .3 && Math.abs(d) < .9 && b.h0 < 1 && b.k < 2) { w.d.push({ s: e.s + s, q, e, se: s }); q.al = true; var_ = true; break; } } } }
      const buyuk = tur === 16 || tur === 18 || (tur === 1 && al > 500), sd0 = (b.c * 7 + (dis[0] * 3 | 0)) % 900, govde = b.k < 2 && b.h0 < 1;
      const zem = govde && b.s !== 8 && (b.s < 4 ? yh > st.G + 2 : (var_ || buyuk) && yh > 2.8) , G = zem ? (b.s >= 4 && yh < st.G * 1.5 ? yh : st.G) : 0;
      const korn = b.k < 2 && b.s !== 3 && !ev && yh > 6 && !sanayi, par = ev ? 0 : b.k === 2 ? .35 : g_ ? (cr && cr < 6 ? 0 : g_ === 3 ? .8 : g_ > 3 ? .5 : .3) : b.s === 3 ? .55 : yh > 8 ? 1.0 : .5;
      const kh = yh - G - (korn && b.s < 3 ? .5 : 0), F = b.s === 5 && (tur === 16 || tur === 12 || tur === 17) && yh > 9 ? 7.8 : b.s === 9 && b.h1 > 37.5 ? 4.65 : st.F, nk = b.k === 2 ? 0 : Math.max(G && kh < 1.5 ? 0 : 1, Math.round(kh / F)), yk = y0 + G, yt = y1;
      const bol = b.s < 2 && nk > 5 ? (V & 1 ? 4 : 3) : b.s === 2 && nk > 4 ? Math.ceil(nk / 2) : nk; // silmeler arası kat sayısı
      if (govde) for (const w of W) for (const e of w.Z) { const X = e.x + e.dx * e.l, Z = e.z + e.dz * e.l, k = ev || b.s === 3 ? 3 : 4, tt = ev || b.s === 3 ? [150, 146, 140] : [255, 255, 255]; kare(kose(e.x, alt, e.z, e.na[0], 0, e.na[1], k, tt, 150, e.s % 200, 0), kose(X, alt, Z, e.nc[0], 0, e.nc[1], k, tt, 150, e.s % 200 + e.l, 0), kose(X, y0, Z, e.nc[0], 0, e.nc[1], k, tt, 200, e.s % 200 + e.l, y0 - alt), kose(e.x, y0, e.z, e.na[0], 0, e.na[1], k, tt, 200, e.s % 200, y0 - alt)); }
      const mek = tur === 2, agr = w => w.top * (w.yol < 40 ? mek ? 2.2 - w.yol / 80 : 2.2 : 1); let ana = null; if (govde && !ev && b.s !== 3) for (const w of W) if (w.duz && w.top > 11 && (!ana || agr(w) > agr(ana))) ana = w;
      const portikli = ana && (!var_ || mek) && !sanayi && (b.s === 2 ? al > 420 : [2, 3, 4, 5, 7, 11, 12, 17].includes(tur) && al > 260) && ![-1, -.5, 0, .5, 1].some(q => [1, 3.5, 5.9].some(d => { const e = ana.Z[0], s = ana.top / 2 + q * Math.min(ana.top * .25, b.s === 2 ? 9.5 : 7); return asf(e.x + e.dx * s + e.nx * d, e.z + e.dz * s + e.nz * d); }));
      /* bir satır: gözleri birleştirerek çiz */
      const satir = (w, ya, yb, n, sec, sd, ao0) => {
        const nb = w.top < 1.7 ? 0 : Math.max(1, Math.round(w.top / st.B)), g = nb ? w.top / nb : w.top; let i = 0;
        while (i < Math.max(1, nb)) {
          const tp = nb ? sec(i, nb, g) : 0; let j = i + 1; while (j < nb && sec(j, nb, g) === tp && (j - i) * g < 150) j++;
          const s0 = i * g, s1 = nb ? j * g : w.top, h1 = tp ? n * TIP[tp][4] : yb - ya, kd = tp ? tp + 32 * ((sd + i * 13) % 900) : 0;
          for (const e of w.Z) { const a = Math.max(s0, e.s), c = Math.min(s1, e.s + e.l); if (c - a < .01) continue; const p = (a - e.s) / e.l, q = (c - e.s) / e.l, N = f => [e.na[0] + (e.nc[0] - e.na[0]) * f, e.na[1] + (e.nc[1] - e.na[1]) * f], na = N(p), nc = N(q), x = e.x + e.dx * (a - e.s), z = e.z + e.dz * (a - e.s), X = e.x + e.dx * (c - e.s), Z = e.z + e.dz * (c - e.s), xo = tp ? 0 : s0 % 200; // düz yüzeyde doku sürekli
            kare(kose(x, ya, z, na[0], 0, na[1], mal, t, ao0, a - s0 + xo, 0, g, kd), kose(X, ya, Z, nc[0], 0, nc[1], mal, t, ao0, c - s0 + xo, 0, g, kd), kose(X, yb, Z, nc[0], 0, nc[1], mal, t, 255, c - s0 + xo, h1, g, kd), kose(x, yb, z, na[0], 0, na[1], mal, t, 255, a - s0 + xo, h1, g, kd)); }
          i = j;
        }
      };
      const nK = (w, tp, ya, F_, n) => { // çıkma balkonlar
        const nb = Math.max(1, Math.round(w.top / st.B)), g = w.top / nb, e = w.Z[0]; for (let i = 0; i < nb; i++) if (tp(i, nb, g) === T.BAL) for (let k = 0; k < n; k++) { const s = (i + .5) * g; balkon.push(e.x + e.dx * s, ya + k * F_, e.z + e.dz * s, Math.atan2(e.nx, e.nz), Math.min(g - .25, 2.9), 1.15, (b.c >> 1) % 3, t[0] / 255); } };
      const kirp = (a, n) => a[((n % a.length) + a.length) % a.length];
      for (const w of W) {
        const kisa = w.top < 7 && al > 180, bakar = w.yol < 34, ds = w.d, nb0 = Math.max(1, Math.round(w.top / st.B)), g0 = w.top / nb0;
        const duk = i => ds.some(d => Math.abs((i + .5) * g0 - d.s) < Math.max(2.4, g0 * .8));
        let ust, zm;
        if (g_ && g_ < 6) { const ka = w.top < 7.5 && al > 160, D_ = g_ === 2 ? PANO[KAF && ALN ? 5 : !bakar && c3 & 1 ? 2 : KAF] : g_ === 4 ? PANO[3 + (c3 & 1)] : 0, gb = yan(w), kq = c3 % 5;
          if (g_ === 1) { ust = (i, n) => n < 2 && ka ? (c3 & 2 ? T.PEN : 0) : b.c % 3 && i % 5 === kq && n > 3 ? T.BAL : T.PEN; zm = (i, n) => n < 2 && ka ? 0 : (i + kq) % 6 === 3 && !bakar ? T.SGI : T.PEN; }
          else if (g_ === 3) { ust = (i, n) => gb && !bakar ? 0 : V & 1 && i % 4 === 2 ? T.SCB : T.SPE; zm = (i, n) => gb && !bakar ? 0 : bakar && V > 3 ? T.DUK : (i + kq) % 6 === 3 && !bakar ? T.SGI : T.SZE; }
          else if (g_ === 5) { ust = (i, n) => n < 2 ? T.SPE : i % 3 === 1 ? T.BAL : T.SPE; zm = (i, n) => i % 5 === 2 && !bakar ? T.SGI : T.SZE; }
          else { ust = (i, n) => gb ? (g_ === 4 ? i === (n >> 1) - 1 ? T.OKU : i === n >> 1 ? T.YUV : 0 : g_ === 2 && n === 3 && c3 & 1 && i === 1 ? T.SPE : 0) : T[kirp(D_, i)]; zm = (i, n) => gb ? 0 : !bakar && i % 5 === 2 ? T.SGI : g_ === 2 && T[kirp(D_, i)] === T.PNJ ? T.PNJ : T.SZE; } }
        else if (sanayi) { ust = (i, n) => i % 3 === 1 ? T.KUC : 0; zm = i => i % 4 === 1 ? T.GAR : 0; }
        else if (b.s < 2) { const D_ = KONUT[V]; ust = (i, n) => n === 1 ? (w.top > 2.6 ? T.KUC : 0) : T[kirp(D_, Math.min(i, n - 1 - i))]; if (!w.duz) ust = (i, n) => { const q = T[kirp(D_, Math.min(i, n - 1 - i))]; return q === T.BAL ? T.PEN : q; };
          zm = (i, n) => n < 2 ? 0 : !bakar && i % 7 === 3 ? T.GIR : bakar && c3 & 1 ? T.ZKE : bakar && w.top > 14 && i % 5 !== 0 ? T.DUK : T.ZPE; }
        else if (b.s === 2) { ust = V === 2 ? (i, n) => Math.min(i, n - 1 - i) >= n * .3 ? T.PER : T.OFI : V === 5 && nk % 2 === 0 ? () => T.KMB : () => T.OFI; if (V === 5 && nk % 2 === 0) w.iki = 1; zm = (i, n) => w === ana && Math.abs(i - (n - 1) / 2) < 1.1 ? T.OGI : T.OZE; }
        else if (b.s === 3) { const D_ = SOVYET[nk > 6 ? (V & 1) + (V & 2) : (V & 1) * 2]; const sag = W.length > 8 && nk > 4 ? n => w.top < 2.6 : n => kisa || n < 4; // girintili yüksek blokta dar duvarın da penceresi var
          ust = (i, n) => sag(n) ? (n === 2 && (b.c & 16) ? T.SPE : i === (n >> 1) && b.c & 8 ? T.SPE : 0) : T[kirp(D_, i)]; zm = (i, n) => sag(n) ? 0 : !bakar && i % 5 === 2 ? T.SGI : T.SZE; }
        else if (ev) { ust = (i, n) => karma(i + n * 7, b.c, sd0) < .72 && w.top > 2.4 ? T.EVP : 0; zm = ust; if (bakar && !var_) { const o = ust; w.kapi = (i, n) => i === (n >> 1) ? T.EKA : o(i, n); } }
        else if (b.s === 5) { const o = F > 7 ? (b.c & 1 ? T.KMB : T.BUY) : T.OKU; ust = (i, n) => al < 60 ? (i === 0 ? T.EKA : T.EVP) : buyuk ? (n < 3 ? 0 : i % 3 === 1 ? o : 0) : o; zm = buyuk ? (i, n) => bakar || w.top > 20 ? T.DUK : 0 : ust; if (w === ana && !buyuk && !portikli) { const p = ust; w.kapi = (i, n) => i === (n >> 1) ? T.YUK : p(i, n); } }
        else if (b.s === 6) { ust = () => T.PER; zm = ust; } else if (b.s === 9) { ust = () => T.BNT; zm = () => T.PER; } else { ust = () => 0; zm = ust; }
        if (b.k === 2 || (parca && yh < 2.2)) ust = () => 0;
        let y = y0;
        if (zem) { satir(w, y, y + G, 1, (i, n) => duk(i) ? T.DUK : zm(i, n), sd0 + 5, 195); y += G; }
        if (nk > 0) { const kf = (yt - y - (korn && b.s < 3 ? .5 : 0)) / nk; let k = 0; w.kf = kf; w.yk = y;
          while (k < nk) { const n = Math.min(bol, nk - k), ya = y + k * kf, yb = y + (k + n) * kf, sn = sd0 + k * 31;
            if (w.iki) satir(w, ya, yb, Math.max(1, n / 2), ust, sn, k || zem ? 250 : 190);
            else if (b.s < 2 && n > 1) { satir(w, ya, yb - kf, n - 1, ust, sn, k || zem ? 250 : 190); satir(w, yb - kf, yb, 1, (i, m) => { const q = ust(i, m); return q === T.CAM ? T.TEP : q; }, sn + 7, 255); }
            else if (w.kapi && k === 0) { satir(w, ya, ya + kf, 1, w.kapi, sn, 190); if (n > 1) satir(w, ya + kf, yb, n - 1, ust, sn + 3, 255); }
            else satir(w, ya, yb, n, ust, sn, k || zem ? 250 : 190);
            k += n; }
          if ((b.s < 2 || g_ === 1 || g_ === 5) && w.duz) nK(w, ust, y, kf, nk);
          if (g_ === 4 && w.duz && !yan(w) && nb0 > 6) { const e = w.Z[0], dd = 1.1, h0 = zem ? y - G : y; for (let i = c3 & 2 ? 3 : 0; i + 2 <= nb0; i += 5) { // öňe çykan bölekler
            const a = i * g0 + .02, c = (i + 2) * g0 - .02, Q = { Z: [{ x: e.x + e.dx * a + e.nx * dd, z: e.z + e.dz * a + e.nz * dd, l: c - a, dx: e.dx, dz: e.dz, nx: e.nx, nz: e.nz, s: 0, na: [e.nx, e.nz], nc: [e.nx, e.nz] }], top: c - a, duz: true }; if (zem) satir(Q, h0, y, 1, () => T.SZE, sd0 + i, 195); satir(Q, y, yt, nk, () => T.SPE, sd0 + i * 7, 250);
            M.detay(true); kutu(e, a, c, -.1, dd, alt, yt + 1.5, mal, t, 6); kutu(e, a, c, dd - .02, dd + .02, yt, yt + 1.5, 2, [250, 249, 245], 1); for (const s of [a + .2, c - .2]) kutu(e, s - .2, s + .2, dd, dd + .2, alt, yt + 1.75, 2, [250, 249, 245], 7); for (const s of [a + g0 / 2, c - g0 / 2]) kutu(e, s - 1.05, s + 1.05, dd, dd + .06, yt + .42, yt + .96, 2, [46, 46, 48], 1); M.detay(false); } }
          if (g_ === 2 && w.duz && !yan(w)) { const e = w.Z[0], dd = .75; for (let i = 0; i < nb0; i++) { if (ust(i, nb0) !== T.SCB) continue; let j = i + 1; while (j < nb0 && ust(j, nb0) === T.SCB) j++; // çykyp duran aýnaly balkon
            const a = i * g0 + .15, c = j * g0 - .15; satir({ Z: [{ x: e.x + e.dx * a + e.nx * dd, z: e.z + e.dz * a + e.nz * dd, l: c - a, dx: e.dx, dz: e.dz, nx: e.nx, nz: e.nz, s: 0, na: [e.nx, e.nz], nc: [e.nx, e.nz] }], top: c - a, duz: true }, y, yt, nk, () => T.SCB, sd0 + i * 7, 225); M.detay(true); kutu(e, a, c, 0, dd, y, yt, mal, t, 14); M.detay(false); i = j; } }
          if (b.s === 3 || (ev && b.c & 4)) { const nb = nb0, g = g0, e = w.Z[0]; if (w.duz) for (let i = 0; i < nb; i++) { const q = ust(i, nb, g); if (q !== T.SPE && q !== T.EVP) continue; for (let k = 0; k < nk; k++) if (karma(i * 7 + k, b.c, sd0 + w.top | 0) < (ev ? .3 : .34)) { const s = (i + .5) * g + (karma(i, k, b.c) < .5 ? -1.15 : 1.15), sy = y + k * kf + (karma(k, i, 3) < .5 ? .35 : 1.5); if (s > .5 && s < w.top - .5) klima.push(e.x + e.dx * s, sy, e.z + e.dz * s, Math.atan2(e.nx, e.nz)); } } }
          y = yt - (korn && b.s < 3 ? .5 : 0); }
        if (yt - y > .01) satir(w, y, yt, 1, () => 0, 0, 255);
        /* tabelalar */
        for (const d of ds) { const gn = Math.min(5.4, Math.max(2.6, w.top - 1)), s = Math.max(gn / 2 + .2, Math.min(d.e.l - gn / 2 - .2, d.se)), q = d.e, yy = y0 + (zem ? G : Math.min(yh, st.F)) * .84; tabela.push(q.x + q.dx * s + q.nx * .16, yy, q.z + q.dz * s + q.nz * .16, Math.atan2(q.nx, q.nz), Math.min(gn, q.l), Math.min(.95, G * .2 || .7), d.q.ad, d.q.kat);
          M.detay(true); if (d.q.ad % 3 !== 1) kutu(q, s - gn * .42, s + gn * .42, 0, 1.1, y0 + (zem ? G : st.F) * .68, y0 + (zem ? G : st.F) * .70, 2, [[206, 74, 60], [70, 130, 90], [70, 110, 170], [240, 238, 232]][d.q.ad % 4], 15); M.detay(false); }
      }
      /* çıkıntılar */
      if (b.s === 2 && govde) for (const w of W) if (w.duz && w.top > 8) { const nb = Math.round(w.top / st.B), g = w.top / nb, e = w.Z[0], ys = yt - .5; for (let i = 0; i <= nb; i++) if (V !== 2 || Math.min(i, nb - i) <= nb * .3 + .5) { const s = Math.min(w.top - .24, Math.max(.24, i * g)); kutu(e, s - .24, s + .24, 0, .32, yk, ys, mal, t, 3); } }
      M.detay(true);
      if (govde && (b.s < 3 || (b.s === 5 && zem))) for (const E of HL) silme(E, yk - .28, yk + .12, .16, mal, t);
      if (b.s < 3 && nk > bol) for (const E of HL) for (let k = bol; k < nk; k += bol) { const y = yk + (yt - .5 - yk) / nk * k; silme(E, y - .16, y + .16, .2, mal, t); }
      if (b.s < 2 && govde) for (const w of W) if (w.duz && w.top > 7) { const nb = Math.round(w.top / st.B), g = w.top / nb, e = w.Z[0], D_ = KONUT[V]; for (let i = 0; i <= nb; i++) { const a = i > 0 ? T[kirp(D_, Math.min(i - 1, nb - i))] : 0, c = i < nb ? T[kirp(D_, Math.min(i, nb - 1 - i))] : 0; if (a === T.CAM || c === T.CAM || i === 0 || i === nb) { const s = Math.min(w.top - .2, Math.max(.2, i * g)); kutu(e, s - .2, s + .2, 0, .15, yk + .12, yt - .55, mal, t, 3); } }
        if (V !== 5) for (let i = 0; i < nb; i++) { const c = kirp(D_, Math.min(i, nb - 1 - i)); if (c !== 'CAM' || (i > 0 && kirp(D_, Math.min(i - 1, nb - i)) === 'CAM')) continue; let j = i + 1; while (j < nb && kirp(D_, Math.min(j, nb - 1 - j)) === 'CAM') j++; const s0 = i * g - .5, s1 = j * g + .5; kutu(e, s0, s1, -.3, .28, yt + .55, yt + 2.3, mal, t, 7); kutu(e, s0 - .2, s1 + .2, -.4, .45, yt + 2.3, yt + 2.55, mal, t, 15); } }
      if (g_ && govde) { const AKS = [250, 249, 245];
        if (g_ === 1 && nk > 0) for (const E of HL) { silme(E, yk - .12, yk + .1, .09, 2, AKS); silme(E, yt - .34, yt, .16, 2, AKS); }
        if (g_ === 2 && ALN) for (const E of HL) silme(E, yt - .25, yt + 1.45, .85, 2, AKS);
        if (g_ === 3) { for (const E of HL) { silme(E, yk - .2, yk + .1, .14, 0, t); silme(E, yt - .5, yt - .12, .3, 0, t); }
          if (ALN) for (const w of W) if (w.duz && w.top > 22 && w.yol < 60) { const e = w.Z[0], m = Math.max(1, Math.round(w.top / 24)); for (let i = 0; i < m; i++) { const s = w.top * (i + .5) / m; kutu(e, s - 3.6, s + 3.6, -.3, .34, yt + .3, yt + 1.2, 0, t, 7); kutu(e, s - 2.5, s + 2.5, -.3, .34, yt + 1.2, yt + 1.75, 0, t, 7); kutu(e, s - 1.2, s + 1.2, -.3, .34, yt + 1.75, yt + 2.1, 0, t, 7); } } }
        if (g_ === 4) { for (const E of HL) silme(E, yt - .3, yt + 1.5, .1, 2, AKS); // ak üst guşak, gara deşikler, ak dik çyzyklar
          for (const w of W) if (w.duz && w.top > 2.2) { const nb = Math.max(1, Math.round(w.top / st.B)), g = w.top / nb, e = w.Z[0]; for (let i = 0; i <= nb; i++) if (i % 2 === 0 || i === nb) { const s = Math.min(w.top - .22, Math.max(.22, i * g)); kutu(e, s - .22, s + .22, 0, .26, alt, yt + 1.75, 2, AKS, 7); }
            for (let i = 0; i < nb; i++) { const s = (i + .5) * g; if (g > 2) kutu(e, s - 1.05, s + 1.05, 0, .16, yt + .42, yt + .96, 2, [46, 46, 48], 1); } } }
        if (g_ === 5) { const R = dikd(dis); if (R) { const a = (R.a0 + R.a1) / 2, c = (R.b0 + R.b1) / 2, wa = (R.a1 - R.a0) * .22, wb = (R.b1 - R.b0) * .22, h = 3.4; for (const [dx, dz, p, q] of [[R.ux, R.uz, wa, wb], [-R.uz, R.ux, wb, wa], [-R.ux, -R.uz, wa, wb], [R.uz, -R.ux, wb, wa]]) { const x = a * R.ux - c * R.uz, z = a * R.uz + c * R.ux; kutu({ x: x - dx * p - dz * -q, z: z - dz * p + dx * -q, dx, dz, nx: dz, nz: -dx }, 0, 2 * p, -.1, 0, yt, yt + h, 2, t, 5); } } }
        if (g_ < 5) for (const w of W) if (w.duz && w.yol >= 34 && w.top > 14) { const nb = Math.round(w.top / st.B), g = w.top / nb, e = w.Z[0]; for (let i = 2; i < nb; i += 5) { const s = (i + .5) * g; kutu(e, s - 1.5, s + 1.5, 0, 1.6, y0 + 2.6, y0 + 2.78, 3, [235, 233, 228], 15); kutu(e, s - 1.3, s + 1.3, 0, 1.5, alt, y0 + .12, 3, [200, 198, 192], 7); } }
        if (g_ === 6 && yh > 5) { let w = null; for (const q of W) if (q.duz && q.top > 7 && (!w || q.yol < w.yol || q.yol === w.yol && q.top > w.top)) w = q;
          if (w) { const e = w.Z[0], g = 4.4, s = w.top * (b.c & 1 ? .32 : .68), a = Math.max(.3, s - g / 2), d = 1.1, X = e.x + e.dx * a + e.nx * d, Z = e.z + e.dz * a + e.nz * d, on = { x: X, z: Z, l: g, dx: e.dx, dz: e.dz, nx: e.nx, nz: e.nz, s: 0, na: [e.nx, e.nz], nc: [e.nx, e.nz] }, h = yh / 2;
            for (let k = 0; k < 2; k++) satir({ Z: [on], top: g, duz: true }, y0 + k * h, y0 + (k + 1) * h, 1, () => k ? T.KEM : T.KEK || T.KEM, sd0 + k, 220);
            kutu(e, a, a + g, 0, d, alt, yt, mal, t, 2); kutu(e, a - .25, a + g + .25, 0, d + .3, y0 + h - .14, y0 + h + .1, 0, t, 15); kutu(e, a - .3, a + g + .3, -.2, d + .35, yt - .3, yt, 0, t, 15);
            const tp = yt + 1.75, m = a + g / 2, ic = -3.2, P = (q, r) => [e.x + e.dx * q + e.nx * r, e.z + e.dz * q + e.nz * r], A0 = P(a, d), B0 = P(a + g, d), C0 = P(m, d); uc(kose(A0[0], yt, A0[1], e.nx, 0, e.nz, mal, t, 255, 0, 0), kose(B0[0], yt, B0[1], e.nx, 0, e.nz, mal, t, 255, g, 0), kose(C0[0], tp, C0[1], e.nx, 0, e.nz, mal, t, 255, g / 2, 1.75));
            for (const y of [-1, 1]) { const u = P(m + y * (g / 2 + .55), d + .45), v = P(m + y * (g / 2 + .55), ic), o1 = P(m, d + .45), o2 = P(m, ic), nl = Math.hypot(1.75, g / 2), nx = e.dx * y * 1.75 / nl, nz = e.dz * y * 1.75 / nl, ny = g / 2 / nl, q = [kose(u[0], yt - .38, u[1], nx, ny, nz, 5, [224, 134, 120], 255, 0, 0), kose(v[0], yt - .38, v[1], nx, ny, nz, 5, [224, 134, 120], 255, d - ic, 0), kose(o2[0], tp + .08, o2[1], nx, ny, nz, 5, [224, 134, 120], 255, d - ic, 2.8), kose(o1[0], tp + .08, o1[1], nx, ny, nz, 5, [224, 134, 120], 255, 0, 2.8)]; if (y > 0) kare(q[0], q[1], q[2], q[3]); else kare(q[1], q[0], q[3], q[2]); } } }
        if (cr === 6) for (const E of HL) silme(E, yt + par, yt + par + .1, .62, 8, CATR[6], .3); }
      if (b.s === 3 && !g_) { for (const w of W) if (w.duz && w.top > 12) { const nb = Math.round(w.top / st.B), g = w.top / nb, e = w.Z[0]; for (let i = 0; i <= nb; i += 2) { const s = Math.min(w.top - .22, Math.max(.22, i * g)); kutu(e, s - .22, s + .22, 0, .14, y0, yt, 2, [246, 244, 238], 3); } if (w.yol >= 34) for (let i = 2; i < nb; i += 5) { const s = (i + .5) * g; kutu(e, s - 1.5, s + 1.5, 0, 1.6, y0 + 2.6, y0 + 2.78, 3, [235, 233, 228], 15); kutu(e, s - 1.3, s + 1.3, 0, 1.5, alt, y0 + .12, 3, [200, 198, 192], 7); } } }
      if (b.s < 2 && zem) for (const w of W) if (w.duz && w.yol >= 34 && w.top > 12) { const nb = Math.round(w.top / st.B), g = w.top / nb, e = w.Z[0]; for (let i = 3; i < nb; i += 7) { const s = (i + .5) * g; kutu(e, s - 1.9, s + 1.9, 0, 2.2, y0 + 3.2, y0 + 3.45, mal, t, 15); kutu(e, s - 1.6, s + 1.6, 0, 2.3, alt, y0 + .12, 7, [235, 235, 232], 7); for (const q of [-1.7, 1.7]) kutu(e, s + q - .16, s + q + .16, 1.8, 2.12, alt, y0 + 3.2, mal, t, 3); } }
      if (portikli) { const e = ana.Z[0], g = Math.min(ana.top * .5, b.s === 2 ? 19 : 14), h = b.s === 2 ? Math.min(yh * .7, 9.4) : Math.min(yh - .4, tur === 2 || tur === 4 ? 7.4 : 4.6); portik(e, ana.top / 2, Math.max(7, g), b.s === 2 ? 4.8 : 3.6, y0, h, mal, t, tur !== 11 || V & 1); if (CP) { const p = (s, d) => [e.x + e.dx * s + e.nx * d, e.z + e.dz * s + e.nz * d], s0 = ana.top / 2 - g / 2, s1 = ana.top / 2 + g / 2, D2 = b.s === 2 ? 5.8 : 4.6, a = p(s0, 0), c = p(s0, D2), d = p(s1, D2), f = p(s1, 0); CP.push(...a, ...c, 1, ...c, ...d, 1, ...d, ...f, 1); }
        if ([2, 3, 4, 5].includes(tur)) tabela.push(e.x + e.dx * ana.top / 2 + e.nx * ((b.s === 2 ? 4.8 : 3.6) + .06), y0 + h - Math.max(.9, h * .13) / 2, e.z + e.dz * ana.top / 2 + e.nz * ((b.s === 2 ? 4.8 : 3.6) + .06), Math.atan2(e.nx, e.nz), mek ? g * .84 : Math.min(g * .8, 8), mek ? .9 : .62, -tur, 9); }
      else if (buyuk && ana && !var_) { const e = ana.Z[0]; tabela.push(e.x + e.dx * ana.top / 2 + e.nx * .2, y0 + G + Math.min(1.3, (yh - G) * .5), e.z + e.dz * ana.top / 2 + e.nz * .2, Math.atan2(e.nx, e.nz), Math.min(ana.top * .5, 12), 1.5, -tur, 9); kutu(e, Math.max(.2, ana.top / 2 - 9), Math.min(ana.top - .2, ana.top / 2 + 9), 0, 2.4, y0 + G * .8, y0 + G * .88, mal, t, 15); }
      if (mek && govde && al > 300 && yh > 3.2) { // mekdebiň ady diwarda: esasy ýüzünde (öňi sütünli bolmasa) we ýola bakýan garşy ýüzünde
        const L = W.filter(w => w.duz && w.top > 8).sort((a, c) => agr(c) - agr(a)), on = portikli ? ana : L[0], e0 = on && on.Z[0], ars = e0 && L.find(w => w.yol < 40 && w.top > 20 && w.Z[0].nx * e0.nx + w.Z[0].nz * e0.nz < -.5);
        for (const w of [portikli ? null : on, ars]) if (w) { const e = w.Z[0], s = w.top / 2; tabela.push(e.x + e.dx * s + e.nx * .14, yh > 6 ? y0 + st.F + .1 : yt - .5, e.z + e.dz * s + e.nz * .14, Math.atan2(e.nx, e.nz), Math.min(w.top * .8, 14), 1.05, -2, 9); }
      }
      /* üst silme, parapet */
      if (korn) for (const E of HL) { const k = b.s < 3 ? 1 : .6; silme(E, yt - .5 * k, yt - .15 * k, .32 * k, mal, t); silme(E, yt - .15 * k, yt + .12, .62 * k, mal, t); }
      else if (b.k === 2 && !ev) for (const E of HL) silme(E, yt - .3, yt, .25, mal, t);
      if (par && b.k < 2) for (const E of HL) silme(E, yt + (korn ? .12 : 0), yt + par, korn ? .04 : .06, mal, t, .24); else if (par) for (const E of HL) silme(E, yt, yt + par, .02, mal, t, .2);
      M.detay(false);
      /* çatı donanımı */
      if (b.k < 2 && al > 380 && yh > 8 && !ev) { const R = dikd(dis); if (R && al / R.al > .7) { const n = Math.min(3, 1 + (al / 900 | 0)); for (let i = 0; i < n; i++) { const a = R.a0 + (R.a1 - R.a0) * ((i + .5) / n), c = (R.b0 + R.b1) / 2, w = 1.6, h = 2.3, x = a * R.ux - c * R.uz, z = a * R.uz + c * R.ux; for (const [dx, dz] of [[R.ux, R.uz], [-R.uz, R.ux], [-R.ux, -R.uz], [R.uz, -R.ux]]) kutu({ x: x - dx * w - dz * w, z: z - dz * w + dx * w, dx, dz, nx: -dz, nz: dx }, 0, 2 * w, -.1, 0, yt, yt + h, b.s === 3 ? 3 : mal, t, 5); cati([Float64Array.of(x - w * 1.3, z - w * 1.3, x + w * 1.3, z - w * 1.3, x + w * 1.3, z + w * 1.3, x - w * 1.3, z + w * 1.3)], yt + h, 11, [200, 198, 194]); } } }
    }
    const R = dikd(dis), dolu = R ? al / R.al : 0, enk = R ? Math.min(R.a1 - R.a0, R.b1 - R.b0) : 0, rk = b.c / 256, eski = b.s === 3 && b.h1 < 14 && !kaba && !g_;
    if (cr && cr < 6 && !kaba || cr && cr < 6 && yhD(b) < 16) { const E0 = kaba ? null : HLs; if (dolu > .8 && enk < 26) egik(R, y1 + (ev ? 0 : .05), Math.min(4.2, enk * .23), g_ === 6 ? 5 : 8, g_ === 6 ? [224, 134, 120] : ct, ev ? .45 : .6); else if (E0) etek(E0, y1 + .05, al, ct); else cati(hal, y1 + .04, 8, ct); }
    else if ((ev && dolu > .8 && enk > 3 && enk < 17) || (eski && dolu > .85 && enk > 7 && enk < 17 && b.c % 3 === 0)) { if (ev && b.c % 9 === 1) egik(R, y1, enk * .27, 5, [255, 255, 255], .45); else egik(R, y1 + (ev ? 0 : .1), enk * .24, 8, CATI[(b.c * 7 >> 3) % 7], .45); }
    else if (b.k === 2 && R && dolu > .75 && yh < 3.6 && enk > 5 && enk < 24 && rk < .7) {
      cati(hal, y1, 11, [205, 203, 198]); if (rk < .38) egik(R, y1 + .3, enk * .42, rk < .24 ? 5 : 8, rk < .24 ? [255, 255, 255] : CATI[3], .5);
      else { const a = (R.a0 + R.a1) / 2, c = (R.b0 + R.b1) / 2; kubbe(a * R.ux - c * R.uz, a * R.uz + c * R.ux, y1 + .3, enk * .40, rk < .55 ? [64, 112, 180] : [222, 182, 96]); }
    } else cati(hal, y1 + (ev ? .02 : .04), ev ? 8 : 11, cr ? ct : ev ? CATI[(b.c * 7 >> 3) % 7] : b.s === 3 || b.s === 5 ? [150, 146, 140] : [205, 203, 198]);
    if (kaba) kaba(b, M.nv);
  }
  D.M = M; return M;
}
kok.BINA = { T, TIP, STIL, Ag, binalar, GOZ: [3.4, 3.38, 3.38, 3.38, 3.38, 3.38, 3.59, 3.19, 3.19, 3.17, 3.31, 3.38, 3.6, 3.57, 3.42, 3.38, 3.38, 3.59, 3.19, 3.2, 3.4, 3.17, 3.69, 3.61, 3.36, 3.38, 3.61, 4.03, 3.62, 1.9, 3.1, 3.12] }; // GOZ: her pencere türünün karosu bu aralık genişliğine göre pişirildi (m)
})(typeof self !== 'undefined' ? self : globalThis);
