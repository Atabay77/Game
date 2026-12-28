package dama;

import java.util.Arrays;
import java.util.Comparator;

/** Tahtanın çevresinde dokunmanın oyuna gerekmediği yerler; basılı tutma orada dinlenir. Oyunun düğmelerine değmez. */
public final class Free {
    private static final int COLS = 45, EDGE = 48; // ızgaranın sütunları; bir gözde bundan çok renk farkı varsa orada düğme ya da yazı var

    /**
     * {sol, üst, sağ, alt} (karenin pikselleri): 0 tahtanın üstündeki oyuncu kartları, 1-3 tahtanın altındaki en büyük boş yerler; yoksa null.
     * @param mask kendi düğmemiz (altı boş sayılır), yoksa null
     */
    public static int[][] around(Frame f, Reader.Board b, Reader.Mask mask) {
        int[][] out = new int[4][];
        int top = Math.max(0, Math.round(b.y - 3.9f * b.cell)), end = Math.round(b.y - .4f * b.cell);
        if (end - top > b.cell) out[0] = new int[]{0, top, f.w, end};
        int g = f.w / COLS, y0 = Math.round(b.y + 8.6f * b.cell), rows = Math.max(0, (f.h - y0) / g), least = (int) Math.ceil(b.cell / g);
        boolean[][] busy = new boolean[rows][COLS];
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < COLS; c++) busy[r][c] = busy(f, c * g, y0 + r * g, g, mask);
        for (int k = 1; k < 4; k++) { // sırayla en büyük boş dikdörtgenler
            int area = 0;
            int[] h = new int[COLS], a = null; // h: gözün üstünde art arda kaç boş göz var
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < COLS; c++) h[c] = busy[r][c] ? 0 : h[c] + 1;
                for (int l = 0; l < COLS; l++)
                    for (int e = l, m = rows; e < COLS && (m = Math.min(m, h[e])) >= least; e++)
                        if (e - l + 1 >= least && m * (e - l + 1) > area) {
                            area = m * (e - l + 1);
                            a = new int[]{l, r - m + 1, e + 1, r + 1};
                        }
            }
            if (a == null) break;
            for (int r = a[1]; r < a[3]; r++) Arrays.fill(busy[r], a[0], a[2], true);
            out[k] = new int[]{a[0] * g, y0 + a[1] * g, a[2] == COLS ? f.w : a[2] * g, a[3] == rows ? f.h : y0 + a[3] * g};
        }
        Arrays.sort(out, 1, 4, new Comparator<int[]>() { // yerleri her ölçüde aynı sırada
            @Override public int compare(int[] p, int[] q) { return p == null || q == null ? (p == null ? 1 : 0) - (q == null ? 1 : 0) : p[1] != q[1] ? p[1] - q[1] : p[0] - q[0]; }
        });
        return out;
    }

    /** Gözde belirgin bir çizgi ya da yazı var mı? */
    private static boolean busy(Frame f, int x, int y, int g, Reader.Mask mask) {
        int[] lo = {255, 255, 255}, hi = new int[3];
        for (int i = 0; i < g; i += 2)
            for (int j = 0; j < g; j += 2) {
                if (mask != null && mask.covers(x + j, y + i)) continue;
                int c = f.rgb(x + j, y + i);
                for (int k = 0; k < 3; k++) {
                    int v = c >> 8 * k & 255;
                    if (v < lo[k]) lo[k] = v;
                    if (v > hi[k]) hi[k] = v;
                }
            }
        return Math.max(hi[0] - lo[0], Math.max(hi[1] - lo[1], hi[2] - lo[2])) > EDGE;
    }
}
