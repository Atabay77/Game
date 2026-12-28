/* Aşgabat sürüjisi – hereketlendiriji: şäher akymy, sürüş fizikasy, kamera, ýol görkeziji, çyzgy aýlawy. */
(function () {
'use strict';
const T = THREE, S = SEHIR, C = CIZIM, $ = id => document.getElementById(id), KOK = 'asgabat/';
const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches, sar = a => Math.atan2(Math.sin(a), Math.cos(a)), sinir = (v, a, b) => v < a ? a : v > b ? b : v;
const OYUN = window.OYUN = { $, sar, sinir, sakin };
const SIMGE = { alem: [-4026, 690], altynasyr: [3347, 1446], bagt: [-311, -2383], baydak: [481, 2000], bitaraplyk: [-1026, 2535], ertogrul: [4740, -3096], garassyzlyk: [3281, 2644], konstitusiya: [-2179, 691], medeniyet: [3266, 3079], merkezi: [2646, -3038], muze: [363, 2189], olimpiya: [2821, 65], osus: [2194, -2818], yyldyz: [-1019, -2713], wokzal: [4463, -4224], howa: [2518, -8459], minara: [1287, -9150], berkarar: [2196, 1219], gulustan: [3104, -4071], sirk: [1871, -5479], kaskad: [3910, -3478, 900], selale: [2761, -3876, 900], park1: [4112, -3819, 900], gp0: [1852, -6052, 700], gp1: [1213, -6684, 700], gp2: [681, -7202, 700], gp3: [81, -7787, 700], gp4: [-591, -8344, 700], gp5: [3904, -724, 700], gp6: [3892, -442, 700], gp7: [3851, 174, 700], gp8: [4755, -3691, 700], gp9: [4493, -3312, 700], gp10: [3865, -1724, 700], gp11: [4040, -2370, 700], gp12: [2668, -292, 900], gp13: [2548, -3, 900], gp14: [5425, -4660, 700], gp15: [5893, -5316, 700], gp16: [1831, -4390, 700], gp17: [3505, -642, 700], gp18: [4128, -3308, 700] }; // [x, z, kiçiler üçin görünýän aralyk]
const VITRIN = { x: 3283, z: 2783, h: 2.25 }, CIKIS = { x: 3450, z: 2868, h: Math.PI / 2 }; // başlangyç sahnasy we ilkinji çykyş nokady

/* ---------- Ýazgy (localStorage) ---------- */
const HAT = 'asgabatSuruji', BOS = () => ({ pul: 0, ulag: ['vaz2107'], sec: 'vaz2107', belgi: null, tut: null, is: {}, taksi: 0, say: {}, ses: true, yer: null, saz: { masyn: 70, adam: 70, saher: 70, rul: 50, goz: 50, gaz: 50 } }); // saz: ses we duýgurlyk 0–100
const K = OYUN.K = BOS(); try { Object.assign(K, JSON.parse(localStorage.getItem(HAT)) || {}); } catch { } K.saz = Object.assign(BOS().saz, K.saz);
OYUN.sakla = () => { try { localStorage.setItem(HAT, JSON.stringify(K)); } catch { } }; OYUN.sifirdan = () => { const { saz, ses } = K; for (const k in K) delete K[k]; Object.assign(K, BOS(), { saz, ses }); OYUN.sakla(); };
const duyg = (k, g) => Math.pow(2, (K.saz[k] - 50) / 50 * g); OYUN.duyg = duyg; // duýgurlyk: 50 adaty, g: çetlerde näçe esse (2^g)

/* ---------- Ekran köki: telefonda oýun hemişe ýatyk ---------- */
const kok = $('kok'), kaba = matchMedia('(pointer:coarse)'); let W = 1280, H = 720, dik = false;
function olc() {
  const w = innerWidth, h = innerHeight, s = kok.style; dik = h > w && kaba.matches; W = dik ? h : w; H = dik ? w : h; s.width = W + 'px'; s.height = H + 'px'; s.transform = dik ? `translate(${w}px,0) rotate(90deg)` : 'none';
  s.fontSize = sinir(Math.min(H / 25, W / 46), 7.5, 19).toFixed(2) + 'px'; kok.classList.toggle('don', dik); kok.classList.toggle('sycan', !kaba.matches);
}
OYUN.nokta = e => dik ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]; // ekran nokady -> kök nokady
OYUN.kutu = el => { const r = el.getBoundingClientRect(); return dik ? [r.top, innerWidth - r.right, r.bottom, innerWidth - r.left] : [r.left, r.top, r.right, r.bottom]; }; OYUN.boy = () => [W, H];

/* ---------- Şehir akışı: karoyu indir, işçide üçgenlere çevir, sahneye ekle ---------- */
let isci = null, yerel = null; const karo = new Map(), durum = new Map(), hazir = [], cozulen = new Map();
const kutuUz = (i, j, x, z) => Math.hypot(Math.max(0, Math.abs(C.X0 + i * 512 + 256 - x) - 256), Math.max(0, Math.abs(C.Z0 + j * 512 + 256 - z) - 256));
function isciKur(arazi) {
  const alan = { X0: C.X0, Z0: C.Z0, NX: C.NX, NZ: C.NZ };
  const birak = () => { if (!isci) return; isci.terminate(); isci = null; yerel = new Map(); for (const [b, o] of cozulen) yerelCoz(b, o); for (const [k, d] of durum) if (d === 'is') durum.delete(k); }; // işçi çalışmıyorsa ana sayfada çöz
  try { isci = new Worker(KOK + 'isci.js' + SURUM); isci.onerror = birak; isci.onmessage = e => { const m = e.data; if (m.hata) { console.warn(m.hata); if (m.sektor) durum.delete(m.sektor); else birak(); } else if (m.sektor) { durum.set(m.sektor, 'hazir'); hazir.push(m.o); } }; isci.postMessage({ arazi, alan }); }
  catch (h) { isci = null; yerel = new Map(); }
}
function yerelCoz(b, o) { const [i, j] = b.split(',').map(Number); for (const s of S.karoCoz(o, i, j, C.NX, C.NZ)) yerel.set(s.ix + ',' + s.iz, s); }
function karoIndir(b) {
  const [i, j] = b.split(',').map(Number); karo.set(b, 'iniyor');
  return INDIR(`veri/b_${i}_${j}.json`, 'json').then(o => { cozulen.set(b, o); if (isci) isci.postMessage({ karo: o, bx: i, bz: j }); else yerelCoz(b, o); karo.set(b, 'var'); }, () => karo.set(b, performance.now() + 6000)); // olmadıysa biraz sonra yeniden
}
function sektorIste(k) { durum.set(k, 'is'); if (isci) isci.postMessage({ sektor: k }); else setTimeout(() => { const s = yerel && yerel.get(k); if (!s) return durum.delete(k); durum.set(k, 'hazir'); hazir.push(S.sektorKur(s, C.X0, C.Z0)); }, 0); }
function akis(x, z, vx, vz) {
  const R = C.kalite.yaricap, px = x + vx * 2.5, pz = z + vz * 2.5, L = []; let inen = 0, is = 0;
  for (let j = 0; j < C.NZ; j++) for (let i = 0; i < C.NX; i++) { const d = Math.min(kutuUz(i, j, px, pz), kutuUz(i, j, x, z) * 1.15); if (d < R) L.push([d, i, j]); }
  L.sort((a, b) => a[0] - b[0]); for (const d of karo.values()) if (d === 'iniyor') inen++; for (const d of durum.values()) if (d === 'is') is++;
  for (const [, i, j] of L) { const k = i + ',' + j; if (C.sek.has(k) || durum.has(k)) continue; const b = (i >> 1) + ',' + (j >> 1), q = karo.get(b); if (q === 'var') { if (is < 2) { sektorIste(k); is++; } } else if (q !== 'iniyor' && !(q > performance.now()) && inen < 3) { karoIndir(b); inen++; } }
  for (const [k, s] of [...C.sek]) if (kutuUz(s.ix, s.iz, x, z) > R + 280) { C.sektorSil(k); durum.delete(k); C.esyaBoz(); }
}
function sektorAl(x, z) {                // kare başına en çok bir sektör ekle
  const o = hazir.shift(); if (!o) return false; const k = o.ix + ',' + o.iz; durum.delete(k); if (C.sek.has(k) || kutuUz(o.ix, o.iz, x, z) > C.kalite.yaricap + 280) return false;
  C.sektorEkle(o); C.esyaBoz(); agacM[0] = 1e9; return true;
}
const sektorBul = (x, z) => C.sek.get(Math.floor((x - C.X0) / 512) + ',' + Math.floor((z - C.Z0) / 512));
const asfalt = (x, z) => { const s = sektorBul(x, z); return s ? Math.min(1, s.maske[Math.floor(z - s.oz) * 512 + Math.floor(x - s.ox)]) : 1; };
/* üzerinde durulan yüzey: arazi, köprü tabliyesi ya da alt geçit tabanı; y: şimdiki yükseklik. zK: 0 kaldırım 1 asfalt 2 köprü/alt geçit */
let zK = 1;
function katGoz(s) { const m = s.kg = new Map(), t = s.katT; for (let i = 0; i < t.length; i += 9) for (let a = Math.floor(Math.min(t[i], t[i + 3], t[i + 6]) / 8); a <= Math.floor(Math.max(t[i], t[i + 3], t[i + 6]) / 8); a++) for (let b = Math.floor(Math.min(t[i + 2], t[i + 5], t[i + 8]) / 8); b <= Math.floor(Math.max(t[i + 2], t[i + 5], t[i + 8]) / 8); b++) { const k = a * 256 + b; (m.get(k) || m.set(k, []).get(k)).push(i); } return m; }
function zeminY(x, z, y) {
  const s = sektorBul(x, z); if (!s) { zK = 1; return S.H(x, z) + ben.kot; } const X = x - s.ox, Z = z - s.oz, m = s.maske[Math.floor(Z) * 512 + Math.floor(X)]; let alt = -1e9, ust = 1e9, ka = 1, ku = 1;
  if (m !== 2) { const h = S.H(x, z) + (m ? 0 : S.KALDIRIM); if (h <= y + .9) { alt = h; ka = m; } else { ust = h; ku = m; } }
  if (s.katT.length) { const t = s.katT, l = (s.kg || katGoz(s)).get(Math.floor(X / 8) * 256 + Math.floor(Z / 8)); if (l) for (const i of l) {
    const ax = t[i], az = t[i + 2], bx = t[i + 3] - ax, bz = t[i + 5] - az, cx = t[i + 6] - ax, cz = t[i + 8] - az, d = bx * cz - bz * cx; if (Math.abs(d) < 1e-6) continue; const px = X - ax, pz = Z - az, u = (px * cz - pz * cx) / d, v = (bx * pz - bz * px) / d; if (u < -.002 || v < -.002 || u + v > 1.002) continue;
    const h = t[i + 1] + (t[i + 4] - t[i + 1]) * u + (t[i + 7] - t[i + 1]) * v; if (h <= y + .9) { if (h > alt) { alt = h; ka = 2; } } else if (h < ust) { ust = h; ku = 2; } } }
  if (alt > -1e8) { zK = ka; return alt; } if (ust < 1e8) { zK = ku; return ust; } zK = 2; return y;
}

/* ---------- Simge yapılar ---------- */
for (const ad in C.ANIT) SIMGE[ad] = [...C.ANIT[ad], 1500];
const simgeD = new Map(), simgeK = new Map(), simgeA = new Map(); // ad -> durum, göz -> parçalar, ad -> ağlar
function simgeIndir(ad) {
  simgeD.set(ad, 'iniyor'); return (C.ANIT[ad] ? C.anitKur(ad) : INDIR(`veri/s_${ad}.json`, 'json')).then(v => {
    const o = C.simgeEkle(v), k = o.kes; for (let i = 0; i < k.length; i += 4) for (let a = Math.floor((Math.min(k[i], k[i + 2]) - 1.2) / 16); a <= Math.floor((Math.max(k[i], k[i + 2]) + 1.2) / 16); a++) for (let b = Math.floor((Math.min(k[i + 1], k[i + 3]) - 1.2) / 16); b <= Math.floor((Math.max(k[i + 1], k[i + 3]) + 1.2) / 16); b++) { const q = a * 8192 + b; (simgeK.get(q) || simgeK.set(q, []).get(q)).push(k[i], k[i + 1], k[i + 2], k[i + 3]); }
    if (ad === 'baydak') C.buyukBayrak(o.x, o.y, o.z); simgeA.set(ad, o.ag); simgeD.set(ad, 'var');
  }, () => simgeD.set(ad, performance.now() + 8000));
}
function simgeAkis(x, z) { // ýakynlaşanda ýükle, daşlaşanda gizle
  for (const ad in SIMGE) {
    const d = simgeD.get(ad), y = SIMGE[ad], r = C.kalite.simge * (y[2] || 2800) / 2800, u = Math.hypot(y[0] - x, y[1] - z);
    if (d === 'var') { const A = simgeA.get(ad), v = u < r * 1.15; if (A[0].gizli === v) { for (const o of A) o.gizli = !v; C.uzakGolgeBoz(); } continue; }
    if (d === 'iniyor' || d > performance.now() || u > r) continue; simgeIndir(ad); return;
  }
}

/* ---------- Çarpışma ---------- */
function gozler(s) {                     // sektörün duvar parçaları 16 m gözlerde
  const m = s.goz = new Map(), d = s.duvar; for (let i = 0; i < d.length; i += 5) for (let a = Math.floor((Math.min(d[i], d[i + 2]) - 1.2) / 16); a <= Math.floor((Math.max(d[i], d[i + 2]) + 1.2) / 16); a++) for (let b = Math.floor((Math.min(d[i + 1], d[i + 3]) - 1.2) / 16); b <= Math.floor((Math.max(d[i + 1], d[i + 3]) + 1.2) / 16); b++) { const k = a * 8192 + b; (m.get(k) || m.set(k, []).get(k)).push(i); } return m;
}
function katDuvar(s) { const m = s.kd = new Map(), d = s.katD; for (let i = 0; i < d.length; i += 6) for (let a = Math.floor((Math.min(d[i], d[i + 2]) - 1.2) / 16); a <= Math.floor((Math.max(d[i], d[i + 2]) + 1.2) / 16); a++) for (let b = Math.floor((Math.min(d[i + 1], d[i + 3]) - 1.2) / 16); b <= Math.floor((Math.max(d[i + 1], d[i + 3]) + 1.2) / 16); b++) { const k = a * 8192 + b; (m.get(k) || m.set(k, []).get(k)).push(i); } return m; }
function duvarlar(x, z, f) {             // (x,z) gözündeki her parça için f(x0,z0,x1,z1,yüksek)
  const yer = Math.abs(ben.kot) < 1.9;   // köprüdeyken ya da alt geçitteyken arazideki engeller sayılmaz
  for (const s of C.sek.values()) { if (Math.abs(x - s.cx) > 420 || Math.abs(z - s.cz) > 420) continue; if (s.katD.length) { const l = (s.kd || katDuvar(s)).get(Math.floor((x - s.ox) / 16) * 8192 + Math.floor((z - s.oz) / 16)), d = s.katD; if (l) for (const i of l) if (d[i + 4] < ben.y + 1.3 && d[i + 5] > ben.y + .35) f(d[i] + s.ox, d[i + 1] + s.oz, d[i + 2] + s.ox, d[i + 3] + s.oz, d[i + 5] > ben.y + 2.2 ? 1 : 0); } if (!yer) continue; const g = s.goz || gozler(s), l = g.get(Math.floor((x - s.ox) / 16) * 8192 + Math.floor((z - s.oz) / 16)); if (l) { const d = s.duvar; for (const i of l) f(d[i] + s.ox, d[i + 1] + s.oz, d[i + 2] + s.ox, d[i + 3] + s.oz, d[i + 4]); } }
  if (!yer) return; const k = simgeK.get(Math.floor(x / 16) * 8192 + Math.floor(z / 16)); if (k) for (let i = 0; i < k.length; i += 4) f(k[i], k[i + 1], k[i + 2], k[i + 3], 1);
}
const enG = [0, 0, 0];                   // en derin temas: normal x,z ve derinlik
function temas(x, z, r) {
  enG[2] = 0; const dene = (dx, dz, y) => { const l = Math.hypot(dx, dz) || 1e-4, p = y - l; if (p > enG[2]) { enG[0] = dx / l; enG[1] = dz / l; enG[2] = p; } };
  duvarlar(x, z, (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = sinir(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); dene(x - ax - dx * t, z - az - dz * t, r); });
  const A = C.engelAgac; if (A && Math.abs(ben.kot) < 1.9) for (let i = 0; i < A.length; i += 2) if (Math.abs(A[i] - x) < 2 && Math.abs(A[i + 1] - z) < 2) dene(x - A[i], z - A[i + 1], r + .22);
  const L = C.engelLamba; if (L) for (let i = 0; i < L.length; i += 4) if (Math.abs(L[i] - x) < 3 && Math.abs(L[i + 1] - z) < 3 && Math.abs(L[i + 3] - ben.y) < 2.5) dene(x - L[i], z - L[i + 1], r + L[i + 2]);
  for (const p of isikYer) if (Math.abs(p[0] - x) < 2 && Math.abs(p[1] - z) < 2) dene(x - p[0], z - p[1], r + .14); return enG[2] > 0;
}
/* ---------- Maşyn: iki okly lastik modeli, agram geçişi, dişliler ---------- */
/* Ýagdaý: ugur h (öň = (-sin h, -cos h)), v öňe tizlik, l saga süýşme, w öwrülme tizligi (+ çepe), don rul burçy (+ çepe) */
const ben = OYUN.ben = { x: VITRIN.x, z: VITRIN.z, h: VITRIN.h, vx: 0, vz: 0, v: 0, l: 0, w: 0, don: 0, y: 0, vy: 0, spin: 0, ez: 0, ey: 0, yat: 0, yatH: 0, dal: 0, dalH: 0, sars: 0, gaz: 0, frn: 0, fren: 0, geri: false, geriT: 0, vites: 1, disT: 0, dev: 900, kay: 0, ax: 0, asf: 1, sikis: 0, kot: 0, yb: 2.2 };
const tus = OYUN.tus = {}, pad = OYUN.pad = {}; let mod = 'menu', saat = 0, arac = null, alti = null, oz = null;
let yokYer = false; const DT = 1 / 120, G = 9.81, CEKI = { vaz2107: 0, vaz2106: 0, bmw3: 0, bmw7: 0, eclass: 0, sclass: 0, niva: .5, tahoe: .4, patrol: .4, lc200: .45, '4runner': .4, x5: .4, q7: .45, gls: .45, gklas: .5, a8: .45, rx: .6, rav4: .7, cclass: 0, bmw5: 0, a6: .4, tacoma: .3, tundra: .3 }; // çekişiň öň oka düşýän paýy; ýazylmadyk maşyn öňden çekýär
function ozellik(t) {
  const yk = t.yuk > 1.6, vm = t.azami / 3.6, L = t.dg, p = 560 / t.t100;
  return { L, a: L * .47, b: L * .53, I: L * L * .255, p, vm, k: Math.max(1e-4, (p / vm - .13) / (vm * vm)), cek: p / (.2 * vm), hc: yk ? .68 : .52, mu: yk ? .93 : 1, on: t.ad in CEKI ? CEKI[t.ad] : 1, d: t.azami < 160 ? [0, .24, .42, .66, 1.03] : [0, .17, .29, .44, .62, .82, 1.04], r: Math.min(.95, t.en / 2 - .1), uc: 0 };
}
const satu = a => Math.sin(1.42 * Math.atan(15 * a)); // lastik egrisi: 7-8 derejede iň ýokary tutuş, soň az-owlak peselýär
function adim(dt, cp) {
  const P = oz, ac = mod === 'oyun' && !OYUN.kilit, bs = (a, b) => ac && (tus[a] || tus[b]), Gz = bs('KeyW', 'ArrowUp') || ac && pad.G, Fr = bs('KeyS', 'ArrowDown') || ac && pad.B, El = bs('Space') || ac && pad.E, yon = (bs('KeyA', 'ArrowLeft') || ac && pad.L ? 1 : 0) - (bs('KeyD', 'ArrowRight') || ac && pad.R ? 1 : 0);
  let fx = -Math.sin(ben.h), fz = -Math.cos(ben.h); const f = ben.vx * fx + ben.vz * fz, l = ben.vz * fx - ben.vx * fz, w = ben.w, m = Math.abs(f), g = Math.sign(f), mu = P.mu * (ben.asf ? 1 : .56);
  /* pedallar: duran maşynda tormoz basylyp durulsa yza gidýär */
  let gz = 0, fr = 0; if (!ac) fr = 1; else if (Fr) { if (f > .4 || Gz) { fr = 1; ben.geriT = 0; } else if (ben.geri || (ben.geriT += dt) > .22) { ben.geri = true; gz = 1; } else fr = 1; } else { ben.geriT = 0; if (Gz) { if (f < -.5) fr = 1; else { ben.geri = false; gz = 1; } } }
  if (yokYer && m > 2) { fr = 1; gz = 0; } // öňdäki karta entek ýüklenmedi
  const dg = duyg('gaz', 1.2); ben.gaz += (gz - ben.gaz) * Math.min(1, dt * (gz > ben.gaz ? 5 * dg : 11)); ben.frn += (fr - ben.frn) * Math.min(1, dt * (fr > ben.frn ? 9 * dg : 15));
  /* rul: tizlik artdygyça burç kiçelýär; typanda garşy rul */
  const lim = Math.min(.62, Math.atan(P.L * mu * 8.4 / (m * m + .6)) + .05), bt = m > 5 && !ben.geri ? Math.atan2(l, m) : 0, hd = yon * Math.min(.66, lim * (1 + (duyg('rul', .75) - 1) * Math.min(1, m / 12))) - Math.sign(bt) * Math.max(0, Math.abs(bt) - .05) * .7, hz = (yon ? ben.don * yon < -.02 ? 2.2 : 1 : 1.7) * (.25 + lim * 2.2) * (yon ? duyg('rul', 1.7) : 1) * dt; ben.don += sinir(hd - ben.don, -hz, hz);
  const sd = Math.sin(ben.don), cd = Math.cos(ben.don), lf = l - P.a * w, lr = l + P.b * w, yF = lf * cd + f * sd, xF = Math.abs(f * cd - lf * sd), Nf = Math.max(1.2, (G * P.b - ben.ax * P.hc) / P.L) * mu, Nr = Math.max(1.2, (G * P.a + ben.ax * P.hc) / P.L) * mu * 1.05;
  /* hereketlendiriji we awtomat dişli */
  let d = ben.vites; const D = P.d, vm = P.vm; if (ben.disT > 0) ben.disT -= dt; else if (!ben.geri) { if (d < D.length - 1 && m > D[d] * vm * (.60 + .34 * ben.gaz)) { d++; ben.disT = .17; } else if (d > 1 && m < D[d - 1] * vm * (.40 + .28 * ben.gaz)) { d--; ben.disT = .12; } } ben.vites = d;
  let ce = 0; if (ben.geri) ce = -ben.gaz * Math.min(2.8, P.cek) * Math.max(0, 1 - m * m / 56); else ce = ben.gaz * (ben.disT > 0 ? .3 : 1) * Math.min(P.p / Math.max(m, .5), P.cek); if (ben.gaz < .06 && m > 1) ce -= g * (.3 + (D.length - d) * .09);
  let Xf = ce * P.on, Xr = ce * (1 - P.on), pat = Math.max(Math.abs(Xf) / Nf, Math.abs(Xr) / Nr); Xf = sinir(Xf, -Nf * .95, Nf * .95); Xr = sinir(Xr, -Nr * .95, Nr * .95);
  if (ben.frn > .02) { const b = Math.min(1, m / (dt * 10)) * g * ben.frn * .97; Xf = sinir(Xf - b * Nf, -Nf, Nf); Xr = sinir(Xr - b * Nr * .94, -Nr, Nr); }
  /* gapdal güýçler */
  const aF = Math.atan2(yF, xF + .4), aR = Math.atan2(lr, m + .4), cap = (F, v, k) => { const s = Math.abs(v) / (dt * k) * .6; return sinir(F, -s, s); }; let Yf = cap(-satu(aF) * Math.sqrt(Math.max(Nf * Nf * .07, Nf * Nf - Xf * Xf * .88)), yF, 1 + P.a * P.a / P.I), Yr;
  if (El) { const v = Math.hypot(f, lr) || 1e-3; Xr = -Nr * .82 * f / v * Math.min(1, m * 4); Yr = cap(-Nr * .82 * lr / v, lr, 1 + P.b * P.b / P.I); } else Yr = cap(-satu(aR) * Math.sqrt(Math.max(Nr * Nr * .09, Nr * Nr - Xr * Xr * .88)), lr, 1 + P.b * P.b / P.I);
  let su = g * (P.k * f * f + .13 + (ben.asf ? 0 : .9 + m * .02)); if (Math.abs(su) > m / dt) su = f / dt; const eg = m > .3 || ben.gaz > .1 ? -G * Math.sin(ben.ey) * .85 : 0, X = Xf * cd + Yf * sd + Xr - su + eg, Yq = Yf * cd - Xf * sd, Y = Yq + Yr;
  ben.vx += (fx * X - fz * Y) * dt; ben.vz += (fz * X + fx * Y) * dt; ben.w += (P.b * Yr - P.a * Yq) / P.I * dt;
  if (!El && m > 4) { const en = mu * 9 / m, wd = sinir(f * Math.tan(ben.don) / P.L / (1 + f * f * .0022), -en, en), q = ben.w - wd; if (Math.abs(q) > .12) ben.w -= Math.sign(q) * Math.min(Math.abs(q) - .12, 4 * dt); } // durnuklylyk ulgamy (ESP)
  if (m < .3 && ben.gaz < .06) { const q = Math.exp(-dt * 14); ben.vx *= q; ben.vz *= q; ben.w *= q; }
  ben.h += ben.w * dt; ben.x += ben.vx * dt; ben.z += ben.vz * dt; ben.ax += (X - ben.ax) * Math.min(1, dt * 9);
  if (cp) carpis(2 * dt); fx = -Math.sin(ben.h); fz = -Math.cos(ben.h); ben.v = ben.vx * fx + ben.vz * fz; ben.l = ben.vz * fx - ben.vx * fz; ben.spin -= (El && m > 1 ? 0 : ben.v) * dt / arac.r;
  /* kuzowyň ýaýy: öňe-yza we gapdala ýatma */
  const yay = (a, h, t, w2) => { ben[h] += (w2 * w2 * (t - ben[a]) - .85 * w2 * ben[h]) * dt; ben[a] += ben[h] * dt; }; yay('dal', 'dalH', sinir(X / 11, -1.1, .8) * .032, 9); yay('yat', 'yatH', sinir(-Y / 11, -1, 1) * (P.hc > .6 ? .062 : .046), 8.5);
  ben.fren += ((ben.frn > .15 && !ben.geri || El || !ac ? 1 : 0) - ben.fren) * Math.min(1, dt * 18);
  const ky = !ben.asf || m < 2.5 && pat < 1.1 ? 0 : Math.max((Math.abs(aR) - .10) * 5, (Math.abs(aF) - .13) * 4, El && m > 4 ? .8 : 0, fr && ben.frn > .9 && m > 10 ? .4 : 0, pat > 1.1 ? .5 : 0); ben.kay += (sinir(ky, 0, 1) - ben.kay) * Math.min(1, dt * 9);
  ben.dev += ((ben.disT > 0 ? .8 : 1) * Math.max(820 + ben.gaz * 750, m / ((ben.geri ? D[1] : D[d]) * vm) * 6100) - ben.dev) * Math.min(1, dt * 8);
  if (ac && (Gz || Fr) && Math.hypot(ben.vx, ben.vz) < .5) ben.sikis += dt; else ben.sikis = Math.max(0, ben.sikis - dt * 2);
}
/* çaknyşma: n garşydan bize tarap, p çuňluk, (ox,oz) merkezden degme nokady, (qx,qz) garşy tarapyň tizligi, kt onuň 1/massasy */
function urgy(nx, nz, p, ox, oz_, qx, qz, kt) {
  ben.x += nx * p; ben.z += nz * p; const I = oz.I, rn = nx * oz_ - nz * ox, vn = (ben.vx - qx) * nx + (ben.vz - qz) * nz + ben.w * rn; if (vn >= 0) return 0;
  const j = -(vn < -3 ? 1.2 : 1) * vn / (1 + kt + rn * rn / I); ben.vx += j * nx; ben.vz += j * nz; ben.w += j * rn / I;
  const tx = -nz, tz = nx, rt = tx * oz_ - tz * ox, vt = (ben.vx - qx) * tx + (ben.vz - qz) * tz + ben.w * rt, jt = sinir(-vt / (1 + kt + rt * rt / I), -.32 * j, .32 * j); ben.vx += jt * tx; ben.vz += jt * tz; ben.w += jt * rt / I; return -vn;
}
OYUN.agyr = []; // otly, uçar, şlagbaum: maşyna päsgelçilik (yerler.js doldurýar)
function carpis(dt) {
  const fx = -Math.sin(ben.h), fz = -Math.cos(ben.h), r = oz.r, u = ben.yb - r;
  for (const s of [u, 0, -u]) {
    const ox = fx * s, oz_ = fz * s; if (temas(ben.x + ox, ben.z + oz_, r)) { const v = urgy(enG[0], enG[1], enG[2], ox - enG[0] * r, oz_ - enG[1] * r, 0, 0, 0); if (v > 1.2) carpma(v, null); }
    for (const c of OYUN.agyr.length ? YOL.A.concat(OYUN.agyr) : YOL.A) {
      if (Math.abs(c.x - ben.x) + Math.abs(c.z - ben.z) > 6 + ben.yb + c.T.yb + c.T.eb || Math.abs(c.y - ben.y) > 2.4) continue; const cx = -Math.sin(c.h), cz = -Math.cos(c.h), dx = ben.x + ox - c.x, dz = ben.z + oz_ - c.z, a = dx * cx + dz * cz, y = dx * -cz + dz * cx, qa = a - sinir(a, -c.T.yb, c.T.yb), qy = y - sinir(y, -c.T.eb, c.T.eb), d = Math.hypot(qa, qy); if (d >= r || d < 1e-4) continue;
      const nx = (qa * cx - qy * cz) / d, nz = (qa * cz + qy * cx) / d, p = r - d, ag = c.T.yb > 4 ? .15 : .9, bx = ben.vx, bz = ben.vz, v = urgy(nx, nz, p * (c.sabit ? 1 : .6), ox - nx * r, oz_ - nz * r, cx * c.v + (c.ivx || 0), cz * c.v + (c.ivz || 0), ag); if (c.sabit) continue;
      c.ox -= nx * p * .4 * ag; c.oz -= nz * p * .4 * ag; if (v > .8) { c.ivx = sinir((c.ivx || 0) + (bx - ben.vx) * ag, -5, 5); c.ivz = sinir((c.ivz || 0) + (bz - ben.vz) * ag, -5, 5); c.v *= .35; c.bekle = 2.4; } if (v > 1.2) carpma(v, c);
    }
  }
  const X0 = C.X0 + 14, X1 = C.X0 + C.NX * 512 - 14, Z0 = C.Z0 + 14, Z1 = C.Z0 + C.NZ * 512 - 14; if (ben.x < X0 || ben.x > X1 || ben.z < Z0 || ben.z > Z1) { ben.x = sinir(ben.x, X0, X1); ben.z = sinir(ben.z, Z0, Z1); ben.vx *= .9; ben.vz *= .9; if (OYUN.serhet) OYUN.serhet(); }
  zeminY(ben.x, ben.z, ben.y); const a = zK ? 1 : 0; if (a !== ben.asf) { ben.asf = a; const v = Math.abs(ben.v); if (v > 2.5) { ben.dalH += (a ? -.12 : .16) * Math.min(1.6, v / 9); ben.yatH += (Math.random() - .5) * .3; if (window.SES) SES.cal('carpma', Math.min(.22, v * .012), .55); } }
}
let carpT = 0; function carpma(v, c) { ben.sars = Math.max(ben.sars, Math.min(1, v / 12)); if (saat - carpT < .25) return; carpT = saat; if (window.SES) SES.cal('carpma', Math.min(1, .12 + v * .06), .9 + Math.random() * .2); if (OYUN.carpdy) OYUN.carpdy(v, c); }

const egO = [0, 0], _o = new T.Vector3(), yerY = (x, z) => S.H(x, z) + (asfalt(x, z) ? 0 : S.KALDIRIM);
function arabaPoz(dt) {
  const fx = -Math.sin(ben.h), fz = -Math.cos(ben.h), q = oz.L / 2, on = zeminY(ben.x + fx * q, ben.z + fz * q, ben.y), ar = zeminY(ben.x - fx * q, ben.z - fz * q, ben.y), sg = zeminY(ben.x - fz * .75, ben.z + fx * .75, ben.y), sl = zeminY(ben.x + fz * .75, ben.z - fx * .75, ben.y), k = dt > .2 ? 1 : 1 - Math.exp(-dt * 17), hd = (on + ar) / 2 + (ben.asf || sakin ? 0 : Math.sin(ben.x * 1.7 + ben.z * 2.3) * .018 * Math.min(1, Math.abs(ben.v) / 8));
  if (hd < ben.y - .22 && dt < .2) { ben.vy -= G * dt; ben.y = Math.max(hd, ben.y + ben.vy * dt); if (ben.y === hd) { if (ben.vy < -2.5) carpma(-ben.vy, null); ben.vy = 0; } } else { ben.vy = 0; ben.y += (hd - ben.y) * k; }
  ben.ey += (Math.atan2(on - ar, oz.L) - ben.ey) * k; ben.ez += (Math.atan2(sg - sl, 1.5) - ben.ez) * k; ben.kot = ben.y - S.H(ben.x, ben.z);
  const o = arac.o; o.position.set(ben.x, ben.y, ben.z); o.rotation.set(ben.ey + ben.dal, ben.h, ben.ez - ben.yat, 'YXZ'); o.updateMatrix(); o.updateMatrixWorld(true); if (arac.cam) { arac.cam.matrix.copy(o.matrix); arac.cam.updateMatrixWorld(true); } arac.u.uR.value.set(renk[0], renk[1], renk[2], ben.fren); arac.u.uQ.value.set(0, 0, ben.spin % 6.28318, ben.don * 1.1);
}
let renk = [.80, .80, .79]; OYUN.renk = r => { renk = r; };
/* oýunçynyň maşynyny çalyş */
async function ulagSec(ad) { const a = await FILO.ana(FILO.bul(ad)); if (arac && arac !== a) arac.gor(false); arac = a; arac.gor(true); oz = ozellik(arac.t); ben.yb = arac.t.yb; ben.vites = 1; if (arac.cu) arac.cu.uIc.value = 0; return a; }
function trafikCiz() {
  FILO.sifirla(); alti.sifirla(); { const p = Math.tan(ben.ey), q = Math.tan(ben.ez), fx = -Math.sin(ben.h), fz = -Math.cos(ben.h); alti.ekle(ben.x, ben.y - .01, ben.z, ben.h, fx * p - fz * q, fz * p + fx * q, arac.kutu); FILO.benEkle(arac.t, ben.x, ben.y, ben.z, ben.h, ben.ey + ben.dal, ben.ez - ben.yat); }
  const kp = C.kam.position; for (const c of YOL.A) { const fx = -Math.sin(c.h), fz = -Math.cos(c.h), kx = kp.x - c.x, kz = kp.z - c.z, m = Math.hypot(kx, kz); if (m > 14 && kx * yonV.x + kz * yonV.z > -.45 * m) continue; /* kameranyň yzynda */ if (Math.abs(kx * fx + kz * fz) < c.T.yb + .8 && Math.abs(kx * -fz + kz * fx) < c.T.en / 2 + .6 && Math.abs(kp.y - c.y - 1) < c.T.yuk) continue; /* kameranyň içinde galan ulag çyzylmaýar */ S.egim(c.x, c.z, egO); const p = c.ph, r = Math.atan(egO[0] * -fz + egO[1] * fx), te = Math.tan(p); FILO.ekle(c.T, c.d, c.x, c.y, c.z, c.h, p, r, c.spin, c.dir, c.renk, c.fren, c.pno); if (c.d < 130 * C.kalite.oy) alti.ekle(c.x, c.y, c.z, c.h, fx * te - fz * Math.tan(r), fz * te + fx * Math.tan(r), c.T.kutu); }
  FILO.duran(kp, yonV, alti); FILO.bitir(); alti.bitir();
}

/* ---------- Swetofor sütünleri ---------- */
let isikYer = [], isikM = [1e9, 0], isikI = '';
function isiklar() {
  if (Math.hypot(ben.x - isikM[0], ben.z - isikM[1]) > 25) {
    isikM = [ben.x, ben.z]; isikI = ''; isikYer = []; const o = [0, 0, 0, 0];
    for (const I of YOL.Y.isik.values()) { const e = YOL.Y.E[I.e], v = I.uc ? e.b : e.a; if (Math.hypot(YOL.Y.D[2 * v] - ben.x, YOL.Y.D[2 * v + 1] - ben.z) > 280 * C.kalite.oy || isikYer.length >= 118 * C.kalite.oy) continue; const yon = I.uc ? 1 : -1; YOL.yolda(e, yon, Math.max(0, e.L - I.of + 1.2), e.w / 2 + 1, o); let x = o[0], z = o[1]; for (let k = 0; k < 6 && asfalt(x, z); k++) { x -= o[3] * .8; z += o[2] * .8; } isikYer.push([x, z, Math.atan2(-o[2], -o[3]), I.k, I.faz]); }
  }
  let s = ''; for (const p of isikYer) s += YOL.isikDurum(p[3], p[4], YOL.zaman); if (s === isikI) return; isikI = s; const Q = C.E.isik; Q.sifirla(); isikYer.forEach((p, i) => { const q = +s[i]; Q.ekle(p[0], yerY(p[0], p[1]), p[1], p[2], 0, 0, 0, 0, q === 2 ? 1 : 0, q === 1 ? 1 : 0, q === 0 ? 1 : 0); }); Q.bitir();
}

/* ---------- Kamera: daşyndan, içinden, töwerege seretmek ---------- */
let kamH = 0, kamD = 6, oran = 1, icT = 0, yan = 0; const yonV = new T.Vector3(), bak = OYUN.bak = { y: 0, p: 0, tut: false, ic: false, orbit: 0 };
const GOZ = {}; // maşyn boýunça sürüjiniň gözi [x, y, z]; ýazylmadyk ýerde ölçegden hasaplanýar
OYUN.GOZ = GOZ;
function engelli(ax, az, bx, bz) {       // görüş çyzygyny kesýän beýik diwar: 0..1
  let en = 1; const gor = new Set(), dene = (x, z) => { const g = Math.floor(x / 16) + ',' + Math.floor(z / 16); if (gor.has(g)) return; gor.add(g); duvarlar(x, z, (x0, z0, x1, z1, y) => { if (!y) return; const rx = bx - ax, rz = bz - az, sx = x1 - x0, sz = z1 - z0, d = rx * sz - rz * sx; if (Math.abs(d) < 1e-6) return; const t = ((x0 - ax) * sz - (z0 - az) * sx) / d, u = ((x0 - ax) * rz - (z0 - az) * rx) / d; if (t > 0 && t < en && u >= -.02 && u <= 1.02) en = t; }); };
  for (let i = 0; i <= 3; i++) dene(ax + (bx - ax) * i / 3, az + (bz - az) * i / 3); return en;
}
const uzak = (k, n) => { if (k.near !== n) { k.near = n; k.updateProjectionMatrix(); } };
let vitrin = true; // başlangyç sahnasy: oýun başlaýança, menýu açylsa-da
function kamera(dt) {
  if (mod === 'menu' || mod === 'oyun') vitrin = mod === 'menu'; const k = C.kam, t = arac.t, buy = Math.max(0, t.yb - 2.3) * 1.3 + Math.max(0, t.yuk - 1.5) * 1.6; if (!bak.tut) { const q = Math.exp(-dt * 5); bak.y *= q; bak.p *= q; }
  if (vitrin || mod === 'salon') { // başlangyç we awtosalon: maşynyň töwereginden
    const sl = mod === 'salon', a = sl ? ben.h + 2.45 + bak.orbit + (sakin ? 0 : saat * .1) : .11 + (sakin ? 0 : Math.sin(saat * .11) * .12), R = 5.7 + buy, x = ben.x + Math.sin(a) * R, z = ben.z + Math.cos(a) * R; uzak(k, .35); k.position.set(x, Math.max(ben.y, zeminY(x, z, ben.y + 1)) + 1.2 + buy * .15, z); k.lookAt(ben.x, ben.y + (sl ? .75 : 1.9), ben.z);
    if (k.fov !== 50) k.fov = 50; k.setViewOffset(W, H, sl ? 0 : -W * .235, sl ? H * .03 : 0, W, H); k.updateProjectionMatrix(); k.updateMatrixWorld(); return;
  }
  if (k.view && k.view.enabled) k.clearViewOffset(); const v = Math.hypot(ben.vx, ben.vz), s = sakin ? 0 : ben.sars; ben.sars *= Math.exp(-dt * 7);
  if (bak.ic) {                          // sürüjiniň gözünden
    const g = GOZ[t.ad] || KABIN.goz(t) || (arac.ic ? [-.36, t.yuk * .795, .12] : [0, t.yuk * .80, t.on * .40]), o = arac.o; _o.set(g[0] - ben.yat * .5, g[1] + s * .02 * Math.sin(saat * 60), g[2] + ben.dal * .8).applyMatrix4(o.matrix); uzak(k, .08); k.position.copy(_o);
    k.rotation.set(o.rotation.x * .7 + bak.p - .05, ben.h + bak.y + ben.don * .10, o.rotation.z * .6, 'YXZ'); const f = 54 + (sakin ? 0 : v * .12); if (Math.abs(k.fov - f) > .04) { k.fov = f; k.updateProjectionMatrix(); } kamH = ben.h; k.updateMatrixWorld(); return;
  }
  let hedef = ben.h; if (ben.v > 4) hedef += sinir(sar(Math.atan2(-ben.vx, -ben.vz) - ben.h), -.6, .6) * .35; kamH += sar(hedef - kamH) * Math.min(1, dt * 4.6); yan += ((OYUN.yana || 0) - yan) * Math.min(1, dt * 3); const a = kamH + bak.y + yan, d0 = 6.7 + buy * 1.15 + v * .03 - sinir(ben.ax, -6, 6) * .05, yk = 1.0 + t.yuk * .62 + v * .010 + Math.max(0, -bak.p) * 0, sx = Math.sin(a), sz = Math.cos(a); let d = d0 * Math.cos(sinir(bak.p, -.2, 1.1));
  const e = engelli(ben.x, ben.z, ben.x + sx * (d + .7), ben.z + sz * (d + .7)); if (e < 1) d = Math.max(2.2, e * (d + .7) - .7); kamD = d < kamD || bak.tut ? d : kamD + (d - kamD) * Math.min(1, dt * 3);
  const x = ben.x + sx * kamD, z = ben.z + sz * kamD, y = ben.y + yk + Math.sin(sinir(bak.p, -.2, 1.1)) * d0; uzak(k, .35); k.position.set(x + (Math.random() - .5) * s * .16, Math.max(y, zeminY(x, z, ben.y + 1.5) + .7) + (Math.random() - .5) * s * .16, z); const ile = 8 * Math.max(0, Math.cos(bak.y)); k.lookAt(ben.x - Math.sin(kamH + yan) * ile, ben.y + 1.05, ben.z - Math.cos(kamH + yan) * ile);
  const fov = 47 + (sakin ? 0 : v * .18); if (Math.abs(k.fov - fov) > .04) { k.fov = fov; k.updateProjectionMatrix(); } k.updateMatrixWorld();
}

/* ---------- Barmaly ýer: ýagtylyk we ýol görkeziji ---------- */
let isikS, hedef = null; function hedefKur() { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff0'); g.addColorStop(.55, '#fff3'); g.addColorStop(1, '#fffd'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); const geo = new T.CylinderGeometry(1, 1, 1, 36, 1, true); geo.translate(0, .5, 0); isikS = new T.Mesh(geo, new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0xffc83a, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, toneMapped: false })); isikS.renderOrder = 30; isikS.visible = false; C.sahne.add(isikS); }
/* h: {x, z, r: ýetmeli aralyk, ad, kot} ýa-da null */
OYUN.hedefKoy = h => { hedef = OYUN.hedef = h; isikS.visible = !!h; if (h) { const r = Math.min(4.5, h.r || 4.5); isikS.position.set(h.x, S.H(h.x, h.z) + (h.kot || 0), h.z); isikS.scale.set(r, r * 3.2, r); isikS.updateMatrix(); isikS.updateMatrixWorld(true); } rotaKur(); };
const nav = OYUN.nav = { R: null, s: 0, sokak: '', hiz: 60, e: null }; let rBek = 0, rDis = 0, soy = [-1, -1], sokT = 0, adsiz = 0;
function rotaKur() { nav.R = null; nav.s = 0; rDis = 0; soy = [-1, -1]; if (!hedef) return; const b = YOL.enYakin(ben.x, ben.z, { h: ben.h, y: ben.y, r: 260, rk: 0 }), v = YOL.varislar(hedef.x, hedef.z, 40, 1); nav.R = b && v.length ? YOL.rota(b, v.filter(q => q.d < v[0].d + 3)) || YOL.rota(b, v) : null; } // önce hedefin kendi tarafı
function rotaIzle(dt) {
  if ((sokT -= dt) <= 0) { sokT = .4; const b = YOL.enYakin(ben.x, ben.z, { h: ben.h, y: ben.y, r: 40, rk: 1 }); nav.e = b; nav.hiz = b && b.e.hiz || 60; if (b && b.e.ad) { nav.sokak = b.e.ad; adsiz = 0; } else if (++adsiz > 9) nav.sokak = ''; }
  if (!hedef || (rBek -= dt) > 0) return; rBek = .2; if (!nav.R) { rotaKur(); rBek = 2; return; }
  const R = nav.R, q = YOL.izle(R, ben.x, ben.z, nav.s); if (q.d < 24) { nav.s = Math.max(q.s, nav.s - 30); rDis = 0; } else if ((rDis += .2) > 1.4) { rotaKur(); return; }
  const i = R.donus.findIndex(d => d.s1 > nav.s - 3), d = R.donus[i]; if (!d || !window.SES) return; const kal = d.s - nav.s, sg = d.a > 0 ? 'sag' : 'cep', yz = Math.abs(d.a) > 2.5, ay = d.s1 - d.s > 18;
  if (soy[1] !== i && kal < Math.max(50, Math.abs(ben.v) * 4.2)) { if (SES.yol(yz ? 'yza' : ay ? 'aylaw' : sg)) soy = [i, i]; } else if (soy[0] !== i && kal < 225 && kal > 170 && !yz && !ay) { if (SES.yol(sg + '2')) soy[0] = i; }
}

/* ---------- Ýerleşdirmek ---------- */
function koy(x, z, h, kot) { ek.fill(0); Object.assign(ben, { x, z, h, vx: 0, vz: 0, v: 0, l: 0, w: 0, vy: 0, ax: 0, don: 0, dal: 0, dalH: 0, yat: 0, yatH: 0, sars: 0, sikis: 0, kay: 0, gaz: 0, geri: false, vites: 1 }); ben.y = kot ? S.H(x, z) + kot : yerY(x, z); ben.kot = kot || 0; kamH = h; kamD = 6; agacM[0] = 1e9; isikM = [1e9, 0]; C.esyaBoz(); C.uzakGolgeBoz(); YOL.bosalt(); nav.sokak = ''; sokT = 0; arabaPoz(1); YOL.trafik(0, ben, C.kalite.trafik, true); if (OYUN.kocdi) OYUN.kocdi(); if (hedef) rotaKur(); }
/* ýoluň sag gyrasyndaky nokat: {x, z, h, e, yon, s, kot}; g: gyradan içeri aralyk */
OYUN.gyra = (b, g = 1.6) => { const o = [0, 0, 0, 0, 0, 0], yon = b.yon || 1, e = b.e; YOL.yolda(e, yon, sinir(yon > 0 ? b.s : e.L - b.s, 1, e.L - 1), e.w / 2 - g, o); return { x: o[0], z: o[1], h: Math.atan2(-o[2], -o[3]), kot: o[4], e, yon, s: b.s, dx: o[2], dz: o[3] }; };
function yolaKoy() { const b = YOL.enYakin(ben.x, ben.z, { h: ben.h, y: ben.y, r: 500, rk: 1 }); if (!b) return; const o = [0, 0, 0, 0], yon = b.yon; YOL.yolda(b.e, yon, sinir(yon > 0 ? b.s : b.e.L - b.s, 1, b.e.L - 1), YOL.seritYan(b.e, YOL.seritSay(b.e) - 1), o); koy(o[0], o[1], Math.atan2(-o[2], -o[3]), o[4]); }
function cykys() { const b = YOL.enYakin(CIKIS.x, CIKIS.z, { h: CIKIS.h, rk: 4 }), o = [0, 0, 0, 0]; YOL.yolda(b.e, 1, b.s, YOL.seritYan(b.e, YOL.seritSay(b.e) - 1), o); koy(o[0], o[1], Math.atan2(-o[2], -o[3]), o[4]); }

/* ---------- Çyzgy aýlawy ---------- */
const agacM = [1e9, 0], ek = [0, 0, 0]; let son = 0, birik = 0, cift = false, akT = 0, kaybol = false; OYUN.olcum = { fps: 0 };
/* ek: soňky fizika ädiminden bäri geçen galyndy wagt boýunça öňe süýşürme: maşyn ekranda endigan barýar */
function boyut() { olc(); if (C.pc) oran = ekrOran(); const r = C.r; r.setPixelRatio(oran); r.setSize(W, H, false); C.kam.aspect = W / H; C.kam.updateProjectionMatrix(); if (OYUN.boyutla) OYUN.boyutla(); }
/* Suratyň takyklygy hemişelik: ekranyň her CSS nokadyna gowşak kartlarda 2, beýlekilerde 2.5 nokat.
   Kart düýbünden ýetişmese (yzly-yzyna iki ölçegde 34 kadrdan az) bir gezek kiçelýär we ýatda galýar. */
let kartAd = ''; const ekrOran = () => C.pc ? Math.min((devicePixelRatio || 1) * SEV[sev][1], Math.sqrt(SEV[sev][0] * 1e6 / (W * H))) : Math.min(devicePixelRatio || 1, K.saz.cz || (/Mali-(T|G[357]\d\b)|Adreno \(TM\) [3-6]\d\d|PowerVR/i.test(kartAd) ? 2 : 2.5));
/* Kompýuter: görnüş derejesi [iň köp million nokat, ekranyň öz nokadyna görä ululyk, ýüklenýän aralyk (m), ýakyn aralyklaryň essesi].
   Aýratyn karty bolan 4-den, beýlekiler 3-den başlaýar; 45 kadr ýetmese bir dereje aşak düşýär we indiki gezek şonuň bir ýokarsyndan başlaýar.
   Iň aşakda-da çaltlanmasa (ekranyň özi haýal), başky derejä gaýdyp galýar. */
const SEV = [[1, .7, 780, 1], [1.5, .85, 780, 1], [2.1, 1, 900, 1.2], [3.7, 1, 1200, 1.6], [8.3, 1.5, 1500, 2.2]]; let sev = 3, sevB = null, sevK = false;
function seviye(n) { sev = n; const [, , y, oy] = SEV[n]; C.kaliteKoy({ yaricap: y, simge: 2.8 * y, trafik: 26 + 3 * n, araba: 46 * oy, adam: 22 * oy, oy }); if (window.SUS) SUS.boz(); agacM[0] = isikM[0] = 1e9; OLC.L = []; OLC.t = 0; boyut(); }
function olcegPc(ham) {
  if (ham > 3 || document.hidden || mod === 'dur' || OYUN.kilit || !OLC.bas && saat < 20) return; OLC.L.push(ham); if ((OLC.t += ham) < 2) return;
  const L = OLC.L.sort((a, b) => a - b), m = Math.ceil(L.length * .85); let t = 0; for (let i = 0; i < m; i++) t += L[i]; const f = OYUN.olcum.fps = m / t; OLC.L = []; OLC.t = 0; if (sevK || OLC.bek-- > 0) return;
  if (f >= 45) { OLC.az = 0; sevB = null; return; } if ((OLC.az += f < 25 ? 2 : 1) < 2) return; OLC.az = 0; OLC.bek = 1;
  if (sev) { sevB = sevB || [sev, f]; seviye(sev - 1); } else { sevK = true; if (sevB && f < sevB[1] * 1.1) seviye(sevB[0]); } K.saz.sv = sev; OYUN.sakla();
}
const OLC = { L: [], t: 0, az: 0, bek: 1, bas: false }; OYUN.bilgi = () => $('c').width + ' × ' + $('c').height + (OYUN.olcum.fps ? ' · ' + Math.round(OYUN.olcum.fps) + ' kadr/sek' : '') + (kartAd ? ' · ' + kartAd : '');
function olceg(ham) {
  if (C.pc) return olcegPc(ham);
  if (ham > 3 || document.hidden || mod === 'dur') return; OLC.L.push(ham); if ((OLC.t += ham) < 3) return; OLC.L.sort((a, b) => a - b); const f = OYUN.olcum.fps = 1 / OLC.L[OLC.L.length >> 1]; OLC.L = []; OLC.t = 0;
  if (f >= 34) OLC.az = 0; else if (++OLC.az > 1 && !K.saz.cz && ekrOran() > 1.5) { K.saz.cz = 1.5; OYUN.sakla(); oran = ekrOran(); boyut(); }
}
function kare(simdi) { requestAnimationFrame(kare); if (kaybol || simdi - son < (C.pc ? 1 : 12.5)) return; const ham = (simdi - son) / 1000; son = simdi; ilerlet(Math.min(.1, ham)); ciz(); olceg(ham); } // telefonda sekuntda iň köp 60 kadr: gyzmasyn; kompýuterde ekranyňky ýaly
function ilerlet(dt) {
  saat += dt; C.G.gZaman.value = saat % 3600; C.odak[0] = ben.x; C.odak[1] = ben.z; const yor = mod === 'oyun' ? dt : 0;
  if (yor) { ben.x -= ek[0]; ben.z -= ek[1]; ben.h -= ek[2]; birik += dt; while (birik >= DT) { adim(DT, cift = !cift); birik -= DT; } ek[0] = ben.vx * birik; ek[1] = ben.vz * birik; ek[2] = ben.w * birik; ben.x += ek[0]; ben.z += ek[1]; ben.h += ek[2]; YOL.trafik(dt, ben, C.kalite.trafik); for (const c of YOL.A) { if (c.ivx || c.ivz) { const q = Math.exp(-dt * 4.5); c.ox = sinir(c.ox + c.ivx * dt, -2.2, 2.2); c.oz = sinir(c.oz + c.ivz * dt, -2.2, 2.2); c.ivx *= q; c.ivz *= q; if (Math.abs(c.ivx) + Math.abs(c.ivz) < .02) c.ivx = c.ivz = 0; } if (c.korna && c.d < 60 && window.SES) SES.cal('korna', .5 * (1 - c.d / 60), .95 + (c.no % 5) * .03); } }
  arabaPoz(yor || (mod === 'oyun' ? 0 : dt)); kamera(dt); KABIN.ciz(arac, bak.ic && mod !== 'menu' && mod !== 'salon'); if (OYUN.oncesi) OYUN.oncesi(yor); trafikCiz(); if (window.INSAN) { INSAN.sifirla(); if (window.HAYAT) HAYAT.adim(yor, dt); if (window.YERLER) YERLER.adim(yor, dt); if (OYUN.kanca) OYUN.kanca(dt); INSAN.bitir(); } isiklar(); if (window.SUS) SUS.adim(dt, ben.x, ben.z);
  if ((akT -= dt) <= 0) { akT = .25; akis(ben.x, ben.z, ben.vx, ben.vz); simgeAkis(ben.x, ben.z); yokYer = mod === 'oyun' && !(sektorBul(ben.x, ben.z) && sektorBul(ben.x + ben.vx * 1.8, ben.z + ben.vz * 1.8)); if (yokYer && Math.abs(ben.v) > 2 && window.ARAY) ARAY.mesaj('Karta ýüklenýär…', '', 1); } sektorAl(ben.x, ben.z); if (yor) rotaIzle(dt); if (window.ARAY) ARAY.adim(dt); if (window.SES) SES.adim(dt);
}
function ciz() {
  const k = C.kam; k.getWorldDirection(yonV); yonV.y = 0; yonV.normalize(); const ax = k.position.x + yonV.x * 14, az = k.position.z + yonV.z * 14; if (Math.hypot(ax - agacM[0], az - agacM[1]) > 3) { agacM[0] = ax; agacM[1] = az; C.agacYakin(ax, az); C.ayrinti(k.position.x, k.position.z); } C.esyaGuncelle(ben.x, ben.z); C.balkonYakin(ben.x, ben.z);
  isikS.material.opacity = OYUN.nol ? 0 : .42; C.r.info.reset(); C.golgeler(_o.set(ben.x, ben.y, ben.z), yonV); k.updateMatrixWorld(); C.kirp(k); C.r.render(C.sahne, k);
}
OYUN.tam = r => { for (let j = 0; j < C.NZ; j++) for (let i = 0; i < C.NX; i++) if (kutuUz(i, j, ben.x, ben.z) < r && !C.sek.has(i + ',' + j)) return false; return true; };
OYUN.durum = () => ({ mod, R: nav.R, rs: nav.s, oran, sektor: C.sek.size, kuyruk: hazir.length + durum.size, cizim: C.r.info.render.calls, ucgen: C.r.info.render.triangles, isci: !!isci, trafik: YOL.A.length, sokak: nav.sokak, fps: OYUN.olcum.fps });
Object.assign(OYUN, { koy, yolaKoy, cykys, ilerlet, ciz, kamera, zeminY, yerY, asfalt, engelli, duvarlar, sektorBul, ulagSec, rotaKur, temas: (x, z, r) => temas(x, z, r) ? enG : null, araba: async ad => { await ulagSec(ad); arabaPoz(1); }, dondur: v => { kaybol = v; son = performance.now(); } });
for (const [k, g, s] of [['arac', () => arac], ['mod', () => mod, v => { mod = v; }], ['saat', () => saat], ['kamH', () => kamH], ['oz', () => oz], ['sev', () => sev, v => { sevK = true; seviye(v); }]]) Object.defineProperty(OYUN, k, { get: g, set: s });

/* ---------- Kurmak ---------- */
const bekle = t => new Promise(o => setTimeout(o, t)), ara = () => new Promise(o => requestAnimationFrame(() => setTimeout(o, 0)));
OYUN.kur = async () => {
  const J = ad => INDIR(`veri/${ad}.json`, 'json'), D = ad => INDIR(`doku/${ad}.webp`, 'blob').then(b => C.resim(ad, b));
  const [arazi, gok, yol, agac, zr, ig, ia, cr, kr, km, sh] = await Promise.all([...['arazi', 'gok', 'yol', 'agac'].map(J), ...['zemin', 'gok', 'agac', 'cephe', 'karo_r', 'karo_m', 'seher'].map(D)]);
  S.araziKur(arazi); const tuval = $('c'); C.kur(tuval, gok); kartAd = C.kart; if (C.pc) seviye(Math.min(C.guclu ? 4 : /Basic|Swift/.test(kartAd) ? 0 : 3, (K.saz.sv ?? 9) + 1)); else oran = ekrOran(); tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); kaybol = true; window.HATA_GOSTER('Ekran kartynyň ýady doldy', 'Beýleki programmalary ýapyp, sahypany täzeden açyň.'); }); boyut(); addEventListener('resize', boyut); kaba.addEventListener('change', boyut);
  isciKur(arazi); YOL.kur(yol); const vb = new Map(); for (const [i, j] of [[0, 0], [90, 0], [-90, 0], [0, 90], [0, -140]]) { const a = Math.floor((VITRIN.x + i - C.X0) / 512) >> 1, b = Math.floor((VITRIN.z + j - C.Z0) / 512) >> 1; vb.set(a + ',' + b, 1); } const vk = Promise.all([...vb.keys()].map(karoIndir)), vs = simgeIndir('garassyzlyk');
  C.gokKur(ig); C.zeminMalzeme(C.diziDoku(zr, 512, 6), C.duzDoku(sh)); C.cizgiMalzeme(); C.cepheMalzeme(C.diziDoku(cr, 512, 8), C.karoDoku(kr, km));
  await ara(); C.agacKur(S.agCoz(agac), ia); C.ortamKur(); C.esyaKur(); await FILO.kur(); C.r.compile(C.sahne, C.kam); if (!K.ulag.length || !K.ulag.every(a => (FILO.bul(a) || {}).fiyat >= 0) || !K.ulag.includes(K.sec)) { K.ulag = ['vaz2107']; K.sec = 'vaz2107'; } if (!K.belgi) { K.belgi = FILO.belgi(); OYUN.sakla(); } await ulagSec(K.sec); FILO.belgim(K.belgi); alti = C.alti(150); hedefKur(); await ara();
  await vk; ben.y = 0; const sn = performance.now(); // başlangyç sahnasynyň töweregi taýýar bolýança garaş
  while (performance.now() - sn < 40000) { akis(ben.x, ben.z, 0, 0); while (sektorAl(ben.x, ben.z)); let ek = 0; for (let j = 0; j < C.NZ; j++) for (let i = 0; i < C.NX; i++) if (kutuUz(i, j, ben.x, ben.z) < 130 && !C.sek.has(i + ',' + j)) ek++; if (!ek) break; await bekle(30); }
  await vs; ben.y = yerY(ben.x, ben.z); arabaPoz(1); trafikCiz(); mod = 'menu'; kamera(0); await ara(); if (window.ARAY) ARAY.kur(); ilerlet(0); ciz(); son = performance.now(); requestAnimationFrame(kare); arkaplan();
};
async function arkaplan() {              // uzak görnüş, galan maşynlar we adamlar ilkinji suratdan soň
  const J = ad => INDIR(`veri/${ad}.json`, 'json'), D = ad => INDIR(`doku/${ad}.webp`, 'blob').then(b => C.resim(ad, b));
  await Promise.all([J('parkli').then(FILO.duranKur), Promise.all([J('dag'), D('dag')]).then(([o, i]) => C.dagKur(o, i)), D('uzak').then(i => C.uzakZemin(i)), J('ufuk').then(o => C.ufukCiz(S.ufukKur(o, C.X0, C.Z0)))].map(p => p.catch(h => console.warn(h))));
  if (window.HAYAT) HAYAT.kur(); if (window.SUS) SUS.kur(); if (window.YERLER) await YERLER.kur().catch(h => console.warn(h));
  for (let k = 4; k < 32; k++) for (const kb of [1, 0]) { C.direkKume(k, kb); await bekle(15); } await C.hazirla([C.bayrakMalzeme(false), KABIN.mal, KABIN.ekr]).catch(h => console.warn(h)); OLC.bas = true; await FILO.arkada();
}
})();
