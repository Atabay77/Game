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
        /** Taş konan kareler öbürlerinden koyu mu? */
        boolean dark;
        /** Satranç tahtası: taşlar iki renk karede de durur, yalnız köşelere bakılır. */
        public boolean full;
        public float quality;

        /** Satranç karesinin ekrandaki ortası (sütun ve satır sol üstten, 0-7). */
        public float mx(int c) { return x + (c + .5f) * cell; }
        public float my(int r) { return y + (r + .5f) * cell; }

        /** Oynanan karenin ekrandaki ortası. */
        public float cx(int s) { return x + (col(s) + .5f) * cell; }
        public float cy(int s) { return y + (7 - Rules.row(s) + .5f) * cell; }
        int col(int s) { return mirror ? 7 - Rules.col(s) : Rules.col(s); }
    }

    /** Oyunun görünüşü: boş kare ve taş renkleri. */
    public static final class Look {
        public int wood, mine, opp;

        void swap() {
            int c = mine;
            mine = opp;
            opp = c;
        }
    }

    /** Ekranda bizim çizdiğimiz yerler okumaya katılmaz. */
    public interface Mask {
        boolean covers(float x, float y);
    }

    /** Okunamayan kare: UNSURE - 1 / UNSURE / UNSURE + 1 (en çok rakibe / boşa / bana benziyor). */
    public static final int UNSURE = 9;
    /** Boş olmadığı kesin, taşın rengi bilinmiyor: FULL - 1 / FULL / FULL + 1. */
    public static final int FULL = 19;
    /** Okumuz ya da düğmemiz örtüyor: HIDDEN - 1 / HIDDEN / HIDDEN + 1. */
    public static final int HIDDEN = 29;
    /** Üç renge de bundan uzak nokta (süs, ışık) oy vermez. Gerçek ekranda taşların en çok %6'sı böyle. */
    private static final int STRANGE = 60 * 60;
    /** Zeminin açığı ve koyusu aynı tondadır: gerçek ağaçta sapma en çok 10, ışıklı karede 18; perdenin altındaki altın 45, kırmızı 39. */
    private static final int TONE = 25 * 25;

    static boolean unsure(byte b) { return b > 1; }
    static boolean hidden(byte b) { return b >= HIDDEN - 1; }
    static boolean full(byte b) { return b >= FULL - 1 && b <= FULL + 1; }
    /** Okunamayan karede en yakın tahmin. */
    static byte guess(byte b) { return (byte) (hidden(b) ? b - HIDDEN : full(b) ? b - FULL : b > 1 ? b - UNSURE : b); }

    // ---- renk ----

    static int dist2(int a, int b) {
        int r = (a >> 16 & 255) - (b >> 16 & 255), g = (a >> 8 & 255) - (b >> 8 & 255), c = (a & 255) - (b & 255);
        return r * r + g * g + c * c;
    }

    static double dist(int a, int b) { return Math.sqrt(dist2(a, b)); }

    /** Yemek zorunluyken oyun, oynayamayan taşların üstüne yarı saydam kahverengi (85, 33, 6) bir perde çeker. */
    static int veil(int c) { return ((c >> 16 & 255) + 85) / 2 << 16 | ((c >> 8 & 255) + 33) / 2 << 8 | ((c & 255) + 6) / 2; }

    /** Zemin rengine uzaklık; aynı tonda değilse zemin sayılmaz. */
    private static int ground(int c, int wood) {
        int r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, x = wood >> 16 & 255, y = wood >> 8 & 255, z = wood & 255;
        float dot = r * x + g * y + b * z;
        return r * r + g * g + b * b - dot * dot / (x * x + y * y + z * z + 1) > TONE ? STRANGE + 1 : dist2(c, wood);
    }

    /** Altın sarısı mı: damın tacı ve seçilen taşın gideceği karelerdeki nokta (perdeli de olsa). Sarılık oranı taşlarda ve zeminde en çok .25, taçta .47-.55. */
    static boolean gold(int c) {
        int r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
        return r >= g && (g - b) * 10 > r * 3;
    }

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
    public static Board find(Frame f) { return find(f, false); }

    /** full: satranç tahtası (bütün karelerde taş olabilir). */
    public static Board find(Frame f, boolean full) {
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
        float[][] best = new float[40][]; // her kare boyunun en iyi yeri: puan, x, y, kare
        int sizes = 0;
        for (float c = Math.min(dw, dh) * .55f / 8; c * 8 <= Math.min(dw, dh) + 1; c += .4f, sizes++) {
            best[sizes] = new float[4];
            for (float y = 0; y + 8 * c <= dh; y += 2)
                for (float x = 0; x + 8 * c <= dw + 1; x += 2) {
                    if (!promising(sum, dw, dh, x, y, c)) continue;
                    float q = contrast(sum, dw, dh, x, y, c, full);
                    if (q > best[sizes][0]) best[sizes] = new float[]{q, x, y, c};
                }
        }
        // damada en iyisi yeter; satrançta taşlar köşeleri örtünce en yüksek puan kaymış bir yerde olabilir, sıradakiler de denenir
        for (int tries = full ? 6 : 1; tries > 0; tries--) {
            int k = 0;
            for (int i = 1; i < sizes; i++) if (best[i][0] > best[k][0]) k = i;
            if (best[k][0] < (full ? 1.2f : 2)) return null;
            Board b = place(f, full, sum, dw, dh, step, best[k].clone());
            if (b != null) return b;
            best[k][0] = 0;
        }
        return null;
    }

    /** Kaba yerin yakınında ince arar; orada tahta yoksa null. */
    private static Board place(Frame f, boolean full, int[] sum, int dw, int dh, int step, float[] at) {
        float best = at[0], bx = at[1], by = at[2], bc = at[3];
        // yakınında daha ince ara (önce küçük resimde, sonra gerçek piksellerde)
        for (float st = 1; st >= .25f; st /= 2)
            for (boolean go = true; go; ) {
                go = false;
                for (int k = 0; k < 6; k++) {
                    float d = (k & 1) == 0 ? st : -st, x = bx + (k < 2 ? d : 0), y = by + (k / 2 == 1 ? d : 0), c = bc;
                    if (k >= 4) { c += d / 8; x -= d / 2; y -= d / 2; }
                    float q = contrast(sum, dw, dh, x, y, c, full);
                    if (q > best) { best = q; bx = x; by = y; bc = c; go = true; }
                }
            }
        Board b = new Board();
        b.x = bx * step;
        b.y = by * step;
        b.cell = bc * step;
        for (int i = 0; i < 3; i++) if (!align(f, b)) return null;
        if (full) {
            b.full = true;
            b.dark = light(patch(f, b.x + 7.1f * b.cell, b.y + 7.9f * b.cell, .03f * b.cell)) > light(patch(f, b.x + 7.1f * b.cell, b.y + 6.9f * b.cell, .03f * b.cell));
            b.quality = check(f, b);
            return b.quality < 1.2f ? null : b;
        }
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
        b.dark = b.mirror == tone[1] < tone[0];
        b.quality = check(f, b);
        return b.quality < 2 ? null : b;
    }

    /** Tahtanın yerini bir daha ölçer (açılırken hareket ediyor olabilir). Belirgin kaydıysa true. */
    public static boolean moved(Frame f, Board b) {
        Board n = new Board();
        n.x = b.x;
        n.y = b.y;
        n.cell = b.cell;
        if (!align(f, n)) return false;
        boolean far = Math.abs(n.x - b.x) + Math.abs(n.y - b.y) + 8 * Math.abs(n.cell - b.cell) >= (b.full ? .15f : .04f) * b.cell; // satrançta taşlar çizgileri örter, ölçüm biraz oynar
        if (b.full && !far) return false;
        b.x = n.x;
        b.y = n.y;
        b.cell = n.cell;
        return far;
    }

    public static int light(int c) { return (c >> 16 & 255) + (c >> 8 & 255) + (c & 255); }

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
    private static float contrast(int[] sum, int w, int h, float x, float y, float c, boolean full) {
        float m0 = 0, m1 = 0, v0 = 0, v1 = 0, c0 = 0, c1 = 0, w0 = 0, w1 = 0, o = .38f * c;
        int[][] all = new int[2][full ? 128 : 0];
        for (int i = 0; i < 8; i++)
            for (int j = 0; j < 8; j++) {
                float cx = x + (j + .5f) * c, cy = y + (i + .5f) * c, s = 0, q = 0;
                for (int k = 0; k < 4; k++) {
                    float l = box(sum, w, h, cx + ((k & 1) == 0 ? -o : o), cy + (k < 2 ? -o : o), 1);
                    s += l;
                    q += l * l;
                    if (full) all[i + j & 1][(i * 8 + j) / 2 * 4 + k] = Math.round(l);
                }
                float l = box(sum, w, h, cx, cy, 2);
                if ((i + j & 1) == 0) { m0 += s; v0 += q; c0 += l; w0 += l * l; } else { m1 += s; v1 += q; c1 += l; w1 += l * l; }
            }
        if (full) return apart(all[0], all[1]);
        return Math.max(apart(m0 + c0, v0 + w0, m1, v1), apart(m1 + c1, v1 + w1, m0, v0));
    }

    /**
     * Satranç: köşelerin bir bölümünü taş örtebilir, onun için ortancalara ve ortadaki yarının sapmasına bakılır.
     * İki renk her satırda ve her sütunda görünmeli; yoksa tahta kaymıştır. Kare başına 4 örnek.
     */
    private static float apart(int[] a, int[] b) {
        int[][] v = new int[2][16];
        int sign = 0;
        for (int i = 0; i < 16; i++) {
            int[] n = new int[2];
            for (int j = 0; j < 8; j++) {
                int cell = i < 8 ? i * 8 + j : j * 8 + i - 8, t = (cell >> 3) + cell & 1;
                for (int k = 0; k < 4; k++) v[t][n[t]++] = (t == 0 ? a : b)[cell / 2 * 4 + k];
            }
            java.util.Arrays.sort(v[0]);
            java.util.Arrays.sort(v[1]);
            int e = v[0][8] - v[1][8];
            if (Math.abs(e) < 12 || (sign ^ e) < 0 && i > 0) return 0;
            sign = e;
        }
        java.util.Arrays.sort(a);
        java.util.Arrays.sort(b);
        int n = a.length, ma = a[n / 2], mb = b[n / 2], d = Math.abs(ma - mb);
        return d <= 50 ? 0 : d / (float) (a[n * 3 / 4] - a[n / 4] + b[n * 3 / 4] - b[n / 4] + 17);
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

    public static int at(Frame f, float x, float y) {
        int X = Math.round(x), Y = Math.round(y);
        return f.rgb(X < 0 ? 0 : X >= f.w ? f.w - 1 : X, Y < 0 ? 0 : Y >= f.h ? f.h - 1 : Y);
    }

    /** Tahta hâlâ orada mı? 2'nin altı: yok (başka ekran, pencere açık, tahta kaymış...). */
    public static float check(Frame f, Board b) {
        float edge = b.full ? .04f * b.cell : 1;
        if (b.x < -edge || b.y < -edge || b.x + 8 * b.cell > f.w + edge || b.y + 8 * b.cell > f.h + edge) return 0;
        int[] n = new int[2];
        double[] m = new double[2], v = new double[2];
        int[][] full = new int[2][128];
        int[][][] line = new int[2][16][17]; // her satırın ve sütunun köşeleri (sonuncu: kaç tane)
        for (int i = 0; i < 8; i++)
            for (int j = 0; j < 8; j++) {
                int play = ((i + 7 + j) & 1) == (b.mirror ? 1 : 0) ? 1 : 0; // taş konan kare mi
                for (int k = b.full ? 1 : play; k < 5; k++) {
                    float o = k == 0 ? 0 : .40f, cx = b.x + (j + .5f + ((k & 1) == 0 ? -o : o)) * b.cell, cy = b.y + (i + .5f + (k <= 2 ? -o : o)) * b.cell;
                    int l = light(at(f, cx, cy));
                    n[play]++; m[play] += l; v[play] += (double) l * l;
                    if (k == 0) continue;
                    if (b.full) full[play][(i * 8 + j) / 2 * 4 + k - 1] = l;
                    line[play][i][line[play][i][16]++] = l;
                    line[play][8 + j][line[play][8 + j][16]++] = l;
                }
            }
        if (b.full) return apart(full[0], full[1]);
        double a = m[0] / n[0], c = m[1] / n[1], d = b.dark ? a - c : c - a;
        if (d < 60) return 0;
        // iki renk her satırda ve her sütunda ayrı ayrı görünmeli; yoksa tahta kaymış ya da bir yanı kapanmıştır
        for (int i = 0; i < 16; i++) {
            java.util.Arrays.sort(line[0][i], 0, 16);
            java.util.Arrays.sort(line[1][i], 0, 16);
            int e = line[0][i][8] - line[1][i][8];
            if ((b.dark ? e : -e) < .4 * d) return 0;
        }
        return (float) (d / Math.sqrt(v[0] / n[0] - a * a + v[1] / n[1] - c * c + 100));
    }

    // ---- taşları okuma ----

    /** Karenin örnek noktaları (kare boyuna göre, ortadan): önce CORE tane orta nokta, sonra taşın kenar bölgesi. */
    private static final float[] PX, PY;
    private static final int CORE;

    static {
        int n = 0, core = 0;
        float[] x = new float[400], y = new float[400];
        for (int z = 0; z < 2; z++)
            for (int i = -8; i <= 8; i++)
                for (int j = -8; j <= 8; j++) {
                    int q = i * i + j * j;
                    if (z == 0 ? q > 28 : q <= 28 || q > 57) continue;
                    x[n] = j * .054f;
                    y[n++] = i * .054f - z * .02f;
                    if (z == 0) core = n;
                }
        PX = java.util.Arrays.copyOf(x, n);
        PY = java.util.Arrays.copyOf(y, n);
        CORE = core;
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

    /** Kullanıcının oyunundaki renkler; tahta o tahtaya benzemiyorsa null. */
    static Look known(Frame f, Board b) {
        Look k = new Look();
        k.wood = 0x7E4E3A;
        k.mine = 0xFFFCCB;
        k.opp = 0xCF4447;
        return dist(k.wood, wood(f, b)) < 25 ? k : null;
    }

    /** Taş konan karelerin zemini (köşelerinden). */
    private static int wood(Frame f, Board b) {
        int[] c = new int[128];
        for (int s = 0; s < 32; s++)
            for (int i = 0; i < 4; i++)
                c[s * 4 + i] = at(f, b.cx(s) + ((i & 1) == 0 ? -.42f : .42f) * b.cell, b.cy(s) + (i < 2 ? -.42f : .42f) * b.cell);
        return median(c, 128);
    }

    /** Renkleri bu kareden öğrenir. Taşlar iki belirgin renge ayrılmıyorsa null. */
    public static Look learn(Frame f, Board b, Mask mask) {
        Look k = new Look();
        int[] col = new int[32];
        k.wood = wood(f, b);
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

    /**
     * Her karede: 0 boş, 1 benim, -1 rakip; okunamazsa UNSURE'a, FULL'a ya da HIDDEN'a yakın bir değer.
     * Gerçek ekranda boş karenin ortası hep zemindir (son hamlenin halkası kenardadır); hamle noktası ortayı kaplar, kenarda zemin görünür;
     * taş kenarına kadar kapatır, damın tacı da dahil.
     */
    public static byte[] read(Frame f, Board b, Look k, Mask mask) {
        byte[] r = new byte[32];
        int vm = veil(k.mine), vo = veil(k.opp), edge = PX.length - CORE;
        for (int s = 0; s < 32; s++) {
            int mid = 0, seen = 0, mw = 0, w = 0, m = 0, o = 0, gold = 0, au = 0; // mid, mw, gold: ortada görünen nokta, zemin, altın; seen, w, au: bütün karede
            for (int i = 0; i < PX.length; i++) {
                float x = b.cx(s) + PX[i] * b.cell, y = b.cy(s) + PY[i] * b.cell;
                if (mask != null && mask.covers(x, y)) continue;
                int c = at(f, x, y);
                boolean core = i < CORE;
                seen++;
                if (core) mid++;
                if (gold(c)) { au++; if (core) gold++; continue; }
                int dw = ground(c, k.wood), dm = Math.min(dist2(c, k.mine), dist2(c, vm)), dn = Math.min(dist2(c, k.opp), dist2(c, vo));
                if (Math.min(dw, Math.min(dm, dn)) > STRANGE) continue;
                if (dw <= dm && dw <= dn) { w++; if (core) mw++; } else if (dm <= dn) m++; else o++;
            }
            int top = Math.max(m, o), like = Integer.signum(m - o), rim = seen - mid;
            if (seen * 2 < PX.length || mid * 3 < CORE) r[s] = (byte) (HIDDEN + (w > top ? 0 : like)); // ince şerit yanıltır
            else if (mw * 4 >= mid * 3 || gold * 10 >= mid * 7 || rim * 3 >= edge && (w - mw) * 5 >= rim * 3) r[s] = 0;
            else if (w * 4 > seen) r[s] = (byte) (UNSURE + (w > top ? 0 : like)); // hareket eden taş (perdeli taşın alt kenarı da %13 zemine benzer)
            else r[s] = (byte) (top * 2 >= seen - au && top >= 3 * Math.min(m, o) ? like : FULL + like); // altın kimsenin rengi değil
        }
        return r;
    }

    /** Karedeki taşın üstünde altın taç var mı? (Gerçek damda ortanın %47'si altın, düz taşta %0.) */
    static boolean crown(Frame f, Board b, int s, Mask mask) {
        int n = 0, gold = 0;
        for (int i = 0; i < CORE; i++) {
            float x = b.cx(s) + PX[i] * b.cell, y = b.cy(s) + PY[i] * b.cell;
            if (mask != null && mask.covers(x, y)) continue;
            n++;
            if (gold(at(f, x, y))) gold++;
        }
        return n * 3 >= CORE && gold * 7 >= n;
    }

    /** Bu renkteki taş perdenin altında mı? (Gerçek ekranda perdeli taşta kendi rengi hiç görünmez; perdesiz damın gölgeleri de perdeye benzer: 48'e 74 nokta.) */
    private static boolean veiled(Frame f, Board b, int s, int color, Mask mask) {
        int v = veil(color), open = 0, dim = 0;
        for (int i = 0; i < PX.length; i++) {
            float x = b.cx(s) + PX[i] * b.cell, y = b.cy(s) + PY[i] * b.cell;
            if (mask != null && mask.covers(x, y)) continue;
            int c = at(f, x, y), a = dist2(c, color), d = dist2(c, v);
            if (Math.min(a, d) <= STRANGE) if (a <= d) open++; else dim++;
        }
        return dim > 4 * open;
    }

    /**
     * Oyunun «oynayabilir» diye gösterdiği taşlarım (gösteriyorsa sıra bendedir): altında sarı, yemek zorunluysa kırmızı ışık olanlar.
     * Öbür taşlar perdenin altındaysa perdesizler. Alt 32 bit bu kareler, üst 32 bit bizim ok ya da düğmemiz örttüğü için bakılamayanlar.
     * Bir taş seçiliyken 0: öbür taşların ışığı söner.
     */
    public static long glow(Frame f, Board b, Look k, byte[] occ, Mask mask) {
        long g = 0;
        int free = 0, dim = 0;
        for (int s = 0; s < 32; s++)
            if (occ[s] == 1) if (veiled(f, b, s, k.mine, mask)) dim |= 1 << s; else free |= 1 << s;
            else if (occ[s] == 0 && crown(f, b, s, mask)) return 0; // seçilen taşın gideceği karedeki nokta
        if (dim != 0) return free & 0xFFFFFFFFL;
        for (int s = 0; s < 32; s++) {
            if (occ[s] != 1) continue;
            float x = b.cx(s), y = b.cy(s), low = .465f * b.cell, c = .41f * b.cell, r = .02f * b.cell;
            if (mask != null && (mask.covers(x, y + low) || mask.covers(x - c, y - c) || mask.covers(x + c, y - c) || mask.covers(x - c, y + c) || mask.covers(x + c, y + c))) {
                g |= 1L << s + 32;
                continue;
            }
            int p = patch(f, x, y + low, r), yel = -4 * yellow(k.wood), red = 4 * red(p); // yel: köşelerin sarısı, red: köşelerden ne kadar kırmızı
            for (int i = 0; i < 4; i++) {
                int q = patch(f, (i & 1) == 0 ? x - c : x + c, i < 2 ? y - c : y + c, r);
                yel += yellow(q);
                red -= red(q);
            }
            // son oynanan taşın karesi köşelerine kadar sarıdır (köşe başına 13-20, ışıksız en çok 5), o sayılmaz. Gerçek ekranda sarı ışık: taşta 39-56,
            // damda 26, ışıksız en çok 4; kırmızı ışık: taşta 20, ışıksız en çok 2 (damda görülmedi, yarısı sayıldı; ağacın deseni yüzünden aynı karenin köşelerine bakılır)
            if ((yellow(p) - yellow(k.wood) > 11 || red > 24) && yel < 40) g |= 1L << s;
        }
        return g;
    }

    private static int yellow(int c) { return (c >> 8 & 255) - (c & 255); }
    private static int red(int c) { return (c >> 16 & 255) - (c >> 8 & 255); }
}
