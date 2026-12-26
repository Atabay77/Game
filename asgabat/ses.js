/* Aşgabat sürüjisi – sesler: hereketlendiriji, şäher, türkmen dilindäki sözler. Ses bolmasa-da sözleriň wagty we ýazgysy işleýär. */
(function () {
'use strict';
const SES = window.SES = { cevre: {} }, OYUN = window.OYUN, K = OYUN.K, ben = OYUN.ben, sinir = OYUN.sinir;
const DON = { motor1: 4.77601, motor2: 5, lastik: 1.68644, sehir: 14, ruzgar: 6 }, YER = { siren: 4.5, suw: 6.5, bazar: 7.5, caga: 7.5 }, ILK = ['korna', 'carpma', 'gapy', 'pul', 'varis'], AZ = ['yol', 'polis', 'satyjy']; // san: aýlawyň uzynlygy (sn)
let ac = null, cikis = null, soz = {}; const ses = {}, ini = {}, don = {}, son3 = []; // son3: iň soňky ulanylan uly söz toparlary
SES.hazir = fetchSoz(); function fetchSoz() { return INDIR('veri/soz.json', 'json').then(v => { soz = v; }).catch(h => console.warn(h)); }
/* sözleri 24 kHz-de açýarys: telefon ýady üçin */
async function coz(b, s) { if (s) try { const A = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new A(1, 1, 24000); return await new Promise((y, h) => o.decodeAudioData(b.slice(0), y, h)); } catch { } return new Promise((y, h) => ac.decodeAudioData(b, y, h)); }
function al(k) { if (ses[k] || !ac) return Promise.resolve(ses[k]); return ini[k] || (ini[k] = INDIR('ses/' + k + '.mp3', 'ham').then(b => coz(b, k in soz)).then(b => { ses[k] = b; delete ini[k]; return b; }).catch(h => { delete ini[k]; console.warn(h); })); }
SES.grup = g => { if (!AZ.includes(g)) { const i = son3.indexOf(g); if (i >= 0) son3.splice(i, 1); son3.push(g); if (son3.length > 3) delete ses[son3.shift()]; } return al(g); };
function dongu(k, u) { return al(k).then(b => { if (!b || don[k]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .05; s.loopEnd = .05 + u; g.gain.value = 0; s.connect(g); g.connect(cikis); s.start(0, .05); don[k] = { s, g }; }); }
SES.ac = () => {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; }
  cikis = ac.createGain(); cikis.gain.value = K.ses ? 1 : 0; const c = ac.createDynamicsCompressor(); cikis.connect(c); c.connect(ac.destination); for (const k in DON) dongu(k, DON[k]); SES.hazir.then(() => { al('yol'); ILK.forEach(al); });
};
SES.dur = d => { if (ac) d ? ac.suspend() : ac.resume(); }; SES.kapat = v => { K.ses = !v; if (cikis) cikis.gain.value = v ? 0 : 1; };
SES.cal = (k, v = 1, hiz = 1) => { if (!ac || ac.state !== 'running') return; if (!ses[k]) { al(k); return; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = ses[k]; s.playbackRate.value = hiz; g.gain.value = v; s.connect(g); g.connect(cikis); s.start(); };

/* ---- sözler: nobat ---- */
let kuy = [], sm = null, bit = null;
SES.yazgy = (g, a) => (soz[g] && soz[g][a] || [])[2] || '';
SES.uz = (g, a) => (soz[g] && soz[g][a] || [])[1] || 0;
function cal2(q) {
  const v = soz[q.g] && soz[q.g][q.a]; q.kal = (v ? v[1] : 1.5) + .22; if (!ac || !v) return; const oyna = b => { if (!b || sm !== q || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = q.v || 1; s.connect(g); g.connect(cikis); s.start(0, v[0], v[1] + .05); q.s = s; };
  if (ses[q.g]) { SES.grup(q.g); oyna(ses[q.g]); } else { q.bek = 3.5; SES.grup(q.g).then(b => { if (sm === q && q.bek > 0) { q.bek = 0; oyna(b); } }); }
}
/* L: [[topar, söz, ses beýikligi], …]; f: hemmesi gutaranda */
SES.diz = (L, f, sessizce) => { SES.sus(); kuy = L.map(q => ({ g: q[0], a: q[1], v: q[2], sz: sessizce })); bit = f || null; };
SES.sus = () => { if (sm && sm.s) try { sm.s.stop(); } catch { } sm = null; kuy = []; bit = null; };
SES.gurle = () => !!sm || kuy.length > 0;
SES.yol = a => { if (SES.gurle()) return false; SES.diz([['yol', a]], null, true); return true; };

const YD = {}; SES.adim = dt => {
  if (sm) { if (sm.bek > 0) sm.bek -= dt; else if ((sm.kal -= dt) <= 0) sm = null; }
  if (!sm && kuy.length) { sm = kuy.shift(); cal2(sm); if (!sm.sz && window.ARAY) ARAY.yazgy(SES.yazgy(sm.g, sm.a), sm.kal + .3); } else if (!sm && bit) { const f = bit; bit = null; f(); }
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime, o = OYUN.mod === 'oyun' ? 1 : 0, v = Math.abs(ben.v), ku = sm ? .5 : 1, T = OYUN.arac.t, q = sinir((ben.dev - 1300) / 1000, 0, 1), g = ben.gaz, yk = (T.fiyat > 1400 ? .62 : 1) * (OYUN.bak.ic ? .8 : 1), ks = T.t100 > 15 ? .86 : T.t100 < 6.5 ? .9 : 1;
  const ay = (k, G, r) => { const s = don[k]; if (!s) return; s.g.gain.setTargetAtTime(G * ku, t, .06); if (r) s.s.playbackRate.setTargetAtTime(r, t, .04); };
  ay('motor1', o * yk * (1 - q) * (.30 + .28 * g), sinir(ben.dev / 850 * ks, .8, 2.8)); ay('motor2', o * yk * q * (.14 + .36 * g), sinir(ben.dev / 3700 * ks, .3, 1.6)); ay('lastik', o * ben.kay * .5, .9 + ben.kay * .2); ay('sehir', o * (OYUN.bak.ic ? .16 : .30)); ay('ruzgar', o * (sinir((v - 9) / 40, 0, 1) * .5 + (ben.asf ? 0 : Math.min(.25, v * .03))), .8 + v / 90);
  for (const k in YER) { const h = o * (SES.cevre[k] || 0); if (h > .01 && !don[k]) { if (!YD[k]) { YD[k] = 1; dongu(k, YER[k]).then(() => { YD[k] = 0; }); } } else ay(k, h); SES.cevre[k] = 0; }
};
document.addEventListener('visibilitychange', () => { if (ac) { if (document.hidden) ac.suspend(); else ac.resume(); } });
})();
