package dama;

import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.GZIPOutputStream;

/** Oyun sonu tablolarını hesaplar (bilgisayarda): java dama.EndsBuild <rus|us> <çıktı dosyası> */
public class EndsBuild {
    static int[] masks(int n, int k) {
        int[] r = new int[Ends.BIN[n][k]];
        if (k == 0) return new int[]{0};
        int i = 0;
        for (long m = (1L << k) - 1; m < 1L << n; ) {
            r[i++] = (int) m;
            long c = m & -m, x = m + c;
            m = ((x ^ m) >>> 2) / c | x;
        }
        return r;
    }

    static final int BAD = 255;
    final boolean rus;
    final Ends e = new Ends();
    int maxDtw = 0;

    EndsBuild(boolean rus) { this.rus = rus; }

    int[] shape(int key) { return new int[]{key & 3, key >> 2 & 3, key >> 4 & 3, key >> 6 & 3}; }

    int swap(int key) { return Ends.key(key >> 4 & 3, key >> 6 & 3, key & 3, key >> 2 & 3); }

    /** Bir geçiş: n yarım hamlede bitenleri bulur; değişen sayısı. */
    int pass(int key, int n) throws Exception {
        int[] c = shape(key);
        int[] am = masks(28, c[0]), ak = masks(32, c[1]), bm = masks(28, c[2]), bk = masks(32, c[3]);
        byte[] t = e.tab[key];
        int rest = bm.length * bk.length;
        ExecutorService ex = Executors.newFixedThreadPool(4);
        List<Future<Integer>> fs = new ArrayList<>();
        int total = am.length * ak.length, part = Math.max(1, total / 64);
        for (int a0 = 0; a0 < total; a0 += part) {
            final int lo = a0, hi = Math.min(total, a0 + part);
            fs.add(ex.submit(() -> {
                Gen g = new Gen(rus);
                long[] l = new long[Gen.MAX];
                int changed = 0;
                for (int a = lo; a < hi; a++) {
                    int om = am[a / ak.length], ok = ak[a % ak.length];
                    boolean badA = (om & ok) != 0;
                    for (int b = 0, i = a * rest; b < rest; b++, i++) {
                        if (n > 0 && t[i] != 0) continue;
                        int pm = bm[b / bk.length] << 4, pk = bk[b % bk.length];
                        if (n == 0) { // başlangıç: geçersizler ve hamlesi olmayanlar
                            if (badA || (pm & pk) != 0 || ((om | ok) & (pm | pk)) != 0) t[i] = (byte) BAD;
                            else if (g.all(om | ok, pm | pk, ok | pk, l) == 0) { t[i] = 1; changed++; }
                            continue;
                        }
                        int own = om | ok, opp = pm | pk, k = ok | pk, m = g.all(own, opp, k, l);
                        boolean win = false, lose = true;
                        int worst = 0;
                        for (int j = 0; j < m && !win; j++) {
                            long mv = l[j];
                            int cap = Gen.captured(mv), o = own & ~(1 << Gen.from(mv)) | 1 << Gen.to(mv), p = opp & ~cap, v;
                            if (p == 0) v = 1;
                            else {
                                int kk = k & ~cap & ~(1 << Gen.from(mv)) | (Gen.kingAfter(mv) ? 1 << Gen.to(mv) : 0);
                                v = e.probe(Integer.reverse(p), Integer.reverse(o), Integer.reverse(kk));
                            }
                            if (v == n && (v & 1) == 1) win = true;          // rakip n-1 yarım hamlede kaybediyor
                            else if (v == 0 || v > n || (v & 1) == 1) lose = false;
                            else worst = Math.max(worst, v);
                        }
                        if (win || lose && worst == n) { t[i] = (byte) (n + 1); changed++; }
                    }
                }
                return changed;
            }));
        }
        int s = 0;
        for (Future<Integer> f : fs) s += f.get();
        ex.shutdown();
        return s;
    }

    void build() throws Exception {
        for (int total = 2; total <= Ends.MAX_PIECES; total++)
            for (int men = 0; men <= total; men++)
                for (int om = 0; om <= men; om++) {
                    int pm = men - om, kings = total - men;
                    for (int ok = 0; ok <= kings; ok++) {
                        int pk = kings - ok;
                        if (om + ok == 0 || pm + pk == 0) continue;
                        int key = Ends.key(om, ok, pm, pk), sw = swap(key);
                        if (e.tab[key] != null) continue;
                        int[] ks = key == sw ? new int[]{key} : new int[]{key, sw};
                        for (int k : ks) e.tab[k] = new byte[Ends.size(k)];
                        for (int k : ks) pass(k, 0);
                        for (int n = 1, quiet = 0; n < 250 && (quiet < 2 || n <= maxDtw + 2); n++) {
                            int ch = 0;
                            for (int k : ks) ch += pass(k, n);
                            quiet = ch == 0 ? quiet + 1 : 0;
                        }
                        for (int k : ks) {
                            int w = 0, d = 0, x = 0, mx = 0;
                            for (byte v : e.tab[k]) {
                                int u = v & 255;
                                if (u == BAD) continue;
                                if (u == 0) d++; else if ((u & 1) == 0) w++; else x++;
                                mx = Math.max(mx, u - 1);
                            }
                            maxDtw = Math.max(maxDtw, mx);
                            System.out.printf("%dm%dk - %dm%dk: kazanan %d, berabere %d, kaybeden %d, en uzun %d%n", k & 3, k >> 2 & 3, k >> 4 & 3, k >> 6 & 3, w, d, x, mx);
                        }
                    }
                }
    }

    public static void main(String[] a) throws Exception {
        boolean rus = a[0].equals("rus");
        EndsBuild b = new EndsBuild(rus);
        long t0 = System.nanoTime();
        b.build();
        Gen g = new Gen(rus);
        long raw = 0;
        try (DataOutputStream o = new DataOutputStream(new BufferedOutputStream(new FileOutputStream(a[1])))) {
            for (int k = 1; k < 256; k++) {
                byte[] t = b.e.tab[k];
                if (t == null) continue;
                // alma olan ve geçersiz dizilişler hiç sorulmaz: önceki değer yazılır, dosya küçülür
                int[] c = b.shape(k);
                int[] am = masks(28, c[0]), ak = masks(32, c[1]), bm = masks(28, c[2]), bk = masks(32, c[3]);
                int i = 0;
                byte last = 0;
                for (int x : am) for (int y : ak) for (int z : bm) for (int q : bk) {
                    int pm = z << 4;
                    if (t[i] == (byte) BAD || g.canCapture(x | y, pm | q, y | q)) t[i] = last; else last = t[i];
                    i++;
                }
                o.writeByte(k);
                o.write(t);
                raw += t.length;
            }
            o.writeByte(0);
        }
        System.out.printf("%s: %d bayt, en uzun %d yarim hamle, %.0f sn%n", a[0], raw, b.maxDtw, (System.nanoTime() - t0) / 1e9);
    }
}
