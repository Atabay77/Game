package satranc;

import dama.Frame;
import dama.Reader;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;

/**
 * Satranç taşlarını görünüşünden tanır. Görünüş oyunun başlangıç dizilişinden öğrenilir: orada hangi karede hangi taşın durduğu bellidir.
 * Kareler ekrandaki sırayladır (sol üst 0, sağ alt 63); tahtanın hangi yanında kimin oturduğunu Coach bilir.
 */
public final class Eye {
    public static final int UNSURE = -1;
    private static final int G = 20, N = G * G; // karenin örnek noktaları
    private static final int CLIP = 90 * 90 * 3, AREA = N / 8; // nokta başına en çok ceza; taşın en az kapladığı yer

    private static final class Piece {
        int kind, half = -1; // half: yalnız bu renkteki karede görüldü (şah ve vezir); kalıbı daha yarım
        final boolean[] on = new boolean[N];
        final boolean[] maybe = new boolean[N]; // taşın içinde ama zeminin renginde: taş da olabilir, aradan görünen zemin de
        final int[] color = new int[N];
    }

    private final int[][] ground = new int[2][N]; // açık ve koyu boş kare
    private Piece[] pieces = new Piece[0];
    /** Galeriden seçilen fotoğraftan öğrenildi; oyunun kendi ekranını görünce tazelenir. */
    public boolean photo;
    private final int[][] seen = new int[64][];
    private final byte[] known = new byte[64];
    /** Son okumanın en yakın tahminleri: emin olunamayan karelerde de taş var (örtülü kareler yine UNSURE). */
    public final byte[] near = new byte[64];
    /** Son okumada zemini boyanmış (son hamle, seçim) kareler. */
    public final boolean[] tinted = new boolean[64];

    /** Karenin rengi: 0 açık, 1 koyu. Sağ alt kare açıktır. */
    private static int tone(int cell) { return (cell >> 3) + (cell & 7) & 1; }

    private static int[] sample(Frame f, Reader.Board b, int cell, Reader.Mask mask) {
        int[] c = new int[N];
        float x0 = b.mx(cell & 7), y0 = b.my(cell >> 3), d = .94f * b.cell / G;
        for (int i = 0; i < N; i++) {
            float x = x0 + (i % G - (G - 1) / 2f) * d, y = y0 + (i / G - (G - 1) / 2f) * d;
            c[i] = mask != null && mask.covers(x, y) ? -1 : soft(f, x, y);
        }
        return c;
    }

    /** Dört komşu noktanın ortalaması. */
    private static int soft(Frame f, float x, float y) {
        int r = 0, g = 0, b = 0;
        for (int k = 0; k < 4; k++) {
            int c = Reader.at(f, x + ((k & 1) == 0 ? -.5f : .5f), y + (k < 2 ? -.5f : .5f));
            r += c >> 16 & 255; g += c >> 8 & 255; b += c & 255;
        }
        return r / 4 << 16 | g / 4 << 8 | b / 4;
    }

    private static int diff(int a, int b) {
        int r = (a >> 16 & 255) - (b >> 16 & 255), g = (a >> 8 & 255) - (b >> 8 & 255), c = (a & 255) - (b & 255);
        return r * r + g * g + c * c;
    }

    private static int median(int[] v, int n) {
        int out = 0;
        int[] t = new int[n];
        for (int sh = 16; sh >= 0; sh -= 8) {
            for (int i = 0; i < n; i++) t[i] = v[i] >> sh & 255;
            java.util.Arrays.sort(t);
            out |= t[n / 2] << sh;
        }
        return out;
    }

    /** Karede başlangıç dizilişi duruyorsa taşların görünüşünü öğrenir; durmuyorsa null. */
    public static Eye learn(Frame f, Reader.Board b) {
        Eye e = new Eye();
        int[][] c = new int[64][];
        for (int i = 0; i < 64; i++) c[i] = sample(f, b, i, null);
        int[] v = new int[16];
        for (int t = 0; t < 2; t++)
            for (int i = 0; i < N; i++) {
                int n = 0;
                for (int s = 16; s < 48; s++) if (tone(s) == t) v[n++] = c[s][i];
                e.ground[t][i] = median(v, n);
            }
        if (Reader.light(e.ground[0][N / 2 + G / 2]) < Reader.light(e.ground[1][N / 2 + G / 2])) return null; // sağ alt kare koyu: satranç değil
        int noise = e.noise(c), line = Math.max(24 * 24, 3 * noise);
        boolean[] taken = new boolean[64];
        for (int s = 0; s < 64; s++) {
            Piece p = new Piece();
            for (int i = 0; i < N; i++) p.on[i] = diff(c[s][i], e.ground[tone(s)][i]) > line;
            fill(p);
            int n = count(p);
            taken[s] = s < 16 || s >= 48;
            if (taken[s] ? n < AREA : n > AREA) return null;
        }
        double[] shine = new double[2];
        e.pieces = new Piece[12];
        for (int up = 0; up < 2; up++) { // 0 üstteki taraf, 1 alttaki
            int back = up == 0 ? 0 : 56, pawns = up == 0 ? 8 : 48;
            int[][] on = new int[2][N]; // piyon açık ve koyu karede
            for (int t = 0; t < 2; t++)
                for (int i = 0; i < N; i++) {
                    int n = 0;
                    for (int s = pawns; s < pawns + 8; s++) if (tone(s) == t) v[n++] = c[s][i];
                    on[t][i] = median(v, n);
                }
            Piece[] q = new Piece[6];
            for (int k = 0; k < 4; k++) {
                int l = k == 0 ? 0 : back + k - 1, r = back + 8 - k;
                q[k] = e.pair(k == 0 ? on[0] : c[tone(l) == 0 ? l : r], k == 0 ? on[1] : c[tone(l) == 0 ? r : l], noise);
                if (q[k] == null) return null;
            }
            for (int k = 4; k < 6; k++) {
                q[k] = new Piece();
                int s = back + k - 1;
                q[k].half = tone(s);
                for (int i = 0; i < N; i++) q[k].on[i] = diff(q[k].color[i] = c[s][i], e.ground[tone(s)][i]) > line;
                boolean[] plain = q[k].on.clone();
                fill(q[k]);
                for (int i = 0; i < N; i++) q[k].maybe[i] = q[k].on[i] && !plain[i];
            }
            for (int i = 0; i < 6; i++) for (int j = 0; j < i; j++) if (shape(q[i], q[j]) < N / 40) return null; // altı ayrı taş olmalı
            int n = 0;
            for (Piece p : q) for (int i = 0; i < N; i++) if (p.on[i]) { shine[up] += Reader.light(p.color[i]); n++; }
            shine[up] /= n;
            System.arraycopy(q, 0, e.pieces, 6 * up, 6);
        }
        boolean down = shine[1] > shine[0]; // beyaz altta
        int[] order = {Pos.P, Pos.R, Pos.N, Pos.B, down ? Pos.Q : Pos.K, down ? Pos.K : Pos.Q};
        for (int i = 0; i < 12; i++) e.pieces[i].kind = order[i % 6] + (i >= 6 == down ? 0 : 6);
        byte[] r = e.read(f, b, null); // öğrendiğiyle okuyunca aynı diziliş çıkmalı
        for (int s = 0; s < 64; s++) if (r[s] != (taken[s] ? e.pieces[(s < 16 ? 0 : 6) + (s >= 8 && s < 56 ? 0 : new int[]{1, 2, 3, 4, 5, 3, 2, 1}[s & 7])].kind : Pos.NONE)) return null;
        return e;
    }

    /** Bu karede kesin bu taş duruyor: taşı yalnız öbür renkteki karede görmüşsek kalıbı tamamlanır. */
    public boolean complete(Frame f, Reader.Board b, int cell, int kind) {
        for (int i = 0; i < pieces.length; i++) {
            Piece p = pieces[i];
            if (p.kind != kind || p.half < 0 || p.half == tone(cell)) continue;
            int[] c = sample(f, b, cell, null);
            Piece q = pair(p.half == 0 ? p.color : c, p.half == 0 ? c : p.color, 0);
            if (q == null) return false;
            q.kind = kind;
            pieces[i] = q;
            java.util.Arrays.fill(seen, null);
            return true;
        }
        return false;
    }

    /** Boş karelerin birbirinden ayrılığı (ağaç damarı, yazı): en düz yüzde 95'in sınırı. */
    private int noise(int[][] c) {
        int[] d = new int[32 * N];
        for (int s = 16; s < 48; s++) for (int i = 0; i < N; i++) d[(s - 16) * N + i] = diff(c[s][i], ground[tone(s)][i]);
        java.util.Arrays.sort(d);
        return d[d.length * 95 / 100];
    }

    /** Aynı taşın açık ve koyu karedeki hali: iki karede de aynı renkte olan yer taştır. Böyle açıklanamayan yer çoksa null. */
    private Piece pair(int[] a, int[] b, int noise) {
        Piece p = new Piece();
        int odd = 0;
        for (int i = 0; i < N; i++) {
            int same = diff(a[i], b[i]), empty = Math.max(diff(a[i], ground[0][i]), diff(b[i], ground[1][i]));
            p.on[i] = same < empty;
            if (Math.min(same, empty) > Math.max(40 * 40, 3 * noise)) odd++;
            p.color[i] = (a[i] >> 1 & 0x7F7F7F) + (b[i] >> 1 & 0x7F7F7F);
        }
        return odd > N / 4 || count(p) < AREA ? null : p;
    }

    private static int count(Piece p) {
        int n = 0;
        for (boolean on : p.on) if (on) n++;
        return n;
    }

    /** Taşın zemin rengindeki iç boşluklarını da taştan sayar: dışarıdan ulaşılamayan yer taştır. */
    private static void fill(Piece p) {
        boolean[] out = new boolean[N];
        int[] q = new int[N];
        int n = 0;
        for (int i = 0; i < N; i++) if ((i < G || i >= N - G || i % G == 0 || i % G == G - 1) && !p.on[i]) { out[i] = true; q[n++] = i; }
        while (n > 0) {
            int i = q[--n];
            for (int k = 0; k < 4; k++) {
                int x = i % G + (k == 0 ? 1 : k == 1 ? -1 : 0), y = i / G + (k == 2 ? 1 : k == 3 ? -1 : 0), j = y * G + x;
                if (x < 0 || y < 0 || x >= G || y >= G || out[j] || p.on[j]) continue;
                out[j] = true;
                q[n++] = j;
            }
        }
        for (int i = 0; i < N; i++) p.on[i] = !out[i];
    }

    private static int shape(Piece a, Piece b) {
        int n = 0;
        for (int i = 0; i < N; i++) if (a.on[i] != b.on[i]) n++;
        return n;
    }

    /** Bütün kareler: taş (Pos), Pos.NONE ya da UNSURE. */
    public byte[] read(Frame f, Reader.Board b, Reader.Mask mask) {
        byte[] r = new byte[64];
        for (int s = 0; s < 64; s++) {
            int[] c = sample(f, b, s, mask);
            if (seen[s] != null && java.util.Arrays.equals(c, seen[s])) { r[s] = known[s]; continue; }
            seen[s] = c;
            r[s] = known[s] = (byte) kind(c, tone(s));
            tinted[s] = tint > 22 * 22;
            near[s] = (byte) likely;
        }
        return r;
    }

    private int kind(int[] c, int tone) {
        int[] g = ground[tone];
        int n = 0;
        Piece at = null, second = null;
        for (int v : c) if (v >= 0) n++;
        likely = UNSURE;
        if (n < N / 2) return UNSURE;
        long best = cost(c, g, null, Long.MAX_VALUE), next = Long.MAX_VALUE;
        int kind = Pos.NONE;
        tint = shifted;
        for (Piece p : pieces) {
            long v = cost(c, g, p, p.kind == kind ? best : next);
            if (v < best) {
                if (p.kind != kind) { next = best; second = at; }
                best = v;
                kind = p.kind;
                tint = shifted;
                at = p;
            } else if (p.kind != kind && v < next) { next = v; second = p; }
        }
        likely = kind;
        return best > (long) n * CLIP / 3 || best * 10 > next * (half(at, tone) || half(second, tone) ? 7 : 9) ? UNSURE : kind;
    }

    private static boolean half(Piece p, int tone) { return p != null && p.half >= 0 && p.half != tone; }

    private final int[] side = new int[N], shift = new int[3];
    private int likely; // en yakın taş, emin olunmasa da
    private int shifted, tint; // zeminin renk kayması (karesi): son denenen ve seçilen taşta

    /** Karede bu taş (null: boş) olsaydı görüntüden farkı. Karenin rengi değişmiş olabilir (son hamle, seçim): fark taşın dışından ölçülür. */
    private long cost(int[] c, int[] g, Piece p, long most) {
        shifted = 0;
        for (int k = 0; k < 3; k++) {
            int sh = 16 - 8 * k, n = 0;
            for (int i = 0; i < N; i += 3) if (c[i] >= 0 && (p == null || !p.on[i])) side[n++] = (c[i] >> sh & 255) - (g[i] >> sh & 255);
            java.util.Arrays.sort(side, 0, n);
            shift[k] = n == 0 ? 0 : side[n / 2];
            shifted += shift[k] * shift[k];
        }
        long s = 0;
        for (int i = 0; i < N && s < most; i++) {
            if (c[i] < 0) continue;
            int d = p != null && p.on[i] ? diff(c[i], p.color[i]) : CLIP;
            if (p == null || !p.on[i] || p.maybe[i]) {
                int e = 0;
                for (int k = 0; k < 3; k++) {
                    int sh = 16 - 8 * k, v = (c[i] >> sh & 255) - (g[i] >> sh & 255) - shift[k];
                    e += v * v;
                }
                d = Math.min(d, e);
            }
            s += Math.min(d, CLIP);
        }
        return s;
    }

    private static final int FILE = 1; // dosyanın biçimi

    public void write(DataOutputStream o) throws IOException {
        o.writeInt(FILE);
        for (int[] g : ground) for (int v : g) o.writeInt(v);
        o.writeBoolean(photo);
        o.writeInt(pieces.length);
        for (Piece p : pieces) {
            o.writeInt(p.kind);
            o.writeInt(p.half);
            for (int i = 0; i < N; i++) o.writeInt(p.color[i] | (p.on[i] ? 1 << 24 : 0) | (p.maybe[i] ? 1 << 25 : 0));
        }
    }

    public static Eye read(DataInputStream in) throws IOException {
        if (in.readInt() != FILE) throw new IOException("biçim");
        Eye e = new Eye();
        for (int[] g : e.ground) for (int i = 0; i < N; i++) g[i] = in.readInt();
        e.photo = in.readBoolean();
        e.pieces = new Piece[in.readInt()];
        for (int j = 0; j < e.pieces.length; j++) {
            Piece p = e.pieces[j] = new Piece();
            p.kind = in.readInt();
            p.half = in.readInt();
            for (int i = 0; i < N; i++) {
                int v = in.readInt();
                p.color[i] = v & 0xFFFFFF;
                p.on[i] = (v >> 24 & 1) != 0;
                p.maybe[i] = (v >> 25 & 1) != 0;
            }
        }
        return e;
    }
}
