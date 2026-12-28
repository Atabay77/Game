#!/usr/bin/env python3
# Oýny bir HTML faýla ýygnaýar: internetsiz, iki gezek basyp islendik kompýuterde açylýar.
# ./tek.py <çykyş.html>
import base64, pathlib, re, sys
YER = pathlib.Path(__file__).resolve().parent; KOK = YER.parent; A = KOK / 'asgabat'
s = (KOK / 'asgabat.html').read_text('utf8')
def cal(a, b):                            # takyk bir gezek duşmaly
    global s
    if s.count(a) != 1: sys.exit(f'{s.count(a)} gezek duşdy: {a[:60]}')
    s = s.replace(a, b)
def blok(yol, m):
    if re.search(r'</script|<!--', m, re.I): sys.exit('blokda gadagan ýazgy: ' + yol)
    return f'<script type="text/plain" data-f="{yol}">{m}</script>'
B = []
for f in sorted(A.rglob('*')):
    if not f.is_file(): continue
    yol = f.relative_to(A).as_posix()
    B.append(blok(yol, f.read_text('utf8') if f.suffix in ('.js', '.json') else base64.b64encode(f.read_bytes()).decode()))
ikon = base64.b64encode((KOK / 'android/res/mipmap-xxxhdpi/simge.png').read_bytes()).decode()
cal('</title>', f'</title>\n<link rel="icon" href="data:image/png;base64,{ikon}">')
cal('\n<script>\n/* Ýükleýji', '\n' + '\n'.join(B) + '\n<script>\n/* Ýükleýji')
cal('\nbasla();\n})();', r'''
/* Bir faýlly görnüş: hemme zat sahypanyň içindäki bloklardan alynýar */
var BLOK = {}; document.querySelectorAll('script[data-f]').forEach(function (e) { BLOK[e.dataset.f] = e; });
var ic = function (yol) { if (!BLOK[yol]) throw Error('ýok: ' + yol); return BLOK[yol].textContent; };
window.INDIR = async function (yol, tur) {
  var m = ic(yol); inen[yol] = 1e12; cizgi(); if (tur === 'json') return JSON.parse(m);
  var d = atob(m), u = new Uint8Array(d.length); for (var i = 0; i < d.length; i++) u[i] = d.charCodeAt(i); return tur === 'blob' ? new Blob([u], { type: 'image/webp' }) : u.buffer;
};
betik = async function (ad) { var e = document.createElement('script'); e.textContent = ic(ad) + '\n//# sourceURL=' + ad; inen[ad] = 1e12; document.head.appendChild(e); cizgi(); await bekle(0); };
var Isci = window.Worker; window.Worker = function () { return new Isci(URL.createObjectURL(new Blob([['kutuphane.js', 'sehir.js', 'bina.js'].map(ic).join('\n;\n') + '\n;\n' + ic('isci.js').replace(/^importScripts.*$/m, '')], { type: 'text/javascript' }))); };
basla();
})();''')
pathlib.Path(sys.argv[1]).write_text(s, 'utf8'); print(sys.argv[1], round(len(s.encode()) / 1e6, 2), 'MB,', len(B), 'faýl')
