/* Aşgabat sürüjisi – sesler: hereketlendiriji, şäher, türkmen dilindäki sözler. Ses bolmasa-da sözleriň wagty we ýazgysy işleýär. */
(function () {
'use strict';
const SES = window.SES = { cevre: {} }, OYUN = window.OYUN, K = OYUN.K, ben = OYUN.ben, sinir = OYUN.sinir;
const DON = { motor1: 4.77601, motor2: 5, lastik: 1.68644, sehir: 14, ruzgar: 6 }, YER = { siren: 4.5, suw: 6.5, bazar: 7.5, caga: 7.5 }, ILK = ['korna', 'carpma', 'gapy', 'pul', 'varis'], AZ = ['yol', 'polis', 'satyjy']; // san: aýlawyň uzynlygy (sn)
let ac = null, cikis = null, soz = {}; const ses = {}, ini = {}, don = {}, kol = {}, son3 = []; // son3: iň soňky ulanylan uly söz toparlary
SES.hazir = fetchSoz(); function fetchSoz() { return INDIR('veri/soz.json', 'json').then(v => { soz = v; }).catch(h => console.warn(h)); }
/* sözleri 24 kHz-de açýarys: telefon ýady üçin */
async function coz(b, s) { if (s) try { const A = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new A(1, 1, 24000); return await new Promise((y, h) => o.decodeAudioData(b.slice(0), y, h)); } catch { } return new Promise((y, h) => ac.decodeAudioData(b, y, h)); }
function al(k) { if (ses[k] || !ac) return Promise.resolve(ses[k]); return ini[k] || (ini[k] = INDIR('ses/' + k + '.mp3', 'ham').then(b => coz(b, k in soz)).then(b => { ses[k] = b; delete ini[k]; return b; }).catch(h => { delete ini[k]; console.warn(h); })); }
SES.grup = g => { if (!AZ.includes(g)) { const i = son3.indexOf(g); if (i >= 0) son3.splice(i, 1); son3.push(g); if (son3.length > 3) delete ses[son3.shift()]; } return al(g); };
/* üç ses ýoly: maşyn, adam, şäher; derejesi Sazlamalarda. Süýşürgiç 70-de adaty dereje */
const ADAM = ['bazar', 'caga'], MASYN = ['motor1', 'motor2', 'lastik', 'ruzgar', 'korna', 'carpma', 'gapy'], OZ = { masyn: 1, adam: .28, saher: .8 }, yolu = k => k in soz || ADAM.includes(k) ? kol.adam : k.startsWith('motor') ? kol.motor : MASYN.includes(k) ? kol.masyn : kol.saher;
SES.duzey = () => { if (!ac) return; cikis.gain.value = K.ses ? 1 : 0; for (const k in OZ) kol[k].gain.setTargetAtTime(OZ[k] * Math.pow(K.saz[k] / 70, 2), ac.currentTime, .03); };
function yollar() {                      // telefon dinamigi pes sesi çykaryp bilmeýär: hereketlendirijiniň orta sesi güýçlendirilýär
  cikis = ac.createGain(); const c = ac.createDynamicsCompressor(); c.threshold.value = -7; c.knee.value = 5; c.ratio.value = 14; c.attack.value = .002; c.release.value = .16; cikis.connect(c); c.connect(ac.destination);
  for (const k in OZ) { kol[k] = ac.createGain(); kol[k].gain.value = 0; kol[k].connect(cikis); }
  const f = (t, h, g) => { const q = ac.createBiquadFilter(); q.type = t; q.frequency.value = h; q.gain.value = g; return q; }, e = new Float32Array(1025), w = ac.createWaveShaper(); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; e[i] = Math.tanh(1.8 * x + .25) / 1.8 - Math.tanh(.25) / 1.8; } w.curve = e;
  const L = [kol.motor = ac.createGain(), w, f('lowshelf', 150, -5), f('highshelf', 420, 13), kol.masyn]; for (let i = 0; i + 1 < L.length; i++) L[i].connect(L[i + 1]); SES.duzey();
}
function dongu(k, u) { return al(k).then(b => { if (!b || don[k]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .05; s.loopEnd = .05 + u; g.gain.value = 0; s.connect(g); g.connect(yolu(k)); s.start(0, .05); don[k] = { s, g }; }); }
SES.ac = () => {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; }
  yollar(); for (const k in DON) dongu(k, DON[k]); SES.hazir.then(() => { al('yol'); ILK.forEach(al); });
};
SES.dur = d => { if (ac) d ? ac.suspend() : ac.resume(); }; SES.kapat = v => { K.ses = !v; SES.duzey(); };
SES.cal = (k, v = 1, hiz = 1) => { if (!ac || ac.state !== 'running') return; if (!ses[k]) { al(k); return; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = ses[k]; s.playbackRate.value = hiz; g.gain.value = v; s.connect(g); g.connect(yolu(k)); s.start(); };

/* ---- sözler: nobat ---- */
let kuy = [], sm = null, bit = null;
SES.yazgy = (g, a) => (soz[g] && soz[g][a] || [])[2] || '';
SES.uz = (g, a) => (soz[g] && soz[g][a] || [])[1] || 0;
function cal2(q) {
  const v = soz[q.g] && soz[q.g][q.a]; q.kal = (v ? v[1] : 1.5) + .22; if (!ac || !v) return; const oyna = b => { if (!b || sm !== q || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = q.v || 1; s.connect(g); g.connect(kol.adam); s.start(0, v[0], v[1] + .05); q.s = s; };
  if (ses[q.g]) { SES.grup(q.g); oyna(ses[q.g]); } else { q.bek = 3.5; SES.grup(q.g).then(b => { if (sm === q && q.bek > 0) { q.bek = 0; oyna(b); } }); }
}
/* L: [[topar, söz, ses beýikligi], …]; f: hemmesi gutaranda */
SES.diz = (L, f, sessizce) => { SES.sus(); kuy = L.map(q => ({ g: q[0], a: q[1], v: q[2], sz: sessizce })); bit = f || null; };
SES.sus = () => { if (sm && sm.s) try { sm.s.stop(); } catch { } sm = null; kuy = []; bit = null; };
SES.gurle = () => !!sm || kuy.length > 0;
SES.yol = a => { if (SES.gurle()) return false; SES.diz([['yol', a]], null, true); return true; };

/* ýanyňdan geçýän iň ýakyn iki ulagyň sesi */
const gec = [];
function gecer(t, o) {
  if (!don.motor2) return; while (gec.length < 2) { const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); s.buffer = ses.motor2; s.loop = true; s.loopStart = .05; s.loopEnd = .05 + DON.motor2; g.gain.value = 0; s.connect(g); g.connect(p); p.connect(kol.motor); s.start(0, .05 + gec.length * 2.1); gec.push({ s, g, p }); }
  const L = YOL.A.filter(c => c.d < 50).sort((a, b) => a.d - b.d), h = OYUN.kamH; gec.forEach((q, i) => { const c = L[i], dx = c ? c.x - ben.x : 0, dz = c ? c.z - ben.z : 0, d = Math.max(3, Math.hypot(dx, dz)), ya = c ? ((ben.vx + Math.sin(c.h) * c.v) * dx + (ben.vz + Math.cos(c.h) * c.v) * dz) / d : 0; q.g.gain.setTargetAtTime(c ? o * .5 * Math.pow(1 - Math.min(50, d) / 50, 2) * (.22 + .78 * Math.min(1, c.v / 15)) : 0, t, .09); if (!c) return; q.s.playbackRate.setTargetAtTime((c.T.yb > 4 ? .5 : .62) + c.v * .018 + sinir(ya, -30, 30) / 340, t, .08); if (q.p.pan) q.p.pan.setTargetAtTime((dx * Math.cos(h) - dz * Math.sin(h)) / d * .75, t, .05); });
}
/* sazlamalarda süýşürgiç üýtgände şol sesiň nusgasy eşidilýär */
let synK = '', synT = 0; SES.syna = k => { SES.ac(); if (k === 'adam') { if (!SES.gurle()) SES.diz([['yol', 'sag']], null, true); } else { synK = k; synT = 1.6; } };
const YD = {}; SES.adim = dt => {
  if (sm) { if (sm.bek > 0) sm.bek -= dt; else if ((sm.kal -= dt) <= 0) sm = null; }
  if (!sm && kuy.length) { sm = kuy.shift(); cal2(sm); if (!sm.sz && sm.g !== 'tel' && sm.g !== 'gez' && window.ARAY) ARAY.yazgy(SES.yazgy(sm.g, sm.a), sm.kal + .3); } else if (!sm && bit) { const f = bit; bit = null; f(); }
  if (!ac || ac.state !== 'running') return; if (synT > 0) synT -= dt; const t = ac.currentTime, o = OYUN.mod === 'oyun' ? 1 : 0, sy = synT > 0 ? synK : '', v = Math.abs(ben.v), ku = sm ? .75 : 1, T = OYUN.arac.t, dev = sy === 'masyn' ? 2800 : ben.dev, q = sinir((dev - 1300) / 1000, 0, 1), g = sy === 'masyn' ? .5 : ben.gaz, om = sy === 'masyn' ? 1 : o, yk = (T.fiyat > 12000 ? .72 : 1) * (OYUN.bak.ic ? .85 : 1), ks = T.t100 > 15 ? .86 : T.t100 < 6.5 ? .9 : 1;
  const ay = (k, G, r) => { const s = don[k]; if (!s) return; s.g.gain.setTargetAtTime(G * ku, t, .06); if (r) s.s.playbackRate.setTargetAtTime(r, t, .04); };
  ay('motor1', om * yk * (1 - q) * (.54 + .20 * g), sinir(dev / 850 * ks, .8, 2.8)); ay('motor2', om * yk * q * (.23 + .33 * g), sinir(dev / 3700 * ks, .3, 1.6)); ay('lastik', o * ben.kay * .6, .9 + ben.kay * .2); ay('sehir', (sy === 'saher' ? 1 : o) * (OYUN.bak.ic ? .16 : .30)); ay('ruzgar', o * (sinir((v - 7) / 36, 0, 1) * 1.1 + (ben.asf ? 0 : Math.min(.25, v * .03))), .8 + v / 90);
  gecer(t, o * ku); for (const k in YER) { const h = o * (SES.cevre[k] || 0); if (h > .01 && !don[k]) { if (!YD[k]) { YD[k] = 1; dongu(k, YER[k]).then(() => { YD[k] = 0; }); } } else ay(k, h); SES.cevre[k] = 0; }
};
document.addEventListener('visibilitychange', () => { if (ac) { if (document.hidden) ac.suspend(); else ac.resume(); } });
})();
