#!/bin/bash
# Windows programmasyny ýygnaýar: ./yap.sh <çykyş.exe> [çykyş.html]
# Gerek: python3 (pillow), mingw-w64, libz-mingw-w64-dev. HTML: şol oýun, islendik brauzerde açylýan bir faýl.
set -euo pipefail
CIKIS=$(realpath -m "$1"); HTML=${2:+$(realpath -m "$2")}; YER=$(cd "$(dirname "$0")" && pwd); G=x86_64-w64-mingw32; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
python3 "$YER/tek.py" "$T/oyun.html"; cp "$YER"/basla.* "$T/"
python3 - "$T" "$YER/../android/res/mipmap-xxxhdpi/simge.png" "$YER/../android/res/mipmap-xxxhdpi/simge_tam.png" <<'P'
import sys, zlib
from PIL import Image, ImageDraw
T, kici, uly = sys.argv[1:]; b = open(T + '/oyun.html', 'rb').read(); open(T + '/oyun.z', 'wb').write(zlib.compress(b, 9))
open(T + '/oyun_boy.h', 'w').write(f'#define OYUN_BOY {len(b)}u\n#define OYUN_AD L"{zlib.crc32(b):08x}"\n')
B = 256; m = Image.new('L', (4 * B, 4 * B)); ImageDraw.Draw(m).rounded_rectangle((0, 0, 4 * B - 1, 4 * B - 1), 4 * 48, 255); u = Image.open(uly).convert('RGBA').resize((B, B), Image.LANCZOS); u.putalpha(m.resize((B, B), Image.LANCZOS))
u.save(T + '/simge.ico', sizes=[(s, s) for s in (16, 20, 24, 32, 40, 48, 64, 128, 256)])
P
cd "$T"; $G-windres -c 65001 basla.rc -O coff -o basla.res; $G-gcc -O2 -s -Wall -Wextra -Wno-misleading-indentation -municode -mwindows -static -o oyun.exe basla.c basla.res -lz -lshell32 -ladvapi32
mv oyun.exe "$CIKIS"; [ -z "$HTML" ] || mv oyun.html "$HTML"; ls -l "$CIKIS" ${HTML:+"$HTML"}
