/* Aşgabat sürüjisi – yol ağı: şerit geometrisi, rota bulma, trafik ışıkları ve trafik.
   three.js'e ihtiyaç duymaz. Yön kuralı: h açısında ileri = (-sin h, -cos h); sağ = (-dz, dx). */
(function (kok) {
'use strict';
const S = kok.SEHIR, HUC = 256;
const HIZ = [6, 11, 13, 16, 18, 21, 22, 24];     // yol sınıfına göre trafik hızı (m/s)
let Y = null; const kova = new Map(), O = [0, 0, 0, 0, 0, 0];
const an = (i, j) => (i + 512) * 4096 + j + 512, sar = a => Math.atan2(Math.sin(a), Math.cos(a));

function kur(o) {
  Y = S.agKur(o); kova.clear();
  for (const e of Y.E) {
    const p = e.p; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); z0 = Math.min(z0, p[k + 1]); z1 = Math.max(z1, p[k + 1]); }
    for (let i = Math.floor(x0 / HUC); i <= Math.floor(x1 / HUC); i++) for (let j = Math.floor(z0 / HUC); j <= Math.floor(z1 / HUC); j++) { const k = an(i, j); (kova.get(k) || kova.set(k, []).get(k)).push(e); }
  }
  return Y;
}
/* ---- kenar geometrisi ---- */
function dikler(e) {                     // köşe normalleri (sağa bakan, gönye düzeltmeli)
  if (e.N) return e.N; const p = e.p, m = p.length / 2, N = e.N = new Float32Array(2 * m);
  for (let i = 0; i < m; i++) {
    let x = 0, z = 0; const ek = (a, b) => { const dx = p[2 * b] - p[2 * a], dz = p[2 * b + 1] - p[2 * a + 1], l = Math.hypot(dx, dz) || 1; x -= dz / l; z += dx / l; };
    if (i) ek(i - 1, i); if (i < m - 1) ek(i, i + 1); const l = Math.hypot(x, z) || 1, k = i && i < m - 1 ? Math.min(1.6, 2 / l) : 1; N[2 * i] = x / l * k; N[2 * i + 1] = z / l * k;
  } return N;
}
/* kenar üzerinde s uzaklığı, a→b yönüne göre sağa "yan" kaymış nokta: [x, z, dx, dz, kot (araziden yükseklik), kot eğimi] */
function yer(e, s, yan, o) {
  const p = e.p, q = e.s, N = dikler(e); let k = 1; while (k < q.length - 1 && q[k] < s) k++;
  const l = q[k] - q[k - 1] || 1, t = Math.max(0, Math.min(1, (s - q[k - 1]) / l)), a = 2 * k - 2, b = 2 * k;
  o[0] = p[a] + (p[b] - p[a]) * t + (N[a] + (N[b] - N[a]) * t) * yan; o[1] = p[a + 1] + (p[b + 1] - p[a + 1]) * t + (N[a + 1] + (N[b + 1] - N[a + 1]) * t) * yan;
  o[2] = (p[b] - p[a]) / l; o[3] = (p[b + 1] - p[a + 1]) / l; const K = e.kot; if (K) { o[4] = K[k - 1] + (K[k] - K[k - 1]) * t; o[5] = (K[k] - K[k - 1]) / l; } else o[4] = o[5] = 0; return o;
}
const seritEni = e => e.rk >= 2 ? 3.55 : 3.2;
const seritSay = e => e.tek ? e.serit : Math.max(1, e.serit >> 1);
/* gidiş yönüne göre sağdaki kayma; k = 0 en soldaki şerit */
const seritYan = (e, k) => e.tek ? (k + .5 - e.serit / 2) * seritEni(e) : e.serit < 2 ? 0 : (k + .5) * seritEni(e);
/* seyahat yönüyle nokta: yon 1 a→b, -1 b→a; u = gidilen uzaklık */
function yolda(e, yon, u, yan, o) { yer(e, yon > 0 ? u : e.L - u, yan * yon, o); o[2] *= yon; o[3] *= yon; o[5] *= yon; return o; }

function yakin(x, z, r, f) {             // yakındaki kenarlar için f(kenar)
  const gor = new Set(); for (let i = Math.floor((x - r) / HUC); i <= Math.floor((x + r) / HUC); i++) for (let j = Math.floor((z - r) / HUC); j <= Math.floor((z + r) / HUC); j++) for (const e of kova.get(an(i, j)) || []) if (!gor.has(e)) { gor.add(e); f(e); }
}
/* en yakın yol: {e, s, d, x, z, yon}; h verilirse aynı yöndeki yol yeğlenir */
function enYakin(x, z, o = {}) {
  let en = null; const r = o.r || 120, enaz = o.rk || 0;
  yakin(x, z, r, e => {
    if (e.rk < enaz) return; const p = e.p;
    for (let k = 2; k < p.length; k += 2) {
      const ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), X = ax + dx * t, Z = az + dz * t, d = Math.hypot(X - x, Z - z); if (d > r) continue;
      let c = Math.max(0, d - e.w / 2) + d * .05, yon = 1; if (o.h !== undefined) { const u = (-Math.sin(o.h) * dx - Math.cos(o.h) * dz) / Math.sqrt(l2); if (e.tek) c += (1 - u) * 5; else { yon = u < 0 ? -1 : 1; c += (1 - Math.abs(u)) * 5; } } if (e.rk === 0) c += 3; if (o.y !== undefined) { const K = e.kot, i = k / 2; if (Math.abs(S.H(X, Z) + (K ? K[i - 1] + (K[i] - K[i - 1]) * t : 0) - o.y) > 2.4) c += 40; }
      if (!en || c < en.c) en = { c, e, d, x: X, z: Z, yon, s: e.s[k / 2 - 1] + Math.sqrt(l2) * t };
    }
  }); return en;
}

/* ---- rota (A*) ---- */
function rota(b, hd, ters) {             // b: enYakin çıktısı (yon ile), hd: [{e, s}, …] seçeneklerden en çabuğu; ters: son çare, tek yöne ters gir
  const n = Y.n, g = new Float64Array(n).fill(Infinity), ust = new Int32Array(n).fill(-1), hx = yer(hd[0].e, hd[0].s, 0, [0, 0, 0, 0]).slice(), D = Y.D, yig = []; // yığın: [f, düğüm]
  const it = (f, v) => { let i = yig.length; yig.push([f, v]); while (i) { const p = i - 1 >> 1; if (yig[p][0] <= yig[i][0]) break;[yig[p], yig[i]] = [yig[i], yig[p]]; i = p; } };
  const cek = () => { const t = yig[0], s = yig.pop(); if (yig.length) { yig[0] = s; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= yig.length) break; if (k + 1 < yig.length && yig[k + 1][0] < yig[k][0]) k++; if (yig[k][0] >= yig[i][0]) break;[yig[k], yig[i]] = [yig[i], yig[k]]; i = k; } } return t; };
  const tah = v => Math.max(0, Math.hypot(D[2 * v] - hx[0], D[2 * v + 1] - hx[1]) - 90) / 24, sure = e => e.L / HIZ[e.rk] + (e.rk ? 1 : 6);
  const bas = (v, c) => { if (c < g[v]) { g[v] = c; ust[v] = -2; it(c + tah(v), v); } };
  for (const h of hd) if (b.e === h.e && (b.yon > 0 ? h.s > b.s : h.s < b.s && !b.e.tek)) return kurRota([{ e: b.e, yon: b.yon, u0: b.yon > 0 ? b.s : b.e.L - b.s, u1: b.yon > 0 ? h.s : b.e.L - h.s }]);
  const vb = HIZ[b.e.rk]; bas(b.e.b, (b.e.L - b.s) / vb + (b.yon > 0 ? 0 : 14)); if (!b.e.tek) bas(b.e.a, b.s / vb + (b.yon < 0 ? 0 : 14));
  let enC = Infinity, son = -1, sonYon = 1, h = null;
  while (yig.length) {
    const [f, v] = cek(); if (f >= enC) break; if (f > g[v] + tah(v) + 1e-6) continue;
    for (const q of hd) {
      if (v === q.e.a) { const c = g[v] + q.s / HIZ[q.e.rk]; if (c < enC) { enC = c; son = v; sonYon = 1; h = q; } }
      if (v === q.e.b && (!q.e.tek || ters)) { const c = g[v] + (q.e.L - q.s) / HIZ[q.e.rk]; if (c < enC) { enC = c; son = v; sonYon = -1; h = q; } }
    }
    for (const i of Y.K[v]) { const e = Y.E[i]; let w, c = g[v] + sure(e); if (e.a === v) w = e.b; else if (!e.tek) w = e.a; else if (ters) { w = e.a; c += 15 + 5 * sure(e); } else continue; if (c < g[w]) { g[w] = c; ust[w] = i; it(c + tah(w), w); } }
  }
  if (son < 0) return ters ? null : rota(b, hd, true); const L = [{ e: h.e, yon: sonYon, u0: 0, u1: sonYon > 0 ? h.s : h.e.L - h.s }]; let v = son;
  while (ust[v] !== -2) { const e = Y.E[ust[v]], yon = e.b === v ? 1 : -1; L.push({ e, yon, u0: 0, u1: e.L }); v = yon > 0 ? e.a : e.b; }
  const y0 = v === b.e.b ? 1 : -1; L.push({ e: b.e, yon: y0, u0: y0 > 0 ? b.s : b.e.L - b.s, u1: b.e.L }); return kurRota(L.reverse());
}
function kurRota(L) {                    // çizgi + dönüş listesi
  const p = [], s = []; let t = 0; const ek = (x, z) => { const n = p.length; if (n) { const d = Math.hypot(x - p[n - 2], z - p[n - 1]); if (d < .05) return; t += d; } p.push(x, z); s.push(t); };
  const bas = []; for (const q of L) { yolda(q.e, q.yon, q.u0, 0, O); ek(O[0], O[1]); bas.push(t); const m = q.e.s.length; for (let k = 0; k < m; k++) { const i = q.yon > 0 ? k : m - 1 - k, u = q.yon > 0 ? q.e.s[i] : q.e.L - q.e.s[i]; if (u > q.u0 && u < q.u1) ek(q.e.p[2 * i], q.e.p[2 * i + 1]); } yolda(q.e, q.yon, q.u1, 0, O); ek(O[0], O[1]); }
  const R = { p, s, L: t, donus: [] }, yonu = (a, b) => { const A = nok(R, a).slice(), B = nok(R, b); return Math.atan2(B[1] - A[1], B[0] - A[0]); };
  const adi = (k, u) => { for (; k < L.length && bas[k] < u + 60; k++) if (L[k].e.ad) return L[k].e.ad; return ''; };
  for (let i = 1; i < L.length; i++) {
    if (L[i].e.gobek && !L[i - 1].e.gobek) { // dönel kavşak: giriş ve çıkış yönü arasındaki fark tek dönüş sayılır
      let k = i; while (k < L.length && L[k].e.gobek) k++; if (k === L.length) break; const u = bas[i], q = bas[k], a = sar(yonu(q + 12, Math.min(t, q + 40)) - yonu(Math.max(0, u - 40), Math.max(1, u - 12)));
      if (Math.abs(a) > .8) R.donus.push({ s: u, s1: q, a, ad: adi(k, q) }); i = k; continue;
    }
    const v = L[i].yon > 0 ? L[i].e.a : L[i].e.b, u = bas[i]; if (u < 4 || u > t - 4) continue;
    const a = sar(yonu(u, Math.min(t, u + 13)) - yonu(Math.max(0, u - 13), u)); if (Math.abs(a) < (Y.K[v].length < 3 ? 1 : .55)) continue; // + sağ
    // sapmadan devam eden yolda "dön" deme
    const D = R.donus, o = D[D.length - 1], ad = adi(i, u);
    if (o && Math.sign(o.a) === Math.sign(a) && (u - o.s < 34 || u - o.s < 70 && Math.abs(o.a + a) > 2.5)) // geniş refüjde iki yarım dönüş = U dönüşü
      { o.a = Math.sign(a) * Math.min(3.14, Math.abs(o.a) + Math.abs(a)); o.ad = ad; o.s1 = u; } else if (o && u - o.s1 < (Math.max(Math.abs(o.a), Math.abs(a)) < 1 ? 45 : 16)) { o.a += a; o.s1 = u; o.ad = ad; if (Math.abs(o.a) < .55) D.pop(); } else D.push({ s: u, s1: u, a, ad });
  }
  // yol hafif kıvrılıp aynı yöne sürüyorsa tarif verme
  R.donus = R.donus.filter(d => Math.abs(d.a) > 1 || Math.abs(sar(yonu(d.s1 + 12, Math.min(t, d.s1 + 42)) - yonu(Math.max(0, d.s - 42), Math.max(1, d.s - 12)))) > .4); return R;
}
function nok(R, s) { const q = R.s; let a = 0, b = q.length - 1; while (b - a > 1) { const m = a + b >> 1; if (q[m] <= s) a = m; else b = m; } const t = Math.max(0, Math.min(1, (s - q[a]) / (q[b] - q[a] || 1))); O[0] = R.p[2 * a] + (R.p[2 * b] - R.p[2 * a]) * t; O[1] = R.p[2 * a + 1] + (R.p[2 * b + 1] - R.p[2 * a + 1]) * t; return O; }
/* rota üzerinde ilerleme: önceki yere yakın ara */
function izle(R, x, z, s0) {
  let en = 1e9, S0 = s0; const q = R.s, p = R.p; for (let k = 1; k < q.length; k++) { if (q[k] < s0 - 40) continue; if (q[k - 1] > s0 + 160) break; const ax = p[2 * k - 2], az = p[2 * k - 1], dx = p[2 * k] - ax, dz = p[2 * k + 1] - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < en) { en = d; S0 = q[k - 1] + Math.sqrt(l) * t; } } return { d: en, s: S0 };
}

/* ---- trafik ışıkları ---- 0 yeşil 1 sarı 2 kırmızı */
const PER = 38;
function isikDurum(k, faz, t) { let q = (t + k * 7.3) % PER; if (faz) q = (q + PER / 2) % PER; return q < 14 ? 0 : q < 17 ? 1 : 2; }

/* ---- trafik ---- */
const A = [], kilit = new Map(); let zaman = 0, no = 0;
const kes = new Map();
function kesim(e, uc) {                  // kavşakta kenarın bırakıldığı uzaklık
  const k = e.i * 2 + uc; if (kes.has(k)) return kes.get(k); const v = uc ? e.b : e.a; let w = 0; const L = Y.K[v]; yer(e, uc ? e.L : 0, 0, O); const dx = O[2], dz = O[3];
  if (L.length > 2) for (const i of L) { const o = Y.E[i]; if (o === e || o.rk === 0) continue; yer(o, o.a === v ? 0 : o.L, 0, O); if (Math.abs(O[2] * dx + O[3] * dz) < .8) w = Math.max(w, o.w); }
  const r = Math.min(e.L * .42, w ? w / 2 + 4 : 3); kes.set(k, r); return r;
}
function sonraki(c) {                    // sıradaki yolu seç
  const v = c.yon > 0 ? c.e.b : c.e.a, n = seritSay(c.e), sagda = c.k === n - 1, solda = c.k === 0; yolda(c.e, c.yon, c.e.L, 0, O); const dx = O[2], dz = O[3], S1 = [];
  for (const i of Y.K[v]) {
    const e = Y.E[i]; for (const yon of e.a === v && e.b === v ? [1] : [e.a === v ? 1 : -1]) { if (yon < 0 && e.tek) continue; if (e === c.e && e.a !== e.b) continue; if (!e.rk) continue;
      yolda(e, yon, 0, 0, O); const a = Math.atan2(dx * O[3] - dz * O[2], dx * O[2] + dz * O[3]), m = Math.abs(a); if (m > 2.6) continue; // a>0 sağ
      let w = (e.rk >= 3 ? 1 : e.rk === 2 ? .3 : .12) * (c.oto && e.rk < 3 ? .02 : 1) * (m < .5 ? 5 : a > 0 ? (sagda ? 1.4 : .02) : solda ? 1.1 : .02); if (m >= .5 && e.L < 9) w *= .4; S1.push([w, e, yon, a]); }
  }
  if (!S1.length) return null; let t = S1.reduce((q, r) => q + r[0], 0) * Math.random(); let r = S1[0]; for (const q of S1) { t -= q[0]; if (t <= 0) { r = q; break; } }
  const m = seritSay(r[1]), a = r[3]; return { e: r[1], yon: r[2], a, k: c.oto || a > .5 ? m - 1 : a < -.5 ? 0 : n <= 1 ? (m > 1 ? m - 1 : 0) : Math.min(m - 1, Math.round(c.k / Math.max(1, n - 1) * (m - 1))) };
}
function baglantiKur(c) {
  const q = c.son, c1 = kesim(c.e, c.yon > 0 ? 1 : 0), c2 = Math.min(kesim(q.e, q.yon > 0 ? 0 : 1), q.e.L * .42), a = yolda(c.e, c.yon, c.e.L - c1, seritYan(c.e, c.k), []), b = yolda(q.e, q.yon, c2, seritYan(q.e, q.k), []);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = d * (.34 + .06 * Math.min(1.6, Math.abs(q.a))), P = [a[0], a[1], a[0] + a[2] * k, a[1] + a[3] * k, b[0] - b[2] * k, b[1] - b[3] * k, b[0], b[1]], T = [0]; let L = 0, x = a[0], z = a[1];
  for (let i = 1; i <= 10; i++) { bez(P, i / 10, O); L += Math.hypot(O[0] - x, O[1] - z); x = O[0]; z = O[1]; T.push(L); }
  c.bag = { P, T, L, c1, c2, k0: a[4], k1: b[4], v: Math.abs(q.a) < .3 ? 99 : Math.max(4.2, Math.sqrt(2.4 * d / Math.max(.3, Math.abs(q.a)))) };
}
function bez(P, t, o) { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; o[0] = a * P[0] + b * P[2] + c * P[4] + d * P[6]; o[1] = a * P[1] + b * P[3] + c * P[5] + d * P[7]; return o; }
function onNokta(c) {                    // ön dingilin izlediği nokta
  if (c.ic) { const B = c.bag, s = c.u; let i = 1; while (i < 10 && B.T[i] < s) i++; bez(B.P, (i - 1 + (s - B.T[i - 1]) / (B.T[i] - B.T[i - 1] || 1)) / 10, O); O[4] = B.k0 + (B.k1 - B.k0) * Math.min(1, s / (B.L || 1)); O[5] = (B.k1 - B.k0) / (B.L || 1); } else yolda(c.e, c.yon, c.u, seritYan(c.e, c.k), O); return O;
}
function yerlestir(c) { onNokta(c); c.fx = O[0]; c.fz = O[1]; c.kt = O[4]; c.ke = O[5]; yolda(c.e, c.yon, Math.max(0, c.u - c.T.dg), seritYan(c.e, c.k), O); if (Math.hypot(c.fx - O[0], c.fz - O[1]) < .5) { O[0] = c.fx - O[2] * c.T.dg; O[1] = c.fz - O[3] * c.T.dg; } c.rx = O[0]; c.rz = O[1]; poz(c); }
function poz(c) { let dx = c.fx - c.rx, dz = c.fz - c.rz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; c.rx = c.fx - dx * c.T.dg; c.rz = c.fz - dz * c.T.dg; c.x = (c.fx + c.rx) / 2 + c.ox; c.z = (c.fz + c.rz) / 2 + c.oz; const h = Math.atan2(-dx, -dz); c.don = sar(h - c.h); c.h = h; const yf = S.H(c.fx, c.fz) + c.kt, yr = S.H(c.rx, c.rz) + c.kt - c.ke * c.T.dg; c.y = (yf + yr) / 2; c.ph = Math.atan2(yf - yr, c.T.dg); }
/* yeni araç koy: uzakta ya da görüş dışında */
function dogur(ben, ilk) {
  const L = []; let t = 0; yakin(ben.x, ben.z, 420, e => { if (e.rk < 1 || e.L < 14) return; const w = e.L * [0, .10, .35, 1, 1.2, 1.4, .4, .3][e.rk]; t += w; L.push([w, e]); });
  for (let d = 0; d < 6 && L.length; d++) {
    let r = Math.random() * t, e = L[0][1]; for (const q of L) { r -= q[0]; if (r <= 0) { e = q[1]; break; } }
    const yon = e.tek || Math.random() < .5 ? 1 : -1, u = 4 + Math.random() * (e.L - 8), k = Math.random() * seritSay(e) | 0; yolda(e, yon, u, seritYan(e, k), O); const x = O[0], z = O[1], ux = x - ben.x, uz = z - ben.z, m = Math.hypot(ux, uz);
    if (m > 430 || m < (ilk ? 26 : 120)) continue; if (!ilk && m < 300 && (ux * -Math.sin(ben.h) + uz * -Math.cos(ben.h)) / m > .45) continue; // görüş alanında belirme
    if (A.some(c => Math.hypot(c.x - x, c.z - z) < 13)) continue;
    const c = { no: ++no, e, yon, u, k, v: HIZ[e.rk] * .7, h: 0, ox: 0, oz: 0, ic: false, spin: 0, dir: 0, don: 0, bekle: 0, fren: 0, sabir: 0, durdu: 0, hv: .85 + Math.random() * .3, T: kok.FILO.sec(), renk: kok.FILO.renk(), pno: 1 + Math.random() * (kok.FILO.PN - 1) | 0 }; yerlestir(c); c.son = sonraki(c); if (c.son) baglantiKur(c); return c;
  } return null;
}
function adim(c, dt, ben) {
  const L1 = c.ic ? c.bag.L : c.e.L, v0 = HIZ[c.e.rk] * c.hv; let hedef = v0, bos = 1e9, on = 0; // bos: öndeki engele uzaklık, on: onun hızı
  const kal = c.ic ? 0 : c.son ? L1 - c.bag.c1 - c.u : L1 - c.u; if (c.ic) hedef = Math.min(hedef, c.bag.v); else if (c.son && c.bag.v < 90) hedef = Math.min(hedef, Math.sqrt(c.bag.v * c.bag.v + 4.4 * Math.max(0, kal)));
  // kırmızı ışık, dolu kavşak
  if (!c.ic) {
    const uc = c.yon > 0 ? 1 : 0, I = Y.isik.get(c.e.i * 2 + uc), v = uc ? c.e.b : c.e.a;
    if (I) { const d = L1 - I.of - c.u - 1.4, q = isikDurum(I.k, I.faz, zaman); if (d > -1.5 && (q === 2 || q === 1 && d > c.v * c.v / 7)) { if (d < bos) { bos = Math.max(.05, d); on = 0; } } }
    else if (c.son && Y.K[v].length > 2 && kal < 34) {
      const K = kilit.get(v); let dur = K && K.c !== c && K.e !== c.e && zaman - K.t < 7;
      if (!dur && c.bag.v < 90 || !dur && Y.K[v].some(i => Y.E[i].rk > c.e.rk)) for (const o of A) { if (o === c || o.ic || o.e === c.e || (o.yon > 0 ? o.e.b : o.e.a) !== v || o.e.rk <= c.e.rk) continue; const m = o.e.L - o.u; if (m < 12 + o.v * 2.6 && o.v > 1) { dur = true; break; } }
      if (dur) { if (kal > -.5 && kal + .3 < bos) { bos = Math.max(.05, kal); on = 0; } } else if (kal < 6) kilit.set(v, { c, e: c.e, t: zaman });
    }
  }
  if (!c.ic && c.e.gec && c.e.gec.on) { const g = c.e.gec, d = (c.yon > 0 ? g.s : c.e.L - g.s) - g.yar - .8 - c.u; if (d > -1.5 && d < bos) { bos = Math.max(.05, d); on = 0; } } // demir ýol geçelgesi ýapyk
  if (c.durak && !c.ic) { const d = c.durak.u - c.u; if (d > -4 && d < bos) { bos = Math.max(.05, d); on = 0; } } // otobüs: durağa yanaş
  // öndeki araçlar ve oyuncu
  const fx = -Math.sin(c.h), fz = -Math.cos(c.h), bak = 9 + c.v * 2.4; let oy = false;
  const gor = (o, b) => { if (Math.abs(o.y - c.y) > 2.6) return; const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz; if (f <= 1 || f > bak + 6) return; const y = Math.abs(dx * -fz + dz * fx), of = -Math.sin(o.h) * fx - Math.cos(o.h) * fz; if (y > (Math.abs(of) > .8 ? 1.75 : 2.6)) return; if (!b && (of < -.3 && !c.ic || c.durdu > 4 && o.v < .3 && of < .7)) return; const d = f - c.T.yb - (b ? ben.yb : o.T.yb) - .1, ov = (b ? o.vx * fx + o.vz * fz : o.v * of); if (d < bos) { bos = Math.max(.05, d); on = Math.max(0, ov); oy = b; } };
  for (const o of A) if (o !== c && Math.abs(o.x - c.x) < 70 && Math.abs(o.z - c.z) < 70) gor(o, false); gor(ben, true);
  let a; if (c.bekle > 0) { c.bekle -= dt; a = -8; } else { const s1 = 2 + Math.max(0, c.v * 1.15 + c.v * (c.v - on) / 5.2); a = 2.1 * (1 - Math.pow(c.v / Math.max(.5, hedef), 4) - (bos < 200 ? (s1 / bos) * (s1 / bos) : 0)); a = Math.max(-7.5, Math.min(2.1, a)); }
  c.korna = false; if (oy && bos < 5 && c.v < .6) { c.sabir += dt; if (c.sabir > 3.5) { c.korna = true; c.sabir = -4 - Math.random() * 5; } } else c.sabir = Math.min(c.sabir, 0);
  const v1 = Math.max(0, c.v + a * dt), yol = (c.v + v1) / 2 * dt; c.fren += ((a < -.9 || v1 < .2 ? 1 : 0) - c.fren) * Math.min(1, dt * 9); c.v = v1; c.durdu = v1 < .3 ? c.durdu + dt : c.durdu > 4 && v1 < 2.5 ? c.durdu : 0; c.u += yol; c.spin -= yol / c.T.r;
  if (!c.ic && c.son && c.u >= L1 - c.bag.c1) { c.u -= L1 - c.bag.c1; c.ic = true; }
  if (c.ic && c.u >= c.bag.L) { const u = c.u - c.bag.L + c.bag.c2, v = c.yon > 0 ? c.e.b : c.e.a, K = kilit.get(v); if (K && K.c === c) kilit.delete(v); c.e = c.son.e; c.yon = c.son.yon; c.k = c.son.k; c.ic = false; c.u = u; c.son = sonraki(c); if (c.son) baglantiKur(c); }
  if (!c.ic && !c.son && c.u > c.e.L - 1) return false; // çıkmaz: uzaktaysa sil, yakındaysa dur
  if (c.v > 1) { const k = Math.exp(-dt * .8); c.ox *= k; c.oz *= k; }
  onNokta(c); c.fx = O[0]; c.fz = O[1]; c.kt = O[4]; c.ke = O[5]; poz(c); c.dir += (Math.max(-.5, Math.min(.5, c.v > .3 ? c.don / Math.max(yol, .01) * 2.7 : c.dir)) - c.dir) * Math.min(1, dt * 7); return true;
}
function trafik(dt, ben, adet, ilk) {
  zaman += dt; for (let i = A.length - 1; i >= 0; i--) { const c = A[i], d = Math.hypot(c.x - ben.x, c.z - ben.z); c.d = d; if (c.kukla) continue; if (d > 470 || !adim(c, dt, ben) && d > 60) { for (const [k, v] of kilit) if (v.c === c) kilit.delete(k); A.splice(i, 1); } }
  for (let d = ilk ? adet * 3 : 1; d > 0 && A.length < adet; d--) { const c = dogur(ben, ilk); if (c) { c.d = Math.hypot(c.x - ben.x, c.z - ben.z); A.push(c); } }
}
/* belli bir aracı yola koy (otobüs) */
function ekle(T, e, yon, u, k, o) { const c = Object.assign({ no: ++no, e, yon, u, k, v: HIZ[e.rk] * .6, h: 0, ox: 0, oz: 0, ic: false, spin: 0, dir: 0, don: 0, bekle: 0, fren: 0, sabir: 0, durdu: 0, hv: .8, T, renk: [1, 1, 1], pno: 1 + Math.random() * (kok.FILO.PN - 1) | 0 }, o); yerlestir(c); c.son = sonraki(c); if (c.son) baglantiKur(c); c.d = 1e3; A.push(c); return c; }
function sil(c) { const i = A.indexOf(c); if (i >= 0) A.splice(i, 1); for (const [k, v] of kilit) if (v.c === c) kilit.delete(k); }
/* (x,z) çevresinde r uzaklıkta geçerli varış noktaları */
function varislar(x, z, r, rk) { const L = []; yakin(x, z, r, e => { if (e.rk < rk) return; let en = null; for (let k = 2; k < e.p.length; k += 2) { const ax = e.p[k - 2], az = e.p[k - 1], dx = e.p[k] - ax, dz = e.p[k + 1] - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < r && (!en || d < en.d)) en = { e, d, s: e.s[k / 2 - 1] + Math.sqrt(l) * t }; } if (en) L.push(en); }); return L.sort((a, b) => a.d - b.d); }
kok.YOL = { kur, varislar, enYakin, yakin, rota, nok, izle, yer, yolda, seritYan, seritSay, isikDurum, trafik, ekle, sil, bosalt() { A.length = 0; kilit.clear(); }, A, HIZ, get zaman() { return zaman; }, get Y() { return Y; } };
})(typeof self !== 'undefined' ? self : globalThis);
