/* Aşgabat sürüjisi – durmuş: ýolagçylar, tabşyryklar, ýol polisiýasy, awtobuslar we pyýadalar.
   Ugur düzgüni: h burçda öň = (-sin h, -cos h), sag = (cos h, -sin h). */
(function () {
'use strict';
const { sar, sinir } = OYUN, K = OYUN.K, ben = OYUN.ben, C = CIZIM, T = THREE, O = [0, 0, 0, 0, 0, 0], rnd = Math.random, sec = L => L[rnd() * L.length | 0], uz = (a, b, c, d) => Math.hypot(a - c, b - d);
const HAYAT = window.HAYAT = { is: null, musderi: null, wagt: null, kov: null }, manat = ARAY.manat, kms = () => Math.abs(ben.v) * 3.6;
const kapi = (c, s, ar) => { const fx = -Math.sin(c.h), fz = -Math.cos(c.h), e = (c.T ? c.T.eb : Math.min(.95, OYUN.arac.t.en / 2 - .1)) + .66; return [c.x - fz * e * s + fx * ar, c.z + fx * e * s + fz * ar]; }; // ulagyň gapysynyň ýany; s 1 sag, -1 çep
const boyunca = (o, L) => { let t = L.reduce((a, q) => a + q[1], 0) * o; for (const q of L) if ((t -= q[1]) <= 0) return q[0]; return L[0][0]; };

/* ---------- Adamlar ---------- */
const adam = (ad, x, z, h, kl, r = rnd) => ({ ad, x, z, ox: 0, oz: 0, h: h || 0, kl: kl || 'dur', t: r() * 4, rk: r() * 6 | 0, by: .95 + r() * .08, kork: 0 });
const ciz = a => INSAN.ekle(a.ad, a.x + a.ox, OYUN.yerY(a.x + a.ox, a.z + a.oz), a.z + a.oz, a.h, a.kl, a.t, a.rk, a.by);
function git(a, x, z, v, dt) { const dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz), y = v * dt; if (l <= y + .04) { a.x = x; a.z = z; return true; } a.x += dx / l * y; a.z += dz / l * y; a.h += sar(Math.atan2(-dx, -dz) - a.h) * Math.min(1, dt * 9); a.kl = v > 2.6 ? 'ylga' : 'yore'; a.t += dt * (v > 2.6 ? v / 3.5 : v / 1.25); return false; }
const bak = (a, x, z, dt) => { a.h += sar(Math.atan2(-(x - a.x - a.ox), -(z - a.z - a.oz)) - a.h) * Math.min(1, dt * 5); };
/* ulagdan gaçmak: adam hemişe çete çekilýär, oňa hiç haçan degilmeýär */
function gac(a, dt) {
  const X = a.x + a.ox, Z = a.z + a.oz, dx = X - ben.x, dz = Z - ben.z; if (Math.abs(dx) + Math.abs(dz) > 26 || Math.abs(ben.kot) > 2) { if (a.ox || a.oz) duz(a, dt); return false; }
  const fx = -Math.sin(ben.h), fz = -Math.cos(ben.h), on = dx * fx + dz * fz, yn = dx * -fz + dz * fx, v = Math.abs(ben.v), q = yn > 0 ? 1 : -1, en = OYUN.arac.t.en / 2 + .34;
  if (v > 1.2 && on * Math.sign(ben.v) > -1 && Math.abs(on) < ben.yb + 1 + v * .95 && Math.abs(yn) < en + .7) { const y = 4.4 * dt; a.ox += -fz * q * y; a.oz += fx * q * y; a.h += sar(Math.atan2(fz * q, -fx * q) - a.h) * Math.min(1, dt * 12); a.kl2 = 'ylga'; a.kork = .7; }
  else if (a.kork > 0) a.kork -= dt; else duz(a, dt);
  if (Math.abs(on) < ben.yb + .4 && Math.abs(yn) < en) { a.ox += -fz * q * (en - Math.abs(yn)); a.oz += fx * q * (en - Math.abs(yn)); }
  return a.kork > 0;
}
function duz(a, dt) { const l = Math.hypot(a.ox, a.oz), y = Math.min(l, 1.1 * dt); if (l > .01) { a.ox -= a.ox / l * y; a.oz -= a.oz / l * y; } else a.ox = a.oz = 0; }

/* ---------- Ýakyn nokatlar: duralga, mekdep, bazar, seýilgäh… ---------- */
let yak = [], yakT = 0;
function yakynlar() {
  yak = []; for (const s of C.sek.values()) { if (Math.abs(s.cx - ben.x) > 700 || Math.abs(s.cz - ben.z) > 700) continue; const p = s.nokta; for (let i = 0; i < p.length; i += 6) { const t = p[i + 4]; if (t !== 2 && t !== 3 && t !== 11 && t !== 13 && t !== 14 && t !== 17) continue; const d = uz(p[i], p[i + 2], ben.x, ben.z); if (d < (t === 2 ? 430 : 230)) yak.push({ k: t + ':' + Math.round(p[i]) + ',' + Math.round(p[i + 2]), x: p[i], y: p[i + 1], z: p[i + 2], a: p[i + 3], t, ek: p[i + 5], d }); } }
  yak.sort((a, b) => a.d - b.d);
}
const tohum = (x, z) => { let s = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 * 2147483647 | 0 || 7; return () => (s = s * 48271 % 2147483647) / 2147483647; };
const bos = (x, z, r = .4) => !OYUN.temas(x, z, r) && !OYUN.asfalt(x, z);
const HALK = { 1: [['okgyz', 5], ['okoglan', 5], ['ayal', 1.4]], 2: [['talypgyz', 5], ['talyp', 5]], 3: [['ayal', 4], ['ene', 3], ['yasuly', 2], ['erkek', 3], ['gyz', 2], ['erkek2', 2]], 4: [['ene', 2], ['yasuly', 3], ['erkek', 2], ['ayal', 2], ['gyz', 2]], 5: [['okgyz', 4], ['okoglan', 4], ['ayal', 2]], d: [['ayal', 3], ['gyz', 2], ['talyp', 2], ['talypgyz', 3], ['erkek', 2], ['ene', 2], ['okoglan', 1], ['yasuly', 1]], y: [['erkek', 4], ['erkek2', 3], ['ayal', 4], ['gyz', 3], ['talyp', 2], ['talypgyz', 3], ['ene', 2], ['yasuly', 2], ['erkek3', 1], ['okgyz', 1], ['okoglan', 1]] };
const topar = new Map(); // nokat -> {q, L}
function toparKur(q) {
  const r = tohum(q.x, q.z), L = [], ek = q.ek, X = q.x, Z = q.z; let n = 0, rad = 3;
  if (q.t === 2) n = r() < .25 ? 0 : 1 + r() * 3 | 0; else if (q.t === 13) { n = 2 + r() * 3 | 0; rad = 3.5; } else if (q.t === 14) { n = [0, 4, 4, 6, 2, 4][ek] + r() * 2.4 | 0; rad = [0, 5, 5, 8, 5, 5][ek]; } else if (q.t === 17) n = 1;
  if (q.t === 3 && r() < .3) { const s = Math.sin(q.a), c = Math.cos(q.a), a = adam(boyunca(r(), HALK[4]), X, Z, Math.atan2(-c, -s), 'otur', r); a.by = 1; L.push(a); }
  for (let i = 0; i < n; i++) for (let d = 0; d < 6; d++) {
    let x, z; if (q.t === 2) { const u = (i - (n - 1) / 2) * 1.25 + (r() - .5) * .5, v = 1.1 + r() * .5; x = X - Math.sin(q.a) * u + Math.cos(q.a) * v; z = Z + Math.cos(q.a) * u + Math.sin(q.a) * v; } else { const a = r() * 6.283, w = (.35 + .65 * r()) * rad; x = X + Math.cos(a) * w; z = Z + Math.sin(a) * w; }
    if (!bos(x, z)) continue; const cocuk = q.t === 13 || q.t === 14 && ek === 5, a = adam(q.t === 17 ? 'polis' : q.t === 2 ? boyunca(r(), HALK.d) : boyunca(r(), HALK[q.t === 13 ? 5 : ek]), x, z, r() * 6.283, 'dur', r); if (cocuk && a.ad !== 'ayal') a.by = .74 + r() * .12;
    if (q.t === 2) { a.h = Math.atan2(-Math.cos(q.a + (r() - .5) * .8), -Math.sin(q.a + (r() - .5) * .8)); a.kl = r() < .3 ? 'telefon' : 'dur'; }
    else if (cocuk && a.ad !== 'ayal') { if (r() < .6) a.aylaw = { x, z, r: 1.4 + r() * 2.2, w: (r() < .5 ? 1 : -1) }; else a.kl = 'boks'; }
    else if (q.t === 14 && r() < (ek === 3 || ek === 4 ? .62 : .4)) { const b = r() * 6.283, l = 7 + r() * 14; let k = 0; while (k < l && bos(x + Math.cos(b) * k, z + Math.sin(b) * k)) k += 1; if (k > 4) { a.yol = [[x, z], [x + Math.cos(b) * (k - 1.5), z + Math.sin(b) * (k - 1.5)]]; a.i = 1; a.v = .85 + r() * .4; } }
    else if (q.t === 14) { const o = L.find(b => !b.yol && !b.es && b.kl === 'dur' && uz(b.x, b.z, x, z) < 6); if (o) { a.x = o.x + Math.cos(o.t) * 1.15; a.z = o.z + Math.sin(o.t) * 1.15; if (bos(a.x, a.z)) { a.es = o; o.es = a; a.kl = 'geples'; o.kl = r() < .5 ? 'geples' : 'dur'; a.h = Math.atan2(-(o.x - a.x), -(o.z - a.z)); o.h = a.h + Math.PI; } else { a.x = x; a.z = z; } } else if (r() < .25) a.kl = 'telefon'; }
    L.push(a); break;
  }
  return { q, L, ses: 4 + r() * 8 };
}
function toparlar(dt) {
  if ((yakT -= dt) <= 0) {
    yakT = .6; yakynlar(); let n = 0; const gor = new Set(); for (const q of yak) { if (q.t === 11 || q.d > (q.t === 3 ? 60 : 180) || q.t !== 3 && ++n > 14) continue; gor.add(q.k); const g = topar.get(q.k); if (g) g.q.d = q.d; else topar.set(q.k, toparKur(q)); }
    for (const [k, g] of topar) if (!gor.has(k) && uz(g.q.x, g.q.z, ben.x, ben.z) > 200) topar.delete(k);
  }
  for (const g of topar.values()) {
    const d = uz(g.q.x, g.q.z, ben.x, ben.z), q = g.q; if (q.t === 14 && q.ek === 3 && d < 90) SES.cevre.bazar = Math.max(SES.cevre.bazar || 0, .55 * (1 - d / 90)); if ((q.t === 13 || q.t === 14 && (q.ek === 1 || q.ek === 5)) && d < 60) SES.cevre.caga = Math.max(SES.cevre.caga || 0, .4 * (1 - d / 60));
    if (q.t === 14 && q.ek === 3 && d < 34 && dt && (g.ses -= dt) < 0) { g.ses = 13 + rnd() * 12; if (!SES.gurle()) SES.diz([['satyjy', sec(['gawun', 'corek', 'gok', 'haly']), .8]]); }
    for (let i = g.L.length - 1; i >= 0; i--) { const a = g.L[i]; if (a.gitdi) { g.L.splice(i, 1); continue; } durmus(a, dt); }
  }
}
function durmus(a, dt) {
  const kd = gac(a, dt);
  if (!kd && dt) {
    if (a.aylaw) { const q = a.aylaw; a.ac = (a.ac || 0) + dt * 2.5 / q.r * q.w; const x = q.x + Math.cos(a.ac) * q.r, z = q.z + Math.sin(a.ac) * q.r; a.h = Math.atan2(-(x - a.x), -(z - a.z)); a.x = x; a.z = z; a.kl = 'ylga'; a.t += dt * .8; }
    else if (a.yol) { if (a.bek > 0) { a.bek -= dt; a.t += dt; } else if (git(a, a.yol[a.i][0], a.yol[a.i][1], a.v, dt)) { a.i ^= 1; a.bek = 1.5 + rnd() * 5; a.kl = rnd() < .3 ? 'telefon' : 'dur'; } }
    else if (!a.bas) a.t += dt;
  } else if (kd) { a.t += dt * 1.2; const kl = a.kl; a.kl = 'ylga'; ciz(a); a.kl = kl; return; }
  ciz(a);
}

/* ---------- Pyýadalar: ýanýoda boýunça ýöreýän az sanly adam ---------- */
let gezgin = [], gezT = 0;
function gezEkle(e, yon, u, yan, ad, X, Z) { YOL.yolda(e, yon, u, yan, O); const a = adam(ad, O[0], O[1], Math.atan2(-O[2], -O[3]), 'yore'); a.e = e; a.yon = yon; a.u = u; a.yan = yan; a.v = 1.05 + rnd() * .4; if (X !== undefined) { a.ox = X - a.x; a.oz = Z - a.z; } gezgin.push(a); return a; }
function gezDog(ilk) {
  const L = []; YOL.yakin(ben.x, ben.z, 150, e => { if (e.rk > 0 && e.rk < 6 && !e.kot && e.L > 24 && !e.gobek) L.push(e); }); if (!L.length) return;
  for (let d = 0; d < 5; d++) { const e = sec(L), yon = rnd() < .5 ? 1 : -1, u = 4 + rnd() * (e.L - 8), yan = (rnd() < .5 ? 1 : -1) * (e.w / 2 + 1.7 + rnd() * 1.4); YOL.yolda(e, yon, u, yan, O); const x = O[0], z = O[1], m = uz(x, z, ben.x, ben.z); if (m > 150 || m < (ilk ? 12 : 45)) continue; if (!ilk && m < 95 && ((x - ben.x) * -Math.sin(OYUN.kamH) + (z - ben.z) * -Math.cos(OYUN.kamH)) / m > .5) continue; if (!OYUN.sektorBul(x, z) || !bos(x, z, .5)) continue; const a = gezEkle(e, yon, u, yan, boyunca(rnd(), HALK.y)); if (rnd() < .12) { a.supur = 1; a.ad = sec(['ayal', 'ene']); a.yan = Math.sign(yan) * (e.w / 2 + .7); a.kl = 'supur'; } return; }
}
function gezginler(dt, ilk) {
  const en = C.kalite.adam > 24 ? 9 : 7; if (dt && (gezT -= dt) <= 0 || ilk) { gezT = .7; gezgin = gezgin.filter(a => uz(a.x, a.z, ben.x, ben.z) < 185); for (let i = ilk ? 16 : 1; i > 0 && gezgin.length < en; i--) gezDog(ilk); }
  for (const a of gezgin) {
    const kd = gac(a, dt); if (dt && !kd) { if (a.supur) a.t += dt; else { a.u += a.v * dt; if (a.u > a.e.L - 2) { a.yon = -a.yon; a.yan = -a.yan; a.u = 2; } YOL.yolda(a.e, a.yon, a.u, a.yan, O); a.h += sar(Math.atan2(-O[2], -O[3]) - a.h) * Math.min(1, dt * 6); a.x = O[0]; a.z = O[1]; a.kl = 'yore'; a.t += dt * a.v / 1.25; if ((a.dT = (a.dT || 0) + dt) > .5) { a.dT = 0; if (!a.ox && OYUN.temas(a.x + O[2], a.z + O[3], .3)) { a.yon = -a.yon; a.yan = -a.yan; a.u = a.e.L - a.u; } } } } else if (kd) { a.t += dt * 1.2; a.kl = 'ylga'; }
    ciz(a); if (!kd && a.supur) a.kl = 'supur';
  }
}

/* ---------- Awtobuslar ---------- */
const DY = new Map(); let otoT = 1; // duralga -> {e, yon, u}
function duralga(q) {
  if (DY.has(q.k)) return DY.get(q.k); const b = YOL.enYakin(q.x, q.z, { r: 34, rk: 2 }); let o = null;
  if (b && !b.e.kot && b.e.L > 40) { YOL.yer(b.e, b.s, 0, O); const sg = (q.x - O[0]) * -O[3] + (q.z - O[1]) * O[2] > 0 ? 1 : -1, yon = b.e.tek ? 1 : sg; if (!b.e.tek || sg > 0) o = { e: b.e, yon, u: yon > 0 ? b.s : b.e.L - b.s, q }; } DY.set(q.k, o); return o;
}
function awtobuslar(dt) {
  if (!dt) return; const A = YOL.A.filter(c => c.oto);
  if ((otoT -= dt) <= 0) { otoT = 4; if (A.length < 2) { const B = FILO.bul('otobus'); if (B && B.d) for (const q of yak) { if (q.t !== 2 || q.d < 45) continue; const d = duralga(q); if (!d || d.u < 30 || A.some(c => c.e === d.e)) continue; const u = Math.max(12, d.u - 60 - rnd() * 90); YOL.yolda(d.e, d.yon, u, 0, O); const m = uz(O[0], O[1], ben.x, ben.z), on = ((O[0] - ben.x) * -Math.sin(OYUN.kamH) + (O[1] - ben.z) * -Math.cos(OYUN.kamH)) / m; if (m < 60 || m < 150 && on > .4 || YOL.A.some(c => uz(c.x, c.z, O[0], O[1]) < 22)) continue; YOL.ekle(B, d.e, d.yon, u, YOL.seritSay(d.e) - 1, { oto: 1 }); break; } } }
  for (const c of A) {
    if (c.faz) { duralgada(c, dt); continue; }
    if (c.durak && (c.durak.e !== c.e || c.durak.u < c.u - 5)) c.durak = null;
    if (!c.durak && !c.ic) for (const q of yak) { if (q.t !== 2 || q.k === c.sonD) continue; const d = duralga(q); if (d && d.e === c.e && d.yon === c.yon && d.u > c.u + 9 && d.u < c.e.L - 6) { c.durak = { e: d.e, u: d.u + 4.6, q }; break; } }
    if (c.durak && c.v < .25 && Math.abs(c.durak.u - c.u) < 5) { c.faz = 'ac'; c.t = 0; }
  }
}
function duralgada(c, dt) {              // gapylar açylýar: düşýänler, münýänler
  c.t += dt; c.v = 0; const q = c.durak && c.durak.q, g = q && topar.get(q.k), ses = Math.max(0, 1 - c.d / 70);
  if (c.faz === 'ac') { if (c.t < .5) return; c.faz = 'mun'; c.t = 0; SES.cal('gapy', .5 * ses); c.dusen = 1 + rnd() * 2.4 | 0; c.mun = g ? g.L.filter(a => !a.gitdi) : []; }
  if (c.dusen > 0 && c.t > .7 + (3 - c.dusen) * 1.1) { c.dusen--; const p = kapi(c, 1, -.6), d = c.durak; if (d) gezEkle(c.e, rnd() < .5 ? 1 : -1, 1, 1, boyunca(rnd(), HALK.d), p[0], p[1]); const a = gezgin[gezgin.length - 1]; if (d && a) { const yon = a.yon; a.yan = (yon === c.yon ? 1 : -1) * (c.e.w / 2 + 2.1 + rnd()); a.u = yon === c.yon ? c.u - 3 : c.e.L - c.u + 3; YOL.yolda(a.e, yon, a.u, a.yan, O); a.x = O[0]; a.z = O[1]; a.ox = p[0] - a.x; a.oz = p[1] - a.z; } }
  if (c.mun) c.mun.forEach((a, i) => { if (a.gitdi || c.t < .6 + i * 1.2) return; a.bas = 1; const p = kapi(c, 1, c.T.yb - 1.3); if (git(a, p[0], p[1], 1.4, dt)) a.gitdi = 1; });
  if (c.t > 7 && (!c.mun || c.mun.every(a => a.gitdi)) || c.t > 15) { if (c.d < 34 && !SES.gurle()) SES.diz([['yol', 'awtobus', .7]]); SES.cal('gapy', .5 * ses); if (c.mun) c.mun.forEach(a => { a.bas = 0; }); c.faz = null; c.mun = null; c.sonD = q && q.k; c.durak = null; }
}

/* ---------- Barmaly ýerler ---------- */
const YER = { berkarar: ['Berkarar söwda merkezi', 2214, 1216], wokzal: ['Aşgabat wokzaly', 4489, -4180], uni: ['Türkmen döwlet uniwersiteti', 4208, -3145], olimp: ['Olimpiýa şäherçesi', 2587, -31], howa: ['Aşgabat howa menzili', 2375, -8420], alem: ['Älem merkezi', -4029, 1010], park: ['1-nji park', 3989, -3768], awto: ['Awtomenzil', 2272, -4519], erteki: ['Ertekiler dünýäsi', 2411, -1881], bagt: ['Bagt köşgi', -378, -2269], gulustan: ['Gülüstan bazary', 3117, -4062], teke: ['Teke bazary', 2217, -4251], paytagt: ['Paýtagt bazary', 3445, 132], metjit: ['Ärtogrul Gazy metjidi', 4741, -3100], garassyz: ['Garaşsyzlyk binasy', 3271, 2862], sirk: ['Döwlet sirki', 1872, -5480], baydak: ['Baş baýdak', 552, 1890], bitarap: ['Bitaraplyk binasy', -1013, 2385], konst: ['Konstitusiýa binasy', -2174, 1006],
  myhman: ['Oguzkent oteli', 2345, -2655], otel: ['Çandybil oteli', 2226, 2678], derman: ['Dermanhana', 1277, -4298], hassaS: ['Aşgabat şäher hassahanasy', -1198, -5743], corek: ['Çörek dükany', 4637, -3322], d1: ['Arkaç söwda merkezi', 5044, -3184], d2: ['Nurana market', 5650, -3067], d3: ['Toýly market', 5498, -2287],
  m52: ['52-nji orta mekdep', 3252, 596], m20: ['30-njy orta mekdep', 2200, 137], m4: ['4-nji orta mekdep', 2287, -3045], bilim: ['Bilim ministrligi', -2574, 1143], par2: ['Parahat 2/3', 3619, 447], par7: ['Parahat 7/3', 5662, 774], par5: ['Parahat 5', 4931, -378], hoA: ['Howdan A', 4973, -1257], etr: ['5/1 etrap', 5512, -2019], gurtly: ['Gurtly', -2133, -7630], kosi: ['Köşi', -270, -6856], nahar: ['Lezzetli tagamlar', 3322, 1480],
  haly: ['Türkmen haly muzeýi', 2888, -2097], mukam: ['Mukamlar merkezi', 3351, 3046], toy: ['Älem toý mekany', -312, -2347], teatr: ['Mollanepes adyndaky teatr', 3901, -4157], atcy: ['Ahalteke atçylyk merkezi', 4025, -5332], ulag: ['Ulag we aragatnaşyk instituty', 5708, -382], kino: ['Türkmenfilm', 5411, -520], dasary: ['Daşary işler ministrligi', -2754, 1142], zemin: ['Zemin binasy', 3802, 1100], dowamat: ['Dowamat binasy', 3900, -560], jebis: ['Jebislik binasy', 3911, -1850], osus: ['Ösüş binasy', 4116, -2570], erkana: ['Erkanalyk binasy', 4651, -3490] };
const POLIS = [['Köpetdag etrap polisiýa bölümi', 1564, -1016], ['Bagtyýarlyk etrap polisiýa bölümi', 910, -4672], ['Polisiýa bölümi', 3535, -3690], ['Polisiýa bölümi', 3259, -85], ['Polisiýa bölümi', 4366, 371], ['Polisiýa bölümi', 2448, -6337], ['Polisiýa bölümi', 6105, -1805]];
const HASSA = [['Kardiologiýa merkezi', 1701, -3990], ['Aşgabat şäher hassahanasy', -1198, -5743], ['A. Nyýazow adyndaky hassahana', 6431, -386], ['Fiziologiýa merkezi', 4619, -3659], ['Newrologiýa merkezi', 873, 3027]];
const VR = new Map();
function varis(ad, x, z) {
  const k = x + ',' + z; if (VR.has(k)) return VR.get(k); const duz_ = q => !q.e.kot && !q.e.gobek && q.e.rk < 7 && q.s > 6 && q.s < q.e.L - 6, b = [[130, 2], [200, 1], [420, 2], [600, 1]].reduce((a, q) => a || YOL.varislar(x, z, q[0], q[1]).find(duz_), null); if (!b) return null; YOL.yer(b.e, b.s, 0, O); const yon = b.e.tek ? 1 : (x - O[0]) * -O[3] + (z - O[1]) * O[2] > 0 ? 1 : -1, g = OYUN.gyra({ e: b.e, s: b.s, yon }, 1.7); g.ad = ad; VR.set(k, g); return g;
}
HAYAT.varis = k => varis(...YER[k]); HAYAT.YER = YER; HAYAT.noktaV = varis;
const yakyny = (L, en) => { const Q = L.map(q => [q, uz(q[1], q[2], ben.x, ben.z)]).filter(q => q[1] > en).sort((a, b) => a[1] - b[1]); return Q.length ? Q[0][0] : L[0]; };
function yerSay(k) { if (k === 'mekdep') { const L = ((ARAY.adlar || {}).yer || []).filter(q => /Orta Mekdep/.test(q[0])).map(q => [q[0].replace(/^.*?(\d+-[a-z]+ Orta Mekdep).*$/, '$1').replace('Orta Mekdep', 'orta mekdep'), q[2], q[3]]); if (L.length) return varis(...yakyny(L, 650)); k = 'uni'; } if (k === 'hassa') return varis(...yakyny(HASSA, 700)); if (k === 'polis') return varis(...yakyny(POLIS, 600)); return varis(...YER[k]); }
const ugur = v => { const b = YOL.enYakin(ben.x, ben.z, { h: ben.h, y: ben.y, r: 260, rk: 0 }), R = b && YOL.rota(b, [{ e: v.e, s: v.s }]); return R ? R.L : uz(v.x, v.z, ben.x, ben.z) * 1.3; };
/* ýoluň gyrasyndaky boş ýer: r0..r1 aralykda, mümkin bolsa öňde */
function* gyraAra(r0, r1, on, zl = 1, tiz) {   // tiz: diňe gysga ýoldan barylýan ýer (garşy tarap däl); her ýol gözleginden soň dynç alýar
  const L = [], fx = -Math.sin(ben.h), fz = -Math.cos(ben.h); YOL.yakin(ben.x, ben.z, r1, e => { if (e.rk >= 2 && e.rk < 6 && (tiz || !e.kot) && e.L > 46 && !e.gobek && !e.bag && YOL.seritSay(e) >= zl) L.push(e); });
  for (let d = 0; d < 26 && L.length; d++) { const e = sec(L), yon = e.tek || rnd() < .5 ? 1 : -1, u = 18 + rnd() * (e.L - 36); YOL.yolda(e, yon, u, e.w / 2 + .95, O); const x = O[0], z = O[1], m = uz(x, z, ben.x, ben.z); if (m < r0 || m > r1 || e.kot && Math.abs(O[4]) > .02 || d < 15 && ((x - ben.x) * fx + (z - ben.z) * fz) / m < on || d < 9 && O[2] * fx + O[3] * fz < .2) continue; if (!OYUN.sektorBul(x, z) || !bos(x, z, .5)) continue; const p = { x, z, dx: O[2], dz: O[3], e, yon, s: yon > 0 ? u : e.L - u, h: Math.atan2(O[2] * .8 - O[3] * .6, O[3] * .8 + O[2] * .6), kot: 0 }; if (tiz || d < 18) { const L = ugur(p); yield; if (L > m * 1.4 + 80) continue; } return p; }
  return null;
}
const gyraTap = (...a) => { const g = gyraAra(...a); let r; do r = g.next(); while (!r.done); return r.value; };

/* ---------- Müşderiler ---------- */
const MOD = { yigit: ['talyp', 'erkek', 'erkek2'], gyz: ['talypgyz', 'gyz'], ayal: ['ayal', 'ene'], yasuly: ['yasuly'] };
const GIT = { yigit: ['berkarar', 'wokzal', 'uni', 'olimp', 'howa', 'alem', 'park', 'awto'], gyz: ['berkarar', 'uni', 'park', 'erteki', 'bagt', 'gulustan', 'wokzal', 'howa'], ayal: ['gulustan', 'teke', 'mekdep', 'hassa', 'berkarar', 'paytagt', 'wokzal', 'erteki'], yasuly: ['teke', 'metjit', 'hassa', 'wokzal', 'garassyz', 'gulustan', 'sirk', 'awto'] };
let garasyan = [], garT = 0, gozleg = null, tapSan = 0, y = null, dusen = []; // y: häzirki ýolagçy
const bosmu = () => !y && !HAYAT.is || !y && HAYAT.is && HAYAT.is.id === 'm1';
function musderiDog(p) {
  tapSan = p ? 0 : tapSan + 1; if (!p || garasyan.some(m => uz(m.x, m.z, p.x, p.z) < 110)) return; const m1 = !K.is.m1, tip = boyunca(rnd(), [['yigit', 3], ['gyz', 3], ['ayal', 3], ['yasuly', m1 ? 0 : 2]]), a = adam(sec(MOD[tip]), p.x, p.z, p.h, 'el');
  /* ýakyn ýerler köpräk: ýol gaty uzak bolmasyn; ilkinji müşderi iň ýakyn iki ýeriň birine barýar */
  const L = GIT[tip].map(k => [k, yerSay(k)]).filter(q => q[1]).map(q => [q, uz(q[1].x, q[1].z, p.x, p.z)]).filter(q => q[1] > 650 && q[1] < 9500); if (!L.length) return; if (m1) { L.sort((a, b) => a[1] - b[1]); L.length = Math.min(L.length, 2); } a.tip = tip; const s = boyunca(rnd(), L.map(q => [q[0], Math.pow(600 + q[1], -1.5)])); a.yer = s[0]; a.v = s[1]; a.p = p; a.teklif = rnd() < .45 ? 10 : rnd() < .62 ? 15 : 20; garasyan.push(a);
}
function kart(m) {
  ARAY.sor({ bas: m.v.ad, soz: '«' + SES.yazgy(m.tip, m.soz) + '»', mag: `Ýol ${ARAY.uzYaz(m.L)}.${m.teklif < 20 ? ' Adaty baha 20 manat.' : ''}`, sec: [[`Kabul et: ${m.teklif} manat`, () => kabul(m), true], ['Ret et', () => ret(m)]] });
}
function geples(m) {
  y = HAYAT.musderi = m; m.faz = 'sor'; m.kl = 'geples'; OYUN.kilit = true; const g = m.tip; m.L = ugur(m.v); m.soz = m.teklif === 10 ? 'on' : m.teklif === 15 ? 'onbas' : 'yig'; SES.diz([[g, 'sal'], [g, 'y_' + m.yer], [g, m.soz]]); if (m.teklif < 20) m.hay = SES.uz(g, 'sal') + SES.uz(g, 'y_' + m.yer) + .4; kart(m);
}
function kabul(m) { ARAY.sorYap(); SES.diz([[m.tip, 'sag']]); garasyan = garasyan.filter(q => q !== m); m.hay = null; m.faz = 'mun'; mundur([m], () => { m.faz = 'yol'; m.t = 0; m.gork = m.way = m.ber = m.owa = m.as = 0; m.sab = m.L / 8.5 + 45; OYUN.kilit = false; OYUN.hedefKoy({ x: m.v.x, z: m.v.z, r: 20, ad: m.v.ad, kot: m.v.kot }); }); }
function ret(m) {
  const g = m.tip, r = rnd(); if (!m.sorag && m.teklif < 20 && r < .8) { m.sorag = 1; if (r < .5) { m.teklif += 5; m.soz = m.teklif === 15 ? 'ek15' : 'ek20'; } else m.soz = 'yok'; m.kl = 'hayys'; m.hay = null; SES.diz([[g, m.soz]]); kart(m); return; }
  ARAY.sorYap(); SES.diz([[g, 'ret']]); m.kl = 'dur'; m.gecen = 1; m.bek = 6; y = HAYAT.musderi = null; OYUN.kilit = false;
}
/* L adamlar ulaga münýär / ulagdan düşýär */
let munyan = [], munF = null, munT = 0;
function mundur(L, f) { munyan = L; munF = f; munT = 0; L.forEach((a, i) => { a.faz2 = 0; a.gapy = i; }); }
function dusur(L) { L.forEach((a, i) => { const s = i % 2 && L.length > 1 && !ben.kot ? 1 : 1, p = kapi(ben, s, -.35 - (i > 1 ? .5 : 0)), b = YOL.enYakin(ben.x, ben.z, { h: ben.h, r: 60, y: ben.y }); a.x = p[0]; a.z = p[1]; a.ox = a.oz = 0; a.gidT = -i * .7; a.kl = 'dur'; const fx = -Math.sin(ben.h), fz = -Math.cos(ben.h); a.git = b ? null : [p[0] - fz * 5, p[1] + fx * 5]; if (b) { const yon = b.yon, w = b.e.w / 2 + 2 + rnd(), u = sinir(yon > 0 ? b.s : b.e.L - b.s, 2, b.e.L - 2); YOL.yolda(b.e, yon, u, w, O); a.git = [O[0] + fx * 3, O[1] + fz * 3]; a.sonra = [b.e, yon, u, w]; } dusen.push(a); }); SES.cal('gapy', .7); }
function musderiler(dt) {
  if (dt && (garT -= dt) <= 0) { garT = 1.3; garasyan = garasyan.filter(m => m === y || uz(m.x, m.z, ben.x, ben.z) < 520); if (bosmu() && !(pol && pol.faz !== 'garas') && garasyan.filter(m => !m.gecen).length < 3) { const ilk = !garasyan.length && tapSan < 4; gozleg = gyraAra(ilk ? 70 : 130, ilk ? 190 : 400, .3, 1, true); } }
  if (gozleg) { const r = gozleg.next(); if (r.done) { gozleg = null; if (bosmu()) musderiDog(r.value); } } // her kadrda bir ýol gözlegi
  for (const m of garasyan) {
    if (m === y) { if (m.faz === 'sor') { bak(m, ben.x, ben.z, dt); if (m.hay > 0 && (m.hay -= dt) <= 0) m.kl = 'hayys'; m.t += dt; } ciz(m); continue; }
    const kd = gac(m, dt), d = uz(m.x, m.z, ben.x, ben.z); if (!kd) m.t += dt; if (m.gecen) { if (m.bek > 0 && (m.bek -= dt) <= 0) m.kl = 'el'; } else if (d < 60 && ben.v < 14) bak(m, ben.x, ben.z, dt);
    if (kd) { m.kl2 = m.kl; m.kl = 'ylga'; ciz(m); m.kl = m.kl2; } else ciz(m);
    if (!m.gecen && bosmu() && OYUN.mod === 'oyun' && !OYUN.kilit && d < 9.5 && Math.abs(ben.v) < 1.1 && Math.abs(ben.kot) < 1 && !(pol && pol.faz !== 'garas')) { if ((m.durT = (m.durT || 0) + dt) > .3) geples(m); } else m.durT = 0;
  }
  if (munyan.length) { munT += dt; let q = 0; munyan.forEach((a, i) => { if (a.faz2 === 2) { q++; return; } if (munT < i * .8) { ciz(a); return; } const p = kapi(ben, 1, -.35); if (a.faz2 === 0) { if (git(a, p[0], p[1], 1.55, dt)) { a.faz2 = 1; a.gt = 0; SES.cal('gapy', .7); } ciz(a); } else if ((a.gt += dt) > .55) { a.faz2 = 2; } else { a.kl = 'dur'; ciz(a); } }); if (q === munyan.length) { munyan = []; SES.cal('gapy', .6, .9); const f = munF; munF = null; if (f) f(); } }
  for (let i = dusen.length - 1; i >= 0; i--) { const a = dusen[i]; if ((a.gidT += dt) < 0) continue; if (a.gidT < .5) { a.t += dt; ciz(a); continue; } const kd = gac(a, dt); if (git(a, a.git[0], a.git[1], 1.35, dt)) { dusen.splice(i, 1); if (a.sonra) { const [e, yon, u, w] = a.sonra, b = gezEkle(e, yon, u, w, a.ad, a.x + a.ox, a.z + a.oz); b.rk = a.rk; b.by = a.by; b.h = a.h; b.t = a.t; ciz(b); } continue; } ciz(a); if (kd) a.t += dt * .5; }
  if (y && y.faz === 'yol' && dt) yolda(dt);
}
/* içinden seredilende ýolagçylar oturgyçda görünýär: erkekler öňde, aýallar we çagalar yzda */
const _yer = new T.Vector3();
function oturanlar(dt) {
  if (!OYUN.bak.ic) return; const L = y && (y.faz === 'yol' || y.faz === 'dus') ? [y] : icinde; if (!L.length) return; const Q = KABIN.yerler(OYUN.arac.t), dolu = []; if (!Q) return;
  for (const a of L) { const i = (/^(erkek|talyp$|yasuly)/.test(a.ad) ? [2, 0, 1] : [0, 1, 2]).find(k => !dolu.includes(k)); if (i === undefined) return; dolu.push(i); a.t += dt; const q = Q[i], cag = /^ok/.test(a.ad); _yer.set(q[0], cag ? q[1] - .47 : Math.min(q[1] - .47, q[3] - 1.27), q[2] - .02).applyMatrix4(OYUN.arac.o.matrix); INSAN.ekle(a.ad, _yer.x, _yer.y, _yer.z, ben.h, 'otur', a.t, a.rk, a.by, true); }
}
function yolda(dt) {
  const m = y, g = m.tip, d = uz(m.v.x, m.v.z, ben.x, ben.z), diy = a => { if (SES.gurle()) return false; SES.diz([[g, a]]); return true; }; m.t += dt; m.ara = (m.ara || 0) - dt;
  if (kms() > OYUN.nav.hiz + 24) { m.as += dt; if (m.as > 1.4 && m.ara <= 0 && diy('gork')) { m.gork++; m.ara = 22; m.as = 0; } } else m.as = 0;
  if (m.ur && diy('way')) { m.way++; m.ur = 0; m.ara = 10; }
  if (!m.owa && m.t > 32 && m.ara <= 0 && kms() < 90 && d > 500 && rnd() < dt * .08 && diy('owa')) { m.owa = 1; m.ara = 15; }
  if (!m.cal && m.t > m.sab * 1.25 && d > 400 && m.ara <= 0 && diy('cal')) { m.cal = 1; m.ara = 20; }
  if (!m.ber && d < 330 && m.gork + m.way === 0 && m.t > 30 && m.ara <= 0 && diy('ber')) m.ber = 1;
  if (d < 20 && Math.abs(ben.v) < 1.2 && Math.abs(ben.y - SEHIR.H(m.v.x, m.v.z) - (m.v.kot || 0)) < 4) {
    m.faz = 'dus'; OYUN.kilit = true; OYUN.hedefKoy(null); SES.diz([[g, 'gel']], () => { const s = m.way + m.gork ? 0 : 2 + rnd() * 4 | 0; dusur([m]); y = HAYAT.musderi = null; OYUN.kilit = false; K.taksi++; ARAY.pul(m.teklif + s); ARAY.mesaj('+' + manat(m.teklif + s), s ? `Şondan ${s} manady: gowy sürendigiňiz üçin.` : m.way ? 'Ýolagçy çaknyşykdan gorkdy.' : m.gork ? 'Ýolagçy gaty çalt sürendigiňizi aýtdy.' : 'Ýolagçy ýetirildi.', 5); if (HAYAT.is && HAYAT.is.id === 'm1') isGut(); garT = 6; });
  }
}

/* ---------- Tabşyryklar ---------- */
const TOY = ['sclass', 'lc200', 'camry'];
const CAGA = ['Ulagda çagalar bar.', 'Çagalar gorkdy.'];
const ISLER = HAYAT.isler = [
  { id: 'm1', ad: 'Ilkinji müşderi', ne: 'Ýoluň gyrasynda el galdyrýan adamy alyň we barmaly ýerine ýetiriň.', pul: 100, adim: [] },
  { id: 'm2', ad: 'Bazar harytlary', ne: 'Gülüstan bazaryndan harytlary alyp, Berkarara eltip beriň.', pul: 250, adim: [{ yer: 'gulustan', yuk: 'Harytlar ýüklendi' }, { yer: 'berkarar', yuk: 'Harytlar düşürildi' }] },
  { id: 'm3', ad: 'Otla ýetiş', ne: 'Talyby uniwersitetiň ýanyndan alyp, otla wagtynda ýetiriň.', pul: 300, adim: [{ yer: 'uni', al: ['talyp'] }, { yer: 'wokzal', dus: 1, wagt: 10.5 }] },
  { id: 'm11', ad: '52-nji mekdep', ne: 'Okuwçylary Parahat 7-den alyp, jaň kakylýança 52-nji orta mekdebe ýetiriň. Çaknyşmaň.', pul: 350, azami: 70, seresap: CAGA, adim: [{ yer: 'par7', al: ['okgyz', 'okoglan'] }, { yer: 'm52', dus: 1, wagt: 9.5 }] },
  { id: 'm4', ad: 'Toý kerweni', ne: 'Toý kerweniniň öňünden Bagt köşgüne çenli sürüň. 60 km/sag tizlikden geçmäň.', pul: 500, azami: 60, adim: [{ yer: 'yakyn', ad: 'Toý kerweni', kerwen: 1 }, { yer: 'bagt', dus: 0 }] },
  { id: 'm5', ad: 'Mekdebe', ne: 'Çagalary mekdebe äkidiň. Çaknyşman, seresap sürüň.', pul: 250, azami: 70, seresap: CAGA, adim: [{ yer: 'yakyn', ad: 'Çagalar', al: ['okgyz', 'okoglan'] }, { yer: 'mekdep', dus: 1 }] },
  { id: 'm12', ad: 'Gyzgyn palaw', ne: 'Palawy sowatman üç öýe eltip beriň.', pul: 450, adim: [{ yer: 'nahar', yuk: 'Palaw alyndy' }, { yer: 'par2', yuk: 'Palaw berildi: 1/3', wagt: 10 }, { yer: 'par5', yuk: 'Palaw berildi: 2/3', wagt: 10 }, { yer: 'hoA', yuk: 'Palaw berildi: 3/3', wagt: 10 }] },
  { id: 'm6', ad: 'Uçara ýetiş', ne: 'Ýolagçyny howa menziline wagtynda ýetiriň.', pul: 600, adim: [{ yer: 'yakyn', ad: 'Ýolagçy', al: ['erkek3'] }, { yer: 'howa', dus: 1, wagt: 13 }] },
  { id: 'm13', ad: 'El halysy', ne: 'Gymmat halylary Teke bazaryndan Haly muzeýine äkidiň. Çaknyşmaň.', pul: 350, azami: 70, seresap: ['Ulagda gymmat halylar bar.', 'Halylar zaýalandy.'], adim: [{ yer: 'teke', yuk: 'Halylar ýüklendi' }, { yer: 'haly', yuk: 'Halylar düşürildi' }] },
  { id: 'm7', ad: 'Ak mermer şäher', ne: 'Myhmanlara paýtagtyň sekiz belli ýerini görkeziň.', pul: 1200, adim: [{ yer: 'otel', al: ['erkek3', 'ayal'] }, ...['garassyz', 'baydak', 'bitarap', 'konst', 'alem', 'bagt', 'olimp', 'metjit'].map(k => ({ yer: k, gez: k }))] },
  { id: 'm16', ad: 'Näsag ene', ne: 'Enäni hassahana çalt, ýöne seresap ýetiriň.', pul: 400, seresap: ['Ulagda näsag bar.', 'Enäniň ýagdaýy agyrlaşdy.'], adim: [{ yer: 'yakyn', ad: 'Ene', al: ['ene'] }, { yer: 'hassa', dus: 1, wagt: 11 }] },
  { id: 'm8', ad: 'Derman', ne: 'Dermanhanadan dermany alyp, hassahana çalt ýetiriň.', pul: 350, adim: [{ yer: 'derman', yuk: 'Derman alyndy' }, { yer: 'hassaS', yuk: 'Derman gowşuryldy', wagt: 11.5 }] },
  { id: 'm14', ad: 'Bagşylar toýda', ne: 'Bagşylary Mukamlar merkezinden alyp, toýa wagtynda ýetiriň.', pul: 600, adim: [{ yer: 'mukam', al: ['yasuly', 'erkek', 'erkek2'] }, { yer: 'toy', dus: 1, wagt: 12 }] },
  { id: 'm9', ad: 'Täze çörek', ne: 'Gyzgyn çöregi üç dükana paýlaň.', pul: 450, adim: [{ yer: 'corek', yuk: 'Çörek ýüklendi' }, { yer: 'd1', yuk: 'Çörek düşürildi: 1/3' }, { yer: 'd2', yuk: 'Çörek düşürildi: 2/3' }, { yer: 'd3', yuk: 'Çörek düşürildi: 3/3' }] },
  { id: 'm18', ad: 'Okuw kitaplary', ne: 'Täze kitaplary ministrlikden alyp, üç mektebe paýlaň.', pul: 800, adim: [{ yer: 'bilim', yuk: 'Kitaplar ýüklendi' }, { yer: 'm20', yuk: 'Kitaplar düşürildi: 1/3' }, { yer: 'm52', yuk: 'Kitaplar düşürildi: 2/3' }, { yer: 'm4', yuk: 'Kitaplar düşürildi: 3/3' }] },
  { id: 'm23', ad: 'Garpyz ýüki', ne: 'Garpyzlary Köşiden Teke bazaryna äkidiň. 60 km/sag tizlikden geçmäň, garpyzlar ýarylar.', pul: 500, azami: 60, seresap: ['Garpyzlar ýarylyp biler.', 'Garpyzlar ýaryldy.'], adim: [{ yer: 'kosi', yuk: 'Garpyzlar ýüklendi' }, { yer: 'teke', yuk: 'Garpyzlar düşürildi' }] },
  { id: 'm19', ad: 'Gül desseleri', ne: 'Gülleri Gülüstan bazaryndan alyp, çykyş başlanýança teatra ýetiriň.', pul: 300, adim: [{ yer: 'gulustan', yuk: 'Güller alyndy' }, { yer: 'teatr', yuk: 'Güller gowşuryldy', wagt: 9 }] },
  { id: 'm21', ad: 'Unudylan sumka', ne: 'Ýolagçy sumkasyny awtomenzilde unudypdyr. Otly gidýänçä wokzala ýetiriň.', pul: 350, adim: [{ yer: 'awto', yuk: 'Sumka alyndy' }, { yer: 'wokzal', yuk: 'Sumka gowşuryldy', wagt: 10.5 }] },
  { id: 'm22', ad: 'Çapyksuwarlar', ne: 'Çapyksuwarlary wokzaldan atçylyk merkezine äkidiň.', pul: 350, adim: [{ yer: 'wokzal', al: ['erkek', 'talyp'] }, { yer: 'atcy', dus: 1 }] },
  { id: 'm25', ad: 'Synag güni', ne: 'Talyplary Gurtlydan alyp, synag başlanýança instituta ýetiriň.', pul: 800, adim: [{ yer: 'gurtly', al: ['talyp', 'talypgyz', 'talyp'] }, { yer: 'ulag', dus: 1, wagt: 13 }] },
  { id: 'm15', ad: 'Türgenler', ne: 'Türgenleri Olimpiýa şäherçesinden howa menziline ýetiriň. Uçar garaşmaýar.', pul: 900, adim: [{ yer: 'olimp', al: ['talyp', 'talypgyz', 'erkek'] }, { yer: 'howa', dus: 1, wagt: 13.5 }] },
  { id: 'm24', ad: 'Kino düşürilýär', ne: 'Kino toparyny üç ýadygärligiň ýanyna äkidiň, soňra yzyna getiriň.', pul: 900, adim: [{ yer: 'kino', al: ['erkek', 'gyz', 'erkek2'] }, { yer: 'erkana', yuk: 'Surata alyndy: 1/3' }, { yer: 'jebis', yuk: 'Surata alyndy: 2/3' }, { yer: 'zemin', yuk: 'Surata alyndy: 3/3' }, { yer: 'kino', dus: 1 }] },
  { id: 'm10', ad: 'Hormatly myhman', ne: 'Myhmany howa menzilinden otele äkidiň. Toyota Camry ýa-da ondan gymmat ulag gerek.', pul: 900, gowy: 'camry', adim: [{ yer: 'howa', al: ['erkek3'] }, { yer: 'myhman', dus: 1 }] },
  { id: 'm17', ad: 'Ýaş çatynja', ne: 'Ýaş çatynjany üç belli binanyň ýanynda surata düşürip, Bagt köşgüne getiriň. Toyota Camry ýa-da ondan gymmat ulag gerek.', pul: 1200, gowy: 'camry', azami: 70, adim: [{ yer: 'yakyn', ad: 'Ýaş çatynja', al: ['gyz', 'erkek3'] }, { yer: 'garassyz', yuk: 'Surata düşdüler: 1/3' }, { yer: 'bitarap', yuk: 'Surata düşdüler: 2/3' }, { yer: 'konst', yuk: 'Surata düşdüler: 3/3' }, { yer: 'bagt', dus: 1 }] },
  { id: 'm20', ad: 'Şäher aýlawy', ne: 'Alty nokatdan wagtynda geçiň. Saklanmak gerek däl.', pul: 1000, adim: ['zemin', 'dowamat', 'jebis', 'osus', 'erkana', 'wokzal'].map((k, i) => ({ yer: k, nok: 1, wagt: i ? 13.5 : 12 })) },
  { id: 'm26', ad: 'Döwlet myhmany', ne: 'Daşary ýurtly myhmanlary howa menzilinden Daşary işler ministrligine äkidiň. Mercedes-Benz S-Class ýa-da ondan gymmat ulag gerek.', pul: 3000, gowy: 'sclass', azami: 90, seresap: ['Ulagda hormatly myhman bar.', 'Myhman nägile boldy.'], adim: [{ yer: 'howa', al: ['erkek3', 'erkek3'] }, { yer: 'dasary', dus: 1 }] }
];
const gowymi = q => !q.gowy || OYUN.arac.t.fiyat >= FILO.bul(q.gowy).fiyat;
let icinde = [], bekleyan = [], kerwen = [];
HAYAT.isBasla = id => {
  const q = ISLER.find(o => o.id === id); if (!q || HAYAT.is) return; if (y) { ARAY.mesaj('Ulagda ýolagçy bar', 'Ilki ony barmaly ýerine ýetiriň.', 4); return; } if (pol && pol.faz !== 'garas') return;
  if (!gowymi(q)) { ARAY.mesaj('Bu işe gowy ulag gerek', `Awtosalondan ${FILO.bul(q.gowy).isim} ýa-da ondan gymmat ulag alyň.`, 6); return; }
  HAYAT.is = { id, ad: q.ad, q, no: -1, ur: 0 }; OYUN.hedefKoy(null); icinde = []; bekleyan = []; HAYAT.wagt = null; ARAY.mesaj(q.ad, q.ne, 5); if (id !== 'm1') { SES.diz([['tel', id]]); ileri(); }
};
function ileri() {
  const w = HAYAT.is, a = w.q.adim[++w.no]; if (!a) { isGut(); return; } const v = a.yer === 'yakyn' ? a.kerwen && gyraTap(230, 620, .1, 2) || gyraTap(230, 560, .1) || HAYAT.varis('park') : yerSay(a.yer); w.a = a; w.v = v; w.bar = 0; HAYAT.wagt = a.wagt ? ugur(v) / a.wagt + 25 : null;
  OYUN.hedefKoy({ x: v.x, z: v.z, r: a.gez || a.nok ? 40 : 14, ad: a.ad || v.ad, kot: v.kot }); if (a.al) bekleyan = a.al.map((ad, i) => { const g = OYUN.gyra({ e: v.e, s: v.s, yon: v.yon }, -1), b = adam(ad, g.x + g.dx * (i * 1.1 + 1), g.z + g.dz * (i * 1.1 + 1), Math.atan2(g.dz * -1, g.dx), i ? 'dur' : 'el'); return b; });
  if (a.kerwen) kerwenDur(v);
}
function isAdim(dt) {
  const w = HAYAT.is; if (!w || !w.a) return; for (const b of bekleyan) { if (!munyan.includes(b)) { gac(b, dt); b.t += dt; if (uz(b.x, b.z, ben.x, ben.z) < 50) bak(b, ben.x, ben.z, dt); ciz(b); } } if (!dt || w.bar) return; const a = w.a, v = w.v, d = uz(v.x, v.z, ben.x, ben.z);
  if (HAYAT.wagt !== null && (HAYAT.wagt -= dt) <= 0) { isYok('Wagt gutardy.'); return; }
  if (w.no > 0) { if (w.q.azami && kms() > w.q.azami + 8) { if ((w.as = (w.as || 0) + dt) > 2) { w.as = -6; w.ur++; ARAY.mesaj('Ýuwaşrak sürüň', `Rugsat berlen tizlik ${w.q.azami} km/sag. Duýduryş ${w.ur}/3`, 4, true); } } else if (w.as > 0) w.as = 0; if (w.ur >= 3) { isYok(w.q.seresap ? w.q.seresap[1] : w.q.gowy ? 'Ýolagçylar nägile boldy.' : 'Kerwen dargady.'); return; } }
  if (a.gez || a.nok) { if (d < 75) { if (a.gez) SES.diz([['gez', a.gez]]); else SES.cal('varis', .4); const s = w.q.adim.filter(q => q.gez || q.nok), n = s.indexOf(a) + 1; ARAY.mesaj(v.ad, `${n}/${s.length}`, 5); ileri(); } return; }
  if (d < 14 && Math.abs(ben.v) < 1) {
    w.bar = 1; OYUN.kilit = true; const son = () => { OYUN.kilit = false; if (HAYAT.is === w) ileri(); };
    if (a.al) mundur(bekleyan, () => { icinde = icinde.concat(bekleyan); bekleyan = []; son(); }); else if (a.yuk) { SES.cal('gapy', .7); ARAY.mesaj(a.yuk, '', 3); w.gec = [2.2, son]; } else if (a.kerwen) { w.gec = [1, () => { kerwenGit(); son(); }]; } else { if (a.dus) dusur(icinde); icinde = []; w.gec = [1.2, son]; }
  }
}
function isGut() { const w = HAYAT.is, jer = w.id === 'jer', n = K.is[w.id] ? w.q.pul / 2 : w.q.pul; if (!jer) K.is[w.id] = (K.is[w.id] || 0) + 1; HAYAT.is = null; HAYAT.wagt = null; OYUN.hedefKoy(null); ARAY.pul(n); SES.cal('varis', .7); ARAY.mesaj(jer ? 'Jerime ýapyldy' : 'Tabşyryk ýerine ýetirildi', `${w.ad}: +${manat(n)}`, 6); SES.diz([['yol', 'gut']], null, true); isT = 55; }
function isYok(s) { ARAY.mesaj('Tabşyryk ýerine ýetmedi', s + (HAYAT.is.id === 'jer' ? ' Jerime karzda galdy.' : ' Menýudan täzeden başlap bilersiňiz.'), 6, true); HAYAT.isBes(); }
HAYAT.isBes = () => { const w = HAYAT.is; if (!w) return; if (icinde.length) dusur(icinde); icinde = []; bekleyan = []; munyan = []; munF = null; HAYAT.is = null; HAYAT.wagt = null; OYUN.kilit = false; OYUN.hedefKoy(null); isT = 40; };
let isT = 90, sonIs = ''; // her täze tabşyryk bir gezek habar berilýär

/* ---------- Oýunçynyň yzy: kerwen we polisiýa şol yz bilen gelýär (her metrde bir nokat) ---------- */
let iz = [], izB = 0;
function izYaz() {
  const s = iz[iz.length - 1]; if (!s || uz(s[0], s[1], ben.x, ben.z) > 30) { iz = [[ben.x, ben.z, ben.y]]; izB = 0; return; } let d = uz(s[0], s[1], ben.x, ben.z); if (d < 1) return; const dx = (ben.x - s[0]) / d, dz = (ben.z - s[1]) / d, dy = (ben.y - s[2]) / d; for (let k = 1; k <= d; k++) iz.push([s[0] + dx * k, s[1] + dz * k, s[2] + dy * k]); if (iz.length > 1100) { iz.splice(0, 300); izB += 300; }
}
const izUc = () => izB + iz.length - 1, izNok = (s, o) => { const k = sinir(s - izB, 0, iz.length - 1), i = Math.min(iz.length - 2, Math.floor(k)), t = k - i, a = iz[Math.max(0, i)], b = iz[Math.max(0, i) + 1] || a; o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; return o; };
const pA = [0, 0, 0], pB = [0, 0, 0], pC = [0, 0, 0];
function takyp(c, ara, dt, vm) {         // yz bilen "ara" metr yzdan gelmek
  const uc = izUc(), bo = uc - c.s, hv = sinir(Math.abs(ben.v) + (bo - ara) * .5, 0, vm), v0 = c.v; c.v += sinir(hv - c.v, -8 * dt, 4.6 * dt); if (bo < ara) c.v = Math.min(c.v, Math.abs(ben.v)); c.s = Math.min(c.s + c.v * dt, uc - 4.5); koyYz(c, dt); c.fren += ((c.v < v0 - .5 * dt ? 1 : 0) - c.fren) * Math.min(1, dt * 9); return bo;
}
/* kowalamaca: polisiýa ilki ýetýär, soň adaty sürüji ýaly sürýär: öwrümde haýallaýar, uzyn ýolda 100 km/sag-dan çalt gidenok, 20 sekuntdan soň güýji (guy) kem-kemden azalýar */
function yetis(p, dt) {
  const c = p.c, uc = izUc(), bo = uc - c.s, m = Math.abs(ben.v), v0 = c.v, guy = Math.max(.4, 1 - Math.max(0, p.t - 20) / 75); if (!p.yet && (bo < 34 || p.t > 14)) p.yet = 1; izNok(c.s + 2, pA); izNok(c.s + 10, pB); izNok(c.s + 18, pC); const egri = Math.abs(sar(Math.atan2(pB[0] - pA[0], pB[1] - pA[1]) - Math.atan2(pC[0] - pB[0], pC[1] - pB[1]))) / 8;
  const hv = Math.min(p.yet ? sinir(m + (bo - 14) * .2, 0, 28 * guy) : Math.min(42, m + 8), Math.sqrt((p.yet ? 2.4 * guy : 4) / Math.max(egri, .002))); c.v += sinir(hv - c.v, -8 * dt, (p.yet ? 2.4 * guy : 4.6) * dt); if (bo < 14) c.v = Math.min(c.v, m); c.s = Math.min(c.s + c.v * dt, uc - 4.5); koyYz(c, dt); c.fren += ((c.v < v0 - .5 * dt ? 1 : 0) - c.fren) * Math.min(1, dt * 9);
}
function goryarmi(c) {                   // polisiýa bilen oýunçynyň arasynda beýik diwar barmy
  const dx = ben.x - c.x, dz = ben.z - c.z, n = Math.ceil(Math.hypot(dx, dz) / 8) || 1; let yok = false; for (let i = 0; i <= n && !yok; i++) OYUN.duvarlar(c.x + dx * i / n, c.z + dz * i / n, (ax, az, bx, bz, bey) => { if (!bey || yok) return; const ex = bx - ax, ez = bz - az, d = dx * ez - dz * ex; if (Math.abs(d) < 1e-6) return; const px = ax - c.x, pz = az - c.z, t = (px * ez - pz * ex) / d, u = (px * dz - pz * dx) / d; if (t > 0 && t < 1 && u >= 0 && u <= 1) yok = true; }); return !yok;
}
function koyYz(c, dt) { const g = c.T.dg / 2; izNok(c.s + g, pA); izNok(c.s - g, pB); let x = (pA[0] + pB[0]) / 2, z = (pA[1] + pB[1]) / 2, yy = (pA[2] + pB[2]) / 2; const l = uz(pA[0], pA[1], pB[0], pB[1]) || 1, h = l > .5 ? Math.atan2(-(pA[0] - pB[0]), -(pA[1] - pB[1])) : c.h; if (c.gir) { c.gir.t += dt / 2.2; const q = c.gir, k = sinir(q.t, 0, 1), s = k * k * (3 - 2 * k); x = q.x + (x - q.x) * s; z = q.z + (z - q.z) * s; yy = q.y + (yy - q.y) * s; if (k >= 1) c.gir = null; } const dh = sar(h - c.h); c.dir = sinir(dh * 6, -.5, .5); c.h = sar(c.h + dh * Math.min(1, dt * 9)); c.x = x; c.z = z; c.y = yy; c.ph = Math.atan2(pA[2] - pB[2], l); c.spin -= c.v * dt / c.T.r; }
const kukla = (t, x, z, h, o) => { const c = Object.assign({ no: 9e5 + rnd() * 9e4 | 0, T: t, e: { rk: 0 }, yon: 1, u: 0, k: 0, x, z, h, y: OYUN.yerY(x, z), ph: 0, v: 0, ox: 0, oz: 0, spin: 0, dir: 0, fren: 0, bekle: 0, renk: [1, 1, 1], pno: 1 + rnd() * (FILO.PN - 1) | 0, kukla: 1, d: 0 }, o); YOL.A.push(c); return c; };

/* toý kerweni: üç bezelen ulag oýunçynyň yzyndan gelýär */
async function kerwenDur(v) { await Promise.all(TOY.map(a => FILO.yukle(FILO.bul(a)))); if (!HAYAT.is || HAYAT.is.v !== v) return; kerwen = TOY.map((a, i) => { YOL.yolda(v.e, v.yon, sinir((v.yon > 0 ? v.s : v.e.L - v.s) - 9 - i * 8, 3, v.e.L - 3), v.e.w / 2 - 1.2, O); return kukla(FILO.bul(a), O[0], O[1], Math.atan2(-O[2], -O[3]), { sabit: 1, toy: i }); }); }
function kerwenGit() { kerwen.forEach((c, i) => { c.sabit = 0; c.s = izUc() - 12 - i * 11; c.gir = { x: c.x, y: c.y, z: c.z, t: 0 }; }); }
function kerwenAdim(dt) { if (!kerwen.length) return; if (!HAYAT.is || HAYAT.is.id !== 'm4') { kerwen = kerwen.filter(c => { if (uz(c.x, c.z, ben.x, ben.z) > 90) { YOL.sil(c); return false; } c.v = 0; c.sabit = 1; return true; }); return; } if (dt) kerwen.forEach((c, i) => { if (c.s !== undefined) takyp(c, 12 + i * 11, dt, 24); }); }

/* ---------- Ýol polisiýasy ---------- */
let pol = null, polT = 25, isyk = null; HAYAT.yzarda = () => !!pol && pol.faz !== 'garas' && pol.faz !== 'git'; const JERIME = as => as > 40 ? 200 : as > 20 ? 100 : 50, kes = { gor: 0, bek: 0 };
HAYAT.polis = () => pol; HAYAT.radar = () => radarDog();
function radarDog() {                    // öňümizdäki ýolda agajyň yzynda gizlenen polisiýa
  const P = FILO.bul('polis'); if (!P.d) { FILO.yukle(P); return 1; } const R = OYUN.nav.R, fx = -Math.sin(ben.h), fz = -Math.cos(ben.h), L = [], q = [0, 0, 0, 0, 0, 0];
  const ekle = (e, yon, u) => { if (e.rk < 3 || e.rk > 6 || e.kot || e.gobek || u < 24 || u > e.L - 14) return; YOL.yolda(e, yon, u, 0, q); const m = uz(q[0], q[1], ben.x, ben.z); if (m > 170 && m < 430) L.push([e, yon, u, q[0], q[1], q[2], q[3]]); };
  if (R && R.L - OYUN.nav.s > 480) { for (let s = OYUN.nav.s + 190; s < OYUN.nav.s + 420; s += 22) { const p = YOL.nok(R, s).slice(), n = YOL.nok(R, s + 4), b = YOL.enYakin(p[0], p[1], { r: 20, rk: 3, h: Math.atan2(-(n[0] - p[0]), -(n[1] - p[1])) }); if (b) ekle(b.e, b.yon, b.yon > 0 ? b.s : b.e.L - b.s); } }
  else YOL.yakin(ben.x, ben.z, 430, e => { for (const yon of e.tek ? [1] : [1, -1]) for (let u = 26; u < e.L - 14; u += 24) { const n = L.length; ekle(e, yon, u); if (L.length > n && !(q[2] * fx + q[3] * fz > .6 && ((q[0] - ben.x) * fx + (q[1] - ben.z) * fz) / uz(q[0], q[1], ben.x, ben.z) > .72)) L.pop(); } });
  if (!L.length) return 2; const ag = []; for (const s of C.sek.values()) { if (Math.abs(s.cx - ben.x) > 760 || Math.abs(s.cz - ben.z) > 760) continue; const a = s.agac; for (let i = 0; i < a.length; i += 4) { if (Math.floor(a[i + 3] / 10) === 4) continue; const x = a[i] + s.ox, z = a[i + 2] + s.oz; if (uz(x, z, ben.x, ben.z) < 470) ag.push([x, z]); } }
  for (let d = 0; d < 12 && L.length; d++) {
    const [e, yon, , X, Z, dx, dz] = L.splice(rnd() * L.length | 0, 1)[0], g = e.w / 2, A = []; for (const [x, z] of ag) { const ax = x - X, az = z - Z, on = ax * dx + az * dz, yn = ax * -dz + az * dx; if (Math.abs(on) < 34 && yn > g + .8 && yn < g + 9) A.push([Math.abs(yn - g - 2.6) + Math.abs(on) * .04, x, z, on]); }
    if (!A.length) continue; A.sort((a, c) => a[0] - c[0]);
    for (const [, ax, az, bas] of A.slice(0, 4)) {
      const ox = ax + dx * 1.15 - dz * .2, oz = az + dz * 1.15 + dx * .2; if (OYUN.asfalt(ox, oz)) continue;
      for (let k = 0; k < 24; k++) { const on = bas + 6 + (k % 8) * 3.2, yn = g + [2.2, 3.6, 5.4][k >> 3], x = X + dx * on - dz * yn, z = Z + dz * on + dx * yn; if ([-2.1, 0, 2.1].some(w => OYUN.temas(x + dx * w, z + dz * w, 1.1) || OYUN.asfalt(x + dx * w, z + dz * w)) || ag.some(w => uz(w[0], w[1], x, z) < 1.7)) continue;
        const c = kukla(P, x, z, Math.atan2(-dx, -dz), { sabit: 1 }), a = adam('polis', ox, oz, Math.atan2(dx, dz), 'radar'); pol = { faz: 'garas', c, a, e, yon, dx, dz, X: ox, Z: oz, hiz: e.hiz || 60, gez: 0 }; return 0; }
    }
  }
  return 3;
}
function polSil() { if (!pol) return; YOL.sil(pol.c); pol = HAYAT.kov = null; polT = 30 + rnd() * 35; cyralar(0); }
/* Jerime karty. Pul ýetmese iki ýol bar: karza ýazdyrmak (hasap minusa düşýär, gazanç ilki karza gidýär) ýa-da polisiýa bölümine resminama eltip işläp tölemek.
   Karz 500 manatdan geçse ulag jerime meýdançasyna äkidilýär, karz ýapylanda yzyna berilýär. */
function jerime(n, bas, gacan) { K.say.as = 0;
  const bit = (f, s = 'ak') => SES.diz(s === 'gec' ? [['polis', 'gec'], ['polis', 'ak']] : [['polis', 'ak']], () => { OYUN.kilit = false; pol && (pol.faz = 'git'); if (f) f(); }), bos = !y && !HAYAT.is, yet = K.pul >= n;
  const tole = () => { ARAY.sorYap(); ARAY.pul(-n); ARAY.mesaj('Jerime tölendi: ' + manat(n), '', 5); bit(); };
  const karz = () => { ARAY.sorYap(); ARAY.pul(-n); if (bos && K.pul <= -500 && K.sec !== 'vaz2107' && !K.tut) tutul(); else ARAY.mesaj('Jerime karza ýazyldy: ' + manat(n), 'Gazanjyňyz ilki karza gidýär.', 6, true); bit(); };
  const isle = () => { ARAY.sorYap(); ARAY.pul(-n); bit(() => { const q = { ad: 'Jerime işi', pul: n, adim: [{ yer: 'polis', yuk: 'Resminamalar gowşuryldy', wagt: 8 }] }; HAYAT.is = { id: 'jer', ad: q.ad, q, no: -1, ur: 0 }; OYUN.hedefKoy(null); ARAY.mesaj(q.ad, 'Resminamalary polisiýa bölümine eltip beriň, jerime ýapylýar.', 7); ileri(); }); };
  const sora = () => { if (rnd() < .3) { ARAY.sorYap(); ARAY.mesaj('Jerimesiz goýberildi', 'Ýuwaş sürüň.', 4); bit(null, 'gec'); } else { SES.diz([['polis', 'yok']]); kart(1); } };
  const kart = s => ARAY.sor({ bas: 'Ýol polisiýasy', soz: bas, mag: 'Jerime ' + manat(n) + (yet ? '' : K.pul < 0 ? '. Karzyňyz bar: ' + manat(-K.pul) : '. Puluňyz ýetmeýär: ' + manat(K.pul)), pol: true, sec: yet ? [['Töle', tole, true], ...s ? [] : [['Haýyş et', sora]]] : [...bos && K.pul - n < -1000 && K.sec === 'vaz2107' ? [] : [['Karza ýaz', karz]], ...bos ? [['Işläp töle', isle]] : []] }); kart(gacan);
}
async function tutul() { const t = FILO.bul(K.sec); K.tut = K.sec; K.sec = 'vaz2107'; OYUN.sakla(); ARAY.gara(true); await new Promise(f => setTimeout(f, 450)); await OYUN.ulagSec('vaz2107'); FILO.belgim(K.belgi); ARAY.gara(false); ARAY.mesaj(t.isim + ' jerime meýdançasyna äkidildi', 'Karzy ýapsaňyz, yzyna berilýär.', 8, true); }
function polis(dt) {
  if (!pol) { if (dt && (polT -= dt) <= 0) { polT = 5; if (OYUN.mod === 'oyun' && !OYUN.kilit && !(HAYAT.is && HAYAT.is.no < 1) && !(y && y.faz !== 'yol')) radarDog(); } return; }
  const p = pol, a = p.a, c = p.c, d = uz(p.X, p.Z, ben.x, ben.z), rx = ben.x - p.X, rz = ben.z - p.Z, on = rx * p.dx + rz * p.dz, yn = rx * -p.dz + rz * p.dx, v = kms(); a.t += dt; c.d = uz(c.x, c.z, ben.x, ben.z);
  if (p.faz === 'garas') {
    a.kl = d < 190 ? 'radar' : 'dur'; if (!dt) { ciz(a); return; } const ay = ben.vx * p.dx + ben.vz * p.dz > Math.abs(ben.v) * .7;
    if (ay && on > -95 && on < -7 && Math.abs(yn) < p.e.w + 7 && Math.abs(ben.kot) < 1.5 && v > p.hiz + 9) { p.vy = Math.max(p.vy || 0, v); if (on > -62) { p.faz = 'sakla'; p.t = 0; SES.cal('duduk', .8); SES.diz([['polis', 'sakla']]); ARAY.mesaj('Ýol polisiýasy: saklanyň!', `Tizligiňiz ${Math.round(p.vy)} km/sag, rugsat berlen tizlik ${p.hiz}.`, 6, true); } }
    if (on > 60 || d > 520) { if ((p.gez += dt) > 1 && c.d > 90) { polSil(); return; } } else p.gez = 0; gac(a, dt); ciz(a); return;
  }
  if (p.faz === 'sakla') {
    p.t += dt; YOL.yolda(p.e, p.yon, 0, 0, O); const gx = p.X + p.dz * 2.2, gz = p.Z - p.dx * 2.2; if (d < 70 && on < 6) { git(a, gx, gz, 3, dt) && bak(a, ben.x, ben.z, dt); a.kl = 'sakla'; } ciz(a);
    if (Math.abs(ben.v) < 1 && on > -90 && on < 95) { p.faz = 'gel'; p.t = 0; OYUN.kilit = true; if (d > 34) { const q = kapi(ben, -1, -ben.yb - 9); if (!OYUN.temas(q[0], q[1], .4)) { a.x = q[0]; a.z = q[1]; a.ox = a.oz = 0; } } return; }
    if (on > 95 || d > 170 || p.t > 16 && Math.abs(ben.v) > 3) kowala(p); return;
  }
  if (p.faz === 'gel') {
    const q = kapi(ben, -1, .35); if (git(a, q[0], q[1], p.kow ? 2.4 : 3.2, dt)) { bak(a, ben.x, ben.z, dt); a.kl = 'geples'; if (!p.soz) { p.soz = 1; const as = p.vy - p.hiz, n = p.kow ? 300 : JERIME(as); SES.diz(p.kow ? [['polis', 'gacdy']] : [['polis', 'sal'], ['polis', 'asdy'], ['polis', 'c' + n]]); jerime(n, p.kow ? SES.yazgy('polis', 'gacdy') : `Siz ${p.hiz} km/sag çäkli ýolda ${Math.round(p.vy)} km/sag tizlikde sürdüňiz.`, p.kow); } } ciz(a); return;
  }
  if (p.faz === 'git') { const q = kapi(c, -1, .35); if (p.gutdi) { if (c.d > 110) polSil(); return; } if (git(a, q[0], q[1], 1.5, dt)) p.gutdi = 1; else ciz(a); if (d > 160 && c.d > 160) polSil(); return; }
  if (p.faz === 'kow') {
    if (!dt) return; p.t += dt; yetis(p, dt); const m = uz(c.x, c.z, ben.x, ben.z); SES.cevre.siren = .75 * Math.max(.12, 1 - m / 260); p.sesT -= dt; if (p.sesT <= 0 && m < 90 && !SES.gurle()) { p.sesT = 9; SES.diz([['polis', p.t % 2 < 1 ? 'kov' : 'kov2']]); }
    if (Math.abs(ben.v) < 2.2 && m < 26) { if ((p.dur = (p.dur || 0) + dt) > 1.8) { HAYAT.kov = null; p.faz = 'gel'; p.kow = 1; p.soz = 0; c.sabit = 1; c.v = 0; OYUN.kilit = true; const q = kapi(c, -1, .4); a.x = q[0]; a.z = q[1]; a.ox = a.oz = 0; } } else p.dur = 0;
    if ((p.gorT -= dt) <= 0) { p.gorT = .25; p.gor = m < 140 && goryarmi(c); } p.uzT = p.t > 6 && (m > 140 || !p.gor && m > 35) ? p.uzT + dt : Math.max(0, p.uzT - 2 * dt);
    if (p.faz === 'kow') HAYAT.kov = p.uzT > 0 ? `Polisiýa sizi görenok: ${Math.ceil(4 - p.uzT)}` : `Polisiýa: ${Math.round(m / 5) * 5} m`; if (p.uzT > 4) { ARAY.mesaj('Polisiýadan sypdyňyz', 'Tizligi peseldip sürüň.', 5); SES.cal('varis', .5); K.say.syp = (K.say.syp || 0) + 1; OYUN.sakla(); polSil(); polT = 90; }
  }
}
function kowala(p) { const c = p.c; p.faz = 'kow'; p.t = p.gorT = p.uzT = 0; p.gor = true; p.sesT = .5; c.sabit = 0; let en = 1e9, s = izUc(); for (let k = Math.max(0, iz.length - 400); k < iz.length; k++) { const m = uz(iz[k][0], iz[k][1], c.x, c.z); if (m < en) { en = m; s = izB + k; } } c.s = s + 6; c.v = 9; c.gir = { x: c.x, y: c.y, z: c.z, t: 0 }; ARAY.mesaj('Polisiýa sizi kowalaýar!', 'Saklansaňyz jerime 300 manat. Daşlaşyň ýa-da jaýlaryň arasynda gizleniň.', 7, true); }
/* gyzyl-gök ýanýan çyra */
function cyralar(saat) {
  const ac = pol && (pol.faz === 'kow' || pol.faz === 'sakla' || pol.faz === 'gel' && pol.kow); if (!ac) { if (isyk) isyk.forEach(m => { m.visible = false; }); return; }
  if (!isyk) { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.2, '#fffc'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(k), geo = new T.PlaneGeometry(1, 1); isyk = [0xff2418, 0x2a5bff].map(renk => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: t, color: renk, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 31; C.sahne.add(m); return m; }); }
  const c = pol.c, w = Math.floor(saat * 7) % 4; isyk.forEach((m, i) => { const v = (w >> 1) === i ? w % 2 ? 1.3 : 2.2 : .25, s = i ? .42 : -.42; m.visible = true; m.position.set(c.x + Math.cos(c.h) * s, c.y + c.T.yuk + .08, c.z - Math.sin(c.h) * s); m.quaternion.copy(C.kam.quaternion); m.scale.set(v, v, 1); });
}
/* Ýoldaky tizlik kameralary: sütündäkiler we ýoluň üstündäki pürsdäkiler. Ulag kameranyň deňinden geçende tizligi ölçenýär */
const kmr = new Map();
function kameralar(dt) {
  if (!dt) return; kes.gor -= dt; kes.bek -= dt; if (pol && pol.faz !== 'garas' || Math.abs(ben.kot) > 2) return; const v = kms(), h = OYUN.nav.hiz, fx = -Math.sin(ben.h), fz = -Math.cos(ben.h);
  const bak1 = c => {
    const X = ben.x - c.x, Z = ben.z - c.z, on = X * c.dx + Z * c.dz, yn = Math.abs(Z * c.dx - X * c.dz), ug = fx * c.dx + fz * c.dz, ilk = c.on; c.on = on; if (Math.abs(ug) < .7 || yn > c.ini) return; const kal = -on * Math.sign(ug * ben.v || 1);
    if (kal > 60 && kal < 210 && v > h + 6 && kes.gor <= 0 && SES.yol('radar')) kes.gor = 45;
    if (ilk === undefined || ilk * on > 0 || Math.abs(on - ilk) > 15 || v <= h + 9 || kes.bek > 0) return; kes.bek = 12; const n = JERIME(v - h); K.say.as = 0; ARAY.pul(-n); ARAY.yalpyldy(); SES.cal('gapy', .5, 2.4); ARAY.mesaj('Kamera: tizlik aşyldy', `${Math.round(v)} km/sag, çäk ${h}. Jerime ${manat(n)}.`, 6, true);
  };
  for (const q of yak) { if (q.t !== 11) continue; let c = kmr.get(q.k); if (c === undefined) { const b = YOL.enYakin(q.x, q.z, { r: 40, rk: 2 }); c = null; if (b) { YOL.yolda(b.e, 1, b.s, 0, O); c = { x: O[0], z: O[1], dx: O[2], dz: O[3], ini: b.e.w / 2 + 24 }; } kmr.set(q.k, c); } if (c) bak1(c); }
  for (const c of SUS.purs) bak1(c);
}

/* ---------- Belli ýerleriň gysgaça gürrüňi: erkin sürende bir gezek ---------- */
const BELLI = ['garassyz', 'baydak', 'bitarap', 'konst', 'alem', 'bagt', 'olimp', 'metjit', 'berkarar', 'wokzal', 'howa', 'park', 'gulustan', 'teke', 'erteki', 'sirk'], aydyldy = new Set(); let gurT = 4;
function gurrun(dt) { if ((gurT -= dt) > 0) return; gurT = 1.2; if (y || HAYAT.is || SES.gurle() || pol && pol.faz !== 'garas') return; for (const k of BELLI) { if (aydyldy.has(k)) continue; const q = YER[k]; if (uz(q[1], q[2], ben.x, ben.z) < 170) { aydyldy.add(k); SES.diz([['gez', k]]); ARAY.mesaj(q[0], '', 4); gurT = 30; return; } } }

/* ---------- Üstünlikler: [belgi, ady, näme etmeli, häzirki san, gerek san, sylag] ---------- */
const say = k => K.say[k] || 0, sana = k => Object.keys(K.say[k] || {}).length, isSan = () => ISLER.filter(q => K.is[q.id]).length, salonL = () => FILO.L.filter(t => t.fiyat >= 0).length, rayonL = () => ((ARAY.adlar || {}).rayon || []).length || 31;
const USTUN = [
  ['t1', 'Ilkinji ýolagçy', 'Bir ýolagçy äkidiň.', () => K.taksi, 1, 50], ['t10', 'Taksi sürüjisi', '10 ýolagçy äkidiň.', () => K.taksi, 10, 300], ['t50', 'Ökde sürüji', '50 ýolagçy äkidiň.', () => K.taksi, 50, 2000], ['t100', 'Halypa sürüji', '100 ýolagçy äkidiň.', () => K.taksi, 100, 5000],
  ['i5', 'Işeňňir', '5 dürli tabşyrygy ýerine ýetiriň.', isSan, 5, 500], ['i15', 'Ynamdar kömekçi', '15 dürli tabşyrygy ýerine ýetiriň.', isSan, 15, 2000], ['ih', 'Hemme iş başarylýar', 'Ähli tabşyryklary ýerine ýetiriň.', isSan, () => ISLER.length, 10000],
  ['u1', 'Täze ulag', 'Awtosalondan ilkinji ulagyňyzy satyn alyň.', () => K.ulag.length - 1, 1, 200], ['u5', 'Ulag höwesjeňi', '5 ulagyňyz bolsun.', () => K.ulag.length, 5, 1500], ['u15', 'Uly awtopark', '15 ulagyňyz bolsun.', () => K.ulag.length, 15, 6000], ['uh', 'Ähli ulaglar', 'Awtosalondaky ähli ulaglary satyn alyň.', () => K.ulag.length, salonL, 25000],
  ['k10', 'Ýola düşdük', '10 km sürüň.', () => say('km'), 10, 100], ['k100', 'Uzak ýol', '100 km sürüň.', () => say('km'), 100, 1000], ['k500', 'Ýollaryň ussady', '500 km sürüň.', () => say('km'), 500, 5000],
  ['a5', 'Arassa sürüji', '5 km çaknyşman we jerimesiz sürüň.', () => say('asE'), 5, 300], ['a25', 'Nusgalyk sürüji', '25 km çaknyşman we jerimesiz sürüň.', () => say('asE'), 25, 2500], ['s200', 'Ýüwrük', '200 km/sag tizlige ýetiň.', () => say('tiz'), 200, 500],
  ['p1', 'Polisiýadan sypan', 'Polisiýadan bir gezek sypyň.', () => say('syp'), 1, 200], ['p10', 'Tutdurmaýan', 'Polisiýadan 10 gezek sypyň.', () => say('syp'), 10, 2000],
  ['y16', 'Paýtagty tanaýan', '16 belli ýeriň ýanyndan geçiň.', () => sana('yer'), 16, 1500], ['r', 'Raýonma-raýon', 'Kartadaky ähli raýonlara baryp görüň.', () => sana('ray'), rayonL, 3000], ['m10', 'Mekdep ýoly', '10 dürli mekdebiň ýanyndan geçiň.', () => sana('mek'), 10, 600], ['m40', 'Mekdepleri tanaýan', '40 dürli mekdebiň ýanyndan geçiň.', () => sana('mek'), 40, 3000],
  ['b10', 'Ýygnak', '10 000 manat ýygnaň.', () => K.pul, 10000, 500], ['b50', 'Baý adam', '50 000 manat ýygnaň.', () => K.pul, 50000, 2500]
];
HAYAT.ustun = () => USTUN.map(q => { const g = typeof q[4] === 'function' ? q[4]() : q[4]; return { id: q[0], ad: q[1], ne: q[2], san: Math.min(g, Math.max(0, q[3]())), gerek: g, pul: q[5], bar: !!(K.say.ust || {})[q[0]] }; });
let usT = 3, sakT = 0;
function ustunler(dt) {
  const S = K.say, v = Math.abs(ben.v), km = v * dt / 1000; S.km = say('km') + km; S.as = say('as') + km; if (S.as > say('asE')) S.asE = S.as; if (v * 3.6 > say('tiz')) S.tiz = Math.floor(v * 3.6);
  if ((usT -= dt) > 0) return; usT = 1; const A = ARAY.adlar, gor = (k, ad) => { const q = S[k] || (S[k] = {}); q[ad] = 1; };
  for (const k of BELLI) if (uz(YER[k][1], YER[k][2], ben.x, ben.z) < 170) gor('yer', k); if (A) { for (const q of A.yer) if (q.n && uz(q[2], q[3], ben.x, ben.z) < 90) gor('mek', q[0]); for (const q of A.rayon || []) if (uz(q[1], q[2], ben.x, ben.z) < q[3]) gor('ray', q[0]); }
  if (++sakT > 20) { sakT = 0; OYUN.sakla(); } if (!ARAY.bos() || SES.gurle()) return; const q = HAYAT.ustun().find(q => !q.bar && q.san >= q.gerek); if (!q) return;
  (S.ust || (S.ust = {}))[q.id] = 1; ARAY.pul(q.pul); SES.cal('varis', .6); ARAY.mesaj('Üstünlik: ' + q.ad, `${q.ne.slice(0, -1)}: +${manat(q.pul)}`, 5);
}

/* ---------- Aýlaw ---------- */
let saat = 0, tizT = 0, basladi = false;
OYUN.carpdy = (v, c) => { if (v > 2.4) K.say.as = 0; if (y && y.faz === 'yol' && v > 2.4) y.ur = 1; const w = HAYAT.is; if (w && w.q.seresap && w.no > 0 && v > 2.4) { w.ur++; ARAY.mesaj('Seresap boluň', `${w.q.seresap[0]} Duýduryş ${Math.min(3, w.ur)}/3`, 4, true); } if (c && c === (pol && pol.c) && pol.faz === 'garas' && v > 2) { pol.vy = pol.hiz + 25; pol.faz = 'sakla'; pol.t = 0; SES.diz([['polis', 'sakla']]); } };
OYUN.kocdi = () => { iz = []; topar.clear(); gezgin = []; dusen = []; kerwen = []; if (pol) { pol = HAYAT.kov = null; polT = 30; cyralar(0); } if (y && (y.faz === 'sor' || y.faz === 'mun')) { ARAY.sorYap(); y = HAYAT.musderi = null; munyan = []; OYUN.kilit = false; } yakT = 0; if (HAYAT.is && HAYAT.is.id === 'm4') HAYAT.isBes(); };
OYUN.serhet = () => ARAY.mesaj('Karta şu ýerde gutarýar', 'Yza öwrüliň.', 3);
HAYAT.belgiler = () => { const L = []; if (bosmu()) for (const m of garasyan) if (!m.gecen) L.push({ x: m.x, z: m.z, t: 'musderi' }); if (pol && pol.faz === 'kow') L.push({ x: pol.c.x, z: pol.c.z, t: 'polis' }); return L; };
HAYAT.kur = () => { INSAN.kur().then(() => INSAN.arkada()); FILO.yukle(FILO.bul('otobus')); FILO.yukle(FILO.bul('polis')); gezginler(0, true); basladi = true; };
HAYAT.basla = () => { gezT = garT = 0; };
HAYAT.adim = (dt, ham) => {
  if (!basladi) return; saat += dt; const h = OYUN.mod === 'menu' ? ham : dt; if (dt) izYaz();
  toparlar(h); gezginler(h); OYUN.yana = y && y.faz === 'sor' || munyan.length ? .5 : pol && pol.faz === 'gel' ? -.5 : 0; if (OYUN.mod !== 'menu') { musderiler(dt); isAdim(dt); const w = HAYAT.is; if (w && w.gec && dt && (w.gec[0] -= dt) <= 0) { const f = w.gec[1]; w.gec = null; f(); } polis(dt); kerwenAdim(dt); awtobuslar(dt); kameralar(dt); cyralar(saat); oturanlar(dt); }
  if (!dt) return; if (OYUN.mod === 'oyun') ustunler(dt); gurrun(dt);
  if (kms() > OYUN.nav.hiz + 14 && !(pol && pol.faz !== 'garas')) { if ((tizT += dt) > 3) { tizT = -28; SES.yol('tiz'); } } else if (tizT > 0) tizT = 0;
  if (!HAYAT.is && !y && (isT -= dt) <= 0) { const q = ISLER.find(o => !K.is[o.id] && gowymi(o)); isT = 150; if (!q || q.id === sonIs || pol && pol.faz !== 'garas' || OYUN.hedef) return; sonIs = q.id; SES.diz([['yol', 'tab']], null, true); ARAY.mesaj('Täze tabşyryk: ' + q.ad, '', 4); }
};
})();
