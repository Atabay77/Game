/* Aşgabat Sürüşü – arabalar, lambalar, bayraklar, duraklar, fıskiyeler ve küçük parça kurucu. */
(function () {
'use strict';
const T = THREE, C = CIZIM, G = C.G, M = C.M, DM = C.DM;

/* ---- parça kurucu: basit şekillerden renkli ağ ---- */
/* tür kodları: 0 mat 1 mermer 2 lastik 3 altın 4 jant 5 lamba camı 6 cam 7 far 8 krom 9 stop 10 boya 11 bina camı 12 bronz 13 pencereli mermer 14 trafik ışığı (yanan: boya rengi kırmızı/sarı/yeşil anahtarı) 15 kaya */
C.Yapi = () => {
  const v = [], n = [], c = [], i = []; let k = 0;
  const kose = (p, m, r, t, ao) => { v.push(p[0], p[1], p[2]); n.push(m[0] * 126, m[1] * 126, m[2] * 126); const a = ao === undefined ? 1 : ao; c.push(r[0] * 255, r[1] * 255, r[2] * 255, t * 16 + 15 * Math.min(1, a)); return k++; };
  const Y = {
    kose, ucgen: (a, b, d) => i.push(a, b, d),
    dort(a, b, d, e, r, t, ao) { // dört köşe, saat yönü tersine
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; let m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...m) || 1; m = m.map(q => q / l);
      const o = [kose(a, m, r, t, ao), kose(b, m, r, t, ao), kose(d, m, r, t), kose(e, m, r, t)]; i.push(o[0], o[1], o[2], o[0], o[2], o[3]); return Y;
    },
    kutu(x0, x1, y0, y1, z0, z1, r, t, ao) {
      const P = (x, y, z) => [x, y, z]; Y.dort(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), r, t, ao); Y.dort(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), r, t, ao);
      Y.dort(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), r, t, ao); Y.dort(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), r, t, ao);
      Y.dort(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), r, t); Y.dort(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), r, t); return Y;
    },
    /* dönel yüzey: prof = [[yarıçap,y],...], sg kenar; keskin=true düz yüzlü */
    donel(cx, cz, prof, sg, r, t, o = {}) {
      const a0 = o.a0 || 0, kes = o.keskin, R = o.renkler;
      for (let j = 0; j + 1 < prof.length; j++) {
        const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], dy = y1 - y0, dr = r1 - r0, l = Math.hypot(dy, dr) || 1; if (l < 1e-5) continue; const ny = -dr / l, nr = dy / l, rk = R ? R[j][0] : r, tk = R ? R[j][1] : t;
        for (let q = 0; q < sg; q++) {
          const A = a0 + q / sg * 2 * Math.PI, B = a0 + (q + 1) / sg * 2 * Math.PI, f = (a, rr, y, am) => kose([cx + Math.sin(a) * rr, y, cz + Math.cos(a) * rr], [Math.sin(am) * nr, ny, Math.cos(am) * nr], rk, tk), O = (A + B) / 2;
          const p = f(A, r0, y0, kes ? O : A), s = f(B, r0, y0, kes ? O : B), u = f(B, r1, y1, kes ? O : B), w = f(A, r1, y1, kes ? O : A); if (r0 > 1e-4) i.push(p, s, u); if (r1 > 1e-4) i.push(p, u, w);
        }
      } return Y;
    },
    silindir(x, z, y0, y1, r0, r1, sg, r, t, kapak) { Y.donel(x, z, [[r0, y0], [r1, y1]], sg, r, t); if (kapak) Y.donel(x, z, [[r1, y1], [0, y1 + 1e-4]], sg, r, t); return Y; },
    kure(x, y, z, rr, r, t, sg = 10, by = 1) { const p = []; for (let j = 0; j <= sg / 2; j++) { const a = j / (sg / 2) * Math.PI; p.push([Math.sin(a) * rr, y - Math.cos(a) * rr * by]); } const b = v.length / 3; Y.donel(x, z, p, sg, r, t); for (let q = b; q < v.length / 3; q++) { const m = [v[3 * q] - x, (v[3 * q + 1] - y) / by / by, v[3 * q + 2] - z], l = Math.hypot(...m) || 1; for (let h = 0; h < 3; h++) n[3 * q + h] = m[h] / l * 126; } return Y; },
    /* nokta dizisi boyunca boru; yar: yarıçap ya da dizi */
    boru(P, yar, sg, r, t) {
      let on = null; const m = P.length; let ref = [0, 1, 0];
      for (let j = 0; j < m; j++) {
        const a = P[Math.max(0, j - 1)], b = P[Math.min(m - 1, j + 1)]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...d) || 1; d = d.map(q => q / l); if (Math.abs(d[0] * ref[0] + d[1] * ref[1] + d[2] * ref[2]) > .95) ref = Math.abs(d[0]) < .9 ? [1, 0, 0] : [0, 0, 1];
        let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]; const q = Math.hypot(...u); u = u.map(h => h / q); const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], R = Array.isArray(yar) ? yar[j] : yar, s = [];
        for (let g = 0; g <= sg; g++) { const f = g / sg * 2 * Math.PI, e = [0, 1, 2].map(h => u[h] * Math.cos(f) + w[h] * Math.sin(f)); s.push(kose([P[j][0] + e[0] * R, P[j][1] + e[1] * R, P[j][2] + e[2] * R], e, r, t)); }
        if (on) for (let g = 0; g < sg; g++) i.push(on[g], on[g + 1], s[g + 1], on[g], s[g + 1], s[g]); on = s;
      } return Y;
    },
    halkaBoru(cx, cy, cz, R, rr, eks, sg, r, t, a0 = 0, a1 = 2 * Math.PI, s2 = 5) { const P = []; for (let j = 0; j <= sg; j++) { const a = a0 + (a1 - a0) * j / sg, x = Math.cos(a) * R, y = Math.sin(a) * R; P.push(eks === 'z' ? [cx + x, cy + y, cz] : eks === 'x' ? [cx, cy + y, cz + x] : [cx + x, cy, cz + y]); } return Y.boru(P, rr, s2, r, t); },
    /* çokgeni dikey uzat: pol [[x,z],...] */
    prizma(pol, y0, y1, r, t, o = {}) {
      let al = 0; const m = pol.length; for (let j = 0; j < m; j++) { const a = pol[j], b = pol[(j + 1) % m]; al += a[0] * b[1] - b[0] * a[1]; } const p = al > 0 ? pol.slice().reverse() : pol, oy = o.ust || 1, cx = p.reduce((s, q) => s + q[0], 0) / m, cz = p.reduce((s, q) => s + q[1], 0) / m, U = q => [cx + (q[0] - cx) * oy, cz + (q[1] - cz) * oy];
      for (let j = 0; j < m; j++) { const a = p[j], b = p[(j + 1) % m], A = U(a), B = U(b); Y.dort([a[0], y0, a[1]], [b[0], y0, b[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], r, t, o.ao); }
      if (o.kapak !== false) { const d = []; p.forEach(q => { const w = U(q); d.push(w[0], w[1]); }); const tr = KUT.earcut(d), b = k; p.forEach((q, j) => kose([d[2 * j], y1, d[2 * j + 1]], [0, 1, 0], o.catiR || r, o.catiT === undefined ? t : o.catiT)); for (let j = 0; j < tr.length; j += 3) { const a = tr[j], e = tr[j + 1], f = tr[j + 2], s = (d[2 * e] - d[2 * a]) * (d[2 * f + 1] - d[2 * a + 1]) - (d[2 * e + 1] - d[2 * a + 1]) * (d[2 * f] - d[2 * a]); if (s > 0) i.push(b + a, b + f, b + e); else i.push(b + a, b + e, b + f); } }
      return Y;
    },
    get say() { return i.length / 3; }, v, n, c, i,
    donustur(b, f) { for (let q = b; q < v.length / 3; q++) { const p = f([v[3 * q], v[3 * q + 1], v[3 * q + 2]], [n[3 * q], n[3 * q + 1], n[3 * q + 2]]); for (let h = 0; h < 3; h++) { v[3 * q + h] = p[0][h]; n[3 * q + h] = p[1][h]; } } return Y; },
    son: () => ({ v: new Float32Array(v), n: Int8Array.from(n), c: Uint8Array.from(c.map(q => Math.max(0, Math.min(255, q)))), i: k > 65535 ? new Uint32Array(i) : new Uint16Array(i) })
  }; return Y;
};

/* ---- parlak/metal/boya malzemesi: tür kodu köşe renginin alfa'sında; türe bağlı her şey köşede hesaplanır, pikselde tek küp yansıması kalır ---- */
const DONUS = `
mat3 eksen(vec3 a) { float y = a.x, p = a.y, r = a.z; mat3 Y = mat3(cos(y),0.,-sin(y), 0.,1.,0., sin(y),0.,cos(y)); mat3 P = mat3(1.,0.,0., 0.,cos(p),sin(p), 0.,-sin(p),cos(p)); mat3 R = mat3(cos(r),sin(r),0., -sin(r),cos(r),0., 0.,0.,1.); return Y * P * R; }`, TEKER = `
  void teker(inout vec3 p, inout vec3 n, float don, float dir) { vec3 m = vec3(p.x > 0. ? TK.x : -TK.x, TK.y, p.z < 0. ? TK.z : TK.w); p -= m; float c = cos(don), s = sin(don); mat3 D = mat3(1.,0.,0., 0.,c,s, 0.,-s,c); p = D * p; n = D * n; if (m.z < 0.) { c = cos(dir); s = sin(dir); mat3 E = mat3(c,0.,-s, 0.,1.,0., s,0.,c); p = E * p; n = E * n; } p += m; }`;
const vYer = filo => `attribute vec4 c; ${filo ? 'attribute vec4 TK; attribute vec4 iP; attribute vec4 iQ; attribute vec4 iR;' : 'uniform vec4 TK; uniform vec4 uQ; uniform vec4 uR;'}\n${DONUS}${TEKER}`;
const vKonum = filo => `vec3 pp = position, nn = normal; float kd = floor(c.a * 15.9375 + .001); ${filo ? 'vec4 q_ = iQ, r_ = iR;' : 'vec4 q_ = uQ, r_ = uR;'} if (TK.y > 0. && (kd == 2. || kd == 4.)) teker(pp, nn, q_.z, q_.w); vec3 yr = pp;
  ${filo ? 'mat3 Rn = eksen(vec3(iP.w, q_.x, q_.y)); nn = Rn * nn; pp = Rn * pp + iP.xyz;' : ''}`;
/* PUZ pürüz, MET metal, YAN ışıma payı; vMa: küp düzeyi, yansıma F0, metal, kenar yansıması – vPa: güneş parıltısının darlığı ve gücü */
const VMAL = 'flat varying highp int vKd; varying mediump vec4 vRe; flat varying mediump vec4 vMa; flat varying highp vec2 vPa; varying mediump vec3 vIs; varying highp vec3 vYr;\n';
const vMalz = (cila, cam) => `const float PUZ[16] = float[16](.78,.42,.95,.30,.30,.4,.03,.06,.14,.12,.42,.05,.38,.5,.35,.88); const float MET[16] = float[16](0.,0.,0.,1.,.85,0.,0.,.1,1.,0.,0.,0.,.85,0.,0.,0.);
void malz(float kd, vec4 r_) { int k = int(kd); vKd = k; float ao = clamp((c.a * 255. - 16. * kd) / 15. * 1.12, 0., 1.), rg = PUZ[k], mt = MET[k]; vec3 al = c.rgb * c.rgb; vIs = vec3(0.);
  if (k == 14) { vIs = al * (c.b > .25 ? r_.b : c.g > .5 ? r_.g : r_.r) * 5.; al *= .10; } al *= mix(ao, 1., .08); if (k == 10) { al *= r_.rgb; ${cila ? 'rg = .04;' : ''} } else if (k == 6) al = mix(vec3(dot(al, vec3(.33))), al, .25);
  if (k == 9) vIs = al * (.12 + 7. * r_.a); else if (k == 7) vIs = ${cam ? 'vec3(.32)' : 'al * .40'}; else if (k == 5) vIs = al * .28;
  float a2 = max(rg * rg, .03); a2 *= a2; vRe = vec4(al, smoothstep(.12, .75, ao)); vMa = vec4(clamp(8.6 + 2. * log2(rg), 0., 6.3), k == 6 || k == 11 ? .10 : .04, mt, 1. - rg * .9); vPa = vec2(.72 / a2, .25 / a2); }`;
const AYRINTI = `float kayaH(vec3 p, vec3 w) { vec3 q = p * .085, r = p * .31 + .37; return (texture2D(gGur, q.zy).r * w.x + texture2D(gGur, q.xz).r * w.y + texture2D(gGur, q.xy).r * w.z) * .72 + (texture2D(gGur, r.zy).g * w.x + texture2D(gGur, r.xz).g * w.y + texture2D(gGur, r.xy).g * w.z) * .28; }
vec3 kayaW(vec3 n) { vec3 w = pow(abs(n), vec3(4.)); return w / (w.x + w.y + w.z); }`;
const fAyrinti = `if (kd == 13) { kd = 1; vec3 an = abs(vN); if (an.y < .5) { vec2 q = an.x > an.z ? vDunya.zy : vDunya.xy; vec2 ks = vec2(4.6, 6.2), fw = max(fwidth(q), .001), f = (fract(q / ks) - .5) * ks; float yk = (ks.y - 1.7) * .5, r = 1.25, x = abs(f.x), y = f.y; float d = max(x - r, max(-y - yk, y > yk - r ? length(vec2(x, y - yk + r)) - r : -1.)); float w = max(fw.x, fw.y);
    if (w > 1.2) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .13, .16), .38); else if (d < 0.) { kd = 11; diffuseColor.rgb = vec3(.05, .085, .12); ma = vec4(.2, .10, 0., .95); } else if (d < .28) diffuseColor.rgb *= .80; } }
  if (kd == 1) { vec3 an = abs(vN); vec2 q = an.y > .7 ? vDunya.xz : an.x > an.z ? vDunya.zy : vDunya.xy; float uz = distance(vDunya, cameraPosition); mediump vec4 g = texture2D(gGur, q * .23), g2 = texture2D(gGur, q * .031); vec2 ks = vec2(1.2, .6); vec2 b = q / ks; b.x += .5 * mod(floor(b.y), 2.); vec2 f = min(fract(b), 1. - fract(b)) * ks; vec2 fw = max(fwidth(q), .001); float ek = max(1. - smoothstep(.0, 1., (f.x - .006) / fw.x), 1. - smoothstep(.0, 1., (f.y - .006) / fw.y)) * clamp(1. - uz / 70., 0., 1.); float h = texelFetch(gRas, ivec2(floor(b)) & 63, 0).x;
    diffuseColor.rgb *= (.90 + .16 * g.r - .10 * smoothstep(.55, .62, g.g) * (1. - smoothstep(.62, .70, g.g)) + .05 * (h - .5) + .10 * (g2.r - .5)) * (1. - .35 * ek); }
  else if (kd == 15) { float h = kayaH(vDunya, kayaW(vN)), y = texture2D(gGur, vec2(vDunya.y * .16 + h * .12, dot(vDunya.xz, vec2(.021, .017)))).r; diffuseColor.rgb *= (.42 + 1.15 * smoothstep(.22, .78, h)) * mix(vec3(1.06, .98, .90), vec3(.94, 1., 1.06), smoothstep(.35, .65, y)); }
  else if (kd == 11) { vec3 an = abs(vN); vec2 q = an.x > an.z ? vDunya.zy : vDunya.xy; vec2 ks = vec2(1.5, 3.6), fw = max(fwidth(q), .001), f = abs(fract(q / ks) - .5) * ks, c2 = clamp((vec2(.04, .11) - (ks * .5 - f)) / fw + .5, 0., 1.) * min(vec2(1.), vec2(.08, .22) / fw); cH = texelFetch(gRas, ivec2(floor(q / ks)) & 63, 0); float cE = 1. - (1. - c2.x) * (1. - c2.y); diffuseColor.rgb = mix(diffuseColor.rgb * (.7 + .6 * cH.x), vec3(.42, .44, .46), cE); ma.yw = mix(ma.yw, vec2(.03, .5), cE); }`;
/* kabin içi: ışın tavana mı, kapıya mı, cama mı çıkıyor (uKa: yarı en, tavan, tavanın önü ve arkası – uKb: cam altı, ön cam dibi) */
const KABIN_GUN = `uniform vec3 uGl; uniform vec4 uKa; uniform vec2 uKb; uniform vec3 uKo;
mediump float kabinGun() { vec3 p = vYr + uKo; float y = max(uGl.y, .05); vec2 q = p.xz + uGl.xz * (uKa.y - p.y) / y; mediump float ta = smoothstep(-.02, .02, uKa.x * .84 - abs(q.x)) * smoothstep(-.02, .02, min(q.y - uKa.z, uKa.w - q.y)); vec2 g = max(abs(uGl.xz), 1e-3), s = vec2(uKa.x - p.x * sign(uGl.x), uGl.z < 0. ? p.z - uKb.y : uKa.w - p.z) / g; return (1. - ta) * smoothstep(-.02, .02, p.y + y * min(s.x, s.y) - uKb.x); }
`;
C.pbr = (o = {}) => { // {filo, cila, tk, cam, cift, kes, ic: kabin içi, duz: ayrıntısız}
  const u = { TK: { value: o.tk || new T.Vector4(0, 0, 0, 0) }, uQ: { value: new T.Vector4() }, uR: { value: new T.Vector4(1, 1, 1, 0) }, uIc: { value: 0 } }; if (o.kes) u.uKes = { value: new T.Vector3() }; if (o.ic) Object.assign(u, { uGl: { value: new T.Vector3(0, 1, 0) }, uKa: { value: new T.Vector4() }, uKb: { value: new T.Vector2() }, uKo: { value: new T.Vector3() } }); const ay = !(o.duz || o.cam || o.cila || o.ic);
  const m = C.yama({ side: o.cift ? T.DoubleSide : T.FrontSide, transparent: !!o.cam, depthWrite: !o.cam }, { ad: 'pbr' + (o.filo ? 1 : 0) + (o.cila ? 1 : 0) + (o.cam ? 'c' : '') + (o.cift ? 'i' : '') + (o.kes ? 'k' : '') + (o.ic ? 'o' : '') + (ay ? 'a' : ''), u, gunes: o.ic && 'kabinGun()',
    vPar: vYer(o.filo) + VMAL + vMalz(o.cila, o.cam), vNor: vKonum(o.filo) + ' vec3 objectNormal = nn; malz(kd, r_); vYr = yr;', vPos: 'vec3 transformed = pp;',
    fPar: VMAL + 'mediump vec4 ma; mediump vec3 F0;\n' + (o.kes ? 'uniform vec3 uKes;\n' : '') + (o.cam ? 'uniform float uIc;\n' : '') + (o.ic ? KABIN_GUN : '') + (ay ? 'mediump vec4 cH = vec4(.5);\n' + AYRINTI : ''),
    fRenk: (o.kes ? 'if (uKes.z > .5 && vYr.z > uKes.x && abs(vYr.x) < uKes.y) discard;\n' : '') + 'int kd = vKd; diffuseColor.rgb = vRe.rgb; ma = vMa; totalEmissiveRadiance = vIs;' + (ay ? 'if (kd == 1 || kd == 13 || kd == 11 || kd == 15) { ' + fAyrinti + ' }' : '') + ' F0 = mix(vec3(ma.y), diffuseColor.rgb, ma.z); diffuseColor.rgb *= 1. - ma.z;',
    fNor: 'mediump vec3 vd = normalize(vDunya - cameraPosition); ' + (o.cift ? 'if (dot(normal, vd) > .2) { normal = -normal; ort = ortam(normal); }' : '') + (ay ? `
      if (kd == 15) { vec3 n = normalize(vN), w = kayaW(n); float e = .05, h = kayaH(vDunya, w); vec3 g = vec3(kayaH(vDunya + vec3(e, 0., 0.), w), kayaH(vDunya + vec3(0., e, 0.), w), kayaH(vDunya + vec3(0., 0., e), w)) - h; g = g / e * .62 * clamp(1. - distance(vDunya, cameraPosition) / 140., .25, 1.); g -= n * dot(g, n); normal = normalize(n - g); } else if (kd == 11) normal += (cH.yzw - .5) * .03;` : ''),
    fSon: `{ mediump float nv = abs(dot(normal, vd)), F = exp2((-5.55 * nv - 6.98) * nv); mediump vec3 rf = reflect(vd, normal), y = textureLod(gKup, rf, ma.x).rgb, Fs = F0 + (max(vec3(ma.w), F0) - F0) * F; ${o.cam ? '' : 'if (kd == 6 || kd == 3 || kd == 12) y = mix(y, vec3(dot(y, vec3(.4, .5, .15))), .7);'}
      mediump vec3 gs = gEp * min(18., vPa.y * exp2(vPa.x * (dot(rf, gGunes) - 1.)))${o.cila ? ' + gEp * exp2(9. * (dot(rf, gGunes) - 1.)) * .35' : ''}; outgoingLight += Fs * (y + gs * (ndl > 0. ? gGolge : 0.)) * vRe.a; }` + (o.cam ? ' { float fa = kd == 9 ? .5 : kd == 7 ? .16 : .46; fa *= mix(1., .28, uIc); diffuseColor.a = mix(fa, 1., (1. - .75 * uIc) * .85 * pow(1. - abs(dot(normal, vd)), 4.)); }' : '') });
  m.userData.u = u; return m;
};
/* bütün çoklu eşya ve trafik arabaları aynı malzemeyi paylaşır: çizimler arasında malzeme değişmez */
C.esyaMal = cila => M[cila ? 'esyaC' : 'esya'] || (M[cila ? 'esyaC' : 'esya'] = C.pbr({ filo: true, cila }));
const golgeMal = new T.ShaderMaterial({ polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, side: T.DoubleSide, vertexShader: `attribute vec4 iP; attribute vec4 iQ;\n${DONUS}\nvoid main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(eksen(vec3(iP.w, iQ.xy)) * position + iP.xyz, 1.); }`, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' });

/* ---- çoklu çizim kümesi ---- */
C.odak = [0, 0]; // gölge odağı (oyuncu)
C.Kume = (parca, en, o = {}) => { // o: {mal, golge, tk: teker yerleri (bütün örneklere tek değer)}
  if (C.pc) en *= 4;
  const g0 = C.model(parca), q = new T.InstancedBufferGeometry(); q.index = g0.index; for (const k in g0.attributes) q.setAttribute(k, g0.attributes[k]);
  const at = ['iP', 'iQ', 'iR'].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(4 * en), 4); a.setUsage(T.DynamicDrawUsage); q.setAttribute(k, a); return a; }); q.instanceCount = 0; if (o.tk) q.setAttribute('TK', new T.InstancedBufferAttribute(new Float32Array(o.tk.toArray()), 4, false, 1e5));
  const m = new T.Mesh(q, o.mal), gq = o.golge !== false ? new T.InstancedBufferGeometry() : null; let dg = null; m.frustumCulled = false; m.matrixAutoUpdate = false; C.sahne.add(m); if (gq) { gq.index = q.index; for (const k in q.attributes) gq.setAttribute(k, q.attributes[k]); gq.instanceCount = 0; const d = dg = new T.Mesh(gq, golgeMal); d.frustumCulled = false; d.matrixAutoUpdate = false; C.golge.add(d); }
  let n = 0, ny = 0; // ilk ny örnek yakında: yalnız onlar gölgeye girer
  return { mesh: m, en, sifirla() { n = ny = 0; }, ekle(x, y, z, a, p = 0, r = 0, t = 0, d = 0, R = 1, Gg = 1, B = 1, f = 0) {
    if (n >= en) return; let i = n; const dx = x - C.odak[0], dz = z - C.odak[1]; if (gq && dx * dx + dz * dz < 12100) { i = ny++; if (i < n) for (const k of at) k.array.copyWithin(4 * n, 4 * i, 4 * i + 4); }
    at[0].setXYZW(i, x, y, z, a); at[1].setXYZW(i, p, r, t, d); at[2].setXYZW(i, R, Gg, B, f); n++;
  }, bitir() { q.instanceCount = n; m.visible = n > 0; if (gq) { gq.instanceCount = ny; dg.visible = ny > 0; } if (n) at.forEach(a => { a.clearUpdateRanges(); a.addUpdateRange(0, 4 * n); a.needsUpdate = true; }); }, get n() { return n; } };
};

/* ---- arabalar ---- */
C.arabaKur = (veri, tur) => { // tur: 'ana' tek araç, yoksa filo
  const P = SEHIR.agCoz(veri), t = veri.teker, tk = new T.Vector4(Math.abs(t[0][0]), veri.r, t[0][2], t[1][2]), kutu = golgeKutu(P[0].v);
  if (tur === 'ana') {
    const m = C.pbr({ cila: true, tk, cift: true, kes: true }), o = new T.Mesh(C.model(P[0]), m); C.sahne.add(o); const L = [o]; let cam = null;
    if (P[1]) { const c = C.pbr({ cam: true, cift: true, tk }); c.userData.u.uQ = m.userData.u.uQ; c.userData.u.uR.value = m.userData.u.uR.value; cam = new T.Mesh(C.model(P[1]), c); cam.renderOrder = 25; C.sahne.add(cam); L.push(cam); }
    for (const k of L) { k.matrixAutoUpdate = false; k.frustumCulled = false; } return { o, cam, u: m.userData.u, cu: cam && cam.material.userData.u, r: veri.r, kutu };
  }
  return { yakin: C.Kume(P[0], 16, { mal: C.esyaMal(true), golge: false, tk }), uzak: C.Kume(P[1] || P[0], 40, { mal: C.esyaMal(), golge: false, tk }), r: veri.r, kutu };
};
/* simge yapı: tek köşe tamponu; uzaklaştıkça daha seyrek dizin listesi (veri.l) çizilir, yalnız görünen hücreler gider */
C.simgeEkle = veri => {
  const P = veri.P || SEHIR.agCoz(veri)[0], [x, z] = veri.yer, y = SEHIR.H(x, z) + (veri.yuk || 0), v = P.v, I = P.i; if (!M.simge) M.simge = C.pbr({});
  let b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < v.length; i += 3) b = [Math.min(b[0], v[i]), Math.min(b[1], v[i + 2]), Math.max(b[2], v[i]), Math.max(b[3], v[i + 2])];
  const L = [I], no = [0]; if (veri.l) { const r = SEHIR.Okur(SEHIR.coz(veri.l)); for (let q = r.u(); q > 0; q--) { const m = r.u(); if (!m) { no.push(no[no.length - 1]); continue; } const J = new I.constructor(3 * m); for (let k = 0, a = 0; k < m; k++) J[3 * k] = a += r.u(); for (let k = 0; k < m; k++) J[3 * k + 1] = J[3 * k] + r.s(); for (let k = 0; k < m; k++) J[3 * k + 2] = J[3 * k + 1] + r.s(); no.push(L.length); L.push(J); } }
  const J = new I.constructor(L.reduce((s, q) => s + q.length, 0)), bol = []; let q = 0; for (const l of L) { J.set(l, q); bol.push(q += l.length); } const boy = Math.max(b[2] - b[0], b[3] - b[1]), n = Math.min(6, Math.max(1, Math.round(boy / 40))), K = SEHIR.hucrele({ p: v, i: J }, b[0], b[1], boy / n + .01, n, bol);
  const g = C.model({ v, n: P.n, c: P.c, i: K.i }); g.boundingSphere = new T.Sphere(new T.Vector3((b[0] + b[2]) / 2, 0, (b[1] + b[3]) / 2), boy);
  const ag = [[C.sahne, M.simge, 0], [C.golge, DM.duz, 0], [C.golgeU, DM.duz, 2]].map(([s, m, gp]) => { const o = C.hucreli(new T.Mesh(g, m), K.hc, [1e9, 1e9, 1e9, 1e9]); if (veri.l) o.lod = { x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, r: boy / 2, uz: [160, 400, 850], p: no, golge: gp }; o.position.set(x, y, z); o.updateMatrix(); o.matrixAutoUpdate = false; o.gizli = false; s.add(o); if (s === C.sahne) C.HC.add(o); return o; }); C.uzakGolgeBoz(); C.yakinGolgeBoz();
  // çarpışma: ağın yarım metre yükseklikteki kesiti
  const kes = [], h = .5; for (let k = 0; k < I.length; k += 3) { const q = []; for (let e = 0; e < 3; e++) { const a = 3 * I[k + e], b = 3 * I[k + (e + 1) % 3], ya = v[a + 1] - h, yb = v[b + 1] - h; if (ya > 0 !== yb > 0) { const t = ya / (ya - yb); q.push(x + v[a] + (v[b] - v[a]) * t, z + v[a + 2] + (v[b + 2] - v[a + 2]) * t); } } if (q.length === 4 && Math.hypot(q[2] - q[0], q[3] - q[1]) > .02) kes.push(...q); }
  return { ag, x, y, z, kes };
};
/* arabanın/insanın yere düşen gölgesi: iki kutu (gövde + kabin) güneş yönünde süpürülür, yere tek dörtgenle çarpılarak basılır */
C.alti = en => {
  if (C.pc) en *= 3;
  const q = new T.InstancedBufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
  const at = ['iP', 'iQ', 'iR'].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(4 * en), 4); a.setUsage(T.DynamicDrawUsage); q.setAttribute(k, a); return a; }); q.instanceCount = 0; let n = 0;
  const m = new T.Mesh(q, C.yama({ depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, ek: { blending: T.CustomBlending, blendSrc: 200, blendDst: 202 } }, { ad: 'alti', duz: true,
    vPar: 'attribute vec4 iP; attribute vec4 iQ; attribute vec4 iR; varying highp vec2 vL; flat varying highp vec4 vA; flat varying highp vec4 vB; flat varying highp vec2 vO;', vNor: 'vec3 objectNormal = vec3(0., 1., 0.);',
    vPos: `float c = cos(iP.w), s = sin(iP.w); vec2 o = -gGunes.xz / gGunes.y; o = vec2(o.x * c - o.y * s, o.x * s + o.y * c); vec2 h = iQ.zw, k = o * iR.y; vec2 l = mix(-h - .45 + min(k, 0.), h + .45 + max(k, 0.), position.xz); vL = l; vA = vec4(h, iR.xy); vB = vec4(iR.zw, min(h, vec2(.65))); vO = o;
      vec3 transformed = vec3(l.x * c + l.y * s, 0., -l.x * s + l.y * c); transformed.y = transformed.x * iQ.x + transformed.z * iQ.y + .02; transformed += iP.xyz;`,
    vSon: '{ vec4 v = viewMatrix * w_; float L = length(v.xyz); v.xyz *= 1. - min(.45, L * .2) / L; gl_Position = projectionMatrix * v; }', // bordürün üstüne de düşsün: göze doğru 45 cm
    fPar: `varying highp vec2 vL; flat varying highp vec4 vA; flat varying highp vec4 vB; flat varying highp vec2 vO;
      float supur(vec2 p, vec2 y, float a, float b) { vec2 k = vO * (b - a), q = abs(p - vO * (a + b) * .5) - y - abs(k) * .5, n = normalize(vec2(-k.y, k.x)); return max(max(q.x, q.y), abs(dot(p, n)) - dot(y, abs(n))); }`,
    fRenk: '',
    cikis: `float g = min(supur(vL, vA.xy, .16, vA.z), supur(vL - vec2(0., (vB.x + vB.y) * .5), vec2(vA.x * .82, (vB.y - vB.x) * .5), vA.z * .8, vA.w)); mediump float a = 1. - smoothstep(-.07, .06, g); if (a > 0.) a *= golge();
      mediump float d = 1. - smoothstep(0., 1., length(max(abs(vL) - vA.xy + vB.zw * .4, 0.) / vB.zw)); gl_FragColor = vec4(mix(vec3(1.), vec3(.47, .50, .57), a) * (1. - d * d * .66), 1.);` }));
  m.frustumCulled = false; m.renderOrder = 2; C.sahne.add(m);
  return { sifirla() { n = 0; }, ekle(x, y, z, h, ex, ez, b) { if (n < en) { at[0].setXYZW(n, x, y, z, h); at[1].setXYZW(n, ex, ez, b[0], b[1]); at[2].setXYZW(n++, b[2], b[3], b[4], b[5]); } }, bitir() { q.instanceCount = n; m.visible = n > 0; for (const a of at) { a.clearUpdateRanges(); a.addUpdateRange(0, 4 * n); a.needsUpdate = true; } } };
};
/* gölge kutuları: yarı en, yarı boy, kaput yüksekliği, tepe, kabinin önü ve arkası */
const golgeKutu = C.golgeKutu = v => { let ust = 0, x = 0, a = 0, b = 0; for (let i = 0; i < v.length; i += 3) { ust = Math.max(ust, v[i + 1]); a = Math.min(a, v[i + 2]); b = Math.max(b, v[i + 2]); if (v[i + 1] > .3 && v[i + 1] < .62) x = Math.max(x, Math.abs(v[i])); } let c = 9, d = -9; for (let i = 0; i < v.length; i += 3) if (v[i + 1] > ust * .74) { c = Math.min(c, v[i + 2]); d = Math.max(d, v[i + 2]); } return [x, Math.max(-a, b), ust * .66, ust, c, d]; };

/* ---- sokak eşyaları ---- */
const BEYAZ = [.90, .90, .89], ALTIN = [.80, .62, .28], GUMUS = [.62, .64, .66], KOYU = [.18, .19, .20], CAM = [.92, .92, .86];
function hilal(Y, x, y, z, r, renk) { Y.halkaBoru(x, y, z, r, r * .16, 'z', 9, renk, 3, -.9, Math.PI + .9, 4); }
function lambaUzun(kol, kaba) { // uzun sokak lambası: 1 ya da 2 kol (kol +x yönünde)
  const Y = C.Yapi(); if (kaba) { Y.donel(0, 0, [[.13, 0], [.07, 9.6], [0, 10.9]], 4, BEYAZ, 0); for (const s of kol === 2 ? [1, -1] : [1]) { Y.boru([[0, 7.6, 0], [s * 1.2, 9.1, 0], [s * 2.7, 9.75, 0]], .06, 3, BEYAZ, 0); Y.kutu(s * 2.7 - .42, s * 2.7 + .42, 9.66, 9.8, -.12, .12, GUMUS, 0); } return Y.son(); }
  Y.donel(0, 0, [[.24, 0], [.24, .12], [.17, .2], [.15, 1.05], [.19, 1.1], [.19, 1.2], [.105, 1.32]], 10, BEYAZ, 0); Y.donel(0, 0, [[.105, 1.3], [.085, 5], [.065, 9.4], [.05, 10.1], [.02, 10.6], [0, 11.1]], 8, BEYAZ, 0);
  for (const y of [1.15, 3.2, 6.4, 9.3]) Y.donel(0, 0, [[.085, y - .06], [.135, y - .03], [.135, y + .03], [.08, y + .06]], 8, ALTIN, 3); Y.kure(0, 10.35, 0, .10, ALTIN, 3, 8);
  for (const s of kol === 2 ? [1, -1] : [1]) {
    const e = t => [s * (.05 + 2.75 * t), 7.55 + 2.55 * Math.sin(t * 1.35) - .25 * t * t, 0]; Y.boru([0, .15, .3, .45, .6, .8, 1].map(e), [.05, .05, .045, .042, .038, .034, .03], 6, BEYAZ, 0);
    Y.boru([[0, 6.6, 0], [s * .5, 7.05, 0], [s * 1.05, 7.95, 0], [s * 1.45, 9.2, 0]], .024, 4, BEYAZ, 0); Y.boru([[0, 9.2, 0], [s * .5, 9.25, 0], [s * 1.0, 9.05, 0]], .02, 4, BEYAZ, 0);
    for (const [x, y, r] of [[.42, 7.75, .26], [.86, 8.42, .22], [.36, 8.55, .20]]) Y.halkaBoru(s * x, y, 0, r, .016, 'z', 10, BEYAZ, 0, 0, 6.283, 4);
    const [x, y] = e(1); Y.kutu(x - .45, x + .45, y - .05, y + .06, -.13, .13, GUMUS, 0); Y.kutu(x - .36, x + .36, y - .085, y - .05, -.10, .10, CAM, 5);
  } return Y.son();
}
function lambaFener(kaba) { // beş fenerli, hilalli park lambası
  const Y = C.Yapi(), D = 4; const yer = [[0, 4.35, 0]]; for (let k = 0; k < D; k++) { const a = k / D * 6.2832 + .785; yer.push([Math.cos(a) * .62, 3.78, Math.sin(a) * .62]); }
  if (kaba) { Y.donel(0, 0, [[.12, 0], [.05, 4.3]], 4, GUMUS, 0); for (const [x, y, z] of yer) { Y.donel(x, z, [[.05, y], [.15, y + .08], [.17, y + .5], [0, y + .72]], 4, CAM, 5); } Y.boru([[-.45, 3.7, -.45], [.45, 3.7, .45]], .03, 3, GUMUS, 0); Y.boru([[.45, 3.7, -.45], [-.45, 3.7, .45]], .03, 3, GUMUS, 0); return Y.son(); }
  Y.donel(0, 0, [[.26, 0], [.26, .14], [.17, .24], [.13, .62], [.17, .68], [.17, .76], [.08, .9], [.065, 3.0], [.05, 4.3]], 8, GUMUS, 0); for (const y of [.72, 1.9, 2.75, 3.35]) Y.donel(0, 0, [[.07, y - .05], [.115, y - .02], [.115, y + .02], [.07, y + .05]], 8, ALTIN, 3);
  yer.forEach(([x, y, z], k) => {
    if (k) { const u = [x / .62, z / .62], P = t => [u[0] * (.04 + .58 * Math.sin(t * 1.57)), 3.05 + .22 * Math.sin(t * 4.4) * (1 - t) + .62 * t * t, u[1] * (.04 + .58 * Math.sin(t * 1.57))]; Y.boru([0, .2, .4, .6, .8, 1].map(P), .022, 5, GUMUS, 0); Y.boru([.0, .3, .6, 1].map(t => [u[0] * (.05 + .4 * Math.sin(t * 3.1)), 2.7 + .62 * t, u[1] * (.05 + .4 * Math.sin(t * 3.1))]), .014, 4, ALTIN, 3); }
    Y.donel(x, z, [[.03, y - .06], [.07, y], [.115, y + .05]], 6, GUMUS, 0, { keskin: 1 }); Y.donel(x, z, [[.105, y + .05], [.15, y + .46]], 6, CAM, 5, { keskin: 1 }); for (let h = 0; h < 6; h++) { const a = h / 6 * 6.2832; Y.boru([[x + Math.sin(a) * .112, y + .05, z + Math.cos(a) * .112], [x + Math.sin(a) * .156, y + .46, z + Math.cos(a) * .156]], .010, 3, GUMUS, 0); }
    Y.donel(x, z, [[.18, y + .45], [.18, y + .48], [.10, y + .58], [.03, y + .68], [0, y + .74]], 6, GUMUS, 0, { keskin: 1 }); if (!k) hilal(Y, x, y + .86, z, .075, ALTIN); else Y.kure(x, y + .76, z, .025, ALTIN, 3, 6);
  }); return Y.son();
}
function lambaKisa(kaba) { const Y = C.Yapi(); Y.donel(0, 0, [[.10, 0], [.055, 6.6]], kaba ? 4 : 7, GUMUS, 0); Y.boru([[0, 6.4, 0], [.5, 6.95, 0], [1.5, 7.1, 0]], .035, kaba ? 3 : 5, GUMUS, 0); Y.kutu(1.4, 2.1, 7.0, 7.12, -.12, .12, GUMUS, 0); if (!kaba) Y.kutu(1.45, 2.05, 6.97, 7.0, -.09, .09, CAM, 5); return Y.son(); }
function durak() { // kapalı, klimalı otobüs durağı
  const Y = C.Yapi(), W = 3.1, D = 1.05, H = 2.75; Y.kutu(-W, W, 0, .16, -D, D, [.7, .7, .7], 0); Y.kutu(-W - .25, W + .25, H, H + .22, -D - .35, D + .25, BEYAZ, 0); Y.kutu(-W * .5, W * .5, H + .22, H + .62, -D * .6, D * .4, BEYAZ, 0);
  for (const x of [-W, -W / 3, W / 3, W]) for (const z of [-D, D]) Y.kutu(x - .06, x + .06, .16, H, z - .06, z + .06, BEYAZ, 0); const cam = [.22, .32, .40];
  Y.kutu(-W, W, .5, H - .1, D - .02, D + .02, cam, 6); Y.kutu(-W, W, .16, .5, D - .04, D + .04, BEYAZ, 0); for (const s of [-1, 1]) { Y.kutu(s * W - .02, s * W + .02, .5, H - .1, -D, D, cam, 6); Y.kutu(s * W - .04, s * W + .04, .16, .5, -D, D, BEYAZ, 0); Y.kutu(s > 0 ? W / 3 : -W, s > 0 ? W : -W / 3, .5, H - .1, -D - .02, -D + .02, cam, 6); Y.kutu(s > 0 ? W / 3 : -W, s > 0 ? W : -W / 3, .16, .5, -D - .04, -D + .04, BEYAZ, 0); }
  Y.kutu(-W * .8, W * .8, .5, .58, D * .35, D * .85, [.35, .24, .15], 0); return Y.son();
}
function isikDiregi() { const Y = C.Yapi(); Y.donel(0, 0, [[.10, 0], [.065, 5.4]], 7, BEYAZ, 0); Y.boru([[0, 5.3, 0], [-1.6, 5.75, 0], [-3.6, 5.9, 0]], .05, 5, BEYAZ, 0); for (const [x, y] of [[-3.5, 5.1], [.0, 2.75]]) { Y.kutu(x - .19, x + .19, y - .02, y + 1.02, .02, .26, KOYU, 0); for (let k = 0; k < 3; k++) { const h = y + .83 - .33 * k; Y.donel(0, 0, [[.115, 0], [0, .001]], 12, [[1, .1, .08], [1, .62, .1], [.15, 1, .5]][k], 14); const b = Y.v.length / 3 - 48; Y.donustur(b, (p, n) => [[p[0] + x, h - p[2], .275], [0, 0, 126]]); } } return Y.son(); }
function direk() { const Y = C.Yapi(); Y.donel(0, 0, [[.16, 0], [.16, .15], [.05, .2], [.03, 9], [0, 9.02]], 7, [.82, .82, .82], 8); Y.kure(0, 9.06, 0, .07, ALTIN, 3, 8); return Y.son(); }
/* Türkmenistan bayrağı (tuvalde çizilir) */
C.bayrakCiz = (w = 512) => {
  const h = w * 2 / 3, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#00853a'; x.fillRect(0, 0, w, h); const s = w / 5.2, bx = w * .1; x.fillStyle = '#c9242b'; x.fillRect(bx, 0, s, h);
  const m = bx + s / 2; for (let k = 0; k < 5; k++) { const y = h * (.1 + .2 * k), r = h * .078; x.save(); x.translate(m, y); x.fillStyle = '#7a1218'; x.beginPath(); for (let j = 0; j < 8; j++) { const a = j / 8 * 6.283 + .39; x.lineTo(Math.cos(a) * r * 1.12, Math.sin(a) * r); } x.fill(); x.strokeStyle = '#f0b23c'; x.lineWidth = h * .008; x.stroke(); x.fillStyle = '#fff'; for (const [a, b] of [[-1, -1], [1, 1]]) { x.beginPath(); x.moveTo(0, 0); x.lineTo(a * r * .72, 0); x.lineTo(0, b * r * .66); x.fill(); } x.fillStyle = '#00853a'; for (const [a, b] of [[1, -1], [-1, 1]]) { x.beginPath(); x.moveTo(0, 0); x.lineTo(a * r * .72, 0); x.lineTo(0, b * r * .66); x.fill(); } x.fillStyle = '#f0b23c'; x.fillRect(-r * .14, -r * .14, r * .28, r * .28); x.fillStyle = '#7a1218'; x.beginPath(); x.moveTo(-s * .38, r * 1.3); x.lineTo(0, r * 1.06); x.lineTo(s * .38, r * 1.3); x.lineTo(0, r * 1.54); x.fill(); x.restore(); }
  const cx = w * .47, cy = h * .24, R = h * .15; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); x.fillStyle = '#00853a'; x.beginPath(); x.arc(cx - R * .28, cy + R * .16, R * .92, 0, 7); x.fill(); x.fillStyle = '#fff';
  for (const [a, b] of [[-.62, -.55], [-.1, -.62], [-.85, .02], [-.32, -.12], [-.5, .42]]) { x.beginPath(); for (let j = 0; j < 10; j++) { const q = j / 10 * 6.283 - 1.57, r = R * (j & 1 ? .08 : .19); x.lineTo(cx + a * R + Math.cos(q) * r, cy + b * R + Math.sin(q) * r); } x.fill(); } return c;
};
C.bayrakMalzeme = filo => { // dalgalanan bez
  const t = C.bayrakT || (C.bayrakT = new T.CanvasTexture(C.bayrakCiz())); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const yer = { value: new T.Vector4() }, mal = { map: t, side: T.DoubleSide, userData: { yer } };
  return C.yama(mal, { ad: 'bayrak' + (filo ? 1 : 0), vPar: `${filo ? 'attribute vec4 iP;' : 'uniform vec4 iP;'} uniform vec3 BB;`, u: { BB: { value: filo ? new T.Vector3(2.7, 1.8, 7.1) : new T.Vector3(52.5, 35, 96) }, iP: yer },
    vNor: `float fa = iP.x * .37 + iP.z * .21, sk = ${filo ? '1.' : '.09'}; float k1 = uv.x * ${filo ? '7.' : '9.'}, tz = gZaman * ${filo ? '5.5' : '1.7'} + fa; float dg = (sin(k1 - tz) * .6 + sin(k1 * 1.9 - tz * 1.7 + uv.y * 3.) * .25) * BB.x * .045 * smoothstep(0., .25, uv.x); float eg = cos(k1 - tz) * .30 + cos(k1 * 1.9 - tz * 1.7) * .2; vec2 yn = vec2(.8, -.6); vec3 objectNormal = normalize(vec3(-yn.y, 0., yn.x) + vec3(yn.x, 0., yn.y) * eg);`,
    vPos: 'vec3 transformed = iP.xyz + vec3(yn.x, 0., yn.y) * uv.x * BB.x * .96 + vec3(-yn.y, 0., yn.x) * dg + vec3(0., BB.z + uv.y * BB.y - uv.x * uv.x * BB.y * .16, 0.);' });
};
const bezGeo = (a, b) => { const g = new T.PlaneGeometry(1, 1, a, b); g.deleteAttribute('normal'); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); return g; };

/* Baş baýdak: 133 metrelik direkte dev bez */
C.buyukBayrak = (x, y, z) => { const m = new T.Mesh(bezGeo(48, 16), C.bayrakMalzeme(false)); m.material.userData.yer.value.set(x, y, z, 0); m.frustumCulled = false; C.sahne.add(m); return m; };

C.esyaKur = () => {
  const mal = C.esyaMal(), K = C.Kume, G2 = { mal }, GS = { mal, golge: false };
  const E = C.E = { u1: K(lambaUzun(1), 60, G2), u2: K(lambaUzun(2), 60, G2), f: K(lambaFener(), 60, G2), k: K(lambaKisa(), 40, G2), u1u: K(lambaUzun(1, 1), 700, GS), u2u: K(lambaUzun(2, 1), 700, GS), fu: K(lambaFener(1), 1400, GS), ku: K(lambaKisa(1), 480, GS), durak: K(durak(), 40, G2), direk: K(direk(), 120, G2), isik: K(isikDiregi(), 120, G2) };
  // bayrak bezi
  { const g = bezGeo(12, 4), q = new T.InstancedBufferGeometry(); q.index = g.index; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); const a = new T.InstancedBufferAttribute(new Float32Array(1920), 4); a.setUsage(T.DynamicDrawUsage); q.setAttribute('iP', a); q.instanceCount = 0; const m = new T.Mesh(q, C.bayrakMalzeme(true)); m.frustumCulled = false; C.sahne.add(m); E.bez = { q, a }; }
  // fıskiye
  { const q = new T.InstancedBufferGeometry(); const p = [], u = []; for (const [cx, cz] of [[1, 0], [0, 1], [.707, .707]]) { p.push(-cx, 0, -cz, cx, 0, cz, cx, 1, cz, -cx, 0, -cz, cx, 1, cz, -cx, 1, -cz); u.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); } q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); const a = new T.InstancedBufferAttribute(new Float32Array(4800), 4); a.setUsage(T.DynamicDrawUsage); q.setAttribute('iP', a); q.instanceCount = 0;
    const m = new T.Mesh(q, new T.ShaderMaterial({ uniforms: { gZaman: G.gZaman, gGur: G.gGur, gTon: G.gTon }, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'attribute vec4 iP; varying vec2 u; varying float f; void main(){ u = uv; f = fract(iP.x * .137 + iP.z * .311); float h = iP.w; vec3 p = vec3(position.x * h * .22, position.y * h, position.z * h * .22); gl_Position = projectionMatrix * viewMatrix * vec4(iP.xyz + p, 1.); }',
      fragmentShader: C.TONLA + `uniform float gZaman; uniform sampler2D gGur; varying vec2 u; varying float f; void main(){ float x = abs(u.x - .5) * 2., y = u.y; float ic = .10 + .10 * y; float dis = sqrt(max(0., 1. - y)) * .85 + .05; float n = texture2D(gGur, vec2(u.x * .35 + f, y * .5 - gZaman * .9)).r, n2 = texture2D(gGur, vec2(u.x * .8 + f, y * .4 + gZaman * .55)).g;
        float a = (1. - smoothstep(ic * .5, ic + .08, x)) * .85 * smoothstep(1.02, .8, y); a = max(a, (1. - smoothstep(dis * .55, dis, x)) * smoothstep(.30, .62, n2) * .55 * smoothstep(1., .55, y)); a *= .55 + .7 * n; if (a < .02) discard; gl_FragColor = vec4(tonla(vec3(1.045, 1.078, 1.1)), min(a, .9)); }` })); m.frustumCulled = false; m.renderOrder = 20; C.sahne.add(m); E.su = { q, a }; }
  return E;
};
let eM = [1e9, 0]; C.esyaBoz = () => { eM = [1e9, 0]; };
C.esyaGuncelle = (x, z) => {
  if (Math.hypot(x - eM[0], z - eM[1]) < 14 || !C.E) return; eM = [x, z]; const E = C.E, kq = C.kalite.yaricap / 1050, oy = C.kalite.oy, L = ['u1', 'u2', 'f', 'k', 'u1u', 'u2u', 'fu', 'ku', 'durak', 'direk']; L.forEach(k => E[k].sifirla()); C.direkler.forEach(k => k.sifirla()); C.engelLamba = window.SUS && SUS.engel ? SUS.engel.slice() : []; let nb = 0, ns = 0;
  for (const s of C.sek.values()) {
    const l = s.lamba; for (let i = 0; i < l.length; i += 5) { const dx = l[i] - x, dz = l[i + 2] - z, d = Math.hypot(dx, dz), t = l[i + 4], a = -l[i + 3]; if (d > (t === 0 ? 330 : t === 3 ? 550 : 900) * kq) continue; const y = l[i + 1]; if (d < 40) C.engelLamba.push(l[i], l[i + 2], t === 0 ? .24 : t > 3 ? .26 : .16, y); (t > 3 ? d < 46 * oy ? C.direkKume(t) : d < 300 * oy ? C.direkKume(t, 1) : E[t & 1 ? 'u2u' : 'u1u'] : E[(d < 42 * oy ? ['f', 'u1', 'u2', 'k'] : ['fu', 'u1u', 'u2u', 'ku'])[t]]).ekle(l[i], y, l[i + 2], a); }
    const p = s.nokta; for (let i = 0; i < p.length; i += 6) { const d = Math.hypot(p[i] - x, p[i + 2] - z), t = p[i + 4]; if (d < 40 && t === 0) C.engelLamba.push(p[i], p[i + 2], .16, p[i + 1]); if (d < 40 && t === 2) for (const k of [-2.1, 0, 2.1]) C.engelLamba.push(p[i] - Math.sin(p[i + 3]) * k, p[i + 2] + Math.cos(p[i + 3]) * k, 1.05, p[i + 1]); if (t === 0 && d < 420 * oy && nb < (C.pc ? 480 : 120) && p[i + 3] < 60) { E.direk.ekle(p[i], p[i + 1], p[i + 2], 0); E.bez.a.setXYZW(nb++, p[i], p[i + 1], p[i + 2], 0); } else if (t === 1 && d < 420 * oy && ns < (C.pc ? 1200 : 300)) E.su.a.setXYZW(ns++, p[i], p[i + 1] - .15, p[i + 2], 2.2 + 2.6 * SEHIR.karma(p[i], p[i + 2], 3)); else if (t === 2 && d < 420 * oy) E.durak.ekle(p[i], p[i + 1], p[i + 2], -p[i + 3] - Math.PI / 2); }
  }
  for (const f of C.fiskiEk || []) if (ns < (C.pc ? 1200 : 300) && Math.hypot(f[0] - x, f[2] - z) < 420 * oy) E.su.a.setXYZW(ns++, f[0], f[1], f[2], f[3]);
  L.forEach(k => E[k].bitir()); C.direkler.forEach(k => k.bitir()); E.bez.q.instanceCount = nb; E.bez.a.needsUpdate = true; E.su.q.instanceCount = ns; E.su.a.needsUpdate = true;
};
})();
