/* Arka plan işçisi: karoları ana sayfayı dondurmadan üçgenlere çevirir. */
importScripts(...['kutuphane.js', 'sehir.js', 'bina.js'].map(a => a + self.location.search));
let A = null; const K = new Map();
onmessage = e => {
  const m = e.data;
  try {
    if (m.arazi) { SEHIR.araziKur(m.arazi); A = m.alan; return; }
    if (m.karo) { for (const s of SEHIR.karoCoz(m.karo, m.bx, m.bz, A.NX, A.NZ)) K.set(s.ix + ',' + s.iz, s); postMessage({ karo: m.bx + ',' + m.bz }); return; }
    if (m.sektor) { const s = K.get(m.sektor); const o = SEHIR.sektorKur(s, A.X0, A.Z0); postMessage({ sektor: m.sektor, o }, SEHIR.aktar(o)); }
  } catch (h) { postMessage({ hata: String(h && h.stack || h), sektor: m.sektor }); }
};
