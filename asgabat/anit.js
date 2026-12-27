/* Aşgabat sürüjisi – aýlawlardaky ýadygärlikler: Jebislik (altyn alaw), Dowamat (ak halkalar), Zemin (gözenekli küýze),
   Oguz han we ogullary, Arkadag, Türkmen alabaýy, Erkanalyk, Ebedilik, Ösüş, Çemen, Ýyldyz. Nokat (0,0,0) aýlawyň ortasynda. */
(function () {
'use strict';
const C = CIZIM, S = SEHIR, PI = Math.PI, TAU = 2 * PI, sin = Math.sin, cos = Math.cos, pow = Math.pow, min = Math.min, max = Math.max;
const AK = [.93, .93, .92], ALT = [.80, .60, .26], KUM = [.90, .91, .93], GRN = [.17, .17, .18], BOZ = [.60, .60, .59], MAV = [.36, .50, .72], KREM = [.80, .75, .64], DAS = [.56, .54, .50];
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nr = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, f_ = (q, u, p) => typeof q === 'function' ? q(u, p) : q;
/* gyraly lenta: P – ýol, W – ini ugry, en we kal ölçegleri */
function lenta(Y, P, W, en, kal, r, t) {
  let on = null; const m = P.length;
  for (let j = 0; j < m; j++) {
    const a = P[max(0, j - 1)], b = P[min(m - 1, j + 1)], g = nr([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = j / (m - 1); let w = f_(W, u, P[j]); const d = w[0] * g[0] + w[1] * g[1] + w[2] * g[2]; w = nr([w[0] - d * g[0], w[1] - d * g[1], w[2] - d * g[2]]);
    const n = cr(g, w), e = f_(en, u) / 2, k = f_(kal, u) / 2, q = (s, y) => [P[j][0] + w[0] * s * e + n[0] * y * k, P[j][1] + w[1] * s * e + n[1] * y * k, P[j][2] + w[2] * s * e + n[2] * y * k];
    const c = [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], N = [[-n[0], -n[1], -n[2]], w, n, [-w[0], -w[1], -w[2]]], h = N.map((v, i) => [Y.kose(c[i], v, r, t), Y.kose(c[(i + 1) % 4], v, r, t)]);
    if (on) for (let i = 0; i < 4; i++) { Y.ucgen(on[i][0], on[i][1], h[i][1]); Y.ucgen(on[i][0], h[i][1], h[i][0]); } on = h;
  }
}
const cevir = (p, a) => { const c = cos(a), s = sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
/* f(i) guran bölegini dik okuň daşynda n gezek aýla */
const ayla = (Y, n, f, a0 = 0) => { for (let i = 0; i < n; i++) { const b = Y.v.length / 3; f(i); const a = a0 + i / n * TAU; Y.donustur(b, (p, m) => [cevir(p, a), cevir(m, a)]); } };
const dizi = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
/* nokatlaryň üstünden tekiz egri: K = [[u, baha], …] */
function egri(K, u) { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], t = min(1, max(0, (u - a[0]) / h)), e = j => { const p = K[max(0, j - 1)], q = K[min(K.length - 1, j + 1)]; return (q[1] - p[1]) / (q[0] - p[0] || 1); }, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * e(i) + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * e(i + 1); }
const elips = (Y, c, R, r, t, sg = 12, ey = 0) => { const b = Y.v.length / 3; Y.kure(0, 0, 0, 1, r, t, sg); const k = cos(ey), s = sin(ey); Y.donustur(b, (p, m) => { const q = [p[0] * R[0], p[1] * R[1], p[2] * R[2]], n = nr([m[0] / R[0], m[1] / R[1], m[2] / R[2]]); return [[q[0] + c[0], q[1] * k - q[2] * s + c[1], q[1] * s + q[2] * k + c[2]], [n[0] * 126, (n[1] * k - n[2] * s) * 126, (n[1] * s + n[2] * k) * 126]]; }); };
/* aýlawyň ak nagyşly haýaty we plitka meýdany */
function hayat(Y, R, h = 1.45) {
  Y.donel(0, 0, [[R + .5, -1.6], [R + .5, .42], [R + .12, .46]], 60, GRN, 1); Y.donel(0, 0, [[R + .12, .4], [R + .12, h], [R + .24, h], [R + .24, h + .13], [R - .34, h + .13], [R - .34, h], [R - .22, h], [R - .22, .2]], 60, AK, 1); Y.donel(0, 0, [[R - .1, .3], [0, .31]], 40, BOZ, 1);
  ayla(Y, 60, i => { const z = R + .135, q = (x0, x1, y0, y1, r, t) => Y.dort([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], r, t); q(-.92, -.36, .72, 1.18, [.58, .59, .60], 0); q(.36, .92, .72, 1.18, [.58, .59, .60], 0); q(-.80, -.48, .82, 1.08, AK, 0); q(.48, .80, .82, 1.08, AK, 0); Y.dort([0, .66, z], [.27, .95, z], [0, 1.24, z], [-.27, .95, z], i % 5 ? [.58, .59, .60] : ALT, i % 5 ? 0 : 3); });
}
/* garamtyl demir gözenek (Zemin, Dowamat) */
function gozenek(Y, R, r, n = 44) { for (const y of [.18, .95, 1.12]) Y.halkaBoru(0, y, 0, R, .035, 'y', 64, r, 0, 0, TAU, 4); ayla(Y, n, () => { Y.kutu(-.05, .05, -.4, 1.2, R - .05, R + .05, r, 0); const b = Y.v.length / 3; Y.halkaBoru(0, 0, 0, .33, .028, 'z', 10, r, 0, 0, TAU, 3); const a = PI / n; Y.donustur(b, (p, m) => [cevir([p[0], p[1] + .56, p[2] + R], a), cevir(m, a)]); }); }
const sekil = (ad, f, r, t, d = 1) => (Y, P = SUS.P && SUS.P[ad]) => { if (P) SUS.gosul(Y, P, f, r, t, d); };

const Z = {
  jebislik(Y) { // altyn alaw, kümüş akymlar
    hayat(Y, 22); Y.donel(0, 0, [[3.2, .3], [3.2, .9], [2.7, 1.0], [2.7, 1.5], [1.4, 1.7]], 24, AK, 1); Y.donel(0, 0, [[.85, 1.6], [.72, 8.6], [1.5, 10.6]], 12, [.42, .44, .47], 8);
    ayla(Y, 8, () => Y.boru([[0, 1.5, 1.45], [0, 5, 1.25], [0, 8.4, 1.3], [0, 10.0, 1.75], [0, 10.9, 2.2]], .17, 6, KUM, 4)); for (const y of [3.4, 6.2, 8.6]) Y.halkaBoru(0, y, 0, 1.3, .07, 'y', 20, KUM, 4);
    ayla(Y, 8, () => Y.boru(dizi(20, u => { const r = 1.7 + 17.2 * pow(u, .92), a = 1.42 * pow(u, 1.2); return [sin(a) * r, 10.75 - 10.5 * pow(u, 2.1), cos(a) * r]; }), dizi(20, u => .30 + .22 * sin(min(1, u * 1.5) * PI * .5)), 8, KUM, 4));
    const K = [[0, 1.75], [.10, 2.75], [.26, 3.40], [.42, 3.2], [.60, 2.35], [.78, 1.30], [.91, .52], [1, .04]]; ayla(Y, 10, () => lenta(Y, dizi(24, u => { const r = egri(K, u), a = 2.5 * u; return [sin(a) * r, 10.3 + 12.4 * u, cos(a) * r]; }), u => [cos(2.5 * u), 0, -sin(2.5 * u)], u => .10 + egri(K, u) * .47, .09, ALT, 3));
    Y.donel(0, 0, [[.10, 22.2], [0, 23.4]], 8, ALT, 3);
  },
  dowamat(Y) { // bäş ak ýarymaý we altyn daragt
    Y.donel(0, 0, [[22.4, -1.6], [22.4, .30], [0, .31]], 60, BOZ, 1); gozenek(Y, 22, AK, 48); Y.donel(0, 0, [[9.5, .3], [9.5, .75], [8.6, .76], [8.6, 1.2], [0, 1.21]], 40, GRN, 1); Y.donel(0, 0, [[3.4, 1.2], [3.0, 2.2], [1.6, 2.9], [1.5, 3.3], [0, 3.31]], 20, GRN, 1);
    const yer = (b, R = 9.1) => [0, 12.1 + R * sin(b), R * cos(b)]; ayla(Y, 5, () => {
      lenta(Y, dizi(5, u => [0, .6 + 2.9 * pow(u, .8), 8.4 - 5.6 * pow(u, .75)]), [0, .5, 1], u => 1.5 + .5 * u, 1.15, GRN, 1);
      lenta(Y, dizi(30, u => yer(-1.32 + 2.72 * u)), (u, p) => [0, p[1] - 12.1, p[2]], u => .30 + 2.35 * pow(sin(PI * min(1, .13 + u * .87)), .8), u => .85 - .25 * u, AK, 0);
      for (let i = 0; i < 5; i++) { const b = -.18 + i * .19, p = yer(b, 9.05), q = Y.v.length / 3, c = cos(b), s = sin(b); Y.kutu(-.48, .48, -.52, .52, -.52, .52, GRN, 0); Y.kutu(-.50, .50, -.30, .30, -.30, .30, ALT, 3); Y.kutu(-.51, .51, -.11, .11, -.42, .42, AK, 0); Y.donustur(q, (v, m) => [[v[0], p[1] + v[1] * c + v[2] * s, p[2] - v[1] * s + v[2] * c], [m[0], m[1] * c + m[2] * s, -m[1] * s + m[2] * c]]); }
    }, PI / 5);
    Y.donel(0, 0, [[1.25, 3.2], [1.25, 3.6], [.92, 3.9], [.74, 7], [.66, 10.2], [.95, 10.9], [.6, 11.2]], 18, ALT, 3); ayla(Y, 9, () => Y.boru([[0, 3.8, .98], [0, 7, .78], [0, 10.4, .70]], .07, 4, AK, 0));
    for (const y of [-1, 1]) ayla(Y, 22, () => Y.boru(dizi(9, u => { const r = .55 + 4.75 * pow(u, 1.25), a = y * .75 * u; return [sin(a) * r, 10.7 + 5.3 * pow(u, .55) - .55 * u * u, cos(a) * r]; }), .055, 4, ALT, 3)); for (const [r, y] of [[5.3, 15.45], [4.2, 15.35], [2.9, 14.55]]) Y.halkaBoru(0, y, 0, r, .07, 'y', 40, ALT, 3, 0, TAU, 5);
  },
  zemin(Y) { // metal gözenekli küýze we togalak
    Y.donel(0, 0, [[20.4, -1.6], [20.4, .28], [16.6, .29], [16.6, .95], [13.6, .96], [13.6, 1.55], [10.4, 1.56], [10.4, 2.1], [0, 2.11]], 64, [.84, .82, .77], 1); gozenek(Y, 19.4, [.20, .17, .14], 52);
    const K = [[0, 8.3], [.04, 6.9], [.10, 5.25], [.20, 3.75], [.34, 2.55], [.48, 1.85], [.58, 1.62], [.68, 2.05], [.77, 2.95], [.84, 3.25], [.91, 2.85], [1, 1.65]], y = u => 2.0 + 20 * u, R = u => egri(K, u);
    ayla(Y, 8, () => { lenta(Y, dizi(34, u => [0, y(u), R(u)]), [1, 0, 0], u => .42 + 1.0 * pow(1 - min(1, u / .5), 1.6) + .5 * max(0, sin((u - .58) / .42 * PI)), .16, MAV, 8); });
    ayla(Y, 8, () => { lenta(Y, dizi(18, u => { const v = .004 + .56 * u; return [0, y(v), R(v) - .10]; }), [1, 0, 0], u => .1 + 2.5 * sin(PI * pow(u, .62)) * (1 - u * .55), .07, [.86, .88, .88], 0); for (const s of [-1, 1]) Y.boru(dizi(22, u => { const v = .30 + .66 * u, a = s * (.02 + .34 * sin(PI * min(1, u * 1.02))); return [sin(a) * R(v), y(v), cos(a) * R(v)]; }), .085, 5, KUM, 4); }, PI / 8);
    ayla(Y, 16, i => Y.boru(dizi(12, u => { const v = .60 * u, a = (i % 2 ? 1 : -1) * .19 * (1 - u); return [sin(a) * (R(v) + .02), y(v), cos(a) * (R(v) + .02)]; }), .06, 4, KUM, 4));
    Y.donel(0, 0, dizi(16, u => { const v = .62 + .36 * u; return [R(v) * .94, y(v)]; }), 24, [.50, .47, .20], 3); for (const v of [.60, .74, .84, .95]) Y.halkaBoru(0, y(v), 0, R(v) + .03, .08, 'y', 32, ALT, 3, 0, TAU, 5);
    Y.kure(0, 23.3, 0, 2.05, [.42, .47, .20], 3, 24); ayla(Y, 8, i => { for (const s of [-1, 1]) Y.boru(dizi(14, u => { const b = -1.35 + 2.8 * u, a = s * 1.1 * u; return [sin(a) * 2.08 * cos(b), 23.3 + 2.08 * sin(b), cos(a) * 2.08 * cos(b)]; }), .035, 4, ALT, 3); });
  },
  oguz(Y) { // Oguz han we alty ogly: basgançakly minara, sütünler, howuzlar
    const RIM = [[43.5, -18.2], [42.3, -21.8], [40.2, -25], [37.3, -27.5], [31.4, -30], [29.9, -34.6], [27.9, -37.5], [25.1, -39.9], [21.8, -41.4], [18.2, -42.1], [11, -41.6], [8.8, -44], [5.6, -45.8], [2.1, -46.8], [-1.6, -46.8], [-5.1, -45.9], [-8.3, -44.2], [-11, -41.6], [-14.6, -42.7], [-18.5, -42.7], [-22.2, -41.8], [-25.5, -39.9], [-28.2, -37.2], [-30.2, -33.9], [-31.2, -30.2], [-34.7, -29.3], [-37.8, -27.4], [-40.3, -24.8], [-42.2, -21.7], [-43.1, -18.2], [-42.8, -10.9], [-46.4, -6.8], [-47.9, -3.4], [-48.5, .2], [-48.2, 3.8], [-47.1, 7.2], [-45.1, 10.3], [-42.9, 12.5], [-43.7, 16.5], [-43.3, 20.5], [-42.1, 24], [-40, 27.1], [-37, 29.7], [-31.5, 31.9], [-29.9, 36.6], [-27.8, 39.5], [-25.1, 41.8], [-21.8, 43.4], [-18.3, 44.2], [-14.6, 44.1], [-11.2, 43.1], [-5, 47.5], [-1.5, 48.5], [2.2, 48.6], [5.8, 47.7], [9, 45.9], [12.2, 42.5], [15.9, 43.5], [19.7, 43.5], [23.5, 42.6], [26.8, 40.7], [29.6, 38], [31.5, 34.7], [32.6, 31], [35.7, 29.9], [40.5, 26], [42.4, 23], [43.6, 19.6], [44, 16], [43.4, 12.2], [47.1, 8.7], [48.6, 5.4], [49.3, 1.8], [49.1, -1.8], [47.9, -5.3], [45.9, -8.3], [43.2, -10.7], [43.8, -14.5]];
    { const P = RIM.concat([RIM[0], RIM[1]]).map(p => [p[0], .42, p[1]]); lenta(Y, P, [0, 1, 0], 1.6, .75, KREM, 1); }
    Y.donel(0, 0, [[20.6, -1.2], [20.6, .95], [19.8, .95], [19.8, .55], [17.4, .56], [13.6, 2], [10.2, 5], [7.4, 9], [5.4, 13], [4.5, 16.2], [3.2, 16.4]], 36, DAS, 1, { renkler: [[KREM, 1], [KREM, 1], [KREM, 1], [[.30, .45, .48], 6]] .concat(Array(6).fill([DAS, 1])) });
    const K = [[0, 20.2], [.10, 16.6], [.25, 12.9], [.45, 9.3], [.65, 6.9], [.85, 5.35], [1, 4.7]], yol = dizi(16, u => [0, .5 + 16.1 * u, egri(K, u)]);
    ayla(Y, 6, () => { for (const s of [-1, 1]) { const b = Y.v.length / 3; lenta(Y, yol, (u, p) => [0, .5, 1], 1.5, .95, KREM, 1); for (let j = 1; j < 16; j += 2) { const p = yol[j]; Y.kure(0, p[1] + .75, p[2] + .28, .17, [.45, .36, .2], 12, 5); } Y.donustur(b, (p, m) => [[p[0] + s * 1.75, p[1], p[2]], m]); const q = Y.v.length / 3; Y.donel(0, 0, [[0, -.75], [1.35, -.75], [1.35, -.45], [1.12, -.4], [1.12, .4], [1.35, .45], [1.35, .75], [0, .75]], 16, KREM, 1); Y.donustur(q, (p, m) => [[p[1] + s * 1.75, p[0] + 16.7, p[2] + 5.0], [m[1], m[0], m[2]]].map((v, i) => i ? v : v)); }
      lenta(Y, yol.map(p => [0, p[1] - .15, p[2] - .35]), [1, 0, 0], 2.7, .2, [.60, .68, .70], 6); }, PI / 6);
    const sutun = (R, h, sg) => { Y.donel(0, 0, [[R * 1.45, 0], [R * 1.45, h * .05], [R * 1.12, h * .08], [R, h * .1], [R * .96, h * .82], [R * 1.12, h * .86], [R * 1.32, h * .92], [R * 1.45, h * .94], [R * 1.45, h], [0, h]], sg, KREM, 1); for (let i = 1; i < 6; i++) Y.donel(0, 0, [[R * .98, h * (.1 + i * .115)], [R * 1.09, h * (.115 + i * .115)], [R * .98, h * (.13 + i * .115)]], sg, [.40, .31, .18], 12); };
    { const b = Y.v.length / 3; sutun(2.5, 9, 26); Y.donustur(b, (p, m) => [[p[0], p[1] + 15.4, p[2]], m]); } sekil('at', p => [p[0] * 1.9, 24.4 + p[1] * 1.9, p[2] * 1.9], ALT, 3)(Y); sekil('bus', p => [-p[0] * 2, 25.6 + p[1] * 2, -p[2] * 2 + .1], ALT, 3, -1)(Y);
    ayla(Y, 6, () => { const b = Y.v.length / 3; Y.donel(0, 0, [[6.2, -.8], [6.2, 1.0], [5.5, 1.0], [5.5, .2], [2, .2]], 30, KREM, 1, { renkler: [[KREM, 1], [KREM, 1], [KREM, 1], [[.26, .46, .52], 6]] }); sutun(1.55, 9.2, 20); sekil('adam', p => [-p[0] * 2.5, 9.2 + p[1] * 2.5, -p[2] * 2.5], ALT, 3, -1)(Y); Y.donustur(b, (p, m) => [[p[0], p[1], p[2] + 33.9], m]); });
    ayla(Y, 6, () => { const b = Y.v.length / 3; Y.donel(0, 0, [[3.6, -.8], [3.6, .9], [3.0, .9], [3.0, .3], [.5, .31]], 22, KREM, 1, { renkler: [[KREM, 1], [KREM, 1], [KREM, 1], [[.26, .46, .52], 6]] }); Y.donustur(b, (p, m) => [[p[0], p[1], p[2] + 29.5], m]); }, PI / 6);
    const F = []; for (let i = 0; i < 6; i++) { const a = PI / 6 + i * PI / 3; F.push([sin(a) * 29.5, .3, cos(a) * 29.5, 7.5]); for (const e of [-.12, .12]) for (const r of [38.5, 42]) F.push([sin(a + e * 1.5) * r * .95, 0, cos(a + e * 1.5) * r * .95, 2.6]); const g = i * PI / 3; for (let k = 0; k < 6; k++) { const q = k * PI / 3 + .4; F.push([sin(g) * 33.9 + sin(q) * 4.2, .2, cos(g) * 33.9 + cos(q) * 4.2, 2.4]); } for (const e of [-.2, .2]) F.push([sin(g + e) * 41.5, 0, cos(g + e) * 41.5, 3.2]); } return F;
  },
  arkadag(Y) { // ak mermer gaýa we altyn atly
    Y.donel(0, 0, [[17, -1.6], [17, .5], [16.2, .52], [16.2, 1.0], [15.4, 1.02], [15.4, 1.5], [0, 1.51]], 44, AK, 1); Y.donel(0, 0, [[17.3, .45], [17.3, 1.35], [17.0, 1.35], [17.0, .45]], 44, AK, 1);
    const H = [[0, 0, 4.2, 5.2, 0], [2.4, .1, 3.7, 4.8, .1], [5, -.2, 3.2, 4.4, 0], [7.6, -.9, 3.0, 3.6, .2], [10, -2.0, 2.9, 2.8, .1], [12.2, -3.1, 2.7, 2.4, 0], [14, -3.9, 2.2, 2.2, .1], [14.7, -4.0, 1.7, 1.8, 0]], n = 11, hal = H.map(([y, x, a, b, k], j) => Array.from({ length: n }, (_, i) => { const t = (i + (j % 2) * .5) / n * TAU, q = 1 + (S.karma(i, j, 21) - .5) * (j === H.length - 1 ? .08 : .30), ark = cos(t) > 0 ? 1 + .95 * pow(1 - y / 15, 1.1) : 1; return [x + cos(t) * a * q * ark, 1.5 + y + (j && j < H.length - 1 ? (S.karma(i, j, 22) - .5) * 1.1 : 0), sin(t) * b * q]; }));
    const uc = (a, b, c) => { const m = nr(cr([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])), k = [a, b, c].map(p => Y.kose(p, m, AK, 1)); Y.ucgen(k[0], k[1], k[2]); };
    for (let j = 0; j + 1 < hal.length; j++) for (let i = 0; i < n; i++) { const a = hal[j][i], b = hal[j][(i + 1) % n], c = hal[j + 1][i], d = hal[j + 1][(i + 1) % n]; if (j % 2) { uc(a, c, d); uc(a, d, b); } else { uc(a, c, b); uc(b, c, d); } } { const u = hal[hal.length - 1], o = [-4, 16.25, 0]; for (let i = 0; i < n; i++) uc(u[i], o, u[(i + 1) % n]); }
    const f = k => p => [-4.1 - (p[2] * k), 16.1 + p[1] * k, p[0] * k]; sekil('at', f(1.75), ALT, 3)(Y); sekil('bus', p => [-4.2 + p[2] * 1.9, 17.2 + p[1] * 1.9, -p[0] * 1.9], ALT, 3, 1)(Y); Y.boru([[-4.5, 20.0, .35], [-5.2, 20.6, .6], [-5.7, 21.5, .7]], .14, 5, ALT, 3); lenta(Y, [[-5.7, 21.6, 0], [-5.75, 21.85, .7], [-5.7, 21.6, 1.4]], [1, 0, 0], .4, .1, AK, 0);
    const F = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; F.push([sin(a) * 12.6, 1.4, cos(a) * 12.6, 3.4]); } return F;
  },
  alabay(Y) { // altyn alabaý, ekranly ak sütün
    hayat(Y, 17.5); for (let i = 0; i < 4; i++) Y.kutu(-5.4 + i * .5, 5.4 - i * .5, .3 + i * .3, .6 + i * .3, -6.4 + i * .5, 6.4 - i * .5, AK, 1); Y.kutu(-2.7, 2.7, 1.5, 9.6, -3.7, 3.7, AK, 1); Y.kutu(-3.1, 3.1, 9.6, 10.1, -4.1, 4.1, AK, 1); Y.kutu(-3.15, 3.15, 9.42, 9.6, -4.15, 4.15, ALT, 3); Y.kutu(-2.95, 2.95, 1.5, 2.2, -3.95, 3.95, AK, 1); for (const s of [-1, 1]) { Y.kutu(s > 0 ? 2.7 : -2.78, s > 0 ? 2.78 : -2.7, 2.8, 8.8, -3.2, 3.2, [.05, .07, .10], 6); Y.kutu(-2.2, 2.2, 2.8, 8.8, s > 0 ? 3.7 : -3.78, s > 0 ? 3.78 : -3.7, [.05, .07, .10], 6); }
    const b = Y.v.length / 3, E_ = (c, R, e) => elips(Y, c, R, ALT, 3, 14, e); E_([0, 3.35, 0], [1.05, 1.12, 2.35]); E_([0, 3.45, 1.45], [1.18, 1.42, 1.25]); E_([0, 3.35, -1.65], [1.02, 1.2, 1.1]); Y.boru([[0, 3.7, 1.7], [0, 4.4, 2.2], [0, 5.0, 2.65]], [1.12, .95, .82], 12, ALT, 3); E_([0, 5.25, 2.95], [.88, .82, .92]); E_([0, 4.98, 3.72], [.50, .44, .72], .12); E_([0, 5.08, 4.32], [.20, .15, .14]); for (const s of [-1, 1]) E_([s * .72, 5.55, 2.65], [.16, .34, .26]);
    for (const s of [-1, 1]) { Y.boru([[s * .66, 3.3, 1.55], [s * .70, 1.8, 1.6], [s * .70, .5, 1.6], [s * .70, .1, 1.72]], [.62, .44, .34, .40], 10, ALT, 3); E_([s * .70, .20, 1.95], [.40, .24, .52]); Y.boru([[s * .62, 3.3, -1.75], [s * .72, 2.2, -1.75], [s * .70, 1.45, -2.35], [s * .70, .5, -2.1], [s * .70, .1, -2.0]], [.80, .66, .38, .32, .38], 10, ALT, 3); E_([s * .70, .20, -1.75], [.40, .24, .52]); } Y.boru([[0, 3.9, -2.5], [0, 4.6, -3.2], [0, 5.5, -3.25], [0, 6.0, -2.65], [0, 5.75, -2.1], [.1, 5.3, -2.15]], [.30, .36, .38, .34, .28, .16], 9, ALT, 3); Y.donustur(b, (p, m) => [[p[0], p[1] + 10.1, p[2]], m]);
  },
  erkanalyk(Y) { // uçup barýan kümüş guşlar
    hayat(Y, 16); Y.donel(0, 0, [[5.4, .3], [5.4, 1.1], [4.4, 1.2], [4.2, 2.5], [4.7, 2.7], [4.7, 3.0], [0, 3.01]], 28, AK, 1); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .5 + 2.9 * Math.sqrt(i / 26); elips(Y, [cos(a) * r, 3.0 + 1.5 * (1 - r / 3.6), sin(a) * r], [.95 - r * .1, .55 + .9 * (1 - r / 3.6), .8], KUM, 4, 7, (S.karma(i, 3, 5) - .5)); }
    const gus = (X, y, z, a, dik, k) => { const b = Y.v.length / 3; Y.boru([[0, -.5, -1.9], [0, -.15, -.9], [0, .05, 0], [0, .35, .9], [0, .75, 1.35], [0, .85, 1.75]], [.10, .34, .46, .34, .24, .03], 8, KUM, 4); lenta(Y, [[0, -.45, -1.7], [0, -.75, -2.5], [0, -1.25, -3.3]], [1, 0, 0], u => .35 + .75 * u, .07, KUM, 4);
      for (const s of [-1, 1]) { const ke = u => [s * (.3 + 3.5 * u), .15 + 2.9 * pow(u, .75) - .9 * u * u, .35 + .7 * u - 1.1 * u * u]; Y.boru(dizi(8, ke), dizi(8, u => .20 - .13 * u), 6, KUM, 4); for (let i = 0; i < 9; i++) { const u = (i + .4) / 9, p = ke(u), L = 1.3 + 1.5 * u, d = [s * (.15 + .75 * u), -.35 + .35 * u, -1]; lenta(Y, dizi(3, q => [p[0] + d[0] * L * q, p[1] + d[1] * L * q - .25 * q * q, p[2] + d[2] * L * q * .85]), [1, .25 * s, .3], q => .46 * (1 - .75 * q * q), .045, KUM, 4); } }
      const c = cos(dik), n = sin(dik); Y.donustur(b, (p, m) => { const f = v => cevir([v[0], v[1] * c + v[2] * n, -v[1] * n + v[2] * c], a), q = f([p[0] * k, p[1] * k, p[2] * k]); return [[q[0] + X, q[1] + y, q[2] + z], f(m)]; }); };
    gus(-.5, 9.2, 0, .5, 1.05, 1.12); gus(1.5, 7.2, .7, 1.7, .80, .95); gus(-1.1, 6.6, -1.2, 3.6, .85, .92); Y.boru([[0, 3.5, 0], [-.2, 6, -.1], [-.5, 8.6, 0]], [.5, .28, .16], 7, KUM, 4); Y.boru([[0, 3.6, 0], [.9, 5.4, .4], [1.4, 6.6, .6]], [.4, .22, .13], 6, KUM, 4); Y.boru([[0, 3.6, 0], [-.6, 5, -.7], [-1, 6, -1.1]], [.4, .2, .12], 6, KUM, 4);
  },
  ebedilik(Y) { // sekizlik we ömür tigri
    hayat(Y, 23); Y.donel(0, 0, [[6.4, .3], [6.4, .9], [5.2, .95], [5.2, 1.5], [0, 1.51]], 32, AK, 1); Y.donel(0, 0, [[2.2, 1.5], [1.5, 2.1], [1.2, 3.2], [0, 3.21]], 20, GRN, 1);
    const p = u => { const a = u * TAU - PI / 2; return [5.2 * sin(2 * a) * (sin(a) > 0 ? .82 : 1), 10.2 + 7.4 * sin(a), 1.35 * cos(a)]; }; lenta(Y, dizi(72, p), (u, q) => [.25 * sin(u * TAU), 0, 1], 1.9, .42, AK, 0); for (const s of [-1, 1]) lenta(Y, dizi(72, u => { const q = p(u); return [q[0], q[1], q[2] + s * .98]; }), [0, 0, 1], .14, .50, ALT, 3);
    for (const [y, r] of [[6.4, 2.1], [14.2, 1.7]]) { Y.halkaBoru(0, y, 0, r, .16, 'z', 36, KUM, 4, 0, TAU, 8); for (let i = 0; i < 8; i++) { const a = i * PI / 4; Y.boru([[0, y, 0], [cos(a) * r, y + sin(a) * r, 0]], .05, 5, KUM, 4); } Y.kure(0, y, 0, .42, ALT, 3, 12); }
  },
  osus(Y) { // kirişli ösüş
    hayat(Y, 16.5); Y.donel(0, 0, [[5.4, .3], [5.4, .9], [4.4, .95], [4.4, 1.5], [0, 1.51]], 32, AK, 1);
    ayla(Y, 3, () => { const A = u => { const a = .1 + 1.15 * u; return [sin(a) * (4 - 3.1 * u), 1.4 + 15.5 * pow(u, .9), cos(a) * (4 - 3.1 * u)]; }, B = u => { const a = 1.5 + .75 * u; return [sin(a) * (3.4 + 1.6 * sin(PI * u)), 1.4 + 11 * u, cos(a) * (3.4 + 1.6 * sin(PI * u))]; }; lenta(Y, dizi(22, A), (u, p) => [p[0], 0, p[2]], u => .95 - .7 * u, u => .38 - .22 * u, AK, 0); lenta(Y, dizi(18, B), (u, p) => [p[0], 0, p[2]], u => .8 - .55 * u, u => .34 - .18 * u, AK, 0); for (let i = 0; i < 22; i++) { const u = .04 + i / 23; Y.boru([A(u), B(1 - (1 - u) * .96)], .028, 4, KUM, 4); } }); Y.kure(0, 17.4, 0, .75, ALT, 3, 16); Y.boru([[0, 1.4, 0], [0, 17, 0]], [.28, .10], 8, KUM, 4);
  },
  cemen(Y) { // gül çemeni
    hayat(Y, 18); Y.donel(0, 0, [[4.6, .3], [4.6, .9], [3.6, .95], [3.6, 1.5], [0, 1.51]], 28, AK, 1); const K = [[0, 1.9], [.30, .85], [.40, .72], [.52, .95], [.8, 2.6], [1, 4.1]];
    for (let h = 0; h < 3; h++) { const n = [1, 6, 11][h], k = [0, .55, 1][h], ust = [13.6, 12.7, 11.2][h]; ayla(Y, n, i => { const P = dizi(12, u => { const r = egri(K, u) * k, a = .7 * (1 - u); return [sin(a) * r, 1.4 + (ust - 1.4) * u, cos(a) * r]; }), t = P[12], e = nr([t[0], 3.2, t[2]]); Y.boru(P, .11, 6, [.46, .56, .46], 8); const b = Y.v.length / 3; Y.kure(0, .15, 0, .42, ALT, 3, 10); ayla(Y, 7, () => lenta(Y, [[0, 0, .25], [0, .18, .85], [0, .62, 1.35], [0, .95, 1.42]], [1, 0, 0], u => .25 + .85 * sin(PI * min(1, .15 + u * .8)), .05, (i + h) % 3 ? AK : [.80, .16, .18], 0)); const x = nr(cr([0, 1, 0], [e[0] + 1e-4, e[1], e[2]])), z = cr(x, e); Y.donustur(b, (p, m) => { const f = v => [x[0] * v[0] + e[0] * v[1] + z[0] * v[2], x[1] * v[0] + e[1] * v[1] + z[1] * v[2], x[2] * v[0] + e[2] * v[1] + z[2] * v[2]], q = f(p); return [[q[0] + t[0], q[1] + t[1], q[2] + t[2]], f(m)]; }); }, h * .3); }
    Y.donel(0, 0, [[.92, 5.4], [1.05, 5.6], [1.02, 6.6], [.92, 6.8]], 20, ALT, 3); for (const s of [-1, 1]) lenta(Y, dizi(8, u => [s * (.6 + 1.7 * sin(u * 2.6)), 6.1 + .9 * sin(u * PI) - 1.6 * u, 1.05]), [0, .3, 1], .7, .06, ALT, 3);
  },
  yyldyz(Y) { // sekiz burçly ýyldyzly sütün
    hayat(Y, 20); Y.donel(0, 0, [[5.6, .3], [5.6, .9], [4.6, .95], [4.6, 1.5], [3.6, 1.55], [3.6, 2.1], [0, 2.11]], 8, AK, 1, { keskin: 1, a0: PI / 8 }); ayla(Y, 8, () => lenta(Y, dizi(12, u => [0, 2 + 10.4 * u, 1.9 - 1.2 * sin(u * PI * .5) + .9 * pow(u, 6)]), [1, 0, 0], u => .75 - .28 * u, .30, AK, 1)); Y.donel(0, 0, [[.7, 2], [.5, 12]], 8, ALT, 3); for (const y of [4.5, 7.2, 9.9]) Y.halkaBoru(0, y, 0, 1.9 - 1.2 * sin((y - 2) / 10.4 * PI * .5) + .2, .09, 'y', 32, ALT, 3);
    for (let s = 0; s < 2; s++) { const b = Y.v.length / 3; Y.prizma([[-2.2, -.28], [2.2, -.28], [2.2, .28], [-2.2, .28]], -2.2, 2.2, ALT, 3); Y.kutu(-1.75, 1.75, -1.75, 1.75, -.34, .34, AK, 0); const a = PI / 4 * s, c = cos(a), d = sin(a); Y.donustur(b, (p, m) => [[p[0] * c - p[1] * d, p[0] * d + p[1] * c + 15.4, p[2] * (1 + s * .12)], [m[0] * c - m[1] * d, m[0] * d + m[1] * c, m[2]]]); } for (const s of [-1, 1]) { const b = Y.v.length / 3; Y.kure(0, 0, 0, 1.1, ALT, 3, 16); Y.donustur(b, (p, m) => [[p[0], p[1] + 15.4, p[2] * .35 + s * .36], m]); }
  }
};
/* ady -> [x, z, görünýän aralyk, garaşmaly heýkeller] */
C.ANIT = { jebislik: [3907.5, -1894], dowamat: [3898.1, -600.7], zemin: [3801.5, 1055.3], oguz: [3992.1, -7623.5], arkadag: [330.7, -2274.2], alabay: [-466.1, -5924.8], erkanalyk: [4650.1, -3534.9], ebedilik: [3841.3, 325.8], osus: [4116.8, -2615.2], cemen: [1184.2, -5856.2], yyldyz: [-761.1, -999.8] };
const FIG = { oguz: 1, arkadag: 1 }; C.fiskiEk = [];
C.anitKur = async ad => {
  for (let i = 0; FIG[ad] && !(window.SUS && SUS.P) && i < 60; i++) await new Promise(o => setTimeout(o, 250));
  const Y = C.Yapi(), [x, z] = C.ANIT[ad], F = Z[ad](Y) || [], y = S.H(x, z); for (const f of F) C.fiskiEk.push([x + f[0], y + f[1], z + f[2], f[3]]); if (F.length && C.esyaBoz) C.esyaBoz(); let yuk = 0; for (let i = 0; i < 16; i++) for (const r of ad === 'oguz' ? [18, 40] : [8, 15, 20]) yuk = max(yuk, S.H(x + sin(i * PI / 8) * r, z + cos(i * PI / 8) * r) - y); yuk = min(1.2, max(0, yuk - .12)); return { yer: [x, z], P: Y.son(), yuk };
};
C.anitYakyn = (x, z) => { for (const k in C.ANIT) { const a = C.ANIT[k]; if (Math.abs(a[0] - x) < 60 && Math.hypot(a[0] - x, a[1] - z) < (k === 'oguz' ? 50 : 14)) return true; } return false; };
})();
