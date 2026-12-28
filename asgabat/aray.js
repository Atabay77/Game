/* Aşgabat sürüjisi – arayüz: ähli ýazgylar türkmençe. Sürüş ekrany, karta, menýu, awtosalon, göz we kamera mody. */
(function () {
'use strict';
const ARAY = window.ARAY = {}, { $, sar, sinir } = OYUN, K = OYUN.K, ben = OYUN.ben, bak = OYUN.bak, nav = OYUN.nav;
const uzYaz = ARAY.uzYaz = m => m < 950 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km', san = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f').replace('-', '−'), manat = ARAY.manat = n => san(n) + '\u00a0manat';
const yaz = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; }, pulYaz = id => { yaz(id, manat(K.pul)); $(id).classList.toggle('karz', K.pul < 0); }, gizle = (id, v) => { const e = $(id); if (e.hidden !== v) e.hidden = v; }, el = (t, s, m) => { const e = document.createElement(t); if (s) e.className = s; if (m !== undefined) e.textContent = m; return e; };

/* ---------- Habar, söz ýazgysy, sorag karty ---------- */
let toastT = 0, sozT = 0;
ARAY.mesaj = (b, s, t = 4, d) => { const e = $('toast'); e.children[0].textContent = b; e.children[1].textContent = s || ''; e.classList.toggle('duyd', !!d); e.hidden = false; toastT = t; };
ARAY.bos = () => $('toast').hidden; ARAY.yazgy = (m, t) => { yaz('sozb', m); $('sozb').hidden = !m; sozT = t; };
/* {bas, soz, mag, sec: [[ýazgy, işle, esasy], …], pol} */
ARAY.sor = o => { const k = $('kart'); k.children[0].textContent = o.bas; k.children[1].textContent = o.soz || ''; k.children[1].hidden = !o.soz; k.children[2].textContent = o.mag || ''; k.children[2].hidden = !o.mag; const s = k.children[3]; s.textContent = ''; for (const [m, f, b] of o.sec) { const d = el('button', 'btn' + (b ? ' bas' : ''), m); d.onclick = () => { d.blur(); f(); }; s.append(d); } k.classList.toggle('pol', !!o.pol); k.hidden = false; $('hud').classList.add('kartly'); }; // kart açykka gürrüň ýazgysy kartyň içinde
ARAY.sorYap = () => { $('kart').hidden = true; $('hud').classList.remove('kartly'); };
/* pul: minus bolsa jerime karzy; karz ýapylanda äkidilen ulag yzyna berilýär */
ARAY.pul = n => { K.pul += n; if (K.tut && K.pul >= 0) { const t = FILO.bul(K.tut); K.tut = null; setTimeout(() => ARAY.mesaj('Karz ýapyldy', t.isim + ' yzyna berildi, ony awtosalondan saýlaň.', 7), 5000); } OYUN.sakla(); const e = $('pul'); if (n && e.animate && !OYUN.sakin) e.animate([{ transform: 'scale(1.25)', color: n > 0 ? '#9df2b4' : '#ff9a9a' }, { transform: 'none' }], 700); if (n > 0) SES.cal('pul', .6); };
ARAY.gara = v => { $('gara').style.opacity = v ? 1 : 0; }; ARAY.yalpyldy = () => { const e = $('yalp'); if (e.animate && !OYUN.sakin) e.animate([{ opacity: .7 }, { opacity: 0 }], 280); };

/* ---------- Sürüş ekrany ---------- */
function okCiz(a) {                      // öwrüm oky: a + saga
  if (a === null) return 'M20 4 31 17H24V37H16V17H9Z';
  const n = v => v.toFixed(1), y = a < 0 ? -1 : 1, X = v => n(20 + y * (v - 20)), m = Math.abs(a);
  if (m > 2.35) { const u = y > 0 ? 1 : 0; return `M${X(9)} 37V16A10.5 10.5 0 0 ${u} ${X(30)} 16V22H${X(36)}L${X(27)} 33 ${X(18)} 22H${X(24)}V16A4.5 4.5 0 0 ${1 - u} ${X(15)} 16V37Z`; }
  const e = Math.min(m, 1.75), dx = Math.sin(e), dy = -Math.cos(e), kx = 15, ky = 21, r = (q, v) => `${X(kx + dx * q - dy * v)} ${n(ky + dy * q + dx * v)}`, b = 3.6, t = Math.tan(e / 2) * b;
  return `M${X(kx - b)} 37V${n(ky - t)}L${r(9, -b)} ${r(9, -9)} ${r(20, 0)} ${r(9, 9)} ${r(9, b)} ${X(kx + b)} ${n(ky + t)}V37Z`;
}
let gosT = 0;
function gosterge() {
  const v = Math.round(Math.abs(ben.v) * 3.6), h = nav.hiz; yaz('speed', String(v)); yaz('vites', ben.geri ? 'R' : String(ben.vites)); yaz('cak', String(h)); $('cak').classList.toggle('as', v > h + 9); yaz('street', nav.sokak); gizle('street', !nav.sokak); let ry = '', rd = 1; for (const q of rayon) { const u = Math.hypot(q[1] - ben.x, q[2] - ben.z) / q[3]; if (u < rd) { rd = u; ry = q[0]; } } if (ry === nav.sokak) ry = ''; yaz('rayon', ry); gizle('rayon', !ry); pulYaz('pul');
  const d = OYUN.hedef; gizle('target', !d); if (d) {
    const R = nav.R, q = Math.hypot(d.x - ben.x, d.z - ben.z), n = R && R.donus.find(q => q.s1 > nav.s - 3), kal = R ? Math.max(q, R.L - nav.s) : q, yk = n && n.s - nav.s < 1500 && q > 60, ay = yk && n.s1 - n.s > 18;
    yaz('tname', yk ? uzYaz(Math.max(0, n.s - nav.s)) + (n.ad ? ' · ' + n.ad : ay ? ' · Aýlaw' : '') : d.ad); yaz('tdist', yk ? `${uzYaz(kal)} · ${d.ad}` : q < (d.r || 12) + 25 ? 'Şu ýerde saklaň' : uzYaz(kal)); $('arrow').setAttribute('d', okCiz(yk ? n.a : null));
  }
  const kov = window.HAYAT && HAYAT.kov, w = window.HAYAT ? HAYAT.wagt : null; gizle('wagt', !kov && (w === null || w === undefined)); if (kov) yaz('wagt', kov); else if (w !== null && w !== undefined) yaz('wagt', `${Math.floor(Math.max(0, w) / 60)}:${String(Math.floor(Math.max(0, w) % 60)).padStart(2, '0')}`); harita();
}

/* kiçi karta: gidilýän ugur ýokarda */
const mc = $('map'), mg = mc.getContext('2d'), goz = new Map(); let mS = .5;
function gozYol(i, j) { const k = i + ',' + j; if (goz.has(k)) return goz.get(k); const P = [new Path2D(), new Path2D(), new Path2D()]; YOL.yakin(i * 256 + 128, j * 256 + 128, 127, e => { const p = P[e.rk >= 4 ? 2 : e.rk >= 2 ? 1 : 0]; p.moveTo(e.p[0], e.p[1]); for (let q = 2; q < e.p.length; q += 2) p.lineTo(e.p[q], e.p[q + 1]); }); goz.set(k, P); return P; }
const BELGI = { musderi: ['#ffc62e', '₼'], hedef: ['#d3222c', ''], is: ['#1553a0', '!'], polis: ['#1553a0', 'P'] };
function belgi(g, x, y, t, r) { const b = BELGI[t] || BELGI.hedef; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = b[0]; g.fill(); g.lineWidth = r * .28; g.strokeStyle = '#fff'; g.stroke(); if (t === 'musderi') { g.fillStyle = '#14181b'; g.font = `800 ${r * 1.5}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('T', x, y + r * .08); } else if (t === 'is' || t === 'polis') { g.fillStyle = '#fff'; g.font = `800 ${r * 1.6}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b[1], x, y + r * .08); } }
/* mekdep belgisi: ýaşyl çarçuwada belgisi ýa-da ady */
let yerler = [], mekdep = [], rayon = [];
function tag(g, m, x, y, f) { g.font = `800 ${f}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(m).width / 2 + f * .38, h = f * .74; g.beginPath(); if (g.roundRect) g.roundRect(x - w, y - h, 2 * w, 2 * h, h * .45); else g.rect(x - w, y - h, 2 * w, 2 * h); g.fillStyle = '#0a7d4f'; g.fill(); g.lineWidth = f * .1; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.fillText(m, x, y + f * .07); }
const belgiler = () => { const L = window.HAYAT ? HAYAT.belgiler() : []; if (OYUN.hedef) L.push({ x: OYUN.hedef.x, z: OYUN.hedef.z, t: 'hedef' }); return L; };
function harita() {
  const W = mc.width, H = mc.height, kh = OYUN.kamH, cy = H * .66, hed = .52 - sinir(Math.abs(ben.v) / 45, 0, 1) * .2; mS += (hed - mS) * .06; const g = mg, c = Math.cos(kh), s = Math.sin(kh), don = () => g.setTransform(c * mS, s * mS, -s * mS, c * mS, W / 2 - (ben.x * c - ben.z * s) * mS, cy - (ben.x * s + ben.z * c) * mS);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = '#14181b59'; g.fillRect(0, 0, W, H); don(); const r = Math.hypot(W, H) * .62 / mS, L = []; for (let i = Math.floor((ben.x - r) / 256); i <= Math.floor((ben.x + r) / 256); i++) for (let j = Math.floor((ben.z - r) / 256); j <= Math.floor((ben.z + r) / 256); j++) L.push(gozYol(i, j));
  g.lineCap = g.lineJoin = 'round'; for (const [k, w, renk] of [[0, 5, '#ffffff80'], [1, 11, '#ffffffb8'], [2, 17, '#ffffffe0']]) { g.lineWidth = w; g.strokeStyle = renk; for (const p of L) g.stroke(p[k]); }
  const R = nav.R; if (R) { g.strokeStyle = '#2f8bff'; g.lineWidth = 7 / mS; g.beginPath(); const q = YOL.nok(R, nav.s); g.moveTo(q[0], q[1]); for (let k = R.s.findIndex(v => v > nav.s), n = 0; k > 0 && k < R.s.length && R.s[k] < nav.s + 1600; k++, n++) g.lineTo(R.p[2 * k], R.p[2 * k + 1]); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0); for (const q of mekdep) { const dx = q[2] - ben.x, dz = q[3] - ben.z, x = W / 2 + (dx * c - dz * s) * mS, y = cy + (dx * s + dz * c) * mS; if (x > 0 && y > 0 && x < W && y < H) tag(g, q.n, x, y, 25); }
  for (const b of belgiler()) { const dx = b.x - ben.x, dz = b.z - ben.z; let x = W / 2 + (dx * c - dz * s) * mS, y = cy + (dx * s + dz * c) * mS; const m = 14; if (b.t === 'hedef' || b.t === 'is') { const q = Math.min(1, (x > W / 2 ? W / 2 - m : m - W / 2) / (x - W / 2 || 1e-6), (y > cy ? H - m - cy : m - cy) / (y - cy || 1e-6)); x = W / 2 + (x - W / 2) * q; y = cy + (y - cy) * q; } else if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; belgi(g, x, y, b.t, 10); }
  g.translate(W / 2, cy); g.rotate(kh - ben.h); g.fillStyle = '#d3222c'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13); g.lineTo(0, 7); g.lineTo(-12, 13); g.closePath(); g.stroke(); g.fill();
}

/* ---------- Uly karta: süýşür, ulalt, basyp barjak ýeriňi saýla ---------- */
const uc = $('ukarta'), ug = uc.getContext('2d'); let hepsi = null, uk = { x: 0, z: 0, s: .08 }, sec = null;
INDIR('veri/adlar.json', 'json').then(o => { ARAY.adlar = o; yerler = o.yer; rayon = o.rayon || []; mekdep = yerler.filter(q => { const m = /(\d+)-nj[iy] .*mekde[pb]/i.exec(q[0]); if (m) { q.n = m[1]; q.k = m[0].split(' ')[0] + ' mekdep'; } return m; }); }).catch(h => console.warn(h));
const ONEM = /Berkarar|howa menzil|okzal|seýilgäh|köşgi|metjid|bazar|stadion|binasy|merkez|uniwersitet|muzeý|teatr|sirk|hassahana|myhmanhana|otel|hotel/i;
function ukCiz() {
  const [W, H] = OYUN.boy(), p = Math.min(2, devicePixelRatio || 1), g = ug; if (uc.width !== Math.round(W * p)) { uc.width = Math.round(W * p); uc.height = Math.round(H * p); }
  if (!hepsi) { hepsi = [new Path2D(), new Path2D(), new Path2D()]; for (const e of YOL.Y.E) { const q = hepsi[e.rk >= 4 ? 2 : e.rk >= 2 ? 1 : 0]; q.moveTo(e.p[0], e.p[1]); for (let k = 2; k < e.p.length; k += 2) q.lineTo(e.p[k], e.p[k + 1]); } }
  const s = uk.s * p, X = x => (x - uk.x) * s + W * p / 2, Y = z => (z - uk.z) * s + H * p / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#dfe3da'; g.fillRect(0, 0, uc.width, uc.height); g.setTransform(s, 0, 0, s, X(0), Y(0)); g.lineCap = g.lineJoin = 'round';
  const en = (m, px) => Math.max(m, px / uk.s); if (uk.s > .07) { g.strokeStyle = '#fff'; g.lineWidth = en(7, .8); g.stroke(hepsi[0]); } g.strokeStyle = '#fff'; g.lineWidth = en(13, 1.2); g.stroke(hepsi[1]); g.strokeStyle = '#a7aea6'; g.lineWidth = en(24, 3); g.stroke(hepsi[2]); g.strokeStyle = '#ffe9a8'; g.lineWidth = en(18, 1.8); g.stroke(hepsi[2]);
  const R = nav.R; if (R) { g.strokeStyle = '#1a66d6'; g.lineWidth = 5 / uk.s; g.beginPath(); g.moveTo(R.p[0], R.p[1]); for (let k = 1; k < R.s.length; k++) g.lineTo(R.p[2 * k], R.p[2 * k + 1]); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0); const dolu = [], f = 12.5 * p; g.font = `600 ${f}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const yz = (ad, x, y, k) => { const w = g.measureText(ad).width / 2 + 5 * p, h = f * .75; if (dolu.some(d => Math.abs(d[0] - x) < d[2] + w && Math.abs(d[1] - y) < d[3] + h)) return; dolu.push([x, y, w, h]); g.lineWidth = 3.5 * p; g.strokeStyle = '#ffffffd9'; g.strokeText(ad, x, y); g.fillStyle = k ? '#0c4a94' : '#2a3135'; g.fillText(ad, x, y); };
  for (const b of belgiler()) belgi(g, X(b.x), Y(b.z), b.t, 9 * p); if (sec) { belgi(g, X(sec.x), Y(sec.z), 'hedef', 10 * p); yz(sec.ad, X(sec.x), Y(sec.z) - 20 * p, 1); }
  if (uk.s > .1) for (const q of mekdep) { const x = X(q[2]), y = Y(q[3]), m = uk.s > .15 ? q.k : q.n, w = m.length * f * .34 + 8 * p; if (x < -60 || y < -20 || x > uc.width + 60 || y > uc.height + 20 || dolu.some(d => Math.abs(d[0] - x) < d[2] + w && Math.abs(d[1] - y) < d[3] + f)) continue; dolu.push([x, y, w, f]); tag(g, m, x, y, f); }
  if (uk.s > .05) { g.font = `800 ${f * 1.25}px system-ui,sans-serif`; for (const q of rayon) for (const o of [0, -24, 24, -46, 46]) { const x = X(q[1]), y = Y(q[2]) + o * p, m = q[0].toUpperCase(), w = g.measureText(m).width / 2 + 5 * p, h = f * .9; if (x < -80 || y < -20 || x > uc.width + 80 || y > uc.height + 20 || uk.s < .08 && /\//.test(m)) break; if (dolu.some(d => Math.abs(d[0] - x) < d[2] + w && Math.abs(d[1] - y) < d[3] + h)) continue; dolu.push([x, y, w, h]); g.lineWidth = 4 * p; g.strokeStyle = '#ffffffd9'; g.strokeText(m, x, y); g.fillStyle = '#8a3b12'; g.fillText(m, x, y); break; } g.font = `600 ${f}px system-ui,sans-serif`; }
  for (const g2 of [1, 0]) if (g2 || uk.s > .16) for (const q of yerler) { if (!q[0] || q.n || !!ONEM.test(q[0]) !== !!g2 || g2 && uk.s < .05 && !/Berkarar söwda|Wokzal|seýilgäh/i.test(q[0])) continue; const x = X(q[2]), y = Y(q[3]); if (x > -40 && y > -20 && x < uc.width + 40 && y < uc.height + 20) yz(q[0].length > 34 ? q[0].slice(0, 32) + '…' : q[0], x, y, g2); }
  g.setTransform(1, 0, 0, 1, X(ben.x), Y(ben.z)); g.rotate(-ben.h); g.scale(p, p); g.fillStyle = '#d3222c'; g.strokeStyle = '#fff'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 11); g.lineTo(0, 6); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill();
}
let ukB = false; const ukIste = () => { if (ukB) return; ukB = true; requestAnimationFrame(() => { ukB = false; if (!$('uly').hidden) ukCiz(); }); };
function ulyAc() { dur(); uk = { x: ben.x, z: ben.z, s: .14 }; sec = null; gizle('uly', false); gizle('ubar', true); gizle('menu', true); gizle('sanaw', true); ukIste(); }
function ukSec(ad, x, z) { const b = YOL.enYakin(x, z, { r: 400, rk: 1 }); if (!b) return; sec = { x: b.x, z: b.z, px: x, pz: z, ad: ad || b.e.ad || 'Saýlanan ýer' }; const y = derrewYok(); $('derrew').textContent = 'Derrew bar: ' + (y || manat(GIDER)); $('derrew').disabled = !!y; gizle('derrew', onceki !== 'oyun'); gizle('ubar', false); ukIste(); }
/* Derrew bar: saýlanan ýere bada-bat geçmek, her geçiş GIDER manat. Pul diňe baranyňyzda alynýar; karta ýüklenmese yzyna gaýdylýar */
const GIDER = 50, derrewYok = () => { const H = window.HAYAT || {}; return H.yzarda && H.yzarda() ? 'polisiýa yzyňyzda' : H.is && H.is.id !== 'm1' || H.musderi ? 'ilki işiňizi tamamlaň' : OYUN.kilit ? 'häzir mümkin däl' : K.pul < GIDER ? 'puluňyz ýetmeýär' : ''; };
async function derrew() {
  if (!sec || derrewYok()) return; const s = sec, b = YOL.enYakin(s.x, s.z, { r: 60, rk: 1 }); if (!b) return;
  const e = b.e, o = [0, 0, 0, 0, 0, 0], bekle = t => new Promise(r => setTimeout(r, t)), eski = [ben.x, ben.z, ben.h, ben.kot];
  const nokat = (yon, du) => { YOL.yolda(e, yon, sinir((yon > 0 ? b.s : e.L - b.s) + du, 1, e.L - 1), YOL.seritYan(e, YOL.seritSay(e) - 1), o); return [o[0], o[1], Math.atan2(-o[2], -o[3]), o[4]]; }, uz = yon => { const q = nokat(yon, 0); return Math.hypot(q[0] - s.px, q[1] - s.pz); }, yon = e.tek || uz(1) <= uz(-1) ? 1 : -1; // iki taraply ýolda saýlanan ýeriň tarapy
  const bar = async q => { OYUN.koy(...q); const t0 = performance.now(); while (performance.now() - t0 < 9000 && !OYUN.tam(170)) await bekle(60); return OYUN.tam(170); };
  dowam(); gizle('hud', true); OYUN.kilit = true; ARAY.gara(true); await bekle(380); const boldy = await bar(nokat(yon, 0));
  if (!boldy) await bar(eski); else for (const du of [0, 8, -8, 16, -16, 24]) { if (du) OYUN.koy(...nokat(yon, du)); const S = Math.sin(ben.h), C = Math.cos(ben.h); if (![-1.7, 0, 1.7].some(k => OYUN.temas(ben.x - S * k, ben.z - C * k, 1))) break; }
  OYUN.kilit = false; gizle('hud', false); ARAY.gara(false); if (!boldy) { ARAY.mesaj('Karta ýüklenmedi', 'Internedi barlaň. Pul alynmady.', 5, true); return; }
  const h = OYUN.hedef; if (h && h.erkin && Math.hypot(h.x - ben.x, h.z - ben.z) < 120) OYUN.hedefKoy(null); if (Math.abs(ben.kot) < 1) K.yer = [+ben.x.toFixed(1), +ben.z.toFixed(1), +ben.h.toFixed(3), 0]; ARAY.pul(-GIDER); ARAY.mesaj(s.ad, manat(-GIDER), 3);
}
/* Sanaw: raýon, mekdep we beýleki ýerler; basylanda karta şol ýere süýşýär */
const SANAW = [['Raýonlar', () => rayon.map(q => [q[0], q[1], q[2]])], ['Mekdepler', () => yerler.filter(q => q[1] === 'okuw').map(q => [q[0], q[2], q[3]])], ['Söwda', /sowda|bazar/], ['Dynç alyş', /park|yadygarlik|sport|teatr|muzey|metjit/], ['Beýlekiler', /talyp|keselhana|wokzal|howa|yangyc|otel|edara|bank/]];
let sb = 0;
function sanawCiz() {
  const b = $('sbas'), o = $('sic'); b.textContent = o.textContent = ''; SANAW.forEach(([ad], i) => { const e = el('button', 'btn' + (i === sb ? ' ak' : ' gara'), ad); e.onclick = () => { sb = i; o.scrollTop = 0; sanawCiz(); }; b.append(e); });
  const t = SANAW[sb][1], L = (typeof t === 'function' ? t() : yerler.filter(q => t.test(q[1])).map(q => [q[0], q[2], q[3]])).filter(q => q[0]).map(q => [...q, Math.hypot(q[1] - ben.x, q[2] - ben.z)]), sn = m => +(/^\D*?(\d+)-nj/.exec(m) || [0, 999])[1]; L.sort(sb === 0 ? (a, c) => a[0].localeCompare(c[0], 'en', { numeric: true }) : sb === 1 ? (a, c) => sn(a[0]) - sn(c[0]) || a[3] - c[3] : (a, c) => a[3] - c[3]);
  for (const [ad, x, z, u] of L) { const e = el('button', ''); e.append(el('span', '', ad), el('i', '', uzYaz(u))); e.onclick = () => { gizle('sanaw', true); uk.x = x; uk.z = z; uk.s = Math.max(uk.s, .3); ukSec(ad, x, z); }; o.append(e); }
}
{
  const P = new Map(); let ber = 0, x0 = 0, y0 = 0;
  uc.addEventListener('pointerdown', e => { const [x, y] = OYUN.nokta(e); P.set(e.pointerId, [x, y]); try { uc.setPointerCapture(e.pointerId); } catch { } if (P.size === 1) { ber = 0; x0 = x; y0 = y; } else ber = 99; });
  uc.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; const [x, y] = OYUN.nokta(e), q = [...P.values()]; if (q.length === 1) { uk.x -= (x - o[0]) / uk.s; uk.z -= (y - o[1]) / uk.s; ber = Math.max(ber, Math.hypot(x - x0, y - y0)); } else if (q.length === 2) { const b = q[0] === o ? q[1] : q[0], d0 = Math.hypot(o[0] - b[0], o[1] - b[1]), d1 = Math.hypot(x - b[0], y - b[1]); ula(d1 / (d0 || 1), b[0], b[1]); } o[0] = x; o[1] = y; ukIste(); });
  const bit = e => { if (!P.delete(e.pointerId) || e.type !== 'pointerup' || ber > 9) return; const [x, y] = OYUN.nokta(e), [W, H] = OYUN.boy(), X = (x - W / 2) / uk.s + uk.x, Z = (y - H / 2) / uk.s + uk.z; let en = null, ed = 26 / uk.s; for (const q of yerler) { const d = Math.hypot(q[2] - X, q[3] - Z) * (ONEM.test(q[0]) ? .6 : 1); if (d < ed) { ed = d; en = q; } } ukSec(en && en[0], en ? en[2] : X, en ? en[3] : Z); };
  uc.addEventListener('pointerup', bit); uc.addEventListener('pointercancel', bit); uc.addEventListener('wheel', e => { const [x, y] = OYUN.nokta(e); ula(Math.exp(-e.deltaY * .0015), x, y); ukIste(); e.preventDefault(); }, { passive: false });
  const ula = (k, x, y) => { const [W, H] = OYUN.boy(), s = sinir(uk.s * k, .03, 1.2), X = (x - W / 2), Y = (y - H / 2); uk.x += X / uk.s - X / s; uk.z += Y / uk.s - Y / s; uk.s = s; };
}

/* ---------- Menýu ---------- */
let onceki = 'oyun', sekme = 'is';
function dur() { if (OYUN.mod !== 'dur') onceki = OYUN.mod; OYUN.mod = 'dur'; gizle('hud', true); birak(); }
function dowam() { for (const k of ['menu', 'uly', 'salon']) gizle(k, true); OYUN.mod = onceki; if (onceki === 'menu') gizle('start', false); else gizle('hud', false); }
ARAY.menu = s => { if (s) sekme = s; dur(); gizle('menu', false); gizle('uly', true); gizle('salon', true); gizle('start', true); menuCiz(); };
const PROG = location.hash === '#pc', TAB = [['is', 'Tabşyryklar'], ['ust', 'Üstünlikler'], ['karta', 'Karta'], ['salon', 'Awtosalon'], ['saz', 'Sazlamalar']]; if (PROG) TAB.push(['cyk', 'Çyk']); // PROG: Windows programmasy (öz penjiresi)
function menuCiz() {
  pulYaz('mpul'); const t = $('tab'); t.textContent = ''; for (const [k, ad] of TAB) { const b = el('button', 'btn' + (k === sekme ? ' ak' : ' gara'), ad); b.onclick = () => { if (k === 'karta') ulyAc(); else if (k === 'salon') salonAc(); else if (k === 'cyk') close(); else { sekme = k; menuCiz(); } }; t.append(b); }
  const o = $('ic'), yer = o.dataset.s === sekme ? o.scrollTop : 0; o.dataset.s = sekme; o.textContent = ''; const kart = (b, m, ek, dugme, s) => { const e = el('div', 'is' + (s || '')); e.append(el('b', '', b)); if (m) e.append(el('p', '', m)); if (ek) e.append(el('i', '', ek)); for (const [yz, f, bs, dis] of dugme || []) { const d = el('button', 'btn' + (bs ? ' bas' : ' gara'), yz); d.disabled = !!dis; d.onclick = f; e.append(d); } o.append(e); return e; };
  if (sekme === 'is') {
    const H = window.HAYAT; if (!H) return; if (H.is) kart(H.is.ad, 'Häzir ýerine ýetirilýär.', '', [['Tabşyrygy ýatyr', () => { H.isBes(); menuCiz(); }]]);
    kart('Taksi', 'Ýoluň gyrasynda el galdyrýan adamlaryň ýanynda saklaň. Adaty bahasy 20 manat, ýöne käbir müşderiniň puly az bolýar: uzaklyga görä kabul ediň ýa-da ret ediň.', 'Daşalan müşderiler: ' + K.taksi, []);
    for (const q of H.isler) if (!H.is || H.is.id !== q.id) kart(q.ad, q.ne, manat(K.is[q.id] ? q.pul / 2 : q.pul) + (K.is[q.id] ? ' · ýerine ýetirildi' : ''), [['Başla', () => { dowam(); H.isBasla(q.id); }, 1, !!H.is || onceki === 'menu']], K.is[q.id] ? ' bol' : '');
  } else if (sekme === 'ust') {
    const L = window.HAYAT ? HAYAT.ustun() : []; kart('Üstünlikler', 'Sürdügiňizçe we iş etdigiňizçe üstünlik gazanyp, sylag alarsyňyz.', `Gazanylan: ${L.filter(q => q.bar).length}/${L.length}`, []);
    for (const q of L.sort((a, b) => a.bar - b.bar)) { const e = kart(q.ad, q.ne, (q.bar ? 'Gazanyldy' : `${san(Math.floor(q.san))}/${san(q.gerek)}`) + ' · ' + manat(q.pul), [], q.bar ? ' bol' : ''), i = el('i'), y = el('div', 'olc'); i.style.width = (q.bar ? 100 : q.san / q.gerek * 100) + '%'; y.append(i); e.append(y); }
  } else {
    const S = K.saz, sur = (b, m, L) => { const e = kart(b, m, '', []); for (const [k, ad] of L) e.append(surgi(k, ad)); return e; };
    const ses = sur('Sesler', '', [['masyn', 'Maşyn sesi'], ['adam', 'Adam sesleri'], ['saher', 'Şäher sesleri']]), sd = el('button', 'btn gara', K.ses ? 'Sesi ýap' : 'Sesi aç'); sd.onclick = () => { SES.kapat(K.ses); OYUN.sakla(); menuCiz(); }; ses.append(sd);
    sur('Duýgurlyk', '', [['rul', 'Rul'], ['goz', 'Töwerege seretmek'], ['gaz', 'Gaz we tormoz']]);
    if (onceki !== 'menu') kart('Ýola gaýt', 'Maşyn ilişip galan bolsa, iň ýakyn ýoluň üstüne goýulýar.', '', [['Ýola gaýt', () => { dowam(); OYUN.yolaKoy(); }, 1]]);
    kart('Düwmeler', matchMedia('(pointer:coarse)').matches ? 'Çepde rul, sagda gaz we tormoz. Duran maşynda tormoz basyp dursaňyz, yza gidýär. Göz: basyp saklaň we barmagyňyzy süýşüriň, töwerege seredersiňiz; bir gezek bassaňyz, maşynyň içinden görünýär. Fotoapparat: ekrandan hemme zat aýrylýar, düwmeler işläp durýar; yzyna gaýtarmak üçin ýene şol ýere basyň.' : 'W A S D ýa-da oklar: sürmek (duran maşynda S yza gidýär). Boşluk: el tormozy. H: signal. V: içinden/daşyndan görnüş. Syçanjygy basyp süýşüriň: töwerege seretmek. C: kamera mody. M: karta. R: ýola gaýtmak. 1, 2, 3: ekrandaky kartyň düwmeleri. F11: doly ekran. Esc: menýu.');
    kart('Täzeden başla', 'Pul, maşynlar we tabşyryklar pozulýar.', '', [[silB ? 'Hawa, poz' : 'Täzeden başla', () => { if (!silB) { silB = true; menuCiz(); setTimeout(() => { silB = false; }, 6000); return; } OYUN.sifirdan(); location.reload(); }]]);
    const c = el('div', 'is'); c.id = 'cesmeler'; c.append(el('b', '', 'Çeşmeler'), el('p', '', CESME), el('i', '', OYUN.bilgi())); o.append(c);
  } o.scrollTop = yer;
}
/* süýşürgiç: 0–100. Barmak hereketini sanawyň özi dolandyrýar (girdi), klawiatura şu ýerde */
function surgi(k, ad) {
  const e = el('div', 'surgi'), v = el('em'), i = el('i'), y = el('div'); y.append(i); e.append(el('span', '', ad), v, y); e.tabIndex = 0; e.setAttribute('role', 'slider'); e.setAttribute('aria-label', ad); e.setAttribute('aria-valuemin', 0); e.setAttribute('aria-valuemax', 100);
  const ses = k in { masyn: 1, adam: 1, saher: 1 }, ciz = () => { const n = K.saz[k]; v.textContent = n; e.setAttribute('aria-valuenow', n); i.style.width = n + '%'; };
  e.koy = (n, son) => { K.saz[k] = Math.round(sinir(n, 0, 100)); ciz(); if (ses) SES.duzey(); if (son) { OYUN.sakla(); if (ses) SES.syna(k); } }; e.goy = (x, son) => { const r = OYUN.kutu(y); e.koy((x - r[0]) / (r[2] - r[0]) * 100, son); };
  e.onkeydown = q => { const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[q.code]; if (d) { q.preventDefault(); e.koy(K.saz[k] + d, true); } }; ciz(); return e;
}
let silB = false;
const CESME = 'Karta © OpenStreetMap goşantçylary (ODbL). Hemra suraty: Sentinel-2 cloudless 2016, EOX IT Services (CC BY 4.0; üýtgedilen Copernicus Sentinel maglumaty). Beýiklikler: Mapzen Terrain Tiles. Binalaryň beýikligi: GlobalBuildingAtlas, TUM (CC BY-NC 4.0, üýtgedildi). Agaçlaryň ýeri we boýy: High Resolution Canopy Height Maps, Meta we World Resources Institute, 2024 (CC BY 4.0, üýtgedildi). Ölçeg üçin köçe suratlary: KartaView goşantçylary (CC BY-SA 4.0). Maşyn modelleri (Sketchfab, CC BY 4.0, üýtgedildi): prephonat – “Old Car - VAZ 2107”; domhathair – “VAZ-2106”; Livagof – “Good Old Niva”; kmbawuazo – “TOYOTA COROLLA MODELO 90”; Tanvir.Ahmed – “Lancer EX”; alexnazario63 – “Chevrolet Cruze 2011”; metehanyilmaz33 – “Toyota CHR”; boombasslord – “Kia Optima SX T-GDI”, “Modified BMW M5 F10 With Valvetronic Exhaust!”; rwwwewe – “Kia Optima K5 2021 3d Modele”; Aldios – “Honda civic”; mexiflush – “Audi RS6 Avant”; SalDev73 – “Nissan Altima”; farhad.Guli – “Kia Sportage (SL 2011-2014)”; Type_S – “Chevrolet Malibu Premier 2022”; razor24 – “2015 Hyundai Tucson”, “2015 Audi Q7”; David_Holiday – “Honda Accord 2008”, “2021 Lexus ES350 F Sport”, “2015 Toyota 4Runner”, “Lexus RX450h”, “Chevy Tahoe”, “Toyota Land Cruiser J200 2017”, “2019 Toyota Tacoma”, “Toyota Tundra 2017”, “Mercedes C200”; TheNumber1kid – “Toyota Rav 4”; rifdanzz – “BMW 320i E90 Low Polly”; better_peter – “Mercedes E Class W212”; radekstepan – “Nissan Patrol Nismo”; der_strothi – “BMW X5M G05 2019 Low Poly Style”; bharathsrk13 – “BMW 750d”; SHREEPAVAN – “AUDI A8 (2014)”; chbennington475 – “Mercedes Benz GLS 520”; sipanbareyan – “Mercedes S-class”; Lexyc16 – “Mercedes Benz G-class W263”; own.guest – “Generic Town Bus”. Adamlar: Microsoft Rocketbox Avatar Library, © 2020 Microsoft (MIT; GLB: codepawl), eşikleri üýtgedildi. Agaçlar: “Trees Low Poly”, Igor_K. (CC BY 4.0). Dokumalar: Poly Haven we ambientCG (CC0). Sesler: ElevenLabs we Meta MMS türkmen sesi (CC BY-NC 4.0). Çyzgy: three.js (MIT). Maşyn we söwda bellikleri öz eýelerine degişlidir; oýun olar bilen baglanyşykly däl.';

/* ---------- Awtosalon ---------- */
let sira = [], si = 0, syuk = false;
async function salonAc() { dur(); if (onceki === 'oyun' && Math.abs(ben.v) > 1.5) { ARAY.mesaj('Awtosalon', 'Ilki maşyny duruzyň.', 3); dowam(); return; } sira = FILO.L.filter(t => t.fiyat >= 0).sort((a, b) => a.fiyat - b.fiyat); si = Math.max(0, sira.findIndex(t => t.ad === K.sec)); for (const k of ['menu', 'start', 'hud']) gizle(k, true); gizle('salon', false); OYUN.mod = 'salon'; bak.orbit = 0; salonCiz(); }
async function salonGos(d) { if (syuk) return; si = (si + d + sira.length) % sira.length; syuk = true; salonCiz(); try { await OYUN.ulagSec(sira[si].ad); FILO.belgim(K.belgi); } catch (h) { console.warn(h); } syuk = false; salonCiz(); }
function salonCiz() {
  const t = sira[si], bar = K.ulag.includes(t.ad), tut = K.tut === t.ad, b = $('sal'); pulYaz('spul'); yaz('sad', t.isim); yaz('smag', syuk ? 'Ýüklenýär…' : `0–100 km/sag: ${String(t.t100).replace('.', ',')} sek · Iň ýokary tizlik: ${t.azami} km/sag`);
  b.textContent = tut ? 'Jerime meýdançasynda' : bar ? K.sec === t.ad ? 'Saýlanan' : 'Saýla' : K.pul >= t.fiyat ? 'Satyn al: ' + manat(t.fiyat) : 'Bahasy: ' + manat(t.fiyat); b.disabled = syuk || tut || bar && K.sec === t.ad || !bar && K.pul < t.fiyat; yaz('syt', tut ? `Karzy ýapyň: ${manat(-K.pul)}` : !bar && K.pul < t.fiyat ? `Puluňyz ýetmeýär: ýene ${manat(t.fiyat - K.pul)} gerek` : '');
}
async function salonYap() { if (syuk) return; if (OYUN.arac.t.ad !== K.sec) await OYUN.ulagSec(K.sec); gizle('salon', true); OYUN.mod = onceki; if (onceki === 'menu') gizle('start', false); else gizle('hud', false); }

/* ---------- Kamera mody: ekran boş, düwmeler işleýär ---------- */
let nolT = 0;
function nol() { OYUN.nol = !OYUN.nol; $('gapan').setAttribute('aria-pressed', OYUN.nol); clearTimeout(nolT); if (OYUN.nol) { ARAY.mesaj('Kamera mody', 'Yzyna gaýtarmak üçin ýene şu düwmä basyň.', 1.7); nolT = setTimeout(() => $('kok').classList.add('nol'), 1600); } else $('kok').classList.remove('nol'); }

/* ---------- Girişler ---------- */
/* Kompýuter düwmeleri: Enter başlaýar ýa-da saýlaýar, çep-sag awtosalonda geçýär, 1–3 kartyň düwmelerini basýar, M kartany ýapýar */
function kompTus(e) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return false; const k = e.code, m = OYUN.mod, od = document.activeElement, bos = !od || od === document.body, enter = k === 'Enter' || k === 'NumpadEnter', bas = b => !!b && !b.hidden && !b.disabled && (b.click(), true);
  if (m === 'menu') return enter && bos && !$('start').hidden && bas($('play')); if (m === 'dur') { if (k !== 'KeyM' || $('uly').hidden) return false; dowam(); return true; }
  if (m === 'salon') { const d = /^(ArrowLeft|KeyA)$/.test(k) ? -1 : /^(ArrowRight|KeyD)$/.test(k) ? 1 : 0; if (d) salonGos(d); return !!d || enter && (bos || od.id === 'sal') && bas($('sal')); }
  const n = /^(Digit|Numpad)([1-3])$/.exec(k); return !!n && !$('kart').hidden && bas($('kart').children[3].children[n[2] - 1]);
}
const { tus, pad } = OYUN, parmak = new Map(), TUSLAR = /^(Arrow|Space$|Key[WASDRHVCM]$|Escape$)/;
function birak() { for (const k in tus) tus[k] = false; for (const k in pad) pad[k] = false; parmak.clear(); bak.tut = false; document.querySelectorAll('#pads .on,#goz.on').forEach(b => b.classList.remove('on')); }
function girdi() {
  addEventListener('keydown', e => {
    if (kompTus(e)) { e.preventDefault(); return; }
    if (!TUSLAR.test(e.code) || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') { if (OYUN.mod === 'oyun') ARAY.menu(); else if (OYUN.mod === 'salon') salonYap(); else if (OYUN.mod === 'dur') dowam(); return; } if (OYUN.mod !== 'oyun') return; e.preventDefault(); if (!e.repeat) { if (e.code === 'KeyR') OYUN.yolaKoy(); else if (e.code === 'KeyH') SES.cal('korna', 1); else if (e.code === 'KeyV') bak.ic = !bak.ic; else if (e.code === 'KeyC') nol(); else if (e.code === 'KeyM') { ulyAc(); return; } } tus[e.code] = true;
  }); addEventListener('keyup', e => { tus[e.code] = false; }); addEventListener('blur', birak); addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden) birak(); });
  // kompýuter: doly ekrandan Esc bilen çykylsa menýu açylýar; syçanjyk 2,5 sek gymyldamasa görkezijisi gizlenýär
  if (CIZIM.pc) { let t = 0; document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && OYUN.mod === 'oyun') ARAY.menu(); }); addEventListener('pointermove', () => { const s = $('kok').classList; s.remove('gizli'); clearTimeout(t); t = setTimeout(() => s.add('gizli'), 2500); }); }
  // basylgy barmak goňşy düwmä süýşüp bilýär: ◀ ▶ arasynda we tormoz–gaz arasynda
  for (const [a, b] of ['LR', 'BG']) {
    const goy = () => { for (const k of [a, b]) $(k).classList.toggle('on', pad[k] = [...parmak.values()].includes(k)); }, secim = e => { if (e.type === 'pointermove' && !parmak.has(e.pointerId)) return; const A = OYUN.kutu($(a)), B = OYUN.kutu($(b)); parmak.set(e.pointerId, OYUN.nokta(e)[0] > (A[2] + B[0]) / 2 ? b : a); goy(); };
    for (const k of [a, b]) { $(k).addEventListener('pointerdown', secim); $(k).addEventListener('pointermove', secim); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $(k).addEventListener(t, e => { parmak.delete(e.pointerId); goy(); }); }
  }
  { const e = $('E'), v = q => () => { pad.E = q; e.classList.toggle('on', q); }; e.addEventListener('pointerdown', v(true)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, v(false)); } $('S').addEventListener('pointerdown', () => SES.cal('korna', 1));
  // göz: basyp süýşür = töwerege seret, bir gezek bas = içinden/daşyndan
  const gozle = (o, dug) => {
    let id = null, x0 = 0, y0 = 0, b0 = 0, p0 = 0, t0 = 0, yol = 0;
    o.addEventListener('pointerdown', e => { if (id !== null || OYUN.mod !== 'oyun' && OYUN.mod !== 'salon') return; id = e.pointerId; try { o.setPointerCapture(id); } catch { } [x0, y0] = OYUN.nokta(e); b0 = bak.y; p0 = bak.p; t0 = performance.now(); yol = 0; bak.tut = true; if (dug) o.classList.add('on'); });
    o.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const [x, y] = OYUN.nokta(e), W = OYUN.boy()[0], dx = x - x0, dy = y - y0; yol = Math.max(yol, Math.hypot(dx, dy)); if (OYUN.mod === 'salon') { bak.orbit += (dx - (o.sx || 0)) / W * 5; o.sx = dx; return; } const k = (bak.ic ? 3.6 : 5.6) / W * OYUN.duyg('goz', 1.3); bak.y = sinir(b0 - dx * k * (bak.ic ? 1 : 1), -2.9, 2.9); bak.p = sinir(p0 + dy * k * (bak.ic ? -.6 : .6), bak.ic ? -.7 : -.15, bak.ic ? .8 : 1.1); });
    const bit = e => { if (e.pointerId !== id) return; id = null; o.sx = 0; bak.tut = false; o.classList.remove('on'); if (dug && e.type === 'pointerup' && yol < 9 && performance.now() - t0 < 450) bak.ic = !bak.ic; }; for (const t of ['pointerup', 'pointercancel']) o.addEventListener(t, bit);
  }; gozle($('goz'), true); gozle($('c'), false); gozle($('salon'), false);
  // sanaw we süýşürgiçler: ekran 90° öwrülende brauzer süýşürme ugruny ýalňyş alýar, şonuň üçin özümiz süýşürýäris
  for (const ic of [$('ic'), $('sic')]) {
    let id = null, x0 = 0, y0 = 0, s0 = 0, hal = 0, y1 = 0, t1 = 0, hz = 0, sl = null, kare = 0; // hal: 0 entek belli däl, 1 sanaw süýşýär, 2 süýşürgiç
    const ak = t => { const dt = Math.min(50, t - t1); t1 = t; ic.scrollTop -= hz * dt; hz *= Math.exp(-dt / 325); kare = Math.abs(hz) > .02 ? requestAnimationFrame(ak) : 0; };
    ic.addEventListener('pointerdown', e => { if (id !== null && e.isPrimary === false || e.button > 0) return; cancelAnimationFrame(kare); id = e.pointerId; [x0, y0] = OYUN.nokta(e); y1 = y0; s0 = ic.scrollTop; hal = hz = 0; t1 = performance.now(); sl = e.target.closest('.surgi'); if (e.pointerType === 'mouse') { if (sl) { hal = 2; sl.goy(x0); try { ic.setPointerCapture(id); } catch { } } else id = null; } });
    ic.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const [x, y] = OYUN.nokta(e), dx = Math.abs(x - x0), dy = Math.abs(y - y0); if (!hal && Math.max(dx, dy) > 6) { hal = sl && dx > dy ? 2 : 1; try { ic.setPointerCapture(id); } catch { } } if (hal === 2) sl.goy(x); else if (hal === 1) { const t = performance.now(), dt = t - t1; ic.scrollTop = s0 - (y - y0); if (dt > 4) { hz = hz * .4 + (y - y1) / dt * .6; y1 = y; t1 = t; } } });
    const bit = e => { if (e.pointerId !== id) return; id = null; if (hal === 1) { const t = performance.now(); if (t - t1 > 80) hz = 0; t1 = t; if (Math.abs(hz) > .05) kare = requestAnimationFrame(ak); } else if (sl && e.type === 'pointerup') sl.goy(OYUN.nokta(e)[0], true); };
    ic.addEventListener('pointerup', bit); ic.addEventListener('pointercancel', bit); ic.addEventListener('click', e => { if (hal === 1) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  const bas = (id, f) => { $(id).onclick = e => { e.currentTarget.blur(); f(); }; }; bas('men', () => ARAY.menu('is')); bas('gapan', nol); bas('map', ulyAc); bas('play', ARAY.basla); bas('bsalon', salonAc); bas('bmenu', () => ARAY.menu('saz')); bas('dowam', dowam); bas('uyap', dowam); bas('usan', () => { const a = $('sanaw').hidden; gizle('sanaw', !a); if (a) sanawCiz(); }); bas('snk', () => salonGos(-1)); bas('ssg', () => salonGos(1)); bas('syap', salonYap);
  bas('git', () => { if (!sec) return; const s = sec; dowam(); if (window.HAYAT && (HAYAT.is && HAYAT.is.id !== 'm1' || HAYAT.musderi)) { ARAY.mesaj('Ýol üýtgedilmedi', 'Ilki häzirki işiňizi tamamlaň.', 3); return; } OYUN.hedefKoy({ x: s.x, z: s.z, r: 22, ad: s.ad, erkin: true }); });
  bas('derrew', derrew);
  bas('sal', () => { const t = sira[si]; if (K.ulag.includes(t.ad)) { K.sec = t.ad; OYUN.sakla(); salonCiz(); } else if (K.pul >= t.fiyat) { ARAY.pul(-t.fiyat); K.ulag.push(t.ad); K.sec = t.ad; OYUN.sakla(); SES.ac(); SES.cal('varis', .5); SES.diz([['yol', 'ulag']], null, true); salonCiz(); yaz('smag', 'Täze ulagyňyz gutly bolsun!'); } });
}

/* ---------- Başlangyç ---------- */
function dolyEkran() {
  const pc = !matchMedia('(pointer:coarse)').matches; if (pc && (PROG || document.fullscreenElement || matchMedia('(display-mode:fullscreen)').matches)) return; // eýýäm doly ekran
  try { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; const y = f && f.call(d, { navigationUI: 'hide' }); if (y && y.then) y.then(() => pc ? navigator.keyboard && navigator.keyboard.lock && navigator.keyboard.lock(['Escape']) : screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => { }); } catch { } // Esc oýnuň menýusyna galýar
}
ARAY.basla = async () => {
  SES.ac(); dolyEkran(); gizle('start', true); const ilk = !K.yer, y = K.yer; ARAY.gara(true); OYUN.mod = 'oyun'; if (OYUN.arac.t.ad !== K.sec) await OYUN.ulagSec(K.sec);
  if (y) { OYUN.koy(y[0], y[1], y[2], y[3]); OYUN.yolaKoy(); } else OYUN.cykys(); OYUN.kilit = true; const t0 = performance.now(); while (performance.now() - t0 < 9000 && !OYUN.tam(170)) await new Promise(o => setTimeout(o, 60)); OYUN.kilit = false; gizle('hud', false); ARAY.gara(false); SES.diz([['yol', 'hos']], null, true); if (window.HAYAT) HAYAT.basla(ilk);
}; OYUN.basla = ARAY.basla;
ARAY.kur = () => { girdi(); $('play').textContent = K.yer ? 'Dowam et' : 'Başla'; $('bsalon').hidden = $('bmenu').hidden = false; pulYaz('pul'); };
OYUN.boyutla = () => { if (!$('uly').hidden) ukIste(); };
OYUN.serhet = () => { if (toastT < .1) ARAY.mesaj('Kartanyň çägi', 'Şu ýerden yza öwrüliň.', 3); };
let yerT = 0;
ARAY.adim = dt => {
  if (toastT > 0 && (toastT -= dt) <= 0) gizle('toast', true); if (sozT > 0 && (sozT -= dt) <= 0) gizle('sozb', true); if (OYUN.mod !== 'oyun') return; if ((gosT -= dt) <= 0) { gosT = .066; gosterge(); }
  const h = OYUN.hedef; if (h && h.erkin && Math.hypot(h.x - ben.x, h.z - ben.z) < h.r) { OYUN.hedefKoy(null); ARAY.mesaj(h.ad, 'Barmaly ýeriňize geldiňiz.', 4); SES.yol('bar'); }
  if ((yerT += dt) > 8) { yerT = 0; if (ben.asf && Math.abs(ben.kot) < 1) { K.yer = [+ben.x.toFixed(1), +ben.z.toFixed(1), +ben.h.toFixed(3), 0]; OYUN.sakla(); } }
};
})();
