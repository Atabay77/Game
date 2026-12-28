#!/usr/bin/env python3
"""Son APK'yı GitLab'a koyar: gitlab.com Türkmenistan'da VPN'siz açılıyor, GitHub açılmıyor. Botun sunucusunda:
  curl -fsSL https://raw.githubusercontent.com/Atabay77/Game/claude/fervent-ritchie-9os26e/dama-yardimcisi/tools/gitlab_koy.py | sudo python3 -
GitLab anahtarını botun kendi ayar dosyasından okur; onu göstermez, hiçbir yere yazmaz. Botun ve VPN'in dosyalarına dokunmaz.
Yeni sürümde aynı satır yeniden çalıştırılır, indirme linki değişmez.
"""
import base64, hashlib, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

GIT = os.environ.get("DAMA_GIT", "https://raw.githubusercontent.com/Atabay77/Game/claude/fervent-ritchie-9os26e/dama-yardimcisi")
LAB = os.environ.get("DAMA_LAB", "https://gitlab.com")
DB = os.environ.get("DAMA_DB", "/root/subbot.json")
FILE, SHORT = "dama/DamaYardimcisi.apk", "https://da.gd/tmdama2"


def ask(url, data=None, method=None, head=None):
    r = urllib.request.Request(url, data=json.dumps(data).encode() if data else None, method=method,
                               headers=dict({"User-Agent": "dama", "Content-Type": "application/json"}, **(head or {})))
    with urllib.request.urlopen(r, timeout=300) as h:
        return h.headers, h.read()


def main():
    if os.geteuid(): return "Yönetici yetkisi yok: satırın sonuna «python3 -» yerine «sudo python3 -» yaz."
    if not os.path.exists(DB): return "Bu komut botun çalıştığı sunucuya (baza) yazılır: botun ayar dosyası burada yok."
    with open(DB, "rb") as f: found = re.findall(rb'"gl": ?(\{[^{}]*\})', f.read())  # büyük dosya: yalnız bu bölüm çözülür, sunucunun belleği dolmaz
    g = next((x for x in map(json.loads, found) if x.get("tok") and x.get("pid") and x.get("web")), None)
    if not g: return "Botta GitLab ayarı yok (/indir gitlab …)."
    key, branch = {"PRIVATE-TOKEN": g["tok"]}, g.get("br") or "main"

    ver = ask(f"{GIT}/surum.txt?t={int(time.time())}")[1].decode().strip()
    apk = ask(f"{GIT}/DamaYardimcisi-{ver}.apk")[1]
    if apk[:2] != b"PK" or len(apk) < 1000000: return f"GitHub'daki {ver} dosyası bozuk indi, biraz sonra yeniden dene."
    sha = hashlib.sha256(apk).hexdigest()

    api = f"{LAB}/api/v4/projects/{g['pid']}/repository"
    at = lambda ref: f"{api}/files/{urllib.parse.quote(FILE, safe='')}?ref={urllib.parse.quote(ref, safe='')}"
    try: old = ask(at(branch), method="HEAD", head=key)[0].get("X-Gitlab-Content-Sha256")
    except urllib.error.HTTPError as e:
        if e.code != 404: raise
        old = None
    if old != sha:
        print(f"{ver} GitLab'a konuyor ({len(apk) / 1e6:.1f} MB)…", flush=True)
        c = json.loads(ask(f"{api}/commits", {"branch": branch, "commit_message": f"dama {ver}", "actions": [
            {"action": "update" if old else "create", "file_path": FILE, "content": base64.b64encode(apk).decode(), "encoding": "base64"}]}, "POST", key)[1])
        if ask(at(c["id"]), method="HEAD", head=key)[0].get("X-Gitlab-Content-Sha256") != sha: return "GitLab'daki dosya GitHub'dakiyle aynı değil, yeniden dene."
    link = f"{g['web']}/-/raw/{branch}/{FILE}"
    if ask(link, head={"Range": "bytes=0-1"})[1][:2] != b"PK": return f"Dosya kondu ama link açılmadı: {link}"
    print(f"✅ Dama Yardımcısı {ver} GitLab'da\nVPN'siz indirme linki: {SHORT}\n(açılmazsa: {link})")


try: error = main()
except urllib.error.HTTPError as e: error = f"HTTP {e.code} — {e.url.split('?')[0]}" + (" (GitLab anahtarının süresi dolmuş ya da yetkisi yok)" if e.code in (401, 403) else "")
except OSError as e: error = f"Bağlantı hatası: {e}"
if error: sys.exit("❌ " + error)
