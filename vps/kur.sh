#!/bin/bash
# Aşgabat sürüjisi'ni bu Linux sunucusunda yayınlar: oyun tarayıcıda açılır, Windows ve Android dosyaları da iner.
# Root olarak çalıştırılır. Aynı komut yeniden çalıştırılınca oyunu günceller.
# Kendi klasörü (/opt/asgabat) ve hizmeti (asgabat) dışında bir şeye dokunmaz, dolu bir kapıyı (port) almaz.
# Kaldırmak: systemctl disable --now asgabat; rm -rf /opt/asgabat /etc/systemd/system/asgabat.service
set -euo pipefail; umask 022
KAYNAK=(https://github.com/Atabay77/Game/archive/refs/heads/claude/loving-galileo-j2yxca.tar.gz)
YER=/opt/asgabat; HIZMET=/etc/systemd/system/asgabat.service
dur() { echo "HATA: $*" >&2; exit 1; }

indir() { # arşivden yalnız oyun ve iki kurulum dosyası
  local k; for k in "${KAYNAK[@]}"; do
    rm -rf "$1"; mkdir -p "$1"; echo "İndiriliyor (yaklaşık 100 MB): $k"
    if curl -fsSL --retry 3 --connect-timeout 20 "$k" | tar xz -C "$1" --strip-components=1 --wildcards --no-wildcards-match-slash '*/asgabat.html' '*/asgabat' '*/windows/*.exe' '*/android/*.apk' 2>/dev/null; then return 0; fi
  done; return 1
}

kur() {
  [ "$(id -u)" = 0 ] || dur "Root gerekiyor. Komutun sonundaki bash yerine sudo bash yazın."
  local p; for p in curl tar gzip python3 systemctl; do command -v $p >/dev/null || dur "$p bulunamadı. Önce bunu kurun: apt-get install -y $p"; done
  mkdir -p $YER; [ "$(df -Pm $YER | awk 'NR==2{print $4}')" -ge 400 ] || dur "Diskte en az 400 MB boş yer gerekiyor."

  local T=$YER/yeni; indir $T || dur "Oyun indirilemedi. İnternet bağlantısına bakıp yeniden deneyin."
  [ -s $T/asgabat.html ] && [ -s $T/asgabat/oyun.js ] || dur "İnen arşiv eksik."
  mv $T/asgabat.html $T/index.html; mv $T/windows/*.exe $T/android/*.apk $T/; rmdir $T/windows $T/android
  find $T -type f \( -name '*.js' -o -name '*.json' -o -name '*.html' \) -exec gzip -9k {} +; chmod -R u=rwX,go=rX $YER
  rm -rf $YER/eski; [ ! -d $YER/oyun ] || mv $YER/oyun $YER/eski; mv $T $YER/oyun; rm -rf $YER/eski

  cat > $YER/sunucu.py <<'PY'
# Oyunun dosyalarını verir: gzip'li kopya, yarım kalan indirmeyi sürdürme, önbellek
import os, re
from socketserver import TCPServer
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
KOK = '/opt/asgabat/oyun'

class Sayfa(SimpleHTTPRequestHandler):
    protocol_version, server_version, sys_version, timeout, disable_nagle_algorithm = 'HTTP/1.1', 'asgabat', '', 60, True
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.apk': 'application/vnd.android.package-archive', '.exe': 'application/octet-stream'}

    def __init__(self, *a): super().__init__(*a, directory=KOK)
    def log_message(self, *a): pass
    def do_GET(self): self.ver(True)
    def do_HEAD(self): self.ver(False)

    def ver(self, govde):
        yol = self.translate_path(self.path); yol = os.path.join(yol, 'index.html') if os.path.isdir(yol) else yol
        gz = os.path.isfile(yol + '.gz') and 'gzip' in self.headers.get('Accept-Encoding', '')
        try: f = open(yol + '.gz' * gz, 'rb')
        except OSError: return self.send_error(404)
        with f:
            s = os.fstat(f.fileno()); boy = s.st_size; imza = f'"{s.st_mtime_ns:x}-{boy:x}"'; bas, son = 0, boy - 1
            aynı = self.headers.get('If-None-Match') == imza; m = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', ''))
            if m and self.headers.get('If-Range', imza) == imza and int(m[1]) < boy: bas, son = int(m[1]), min(int(m[2] or son), son)
            else: m = None
            self.send_response(304 if aynı else 206 if m else 200); self.send_header('ETag', imza); self.send_header('Vary', 'Accept-Encoding')
            self.send_header('Cache-Control', 'public, max-age=31536000, immutable' if '?s=' in self.path else 'no-cache')
            if aynı: return self.end_headers()
            self.send_header('Content-Type', self.guess_type(yol)); self.send_header('Content-Length', str(max(0, son - bas + 1))); self.send_header('Accept-Ranges', 'bytes')
            if gz: self.send_header('Content-Encoding', 'gzip')
            if m: self.send_header('Content-Range', f'bytes {bas}-{son}/{boy}')
            self.end_headers(); f.seek(bas); kalan = son - bas + 1 if govde else 0
            while kalan > 0 and (b := f.read(min(kalan, 1 << 18))): self.wfile.write(b); kalan -= len(b)

class Sunucu(ThreadingHTTPServer):
    request_queue_size = 128
    def server_bind(self): TCPServer.server_bind(self)  # makine adını DNS'e sorup beklemesin
    def handle_error(self, *a): pass  # yarıda kapanan bağlantılar

Sunucu(('', int(os.environ['KAPI'])), Sayfa).serve_forever()
PY

  # kapı: önceki kurulumunki, yoksa ilk boş olan
  local KAPI; KAPI=$(sed -n 's/^Environment=KAPI=//p' $HIZMET 2>/dev/null || true)
  [ -n "$KAPI" ] || KAPI=$(python3 -c 'import socket
for k in (8080, 8000, 8888, 8081, 8090, 9000):
    s = socket.socket()
    try: s.bind(("", k)); print(k); break
    except OSError: pass')
  [ -n "$KAPI" ] || dur "Boş kapı bulunamadı."
  cat > $HIZMET <<EOF
[Unit]
Description=Aşgabat sürüjisi oyun sayfası
After=network.target

[Service]
Environment=KAPI=$KAPI
ExecStart=$(command -v python3) $YER/sunucu.py
User=nobody
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
  systemctl daemon-reload; systemctl enable -q asgabat; systemctl restart asgabat
  if command -v ufw >/dev/null && LC_ALL=C ufw status 2>/dev/null | grep -q '^Status: active'; then ufw allow "$KAPI/tcp" >/dev/null; fi
  if command -v firewall-cmd >/dev/null && firewall-cmd -q --state; then firewall-cmd -q --permanent --add-port="$KAPI/tcp"; firewall-cmd -q --add-port="$KAPI/tcp"; fi

  local i; for i in {1..30}; do curl --noproxy '*' -fsS -o /dev/null "http://127.0.0.1:$KAPI/" 2>/dev/null && break; sleep 1; done
  if ! curl --noproxy '*' -fsS "http://127.0.0.1:$KAPI/" | grep 'Aşgabat sürüjisi' >/dev/null; then
    systemctl status asgabat --no-pager -l 2>&1 | tail -n 25 || true; ls -ld /opt $YER $YER/sunucu.py; dur "Sayfa açılmadı. Yukarıdaki yazıları bana gönderin."
  fi
  local IP ADRES KISA DIS; IP=$(curl -4fsS -m 10 https://da.gd/ip 2>/dev/null || hostname -I | awk '{print $1}'); ADRES=http://$IP:$KAPI/
  KISA=$(curl -fsS -m 10 -G https://da.gd/s --data-urlencode "url=$ADRES" 2>/dev/null || true); DIS=$(curl -fsS -m 15 -G https://da.gd/up --data-urlencode "url=$ADRES" 2>/dev/null || true)
  echo; echo "Oyun hazır:  $ADRES"; [ -z "$KISA" ] || echo "Kısa adres:  $KISA"; echo "Windows:     ${ADRES}asgabat-surujisi.exe"; echo "Android:     ${ADRES}asgabat-surujisi.apk"
  [ "$DIS" != 0 ] || echo "DİKKAT: Dışarıdan ulaşılamadı. VPS panelindeki güvenlik duvarında $KAPI numaralı kapıyı (TCP) açın."
}
kur
