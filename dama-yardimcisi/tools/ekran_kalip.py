"""Otomatik oyunun aradığı düğme yazılarını ekran görüntülerinden keser: python3 ekran_kalip.py <bitiş.png> <menü.png> <çıktı>
Kayıt: her kalıp için genişlik, yükseklik (1 bayt), düğmenin ortasına uzaklık dx, dy (işaretli bayt), sonra beyazlık (540 genişlikteki ekrana göre)."""
import sys
import numpy as np
from PIL import Image
out = b''
for f, box, mid in ((sys.argv[1], (244, 1520, 418, 1582), (331, 1551)), (sys.argv[2], (370, 886, 538, 946), (454, 897))):
    im = Image.open(f).convert('RGB'); k = 540 / im.width
    x0, y0, x1, y1 = [v * k for v in box]
    w, h = round(x1 - x0), round(y1 - y0)
    a = np.array(im.resize((w, h), Image.BOX, box)).min(2)
    out += bytes([w, h]) + np.int8([round(mid[0] * k - x0 - w / 2), round(mid[1] * k - y0 - h / 2)]).tobytes() + a.astype(np.uint8).tobytes()
open(sys.argv[3], 'wb').write(out); print(len(out))
