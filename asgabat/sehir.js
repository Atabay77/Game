/* Aşgabat sürüjisi – şehir karolarını çözer ve üçgenlere çevirir.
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
/* köprü ve alt geçit yol yüzeyinin yüksekliği: (x, z) yerel -> y ya da NaN */
function katYuz(kat) {
  const v = kat.v, t = kat.t[0], B = new Map();
  for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [3 * t[i], 3 * t[i + 1], 3 * t[i + 2]]; for (let X = Math.floor(Math.min(v[a], v[b], v[c]) / 8); X <= Math.max(v[a], v[b], v[c]) / 8; X++) for (let Z = Math.floor(Math.min(v[a + 2], v[b + 2], v[c + 2]) / 8); Z <= Math.max(v[a + 2], v[b + 2], v[c + 2]) / 8; Z++) { const k = X * 1024 + Z; if (B.has(k)) B.get(k).push(i); else B.set(k, [i]); } }
  return (x, z, h) => { let y = NaN; for (const i of B.get(Math.floor(x / 8) * 1024 + Math.floor(z / 8)) || []) { const a = 3 * t[i], b = 3 * t[i + 1], c = 3 * t[i + 2], D = (v[b] - v[a]) * (v[c + 2] - v[a + 2]) - (v[c] - v[a]) * (v[b + 2] - v[a + 2]); if (Math.abs(D) < 1e-6) continue; const p = ((x - v[a]) * (v[c + 2] - v[a + 2]) - (v[c] - v[a]) * (z - v[a + 2])) / D, q = ((v[b] - v[a]) * (z - v[a + 2]) - (x - v[a]) * (v[b + 2] - v[a + 2])) / D; if (p < -.01 || q < -.01 || p + q > 1.01) continue; const Y = v[a + 1] + (v[b + 1] - v[a + 1]) * p + (v[c + 1] - v[a + 1]) * q; if (!(Math.abs(y - h) < Math.abs(Y - h))) y = Y; } return y; };
}
function zemin(ox, oz, sinif, kat) {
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
  for (let c = 0; c < 11; c++) {
    const dy = c === 0 || c > 8 ? 0 : c === 6 ? 0.02 : KALDIRIM, kd = c > 7 ? c + 1 : c; // 9: çiçek tarhı (8 bordür), 10 beton yol, 11 yeşil gölgelik altı
    for (const pol of sinif[c]) {
      const duz = [], delik = []; let n = 0;
      pol.forEach((r, k) => { if (k) delik.push(n); for (const v of r) duz.push(v); n += r.length / 2; });
      const T = kok.KUT.earcut(duz, delik.length ? delik : null, 2), yer = new Int32Array(n).fill(-1);
      const al = k => yer[k] >= 0 ? yer[k] : (yer[k] = kose(duz[2 * k], duz[2 * k + 1], dy, kd));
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
              const v0 = kose(q[0], q[1], dy, kd); let v1 = kose(q[2], q[3], dy, kd);
              for (let m = 4; m < q.length; m += 2) { const v2 = kose(q[m], q[m + 1], dy, kd); I.ekle(v0, v1, v2); v1 = v2; }
            }
          }
        }
      }
    }
  }
  /* komşu yüzeylerin arasında yuvarlamadan kalan birkaç santimlik yarıklardan gök görünmesin: 35 cm aşağıda kaba toprak (çukurların üstü boş) */
  {
    const D = [], R = kat ? kat.delik : []; for (const pol of R) for (const r of pol) for (let i = 0, n = r.length; i < n; i += 2) { const X = r[(i + 2) % n] - r[i], Z = r[(i + 3) % n] - r[i + 1], m = Math.ceil(Math.hypot(X, Z) / 2); for (let k = 0; k < m; k++) D.push(r[i] + X * k / m, r[i + 1] + Z * k / m); }
    const icte = (x, z) => R.some(pol => { let c = false; for (const r of pol) for (let i = 0, n = r.length; i < n; i += 2) { const a = r[i + 1], b = r[(i + 3) % n]; if (a > z !== b > z && x < r[i] + (r[(i + 2) % n] - r[i]) * (z - a) / (b - a)) c = !c; } return c; });
    const alt = (x, z, s) => {
      let d = false; for (let i = 0; i < D.length && !d; i += 2) d = D[i] > x - 1.3 && D[i] < x + s + 1.3 && D[i + 1] > z - 1.3 && D[i + 1] < z + s + 1.3;
      if (d) { if (s > 4) for (const a of [0, s / 2]) for (const b of [0, s / 2]) alt(x + a, z + b, s / 2); return; } if (icte(x + s / 2, z + s / 2)) return;
      const a = kose(x, z, -.35, 3), b = kose(x + s, z, -.35, 3), c = kose(x + s, z + s, -.35, 3), e = kose(x, z + s, -.35, 3); I.ekle(a, c, b); I.ekle(a, e, c);
    };
    for (let i = 0; i < SEK; i += IZ) for (let j = 0; j < SEK; j += IZ) alt(i, j, IZ);
  }
  if (kat) for (const c of [0, 1]) {    // köprü ve alt geçit üst yüzeyleri (mutlak yükseklik)
    const v = kat.v, t = kat.t[c], N = new Float32Array(v.length), yer = new Int32Array(v.length / 3).fill(-1);
    for (let i = 0; i < t.length; i += 3) { const a = 3 * t[i], b = 3 * t[i + 1], d = 3 * t[i + 2], ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[d] - v[a], wy = v[d + 1] - v[a + 1], wz = v[d + 2] - v[a + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const q of [a, b, d]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } }
    const al = k => { if (yer[k] < 0) { const q = 3 * k, l = 127 / (Math.hypot(N[q], N[q + 1], N[q + 2]) || 1); P.ekle(v[q], v[q + 1], v[q + 2]); A.ekle(N[q] * l, N[q + 1] * l, N[q + 2] * l, c === 1 ? 5 : 0); yer[k] = nv++; } return yer[k]; };
    for (let i = 0; i < t.length; i += 3) I.ekle(al(t[i]), al(t[i + 1]), al(t[i + 2]));
    if (c === 1) {                      // çukurdaki orta şeridin dik kenarı (yol ile arası açık kalmasın)
      const E = new Map(), an = k => Math.round(v[3 * k] * 10) + ',' + Math.round(v[3 * k + 2] * 10), kn = (a, b, c) => { const p = an(a), q = an(b); if (p === q) return; const k = p < q ? p + ';' + q : q + ';' + p; if (E.has(k)) E.set(k, 0); else E.set(k, [a, b, c]); }; for (let i = 0; i < t.length; i += 3) { kn(t[i], t[i + 1], t[i + 2]); kn(t[i + 1], t[i + 2], t[i]); kn(t[i + 2], t[i], t[i + 1]); }
      for (const e of E.values()) if (e) { const [a, b, d] = e.map(k => 3 * k); let nx = v[b + 2] - v[a + 2], nz = v[a] - v[b]; const l = Math.hypot(nx, nz) || 1, s = (v[d] - v[a]) * nx + (v[d + 2] - v[a + 2]) * nz > 0 ? -1 : 1; nx *= s / l; nz *= s / l; const w = [a, b].map(k => [v[k + 1], v[k + 1] - .4].map(y => { P.ekle(v[k], y, v[k + 2]); A.ekle(nx * 126, 12, nz * 126, 8); return nv++; })); if (s < 0) I.ekle(w[0][0], w[0][1], w[1][1], w[0][0], w[1][1], w[1][0]); else I.ekle(w[0][0], w[1][1], w[0][1], w[0][0], w[1][0], w[1][1]); }
    }
  }
  const yalin = I.n;                    // bordürsüz üçgen sayısı (uzak sektörler bununla çizilir)
  /* bordür taşları: asfalt sınırı boyunca dik yüz + üst şerit */
  const kenarda = (x, z, X, Z) => (x < .05 && X < .05) || (z < .05 && Z < .05) || (x > SEK - .05 && X > SEK - .05) || (z > SEK - .05 && Z > SEK - .05);
  const YZ = sinif[0].concat(sinif[9], sinif[10]), ortak = new Set(), KE = (a, b, c, d) => { const p = Math.round(a * 10) * 8192 + Math.round(b * 10), q = Math.round(c * 10) * 8192 + Math.round(d * 10); return p < q ? p * 67108864 + q : q * 67108864 + p; };
  if (YZ.length > sinif[0].length) { const gor = new Set(); for (const pol of YZ) for (const r of pol) for (let i = 0, n = r.length; i < n; i += 2) { const k = KE(r[i], r[i + 1], r[(i + 2) % n], r[(i + 3) % n]); if (gor.has(k)) ortak.add(k); gor.add(k); } } // asfalt–beton sınırında bordür olmaz
  const ky = kat && kat.t[0].length ? katYuz(kat) : null, agiz = [], agizda = (x, z) => agiz.some(([a, b, c, d]) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - dx * t, z - b - dz * t) < .4; }); // yolun köprüye / alt geçide girdiği ağızda bordür olmaz; çukurun sığ kenarı bordürlüdür
  for (const [pol, cukur] of [...YZ.map(p => [p, 0]), ...(ky ? kat.delik.map(p => [p, 1]) : [])]) for (let hk = 0; hk < pol.length; hk++) {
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
      if (kenarda(ax, az, bx, bz) || ortak.size && ortak.has(KE(ax, az, bx, bz))) continue;
      const nx = N[2 * i], nz = N[2 * i + 1], t = bolT(ax, az, bx, bz), W = .18, U = KALDIRIM + .09;
      for (let k = 0; k + 1 < t.length; k++) {
        let dp = -.02; if (ky) { const s = (t[k] + t[k + 1]) / 2, x = ax + (bx - ax) * s, z = az + (bz - az) * s, h = H(ox + x, oz + z), y = ky(x + (cukur ? -.3 : .3) * nx, z + (cukur ? -.3 : .3) * nz, h); if (!cukur) { if (Math.abs(y - h) < .15) { agiz.push([ax, az, bx, bz]); const f = [t[k], t[k + 1]].map(u => [-.3, .3].map(e => dik(ax + (bx - ax) * u + nx * e, az + (bz - az) * u + nz * e, -.012, 0, 0, 1, 0))); I.ekle(f[0][0], f[1][1], f[0][1], f[0][0], f[1][0], f[1][1], f[0][0], f[0][1], f[1][1], f[0][0], f[1][1], f[1][0]); continue; } } else { if (!(y - h > -.34 && y - h < .1) || agizda(x, z)) continue; dp = -.42; } }
        const q = [t[k], t[k + 1]].map(s => {
          const x = ax + (bx - ax) * s, z = az + (bz - az) * s, mx = M[2 * i] + (M[2 * j] - M[2 * i]) * s, mz = M[2 * i + 1] + (M[2 * j + 1] - M[2 * i + 1]) * s;
          return [dik(x - mx * .03, z - mz * .03, dp, 8, -nx, .1, -nz), dik(x - mx * .012, z - mz * .012, U, 8, -nx, .1, -nz), dik(x - mx * .012, z - mz * .012, U, 8, 0, 1, 0), dik(x + mx * W, z + mz * W, U, 8, 0, 1, 0), dik(x + mx * W, z + mz * W, U, 8, nx, .1, nz), dik(x + mx * W, z + mz * W, KALDIRIM - .03, 8, nx, .1, nz)];
        });
        const [a, b] = q;
        for (const g of [0, 2, 4]) I.ekle(a[g], b[g + 1], a[g + 1], a[g], b[g], b[g + 1]);
      }
    }
  }
  return { p: P.al(), a: A.al(), i: I.al(), yalin };
}

/* ---- asfalt maskesi (1 m) : lastik sesi, tutunma ve kaldırım yüksekliği için ---- */
function maske(asfalt, m, deger) {
  m = m || new Uint8Array(SEK * SEK); const X = [];
  const kenar = []; for (const p of asfalt) for (const r of p) for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; if (r[i + 1] !== r[j + 1]) kenar.push(r[i], r[i + 1], r[j], r[j + 1]); }
  const kova = Array.from({ length: SEK }, () => []);
  for (let k = 0; k < kenar.length; k += 4) { const a = Math.max(0, Math.ceil(Math.min(kenar[k + 1], kenar[k + 3]) - .5)), b = Math.min(SEK - 1, Math.floor(Math.max(kenar[k + 1], kenar[k + 3]) - .5)); for (let j = a; j <= b; j++) kova[j].push(k); }
  for (let j = 0; j < SEK; j++) {
    const z = j + .5; X.length = 0;
    for (const k of kova[j]) { const z0 = kenar[k + 1], z1 = kenar[k + 3]; if ((z0 <= z) !== (z1 <= z)) X.push(kenar[k] + (kenar[k + 2] - kenar[k]) * (z - z0) / (z1 - z0)); }
    X.sort((a, b) => a - b);
    for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.max(0, Math.round(X[i])), b = Math.min(SEK, Math.round(X[i + 1])); for (let q = a; q < b; q++) m[j * SEK + q] = deger || 1; }
  }
  return m;
}

/* ---- yol çizgileri ---- tip: 0 kesik şerit 1 kenar 2 çift sarı-beyaz 3 orta kesik 4 yaya geçidi 5 dur çizgisi */
function cizgiler(ox, oz, M, Z, D, K) {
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
  for (const [x, z, a, w] of Z) { if (w > 99) { const c = Math.cos(a) * 2.5, s = Math.sin(a) * 2.5; cizgi([x - c, z - s, x + c, z + s], Math.round(w) - 94, 0); continue; } const dx = -Math.sin(a), dz = Math.cos(a), h = w / 2 - .25; cizgi([x - dx * h, z - dz * h, x + dx * h, z + dz * h], 4, 0); }
  for (const [x, z, a, w, yon] of D) {
    const dx = -Math.sin(a), dz = Math.cos(a), h = w / 2 - .3, lo = yon < 0 ? .2 : -h, hi = yon > 0 ? -.2 : h;
    cizgi([x + dx * lo, z + dz * lo, x + dx * hi, z + dz * hi], 5, 0);
  }
  for (const [tip, r] of K) {           // köprü ve rampalardaki çizgiler: yükseklik veriden
    const n = r.length / 3; let s = 0, on = -1;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = r[3 * b] - r[3 * a], dz = r[3 * b + 1] - r[3 * a + 1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, x = r[3 * i], z = r[3 * i + 1], y = r[3 * i + 2] + .03;
      if (i) s += Math.hypot(x - r[3 * i - 3], z - r[3 * i - 2]);
      P.ekle(x, y, z, x, y, z); B.ekle(nx * 126, nz * 126, 1, tip, nx * 126, nz * 126, -1, tip); S.ekle(s, s); nv += 2; if (i) I.ekle(on, nv - 2, on + 1, on + 1, nv - 2, nv - 1); on = nv - 2;
    }
  }
  return { p: P.al(), b: B.al(), s: S.al(), i: I.al() };
}

/* duvar, parmaklık, çit   (parmaklık şekli: malzeme 0 bahçe, 1 köprü korkuluğu) */
/* 10 ak çapraz borulu zabor 11 alçak duvar üstünde kara tel zabor 12 alçak ak beton duvar 13 turuncu esnek direk sırası 14 mavi-ak koni sırası */
/* orta şerit ve yol kenarı: 3 yayılan ardıç 4 alçak budanmış çit 5 çelik bariyer 6 ak-altın süslü parmaklık 7 demir korkuluk 8 koyu kırmızı çit; kesit: [yan, yükseklik] */
const KESIT = { 3: [[1.12, 0], [1.02, .38], [.60, .62], [-.60, .62], [-1.02, .38], [-1.12, 0]], 4: [[.45, 0], [.45, .50], [.37, .58], [-.37, .58], [-.45, .50], [-.45, 0]], 8: [[.42, 0], [.42, .42], [.30, .54], [-.30, .54], [-.42, .42], [-.42, 0]], 6: [[.17, 0], [.17, .26], [-.17, .26], [-.17, 0]], 11: [[.13, 0], [.13, .55], [-.13, .55], [-.13, 0]], 12: [[.15, 0], [.15, .78], [-.15, .78], [-.15, 0]], 15: [[.2, 0], [.17, .62], [-.17, .62], [-.2, 0]] };
const BARIYER = [[.10, .80], [.165, .74], [.115, .655], [.165, .57], [.10, .50]];
/* belli aralıkla dikme: 13 turuncu esnek direk, 14 koni */
function dikme(tip, K, m) {
  const L = K[K.length - 1][4], ad = tip === 13 ? 2.2 : 2.6, D = tip === 13 ? [[.055, .055, 0, .56, [236, 74, 34]], [.055, .055, .56, .62, [240, 240, 236]], [.055, .055, .62, .68, [236, 74, 34]], [.055, .055, .68, .74, [240, 240, 236]], [.055, .05, .74, .80, [236, 74, 34]]] : [[.17, .125, 0, .25, [28, 74, 160]], [.125, .085, .25, .46, [240, 240, 238]], [.085, .03, .46, .72, [28, 74, 160]]];
  for (let s = .4, i = 0; s < L; s += ad) {
    while (i + 2 < K.length && K[i + 1][4] < s) i++; const a = K[i], b = K[i + 1], f = Math.max(0, Math.min(1, (s - a[4]) / (b[4] - a[4] || 1))), x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y = a[5] + (b[5] - a[5]) * f - (tip === 13 ? .1 : .02);
    if (tip === 13 && s < .5 && K[0][0] > .3 && K[0][0] < SEK - .3 && K[0][1] > .3 && K[0][1] < SEK - .3) { const t = [24, 24, 26], q = [[.085, .045], [-.085, .045], [-.085, -.045], [.085, -.045]], c = b[2], e = b[3]; for (let k = 0; k < 4; k++) { const [u, v] = q[k], [U, V] = q[(k + 1) % 4], X = p => x + p[0] * c - p[1] * e, Z = p => z + p[0] * e + p[1] * c, nx = (u + U) * c / 2 - (v + V) * e / 2, nz = (u + U) * e / 2 + (v + V) * c / 2, l = Math.hypot(nx, nz) || 1, w = (p, h) => m.kose(X(p), y + h, Z(p), nx / l, 0, nz / l, 2, t, 255, 0, h); m.kare(w([U, V], 0), w([u, v], 0), w([u, v], 1.02), w([U, V], 1.02)); } continue; }
    for (const [r0, r1, h0, h1, t] of D) for (let k = 0; k < 6; k++) { const A = k / 6 * 6.28318, B = (k + 1) / 6 * 6.28318, v = (q, r, h) => m.kose(x + Math.cos(q) * r, y + h, z + Math.sin(q) * r, Math.cos(q), .1, Math.sin(q), 2, t, 255, 0, h); m.kare(v(B, r0, h0), v(A, r0, h0), v(A, r1, h1), v(B, r1, h1)); }
  }
}
/* demir bölek: K = [x, z, nx, nz, uzynlyk, ýer beýikligi] düwünleri */
function demirler(tip, K, pm) {
  const AK_ = [255, 255, 255], duz = (kod, y0, y1, yan, ny) => { for (let i = 0; i + 1 < K.length; i++) { const v = (k, y, a, w) => pm.kose(k[0] + k[2] * a, k[5] + y, k[1] + k[3] * a, k[2] * (ny || 1), w || 0, k[3] * (ny || 1), kod, AK_, 255, w === undefined ? k[4] : k[4], y); if (K[i + 1][4] < K[i][4]) continue; pm.kare(v(K[i], y0, yan), v(K[i + 1], y0, yan), v(K[i + 1], y1, yan), v(K[i], y1, yan)); } };
  if (tip === 6) duz(4, .24, 1.16, 0); else if (tip === 7) duz(5, 0, 1.12, 0); else if (tip === 9) duz(6, 0, 1.12, 0); else if (tip === 10) duz(7, 0, 1.22, 0); else if (tip === 11) duz(8, .5, 2.35, 0); else if (tip === 15) duz(9, .62, 1.76, 0);
  else if (tip === 5) { duz(3, 0, .74, 0);
    for (const y of [1, -1]) for (let j = 0; j + 1 < BARIYER.length; j++) { const [a, h] = BARIYER[j], [b, g] = BARIYER[j + 1], l = Math.hypot(b - a, g - h), ny = (h - g) / l, nh = (b - a) / l; for (let i = 0; i + 1 < K.length; i++) { const p = K[i], q = K[i + 1]; if (q[4] < p[4]) continue; const v = (k, w, e) => pm.kose(k[0] + k[2] * w * y, k[5] + e, k[1] + k[3] * w * y, k[2] * ny * y, nh, k[3] * ny * y, 2, AK_, 255, k[4], e); const V = [v(p, a, h), v(q, a, h), v(q, b, g), v(p, b, g)]; if (y > 0) pm.kare(V[0], V[1], V[2], V[3]); else pm.kare(V[1], V[0], V[3], V[2]); } } }
}
function citYeni(ox, oz, tip, r, m, pm, CP) {
  const n = r.length / 2, N = [], S = [0]; if (n < 2) return;
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); const f = (p, q) => { const x = r[2 * q] - r[2 * p], z = r[2 * q + 1] - r[2 * p + 1], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; }, u = i ? f(a, i) : f(i, b), w = i < n - 1 ? f(i, b) : u, x = u[0] + w[0], z = u[1] + w[1], l = Math.hypot(x, z); N.push(l < .5 ? w : [x * 2 / (l * l), z * 2 / (l * l)]); if (i) S.push(S[i - 1] + Math.hypot(r[2 * i] - r[2 * i - 2], r[2 * i + 1] - r[2 * i - 1])); }
  const K = []; // ara düğümler: x, z, nx, nz, s, zemin
  for (let i = 0; i + 1 < n; i++) { const L = S[i + 1] - S[i]; if (L < .05) continue; if (tip !== 13 && tip !== 14) CP.push(r[2 * i], r[2 * i + 1], r[2 * i + 2], r[2 * i + 3], 0); const T = bolT(r[2 * i], r[2 * i + 1], r[2 * i + 2], r[2 * i + 3]); if (tip === 3) { const k = Math.ceil(L / 2.6); for (let j = 1; j < k; j++) T.push(j / k); T.sort((a, b) => a - b); }
    for (let q = K.length ? 1 : 0; q < T.length; q++) { const f = T[q], x = r[2 * i] + (r[2 * i + 2] - r[2 * i]) * f, z = r[2 * i + 1] + (r[2 * i + 3] - r[2 * i + 1]) * f; K.push([x, z, N[i][0] + (N[i + 1][0] - N[i][0]) * f, N[i][1] + (N[i + 1][1] - N[i][1]) * f, (S[i] + L * f) % 300, H(ox + x, oz + z) + .1]); } }
  if (K.length < 2) return; const P = KESIT[tip], dz = tip === 6 || tip > 10; if (tip === 13 || tip === 14) { dikme(tip, K, m); return; }
  if (P) {
    const kat = tip === 15 ? 6 : dz ? 3 : 9, renk = tip === 15 ? [206, 194, 170] : tip === 11 ? [226, 214, 190] : dz ? [250, 249, 245] : tip === 8 ? [250, 90, 100] : [250, 250, 250], c = P.length, B = [];
    for (const k of K) { const o = tip === 3 ? .80 + .42 * karma(k[0] * 4, k[1] * 4, 5) : 1, yk = tip === 3 ? .84 + .34 * karma(k[0] * 4, k[1] * 4, 9) : 1; let u = 0; B.push(P.flatMap(([y, h], j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(c - 1, j + 1)]; if (j) u += Math.hypot(y - P[j - 1][0], h - P[j - 1][1]);
      const v = (p, q) => { const ny = p[0] - q[0], nh = q[1] - p[1], l = Math.hypot(ny, nh) || 1, d = nh / l; return m.kose(k[0] + k[2] * y * o, k[5] + h * yk, k[1] + k[3] * y * o, k[2] * d, ny / l, k[3] * d, kat, renk, h > .3 || dz ? 255 : 165, k[4], u); };
      return dz ? [j ? v(P[j - 1], P[j]) : 0, j < c - 1 ? v(P[j], P[j + 1]) : 0] : [v(a, b)]; })); }
    for (let i = 0; i + 1 < B.length; i++) for (let j = 0; j + 1 < c; j++) { const [p, q] = dz ? [2 * j + 1, 2 * j + 2] : [j, j + 1]; m.kare(B[i][p], B[i + 1][p], B[i + 1][q], B[i][q]); }
    for (const [i, y] of [[0, 1], [B.length - 1, -1]]) { const k = K[i], e = K[i ? i - 1 : 1], l = Math.hypot(k[0] - e[0], k[1] - e[1]) || 1, nx = (k[0] - e[0]) / l, nz = (k[1] - e[1]) / l, q = P.map(([a, h]) => m.kose(k[0] + k[2] * a, k[5] + h, k[1] + k[3] * a, nx, 0, nz, kat, renk, h > .3 ? 255 : 165, a + 9, h)); for (let j = 1; j + 1 < c; j++) if (y > 0) m.uc(q[0], q[j], q[j + 1]); else m.uc(q[0], q[j + 1], q[j]); }
    if (tip !== 6 && tip !== 11 && tip !== 15) return;
  }
  demirler(tip, K, pm);
}
function citler(ox, oz, L, bina, parmak, CP) {
  for (const [tip, r] of L) {
    if (tip > 2) { bina.detay(true); citYeni(ox, oz, tip, r, bina, parmak, CP); bina.detay(false); continue; }
    const m = tip === 0 ? parmak : bina, h = tip === 0 ? 1.7 : tip === 1 ? 2.3 : 1.15, k = tip === 2 ? .45 : tip === 1 ? .14 : 0, kat = tip === 0 ? 0 : tip === 1 ? 2 : 9, t = tip === 1 ? [244, 238, 226] : [250, 250, 250];
    let s = 0;
    for (let i = 0; i + 3 < r.length; i += 2) {
      const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue;
      const nx = -(bz - az) / l, nz = (bx - ax) / l, T = bolT(ax, az, bx, bz); CP.push(ax, az, bx, bz, 0);
      for (let q = 0; q + 1 < T.length; q++) {
        const [a, b] = [T[q], T[q + 1]].map(f => { const x = ax + (bx - ax) * f, z = az + (bz - az) * f; return [x, H(ox + x, oz + z) + .1, z, (s + l * f) % 300]; });
        for (const y of [1, -1]) { const v = (c, u) => m.kose(c[0] + nx * k * y, c[1] + u, c[2] + nz * k * y, nx * y, 0, nz * y, kat, t, u ? 255 : 150, c[3], u); if (y > 0) m.kare(v(a, 0), v(b, 0), v(b, h), v(a, h)); else m.kare(v(b, 0), v(a, 0), v(a, h), v(b, h)); }
        if (k) { const g = tip === 1 ? .08 : 0, v = (c, y, u) => m.kose(c[0] + nx * (k + g) * y, c[1] + h + u, c[2] + nz * (k + g) * y, 0, 1, 0, tip === 1 ? 7 : kat, t, 255, c[3], y * k); m.kare(v(a, 1, g), v(b, 1, g), v(b, -1, g), v(a, -1, g)); }
      }
      s += l;
    }
  }
}
/* ---- köprü ve alt geçitlerin yan duvarları, korkulukları, ayakları ---- */
/* ýerasty geçelge: [x, z, radius, diwar reňki (0 – goýy granit), germew görnüşi] */
const AG_DIWAR = [[1820, -5425, 330, [248, 232, 200], 1], [3846, 330, 330, 0, 5], [2533, -5497, 330, [196, 197, 192], 1], [2085, 1455, 95, [247, 246, 241], 0]];
function katKur(K, m, pm, D, OX, OZ) {
  const v = K.v, t = K.t[2], BT = [246, 245, 241], ALT = [232, 230, 224], b0 = m.nv; let q0 = [];
  const N = [0, -1, 0]; for (let i = 0; i < v.length; i += 3) q0.push(-1);
  for (let i = 0; i < t.length; i += 3) { const a = [0, 1, 2].map(k => { const q = t[i + k]; if (q0[q] < 0) q0[q] = m.kose(v[3 * q], v[3 * q + 1], v[3 * q + 2], ...N, 6, ALT, 175, v[3 * q] % 300, v[3 * q + 2] % 300); return q0[q]; }); m.uc(a[0], a[1], a[2]); }
  for (const [tip_, p] of K.d) {
    const buyuk = tip_ > 5, tip = tip_ === 6 ? 2 : tip_ === 7 ? 3 : tip_, n = p.length / 4, ic = tip === 2 || tip === 3 || tip === 4, st = AG_DIWAR.find(q => Math.hypot(OX + p[0] - q[0], OZ + p[1] - q[1]) < q[2]), gra = tip === 2 || tip === 3, k = tip === 4 ? 0 : tip === 1 ? 2 : gra ? st && st[3] ? 14 : 13 : 3, ger = tip === 2 || tip === 4 ? st ? st[4] : 4 : 1; let s = 0;
    if (buyuk) { // duwar düýbünde beton zolak we polat böwet; 8 – orta zolagyň böwedi
      const N = [], Q = []; let u = 0; for (let i = 0; i < n; i++) { const a = 4 * Math.max(0, i - 1), b = 4 * Math.min(n - 1, i + 1), x = p[b] - p[a], z = p[b + 1] - p[a + 1], l = Math.hypot(x, z) || 1; N.push([-z / l, x / l]); if (i) u += Math.hypot(p[4 * i] - p[4 * i - 4], p[4 * i + 1] - p[4 * i - 3]); const o = tip === 8 ? 0 : .5; Q.push([p[4 * i] + N[i][0] * o, p[4 * i + 1] + N[i][1] * o, N[i][0], N[i][1], u, p[4 * i + 2] + (tip === 8 ? 0 : .2)]); }
      const P = tip === 8 ? Q : Q.filter((q, i) => p[4 * i + 3] - p[4 * i + 2] > .3); if (P.length > 1) demirler(5, P, pm);
      for (let i = 0; i + 1 < n; i++) { const a = Q[i], b = Q[i + 1]; if (tip === 8) { D.push(a[0], a[1], b[0], b[1], Math.min(a[5], b[5]) - .2, Math.max(a[5], b[5]) + .9); continue; }
        const v = (e, w, h, nx, ny, nz) => m.kose(e[0] + e[2] * w, e[5] - .2 + h, e[1] + e[3] * w, nx, ny, nz, 3, [232, 230, 222], h ? 250 : 170, e[4], w + h), F = [[.4, 0, 0], [.4, .2, 0], [.4, .2, 1], [-.5, .2, 1]]; for (let c = 0; c < 4; c += 2) { const [w0, h0, up] = F[c], [w1, h1] = F[c + 1], g = (e, w, h) => up ? v(e, w, h, 0, 1, 0) : v(e, w, h, e[2], 0, e[3]); m.kare(g(a, w0, h0), g(b, w0, h0), g(b, w1, h1), g(a, w1, h1)); } }
      if (tip === 8) continue;
    }
    for (let i = 0; i + 1 < n; i++) {
      const [ax, az, a0, a1] = p.subarray(4 * i, 4 * i + 4), [bx, bz, b0_, b1] = p.subarray(4 * i + 4, 4 * i + 8), l = Math.hypot(bx - ax, bz - az); if (l < .02) continue;
      const dx = (bx - ax) / l, dz = (bz - az) / l, y = ic ? 1 : -1, nx = -dz * y, nz = dx * y, agz = tip === 1 && Math.max(a1, b1) < 1.6, tt = agz ? [176, 177, 174] : tip === 4 ? [226, 226, 222] : gra ? st && st[3] || [208, 216, 218] : BT, g = s % 200;
      const V = (x, z, h, e, o) => m.kose(x, h, z, nx, 0, nz, k, tt, o, e, h - Math.min(a0, b0_));
      const A = V(ax, az, a0, g, 170), B = V(bx, bz, b0_, g + l, 170), C = V(bx, bz, b1, g + l, 250), E = V(ax, az, a1, g, 250); if (ic) m.kare(A, B, C, E); else m.kare(B, A, E, C);
      const kr = Math.min(a0, b0_), us = Math.max(a1, b1);
      if (tip !== 4) D.push(ax - (buyuk ? dz * .5 : 0), az + (buyuk ? dx * .5 : 0), bx - (buyuk ? dz * .5 : 0), bz + (buyuk ? dx * .5 : 0), tip === 1 ? us - 1.2 : kr, tip === 3 || tip === 5 ? us : us + 1.05);
      if (tip < 3 || tip === 4) {       // korkuluk: alçak beton + ak parmaklık
        const ox_ = dz, oz_ = -dx, i0 = ic ? 0 : -.3, i1 = ic ? .3 : 0, h = ger === 1 ? .42 : ger ? .26 : .95;
        const W = (x, z, d, yy, u, nn, e, w) => m.kose(x + ox_ * d, yy + u, z + oz_ * d, nn[0], nn[1], nn[2], 2, BT, 245, e, w);
        for (const [d, nn, tr] of [[i0, [-ox_, 0, -oz_], 0], [i1, [ox_, 0, oz_], 1]]) { const a = W(ax, az, d, a1, 0, nn, g, 0), b = W(bx, bz, d, b1, 0, nn, g + l, 0), c = W(bx, bz, d, b1, h, nn, g + l, h), e = W(ax, az, d, a1, h, nn, g, h); if (tr) m.kare(b, a, e, c); else m.kare(a, b, c, e); }
        { const nn = [0, 1, 0]; m.kare(W(ax, az, i0, a1, h, nn, g, 0), W(bx, bz, i0, b1, h, nn, g + l, 0), W(bx, bz, i1, b1, h, nn, g + l, .3), W(ax, az, i1, a1, h, nn, g, .3)); }
        if (!ger) { s += l; continue; } const mi = (i0 + i1) / 2, g0 = ger === 4 ? .24 : 0, g1 = ger === 4 ? 1.16 : ger === 5 ? 1.12 : .72, R = (x, z, yy, u, e, y) => pm.kose(x + ox_ * mi, yy + h + u - g0, z + oz_ * mi, ox_ * y, 0, oz_ * y, ger, [250, 250, 250], 255, e, u);
        pm.kare(R(ax, az, a1, g0, g, -1), R(bx, bz, b1, g0, g + l, -1), R(bx, bz, b1, g1, g + l, -1), R(ax, az, a1, g1, g, -1)); pm.kare(R(bx, bz, b1, g0, g + l, 1), R(ax, az, a1, g0, g, 1), R(ax, az, a1, g1, g, 1), R(bx, bz, b1, g1, g + l, 1));
      }
      s += l;
    }
  }
  for (const [x, z, a, w, d, y0, y1] of K.k) { const c = Math.cos(a), s = Math.sin(a), Q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([p, q]) => [x + p * c - q * s, z + p * s + q * c]);
    for (let i = 0; i < 4; i++) { const p = Q[(i + 1) % 4], q = Q[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, V = (r, h, e, o) => m.kose(r[0], h, r[1], nx, 0, nz, 3, BT, o, e, h - y0); m.kare(V(p, y0, 0, 190), V(q, y0, l, 190), V(q, y1, l, 215), V(p, y1, 0, 215)); D.push(q[0], q[1], p[0], p[1], y0, y1); } }
}

/* ---- bir karo dosyasını sektörlere ayır ---- */
function karoCoz(o, bx, bz, NX, NZ) {
  const r = Okur(coz(o)), S = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const ix = bx * 2 + i, iz = bz * 2 + j; if (ix >= NX || iz >= NZ) continue;
    const s = { ix, iz, z: [], m: [], b: [] };
    for (let c = 0; c < 11; c++) { const n = r.u(), l = []; for (let k = 0; k < n; k++) { const h = r.u(), p = []; for (let q = 0; q < h; q++) p.push(halka(r, .1)); l.push(p); } s.z.push(l); }
    for (let c = 0; c < 4; c++) { const n = r.u(), l = []; for (let k = 0; k < n; k++) l.push(halka(r, .05)); s.m.push(l); }
    const TAU = Math.PI * 2;
    s.y = Array.from({ length: r.u() }, () => [r.s() / 10, r.s() / 10, r.u() / 1000 * TAU, r.u() / 10]);
    s.d = Array.from({ length: r.u() }, () => [r.s() / 10, r.s() / 10, r.u() / 1000 * TAU, r.u() / 10, r.u() - 1]);
    for (let n = r.u(); n > 0; n--) { const h = r.u(); if (!h) continue; const b = { s: r.u(), k: r.u(), h0: r.u() / 10, h1: r.u() / 10, c: r.u(), taban: r.s() / 10, t: r.u(), v: r.u(), r: [] }; for (let q = 0; q < h; q++) b.r.push(halka(r, .1)); s.b.push(b); }
    s.a = []; for (let t = 0; t < AGAC.length; t++) { const n = r.u(), v = new Float32Array(2 * n); let x = 0, z = 0; for (let k = 0; k < n; k++) { x += r.s(); z += r.s(); v[2 * k] = x / 8; v[2 * k + 1] = z / 8; } s.a.push(v); }
    s.ol = []; { let x = 0, z = 0; for (let n = r.u(); n > 0; n--) { const t = r.u(); x += r.s(); z += r.s(); s.ol.push([t, x / 8, z / 8, r.u() / 5]); } }
    s.o = new Uint8Array(4096); for (let k = 0; k < 1024; k++) { const b = r.bayt(); for (let q = 0; q < 4; q++) s.o[4 * k + q] = b >> 2 * q & 3; }
    s.l = Array.from({ length: r.u() }, () => [r.s() / 10, r.s() / 10, r.u(), r.u() / 64 * TAU, r.s() / 10]);
    s.c = Array.from({ length: r.u() }, () => [r.u(), halka(r, .1)]);
    s.n = Array.from({ length: r.u() }, () => { const t = r.u(), x = r.s() / 10, z = r.s() / 10, v = r.u(), e = r.u(); return [t, x, z, t === 0 ? v / 10 : v / 1000 * TAU, e]; });
    s.p = []; { let x = 0, z = 0; for (let n = r.u(); n > 0; n--) { x += r.s(); z += r.s(); s.p.push([x / 10, z / 10, r.u() / 256 * TAU, r.u(), r.u()]); } }
    s.h = Array.from({ length: r.u() }, () => { const t = r.u(), n = r.u(), p = new Float64Array(3 * n), q = [0, 0, 0]; for (let k = 0; k < n; k++) { for (let c = 0; c < 3; c++) q[c] += r.s(); p[3 * k] = q[0] * .05; p[3 * k + 1] = q[1] * .05; p[3 * k + 2] = q[2] * .02; } return [t, p]; });
    if (r.u()) s.k = katCoz(r);
    S.push(s);
  }
  return S;
}

function katCoz(r) {
  const n = r.u(), v = new Float32Array(3 * n), q = [0, 0, 0], K = { v, t: [], d: [], k: [] };
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) q[c] += r.s(); v[3 * i] = q[0] * .05; v[3 * i + 1] = q[1] * .02; v[3 * i + 2] = q[2] * .05; }
  for (let c = 0; c < 3; c++) { const m = r.u() * 3, t = new Uint32Array(m); let o = 0; for (let i = 0; i < m; i++) t[i] = o += r.s(); K.t.push(t); }
  for (let m = r.u(); m > 0; m--) { const t = r.u(), n = r.u(), p = new Float32Array(4 * n), q = [0, 0, 0, 0]; for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) p[4 * i + c] = (q[c] += r.s()) * (c < 2 ? .05 : .02); K.d.push([t, p]); }
  for (let m = r.u(); m > 0; m--) K.k.push([r.s() / 10, r.s() / 10, r.u() / 1000 * Math.PI * 2, r.u() / 20, r.u() / 20, r.s() / 20, r.s() / 20]);
  for (const ad of ['delik', 'ust']) K[ad] = Array.from({ length: r.u() }, () => Array.from({ length: r.u() }, () => halka(r, .1)));
  return K;
}

/* ağaç listeleri: [tür, kireçli gövde (+5), en küçük ölçek, aralık]; türler: 0-1 yapraklı 2 çam 3 servi 4 ardıç 5 küçük koni 6 top ağaç 7 top çalı */
const AGBOY = [8.6, 7.4, 8.25, 7.55, 1.7, 3.54, 2.92, 1.17], AGAC = [[0, 0, .75, .55], [1, 0, .75, .55], [2, 0, .75, .55], [3, 0, .58, .38], [4, 0, .75, .55], [0, 5, .75, .55], [1, 5, .75, .55], [5, 0, .78, .36], [6, 0, .86, .30], [7, 0, .80, .40], [2, 0, .38, .24], [1, 0, .42, .23], [3, 0, .42, .23]];
/* üçgenleri n×n hücreye topla: hc = [dizin başı, sayısı, merkez x, y, z, yarıçap, parça]… – çizerken yalnız görünen hücreler gider. bol: parçaların dizin sonu */
function hucrele(P, x0, z0, adim, n, bol, yer) { // yer(k): üçgenin hücresi (verilmezse ağırlık merkezinden)
  const I = P.i, p = P.p, m = I.length / 3, K = new Uint16Array(m), N = n * n * bol.length, S = new Uint32Array(N + 1), J = new (p.length < 196608 ? Uint16Array : Uint32Array)(I.length), hc = [], son = v => v < 0 ? 0 : v >= n ? n - 1 : v | 0; let b = 0;
  for (let k = 0; k < m; k++) { while (3 * k >= bol[b]) b++; const a = 3 * I[3 * k], c = 3 * I[3 * k + 1], d = 3 * I[3 * k + 2]; S[(K[k] = yer ? yer(k) : b * n * n + son(((p[a + 2] + p[c + 2] + p[d + 2]) / 3 - z0) / adim) * n + son(((p[a] + p[c] + p[d]) / 3 - x0) / adim)) + 1]++; }
  for (let i = 0; i < N; i++) S[i + 1] += S[i]; const Y = S.slice(0, N); for (let k = 0; k < m; k++) { const q = 3 * Y[K[k]]++; J[q] = I[3 * k]; J[q + 1] = I[3 * k + 1]; J[q + 2] = I[3 * k + 2]; }
  for (let i = 0; i < N; i++) { if (S[i + 1] === S[i]) continue; const e = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let q = 3 * S[i]; q < 3 * S[i + 1]; q++) for (let k = 0, v = 3 * J[q]; k < 3; k++, v++) { if (p[v] < e[k]) e[k] = p[v]; if (p[v] > e[k + 3]) e[k + 3] = p[v]; } hc.push(3 * S[i], 3 * (S[i + 1] - S[i]), (e[0] + e[3]) / 2, (e[1] + e[4]) / 2, (e[2] + e[5]) / 2, Math.hypot(e[3] - e[0], e[4] - e[1], e[5] - e[2]) / 2, i / (n * n) | 0); }
  P.i = J; P.hc = new Float32Array(hc); return P;
}
/* ---- sektörü çizime hazırla ---- */
function sektorKur(s, X0, Z0) {
  const ox = X0 + s.ix * SEK, oz = Z0 + s.iz * SEK, cp = [], o = { ix: s.ix, iz: s.iz, ox, oz };
  o.zemin = zemin(ox, oz, s.z, s.k); o.maske = maske(s.z[9].length + s.z[10].length ? s.z[0].concat(s.z[9], s.z[10]) : s.z[0]); if (s.k) maske(s.k.delik, o.maske, 2);
  o.cizgi = cizgiler(ox, oz, s.m, s.y, s.d, s.h);
  const D = { maske: o.maske, dukkan: s.n.filter(n => n[0] === 10).map(n => ({ x: n[1], z: n[2], a: n[3], ad: n[4] >> 4, kat: n[4] & 15 })), pm: kok.BINA.Ag() }, m = kok.BINA.binalar(ox, oz, s.b, cp, D), pm = D.pm, kd = [];
  citler(ox, oz, s.c, m, pm, cp); if (s.k) katKur(s.k, m, pm, kd, ox, oz); o.bina = m.son(); o.parmak = pm.son(); hucrele(o.zemin, 0, 0, 128, 4, [o.zemin.yalin, 1e9]); hucrele(o.cizgi, 0, 0, 128, 4, [1e9]); hucrele(o.bina, 0, 0, 128, 4, [o.bina.yalin, 1e9]); hucrele(o.parmak, 0, 0, 128, 4, [1e9]);
  o.balkon = new Float32Array(D.balkon); o.klima = new Float32Array(D.klima); o.tabela = new Float32Array(D.tabela.map((v, i) => i % 8 === 0 ? v + ox : i % 8 === 2 ? v + oz : v)); o.katD = new Float32Array(kd);
  { const T_ = []; if (s.k) for (const c of [0, 1]) for (const q of s.k.t[c]) T_.push(s.k.v[3 * q], s.k.v[3 * q + 1], s.k.v[3 * q + 2]); o.katT = new Float32Array(T_); }
  for (const p of s.z[6]) for (const r of p) for (let i = 0, n = r.length; i < n; i += 2) { const x = r[i], z = r[i + 1], X = r[(i + 2) % n], Z = r[(i + 3) % n]; if (Math.min(x, X) > .1 && Math.min(z, Z) > .1 && Math.max(x, X) < SEK - .1 && Math.max(z, Z) < SEK - .1) cp.push(x, z, X, Z, 0); } // havuz kenarı
  { const eg = [0, 0], L = []; for (const [x, z, h, m, c] of s.p) { // park etmiş arabalar: x,y,z,yön,eğim(baş, yan),model*16+renk
    const fx = -Math.sin(h), fz = -Math.cos(h), X = Math.min(511, Math.max(0, x | 0)), Z = Math.min(511, Math.max(0, z | 0)); egim(ox + x, oz + z, eg); L.push(ox + x, H(ox + x, oz + z) + (o.maske[Z * SEK + X] ? 0 : KALDIRIM), oz + z, h, Math.atan(eg[0] * fx + eg[1] * fz), Math.atan(eg[0] * -fz + eg[1] * fx), m * 16 + c);
    const K = [[-.88, -2.25], [.88, -2.25], [.88, 2.25], [-.88, 2.25]].map(([u, v]) => [x - fz * u - fx * v, z + fx * u - fz * v]); for (let i = 0; i < 4; i++) cp.push(...K[i], ...K[(i + 1) % 4], 0); } o.park = new Float32Array(L); }
  o.duvar = new Float32Array(cp);      // çarpışma parçaları: x0,z0,x1,z1,yüksek mi
  // ağaçlar: x,y,z,ölçek+tür*10
  const A = [];
  s.a.forEach((v, t) => { const [tur, hek, en, ar] = AGAC[t]; for (let k = 0; k < v.length; k += 2) { const x = v[k], z = v[k + 1], q = karma(x * 8, z * 8, 7); A.push(x, H(ox + x, oz + z) + .08, z, tur * 10 + hek + en + q * ar); } });
  for (const [t, x, z, h] of s.ol) { const [tur, hek] = AGAC[t]; A.push(x, H(ox + x, oz + z) + .08, z, tur * 10 + hek + Math.min(3.95, h / AGBOY[tur])); } // boyy ölçelen agaçlar
  for (let k = 0; k < 4096; k++) for (let q = 0; q < s.o[k]; q++) { // orman ızgarası
    const cx = s.ix * 64 + (k & 63), cz = s.iz * 64 + (k >> 6), r1 = karma(cx, cz, 11 + q), r2 = karma(cx, cz, 23 + q), r3 = karma(cx, cz, 37 + q);
    const x = (k & 63) * 8 + (s.o[k] > 1 ? q * 4 + r1 * 3.6 : .6 + r1 * 6.8), z = (k >> 6) * 8 + .6 + r2 * 6.8; if (o.maske[(z | 0) * SEK + (x | 0)] === 1) continue;
    const t = r3 < .62 ? 2 : r3 < .84 ? 3 : 5; A.push(x, H(ox + x, oz + z) + .08, z, t * 10 + (1.4 + 2.3 * karma(cx, cz, 53 + q)) / AGBOY[t]); // genç nahallar: 1,4–3,7 m; uly agaçlar ölçeglerden gelýär
  }
  o.agac = new Float32Array(A);
  o.lamba = new Float32Array(s.l.flatMap(([x, z, t, a, e]) => [ox + x, H(ox + x, oz + z) + .1 + e, oz + z, a, t]));
  o.nokta = new Float32Array(s.n.filter(n => n[0] !== 10).concat(s.y.filter(y => y[3] < 99).map(y => [20, y[0], y[1], y[2], Math.round(y[3])])).flatMap(([t, x, z, v, e]) => [ox + x, H(ox + x, oz + z) + .1, oz + z, v, t, e])); // 20: pyýada geçelgesi
  return o;
}
function aktar(o) { return [o.zemin.hc, o.cizgi.hc, o.bina.hc, o.parmak.hc, o.zemin.p, o.zemin.a, o.zemin.i, o.maske, o.cizgi.p, o.cizgi.b, o.cizgi.s, o.cizgi.i, o.bina.p, o.bina.f, o.bina.a, o.bina.c, o.bina.i, o.parmak.p, o.parmak.f, o.parmak.a, o.parmak.c, o.parmak.i, o.balkon, o.klima, o.tabela, o.katD, o.katT, o.duvar, o.agac, o.lamba, o.nokta, o.park].map(a => a.buffer); }

/* ---- ufuk: yüksek binaların kaba hâli (yüklenmemiş bölgeler için) ---- */
function ufukKur(o, X0, Z0) {
  const sade = h => { // uzaktan seçilmeyen girintileri at: üçgen alanı 30 m²'den küçük köşeler
    const L = []; for (let i = 0; i < h.length; i += 2) L.push([h[i], h[i + 1]]);
    while (L.length > 4) { let en = 30, k = -1; for (let i = 0, n = L.length; i < n; i++) { const a = L[(i + n - 1) % n], b = L[i], c = L[(i + 1) % n], t = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; if (t < en) { en = t; k = i; } } if (k < 0) break; L.splice(k, 1); }
    return Float64Array.from(L.flat()); };
  const r = Okur(coz(o)), n = r.u(), S = Tampon(Uint8Array, 60000); 
  const L = []; for (let i = 0; i < n; i++) { const ix = r.u(), iz = r.u(), b = { s: r.u(), k: r.u(), h0: r.u() / 10, h1: r.u() / 10, c: r.u(), taban: r.s() / 10 }, q = r.u(), h = new Float64Array(2 * q); let x = 0, z = 0; for (let j = 0; j < q; j++) { x += r.s(); z += r.s(); h[2 * j] = x / 5; h[2 * j + 1] = z / 5; } b.r = [sade(h)]; b.ix = ix; b.iz = iz; L.push(b); }
  const g = kok.BINA.binalar(X0, Z0, L, null, {}, (b, nv) => { while (S.n < nv * 2) S.ekle(b.ix, b.iz); });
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
    let kot = null; if (f & 8) { kot = []; let y = 0; for (let k = 0; k < p.length / 2; k++) kot.push((y += r.s()) / 20); } const sol = f & 32 ? r.u() / 10 : undefined; // sol: karşı yönle bitişik yolda bölücü çizginin eksenden uzaklığı
    let L = 0; const s = [0]; for (let k = 2; k < p.length; k += 2) s.push(L += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]));
    E.push({ i, a, b, rk, serit, w, tek: !!(f & 1), bag: !!(f & 2), gobek: !!(f & 4), ad: o.ad[ad], p, s, L, kot, sol, hiz: f & 16 ? 90 : 60 }); K[a].push(i); K[b].push(i);
  }
  const isik = new Map(); let ke = 0; // kenar*2+uç -> {of: dur çizgisinin uca uzaklığı, faz, k: kavşak}
  for (let q = r.u(); q > 0; q--) { ke += r.u(); const uc = r.u(), of = r.u() / 10, faz = r.u(), k = r.u(); isik.set(ke * 2 + uc, { e: ke, uc, of, faz, k }); }
  return { D, E, K, n, isik };
}
kok.SEHIR = { SEK, IZ, KALDIRIM, coz, Okur, Tampon, araziKur, H, egim, karoCoz, sektorKur, hucrele, aktar, agKur, ufukKur, agCoz, karma, get AR() { return AR; } };
})(typeof self !== 'undefined' ? self : globalThis);
