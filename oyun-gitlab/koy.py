#!/usr/bin/env python3
"""«Aşgabat sürüjisi» oyununun son APK ve EXE dosyasını GitLab'a koyar (Türkmenistan'da VPN'siz iner). Botun sunucusunda:
  curl -fsSL https://raw.githubusercontent.com/Atabay77/Game/claude/fervent-ritchie-9os26e/oyun-gitlab/koy.py | sudo python3 -
GitLab anahtarını botun kendi ayar dosyasından okur; onu göstermez, hiçbir yere yazmaz. Botun ve VPN'in dosyalarına dokunmaz.
Dosyalar büyük (~33 MB), sunucunun belleği dar: her şey parça parça diskten geçer. Yeni sürümde aynı satır yeniden çalıştırılır, linkler değişmez.
"""
import base64, hashlib, json, os, re, sys, tempfile, urllib.error, urllib.parse, urllib.request

GIT = os.environ.get("OYUN_GIT", "https://raw.githubusercontent.com/Atabay77/Game/claude/loving-galileo-j2yxca")
LAB = os.environ.get("OYUN_LAB", "https://gitlab.com")
DB = os.environ.get("OYUN_DB", "/root/subbot.json")
FILES = [("Android", "android/asgabat-surujisi.apk", "oyun/AsgabatSurujisi.apk", b"PK", "https://da.gd/tmoyun"),
         ("Windows", "windows/asgabat-surujisi.exe", "oyun/AsgabatSurujisi.exe", b"MZ", "https://da.gd/tmoyunpc")]
PART = 3 * 65536  # 3'ün katı: base64 parçaları ucu ucuna eklenir


def ask(url, data=None, method=None, head=None):
    r = urllib.request.Request(url, data=data, method=method, headers=dict({"User-Agent": "oyun", "Content-Type": "application/json"}, **(head or {})))
    return urllib.request.urlopen(r, timeout=600)


def put(g, name, src, dst, magic, short):
    key, branch = {"PRIVATE-TOKEN": g["tok"]}, g.get("br") or "main"
    with tempfile.TemporaryFile(dir="/var/tmp") as f, tempfile.TemporaryFile(dir="/var/tmp") as body:
        sha = hashlib.sha256()
        with ask(f"{GIT}/{src}") as h:
            size = int(h.headers["Content-Length"])
            for b in iter(lambda: h.read(PART), b""): f.write(b); sha.update(b)
        got = f.tell(); f.seek(0)
        if got != size or size < 1000000 or f.read(2) != magic: return f"{name}: GitHub'dan bozuk indi, biraz sonra yeniden dene."
        sha = sha.hexdigest()

        api = f"{LAB}/api/v4/projects/{g['pid']}/repository"
        def there(ref):
            with ask(f"{api}/files/{urllib.parse.quote(dst, safe='')}?ref={urllib.parse.quote(ref, safe='')}", method="HEAD", head=key) as h: return h.headers.get("X-Gitlab-Content-Sha256")
        try: old = there(branch)
        except urllib.error.HTTPError as e:
            if e.code != 404: raise
            old = None
        if old != sha:
            print(f"{name} dosyası GitLab'a konuyor ({size / 1e6:.0f} MB)…", flush=True)
            a, z = json.dumps({"branch": branch, "commit_message": f"oyun {name}", "actions": [
                {"action": "update" if old else "create", "file_path": dst, "encoding": "base64", "content": "@"}]}).split("@")
            body.write(a.encode()); f.seek(0)
            for b in iter(lambda: f.read(PART), b""): body.write(base64.b64encode(b))
            body.write(z.encode()); n = body.tell(); body.seek(0)
            with ask(f"{api}/commits", body, "POST", dict(key, **{"Content-Length": str(n)})) as h: c = json.loads(h.read())
            if there(c["id"]) != sha: return f"{name}: GitLab'daki dosya GitHub'dakiyle aynı değil, yeniden dene."
    link = f"{g['web']}/-/raw/{branch}/{dst}"
    with ask(link, head={"Range": "bytes=0-1"}) as h:
        if h.read(2) != magic: return f"{name}: dosya kondu ama link açılmadı: {link}"
    print(f"✅ {name}: {short}\n   (açılmazsa: {link})", flush=True)


def main():
    if os.geteuid(): return "Yönetici yetkisi yok: satırın sonuna «sudo python3 -» yaz."
    if not os.path.exists(DB): return "Bu komut botun çalıştığı sunucuya (baza) yazılır: botun ayar dosyası burada yok."
    with open(DB, "rb") as f: found = re.findall(rb'"gl": ?(\{[^{}]*\})', f.read())
    g = next((x for x in map(json.loads, found) if x.get("tok") and x.get("pid") and x.get("web")), None)
    if not g: return "Botta GitLab ayarı yok (/indir gitlab …)."
    for x in FILES:
        error = put(g, *x)
        if error: return error


try: error = main()
except urllib.error.HTTPError as e: error = f"HTTP {e.code} — {e.url.split('?')[0]}" + (" (GitLab anahtarının süresi dolmuş ya da yetkisi yok)" if e.code in (401, 403) else "")
except OSError as e: error = f"Bağlantı hatası: {e}"
if error: sys.exit("❌ " + error)
