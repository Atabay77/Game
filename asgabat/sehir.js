/* Aşgabat Sürüşü – şehir karolarını çözer ve üçgenlere çevirir.
   Hem ana sayfada hem de arka plan işçisinde (isci.js) çalışır; three.js'e ihtiyaç duymaz.
   Harita verisi: © OpenStreetMap katkıcıları (ODbL). */
(function (kok) {
'use strict';
const SEK = 512, IZ = 64;              // sektör ve arazi ızgarası (m)
const KALDIRIM = 0.13;                 // asfalt dışındaki zeminler bu kadar yüksek
let AR = null;                         // arazi: {x0,z0,nx,nz,h:Float32Array}

/* ---- veri çözme ---- */
function coz(o) {                       // {n, z: base64(raw deflate)} -> Uint8Array
  const s = atob(o.z), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return kok.KUT.inflateSync(b, { out: new Uint8Array(o.n) });
}
function Okur(b) {                      // değişken uzunluklu sayı okuyucu
  let p = 0;
  const u = () => { let r = 0, k = 1, c; do { c = b[p++]; r += (c & 127) * k; k *= 128; } while (c & 128); return r; };
  const s = () => { const n = u(); return n & 1 ? -(n + 1) / 2 : n / 2; };
  return { u, s, bayt: () => b[p++], bitti: () => p >= b.length };
}
function halka(o, q) {                  // [x0,z0,x1,z1,...]
  const n = o.u(), r = new Float64Array(n * 2); let x = 0, z = 0;
  for (let i = 0; i < n; i++) { x += o.s(); z += o.s(); r[2 * i] = x * q; r[2 * i + 1] = z * q; }
  return r;
}

/* ---- arazi yüksekliği ---- */
function araziKur(o) {
  const r = Okur(coz(o)), h = new Float32Array(o.nx * o.nz);
  for (let j = 0, k = 0; j < o.nz; j++) { let p = 0; for (let i = 0; i < o.nx; i++, k++) { p += r.s(); h[k] = p / 100; } }
  AR = { x0: o.x0, z0: o.z0, nx: o.nx, nz: o.nz, h };
  return AR;
}
function H(x, z) {
  let fx = (x - AR.x0) / IZ, fz = (z - AR.z0) / IZ;
  let i = Math.floor(fx), j = Math.floor(fz);
  i = i < 0 ? 0 : i > AR.nx - 2 ? AR.nx - 2 : i; j = j < 0 ? 0 : j > AR.nz - 2 ? AR.nz - 2 : j;
  fx -= i; fz -= j; fx = fx < 0 ? 0 : fx > 1 ? 1 : fx; fz = fz < 0 ? 0 : fz > 1 ? 1 : fz;
  const k = j * AR.nx + i, a = AR.h[k], b = AR.h[k + 1], c = AR.h[k + AR.nx], d = AR.h[k + AR.nx + 1];
  return fx >= fz ? a + (b - a) * fx + (d - b) * fz : a + (c - a) * fz + (d - c) * fx;
}
function egim(x, z, o) {                // yumuşatılmış eğim (dh/dx, dh/dz)
  o[0] = (H(x + 32, z) - H(x - 32, z)) / 64; o[1] = (H(x, z + 32) - H(x, z - 32)) / 64; return o;
}

/* ---- büyüyen tamponlar ---- */
function Tampon(T, n) {
  let a = new T(n || 4096), k = 0;
  return {
    ekle(...v) { if (k + v.length > a.length) { const y = new T(a.length * 2); y.set(a); a = y; } for (let i = 0; i < v.length; i++) a[k++] = v[i]; },
    get n() { return k; }, al() { return a.slice(0, k); }
  };
}
const karma = (a, b, c) => {            // konumdan sabit "rastgele" sayı
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 974634777) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) & 0xffffff) / 0x1000000;
};

/* ---- parçayı arazi ızgarasında böl ---- */
function bolT(ax, az, bx, bz) {         // doğru parçasının ızgara çizgilerini kestiği t değerleri
  const t = [0, 1], dx = bx - ax, dz = bz - az;
  const ekle = (p, d) => {
    if (Math.abs(d) < 1e-6) return;
    const a = Math.min(p, p + d), b = Math.max(p, p + d);
    for (let k = Math.ceil(a / IZ); k * IZ < b; k++) { const s = (k * IZ - p) / d; if (s > 1e-4 && s < 1 - 1e-4) t.push(s); }
  };
  ekle(ax, dx); ekle(az, dz); ekle(ax - az, dx - dz);
  if (t.length > 2) t.sort((a, b) => a - b);
  return t;
}

/* ---- zemin ---- */
function zemin(ox, oz, sinif) {
  const P = Tampon(Float32Array, 60000), A = Tampon(Int8Array, 80000), I = Tampon(Uint32Array, 60000);
  let nv = 0; const g = [0, 0];
  const kose = (x, z, dy, c) => {       // yerel konum -> tepe noktası
    egim(ox + x, oz + z, g); const l = 127 / Math.hypot(g[0], 1, g[1]);
    P.ekle(x, H(ox + x, oz + z) + dy, z); A.ekle(-g[0] * l, l, -g[1] * l, c); return nv++;
  };
  const dik = (x, z, dy, c, nx, ny, nz) => { P.ekle(x, H(ox + x, oz + z) + dy, z); A.ekle(nx * 126, ny * 126, nz * 126, c); return nv++; };
  const kirp = (p, a, b, c, isaret) => { // yarı düzlem: isaret*(a*x+b*z-c) >= 0
    const o = []; const n = p.length;
    for (let i = 0; i < n; i += 2) {
      const x = p[i], z = p[i + 1], X = p[(i + 2) % n], Z = p[(i + 3) % n];
      const d = isaret * (a * x + b * z - c), D = isaret * (a * X + b * Z - c);
      if (d >= 0) o.push(x, z);
      if ((d > 0 && D < 0) || (d < 0 && D > 0)) { const t = d / (d - D); o.push(x + (X - x) * t, z + (Z - z) * t); }
    }
    return o;
  };
  const hucre = v => Math.floor(v / IZ + 1e-7), hucreE = v => Math.ceil(v / IZ - 1e-7) - 1;
  for (let c = 0; c < 8; c++) {
    const dy = c === 0 ? 0 : c === 6 ? 0.02 : KALDIRIM;
    for (const pol of sinif[c]) {
      const duz = [], delik = []; let n = 0;
      pol.forEach((r, k) => { if (k) delik.push(n); for (const v of r) duz.push(v); n += r.length / 2; });
      const T = kok.KUT.earcut(duz, delik.length ? delik : null, 2), yer = new Int32Array(n).fill(-1);
      const al = k => yer[k] >= 0 ? yer[k] : (yer[k] = kose(duz[2 * k], duz[2 * k + 1], dy, c));
      for (let t = 0; t < T.length; t += 3) {
        const a = T[t], b = T[t + 1], d = T[t + 2];
        const ax = duz[2 * a], az = duz[2 * a + 1], bx = duz[2 * b], bz = duz[2 * b + 1], cx = duz[2 * d], cz = duz[2 * d + 1];
        const ters = (bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0; // yukarı bakan yüz için sıra
        const i0 = hucre(Math.min(ax, bx, cx)), i1 = Math.max(i0, hucreE(Math.max(ax, bx, cx)));
        const j0 = hucre(Math.min(az, bz, cz)), j1 = Math.max(j0, hucreE(Math.max(az, bz, cz)));
        let bol = i0 !== i1 || j0 !== j1;
        if (!bol) {
          const k = (i0 - j0) * IZ, e = 1e-3, s1 = ax - az - k, s2 = bx - bz - k, s3 = cx - cz - k;
          bol = !((s1 >= -e && s2 >= -e && s3 >= -e) || (s1 <= e && s2 <= e && s3 <= e));
        }
        if (!bol) { if (ters) I.ekle(al(a), al(d), al(b)); else I.ekle(al(a), al(b), al(d)); continue; }
        const uc = ters ? [ax, az, cx, cz, bx, bz] : [ax, az, bx, bz, cx, cz];
        for (let i = i0; i <= i1; i++) {
          const p1 = kirp(kirp(uc, 1, 0, i * IZ, 1), 1, 0, (i + 1) * IZ, -1); if (p1.length < 6) continue;
          for (let j = j0; j <= j1; j++) {
            const p2 = kirp(kirp(p1, 0, 1, j * IZ, 1), 0, 1, (j + 1) * IZ, -1); if (p2.length < 6) continue;
            for (const s of [1, -1]) {
              const q = kirp(p2, 1, -1, (i - j) * IZ, s); if (q.length < 6) continue;
              const v0 = kose(q[0], q[1], dy, c); let v1 = kose(q[2], q[3], dy, c);
              for (let m = 4; m < q.length; m += 2) { const v2 = kose(q[m], q[m + 1], dy, c); I.ekle(v0, v1, v2); v1 = v2; }
            }
          }
        }
      }
    }
  }
  const yalin = I.n;                    // bordürsüz üçgen sayısı (uzak sektörler bununla çizilir)
  /* bordür taşları: asfalt sınırı boyunca dik yüz + üst şerit */
  const kenarda = (x, z, X, Z) => (x < .05 && X < .05) || (z < .05 && Z < .05) || (x > SEK - .05 && X > SEK - .05) || (z > SEK - .05 && Z > SEK - .05);
  for (const pol of sinif[0]) for (let hk = 0; hk < pol.length; hk++) {
    const r0 = pol[hk], n = r0.length / 2; if (n < 3) continue;
    let al = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; al += r0[2 * i] * r0[2 * j + 1] - r0[2 * j] * r0[2 * i + 1]; }
    // dış halka saat yönü değilse çevir: asfalt hep solda kalsın
    const ileri = hk === 0 ? al > 0 : al < 0, r = new Float64Array(2 * n);
    for (let i = 0; i < n; i++) { const k = ileri ? i : n - 1 - i; r[2 * i] = r0[2 * k]; r[2 * i + 1] = r0[2 * k + 1]; }
    // kenar normalleri (asfalttan dışarı)
    const N = new Float64Array(2 * n);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1], l = Math.hypot(dx, dz) || 1; N[2 * i] = dz / l; N[2 * i + 1] = -dx / l; }
    const M = new Float64Array(2 * n);
    for (let i = 0; i < n; i++) {
      const h = (i + n - 1) % n; let mx = N[2 * i] + N[2 * h], mz = N[2 * i + 1] + N[2 * h + 1]; const l = Math.hypot(mx, mz);
      if (l < .3) { mx = N[2 * i]; mz = N[2 * i + 1]; } else { const k = Math.min(2, 2 / l) / l; mx *= k; mz *= k; }
      M[2 * i] = mx; M[2 * i + 1] = mz;
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[2 * i], az = r[2 * i + 1], bx = r[2 * j], bz = r[2 * j + 1];
      if (kenarda(ax, az, bx, bz)) continue;
      const nx = N[2 * i], nz = N[2 * i + 1], t = bolT(ax, az, bx, bz), W = .17, U = KALDIRIM + .012;
      for (let k = 0; k + 1 < t.length; k++) {
        const q = [t[k], t[k + 1]].map(s => {
          const x = ax + (bx - ax) * s, z = az + (bz - az) * s, mx = M[2 * i] + (M[2 * j] - M[2 * i]) * s, mz = M[2 * i + 1] + (M[2 * j + 1] - M[2 * i + 1]) * s;
          return [dik(x, z, -.02, 8, -nx, .1, -nz), dik(x + mx * .015, z + mz * .015, U - .02, 8, -nx, .1, -nz), dik(x + mx * .03, z + mz * .03, U, 8, 0, 1, 0), dik(x + mx * W, z + mz * W, U, 8, 0, 1, 0)];
        });
        const [a, b] = q;
        I.ekle(a[0], a[1], b[1], a[0], b[1], b[0], a[1], a[2], b[2], a[1], b[2], b[1], a[2], a[3], b[3], a[2], b[3], b[2]);
      }
    }
  }
  return { p: P.al(), a: A.al(), i: I.al(), yalin };
}

/* ---- asfalt maskesi (1 m) : lastik sesi, tutunma ve kaldırım yüksekliği için ---- */
function maske(asfalt) {
  const m = new Uint8Array(SEK * SEK), X = [];
  const kenar = []; for (const p of asfalt) for (const r of p) for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; if (r[i + 1] !== r[j + 1]) kenar.push(r[i], r[i + 1], r[j], r[j + 1]); }
  const kova = Array.from({ length: SEK }, () => []);
  for (let k = 0; k < kenar.length; k += 4) { const a = Math.max(0, Math.ceil(Math.min(kenar[k + 1], kenar[k + 3]) - .5)), b = Math.min(SEK - 1, Math.floor(Math.max(kenar[k + 1], kenar[k + 3]) - .5)); for (let j = a; j <= b; j++) kova[j].push(k); }
  for (let j = 0; j < SEK; j++) {
    const z = j + .5; X.length = 0;
    for (const k of kova[j]) { const z0 = kenar[k + 1], z1 = kenar[k + 3]; if ((z0 <= z) !== (z1 <= z)) X.push(kenar[k] + (kenar[k + 2] - kenar[k]) * (z - z0) / (z1 - z0)); }
    X.sort((a, b) => a - b);
    for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.max(0, Math.round(X[i])), b = Math.min(SEK, Math.round(X[i + 1])); for (let q = a; q < b; q++) m[j * SEK + q] = 1; }
  }
  return m;
}

/* ---- yol çizgileri ---- tip: 0 kesik şerit 1 kenar 2 çift sarı-beyaz 3 orta kesik 4 yaya geçidi 5 dur çizgisi */
function cizgiler(ox, oz, M, Z, D) {
  const P = Tampon(Float32Array, 20000), B = Tampon(Int8Array, 30000), S = Tampon(Float32Array, 8000), I = Tampon(Uint32Array, 20000); let nv = 0;
  const cift = (x, z, nx, nz, s, tip) => {
    const y = H(ox + x, oz + z) + .012;
    P.ekle(x, y, z, x, y, z); B.ekle(nx * 126, nz * 126, 1, tip, nx * 126, nz * 126, -1, tip); S.ekle(s, s); nv += 2; return nv - 2;
  };
  const cizgi = (r, tip, s0) => {
    const n = r.length / 2; let s = s0 || 0, on = -1;
    for (let i = 0; i < n; i++) {
      let nx = 0, nz = 0;
      if (i > 0) { const dx = r[2 * i] - r[2 * i - 2], dz = r[2 * i + 1] - r[2 * i - 1], l = Math.hypot(dx, dz) || 1; nx -= dz / l; nz += dx / l; }
      if (i < n - 1) { const dx = r[2 * i + 2] - r[2 * i], dz = r[2 * i + 3] - r[2 * i + 1], l = Math.hypot(dx, dz) || 1; nx -= dz / l; nz += dx / l; }
      const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (i > 0) {
        const ax = r[2 * i - 2], az = r[2 * i - 1], bx = r[2 * i], bz = r[2 * i + 1], L = Math.hypot(bx - ax, bz - az), t = bolT(ax, az, bx, bz);
        for (let k = 1; k < t.length; k++) {
          const u = t[k], v = u === 1 ? cift(bx, bz, nx, nz, s + L, tip) : cift(ax + (bx - ax) * u, az + (bz - az) * u, -(bz - az) / L, (bx - ax) / L, s + L * u, tip);
          I.ekle(on, v, on + 1, on + 1, v, v + 1); on = v;
        }
        s += L;
      } else on = cift(r[0], r[1], nx, nz, s, tip);
    }
  };
  for (let c = 0; c < 4; c++) for (const r of M[c]) cizgi(r, c, 0);
  for (const [x, z, a, w] of Z) { const dx = -Math.sin(a), dz = Math.cos(a), h = w / 2 - .25; cizgi([x - dx * h, z - dz * h, x + dx * h, z + dz * h], 4, 0); }
  for (const [x, z, a, w, yon] of D) {
    const dx = -Math.sin(a), dz = Math.cos(a), h = w / 2 - .3, lo = yon < 0 ? .2 : -h, hi = yon > 0 ? -.2 : h;
    cizgi([x + dx * lo, z + dz * lo, x + dx * hi, z + dz * hi], 5, 0);
  }
  return { p: P.al(), b: B.al(), s: S.al(), i: I.al() };
}

/* ---- binalar ---- doku katmanı: 0..8 cephe, 9 çit bitkisi, 10 sac çatı, 11 parmaklık, 12 çıplak beton çatı */
const STIL = [
  { k: 0, F: 3.2, B: 3.6, G: 4.4, g0: 0 }, { k: 1, F: 3.2, B: 3.6, G: 4.4, g0: 0 }, { k: 2, F: 3.9, B: 3.6, G: 4.6, g0: 4.4 },
  { k: 3, F: 2.9, B: 3.0, G: 3.0, g0: 9.0 }, { k: 4, F: 3.1, B: 3.6, G: 0 }, { k: 5, F: 3.6, B: 3.6, G: 0 },
  { k: 6, F: 3.9, B: 3.6, G: 0 }, { k: 7, F: 3.6, B: 3.6, G: 0 }, { k: 7, F: 3.6, B: 3.6, G: 0 }];
const PANEL = [[255, 250, 240], [250, 240, 222], [238, 240, 240], [255, 244, 214], [250, 228, 214], [228, 236, 232]];
const EV = [[255, 252, 246], [250, 238, 218], [244, 230, 204], [226, 236, 240], [232, 238, 222], [246, 224, 206], [236, 226, 214]];
const CATI = [[118, 128, 138], [140, 60, 48], [70, 104, 84], [64, 92, 126], [156, 150, 142], [112, 84, 66], [150, 146, 140]];
function binalar(ox, oz, L, CP, kaba) {
  const P = Tampon(Float32Array, 60000), U = Tampon(Float32Array, 40000), A = Tampon(Int8Array, 80000), C = Tampon(Uint8Array, 80000), I = Tampon(Uint32Array, 60000); let nv = 0;
  const kose = (x, y, z, u, v, nx, ny, nz, kat, r, g, b, ao) => { P.ekle(x, y, z); U.ekle(u, v); A.ekle(nx * 126, ny * 126, nz * 126, kat); C.ekle(r, g, b, ao); return nv++; };
  const kare = (a, b, c, d) => I.ekle(a, b, c, a, c, d);
  const kutu = (x0, x1, y0, y1, z0, z1, kat, t, ao) => { // eksenlere paralel kutu
    const f = (p, n) => { const v = p.map(q => kose(q[0], q[1], q[2], (q[0] + q[2]) / 14.4, q[1] / 14.4, n[0], n[1], n[2], kat, t[0], t[1], t[2], q[1] === y0 ? ao : 255)); kare(v[0], v[1], v[2], v[3]); };
    f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]); f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1]);
    f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]); f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
    f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]);
  };
  const cati = (hal, y, kat, t, alt) => { // alt: aşağı bakan tavan
    const duz = [], del = []; let n = 0; hal.forEach((r, k) => { if (k) del.push(n); for (const v of r) duz.push(v); n += r.length / 2; });
    const T = kok.KUT.earcut(duz, del.length ? del : null, 2), b = nv;
    for (let i = 0; i < n; i++) kose(duz[2 * i], y, duz[2 * i + 1], duz[2 * i] / 14.4, duz[2 * i + 1] / 14.4, 0, alt ? -1 : 1, 0, kat, t[0], t[1], t[2], alt ? 170 : 235);
    for (let i = 0; i < T.length; i += 3) { const p = T[i], q = T[i + 1], r = T[i + 2], s = (duz[2 * q] - duz[2 * p]) * (duz[2 * r + 1] - duz[2 * p + 1]) - (duz[2 * q + 1] - duz[2 * p + 1]) * (duz[2 * r] - duz[2 * p]); if (s > 0 === !alt) I.ekle(b + p, b + r, b + q); else I.ekle(b + p, b + q, b + r); }
  };
  const dikdortgen = r => {             // en küçük alanlı çevreleyen dikdörtgen
    let en = null; const n = r.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1], l = Math.hypot(dx, dz); if (l < 1.5) continue;
      const ux = dx / l, uz = dz / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (let k = 0; k < n; k++) { const a = r[2 * k] * ux + r[2 * k + 1] * uz, b = -r[2 * k] * uz + r[2 * k + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
      const al = (a1 - a0) * (b1 - b0); if (!en || al < en.al) en = { al, ux, uz, a0, a1, b0, b1 };
    }
    return en;
  };
  const alan = r => { let s = 0; for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; s += r[i] * r[j + 1] - r[j] * r[i + 1]; } return s / 2; };
  const egik = (R, y, yuk, t, sacak) => { // kırma çatı / piramit
    let { ux, uz, a0, a1, b0, b1 } = R; a0 -= sacak; a1 += sacak; b0 -= sacak; b1 += sacak;
    if (a1 - a0 < b1 - b0) { [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; [ux, uz] = [-uz, ux]; }
    const w = (b1 - b0) / 2, bm = (b0 + b1) / 2, s0 = Math.min(a0 + w, (a0 + a1) / 2), s1 = Math.max(a1 - w, (a0 + a1) / 2);
    const W = (a, b, Y) => [a * ux - b * uz, Y, a * uz + b * ux];
    const A0 = W(a0, b0, y), A1 = W(a1, b0, y), A2 = W(a1, b1, y), A3 = W(a0, b1, y), R0 = W(s0, bm, y + yuk), R1 = W(s1, bm, y + yuk);
    const yuz = (...q) => {
      const e1 = q[1].map((v, i) => v - q[0][i]), e2 = q[2].map((v, i) => v - q[0][i]); let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const l = Math.hypot(...n) || 1; n = n.map(v => v / l); if (n[1] < 0) { q.reverse(); n = n.map(v => -v); }
      const hx = n[0], hz = n[2], hl = Math.hypot(hx, hz) || 1, tx = hz / hl, tz = -hx / hl; // yatay yön
      const v = q.map(p => kose(p[0], p[1], p[2], (p[0] * tx + p[2] * tz), (p[1] - y) * 1.4, n[0], n[1], n[2], 10, t[0], t[1], t[2], 255));
      for (let i = 2; i < v.length; i++) I.ekle(v[0], v[i - 1], v[i]);
    };
    yuz(A0, A1, R1, R0); yuz(A2, A3, R0, R1); yuz(A1, A2, R1); yuz(A3, A0, R0);
    // saçak alnı
    const S = [A0, A1, A2, A3]; for (let i = 0; i < 4; i++) { const p = S[i], q = S[(i + 1) % 4], dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1; let nx = dz / l, nz = -dx / l; if ((p[0] + q[0] - A0[0] - A2[0]) * nx + (p[2] + q[2] - A0[2] - A2[2]) * nz < 0) { nx = -nx; nz = -nz; } const v = [[p, -.18], [q, -.18], [q, 0], [p, 0]].map(([c, h]) => kose(c[0], c[1] + h, c[2], 0, 0, nx, 0, nz, 10, t[0] * .7, t[1] * .7, t[2] * .7, 255)); I.ekle(v[0], v[1], v[2], v[0], v[2], v[3], v[0], v[2], v[1], v[0], v[3], v[2]); }
  };
  const kubbe = (cx, cz, y, r, t) => {
    const n = 14, m = 6; let on = [];
    for (let j = 0; j <= m; j++) { const f = j / m * Math.PI / 2, y1 = Math.sin(f) * 1.05, r1 = Math.cos(f), s = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.28318; s.push(kose(cx + Math.cos(a) * r * r1, y + y1 * r, cz + Math.sin(a) * r * r1, 0, 0, Math.cos(a) * r1, y1, Math.sin(a) * r1, 13, t[0], t[1], t[2], 255)); } if (j) for (let i = 0; i < n; i++) kare(on[i], s[i], s[i + 1], on[i + 1]); on = s; }
  };
  for (const b of L) {
    const st = STIL[b.s], hal = b.r.map(r => { const n = r.length / 2, o = new Float64Array(2 * n); for (let i = 0; i < n; i++) { o[2 * i] = r[2 * (n - 1 - i)]; o[2 * i + 1] = r[2 * (n - 1 - i) + 1]; } return o; });
    const ev = b.s === 4, rk = b.c / 256, dis = hal[0], taban = b.taban, al = Math.abs(alan(dis));
    let t = b.s === 3 ? PANEL[b.c % 6] : ev ? EV[b.c % 7] : [250 + (b.c & 3), 248 + (b.c >> 2 & 3), 240 + (b.c >> 4 & 7)];
    let alt = 1e9; for (let i = 0; i < dis.length; i += 2) alt = Math.min(alt, H(ox + dis[i], oz + dis[i + 1])); alt -= .4;
    if (b.h0 < 2.5 && b.k < 2 && b.s !== 7) for (const r of hal) for (let i = 0, n = r.length; i < n; i += 2) CP.push(r[i], r[i + 1], r[(i + 2) % n], r[(i + 3) % n], 1);
    if (b.s === 7) {                    // sundurma: ince tabla + ayaklar
      const y1 = taban + b.h1; cati(hal, y1, 7, t);
      for (const r of hal) for (let i = 0, n = r.length; i < n; i += 2) { const x = r[i], z = r[i + 1], X = r[(i + 2) % n], Z = r[(i + 3) % n], l = Math.hypot(X - x, Z - z) || 1, nx = -(Z - z) / l, nz = (X - x) / l; kare(kose(x, y1 - .3, z, 0, 0, nx, 0, nz, 7, 225, 225, 222, 220), kose(X, y1 - .3, Z, l / 14.4, 0, nx, 0, nz, 7, 225, 225, 222, 220), kose(X, y1, Z, l / 14.4, .02, nx, 0, nz, 7, 235, 235, 232, 255), kose(x, y1, z, 0, .02, nx, 0, nz, 7, 235, 235, 232, 255)); }
      const R = dikdortgen(dis); if (R) for (const [p, q] of [[.06, .1], [.94, .1], [.94, .9], [.06, .9]]) { const a = R.a0 + (R.a1 - R.a0) * p, c = R.b0 + (R.b1 - R.b0) * q, x = a * R.ux - c * R.uz, z = a * R.uz + c * R.ux; kutu(x - .11, x + .11, alt, y1 - .1, z - .11, z + .11, 7, [220, 220, 218], 200); }
      continue;
    }
    /* düşey dilimler: [y0,y1,katman,v0,v1,ao0,ao1] */
    const D = []; const y0 = taban + b.h0, y1 = taban + b.h1; let y = y0, uste = y1;
    const parca = b.k === 1 && b.h0 > 1;
    if (parca && b.h0 > 3 && !kaba) cati(hal, y0, 7, t, true);
    if (!parca && b.k < 2) D.push([alt, y0, 7, 0, (y0 - alt) / 14.4, 150, 175, 1]);
    const zem = st.G && b.h0 < 1 && b.k < 2 && b.h1 > st.G + 2;
    if (zem) { D.push([y, y + st.G, 8, st.g0 / 14.4, (st.g0 + st.G) / 14.4, 185, 255]); y += st.G; }
    const korn = b.s !== 3 && !ev && b.h1 - b.h0 > 6 ? 1.2 : 0, ust = b.k === 1 && b.h1 - b.h0 < 3 ? 0 : ev ? 0 : b.s === 3 ? .7 : b.h1 > 8 ? 1.1 : .5;
    const kat = Math.max(1, Math.round((y1 - y - korn) / st.F)), f0 = ev ? (b.c & 1 ? 1 : 3) : b.c & 3;
    const yb = zem ? y + kat * st.F : y1 - korn;
    if (b.k === 2) D.push([y, y1, 7, 0, (y1 - y) / 14.4, 235, 255]); else D.push([y, yb, st.k, f0 / 4, (f0 + kat) / 4, zem ? 255 : 190, 255]);
    y = yb; if (korn) { D.push([y, y + korn, 8, 12 / 14.4, 13.2 / 14.4, 255, 255]); y += korn; }
    if (kaba) { D.length = 0; D.push([y0, uste = y1, b.k === 2 ? 7 : st.k, 0, b.k === 2 ? (y1 - y0) / 14.4 : Math.max(1, Math.round((y1 - y0) / st.F)) / 4, 215, 255]); }
    else { uste = y; if (ust) D.push([y, y + ust, b.s === 3 ? 7 : 8, b.s === 3 ? 0 : 13.2 / 14.4, b.s === 3 ? .05 : 1, 255, 255]); }
    for (const r of hal) {
      const n = r.length / 2, E = [];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1], l = Math.hypot(dx, dz); if (l > .02) E.push({ x: r[2 * i], z: r[2 * i + 1], X: r[2 * j], Z: r[2 * j + 1], l, dx: dx / l, dz: dz / l }); }
      const m = E.length; if (m < 3) continue;
      // az dönen kenarları tek duvar say
      const kir = i => { const a = E[(i + m - 1) % m], c = E[i]; return a.dx * c.dx + a.dz * c.dz < .905; };
      let bas = 0; for (let i = 0; i < m; i++) if (kir(i)) { bas = i; break; }
      for (let i = 0; i < m;) {
        const Z = [E[(bas + i) % m]]; let top = Z[0].l; i++;
        while (i < m && !kir((bas + i) % m)) { const e = E[(bas + i) % m]; Z.push(e); top += e.l; i++; }
        const ince = top < st.B * .78, nb = Math.max(1, Math.round(top / st.B)), off = nb >= 4 ? 0 : (4 - nb) >> 1, uo = (off + (nb % 4 === 0 ? 0 : (b.c >> 3) & 1 ? 0 : 4 - (nb % 4) >> 1)) / 4;
        let s = 0;
        Z.forEach((e, zi) => {
          const nx = -e.dz, nz = e.dx, u0 = uo + s / top * nb / 4, u1 = uo + (s + e.l) / top * nb / 4, on = Z[zi - 1], so = Z[zi + 1]; s += e.l;
          const yn = (o) => { if (!o) return [nx, nz]; const ax = nx - o.dz, az = nz + o.dx, l = Math.hypot(ax, az) || 1; return [ax / l, az / l]; }, na = yn(on), nc = yn(so);
          for (const d of D) {
            const duz = d[7] || (ince && d[2] !== 8) || (ince && d[2] === 8 && d[3] < .8), kt = duz ? 7 : d[2], a = duz ? (s - e.l) / 14.4 : u0, c = duz ? s / 14.4 : u1, v0 = duz ? d[0] / 14.4 : d[3], v1 = duz ? d[1] / 14.4 : d[4];
            const T = duz && (b.s === 3 || ev) ? (d[7] ? [170, 165, 158] : t.map(q => q * .93)) : d[7] ? [196, 194, 190] : t;
            kare(kose(e.x, d[0], e.z, a, v0, na[0], 0, na[1], kt, T[0], T[1], T[2], d[5]), kose(e.X, d[0], e.Z, c, v0, nc[0], 0, nc[1], kt, T[0], T[1], T[2], d[5]), kose(e.X, d[1], e.Z, c, v1, nc[0], 0, nc[1], kt, T[0], T[1], T[2], d[6]), kose(e.x, d[1], e.z, a, v1, na[0], 0, na[1], kt, T[0], T[1], T[2], d[6]));
          }
        });
      }
    }
    const R = dikdortgen(dis), dolu = R ? al / R.al : 0, enk = R ? Math.min(R.a1 - R.a0, R.b1 - R.b0) : 0;
    if (ev && dolu > .8 && enk > 3 && enk < 17) egik(R, uste, enk * .24, CATI[(b.c * 7 >> 3) % 7], .45);
    else if (b.k === 2 && R && dolu > .75 && b.h1 - b.h0 < 3.5 && enk > 5 && enk < 24 && rk < .7) {
      cati(hal, uste, 12, [205, 203, 198]);
      if (rk < .38) egik(R, uste, enk * .42, rk < .2 ? CATI[1] : CATI[3], .5);
      else { const a = (R.a0 + R.a1) / 2, c = (R.b0 + R.b1) / 2, x = a * R.ux - c * R.uz, z = a * R.uz + c * R.ux; kubbe(x, z, uste, enk * .42, rk < .55 ? [70, 120, 190] : [216, 176, 92]); }
    } else cati(hal, uste + (ev ? 0 : .02), ev ? 10 : 12, ev ? CATI[(b.c * 7 >> 3) % 7] : b.s === 3 || b.s === 5 ? [150, 146, 140] : [205, 203, 198]);
    if (kaba) kaba(b, nv);
  }
  return { P, U, A, C, I, kose, kare, son: () => ({ p: P.al(), u: U.al(), a: A.al(), c: C.al(), i: I.al() }) };
}
/* duvar, parmaklık, çit */
function citler(ox, oz, L, bina, parmak, CP) {
  for (const [tip, r] of L) {
    const m = tip === 0 ? parmak : bina;
    const h = tip === 0 ? 1.7 : tip === 1 ? 2.3 : 1.15, k = tip === 2 ? .45 : tip === 1 ? .14 : 0, kat = tip === 0 ? 11 : tip === 1 ? 7 : 9, t = tip === 2 ? [255, 255, 255] : tip === 1 ? [236, 230, 216] : [245, 245, 245];
    let s = 0;
    for (let i = 0; i + 3 < r.length; i += 2) {
      const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue;
      const nx = -(bz - az) / l, nz = (bx - ax) / l, T = bolT(ax, az, bx, bz); CP.push(ax, az, bx, bz, 0);
      for (let q = 0; q + 1 < T.length; q++) {
        const p = [T[q], T[q + 1]].map(f => { const x = ax + (bx - ax) * f, z = az + (bz - az) * f; return [x, H(ox + x, oz + z) + .1, z, s + l * f]; }), [a, b] = p;
        const b0 = tip === 0 ? 1 : 1 / (tip === 2 ? 2 : 14.4);
        for (const y of k ? [1, -1] : [1]) {
          const v = (c, u) => m.kose(c[0] + nx * k * y, c[1] + u, c[2] + nz * k * y, c[3] * b0 * (k ? y : 1), u * b0, nx * y, 0, nz * y, kat, t[0], t[1], t[2], u ? 255 : 150);
          if (y > 0) m.kare(v(a, 0), v(b, 0), v(b, h), v(a, h)); else m.kare(v(b, 0), v(a, 0), v(a, h), v(b, h));
        }
        if (!k) { const v = (c, u) => m.kose(c[0], c[1] + u, c[2], -c[3], u, -nx, 0, -nz, kat, t[0], t[1], t[2], u ? 255 : 150); m.kare(v(b, 0), v(a, 0), v(a, h), v(b, h)); }
        else { const v = (c, y) => m.kose(c[0] + nx * k * y, c[1] + h, c[2] + nz * k * y, c[3] * b0, y * k * b0, 0, 1, 0, kat, t[0], t[1], t[2], 255); m.kare(v(a, 1), v(b, 1), v(b, -1), v(a, -1)); }
      }
      s += l;
    }
  }
}

/* ---- bir karo dosyasını sektörlere ayır ---- */
function karoCoz(o, bx, bz, NX, NZ) {
  const r = Okur(coz(o)), S = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const ix = bx * 2 + i, iz = bz * 2 + j; if (ix >= NX || iz >= NZ) continue;
    const s = { ix, iz, z: [], m: [], b: [] };
    for (let c = 0; c < 8; c++) { const n = r.u(), l = []; for (let k = 0; k < n; k++) { const h = r.u(), p = []; for (let q = 0; q < h; q++) p.push(halka(r, .1)); l.push(p); } s.z.push(l); }
    for (let c = 0; c < 4; c++) { const n = r.u(), l = []; for (let k = 0; k < n; k++) l.push(halka(r, .05)); s.m.push(l); }
    const TAU = Math.PI * 2;
    s.y = Array.from({ length: r.u() }, () => [r.s() / 10, r.s() / 10, r.u() / 1000 * TAU, r.u() / 10]);
    s.d = Array.from({ length: r.u() }, () => [r.s() / 10, r.s() / 10, r.u() / 1000 * TAU, r.u() / 10, r.u() - 1]);
    for (let n = r.u(); n > 0; n--) { const h = r.u(); if (!h) continue; const b = { s: r.u(), k: r.u(), h0: r.u() / 10, h1: r.u() / 10, c: r.u(), taban: r.s() / 10, r: [] }; for (let q = 0; q < h; q++) b.r.push(halka(r, .1)); s.b.push(b); }
    s.a = []; for (let t = 0; t < 5; t++) { const n = r.u(), v = new Float32Array(2 * n); let x = 0, z = 0; for (let k = 0; k < n; k++) { x += r.s(); z += r.s(); v[2 * k] = x / 8; v[2 * k + 1] = z / 8; } s.a.push(v); }
    s.o = new Uint8Array(4096); for (let k = 0; k < 1024; k++) { const b = r.bayt(); for (let q = 0; q < 4; q++) s.o[4 * k + q] = b >> 2 * q & 3; }
    s.l = Array.from({ length: r.u() }, () => [r.s() / 10, r.s() / 10, r.u(), r.u() / 64 * TAU]);
    s.c = Array.from({ length: r.u() }, () => [r.u(), halka(r, .1)]);
    s.n = Array.from({ length: r.u() }, () => { const t = r.u(), x = r.s() / 10, z = r.s() / 10, v = r.u(); return [t, x, z, t === 0 ? v / 10 : v / 1000 * TAU]; });
    S.push(s);
  }
  return S;
}

/* ---- sektörü çizime hazırla ---- */
function sektorKur(s, X0, Z0) {
  const ox = X0 + s.ix * SEK, oz = Z0 + s.iz * SEK, cp = [], o = { ix: s.ix, iz: s.iz, ox, oz };
  o.zemin = zemin(ox, oz, s.z); o.maske = maske(s.z[0]); o.cizgi = cizgiler(ox, oz, s.m, s.y, s.d);
  const m = binalar(ox, oz, s.b, cp); const pm = binalar(ox, oz, [], cp); citler(ox, oz, s.c, m, pm, cp); o.bina = m.son(); o.parmak = pm.son(); 
  for (const p of s.z[6]) for (const r of p) for (let i = 0, n = r.length; i < n; i += 2) { const x = r[i], z = r[i + 1], X = r[(i + 2) % n], Z = r[(i + 3) % n]; if (Math.min(x, X) > .1 && Math.min(z, Z) > .1 && Math.max(x, X) < SEK - .1 && Math.max(z, Z) < SEK - .1) cp.push(x, z, X, Z, 0); } // havuz kenarı
  o.duvar = new Float32Array(cp);      // çarpışma parçaları: x0,z0,x1,z1,yüksek mi
  // ağaçlar: x,y,z,ölçek+tür*10
  const A = [];
  s.a.forEach((v, t) => { for (let k = 0; k < v.length; k += 2) { const x = v[k], z = v[k + 1], q = karma(x * 8, z * 8, 7); A.push(x, H(ox + x, oz + z) + .08, z, t * 10 + .75 + q * .55); } });
  for (let k = 0; k < 4096; k++) for (let q = 0; q < s.o[k]; q++) { // orman ızgarası
    const cx = s.ix * 64 + (k & 63), cz = s.iz * 64 + (k >> 6), r1 = karma(cx, cz, 11 + q), r2 = karma(cx, cz, 23 + q), r3 = karma(cx, cz, 37 + q);
    const x = (k & 63) * 8 + (s.o[k] > 1 ? q * 4 + r1 * 3.6 : .6 + r1 * 6.8), z = (k >> 6) * 8 + .6 + r2 * 6.8;
    A.push(x, H(ox + x, oz + z) + .08, z, (r3 < .74 ? 2 : r3 < .93 ? 3 : 0) * 10 + .7 + r1 * .5);
  }
  o.agac = new Float32Array(A);
  o.lamba = new Float32Array(s.l.flatMap(([x, z, t, a]) => [ox + x, H(ox + x, oz + z) + .1, oz + z, a, t]));
  o.nokta = new Float32Array(s.n.flatMap(([t, x, z, v]) => [ox + x, H(ox + x, oz + z) + .1, oz + z, v, t]));
  return o;
}
function aktar(o) { return [o.zemin.p, o.zemin.a, o.zemin.i, o.maske, o.cizgi.p, o.cizgi.b, o.cizgi.s, o.cizgi.i, o.bina.p, o.bina.u, o.bina.a, o.bina.c, o.bina.i, o.parmak.p, o.parmak.u, o.parmak.a, o.parmak.c, o.parmak.i, o.duvar, o.agac, o.lamba, o.nokta].map(a => a.buffer); }

/* ---- ufuk: yüksek binaların kaba hâli (yüklenmemiş bölgeler için) ---- */
function ufukKur(o, X0, Z0) {
  const r = Okur(coz(o)), n = r.u(), S = Tampon(Uint8Array, 60000); 
  const L = []; for (let i = 0; i < n; i++) { const ix = r.u(), iz = r.u(), b = { s: r.u(), k: r.u(), h0: r.u() / 10, h1: r.u() / 10, c: r.u(), taban: r.s() / 10 }, q = r.u(), h = new Float64Array(2 * q); let x = 0, z = 0; for (let j = 0; j < q; j++) { x += r.s(); z += r.s(); h[2 * j] = x / 5; h[2 * j + 1] = z / 5; } b.r = [h]; b.ix = ix; b.iz = iz; L.push(b); }
  const g = binalar(X0, Z0, L, [], (b, nv) => { while (S.n < nv * 2) S.ekle(b.ix, b.iz); });
  const q = g.son(); q.s = S.al(); return q;
}

/* ---- nicemlenmiş model dosyası (araba, ağaç, simge yapı) ---- */
function agCoz(o) {
  const b = coz(o); let q = 0;
  const duzlem = (n, k, bayt) => {        // fark + zigzag + bayt düzlemi
    const m = n * k, a = new Int32Array(m);
    for (let c = 0, i = 0; c < k; c++) { let on = 0; for (let j = 0; j < n; j++, i++) { let z = 0; for (let h = bayt - 1; h >= 0; h--) z = z * 256 + b[q + h * m + i]; on += z & 1 ? -(z + 1) / 2 : z / 2; a[j * k + c] = on; } }
    q += m * bayt; return a;
  };
  return o.p.map(p => {
    const V = duzlem(p.n, 3, 3), v = new Float32Array(p.n * 3); for (let i = 0; i < v.length; i++) { const c = i % 3; v[i] = p.mn[c] + V[i] / 65535 * (p.mx[c] - p.mn[c]); }
    const s = { ad: p.ad, v, n: Int8Array.from(duzlem(p.n, 3, 2)) };
    if (p.uv) { const U = duzlem(p.n, 2, 3); s.uv = new Float32Array(p.n * 2); for (let i = 0; i < U.length; i++) { const c = i & 1; s.uv[i] = p.uv[c] + U[i] / 65535 * (p.uv[2 + c] - p.uv[c]); } }
    if (p.c) s.c = Uint8Array.from(duzlem(p.n, 4, 2));
    const I = duzlem(p.m, 1, 3); s.i = p.n > 65535 ? Uint32Array.from(I) : Uint16Array.from(I); return s;
  });
}

/* ---- yol ağı ---- */
function agKur(o) {
  const r = Okur(coz(o)), n = r.u(), D = new Float32Array(2 * n); let x = 0, z = 0;
  for (let i = 0; i < n; i++) { x += r.s(); z += r.s(); D[2 * i] = x / 10; D[2 * i + 1] = z / 10; }
  const E = [], K = Array.from({ length: n }, () => []); let a = 0;
  for (let m = r.u(), i = 0; i < m; i++) {
    a += r.s(); const b = a + r.s(), rk = r.u(), serit = r.u(), w = r.u() / 10, f = r.u(), ad = r.u(), p = [D[2 * a], D[2 * a + 1]]; let q = r.u(), X = Math.round(D[2 * a] * 10), Z = Math.round(D[2 * a + 1] * 10);
    while (q-- > 0) { X += r.s(); Z += r.s(); p.push(X / 10, Z / 10); } p.push(D[2 * b], D[2 * b + 1]);
    let L = 0; const s = [0]; for (let k = 2; k < p.length; k += 2) s.push(L += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]));
    E.push({ i, a, b, rk, serit, w, tek: !!(f & 1), bag: !!(f & 2), gobek: !!(f & 4), ad: o.ad[ad], p, s, L }); K[a].push(i); K[b].push(i);
  }
  const isik = new Map(); let ke = 0; // kenar*2+uç -> {of: dur çizgisinin uca uzaklığı, faz, k: kavşak}
  for (let q = r.u(); q > 0; q--) { ke += r.u(); const uc = r.u(), of = r.u() / 10, faz = r.u(), k = r.u(); isik.set(ke * 2 + uc, { e: ke, uc, of, faz, k }); }
  return { D, E, K, n, isik };
}
kok.SEHIR = { SEK, IZ, KALDIRIM, coz, Okur, araziKur, H, egim, karoCoz, sektorKur, aktar, agKur, ufukKur, agCoz, karma, get AR() { return AR; } };
})(typeof self !== 'undefined' ? self : globalThis);
