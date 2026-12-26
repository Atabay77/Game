/* Aşgabat sürüjisi – oyun: şehir akışı, sürüş, kamera, yol tarifi, gösterge ve ses. */
(function () {
'use strict';
const T = THREE, S = SEHIR, C = CIZIM, $ = id => document.getElementById(id), KOK = 'asgabat/';
const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches, sar = a => Math.atan2(Math.sin(a), Math.cos(a)), sinir = (v, a, b) => v < a ? a : v > b ? b : v;
const OYUN = window.OYUN = {};
/* x,z: yolda varılacak nokta; r: varış yarıçapı */
const DURAK = OYUN.DURAK = [
  { ad: 'Garaşsyzlyk binasy', bilgi: 'Bağımsızlık Anıtı: 118 metre yüksekliğinde.', x: 3271, z: 2862, r: 46 },
  { ad: 'Baş baýdak', bilgi: '133 metrelik bayrak direği, 2008’de dünyanın en yükseğiydi.', x: 552, z: 1890, r: 46 },
  { ad: 'Bitaraplyk binasy', bilgi: 'Tarafsızlık Anıtı: üç ayak üzerinde 95 metre.', x: -1013, z: 2385, r: 42 },
  { ad: 'Konstitusiýa binasy', bilgi: 'Anayasa Anıtı: 185 metre.', x: -2174, z: 1006, r: 42 },
  { ad: 'Älem merkezi', bilgi: 'Dev yıldızın içinde kapalı dönme dolap var.', x: -4029, z: 1010, r: 42 },
  { ad: 'Bagt köşgi', bilgi: 'Nikâh sarayı: yıldız biçimli katlar, tepede küre.', x: -378, z: -2269, r: 42 },
  { ad: 'Olimpiýa stadiony', bilgi: '45.000 kişilik; üstünde dev bir Ahal-Teke başı var.', x: 2587, z: -31, r: 42 },
  { ad: 'Ärtogrul Gazy metjidi', bilgi: 'Ertuğrul Gazi Camii: dört minareli, 1998’de açıldı.', x: 4782, z: -3068, r: 40 }
];
const SIMGE = { alem: [-4026, 690], altynasyr: [3347, 1446], bagt: [-311, -2383], baydak: [481, 2000], bitaraplyk: [-1026, 2535], ertogrul: [4740, -3096], garassyzlyk: [3281, 2644], konstitusiya: [-2179, 691], medeniyet: [3266, 3079], merkezi: [2646, -3038], muze: [363, 2189], olimpiya: [2821, 65], osus: [2194, -2818], yyldyz: [-1019, -2713] };
const VITRIN = { x: 3283, z: 2783, h: 2.25 }, CIKIS = { x: 3790, z: 2882, h: Math.PI / 2 }; // menüdeki araba, başlangıç noktası

/* ---------- Şehir akışı: karoyu indir, işçide üçgenlere çevir, sahneye ekle ---------- */
let isci = null, yerel = null; const karo = new Map(), durum = new Map(), hazir = [], cozulen = new Map();
const kutuUz = (i, j, x, z) => Math.hypot(Math.max(0, Math.abs(C.X0 + i * 512 + 256 - x) - 256), Math.max(0, Math.abs(C.Z0 + j * 512 + 256 - z) - 256));
function isciKur(arazi) {
  const alan = { X0: C.X0, Z0: C.Z0, NX: C.NX, NZ: C.NZ };
  const birak = () => { if (!isci) return; isci.terminate(); isci = null; yerel = new Map(); for (const [b, o] of cozulen) yerelCoz(b, o); for (const [k, d] of durum) if (d === 'is') durum.delete(k); }; // işçi çalışmıyorsa ana sayfada çöz
  try { isci = new Worker(KOK + 'isci.js'); isci.onerror = birak; isci.onmessage = e => { const m = e.data; if (m.hata) { console.warn(m.hata); if (m.sektor) durum.delete(m.sektor); else birak(); } else if (m.sektor) { durum.set(m.sektor, 'hazir'); hazir.push(m.o); } }; isci.postMessage({ arazi, alan }); }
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
  const s = sektorBul(x, z); if (!s) { zK = 1; return S.H(x, z); } const X = x - s.ox, Z = z - s.oz, m = s.maske[Math.floor(Z) * 512 + Math.floor(X)]; let alt = -1e9, ust = 1e9, ka = 1, ku = 1;
  if (m !== 2) { const h = S.H(x, z) + (m ? 0 : S.KALDIRIM); if (h <= y + .9) { alt = h; ka = m; } else { ust = h; ku = m; } }
  if (s.katT.length) { const t = s.katT, l = (s.kg || katGoz(s)).get(Math.floor(X / 8) * 256 + Math.floor(Z / 8)); if (l) for (const i of l) {
    const ax = t[i], az = t[i + 2], bx = t[i + 3] - ax, bz = t[i + 5] - az, cx = t[i + 6] - ax, cz = t[i + 8] - az, d = bx * cz - bz * cx; if (Math.abs(d) < 1e-6) continue; const px = X - ax, pz = Z - az, u = (px * cz - pz * cx) / d, v = (bx * pz - bz * px) / d; if (u < -.002 || v < -.002 || u + v > 1.002) continue;
    const h = t[i + 1] + (t[i + 4] - t[i + 1]) * u + (t[i + 7] - t[i + 1]) * v; if (h <= y + .9) { if (h > alt) { alt = h; ka = 2; } } else if (h < ust) { ust = h; ku = 2; } } }
  if (alt > -1e8) { zK = ka; return alt; } if (ust < 1e8) { zK = ku; return ust; } zK = 2; return y;
}

/* ---------- Simge yapılar ---------- */
const simgeD = new Map(), simgeK = new Map(); // ad -> durum, göz -> parçalar
function simgeIndir(ad) {
  simgeD.set(ad, 'iniyor'); return INDIR(`veri/s_${ad}.json`, 'json').then(v => {
    const o = C.simgeEkle(v), k = o.kes; for (let i = 0; i < k.length; i += 4) for (let a = Math.floor((Math.min(k[i], k[i + 2]) - 1.2) / 16); a <= Math.floor((Math.max(k[i], k[i + 2]) + 1.2) / 16); a++) for (let b = Math.floor((Math.min(k[i + 1], k[i + 3]) - 1.2) / 16); b <= Math.floor((Math.max(k[i + 1], k[i + 3]) + 1.2) / 16); b++) { const q = a * 8192 + b; (simgeK.get(q) || simgeK.set(q, []).get(q)).push(k[i], k[i + 1], k[i + 2], k[i + 3]); }
    if (ad === 'baydak') C.buyukBayrak(o.x, o.y, o.z); simgeD.set(ad, 'var');
  }, () => simgeD.set(ad, performance.now() + 8000));
}
function simgeAkis(x, z) { for (const ad in SIMGE) { const d = simgeD.get(ad), y = SIMGE[ad]; if (d === 'iniyor' || d === 'var' || d > performance.now()) continue; if (Math.hypot(y[0] - x, y[1] - z) < C.kalite.simge) { simgeIndir(ad); return; } } }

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

/* ---------- Araba ---------- */
const ben = OYUN.ben = { x: VITRIN.x, z: VITRIN.z, h: VITRIN.h, vx: 0, vz: 0, v: 0, l: 0, don: 0, y: 0, spin: 0, ez: 0, ey: 0, yat: 0, dal: 0, sars: 0, fren: 0, vites: 1, dev: 900, kay: 0, asf: 1, sikis: 0, kot: 0 };
const tus = {}, pad = {}; let mod = 'menu', sure = 0, durak = 0, saat = 0, bitti = false;
function surus(dt) {
  const acik = mod === 'oyun', b = (a, c) => acik && (tus[a] || tus[c]), gaz = b('KeyW', 'ArrowUp') || acik && pad.G, frn = b('KeyS', 'ArrowDown') || acik && pad.B || mod === 'son', el = b('Space'), yon = (b('KeyA', 'ArrowLeft') || acik && pad.L ? 1 : 0) - (b('KeyD', 'ArrowRight') || acik && pad.R ? 1 : 0); // + sol
  let fx = -Math.sin(ben.h), fz = -Math.cos(ben.h), f = ben.vx * fx + ben.vz * fz; const f0 = f, m = Math.abs(f);
  const lim = Math.min(.58, Math.atan(2.7 * (ben.asf ? 13.5 : 9) / (f * f + 1))) * (el ? 1.5 : 1); ben.don += (yon * lim - ben.don) * Math.min(1, dt * (yon ? 6.5 : 10));
  if (gaz) f += (f < 0 ? 13 : 7.6 * (1 - Math.max(0, f) / 55)) * dt; if (frn) { if (f > .3) f = Math.max(0, f - 12.5 * dt); else if (acik) f = Math.max(-9, f - 4.5 * dt); else f = 0; }
  if (!gaz && !frn) f -= Math.sign(f) * Math.min(Math.abs(f), (.7 + m * .04) * dt); if (el) f -= Math.sign(f) * Math.min(Math.abs(f), 6.5 * dt); if (!ben.asf) f -= Math.sign(f) * Math.min(Math.abs(f), (.3 + m * .10) * dt);
  ben.h += f / 2.7 * Math.tan(ben.don) * dt; fx = -Math.sin(ben.h); fz = -Math.cos(ben.h);
  // yan kayma: hız yönü lastik tutuşuyla gövdeye döner
  const wx = ben.vx + fx * (f - f0), wz = ben.vz + fz * (f - f0); f = wx * fx + wz * fz; let l = wx * -fz + wz * fx; l *= Math.exp(-(el ? 1.5 : ben.asf ? 9 : 4.5) * dt);
  ben.vx = fx * f - fz * l; ben.vz = fz * f + fx * l; ben.x += ben.vx * dt; ben.z += ben.vz * dt;
  const it = (n, p, ox, oz, e) => { ben.x += n[0] * p; ben.z += n[1] * p; const v = ben.vx * n[0] + ben.vz * n[1]; if (v < 0) { ben.vx -= n[0] * v * e; ben.vz -= n[1] * v * e; ben.h += (ox * n[1] - oz * n[0]) * v * .006; if (-v > 2.2) { carpma(-v); ben.sars = Math.min(1, -v / 14); } } };
  for (const s of [1.42, 0, -1.42]) {
    const ox = fx * s, oz = fz * s; if (temas(ben.x + ox, ben.z + oz, .93)) it([enG[0], enG[1]], enG[2], ox, oz, 1.22);
    for (const c of YOL.A) { // trafik: daireye karşı kutu
      if (Math.abs(c.x - ben.x) + Math.abs(c.z - ben.z) > 9 || Math.abs(c.y - ben.y) > 2.4) continue; const cx = -Math.sin(c.h), cz = -Math.cos(c.h), dx = ben.x + ox - c.x, dz = ben.z + oz - c.z, a = dx * cx + dz * cz, y = dx * -cz + dz * cx, qa = a - sinir(a, -2.25, 2.25), qy = y - sinir(y, -.86, .86), d = Math.hypot(qa, qy); if (d >= .9 || d < 1e-4) continue;
      const nx = (qa * cx - qy * cz) / d, nz = (qa * cz + qy * cx) / d, p = .9 - d; c.ox -= nx * p * .45; c.oz -= nz * p * .45; if (ben.vx * nx + ben.vz * nz < -1.5) { c.bekle = 1.6; c.v *= .4; } it([nx, nz], p * .6, ox, oz, 1.2);
    }
  }
  // harita kenarı
  const X0 = C.X0 + 14, X1 = C.X0 + C.NX * 512 - 14, Z0 = C.Z0 + 14, Z1 = C.Z0 + C.NZ * 512 - 14; if (ben.x < X0 || ben.x > X1 || ben.z < Z0 || ben.z > Z1) { ben.x = sinir(ben.x, X0, X1); ben.z = sinir(ben.z, Z0, Z1); ben.vx *= .9; ben.vz *= .9; if (toastT < .1) mesaj('Haritanın sonu', 'Buradan geri dön.', 3); }
  ben.v = f; ben.l = l; ben.gaz = gaz; ben.frn = frn && f0 > .4 || el; ben.spin -= (el && f > 1 ? 0 : f) * dt / arac.r;
  zeminY(ben.x, ben.z, ben.y); ben.asf = zK ? 1 : 0; const hiz = Math.hypot(ben.vx, ben.vz), ivme = (f - f0) / dt, yanal = f * f / 2.7 * Math.tan(ben.don);
  ben.dal += (sinir(ivme / 12, -1, 1) * .028 - ben.dal) * dt * 6; ben.yat += (sinir(yanal / 12, -1, 1) * .045 - ben.yat) * dt * 6; ben.fren += ((ben.frn ? 1 : 0) - ben.fren) * Math.min(1, dt * 16);
  const kay = Math.max(Math.abs(l) / 5, el && m > 4 ? .8 : 0, frn && f0 > 9 ? .45 : 0, Math.abs(yanal) > 11.5 ? .35 : 0); ben.kay += ((ben.asf ? sinir(kay, 0, 1) : 0) - ben.kay) * Math.min(1, dt * 8);
  if (acik && !bitti) sure += dt; if (acik && gaz && hiz < .6) ben.sikis += dt; else ben.sikis = Math.max(0, ben.sikis - dt * 2);
}
let arac, alti; const egO = [0, 0], _y = new T.Vector3(), _o = new T.Vector3();
const yerY = (x, z) => S.H(x, z) + (asfalt(x, z) ? 0 : S.KALDIRIM);
function arabaPoz(dt) {
  const fx = -Math.sin(ben.h), fz = -Math.cos(ben.h), on = zeminY(ben.x + fx * 1.35, ben.z + fz * 1.35, ben.y), ar = zeminY(ben.x - fx * 1.35, ben.z - fz * 1.35, ben.y), sg = zeminY(ben.x - fz * .8, ben.z + fx * .8, ben.y), sl = zeminY(ben.x + fz * .8, ben.z - fx * .8, ben.y), k = dt > .2 ? 1 : 1 - Math.exp(-dt * 16);
  const tit = ben.asf || sakin ? 0 : Math.sin(ben.x * 1.7 + ben.z * 2.3) * .016 * Math.min(1, Math.abs(ben.v) / 8);
  ben.y += ((on + ar) / 2 + tit - ben.y) * k; ben.ey += (Math.atan2(on - ar, 2.7) - ben.ey) * k; ben.ez += (Math.atan2(sg - sl, 1.6) - ben.ez) * k; ben.kot = ben.y - S.H(ben.x, ben.z);
  const o = arac.o; o.position.set(ben.x, ben.y, ben.z); o.rotation.set(ben.ey + ben.dal, ben.h, ben.ez - ben.yat, 'YXZ'); o.updateMatrix(); o.updateMatrixWorld(true); for (const m of [arac.d, arac.cam]) if (m) { m.matrix.copy(o.matrix); m.updateMatrixWorld(true); } arac.u.uR.value.set(.80, .80, .79, ben.fren); arac.u.uQ.value.set(0, 0, ben.spin % 6.28318, ben.don * 1.15);
}
function trafikCiz() {
  FILO.sifirla(); alti.sifirla(); { const p = Math.tan(ben.ey), q = Math.tan(ben.ez), fx = -Math.sin(ben.h), fz = -Math.cos(ben.h); alti.ekle(ben.x, ben.y - .01, ben.z, ben.h, fx * p - fz * q, fz * p + fx * q); FILO.benEkle(arac.t, ben.x, ben.y, ben.z, ben.h, ben.ey + ben.dal, ben.ez - ben.yat); }
  for (const c of YOL.A) { const y = c.y, fx = -Math.sin(c.h), fz = -Math.cos(c.h); S.egim(c.x, c.z, egO); const p = c.ph, r = Math.atan(egO[0] * -fz + egO[1] * fx), te = Math.tan(p); FILO.ekle(c.T, c.d, c.x, y, c.z, c.h, p, r, c.spin, c.dir, c.renk, c.fren, c.pno); if (c.d < 130) alti.ekle(c.x, y, c.z, c.h, fx * te - fz * Math.tan(r), fz * te + fx * Math.tan(r)); }
  FILO.bitir(); alti.bitir();
}

/* ---------- Trafik ışığı direkleri ---------- */
let isikYer = [], isikM = [1e9, 0], isikI = '';
function isiklar() {
  if (Math.hypot(ben.x - isikM[0], ben.z - isikM[1]) > 25) {
    isikM = [ben.x, ben.z]; isikI = ''; isikYer = []; const o = [0, 0, 0, 0];
    for (const I of YOL.Y.isik.values()) { const e = YOL.Y.E[I.e], v = I.uc ? e.b : e.a; if (Math.hypot(YOL.Y.D[2 * v] - ben.x, YOL.Y.D[2 * v + 1] - ben.z) > 280 || isikYer.length >= 118) continue; const yon = I.uc ? 1 : -1; YOL.yolda(e, yon, Math.max(0, e.L - I.of + 1.2), e.w / 2 + 1, o); let x = o[0], z = o[1]; for (let k = 0; k < 6 && asfalt(x, z); k++) { x -= o[3] * .8; z += o[2] * .8; } isikYer.push([x, z, Math.atan2(-o[2], -o[3]), I.k, I.faz]); }
  }
  let s = ''; for (const p of isikYer) s += YOL.isikDurum(p[3], p[4], YOL.zaman); if (s === isikI) return; isikI = s; const K = C.E.isik; K.sifirla(); isikYer.forEach((p, i) => { const q = +s[i]; K.ekle(p[0], yerY(p[0], p[1]), p[1], p[2], 0, 0, 0, 0, q === 2 ? 1 : 0, q === 1 ? 1 : 0, q === 0 ? 1 : 0); }); K.bitir();
}

/* ---------- Kamera ---------- */
let kamH = 0, kamD = 6, oran = 1; const kam = () => C.kam, yonV = new T.Vector3();
function engelli(ax, az, bx, bz) {       // görüş çizgisini kesen yüksek duvar: 0..1
  let en = 1; const gor = new Set(), dene = (x, z) => { const g = Math.floor(x / 16) + ',' + Math.floor(z / 16); if (gor.has(g)) return; gor.add(g); duvarlar(x, z, (x0, z0, x1, z1, y) => { if (!y) return; const rx = bx - ax, rz = bz - az, sx = x1 - x0, sz = z1 - z0, d = rx * sz - rz * sx; if (Math.abs(d) < 1e-6) return; const t = ((x0 - ax) * sz - (z0 - az) * sx) / d, u = ((x0 - ax) * rz - (z0 - az) * rx) / d; if (t > 0 && t < en && u >= -.02 && u <= 1.02) en = t; }); };
  for (let i = 0; i <= 3; i++) dene(ax + (bx - ax) * i / 3, az + (bz - az) * i / 3); return en;
}
function kamera(dt) {
  const k = kam(), dik = innerHeight > innerWidth;
  if (mod === 'menu') {                  // vitrin: araba önde, anıt arkada
    const a = .11 + (sakin ? 0 : Math.sin(saat * .11) * .12), R = dik ? 7.6 : 6.6, x = ben.x + Math.sin(a) * R, z = ben.z + Math.cos(a) * R; k.position.set(x, S.H(x, z) + 1.25, z); k.lookAt(ben.x, ben.y + (dik ? 2.6 : 2.5), ben.z);
    const f = dik ? 78 : 56, alt = dik && innerWidth <= 600, sx = alt ? 0 : -$('start').offsetWidth / innerWidth / 2, sy = alt ? $('start').offsetHeight / innerHeight / 2 + .045 : 0; if (k.fov !== f) k.fov = f; k.setViewOffset(innerWidth, innerHeight, innerWidth * sx, innerHeight * sy, innerWidth, innerHeight); k.updateProjectionMatrix(); k.updateMatrixWorld(); return;
  }
  if (k.view && k.view.enabled) k.clearViewOffset(); const v = Math.hypot(ben.vx, ben.vz); let hedef = ben.h; if (ben.v > 4) hedef += sinir(sar(Math.atan2(-ben.vx, -ben.vz) - ben.h), -.6, .6) * .35; if (ben.v < -2.5 && ben.geri > 1.2) hedef = ben.h; ben.geri = ben.v < -1 ? (ben.geri || 0) + dt : 0;
  kamH += sar(hedef - kamH) * Math.min(1, dt * 4.4); let d = (dik ? 7.4 : 6.1) + v * .03; const yk = (dik ? 2.55 : 2.0) + v * .012, sx = Math.sin(kamH), sz = Math.cos(kamH);
  const t = engelli(ben.x, ben.z, ben.x + sx * (d + .7), ben.z + sz * (d + .7)); if (t < 1) d = Math.max(2.2, t * (d + .7) - .7); kamD = d < kamD ? d : kamD + (d - kamD) * Math.min(1, dt * 3);
  const s = sakin ? 0 : ben.sars * .16, x = ben.x + sx * kamD, z = ben.z + sz * kamD; k.position.set(x + (Math.random() - .5) * s, Math.max(ben.y + yk, zeminY(x, z, ben.y + 1.5) + .7) + (Math.random() - .5) * s, z); k.lookAt(ben.x - sx * 8, ben.y + 1.05, ben.z - sz * 8); ben.sars *= Math.exp(-dt * 7);
  const fov = (dik ? 70 : 56) + (sakin ? 0 : v * .20); if (Math.abs(k.fov - fov) > .04) { k.fov = fov; k.updateProjectionMatrix(); } k.updateMatrixWorld();
}

/* ---------- Hedef ışığı ---------- */
let isikS; function hedefKur() { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff0'); g.addColorStop(.55, '#fff4'); g.addColorStop(1, '#ffff'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); const geo = new T.CylinderGeometry(5.5, 5.5, 46, 36, 1, true); geo.translate(0, 23, 0); isikS = new T.Mesh(geo, new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0xffc83a, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, toneMapped: false })); isikS.renderOrder = 30; isikS.visible = false; C.sahne.add(isikS); }

/* ---------- Rota ve yol tarifi ---------- */
let R = null, rs = 0, rBek = 0, rDis = 0, soylenen = -1, sokak = '', sokT = 0, adsiz = 0;
function rotaKur() { const d = DURAK[durak]; if (!d) { R = null; return; } const b = YOL.enYakin(ben.x, ben.z, { h: ben.h, y: ben.y, r: 260, rk: 0 }); R = b ? YOL.rota(b, YOL.varislar(d.x, d.z, d.r - 4, 1)) : null; rs = 0; rDis = 0; soylenen = -1; }
function rotaIzle(dt) {
  if ((sokT -= dt) <= 0) { sokT = .5; const b = YOL.enYakin(ben.x, ben.z, { h: ben.h, y: ben.y, r: 40, rk: 1 }); if (b && b.e.ad) { sokak = b.e.ad; adsiz = 0; } else if (++adsiz > 8) sokak = ''; }
  if (!DURAK[durak]) return; if ((rBek -= dt) > 0) return; rBek = .2; if (!R) { rotaKur(); rBek = 2; return; }
  const q = YOL.izle(R, ben.x, ben.z, rs); if (q.d < 24) { rs = Math.max(q.s, rs - 30); rDis = 0; } else if ((rDis += .2) > 1.4) { rotaKur(); return; }
  const i = R.donus.findIndex(d => d.s1 > rs - 3), d = R.donus[i]; if (d && i !== soylenen && d.s - rs < Math.max(55, Math.abs(ben.v) * 5) && soyle(Math.abs(d.a) > 2.5 ? 'don' : d.a > 0 ? 'sag' : 'sol')) soylenen = i;
}

/* ---------- Gösterge ---------- */
const sureYaz = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, uzYaz = m => m < 950 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
let toastT = 0; function mesaj(b, s, t) { $('toast').children[0].textContent = b; $('toast').children[1].textContent = s; $('toast').hidden = false; toastT = t; }
function okCiz(a) {                      // dönüş oku: a + sağ
  if (a === null) return 'M20 4 31 17H24V37H16V17H9Z';
  const n = v => v.toFixed(1), y = a < 0 ? -1 : 1, X = v => n(20 + y * (v - 20)), m = Math.abs(a); // sağa göre çizilir, solda ayna
  if (m > 2.35) { const u = y > 0 ? 1 : 0; return `M${X(9)} 37V16A10.5 10.5 0 0 ${u} ${X(30)} 16V22H${X(36)}L${X(27)} 33 ${X(18)} 22H${X(24)}V16A4.5 4.5 0 0 ${1 - u} ${X(15)} 16V37Z`; }
  const e = Math.min(m, 1.75), dx = Math.sin(e), dy = -Math.cos(e), kx = 15, ky = 21, r = (q, v) => `${X(kx + dx * q - dy * v)} ${n(ky + dy * q + dx * v)}`, b = 3.6, t = Math.tan(e / 2) * b; // gövde + dönük ok ucu
  return `M${X(kx - b)} 37V${n(ky - t)}L${r(9, -b)} ${r(9, -9)} ${r(20, 0)} ${r(9, 9)} ${r(9, b)} ${X(kx + b)} ${n(ky + t)}V37Z`;
}
let gosT = 0; const yaz = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function gosterge(dt) {
  yaz('speed', String(Math.round(Math.abs(ben.v) * 3.6))); if ((gosT -= dt) > 0) return; gosT = .066; yaz('clock', sureYaz(sure)); yaz('street', sokak); $('street').hidden = !sokak; $('yol').classList.toggle('vur', ben.sikis > 3);
  const d = DURAK[durak]; if (d) {
    const n = R && R.donus.find(q => q.s1 > rs - 3), kal = R ? R.L - rs : Math.hypot(d.x - ben.x, d.z - ben.z), yk = n && n.s - rs < 1500; yaz('tname', yk ? uzYaz(Math.max(0, n.s - rs)) + (n.ad ? ' · ' + n.ad : '') : d.ad); yaz('tdist', yk ? `${d.ad}, ${uzYaz(kal)} (${durak + 1}/${DURAK.length})` : `${uzYaz(kal)} (${durak + 1}/${DURAK.length})`); $('arrow').setAttribute('d', okCiz(yk ? n.a : null));
  } else { yaz('tname', 'Serbest sürüş'); yaz('tdist', 'Şehir senin'); $('arrow').setAttribute('d', okCiz(null)); }
  harita();
}
/* mini harita: gidiş yönü yukarıda */
const mc = $('map'), mg = mc.getContext('2d'), goz = new Map(); let mS = .5;
function gozYol(i, j) { const k = i + ',' + j; if (goz.has(k)) return goz.get(k); const P = [new Path2D(), new Path2D(), new Path2D()]; YOL.yakin(i * 256 + 128, j * 256 + 128, 127, e => { const p = P[e.rk >= 4 ? 2 : e.rk >= 2 ? 1 : 0]; p.moveTo(e.p[0], e.p[1]); for (let q = 2; q < e.p.length; q += 2) p.lineTo(e.p[q], e.p[q + 1]); }); goz.set(k, P); return P; }
function harita() {
  const W = mc.width, H = mc.height, cy = H * .64, hed = .62 - sinir(Math.abs(ben.v) / 45, 0, 1) * .24; mS += (hed - mS) * .06; const g = mg, c = Math.cos(kamH), s = Math.sin(kamH), donus = () => g.setTransform(c * mS, s * mS, -s * mS, c * mS, W / 2 - (ben.x * c - ben.z * s) * mS, cy - (ben.x * s + ben.z * c) * mS); // dünya -> harita: kamH kadar döndür
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#e6e1d3'; g.fillRect(0, 0, W, H); donus(); const r = Math.hypot(W, H) * .62 / mS, L = []; for (let i = Math.floor((ben.x - r) / 256); i <= Math.floor((ben.x + r) / 256); i++) for (let j = Math.floor((ben.z - r) / 256); j <= Math.floor((ben.z + r) / 256); j++) L.push(gozYol(i, j));
  g.lineCap = g.lineJoin = 'round'; for (const [k, w, renk] of [[0, 9, '#c9c2b0'], [1, 16, '#b3ab97'], [2, 23, '#a39a84'], [0, 6, '#fff'], [1, 12, '#fff'], [2, 18, '#fff']]) { g.lineWidth = w; g.strokeStyle = renk; for (const p of L) g.stroke(p[k]); }
  if (R) { g.strokeStyle = '#1a66d6'; g.lineWidth = 6 / mS; g.beginPath(); const q = YOL.nok(R, rs); g.moveTo(q[0], q[1]); for (let k = R.s.findIndex(v => v > rs), n = 0; k > 0 && k < R.s.length && R.s[k] < rs + 1600; k++, n++) g.lineTo(R.p[2 * k], R.p[2 * k + 1]); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0); const kon = (x, z) => { const dx = x - ben.x, dz = z - ben.z; return [W / 2 + (dx * c - dz * s) * mS, cy + (dx * s + dz * c) * mS]; };
  DURAK.forEach((d, i) => { let [x, y] = kon(d.x, d.z); const h = i === durak; if (!h && (x < -9 || y < -9 || x > W + 9 || y > H + 9)) return; if (h) { const m = 15, q = Math.min(1, (x > W / 2 ? W / 2 - m : m - W / 2) / (x - W / 2 || 1e-6), (y > cy ? H - m - cy : m - cy) / (y - cy || 1e-6)); x = W / 2 + (x - W / 2) * q; y = cy + (y - cy) * q; } g.beginPath(); g.arc(x, y, h ? 11 : 8, 0, 7); g.fillStyle = h ? '#f3b51f' : i < durak ? '#00713a' : '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = h ? '#17231c' : '#00713a'; g.stroke(); });
  g.translate(W / 2, cy); g.rotate(kamH - ben.h); g.fillStyle = '#9c1c26'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13); g.lineTo(0, 7); g.lineTo(-12, 13); g.closePath(); g.stroke(); g.fill();
}

/* ---------- Oyun akışı ---------- */
const HAT = 'asgabatTur2', sakla = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { } }, al = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
function koy(x, z, h, kot) { Object.assign(ben, { x, z, h, yb: arac.t.yb, vx: 0, vz: 0, v: 0, l: 0, don: 0, dal: 0, yat: 0, sars: 0, sikis: 0, kay: 0 }); ben.y = kot ? S.H(x, z) + kot : yerY(x, z); ben.kot = kot || 0; kamH = h; kamD = 6; agacM[0] = 1e9; isikM = [1e9, 0]; C.esyaBoz(); C.uzakGolgeBoz(); YOL.bosalt(); sokak = ''; sokT = 0; arabaPoz(1); YOL.trafik(0, ben, C.kalite.trafik, true); }
function yolaKoy() { const b = YOL.enYakin(ben.x, ben.z, { h: ben.h, y: ben.y, r: 500, rk: 1 }); if (!b) return; const o = [0, 0, 0, 0], yon = b.yon; YOL.yolda(b.e, yon, sinir(yon > 0 ? b.s : b.e.L - b.s, 1, b.e.L - 1), YOL.seritYan(b.e, YOL.seritSay(b.e) - 1), o); koy(o[0], o[1], Math.atan2(-o[2], -o[3]), o[4]); rotaKur(); }
function hedefAyarla() { const d = DURAK[durak]; isikS.visible = !!d; if (d) { isikS.position.set(d.x, S.H(d.x, d.z), d.z); isikS.updateMatrix(); } rotaKur(); }
function vardi() {
  const d = DURAK[durak++]; mesaj(d.ad, d.bilgi, 8); calSes('varis', .5); soyle('yer' + durak); hedefAyarla(); sakla(HAT, { durak, sure });
  if (durak === DURAK.length) { bitti = true; const en = Math.min(sure, al('asgabatEniyi2') || 1e9); sakla('asgabatEniyi2', en); sakla(HAT, null); $('tnow').textContent = sureYaz(sure); $('tbest').textContent = sureYaz(en); mod = 'son'; setTimeout(() => { $('end').hidden = false; $('hud').hidden = true; $('replay').focus(); }, 2600); }
}
function basla(sifir) {
  birak(); sesAc(); mod = 'oyun'; $('start').hidden = $('end').hidden = true; $('hud').hidden = false; if (document.activeElement) document.activeElement.blur();
  if (sifir) { durak = 0; sure = 0; bitti = false; sakla(HAT, null); const b = YOL.enYakin(CIKIS.x, CIKIS.z, { h: CIKIS.h, rk: 4 }), o = [0, 0, 0, 0]; YOL.yolda(b.e, 1, b.s, YOL.seritYan(b.e, YOL.seritSay(b.e) - 1), o); koy(o[0], o[1], Math.atan2(-o[2], -o[3])); } hedefAyarla(); toastT = 0; $('toast').hidden = true;
}
function surdur(k) { durak = k.durak; sure = k.sure; bitti = false; const d = DURAK[durak - 1]; ben.x = d.x; ben.z = d.z; ben.h = 0; basla(false); const b = YOL.varislar(d.x, d.z, d.r, 1)[0], o = [0, 0, 0, 0]; YOL.yolda(b.e, 1, sinir(b.s, 1, b.e.L - 1), YOL.seritYan(b.e, YOL.seritSay(b.e) - 1), o); koy(o[0], o[1], Math.atan2(-o[2], -o[3])); rotaKur(); }

/* ---------- Ses ---------- */
let ac = null, cikis, sessiz = false; const ses = {}, dongu = {}, SES = { motor1: 4.77601, motor2: 5, lastik: 1.68644, sehir: 14, ruzgar: 6, /* sayı: döngünün süresi (sn), 0: bir kez çalar */ korna: 0, carpma: 0, varis: 0, sag: 0, sol: 0, don: 0, yer1: 0, yer2: 0, yer3: 0, yer4: 0, yer5: 0, yer6: 0, yer7: 0, yer8: 0 };
function sesAc() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; }
  cikis = ac.createGain(); cikis.gain.value = sessiz ? 0 : 1; cikis.connect(ac.destination);
  for (const k in SES) INDIR('ses/' + k + '.mp3', 'ham').then(b => new Promise((o, h) => ac.decodeAudioData(b, o, h))).then(b => { ses[k] = b; if (SES[k]) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .05; s.loopEnd = .05 + SES[k]; g.gain.value = 0; s.connect(g); g.connect(cikis); s.start(0, .05); dongu[k] = { s, g }; } }).catch(() => { });
}
function calSes(k, v, hiz) { if (!ac || !ses[k] || ac.state !== 'running') return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = ses[k]; s.playbackRate.value = hiz || 1; g.gain.value = v; s.connect(g); g.connect(cikis); s.start(); return s; }
let konusan = null; function soyle(k) { if (konusan && k.length === 3 && konusan.uzun) return false; // varış konuşması bitince söylenecek
  if (konusan) try { konusan.s.stop(); } catch { } const s = calSes(k, 1); konusan = s ? { s, uzun: k.startsWith('yer') } : null; if (s) s.onended = () => { if (konusan && konusan.s === s) konusan = null; }; return true; }
let carpT = 0; function carpma(v) { if (saat - carpT < .25) return; carpT = saat; calSes('carpma', Math.min(1, .15 + v * .05), .9 + Math.random() * .2); }
const VITES = [0, 9, 17, 26, 36, 47, 60];
function motorSes(dt) {
  const v = Math.abs(ben.v); let g = ben.vites; if (v > VITES[g] * .97 && g < 6) g++; else if (g > 1 && v < VITES[g - 1] * .62) g--; ben.vites = g; const d = Math.max(850 + (ben.gaz ? 700 : 0), v / VITES[g] * 5200 * (g === 1 ? .9 : 1)); ben.dev += (d - ben.dev) * Math.min(1, dt * 7);
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime, o = mod === 'oyun' ? 1 : 0, ku = konusan ? .55 : 1, q = sinir((ben.dev - 1300) / 1000, 0, 1), yk = ben.gaz ? 1 : .5, ay = (k, G, r) => { const s = dongu[k]; if (!s) return; s.g.gain.setTargetAtTime(G * o * ku, t, .06); if (r) s.s.playbackRate.setTargetAtTime(r, t, .04); };
  ay('motor1', (1 - q) * (.30 + .25 * yk), sinir(ben.dev / 850, .9, 2.8)); ay('motor2', q * (.16 + .34 * yk), sinir(ben.dev / 3700, .35, 1.6)); ay('lastik', ben.kay * .5, .9 + ben.kay * .2); ay('sehir', .30); ay('ruzgar', sinir((v - 10) / 40, 0, 1) * .5, .8 + v / 90);
}

/* ---------- Çizim döngüsü ---------- */
const agacM = [1e9, 0]; let son = 0, birik = 0, akT = 0, kareN = 0, kareT = 0, iyi = 0, basamak = 0, kaybol = false; OYUN.olcum = { fps: 0 };
function boyut() { const r = C.r; r.setPixelRatio(oran); r.setSize(innerWidth, innerHeight, false); C.kam.aspect = innerWidth / innerHeight; C.kam.updateProjectionMatrix(); }
function uyarla(ham) {                   // yavaş cihazda çözünürlüğü, sonra ayrıntıyı düşür
  if (ham > .5 || document.hidden) return; kareN++; kareT += ham; if (kareT < 2) return; const fps = OYUN.olcum.fps = kareN / kareT; kareN = kareT = 0;
  if (fps < 34) { iyi = 0; if (oran > .66) { oran = Math.max(.65, oran - (oran > 1 ? .25 : .15)); boyut(); } else if (basamak < 2) { basamak++; C.kalite.yaricap = Math.max(420, C.kalite.yaricap - 160); C.kalite.trafik = Math.max(12, C.kalite.trafik - 6); } }
  else if (fps > 56 && oran < C.kalite.dpr) { if (++iyi > 5) { iyi = 0; oran = Math.min(C.kalite.dpr, oran + .15); boyut(); } } else iyi = 0;
}
function kare(simdi) {
  requestAnimationFrame(kare); if (kaybol) return; const ham = (simdi - son) / 1000; son = simdi; ilerlet(Math.min(.1, Math.max(0, ham))); ciz(); uyarla(ham);
}
function ilerlet(dt) {
  saat += dt; C.G.gZaman.value = saat % 3600; if (mod !== 'menu') { birik += dt; while (birik >= 1 / 90) { surus(1 / 90); birik -= 1 / 90; } YOL.trafik(dt, ben, C.kalite.trafik); for (const c of YOL.A) if (c.korna && c.d < 60) calSes('korna', .5 * (1 - c.d / 60), .95 + (c.no % 5) * .03); }
  arabaPoz(dt); trafikCiz(); if (window.INSAN) { INSAN.sifirla(); if (OYUN.kanca) OYUN.kanca(dt); INSAN.bitir(); } isiklar(); kamera(dt); if ((akT -= dt) <= 0) { akT = .25; akis(ben.x, ben.z, ben.vx, ben.vz); simgeAkis(ben.x, ben.z); } sektorAl(ben.x, ben.z);
  if (mod === 'oyun') { rotaIzle(dt); gosterge(dt); const d = DURAK[durak]; if (d && Math.hypot(d.x - ben.x, d.z - ben.z) < d.r) vardi(); } motorSes(dt); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').hidden = true;
}
function ciz() {
  const k = C.kam; k.getWorldDirection(yonV); yonV.y = 0; yonV.normalize(); const ax = k.position.x + yonV.x * 14, az = k.position.z + yonV.z * 14; if (Math.hypot(ax - agacM[0], az - agacM[1]) > 3) { agacM[0] = ax; agacM[1] = az; C.agacYakin(ax, az); C.ayrinti(k.position.x, k.position.z); } C.esyaGuncelle(ben.x, ben.z); C.balkonGolge(ben.x, ben.z);
  C.r.info.reset(); C.golgeler(_o.set(ben.x, ben.y, ben.z), yonV); C.r.render(C.sahne, k);
}
OYUN.durum = () => ({ mod, durak, sure, R, rs, oran, sektor: C.sek.size, kuyruk: hazir.length + durum.size, cizim: C.r.info.render.calls, ucgen: C.r.info.render.triangles, isci: !!isci, trafik: YOL.A.length, sokak, fps: OYUN.olcum.fps }); OYUN.koy = koy; OYUN.ilerlet = ilerlet; OYUN.ciz = ciz; OYUN.basla = basla; OYUN.git = i => { durak = i; hedefAyarla(); }; OYUN.pad = pad; OYUN.kamera = kamera; OYUN.araba = async ad => { arac.gor(false); arac = await FILO.ana(FILO.bul(ad)); arac.gor(true); arabaPoz(1); }; Object.defineProperty(OYUN, 'arac', { get: () => arac }); OYUN.dondur = v => { kaybol = v; son = performance.now(); };

/* ---------- Girdi ---------- */
const TUSLAR = /^(Arrow|Space$|Key[WASDR]$)/; const parmak = new Map(); function birak() { for (const k in tus) tus[k] = false; for (const k in pad) pad[k] = false; parmak.clear(); document.querySelectorAll('#pads .on').forEach(b => b.classList.remove('on')); }
function girdi() {
  addEventListener('keydown', e => { if (mod !== 'oyun' || !TUSLAR.test(e.code)) return; if (e.code === 'KeyR' && !e.repeat) yolaKoy(); tus[e.code] = true; e.preventDefault(); }); addEventListener('keyup', e => { tus[e.code] = false; });
  addEventListener('blur', birak); addEventListener('resize', boyut); addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (ac) { if (document.hidden) ac.suspend(); else if (mod !== 'menu') ac.resume(); } if (document.hidden) birak(); });
  // basılı parmak komşu düğmeye kayabilir: ◀ ▶ arasında ve fren–gaz arasında
  for (const [a, b] of ['LR', 'BG']) {
    const yaz = () => { for (const k of [a, b]) $(k).classList.toggle('on', pad[k] = [...parmak.values()].includes(k)); };
    const sec = e => { if (e.type === 'pointermove' && !parmak.has(e.pointerId)) return; parmak.set(e.pointerId, e.clientX > ($(a).getBoundingClientRect().right + $(b).getBoundingClientRect().left) / 2 ? b : a); yaz(); };
    for (const k of [a, b]) { $(k).addEventListener('pointerdown', sec); $(k).addEventListener('pointermove', sec); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $(k).addEventListener(t, e => { parmak.delete(e.pointerId); yaz(); }); }
  }
  const k = al(HAT), dv = k && k.durak > 0 && k.durak < DURAK.length ? k : null; $('devam').hidden = !dv; if (dv) $('devam').textContent = `Devam et: ${DURAK[dv.durak].ad} (${dv.durak + 1}/${DURAK.length})`; $('devam').onclick = () => surdur(dv);
  $('play').onclick = $('replay').onclick = $('again').onclick = () => basla(true); $('free').onclick = () => { bitti = true; basla(false); }; $('yol').onclick = e => { yolaKoy(); e.currentTarget.blur(); };
  $('mute').onclick = e => { sessiz = !sessiz; if (cikis) cikis.gain.value = sessiz ? 0 : 1; const b = e.currentTarget; b.textContent = sessiz ? 'Sesi aç' : 'Sesi kapat'; b.setAttribute('aria-pressed', sessiz); b.blur(); };
}

/* ---------- Kuruluş ---------- */
OYUN.kur = async kalite => {
  Object.assign(C.kalite, kalite); oran = Math.min(devicePixelRatio || 1, C.kalite.dpr); C.AY = C.kalite.agac;
  const J = ad => INDIR(`veri/${ad}.json`, 'json'), D = ad => INDIR(`doku/${ad}.webp`, 'blob').then(b => C.resim(ad, b));
  const [arazi, gok, yol, agac, zr, zn, ig, ia, cr, cn] = await Promise.all([...['arazi', 'gok', 'yol', 'agac'].map(J), ...['zemin_r', 'zemin_n', 'gok', 'agac', 'cephe_r', 'cephe_n'].map(D)]);
  S.araziKur(arazi); const tuval = $('c'); C.kur(tuval, gok); tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); kaybol = true; window.HATA_GOSTER('Ekran kartı belleği doldu', 'Sayfayı yeniden aç; oyun bu kez daha hafif ayarlarla başlar.'); }); boyut();
  isciKur(arazi); YOL.kur(yol); const vb = new Map(); for (const [i, j] of [[0, 0], [90, 0], [-90, 0], [0, 90], [0, -140]]) { const a = Math.floor((VITRIN.x + i - C.X0) / 512) >> 1, b = Math.floor((VITRIN.z + j - C.Z0) / 512) >> 1; vb.set(a + ',' + b, 1); } const vk = Promise.all([...vb.keys()].map(karoIndir)); const vs = simgeIndir('garassyzlyk');
  C.gokKur(ig); C.zeminMalzeme(C.diziDoku([zr], 512, 6, true), C.diziDoku([zn], 512, 6, false)); C.cizgiMalzeme(); C.cepheMalzeme(C.diziDoku([cr], 512, 8, true), C.diziDoku([cn], 512, 8, false));
  await ara(); C.agacKur(S.agCoz(agac), ia); C.ortamKur(); C.esyaKur(); await FILO.kur(); arac = await FILO.ana(FILO.bul('camry')); arac.gor(true); FILO.belgim(FILO.belgi()); alti = C.alti(60); hedefKur(); await ara();
  await vk; ben.y = 0; const sn = performance.now(); // vitrin çevresi hazır olana dek bekle
  while (performance.now() - sn < 40000) { akis(ben.x, ben.z, 0, 0); while (sektorAl(ben.x, ben.z)); let ek = 0; for (let j = 0; j < C.NZ; j++) for (let i = 0; i < C.NX; i++) if (kutuUz(i, j, ben.x, ben.z) < 130 && !C.sek.has(i + ',' + j)) ek++; if (!ek) break; await bekle(30); }
  await vs; ben.y = yerY(ben.x, ben.z); arabaPoz(1); trafikCiz(); mod = 'menu'; kamera(0); await ara(); girdi(); ilerlet(0); ciz(); son = performance.now(); requestAnimationFrame(kare); arkaplan(); FILO.arkada();
};
const bekle = t => new Promise(o => setTimeout(o, t)), ara = () => new Promise(o => requestAnimationFrame(() => setTimeout(o, 0)));
async function arkaplan() {              // uzak manzara: ilk görüntüden sonra
  const J = ad => INDIR(`veri/${ad}.json`, 'json'), D = ad => INDIR(`doku/${ad}.webp`, 'blob').then(b => C.resim(ad, b));
  await Promise.all([Promise.all([J('dag'), D('dag')]).then(([o, i]) => C.dagKur(o, i)), D('uzak').then(i => C.uzakZemin(i)), J('ufuk').then(o => C.ufukCiz(S.ufukKur(o, C.X0, C.Z0)))].map(p => p.catch(h => console.warn(h))));
}
})();
