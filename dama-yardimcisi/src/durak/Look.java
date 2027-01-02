package durak;

import dama.Frame;
import java.io.DataInputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * Durak oyununun ekranını okur: elim, masadaki yuvalar, deste, koz, düğme.
 * Ölçüler oyunun alanına göre: x 0..1820, y 0..922. Masa eğik çizilir; kuşbakışına çevrilince (600 x 600) bütün kartlar aynı boydadır.
 */
public final class Look {
    public static final int NONE = 0, TAKE = 1, DONE = 2, GIVE = 3, OTHER = 4; // düğme: БЕРУ, БИТО, БЕРИ, başka yazı
    static final int GX = 22, GY = 40, N = GX * GY;
    /** Sütunların ve sıraların sol alt köşeleri (kuşbakışı). Yuva = sütun * 2 + (üst sıra ? 1 : 0). */
    static final int[] COL = {10, 208, 406}, ROW = {576, 392};

    private final byte[][] card = new byte[36][N];
    private final boolean[][] skip = new boolean[36][N];
    private final byte[][] digit = new byte[10][160], word = new byte[3][672], pip = new byte[4][256];

    /** Son okunan ekran. */
    public static final class View {
        public boolean ok;
        /** Elim: soldan sağa kartlar ve sol kenarları (oyun ölçüsü); steady: aralar düzgün, uçan kart yok. */
        public int[] hand = new int[0];
        public float[] at = new float[0];
        public boolean steady;
        /** Yuvadaki kartlar, alttan (saldıran) üste; yuva boşsa null, kart var ama okunamıyorsa boş dizi. */
        public int[][] slot = new int[6][];
        /** Destede kalan (altındaki koz dahil), okunamazsa -1. */
        public int deck = -1;
        public int trump = -1, trumpCard = -1;
        public int button;

        public long handSet() {
            long m = 0;
            for (int c : hand) m |= Cards.bit(c);
            return m;
        }
    }

    // oyunun alanı (ekran pikseli)
    public float left, right, height;
    private Frame f;

    private Look() { }

    public static Look read(InputStream in) throws IOException {
        DataInputStream d = new DataInputStream(in);
        Look l = new Look();
        for (byte[] b : l.card) d.readFully(b);
        for (byte[] b : l.digit) d.readFully(b);
        for (byte[] b : l.word) d.readFully(b);
        for (byte[] b : l.pip) d.readFully(b);
        for (int c = 0; c < 36; c++) {
            int r = c % 9;
            if (r >= 5 && r <= 7) for (int i = 0; i < N; i++) l.skip[c][i] = i % GX >= 14 && (i / GX >= 21 || i / GX < 5) || i / GX >= 34; // resmin kendisi
        }
        return l;
    }

    // ---- ekran ----

    /** Oyunun alanını (yanlardaki siyah şeritler dışı) ve masayı arar. */
    public boolean find(Frame f) {
        this.f = f;
        if (f.w <= f.h) return false;
        left = edge(0, 1);
        right = edge(f.w - 1, -1) + 1;
        height = f.h;
        if (right - left < f.h * 1.6f) return false;
        int wood = 0, all = 0;
        for (int i = 0; i < 24; i++)
            for (int j = 0; j < 4; j++) { // sütunların arası ve masanın kenarları: kart az gelir
                int c = plane(j == 0 ? 7 : j == 1 ? 199 : j == 2 ? 394 : 592, 30 + i * 23);
                int r = c >> 16, g = c >> 8 & 255, b = c & 255;
                all++;
                if (r > 150 && r > g + 15 && g > b + 25 && g > 110) wood++;
            }
        return wood >= all * .55f;
    }

    private int edge(int x, int d) {
        for (int n = 0; n < f.w / 5; n++, x += d) {
            int lit = 0;
            for (int i = 0; i < 40; i++) {
                int c = f.rgb(x, (2 * i + 1) * f.h / 80);
                if (Math.max(c >> 16, Math.max(c >> 8 & 255, c & 255)) > 40) lit++;
            }
            if (lit > 20) break;
        }
        return x;
    }

    public float sx(float x) { return left + x * (right - left) / 1820; }
    public float sy(float y) { return y * height / 922; }

    // masanın köşeleri: (620,141) (1203,141) (1393,688) (427,688); eğik düzlemden çevirme
    private static final double[] M = plane();

    private static double[] plane() {
        double x0 = 620, x1 = 1203, x2 = 1393, x3 = 427, y0 = 141, y2 = 688;
        // üst ve alt kenar yatay: w = 1 + g * v, x ve y buna bölünür
        double g = (x1 - x0) / (x2 - x3) - 1;
        double w = 1 + g;
        return new double[]{(x1 - x0) / 600, (x3 * w - x0) / 600, x0, (y2 * w - y0) / 600, y0, g / 600};
    }

    /** Kuşbakışı noktanın oyundaki yeri. */
    public static float px(float u, float v) { return (float) ((M[0] * u + M[1] * v + M[2]) / (1 + M[5] * v)); }
    public static float py(float u, float v) { return (float) ((M[3] * v + M[4]) / (1 + M[5] * v)); }

    private int plane(float u, float v) { return at(sx(px(u, v)), sy(py(u, v))); }

    private int at(float x, float y) {
        x = Math.max(0, Math.min(f.w - 1.01f, x - .5f));
        y = Math.max(0, Math.min(f.h - 1.01f, y - .5f));
        int i = (int) x, j = (int) y, a = (int) ((x - i) * 16), b = (int) ((y - j) * 16);
        int p = f.rgb(i, j), q = f.rgb(i + 1, j), r = f.rgb(i, j + 1), s = f.rgb(i + 1, j + 1), o = 0;
        for (int k = 16; k >= 0; k -= 8)
            o |= ((p >> k & 255) * (16 - a) * (16 - b) + (q >> k & 255) * a * (16 - b) + (r >> k & 255) * (16 - a) * b + (s >> k & 255) * a * b) >> 8 << k;
        return o;
    }

    /** Mürekkep: siyahta ve kırmızıda 255, beyazda 0. */
    private static int ink(int c) { return Math.max(0, 255 - (c >> 8 & 255) * 270 / 255); }

    // ---- kart eşleştirme ----

    private final int[] ink = new int[N], red = new int[N];

    /** ink / red dizilerindeki parçaya c kartı ne kadar uymuyor (0-255)? step: her kaç hücrede bir. */
    private int miss(int c, int step, int stop) {
        byte[] t = card[c];
        boolean[] s = skip[c];
        int sum = 0, n = 0, rs = 0, rn = 0;
        for (int y = 0; y < GY; y += step)
            for (int x = 0; x < GX; x += step) {
                int i = y * GX + x;
                if (s[i]) continue;
                int v = t[i] & 255;
                sum += Math.abs(v - ink[i]);
                n++;
                if (v > 200) { rs += red[i]; rn++; }
            }
        boolean r = c / 9 == 1 || c / 9 == 2;
        int m = sum / n;
        return m >= stop ? m : r == rs > 128 * rn ? m : m + 60;
    }

    /** Şimdiki parçaya a mı b mi daha çok uyuyor? Yalnız iki kalıbın ayrıldığı yerlere bakılır (6 ile 8, ♣ ile ♠). Artı: a. */
    private int duel(int a, int b) {
        byte[] p = card[a], q = card[b];
        int sum = 0, n = 0;
        for (int i = 0; i < N; i++) {
            int d = (p[i] & 255) - (q[i] & 255);
            if (Math.abs(d) < 90 || skip[a][i] || skip[b][i]) continue;
            sum += Math.abs((q[i] & 255) - ink[i]) - Math.abs((p[i] & 255) - ink[i]);
            n++;
        }
        return n == 0 ? 0 : sum / n;
    }

    /** Elin x sütunundaki kartı ink / red dizilerine alır. */
    private void lift(int[] g, int[] q, int w, int x, int dy) {
        for (int y = 0; y < GY; y++)
            for (int k = 0; k < GX; k++) {
                int j = (y * 3 + 2 + dy) * w + x + 1 + k * 3;
                ink[y * GX + k] = g[j];
                red[y * GX + k] = q[j];
            }
    }

    /** Elin x çevresinde c kartının en iyi yeri; dönen: {uymazlık, x, dy}. */
    private int[] settle(int[] g, int[] q, int w, int x, int c) {
        int[] o = {255, x, 0};
        for (int d = -3; d <= 3; d++)
            for (int dy = -2; dy <= 2; dy++) {
                if (x + d < 0 || x + d + 3 * GX >= w) continue;
                lift(g, q, w, x + d, dy);
                int m = miss(c, 1, o[0]);
                if (m < o[0]) { o[0] = m; o[1] = x + d; o[2] = dy; }
            }
        return o;
    }

    // ---- el ----

    private int[] strip;
    private View known;

    private void hand(View o) {
        int w = 2023, h = GY * 3 + 4; // 0,9 birimlik sütunlar, 1 birimlik satırlar
        int[] g = new int[w * h], q = new int[w * h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++) {
                int c = at(sx(x * .9f), sy(715.5f + y));
                g[y * w + x] = ink(c);
                q[y * w + x] = c >> 16;
            }
        int[] now = new int[(h / 9 + 1) * (w / 5 + 1)]; // el değişmediyse yeniden okunmaz
        boolean same0 = strip != null;
        for (int y = 0, i = 0; y < h; y += 9) for (int x = 0; x < w; x += 5, i++) {
            now[i] = g[y * w + x];
            if (same0 && Math.abs(now[i] - strip[i]) > 24) same0 = false;
        }
        if (same0) {
            o.hand = known.hand;
            o.at = known.at;
            o.steady = known.steady;
            return;
        }
        strip = now;
        known = o;
        int[] cards = new int[40], miss = new int[40];
        float[] at = new float[40];
        int n = 0;
        for (int x = 4; x < w - GX * 3 - 2 && n < 40; x++) {
            int line = 0; // sol kenar çizgisi
            for (int y = 2; y < h; y += 6) if (Math.max(g[y * w + x - 4], Math.max(g[y * w + x - 3], g[y * w + x - 2])) > 120) line++;
            if (line < 15) continue;
            lift(g, q, w, x, 0);
            int bc = -1, bm = 38, second = -1, sm = 60;
            for (int c = 0; c < 36; c++) {
                int m = miss(c, 2, sm);
                if (m >= sm || (m = miss(c, 1, sm)) >= sm) continue;
                if (m < bm) { second = bc; sm = bc < 0 ? 60 : bm; bm = m; bc = c; }
                else { sm = m; second = c; }
            }
            if (bc < 0) continue;
            boolean same = n > 0 && x * .9f - at[n - 1] < 36; // aynı kartın komşu denemesi
            if (same && bm >= miss[n - 1]) continue;
            if (second >= 0) {
                int[] a = settle(g, q, w, x, bc), b = settle(g, q, w, x, second), k = a[0] <= b[0] ? a : b;
                lift(g, q, w, k[1], k[2]);
                if (duel(second, bc) > 0) bc = second;
            }
            if (same) n--;
            cards[n] = bc;
            miss[n] = bm;
            at[n++] = x * .9f;
        }
        o.hand = java.util.Arrays.copyOf(cards, n);
        o.at = java.util.Arrays.copyOf(at, n);
        o.steady = Long.bitCount(o.handSet()) == n;
        float p = n < 2 ? 0 : Math.min(241, 1570f / (n - 1));
        for (int i = 0; i < n; i++) if (Math.abs(at[i] - 25.5f - p * i) > 9) o.steady = false;
    }

    // ---- masa ----

    private final int[] tableInk = new int[600 * 400], tableRed = new int[600 * 400]; // kuşbakışı y 200..600
    private final boolean[] wood = new boolean[600 * 400];

    /** Oyundan çıkmış kartlar: masada aranmaz. */
    public long gone;
    private long ban;
    /** Yuvaların son görünüşü ve okunuşu: değişmeyen yuva yeniden okunmaz. */
    private final int[][] seen = new int[6][], read = new int[6][];

    private void table(View o) {
        for (int y = 0; y < 400; y++) {
            float v = 200.5f + y, x0 = px(.5f, v), x1 = px(599.5f, v), yy = sy(py(0, v));
            for (int x = 0; x < 600; x++) {
                int c = at(sx(x0 + (x1 - x0) * x / 599), yy);
                tableInk[y * 600 + x] = ink(c);
                tableRed[y * 600 + x] = c >> 16;
                wood[y * 600 + x] = (c >> 8 & 255) > (c & 255) + 22 && (c >> 16) > (c >> 8 & 255) + 10;
            }
        }
        long no = gone | (o.steady ? o.handSet() : 0);
        for (int s = 0; s < 6; s++) {
            int u = COL[s / 2], v = ROW[s % 2], i = 0;
            boolean same = seen[s] != null && no == ban;
            int[] now = new int[20 * 16];
            for (int y = 0; y < 16; y++) for (int x = 0; x < 20; x++, i++) {
                int k = Math.min(399, v - 340 + y * 10) * 600 + Math.min(599, u + x * 9);
                now[i] = tableInk[k] + tableInk[k + (k % 600 < 598 ? 1 : 0)] >> 1;
                if (same && Math.abs(now[i] - seen[s][i]) > 24) same = false;
            }
            if (!same) {
                read[s] = slot(u, v, no);
                seen[s] = now;
            }
            o.slot[s] = read[s];
        }
        ban = no;
    }

    /** Kartın sol üst köşesi (kuşbakışında sol alt) u, v; açısı derece. */
    private void sample(float u, float v, float turn, int step) {
        double a = Math.toRadians(turn), cos = Math.cos(a), sin = Math.sin(a);
        for (int y = 0; y < GY; y += step)
            for (int x = 0; x < GX; x += step) {
                double du = (4 + (y + .5) * 3) * 165 / 323, dv = -(3 + (x + .5) * 2.7) * 107 / 210; // eşit ölçekte
                int i = (int) (u + du * cos - dv * sin), j = (int) (v - 200 + (du * sin + dv * cos) * 1.15), k = y * GX + x;
                if (i < 0 || j < 0 || i >= 600 || j >= 400) { ink[k] = 128; red[k] = 128; continue; }
                ink[k] = tableInk[j * 600 + i];
                red[k] = tableRed[j * 600 + i];
            }
    }

    private int[] slot(int u0, int v0, long no) {
        int white = 0, all = 0; // tahta görünmüyorsa kart var
        for (int y = v0 - 100; y < v0 - 20; y += 8) for (int x = u0 + 20; x < u0 + 150; x += 8) { all++; if (!wood[(y - 200) * 600 + x]) white++; }
        if (white * 2 < all) return null;
        int[] best = new int[36];
        float[][] pose = new float[36][];
        java.util.Arrays.fill(best, 255);
        for (int c = 0; c < 36; c++) if ((no >> c & 1) != 0) best[c] = -1;
        for (float t = -14; t <= 14; t += 3.5f)
            for (int v = v0 - 52; v <= v0 + 14; v += 4)
                for (int u = u0 - 10; u <= u0 + 30; u += 4) {
                    sample(u, v, t, 2);
                    for (int c = 0; c < 36; c++) {
                        if (best[c] < 0) continue;
                        int m = miss(c, 2, best[c]);
                        if (m < best[c]) { best[c] = m; pose[c] = new float[]{u, v, t}; }
                    }
                }
        long found = 0;
        int n = 0;
        int[] r = new int[36];
        for (int k = 0; k < 6; k++) { // en iyi altı adayı inceltip sırala
            int c = -1;
            for (int i = 0; i < 36; i++) if ((found >> i & 1) == 0 && pose[i] != null && (c < 0 || best[i] < best[c])) c = i;
            if (c < 0) break;
            found |= 1L << c;
            float[] p = pose[c];
            int m = best[c] = 255;
            for (float d = 2; d >= .5f; d /= 2)
                for (boolean go = true; go; ) {
                    go = false;
                    for (int j = 0; j < 6; j++) {
                        float[] q = p.clone();
                        q[j / 2] += (j & 1) == 0 ? d : -d;
                        sample(q[0], q[1], q[2], 1);
                        int x = miss(c, 1, 255);
                        if (x < m) { m = x; p = q; go = true; }
                    }
                }
            best[c] = m;
            if (m < 42) r[n++] = c;
            pose[c] = p;
        }
        for (int i = 0; i < n; i++) for (int j = i; j > 0 && best[r[j]] < best[r[j - 1]]; j--) { int x = r[j]; r[j] = r[j - 1]; r[j - 1] = x; }
        if (n > 1 && Math.abs(pose[r[0]][1] - pose[r[1]][1]) < 14) {
            int d = 0;
            for (int i = 0; i < 2; i++) { // ikisinin en iyi yerinde de karşılaştır
                sample(pose[r[i]][0], pose[r[i]][1], pose[r[i]][2], 1);
                d += duel(r[1], r[0]);
            }
            if (d > 0) { int x = r[0]; r[0] = r[1]; r[1] = x; }
        }
        // aynı yerdeki ikinci aday (benzeri) sayılmaz
        int k = 0;
        for (int i = 0; i < n; i++) {
            boolean twin = false;
            for (int j = 0; j < k; j++) if (Math.abs(pose[r[i]][1] - pose[r[j]][1]) < 14) twin = true;
            if (!twin) r[k++] = r[i];
        }
        if (k > 2) k = 2;
        if (k == 2 && pose[r[0]][1] < pose[r[1]][1]) { int x = r[0]; r[0] = r[1]; r[1] = x; }
        return java.util.Arrays.copyOf(r, k);
    }

    // ---- deste, koz, düğme ----

    private void deck(View o) {
        int blue = 0, top = -1;
        int[] g = new int[135 * 127];
        for (int y = 0; y < 135; y++) {
            int b = 0;
            for (int x = 0; x < 127; x++) {
                int c = plane(235 + x, 5 + y), r = c >> 16, m = Math.min(r, Math.min(c >> 8 & 255, c & 255));
                g[y * 127 + x] = m > 150 ? 255 : 0;
                if (r < 90 && (c & 255) > 180 && (c >> 8 & 255) < 190) b++;
            }
            blue += b;
            if (top < 0 && b > 60) top = y;
        }
        if (blue > 3000 && top >= 0) {
            int v = 0, n = 0;
            for (int x = 0; x < 127; ) {
                int a = x, y0 = 999, y1 = 0;
                for (; x < 127; x++) {
                    boolean any = false;
                    for (int y = top + 6; y < 130; y++) if (g[y * 127 + x] > 0) { any = true; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
                    if (!any) break;
                }
                if (x - a > 10 && y1 - y0 > 50) {
                    int d = like(g, 127, a, y0, x, y1 + 1, digit, 10, 16);
                    if (d < 0) { n = 9; break; }
                    v = v * 10 + d;
                    n++;
                }
                x++;
            }
            if (n >= 1 && n <= 2 && v >= 2 && v <= 24) o.deck = v;
            trumpAt(o, 352, 238, true);
            return;
        }
        trumpAt(o, 245, 53, false); // yalnız koz kaldı: kart düz ve açık
        if (o.trump >= 0) { o.deck = 1; return; }
        // deste bitti: masada kozun işareti
        int[] k = new int[130 * 150];
        int n = 0, red = 0, x0 = 999, x1 = 0, y0 = 999, y1 = 0;
        for (int y = 0; y < 150; y++)
            for (int x = 0; x < 130; x++) {
                int c = plane(232 + x, 40 + y);
                boolean i = (c >> 8 & 255) < 70 && ((c >> 16) < 70 || (c >> 16) > 170);
                k[y * 130 + x] = i ? 255 : 0;
                if (!i) continue;
                n++;
                if ((c >> 16) > 120) red++;
                x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
            }
        if (n < 3000 || x1 - x0 < 80 || y1 - y0 < 80) return;
        int s = like(k, 130, x0, y0, x1 + 1, y1 + 1, pip, 16, 16);
        if (s < 0 || (s == 1 || s == 2) != red * 2 > n) return;
        o.deck = 0;
        o.trump = s;
    }

    private void trumpAt(View o, float u, float v, boolean upside) {
        int bc = -1, bm = 45;
        for (int d = 0; d < 49; d++) {
            float du = (d % 7 - 3) * 1.2f, dv = (d / 7 - 3) * 1.2f;
            for (int y = 0; y < GY; y++)
                for (int x = 0; x < GX; x++) {
                    float a = (3 + (x + .5f) * 2.7f) * 107 / 210, b = (4 + (y + .5f) * 3) * 190 / 323;
                    int c = plane(u + du + (upside ? -a : a), v + dv + (upside ? -b : b));
                    ink[y * GX + x] = ink(c);
                    red[y * GX + x] = c >> 16;
                }
            for (int c = 0; c < 36; c++) {
                int m = miss(c, 1, bm);
                if (m < bm) { bm = m; bc = c; }
            }
        }
        if (bc < 0) return;
        o.trumpCard = bc;
        o.trump = bc / 9;
    }

    /** Dikdörtgenin içindeki şekle en çok benzeyen kalıp; hiçbiri benzemiyorsa -1. */
    private static int like(int[] g, int w, int x0, int y0, int x1, int y1, byte[][] t, int tw, int th) {
        int best = -1, bm = 60;
        int[] s = new int[tw * th];
        for (int y = 0; y < th; y++)
            for (int x = 0; x < tw; x++) {
                float fx = Math.max(0, (x + .5f) * (x1 - x0) / tw - .5f), fy = Math.max(0, (y + .5f) * (y1 - y0) / th - .5f);
                int i = (int) fx, j = (int) fy, i2 = Math.min(i + 1, x1 - x0 - 1), j2 = Math.min(j + 1, y1 - y0 - 1);
                fx -= i;
                fy -= j;
                s[y * tw + x] = (int) ((g[(y0 + j) * w + x0 + i] * (1 - fx) + g[(y0 + j) * w + x0 + i2] * fx) * (1 - fy) + (g[(y0 + j2) * w + x0 + i] * (1 - fx) + g[(y0 + j2) * w + x0 + i2] * fx) * fy);
            }
        for (int k = 0; k < t.length; k++) {
            int m = 0;
            for (int i = 0; i < s.length; i++) m += Math.abs(s[i] - (t[k][i] & 255));
            m /= s.length;
            if (m < bm) { bm = m; best = k; }
        }
        return best;
    }

    private void button(View o) {
        // kutu yerinde mi: sol kenarın içi beyaz
        int white = 0;
        for (int i = 0; i < 20; i++) if (ink(at(sx(30 + i % 2 * 330), sy(560 + i * 6))) < 30) white++;
        if (white < 18) return;
        int w = 330, h = 110, x0 = 999, x1 = 0, y0 = 999, y1 = 0;
        int[] g = new int[w * h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++) {
                int c = at(sx(30 + x), sy(558 + y));
                g[y * w + x] = ink(c);
                if (g[y * w + x] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
            }
        o.button = OTHER;
        if (x1 - x0 < 100 || x1 - x0 > 220 || y1 - y0 < 40) return;
        int k = like(g, w, x0, y0, x1 + 1, y1 + 1, word, 48, 14);
        if (k >= 0) o.button = k + 1;
    }

    /** Bütün ekranı okur; oyunun ekranı değilse ok = false. */
    public View look(Frame f) {
        View o = new View();
        if (!find(f)) return o;
        o.ok = true;
        hand(o);
        table(o);
        deck(o);
        button(o);
        return o;
    }
}
