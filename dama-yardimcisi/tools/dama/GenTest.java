package dama;

import java.util.*;

/** Hamle üreticinin sınaması: yayımlanmış hamle sayıları + yavaş kurallarla karşılaştırma. */
public class GenTest {
    static long[][] ls = new long[32][Gen.MAX];

    static long perft(Gen g, int own, int opp, int k, int d) {
        long[] l = ls[d];
        int n = g.all(own, opp, k, l);
        if (d == 1) return n;
        long c = 0;
        for (int i = 0; i < n; i++) {
            long m = l[i];
            int cap = Gen.captured(m), o = own & ~(1 << Gen.from(m)) | 1 << Gen.to(m), p = opp & ~cap;
            int kk = k & ~cap & ~(1 << Gen.from(m)) | (Gen.kingAfter(m) ? 1 << Gen.to(m) : 0);
            c += perft(g, Integer.reverse(p), Integer.reverse(o), Integer.reverse(kk), d - 1);
        }
        return c;
    }

    static Set<String> fast(Gen g, byte[] b) {
        long[] l = new long[Gen.MAX];
        int n = g.all(Rules.own(b), Rules.opp(b), Rules.kings(b), l);
        Set<String> r = new TreeSet<>();
        for (int i = 0; i < n; i++)
            if (!r.add(Gen.from(l[i]) + ">" + Gen.to(l[i]) + "x" + Integer.toHexString(Gen.captured(l[i])) + (Gen.kingAfter(l[i]) ? "K" : "")))
                throw new RuntimeException("aynı hamle iki kez");
        return r;
    }

    static Set<String> slow(byte[] b, boolean rus) {
        Set<String> r = new TreeSet<>();
        for (Rules.Step m : Rules.legal(b, rus)) r.add(m.from() + ">" + m.to() + "x" + Integer.toHexString(m.captured) + (m.king ? "K" : ""));
        return r;
    }

    public static void main(String[] a) {
        int depth = a.length > 0 ? Integer.parseInt(a[0]) : 9;
        long[][] known = {
            {1, 7, 49, 302, 1469, 7361, 36768, 179740, 845931, 3963680, 18391564, 85242128, 388623673},
            {1, 7, 49, 302, 1469, 7482, 37986, 190146, 929899, 0, 0, 110917189}};
        for (int r = 0; r < 2; r++) {
            Gen g = new Gen(r == 1);
            for (int d = 1; d <= depth; d++) {
                long t = System.nanoTime(), n = perft(g, 0xFFF, 0xFFF00000, 0, d);
                long want = d < known[r].length ? known[r][d] : 0;
                System.out.printf("%s %2d %12d %s  %.1f M/s%n", r == 1 ? "rus" : "amerikan", d, n, want == 0 ? "?" : want == n ? "DOGRU" : "YANLIS " + want, n / 1e3 / ((System.nanoTime() - t) / 1e6 + 1e-9));
                if (want != 0 && want != n) System.exit(1);
            }
        }
        Random rnd = new Random(5);
        long seen = 0, caps = 0;
        for (int r = 0; r < 2; r++) {
            Gen g = new Gen(r == 1);
            for (int i = 0; i < 400000; i++) { // rastgele dizilişler (çok damlı olanlar da)
                byte[] b = new byte[32];
                int no = 1 + rnd.nextInt(12), np = 1 + rnd.nextInt(12), kp = rnd.nextInt(100);
                for (int j = 0; j < no + np; j++) {
                    int s = rnd.nextInt(32);
                    boolean k = rnd.nextInt(100) < kp;
                    if (j < no) { if (!k && s >= 28) k = true; b[s] = (byte) (k ? 2 : 1); }
                    else { if (!k && s < 4) k = true; b[s] = (byte) (k ? -2 : -1); }
                }
                Set<String> f = fast(g, b), s = slow(b, r == 1);
                if (!f.equals(s)) { System.out.println("FARK " + Arrays.toString(b) + "\n" + f + "\n" + s); System.exit(1); }
                boolean cap = !f.isEmpty() && !f.iterator().next().contains("x0");
                if (cap != g.canCapture(Rules.own(b), Rules.opp(b), Rules.kings(b))) { System.out.println("canCapture yanlis " + Arrays.toString(b)); System.exit(1); }
                seen += f.size(); if (cap) caps++;
            }
        }
        System.out.println("rastgele 800000 dizilis ayni, hamle " + seen + ", almali " + caps);
    }
}
