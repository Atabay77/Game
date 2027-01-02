package dama;

import java.io.IOException;
import java.io.InputStream;

/** Otomatik oyun için oyunun öbür ekranlarını yazılarından tanır: bitiş ekranındaki «В меню» ve menüdeki «Рейтинговая игра с ботом» düğmesi. */
public final class Screens {
    public static final int NONE = 0, END = 1, MENU = 2;
    private static final int W = 540, SMALL = 3; // yazılar 540 genişlikte saklı; önce üçte bir boyda aranır
    private static final float[] SIZES = {1, .95f, 1.05f, .9f, 1.1f}; // ekranı daha dar ya da geniş telefonlar
    private static final float FIRST = .6f, SURE = .8f; // benzerlik sınırları (aynısı 1)

    private final byte[][] text = new byte[2][];
    private final int[][] size = new int[2][4]; // genişlik, yükseklik, düğmenin ortasına uzaklık
    /** Son bulunan düğmenin ortası, karenin ölçeğinde; benzerliği. */
    public float x, y, sure;

    public static Screens read(InputStream in) throws IOException {
        Screens s = new Screens();
        for (int i = 0; i < 2; i++) {
            int[] z = s.size[i];
            for (int j = 0; j < 4; j++) z[j] = j < 2 ? in.read() : (byte) in.read();
            byte[] t = s.text[i] = new byte[z[0] * z[1]];
            for (int n = 0, k; n < t.length; n += k) if ((k = in.read(t, n, t.length - n)) < 0) throw new IOException();
        }
        return s;
    }

    /** Karede hangi ekran var; düğmesinin yeri x, y'ye yazılır. */
    public int find(Frame f) {
        int w = W / SMALL, h = f.h * w / f.w;
        float k = f.w / (float) W;
        float[] small = new float[w * h];
        for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) small[j * w + i] = white(f, (i * SMALL + 1.5f) * k, (j * SMALL + 1.5f) * k, SMALL * k);
        for (int t = 0; t < 2; t++)
            for (float z : SIZES)
                if (find(f, small, w, h, t, z, k)) return t == 0 ? END : MENU;
        return NONE;
    }

    private boolean find(Frame f, float[] small, int w, int h, int t, float z, float k) {
        int tw = Math.round(size[t][0] * z / SMALL), th = Math.round(size[t][1] * z / SMALL), bx = 0, by = 0;
        float[] a = norm(t, tw, th), b = new float[a.length];
        float top = FIRST;
        for (int y0 = h / 4; y0 + th <= h; y0++)
            for (int x0 = 0; x0 + tw <= w; x0++) {
                for (int j = 0; j < th; j++) System.arraycopy(small, (y0 + j) * w + x0, b, j * tw, tw);
                float s = like(a, b);
                if (s > top) { top = s; bx = x0; by = y0; }
            }
        if (top == FIRST) return false;
        tw = Math.round(size[t][0] * z);
        th = Math.round(size[t][1] * z);
        a = norm(t, tw, th);
        b = new float[a.length];
        top = SURE;
        for (int y0 = by * SMALL - 4; y0 <= by * SMALL + 4; y0++)
            for (int x0 = bx * SMALL - 4; x0 <= bx * SMALL + 4; x0++) {
                for (int j = 0; j < th; j++) for (int i = 0; i < tw; i++) b[j * tw + i] = white(f, (x0 + i + .5f) * k, (y0 + j + .5f) * k, k);
                float s = like(a, b);
                if (s > top) {
                    top = sure = s;
                    x = (x0 + tw / 2f + size[t][2] * z) * k;
                    y = (y0 + th / 2f + size[t][3] * z) * k;
                }
            }
        return top > SURE;
    }

    /** Saklı yazının bu boydaki hali: ortalaması 0, uzunluğu 1. */
    private float[] norm(int t, int w, int h) {
        float[] r = new float[w * h];
        int W0 = size[t][0], H0 = size[t][1];
        float mean = 0, n = 0;
        for (int j = 0; j < h; j++)
            for (int i = 0; i < w; i++) {
                int x0 = i * W0 / w, x1 = Math.max(x0 + 1, (i + 1) * W0 / w), y0 = j * H0 / h, y1 = Math.max(y0 + 1, (j + 1) * H0 / h);
                float s = 0;
                for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) s += text[t][y * W0 + x] & 255;
                mean += r[j * w + i] = s / (x1 - x0) / (y1 - y0);
            }
        mean /= r.length;
        for (float v : r) n += (v - mean) * (v - mean);
        n = (float) Math.sqrt(n);
        for (int i = 0; i < r.length; i++) r[i] = (r[i] - mean) / n;
        return r;
    }

    private static float like(float[] a, float[] b) {
        float s = 0, m = 0, q = 0;
        for (int i = 0; i < a.length; i++) { s += a[i] * b[i]; m += b[i]; q += b[i] * b[i]; }
        q -= m * m / a.length;
        return q < 100 * a.length ? 0 : s / (float) Math.sqrt(q); // düz yer yazı değildir
    }

    /** Ortası burada olan karenin beyazlığı (en az renk), 0-255. */
    private static float white(Frame f, float cx, float cy, float side) {
        int x0 = Math.round(cx - side / 2), y0 = Math.round(cy - side / 2), n = Math.max(1, Math.round(side));
        float s = 0;
        for (int y = y0; y < y0 + n; y++)
            for (int x = x0; x < x0 + n; x++) {
                int c = f.rgb(Math.max(0, Math.min(f.w - 1, x)), Math.max(0, Math.min(f.h - 1, y)));
                s += Math.min(c >> 16 & 255, Math.min(c >> 8 & 255, c & 255));
            }
        return s / (n * n);
    }
}
