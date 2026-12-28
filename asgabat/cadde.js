/* Aşgabat sürüjisi – her caddenin kendi sokak lambası (gerçek fotoğraflara bakılarak elle ölçülendi). */
(function () {
'use strict';
const C = CIZIM;
const AK = [.90, .90, .89], ALT = [.80, .62, .28], GRI = [.66, .69, .71], YAS = [.10, .36, .22], TUR = [.74, .40, .14], CAM = [.93, .93, .87];

/* kurucu yardımcıları; kaba: uzaktan görünen sade ağ */
function Kur(kaba) {
  const Y = C.Yapi(), K = {
    Y, kaba, sg: kaba ? 4 : 9,
    don: (p, r, t, sg) => Y.donel(0, 0, p, sg || K.sg, r, t || 0),
    yay: (P, r, renk, t, n) => { // Catmull-Rom ile yumuşatılmış boru
      n = kaba ? 1 : n || 3; const O = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; O.push([0, 1].map(h => .5 * (2 * b[h] + (c[h] - a[h]) * t + (2 * a[h] - 5 * b[h] + 4 * c[h] - d[h]) * t2 + (3 * b[h] - a[h] - 3 * c[h] + d[h]) * t3))); } } O.push(P[P.length - 1]);
      return Y.boru(O.map(p => [p[0], p[1], p[2] || 0]), kaba ? Math.max(r * 1.15, .028) : r, kaba ? 3 : 5, renk || AK, t || 0); },
    ince: f => { if (!kaba) f(); },
    /* a(x)..b(x) arasını çapraz çubukla doldur */
    kafes: (x0, x1, alt, ust, ad, r, renk, s, t) => { if (kaba) { ad *= 2.1; r *= 1.7; } let e0 = 1e9, e1 = -1e9; for (let i = 0; i <= 12; i++) { const x = x0 + (x1 - x0) * i / 12; e0 = Math.min(e0, alt(x)); e1 = Math.max(e1, ust(x)); }
      for (const y of [1, -1]) for (let c = e0 - (y > 0 ? (x1 - x0) * 1.3 : 0); c < e1 + (y < 0 ? (x1 - x0) * 1.3 : 0); c += ad) { let a = null, b = null; for (let i = 0; i <= 40; i++) { const x = x0 + (x1 - x0) * i / 40, v = c + y * (x - x0) * 1.3; if (v >= alt(x) && v <= ust(x)) { if (!a) a = [x, v]; b = [x, v]; } else if (a) break; } if (a && Math.abs(b[0] - a[0]) > .04) Y.boru([[s * a[0], a[1], 0], [s * b[0], b[1], 0]], r, 3, renk || AK, t || 0); } },
    /* yassı levha: [[x,y],...] */
    levha: (P, k, renk, t) => { const n = P.length, q = []; for (const [x, y] of P) q.push(x, y); const T = KUT.earcut(q); for (const z of [1, -1]) { const b = Y.v.length / 3; P.forEach(p => Y.kose([p[0], p[1], z * k], [0, 0, z], renk, t || 0)); for (let i = 0; i < T.length; i += 3) { const [a, c, d] = [T[i], T[i + 1], T[i + 2]], al = (P[c][0] - P[a][0]) * (P[d][1] - P[a][1]) - (P[c][1] - P[a][1]) * (P[d][0] - P[a][0]); if (al * z > 0) Y.ucgen(b + a, b + c, b + d); else Y.ucgen(b + a, b + d, b + c); } } let al = 0; for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n]; al += a[0] * c[1] - c[0] * a[1]; } for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n], [p, r] = al > 0 ? [a, c] : [c, a]; Y.dort([p[0], p[1], k], [p[0], p[1], -k], [r[0], r[1], -k], [r[0], r[1], k], renk, t || 0); } },
    /* lamba başı: ucu x,y; eğim e */
    bas: (s, x, y, e = 0, L = .82, g = .13) => { const b = Y.v.length / 3; Y.kutu(-L * .3, L * .7, -.01, .075, -g, g, GRI, 0); K.ince(() => Y.kutu(-L * .05, L * .64, -.045, -.01, -g * .8, g * .8, CAM, 5)); const c = Math.cos(e), q = Math.sin(e); Y.donustur(b, (p, n) => [[s * (x + p[0] * c - p[1] * q), y + p[0] * q + p[1] * c, s * p[2]], [s * (n[0] * c - n[1] * q), n[0] * q + n[1] * c, s * n[2]]]); },
    halka: (y, r, h, renk, t) => K.ince(() => K.don([[r * .72, y - h], [r, y - h * .5], [r, y + h * .5], [r * .72, y + h]], renk || ALT, t === undefined ? 3 : t, 9)),
    /* desenli kalın dip: çapraz ağ sarılı silindir */
    dip: (y0, y1, r, renk, ag, t) => { K.don([[r, y0], [r * .94, y1]], renk, t || 0, kaba ? 4 : 10); K.ince(() => { for (const y of [1, -1]) for (let k = 0; k < 7; k++) { const P = [], n = 10; for (let i = 0; i <= n; i++) { const a = k / 7 * 6.2832 + y * i / n * 3.1416 * (y1 - y0) / 1.6; P.push([Math.cos(a) * r * 1.03, y0 + (y1 - y0) * i / n, Math.sin(a) * r * 1.03]); } Y.boru(P, r * .085, 3, ag || renk, t || 0); } }); },
    sivri: (y0, y1, renk, t) => { const h = y1 - y0; if (kaba) return K.don([[.07, y0], [0, y1]], renk || AK, t || 0, 3); K.don([[.07, y0], [.13, y0 + .1 * h], [.07, y0 + .2 * h], [.12, y0 + .33 * h], [.05, y0 + .45 * h], [.09, y0 + .56 * h], [.03, y0 + .7 * h], [0, y1]], renk || AK, t || 0, 8); }
  }; return K;
}

/* ---- türler ---- yol yönü +x; kol: 1 kenar, 2 orta şerit */
const TURLER = [
  /* 0 sade: iki düz kollu ak direk (Köpetdag, Garaşsyzlyk çevresi, halka yollar) */
  (K, S) => { K.don([[.16, 0], [.16, .25], [.105, .3], [.06, 9.9], [0, 10]], AK); for (const s of S) { K.yay([[0, 9.0], [s * 1.1, 9.42], [s * 2.35, 9.62]], .036); K.yay([[0, 8.35], [s * .42, 8.95], [s * .95, 9.34]], .022); K.bas(s, 2.35, 9.62, .06); } },
  /* 1 10 ýyl Abadançylyk: yeşil desenli dip, koç boynuzu kollar, tepede yassı disk */
  (K, S) => {
    const Y1 = [.06, .30, .10], Y2 = [.09, .40, .14]; K.don([[.33, 0], [.33, .12], [.25, .2]], Y1); K.dip(.2, 2.45, .235, Y1, [.34, .46, .16]); K.don([[.25, 2.45], [.30, 2.5], [.30, 2.66], [.24, 2.72], [.12, 2.84]], [.46, .27, .11]); K.don([[.12, 2.84], [.085, 9.95]], [.80, .83, .82]);
    if (!K.kaba) for (const y of [3.95, 4.85, 6.05, 7.55, 9.0]) { K.don([[.09, y - .13], [.135, y - .11], [.135, y + .11], [.09, y + .13]], Y2); K.halka(y - .13, .15, .025); K.halka(y + .13, .15, .025); }
    for (const s of S) {
      K.yay([[s * .08, 6.15], [s * .30, 7.25], [s * .78, 8.12], [s * 1.45, 8.52], [s * 2.05, 8.44], [s * 2.36, 8.12]], .042); K.ince(() => { K.yay([[s * .08, 6.75], [s * .42, 7.75], [s * .98, 8.42], [s * 1.55, 8.70], [s * 2.05, 8.60], [s * 2.36, 8.30]], .034); for (const [a, b, c, d] of [[.17, 6.65, .20, 7.15], [.30, 7.25, .42, 7.75], [.52, 7.72, .66, 8.12], [.78, 8.12, .98, 8.42], [1.10, 8.36, 1.28, 8.60], [1.45, 8.52, 1.55, 8.70], [1.75, 8.52, 1.82, 8.68]]) K.Y.boru([[s * a, b, 0], [s * c, d, 0]], .02, 3, AK, 0); });
      K.Y.donel(s * 2.36, 0, [[.34, 7.90], [.32, 7.98], [.17, 8.12], [.06, 8.24], [.03, 8.5], [0, 8.72]], K.kaba ? 5 : 10, Y2, 0); K.Y.donel(s * 2.36, 0, [[.0, 7.62], [.16, 7.66], [.28, 7.80], [.32, 7.93]], K.kaba ? 5 : 10, CAM, 5);
    }
    K.don([[.07, 9.85], [.18, 9.93], [.30, 10.08], [.33, 10.24]], CAM, 5, K.kaba ? 6 : 14); K.don([[.30, 10.27], [.62, 10.27]], [.10, .13, .10], 0, K.kaba ? 6 : 14); K.don([[.62, 10.27], [.62, 10.31], [.36, 10.47], [.16, 10.60], [.07, 10.80], [.03, 11.0], [0, 11.15]], Y1, 0, K.kaba ? 6 : 14); // ýaşyl şlýapaly çyra (foto 33968345)
  },
  /* 2 Bitarap Türkmenistan, Ankara: dar kafesli V, boncuklu sivri tepe */
  (K, S) => {
    K.don([[.32, 0], [.32, .16], [.24, .34], [.20, .42]], ALT, 3); K.dip(.42, 2.6, .19, AK, [.74, .76, .78]); K.don([[.19, 2.6], [.25, 2.68], [.20, 2.80], [.24, 2.92], [.12, 3.1]], ALT, 3); K.don([[.115, 3.1], [.095, 10.0]], AK); K.halka(4.1, .17, .12, AK, 0); K.halka(5.6, .16, .10, AK, 0); K.sivri(9.95, 11.7);
    for (const s of S) {
      const u = y => .20 + .82 * Math.pow(Math.max(0, (y - 6.7) / 3.25), 1.15); K.ince(() => { for (const x of [.16, .32]) { K.Y.boru([[s * x, 6.05, 0], [s * x, 6.95, 0]], .02, 4, AK, 0); K.Y.kure(s * x, 6.02, 0, .04, AK, 0, 6); } K.Y.boru([[0, 6.35, 0], [s * .4, 6.35, 0]], .024, 4, AK, 0); });
      K.yay([[s * .2, 6.7], [s * u(7.5), 7.5], [s * u(8.5), 8.5], [s * u(9.3), 9.3], [s * 1.02, 9.95]], .034); K.kafes(.10, 1.02, x => x < .2 ? 6.7 : 6.7 + 3.25 * Math.pow((x - .2) / .82, 1 / 1.15), x => 9.98 - .1 * x, .40, .016, AK, s); K.Y.boru([[0, 9.98, 0], [s * 1.02, 9.95, 0]], .03, 4, AK, 0);
      K.yay([[s * .06, 10.75], [s * .32, 10.32], [s * 1.02, 9.97]], .022); K.yay([[s * 1.0, 9.95], [s * 1.7, 9.98], [s * 2.35, 9.72]], .034); K.bas(s, 2.35, 9.72, -.14);
    }
  },
  /* 3 Arçabil: iki yana açılan büyük kafes "lale" */
  (K, S) => {
    K.don([[.34, 0], [.34, .2], [.25, .36], [.21, .5]], ALT, 3); K.dip(.5, 2.35, .20, AK, [.78, .80, .82]); K.don([[.20, 2.35], [.27, 2.45], [.22, 2.58], [.26, 2.72], [.13, 2.9]], ALT, 3); K.don([[.125, 2.9], [.10, 10.3]], AK); for (const y of [5.9, 6.35, 6.8]) K.halka(y, .19, .09); K.sivri(10.3, 12.0); K.ince(() => K.don([[.03, 11.5], [.045, 11.7], [0, 12.05]], ALT, 3, 6));
    const al = x => 7.0 + 2.95 * Math.pow(Math.max(0, (x - .1) / 2.0), .52), us = x => 10.62 - .62 * Math.pow(Math.max(0, (x - .1) / 2.0), .6), D = [.1, .2, .4, .75, 1.2, 1.65, 2.1];
    for (const s of S) {
      K.yay(D.map(x => [s * x, al(x)]), .042); K.yay(D.map(x => [s * x, us(x)]), .036); K.kafes(.1, 2.06, al, us, .36, .018, AK, s); K.yay([[s * 2.1, 9.98], [s * 2.7, 10.06], [s * 3.2, 9.95]], .032); K.bas(s, 3.2, 9.95, -.05, .85, .11);
      K.ince(() => { K.Y.boru([[s * .22, 10.55, 0], [s * .22, 11.35, 0]], .026, 5, AK, 0); K.Y.donel(s * .22, 0, [[.03, 11.3], [.045, 11.42], [0, 11.6]], 6, ALT, 3); for (const x of [.17, .33]) { K.Y.boru([[s * x, 6.1, 0], [s * x, 7.35, 0]], .02, 4, AK, 0); K.Y.donel(s * x, 0, [[.0, 5.95], [.035, 6.03], [.0, 6.14]], 6, ALT, 3); } K.Y.boru([[0, 6.55, 0], [s * .4, 6.55, 0]], .02, 4, ALT, 3); });
    }
  },
  /* 4 Oguzhan: kafes V üstünde som altın kanat */
  (K, S) => {
    K.don([[.30, 0], [.30, .14], [.21, .32]], ALT, 3); K.don([[.18, .32], [.165, 3.0]], AK); K.don([[.165, 3.0], [.23, 3.08], [.18, 3.22], [.22, 3.36], [.12, 3.55]], ALT, 3); K.don([[.105, 3.5], [.09, 9.95]], AK); K.halka(6.02, .17, .13); K.sivri(9.9, 11.35, ALT, 3);
    for (const s of S) {
      const u = y => .28 + 1.07 * Math.pow(Math.max(0, (y - 6.5) / 3.3), 1.1); K.yay([[s * .28, 6.5], [s * u(7.4), 7.4], [s * u(8.4), 8.4], [s * u(9.2), 9.2], [s * 1.35, 9.8]], .032); K.kafes(.10, 1.33, x => x < .28 ? 6.5 : 6.5 + 3.3 * Math.pow((x - .28) / 1.07, 1 / 1.1), x => 9.55 + .2 * x, .38, .015, AK, s);
      K.levha([[s * .11, 7.75], [s * .46, 7.75], [s * .50, 9.02], [s * .62, 9.22], [s * 1.16, 9.36], [s * 1.36, 9.86], [s * .42, 9.62], [s * .30, 9.45], [s * .22, 8.0], [s * .11, 8.0]], .035, [.84, .64, .24], 3); K.Y.boru([[0, 9.55, 0], [s * 1.36, 9.84, 0]], .03, 4, AK, 0);
      K.ince(() => { K.Y.boru([[0, 6.42, 0], [s * .5, 6.42, 0]], .022, 4, AK, 0); K.Y.kure(s * .5, 6.42, 0, .045, ALT, 3, 6); K.Y.boru([[s * .28, 6.12, 0], [s * .28, 6.6, 0]], .02, 4, AK, 0); K.Y.kure(s * .28, 6.1, 0, .045, ALT, 3, 6); });
      K.yay([[s * 1.33, 9.84], [s * 2.0, 10.0], [s * 2.65, 10.16]], .03); K.bas(s, 2.65, 10.16, .2, .8, .11);
    }
  },
  /* 5 Çandybil: düz gri direk, yükselen kollar, sekiz köşe yıldızlı payanda */
  (K, S) => { K.don([[.17, 0], [.17, .12], [.10, .16], [.055, 9.75], [.03, 9.8], [0, 10.1]], GRI); for (const s of S) { K.Y.boru([[0, 8.92, 0], [s * 1.75, 9.28, 0]], .04, K.kaba ? 3 : 5, GRI, 0); K.bas(s, 1.95, 9.32, .14, 1.05, .16); K.yay([[0, 7.75], [s * .22, 8.35], [s * .7, 8.9], [s * 1.2, 9.14]], .024, GRI); K.ince(() => { K.Y.boru([[0, 8.15, 0], [s * .5, 8.45, 0]], .016, 4, GRI, 0); for (const a of [0, .785]) K.Y.halkaBoru(s * .36, 8.62, 0, .17, .016, 'z', 4, GRI, 0, a, a + 6.2832, 3); }); } },
  /* 6 Atatürk: kemerli kollar, çapraz zambak payandalar */
  (K, S) => {
    K.don([[.18, 0], [.18, .14], [.115, .2], [.06, 10.1], [.035, 10.2], [0, 10.75]], [.82, .84, .84]);
    for (const s of S) { K.yay([[0, 8.0], [s * .35, 9.15], [s * .95, 9.95], [s * 1.7, 10.22], [s * 2.35, 10.2]], .034, [.82, .84, .84]); K.bas(s, 2.35, 10.2, -.04, .85, .12); K.yay([[0, 7.75], [s * .55, 8.35], [s * .92, 9.2], [s * .98, 9.98]], .024, [.82, .84, .84]); K.yay([[-s * .05, 9.1], [s * .4, 9.28], [s * .85, 9.6], [s * 1.25, 10.1]], .02, [.82, .84, .84]); K.yay([[0, 10.15], [s * .4, 9.95], [s * .62, 9.6]], .018, [.82, .84, .84]); }
  },
  /* 7 Garaşsyzlyk: iki yamuk kafes panelli "taç" */
  (K, S) => {
    K.don([[.26, 0], [.26, .2], [.15, .3], [.095, 9.6]], [.80, .82, .82]); K.halka(2.6, .17, .14, [.80, .82, .82], 0); K.sivri(9.55, 11.5, [.80, .82, .82]); const G = [.80, .82, .82];
    for (const s of S) { const u = x => x < .68 ? 6.5 : 6.5 + (x - .68) / .62 * 3.0; K.Y.boru([[s * .14, 6.5, 0], [s * .68, 6.5, 0]], .034, 4, G, 0); K.Y.boru([[s * .68, 6.5, 0], [s * 1.30, 9.5, 0]], .036, 4, G, 0); K.Y.boru([[s * .14, 9.5, 0], [s * 1.30, 9.5, 0]], .036, 4, G, 0); K.Y.boru([[s * .15, 6.5, 0], [s * .15, 9.6, 0]], .026, 4, G, 0); K.kafes(.15, 1.28, u, () => 9.5, .50, .024, G, s); K.yay([[s * 1.28, 9.5], [s * 1.75, 9.45], [s * 2.2, 9.18], [s * 2.6, 9.2]], .034, G); K.bas(s, 2.6, 9.2, .04, .85, .12); K.ince(() => { for (const x of [.12, .26]) K.Y.boru([[s * x, 9.5, 0], [s * x, 10.75 - x * 2, 0]], .024, 4, G, 0); K.yay([[s * .26, 10.2], [s * .5, 9.75], [s * 1.2, 9.52]], .016, G); }); }
  },
  /* 8 Magtymguly, Görogly: kalın dipli ak direk, yalın kemer payanda */
  (K, S) => {
    K.don([[.26, 0], [.26, .16], [.17, .3], [.16, 2.3]], AK); K.don([[.16, 2.3], [.22, 2.38], [.22, 2.52], [.10, 2.66]], ALT, 3); K.don([[.10, 2.6], [.065, 9.6]], AK); K.halka(6.2, .13, .08); K.sivri(9.5, 10.7, ALT, 3);
    for (const s of S) { K.Y.boru([[0, 8.95, 0], [s * 2.3, 9.62, 0]], .034, K.kaba ? 3 : 5, AK, 0); K.bas(s, 2.3, 9.62, .27, .82, .12); K.yay([[0, 7.75], [s * .30, 8.1], [s * .40, 8.6], [s * .72, 9.02], [s * 1.25, 9.28]], .024); K.ince(() => K.yay([[s * .1, 9.35], [s * .45, 9.28], [s * .72, 9.05]], .016)); }
  },
  /* 9 Gurbansoltan eje: gövdeye asılı sarmal şerit, yükselen kollar */
  (K, S) => {
    K.don([[.30, 0], [.30, .3], [.22, .42]], ALT, 3); K.don([[.21, .42], [.20, 2.9]], AK); K.don([[.20, 2.9], [.26, 3.0], [.21, 3.15], [.25, 3.28], [.10, 3.5]], ALT, 3); K.don([[.105, 3.4], [.075, 10.1]], AK); K.halka(5.6, .14, .08); K.sivri(10.05, 11.3, ALT, 3);
    for (const s of S) { K.Y.boru([[0, 9.45, 0], [s * 2.45, 10.12, 0]], .034, K.kaba ? 3 : 5, AK, 0); K.bas(s, 2.45, 10.12, .26, .82, .12); K.yay([[0, 10.5], [s * .22, 10.0], [s * .7, 9.72]], .02); K.yay([[s * .30, 6.75], [s * .30, 8.6], [s * .42, 9.2], [s * .85, 9.62]], .022); K.ince(() => { for (let y = 7.0; y < 9.1; y += .42) { K.Y.boru([[0, y, 0], [s * .3, y, 0]], .013, 3, AK, 0); K.Y.halkaBoru(s * .19, y + .21, 0, .10, .012, 'z', 8, AK, 0, 0, 6.2832, 3); } K.Y.boru([[s * .17, 6.2, 0], [s * .17, 7.0, 0]], .016, 4, AK, 0); K.Y.kure(s * .3, 6.72, 0, .035, ALT, 3, 6); }); }
  },
  /* 10 Atamyrat Nyýazow: kolların altında yaprak biçimli fener */
  (K, S) => {
    K.don([[.28, 0], [.28, .16], [.20, .3]], ALT, 3); K.dip(.3, 2.75, .175, AK, [.72, .74, .76]); K.don([[.18, 2.75], [.25, 2.86], [.25, 3.02], [.11, 3.2]], ALT, 3); K.don([[.10, 3.1], [.08, 9.7]], [.84, .85, .85]); K.halka(5.0, .14, .09, AK, 0); K.sivri(9.6, 11.4); K.ince(() => K.don([[.03, 11.05], [.05, 11.2], [0, 11.5]], ALT, 3, 6));
    for (const s of S) {
      K.yay([[0, 9.3], [s * 1.2, 9.5], [s * 2.4, 9.62]], .032); K.bas(s, 2.4, 9.62, .1, .82, .12); const P = [], n = K.kaba ? 8 : 16; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = Math.cos(a) * .56, y = Math.sin(a) * .185 * (1 - .35 * Math.cos(a)); P.push([s * (.92 + x * .94 - y * .34), 8.92 + x * .34 + y * .94]); } K.levha(s > 0 ? P : P.reverse(), .05, [.78, .80, .80], 0);
      K.yay([[s * .1, 7.0], [s * .40, 7.7], [s * .52, 8.5], [s * .34, 9.32]], .022); K.ince(() => { K.yay([[s * .1, 6.75], [s * .30, 7.2], [s * .26, 8.0], [s * .38, 8.72]], .016); K.Y.boru([[0, 7.9, 0], [s * .5, 7.9, 0]], .018, 4, AK, 0); K.Y.boru([[0, 8.25, 0], [s * .52, 8.25, 0]], .018, 4, AK, 0); K.Y.halkaBoru(s * .2, 9.75, 0, .14, .014, 'z', 10, AK, 0, 0, 6.2832, 3); K.yay([[s * .30, 6.75], [s * .42, 6.95], [s * .35, 7.3]], .014, ALT, 3); });
    }
  },
  /* 11 Beýik Saparmyrat Türkmenbaşy: ")(" biçimli büyük yaylar, tepede küre */
  (K, S) => {
    K.don([[.32, 0], [.32, .18], [.22, .42]], ALT, 3); K.don([[.18, .42], [.165, 3.0]], AK); K.don([[.165, 3.0], [.22, 3.06], [.22, 3.2], [.10, 3.36]], ALT, 3); K.don([[.095, 3.3], [.06, 10.3]], AK); K.Y.kure(0, 10.42, 0, .14, ALT, 3, K.kaba ? 5 : 10); for (const y of [7.2, 8.9]) K.halka(y, .13, .09);
    for (const s of S) { K.yay([[s * .05, 8.7], [s * .36, 9.5], [s * 1.05, 10.12], [s * 1.9, 10.42], [s * 2.65, 10.42]], .032); K.bas(s, 2.65, 10.42, -.05, .85, .12); K.yay([[s * 1.18, 9.95], [s * .66, 9.45], [s * .44, 8.75], [s * .48, 8.0], [s * .78, 7.4]], .026); K.yay([[s * .06, 7.2], [s * .20, 8.0], [s * .06, 8.85]], .02); K.ince(() => { K.Y.boru([[0, 8.35, 0], [s * .45, 8.35, 0]], .018, 4, AK, 0); K.yay([[s * .05, 7.15], [s * .26, 6.85], [s * .5, 6.4]], .018); for (const [x, y] of [[1.18, 9.95], [.78, 7.4], [.5, 6.4]]) K.Y.kure(s * x, y, 0, .04, ALT, 3, 6); }); }
  },
  /* 12 Andalyp: çapa biçimli iki kemerli kol */
  (K, S) => {
    K.don([[.30, 0], [.30, .3], [.22, .4], [.20, 2.5]], AK); K.don([[.20, 2.5], [.26, 2.58], [.26, 2.74], [.11, 2.9]], ALT, 3); K.don([[.11, 2.8], [.075, 10.0]], AK); K.halka(7.0, .15, .1); K.sivri(9.9, 11.0, ALT, 3);
    for (const s of S) { K.yay([[0, 10.0], [s * .55, 9.98], [s * 1.05, 9.62], [s * 1.6, 9.25], [s * 2.55, 9.12]], .036); K.bas(s, 2.55, 9.12, .02, .85, .12); K.yay([[0, 7.65], [s * .34, 7.8], [s * .42, 8.5], [s * .78, 9.0], [s * 1.45, 9.28]], .03); K.ince(() => { K.Y.boru([[s * .2, 7.7, 0], [s * .2, 8.5, 0]], .018, 4, AK, 0); K.yay([[0, 9.35], [s * .5, 9.35], [s * 1.0, 9.62]], .018); }); }
  },
  /* 13 Bagtyýarlyk: tepede oval kafes fener */
  (K, S) => {
    K.don([[.26, 0], [.26, .16], [.20, .24]], ALT, 3); K.dip(.24, 2.3, .185, AK, ALT); K.don([[.19, 2.3], [.24, 2.38], [.24, 2.52], [.10, 2.66]], ALT, 3); K.don([[.10, 2.6], [.08, 9.3]], AK); for (const y of [4.3, 6.0, 7.6]) K.halka(y, .15, .10);
    for (const s of S) { K.yay([[0, 7.95], [s * .8, 8.55], [s * 2.05, 8.85]], .034); K.bas(s, 2.05, 8.85, .08, .82, .12); K.yay([[0, 8.75], [s * .5, 8.75], [s * 1.1, 8.66]], .02); }
    K.don([[.08, 9.25], [.16, 9.34], [.10, 9.44]], ALT, 3); K.don([[.05, 9.45], [.15, 9.75], [.19, 10.1], [.13, 10.5], [0, 10.75]], CAM, 5, K.kaba ? 4 : 8); for (let k = 0; k < (K.kaba ? 4 : 8); k++) { const a = k / (K.kaba ? 4 : 8) * 6.2832; K.Y.boru([[0, 9.42], [.22, 9.68], [.30, 10.08], [.20, 10.52], [.0, 10.92]].map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]), K.kaba ? .026 : .018, 3, AK, 0); } K.don([[.03, 10.86], [.06, 10.98], [0, 11.3]], ALT, 3, 6);
  },
  /* 14 Berkarar otoparkı: beş yassı yapraklı ak direk, tepede sekizgen halka */
  K => {
    K.don([[.30, 0], [.30, .22], [.19, .36], [.18, 2.5], [.24, 2.58], [.24, 2.72], [.10, 2.86]], AK); K.don([[.10, 2.8], [.075, 8.5], [.05, 10.7]], AK); K.halka(8.9, .13, .12, AK, 0); K.halka(9.9, .10, .08); K.ince(() => { for (let k = 0; k < 8; k++) { const a = k * .7854; K.Y.boru([[Math.cos(a) * .19, .5, Math.sin(a) * .19], [Math.cos(a) * .185, 2.4, Math.sin(a) * .185]], .016, 3, ALT, 3); } });
    for (let k = 0; k < 5; k++) { const a = k * 1.25664 + .3, c = Math.cos(a), s = Math.sin(a), p = (r, y, w) => [c * r - s * w, y, s * r + c * w]; K.Y.boru([p(.05, 8.45, 0), p(.7, 8.55, 0)], .035, K.kaba ? 3 : 5, AK, 0); const A = [p(.55, 8.52, .10), p(1.55, 8.78, .40), p(1.55, 8.78, -.40), p(.55, 8.52, -.10)], B = [p(.55, 8.44, .08), p(1.5, 8.64, .34), p(1.5, 8.64, -.34), p(.55, 8.44, -.08)]; K.Y.dort(A[0], A[1], A[2], A[3], AK, 0); K.Y.dort(B[3], B[2], B[1], B[0], CAM, 5); if (!K.kaba) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; K.Y.dort(B[i], B[j], A[j], A[i], AK, 0); } }
    K.Y.halkaBoru(0, 11.05, 0, .26, .035, 'z', K.kaba ? 6 : 8, AK, 0, 0, 6.2832, 3);
  },
  /* 15 Berkarar yolu: altın çizgili dip, kıvrık iki kol */
  (K, S) => {
    K.don([[.30, 0], [.30, .14], [.21, .28], [.20, 2.5], [.23, 2.56], [.23, 2.66], [.10, 2.72]], AK); K.don([[.10, 2.7], [.075, 7.7], [0, 7.75]], AK); K.halka(.9, .24, .05); K.halka(2.45, .24, .05); K.ince(() => { for (let k = 0; k < 8; k++) { const a = k * .7854; K.Y.boru([[Math.cos(a) * .21, 1.0, Math.sin(a) * .21], [Math.cos(a) * .205, 2.35, Math.sin(a) * .205]], .02, 3, ALT, 3); } });
    for (const s of S) { K.yay([[0, 7.5], [s * .16, 7.9], [s * .52, 8.18], [s * 1.0, 8.22], [s * 1.5, 8.26]], .04); K.bas(s, 1.5, 8.26, .08, .95, .15); }
  }
];
C.direkModel = (tur, kol, kaba) => { const K = Kur(kaba); TURLER[tur](K, kol === 2 ? [1, -1] : [1]); return K.Y.son(); };
/* kümeler ilk gerektiğinde kurulur: kod = 4 + tür*2 + (kol-1) */
const H = new Map();
C.direkKume = (kod, kaba) => { const k = kod * 2 + (kaba ? 1 : 0); let q = H.get(k); if (!q) { q = C.Kume(C.direkModel(kod - 4 >> 1, (kod & 1) + 1, kaba), kaba ? 420 : 64, { mal: C.esyaMal(), golge: !kaba }); q.kod = kod; H.set(k, q); } return q; };
C.direkler = H;
})();
