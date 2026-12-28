package dama;

/**
 * Ekran karesinden dama tahtasını bulur ve taşları okur.
 *
 * Tahta: taş konmayan 32 kare hep boş ve aynı renktedir; taş konan 32 karenin köşeleri de taşın altında kalmaz.
 * Bu iki rengin en belirgin ayrıldığı yer tahtadır. Taş renkleri oyundan öğrenilir (alttakiler benim).
 */
public final class Reader {
    /** Tahtanın ekrandaki yeri (sol üst köşe ve bir karenin boyu, piksel). */
    public static final class Board {
        public float x, y, cell;
        /** Taşlar sol alt kareye konmuyorsa tahta aynalıdır. */
        public boolean mirror;
        public float quality;

        /** Oynanan karenin ekrandaki ortası. */
        public float cx(int s) { return x + (col(s) + .5f) * cell; }
        public float cy(int s) { return y + (7 - Rules.row(s) + .5f) * cell; }
        int col(int s) { return mirror ? 7 - Rules.col(s) : Rules.col(s); }
    }

    /** Oyunun görünüşü: boş kare ve taş renkleri, düz taşın resmi (damı ayırmak için). */
    public static final class Look {
        public int wood, mine, opp;
        public int[] manMine, manOpp;

        void swap() {
            int c = mine; mine = opp; opp = c;
            int[] m = manMine; manMine = manOpp; manOpp = m;
        }

        /** Bu renkteki düz taşın bilinen resmi; bilinmiyorsa null. */
        int[] man(int color) { return dist(color, mine) < 40 ? manMine : dist(color, opp) < 40 ? manOpp : null; }
    }

    /** Ekranda bizim çizdiğimiz yerler okumaya katılmaz. */
    public interface Mask {
        boolean covers(float x, float y);
    }

    /** Okunamayan kare: UNSURE - 1 / UNSURE / UNSURE + 1 (en çok rakibe / boşa / bana benziyor). */
    public static final int UNSURE = 9;
    static final int GRID = 16;
    /** Üç renge de bundan uzak nokta (süs, ışık) oy vermez. Gerçek ekranda taşların en çok %6'sı böyle. */
    private static final int STRANGE = 60 * 60;

    static boolean unsure(byte b) { return b > 1; }
    /** Okunamayan karede en yakın tahmin. */
    static byte guess(byte b) { return b > 1 ? (byte) (b - UNSURE) : b; }

    // ---- renk ----

    static int dist2(int a, int b) {
        int r = (a >> 16 & 255) - (b >> 16 & 255), g = (a >> 8 & 255) - (b >> 8 & 255), c = (a & 255) - (b & 255);
        return r * r + g * g + c * c;
    }

    static double dist(int a, int b) { return Math.sqrt(dist2(a, b)); }

    static int median(int[] c, int n) {
        int out = 0;
        int[] v = new int[n];
        for (int sh = 16; sh >= 0; sh -= 8) {
            for (int i = 0; i < n; i++) v[i] = c[i] >> sh & 255;
            java.util.Arrays.sort(v);
            out |= v[n / 2] << sh;
        }
        return out;
    }

    // ---- tahtayı bulma ----

    /** Tahtayı arar; bulamazsa null. */
    public static Board find(Frame f) {
        int dw = 180, step = Math.max(1, Math.round(f.w / (float) dw));
        dw = f.w / step;
        int dh = f.h / step;
        // küçültülmüş parlaklığın toplam tablosu
        int[] sum = new int[(dw + 1) * (dh + 1)];
        for (int y = 0; y < dh; y++) {
            int line = 0;
            for (int x = 0; x < dw; x++) {
                int a = f.rgb(x * step + step / 4, y * step + step / 4), b = f.rgb(x * step + step * 3 / 4, y * step + step * 3 / 4);
                line += (light(a) + light(b)) / 2;
                sum[(y + 1) * (dw + 1) + x + 1] = sum[y * (dw + 1) + x + 1] + line;
            }
        }
        float best = 0, bx = 0, by = 0, bc = 0;
        for (float c = Math.min(dw, dh) * .55f / 8; c * 8 <= Math.min(dw, dh) + 1; c += .4f)
            for (float y = 0; y + 8 * c <= dh; y += 2)
                for (float x = 0; x + 8 * c <= dw + 1; x += 2) {
                    if (!promising(sum, dw, dh, x, y, c)) continue;
                    float q = contrast(sum, dw, dh, x, y, c);
                    if (q > best) { best = q; bx = x; by = y; bc = c; }
                }
        if (best < 2) return null;
        // yakınında daha ince ara (önce küçük resimde, sonra gerçek piksellerde)
        for (float st = 1; st >= .25f; st /= 2)
            for (boolean go = true; go; ) {
                go = false;
                for (int k = 0; k < 6; k++) {
                    float d = (k & 1) == 0 ? st : -st, x = bx + (k < 2 ? d : 0), y = by + (k / 2 == 1 ? d : 0), c = bc;
                    if (k >= 4) { c += d / 8; x -= d / 2; y -= d / 2; }
                    float q = contrast(sum, dw, dh, x, y, c);
                    if (q > best) { best = q; bx = x; by = y; bc = c; go = true; }
                }
            }
        Board b = new Board();
        b.x = bx * step;
        b.y = by * step;
        b.cell = bc * step;
        for (int i = 0; i < 3; i++) if (!align(f, b)) return null;
        // taşlar hangi renkteki karelerde: ortası köşelerinden belirgin farklı olan kareler; hiç taş yoksa koyu kareler
        int[] pieces = new int[2], tone = new int[2];
        for (int r = 0; r < 8; r++)
            for (int c = 0; c < 8; c++) {
                int p = (c + 7 - r) & 1, mid = patch(f, b.x + (c + .5f) * b.cell, b.y + (r + .5f) * b.cell, .12f * b.cell);
                int near = 999;
                for (int k = 0; k < 4; k++) {
                    int cor = patch(f, b.x + (c + ((k & 1) == 0 ? .1f : .9f)) * b.cell, b.y + (r + (k < 2 ? .1f : .9f)) * b.cell, .03f * b.cell);
                    near = (int) Math.min(near, dist(mid, cor));
                    tone[p] += light(cor);
                }
                if (near > 45) pieces[p]++;
            }
        b.mirror = pieces[0] == pieces[1] ? tone[1] < tone[0] : pieces[1] > pieces[0];
        b.quality = check(f, b);
        return b.quality < 2 ? null : b;
    }

    /** Tahtanın yerini bir daha ölçer (açılırken hareket ediyor olabilir). Kaydıysa düzeltir ve true döner. */
    static boolean moved(Frame f, Board b) {
        Board n = new Board();
        n.x = b.x;
        n.y = b.y;
        n.cell = b.cell;
        if (!align(f, n) || Math.abs(n.x - b.x) + Math.abs(n.y - b.y) + 8 * Math.abs(n.cell - b.cell) < .04f * b.cell) return false;
        b.x = n.x;
        b.y = n.y;
        b.cell = n.cell;
        return true;
    }

    static int light(int c) { return (c >> 16 & 255) + (c >> 8 & 255) + (c & 255); }

    private static float box(int[] sum, int w, int h, float x, float y, int r) {
        int x0 = Math.max(0, Math.round(x) - r), y0 = Math.max(0, Math.round(y) - r), x1 = Math.min(w, Math.round(x) + r), y1 = Math.min(h, Math.round(y) + r);
        if (x1 <= x0 || y1 <= y0) return 0;
        return (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / (float) ((x1 - x0) * (y1 - y0));
    }

    /** Çabuk eleme: ortadaki iki satır ve iki sütunda komşu karelerin köşeleri iki ayrı renkte mi? */
    private static boolean promising(int[] sum, int w, int h, float x, float y, float c) {
        float d = 0;
        for (int i = 0; i < 8; i++) {
            float o = (i + .12f) * c, a = 3.12f * c, b = 4.12f * c;
            float e = box(sum, w, h, x + o, y + a, 1) - box(sum, w, h, x + o, y + b, 1) + box(sum, w, h, x + a, y + o, 1) - box(sum, w, h, x + b, y + o, 1);
            d += (i & 1) == 0 ? e : -e;
        }
        return Math.abs(d) > 16 * 35;
    }

    /** İki kare renginin ayrılığı (standart sapmaya göre). Bir renk hep boş karelerdir (orta + köşe), öbürü taşlı (sadece köşe). */
    private static float contrast(int[] sum, int w, int h, float x, float y, float c) {
        float m0 = 0, m1 = 0, v0 = 0, v1 = 0, c0 = 0, c1 = 0, w0 = 0, w1 = 0, o = .38f * c;
        for (int i = 0; i < 8; i++)
            for (int j = 0; j < 8; j++) {
                float cx = x + (j + .5f) * c, cy = y + (i + .5f) * c, s = 0, q = 0;
                for (int k = 0; k < 4; k++) {
                    float l = box(sum, w, h, cx + ((k & 1) == 0 ? -o : o), cy + (k < 2 ? -o : o), 1);
                    s += l;
                    q += l * l;
                }
                float l = box(sum, w, h, cx, cy, 2);
                if ((i + j & 1) == 0) { m0 += s; v0 += q; c0 += l; w0 += l * l; } else { m1 += s; v1 += q; c1 += l; w1 += l * l; }
            }
        return Math.max(apart(m0 + c0, v0 + w0, m1, v1), apart(m1 + c1, v1 + w1, m0, v0));
    }

    /** a: 160 örnek (128 köşe + 32 orta), b: 128 köşe. */
    private static float apart(float sa, float qa, float sb, float qb) {
        float ma = sa / 160, mb = sb / 128, d = Math.abs(ma - mb);
        return d <= 60 ? 0 : d / (float) Math.sqrt(qa / 160 - ma * ma + qb / 128 - mb * mb + 300);
    }

    /** İnce ayar: içteki 7 dikey ve 7 yatay çizginin yerini tek tek bulur, en uygun ızgarayı geçirir. */
    private static boolean align(Frame f, Board b) {
        double[] fit = new double[4];
        for (int axis = 0; axis < 2; axis++) {
            double sj = 0, sj2 = 0, sp = 0, sjp = 0;
            for (int j = 1; j < 8; j++) {
                float at = (axis == 0 ? b.x : b.y) + j * b.cell, span = .1f * b.cell, d = Math.max(1.5f, .03f * b.cell);
                int n = Math.max(4, Math.round(span * 2));
                double[] v = new double[2 * n + 1];
                double top = 0;
                for (int k = -n; k <= n; k++) {
                    float t = at + k * span / n;
                    double sum = 0;
                    for (int i = 0; i < 8; i++)
                        for (int h = 0; h < 4; h++) {
                            float o = (axis == 0 ? b.y : b.x) + (i + (h == 0 ? .1f : h == 1 ? .18f : h == 2 ? .82f : .9f)) * b.cell;
                            int p = light(axis == 0 ? at(f, t + d, o) : at(f, o, t + d)) - light(axis == 0 ? at(f, t - d, o) : at(f, o, t - d));
                            sum += (i + j & 1) == 0 ? p : -p;
                        }
                    v[k + n] = sum;
                    if (Math.abs(sum) > Math.abs(top)) top = sum;
                }
                double w = 0, wt = 0;
                for (int k = -n; k <= n; k++) {
                    double q = v[k + n] / top - .5;
                    if (q > 0) { w += q; wt += q * k * span / n; }
                }
                double p = at + wt / w;
                sj += j; sj2 += j * j; sp += p; sjp += j * p;
            }
            fit[axis + 2] = (7 * sjp - sj * sp) / (7 * sj2 - sj * sj);
            fit[axis] = (sp - fit[axis + 2] * sj) / 7;
        }
        if (Math.abs(fit[2] - fit[3]) > .04 * fit[2]) return false;
        b.x = (float) (fit[0] + 4 * fit[2] - 4 * (fit[2] + fit[3]) / 2);
        b.y = (float) (fit[1] + 4 * fit[3] - 4 * (fit[2] + fit[3]) / 2);
        b.cell = (float) (fit[2] + fit[3]) / 2;
        return true;
    }

    static int patch(Frame f, float cx, float cy, float r) {
        int[] c = new int[25];
        int n = 0;
        for (int i = -2; i <= 2; i++)
            for (int j = -2; j <= 2; j++) c[n++] = at(f, cx + j * r / 2, cy + i * r / 2);
        return median(c, n);
    }

    static int at(Frame f, float x, float y) {
        int X = Math.round(x), Y = Math.round(y);
        return f.rgb(X < 0 ? 0 : X >= f.w ? f.w - 1 : X, Y < 0 ? 0 : Y >= f.h ? f.h - 1 : Y);
    }

    /** Tahta hâlâ orada mı? 2'nin altı: yok (başka ekran, pencere açık...). */
    public static float check(Frame f, Board b) {
        if (b.x < -1 || b.y < -1 || b.x + 8 * b.cell > f.w + 1 || b.y + 8 * b.cell > f.h + 1) return 0;
        int[] n = new int[2];
        double[] m = new double[2], v = new double[2];
        for (int i = 0; i < 8; i++)
            for (int j = 0; j < 8; j++) {
                int play = ((i + 7 + j) & 1) == (b.mirror ? 1 : 0) ? 1 : 0; // taş konan kare mi
                for (int k = play; k < 5; k++) {
                    float o = k == 0 ? 0 : .40f, cx = b.x + (j + .5f + ((k & 1) == 0 ? -o : o)) * b.cell, cy = b.y + (i + .5f + (k <= 2 ? -o : o)) * b.cell;
                    int l = light(at(f, cx, cy));
                    n[play]++; m[play] += l; v[play] += (double) l * l;
                }
            }
        double a = m[0] / n[0], c = m[1] / n[1];
        return Math.abs(a - c) < 60 ? 0 : (float) (Math.abs(a - c) / Math.sqrt(v[0] / n[0] - a * a + v[1] / n[1] - c * c + 100));
    }

    // ---- taşları okuma ----

    /** Karedeki taş bölgesinin örnek noktaları (kare boyuna göre, ortadan). */
    private static final float[] PX, PY;

    static {
        int n = 0;
        float[] x = new float[400], y = new float[400];
        for (int i = -7; i <= 7; i++)
            for (int j = -7; j <= 7; j++)
                if (i * i + j * j <= 45) { x[n] = j * .054f; y[n++] = i * .054f; }
        PX = java.util.Arrays.copyOf(x, n);
        PY = java.util.Arrays.copyOf(y, n);
    }

    private static int cellColor(Frame f, Board b, int s, Mask mask) {
        int[] c = new int[PX.length];
        int n = 0;
        for (int i = 0; i < PX.length; i++) {
            float x = b.cx(s) + PX[i] * b.cell, y = b.cy(s) + PY[i] * b.cell;
            if (mask == null || !mask.covers(x, y)) c[n++] = at(f, x, y);
        }
        return n < 8 ? -1 : median(c, n);
    }

    /** Renkleri bu kareden öğrenir. Taşlar iki belirgin renge ayrılmıyorsa null. */
    public static Look learn(Frame f, Board b, Mask mask) {
        Look k = new Look();
        int[] cor = new int[128], col = new int[32];
        for (int s = 0; s < 32; s++)
            for (int i = 0; i < 4; i++)
                cor[s * 4 + i] = at(f, b.cx(s) + ((i & 1) == 0 ? -.42f : .42f) * b.cell, b.cy(s) + (i < 2 ? -.42f : .42f) * b.cell);
        k.wood = median(cor, 128);
        int far = -1;
        double fd = 0;
        boolean[] piece = new boolean[32];
        for (int s = 0; s < 32; s++) {
            col[s] = cellColor(f, b, s, mask);
            if (col[s] == -1) continue;
            double d = dist(col[s], k.wood);
            piece[s] = d > 45;
            if (piece[s] && d > fd) { fd = d; far = s; }
        }
        if (far < 0) return null;
        int a = col[far], c = -1;
        double cd = 0;
        for (int s = 0; s < 32; s++) if (piece[s] && dist(col[s], a) > cd) { cd = dist(col[s], a); c = col[s]; }
        if (cd < 45) return null;
        for (int it = 0; it < 4; it++) {
            int[] ga = new int[32], gc = new int[32];
            int na = 0, nc = 0;
            for (int s = 0; s < 32; s++) // süsü yüzünden ikisine de benzemeyen (dam) katılmaz
                if (piece[s] && Math.min(dist2(col[s], a), dist2(col[s], c)) < STRANGE) if (dist2(col[s], a) < dist2(col[s], c)) ga[na++] = col[s]; else gc[nc++] = col[s];
            if (na == 0 || nc == 0) return null;
            a = median(ga, na);
            c = median(gc, nc);
        }
        double ra = 0, rc = 0;
        int na = 0, nc = 0;
        for (int s = 0; s < 32; s++) if (piece[s]) if (dist2(col[s], a) < dist2(col[s], c)) { ra += Rules.row(s); na++; } else { rc += Rules.row(s); nc++; }
        boolean aMine = ra / na <= rc / nc;
        k.mine = aMine ? a : c;
        k.opp = aMine ? c : a;
        return k;
    }

    /** Her karede: 0 boş, 1 benim, -1 rakip; okunamazsa UNSURE'a yakın bir değer. */
    public static byte[] read(Frame f, Board b, Look k, Mask mask) {
        byte[] r = new byte[32];
        for (int s = 0; s < 32; s++) {
            int w = 0, m = 0, o = 0, seen = 0;
            for (int i = 0; i < PX.length; i++) {
                float x = b.cx(s) + PX[i] * b.cell, y = b.cy(s) + PY[i] * b.cell;
                if (mask != null && mask.covers(x, y)) continue;
                seen++;
                int c = at(f, x, y), dw = dist2(c, k.wood), dm = dist2(c, k.mine), dn = dist2(c, k.opp);
                if (Math.min(dw, Math.min(dm, dn)) > STRANGE) continue;
                if (dw <= dm && dw <= dn) w++; else if (dm <= dn) m++; else o++;
            }
            int n = w + m + o, top = Math.max(w, Math.max(m, o)), like = top == w ? 0 : top == m ? 1 : -1;
            // yarıdan azı görünen kareye güvenilmez (kenardaki ince şerit yanıltır); çoğu yabancı renkse boş da sayılmaz
            boolean sure = seen * 2 >= PX.length && top * 100 >= n * 58 && (like != 0 || n * 2 >= seen);
            r[s] = (byte) (n < 12 ? UNSURE : sure ? like : UNSURE + like);
        }
        return r;
    }

    /** Taşın ortasının küçük resmi. */
    static int[] face(Frame f, Board b, int s) {
        int[] g = new int[GRID * GRID];
        for (int i = 0; i < GRID; i++)
            for (int j = 0; j < GRID; j++)
                g[i * GRID + j] = at(f, b.cx(s) + ((j + .5f) / GRID - .5f) * .6f * b.cell, b.cy(s) + ((i + .5f) / GRID - .5f) * .6f * b.cell);
        return g;
    }

    /** Karelerdeki taşların ortak (ortanca) resmi: düz taş böyle görünür. */
    public static int[] typical(Frame f, Board b, byte[] occ, int who) {
        int n = 0;
        int[][] all = new int[32][];
        for (int s = 0; s < 32; s++) if (occ[s] == who) all[n++] = face(f, b, s);
        if (n == 0) return null;
        int[] out = new int[GRID * GRID], c = new int[n];
        for (int i = 0; i < out.length; i++) {
            for (int j = 0; j < n; j++) c[j] = all[j][i];
            out[i] = median(c, n);
        }
        return out;
    }

    /** Taşın düz taş resminden farkı (0-255 ortalama renk farkı); damda belirgin büyüktür. */
    public static double oddness(Frame f, Board b, int s, int[] man, Mask mask) {
        double sum = 0;
        int n = 0;
        for (int i = 0; i < GRID; i++)
            for (int j = 0; j < GRID; j++) {
                float x = b.cx(s) + ((j + .5f) / GRID - .5f) * .6f * b.cell, y = b.cy(s) + ((i + .5f) / GRID - .5f) * .6f * b.cell;
                if (mask != null && mask.covers(x, y)) continue;
                sum += dist(at(f, x, y), man[i * GRID + j]);
                n++;
            }
        return n < 30 ? 0 : sum / n;
    }

    /**
     * Oynayabilen taşlarımın altındaki sarı ışık (oyun gösteriyorsa sıra bendedir): alt 32 bit ışıklı kareler,
     * üst 32 bit bizim ok ya da düğmemiz örttüğü için bakılamayan kareler.
     */
    public static long glow(Frame f, Board b, Look k, byte[] occ, Mask mask) {
        long g = 0;
        for (int s = 0; s < 32; s++) {
            if (occ[s] != 1) continue;
            float x = b.cx(s), y = b.cy(s), low = .465f * b.cell, c = .41f * b.cell, r = .02f * b.cell;
            if (mask != null && (mask.covers(x, y + low) || mask.covers(x - c, y - c) || mask.covers(x + c, y - c) || mask.covers(x - c, y + c) || mask.covers(x + c, y + c))) {
                g |= 1L << s + 32;
                continue;
            }
            int cor = light(patch(f, x - c, y - c, r)) + light(patch(f, x + c, y - c, r)) + light(patch(f, x - c, y + c, r)) + light(patch(f, x + c, y + c, r));
            // son oynanan taşın karesi bütünüyle aydınlıktır, o sayılmaz
            if (yellow(patch(f, x, y + low, r)) - yellow(k.wood) > 25 && cor / 4 - light(k.wood) < 32) g |= 1L << s;
        }
        return g;
    }

    private static int yellow(int c) { return (c >> 8 & 255) - (c & 255); }
}
