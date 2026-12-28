package dama;

import java.io.*;
import java.util.*;

/**
 * Puan tablolarını oyun kayıtlarından öğrenir (lojistik bağlanım, AdaGrad).
 *   java dama.Train <çıktı> <tur> <sonuç payı %> <veri...>
 */
public class Train {
    static final int PN = Eval.PN, PAT = 6 * PN, KING = PAT, MAT = PAT + 64, SIZE = MAT + 13 * 13 * 16;
    static final double K = 140; // 1 birim = K puan
    static final int THREADS = 4;

    static int[] own, opp, kings;
    static short[] score;
    static byte[] res, ply;

    static void load(String[] files, int from) throws IOException {
        long total = 0;
        for (int i = from; i < files.length; i++) total += new File(files[i]).length() / 16;
        int n = (int) total;
        own = new int[n]; opp = new int[n]; kings = new int[n]; score = new short[n]; res = new byte[n]; ply = new byte[n];
        int j = 0;
        for (int i = from; i < files.length; i++)
            try (DataInputStream d = new DataInputStream(new BufferedInputStream(new FileInputStream(files[i]), 1 << 20))) {
                for (long c = new File(files[i]).length() / 16; c > 0; c--, j++) {
                    own[j] = d.readInt(); opp[j] = d.readInt(); kings[j] = d.readInt(); score[j] = d.readShort(); res[j] = d.readByte(); ply[j] = d.readByte();
                }
            }
    }

    /** Bir konumun özellikleri: yerleri f'ye, ağırlıkları g'ye yazar; sayısını döndürür. */
    static int features(int o, int p, int k, int[] f, float[] g) {
        int om = o & ~k, pm = p & ~k, ok = o & k, pk = p & k, n = 0;
        float mg = Eval.phase(Integer.bitCount(o | p)) / 256f, eg = 1 - mg;
        int a = om, b = pm;
        for (int side = 0; side < 2; side++) {
            int s = side == 0 ? 1 : -1;
            int i0 = Eval.T0[a & 255] + 2 * Eval.T0[b & 255], i1 = Eval.T1[a & 255] + 2 * Eval.T1[b & 255];
            int m0 = Eval.T0[a >>> 8 & 255] + 2 * Eval.T0[b >>> 8 & 255], m1 = Eval.T1[a >>> 8 & 255] + 2 * Eval.T1[b >>> 8 & 255];
            int h0 = Eval.T0[a >>> 16 & 255] + 2 * Eval.T0[b >>> 16 & 255];
            int[] x = {i0 + 729 * m0, PN + i1 + 729 * m1, 2 * PN + m0 + 729 * h0};
            for (int q : x) {
                f[n] = q; g[n++] = s * mg;
                f[n] = q + 3 * PN; g[n++] = s * eg;
            }
            a = Integer.reverse(pm); b = Integer.reverse(om);
        }
        for (int q = ok; q != 0; q &= q - 1) { int s = Integer.numberOfTrailingZeros(q); f[n] = KING + s; g[n++] = mg; f[n] = KING + 32 + s; g[n++] = eg; }
        for (int q = pk; q != 0; q &= q - 1) { int s = 31 - Integer.numberOfTrailingZeros(q); f[n] = KING + s; g[n++] = -mg; f[n] = KING + 32 + s; g[n++] = -eg; }
        f[n] = MAT + Eval.matIndex(Integer.bitCount(om), Integer.bitCount(pm), Integer.bitCount(ok), Integer.bitCount(pk)); g[n++] = 1;
        return n;
    }

    static double sig(double z) { return 1 / (1 + Math.exp(-z)); }

    public static void main(String[] x) throws Exception {
        int epochs = Integer.parseInt(x[1]);
        double lam = Integer.parseInt(x[2]) / 100.0;
        load(x, 3);
        int n = own.length;
        float[] w = new float[SIZE], g2 = new float[SIZE];
        // başlangıç: taş ve dam değerleri
        for (int om = 0; om < 13; om++) for (int pm = 0; pm < 13; pm++) for (int ok = 0; ok < 4; ok++) for (int pk = 0; pk < 4; pk++)
            w[MAT + Eval.matIndex(om, pm, ok, pk)] = (float) ((om - pm + 2.0 * (ok - pk)) * 100 / K);
        int[] perm = new int[n];
        Random r = new Random(1);
        for (int i = 0; i < n; i++) perm[i] = i;
        for (int i = n - 1; i > 0; i--) { int j = r.nextInt(i + 1), t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
        int val = Math.min(n / 20, 200000);
        for (int ep = 1; ep <= epochs; ep++) {
            final float lr = ep <= epochs / 2 ? 0.05f : ep <= epochs * 3 / 4 ? 0.025f : 0.01f;
            double[] loss = new double[THREADS], vl = new double[THREADS], vr = new double[THREADS];
            long[] nr = new long[THREADS];
            Thread[] ts = new Thread[THREADS];
            final int e0 = ep;
            for (int t = 0; t < THREADS; t++) {
                final int id = t;
                ts[t] = new Thread(() -> {
                    int[] f = new int[64];
                    float[] g = new float[64];
                    for (int pass = 0; pass < 2; pass++) {
                        int lo = pass == 0 ? val : 0, hi = pass == 0 ? n : val;
                        int a = lo + (int) ((long) (hi - lo) * id / THREADS), b = lo + (int) ((long) (hi - lo) * (id + 1) / THREADS);
                        int off = pass == 0 ? (e0 * 7919) % Math.max(1, b - a) : 0;
                        for (int q = a; q < b; q++) {
                            int i = perm[a + (q - a + off) % (b - a)];
                            int m = features(own[i], opp[i], kings[i], f, g);
                            float z = 0;
                            for (int j = 0; j < m; j++) z += w[f[j]] * g[j];
                            double s = score[i], target = sig(s / K);
                            if (Math.abs(s) >= 3000) target = s > 0 ? 1 : 0;
                            if (res[i] != 2) target = lam * (res[i] + 1) / 2.0 + (1 - lam) * target;
                            double p = sig(z), d = p - target;
                            if (pass == 1) {
                                vl[id] += -(target * Math.log(p + 1e-9) + (1 - target) * Math.log(1 - p + 1e-9));
                                if (res[i] != 2) { vr[id] += Math.pow(p - (res[i] + 1) / 2.0, 2); nr[id]++; }
                                continue;
                            }
                            for (int j = 0; j < m; j++) {
                                int c = f[j];
                                float gr = (float) d * g[j] + (c < PAT ? 2e-6f : 1e-6f) * w[c];
                                g2[c] += gr * gr;
                                w[c] -= lr * gr / (float) Math.sqrt(g2[c] + 1e-3f);
                            }
                        }
                    }
                });
                ts[t].start();
            }
            for (Thread t : ts) t.join();
            double a = 0, b = 0; long c = 0;
            for (int t = 0; t < THREADS; t++) { a += vl[t]; b += vr[t]; c += nr[t]; }
            if (ep == 1 || ep == epochs || ep % 4 == 0) System.out.printf("tur %d: sinama kaybi %.5f, sonuc hatasi %.5f%n", ep, a / val, b / c);
        }
        write(w, x[0]);
        // taş değerleri nasıl çıktı?
        System.out.printf("%d konum; 8-7 tas: %.0f, 5-4 tas: %.0f, 4 tas+dam - 4 tas: %.0f%n", n, K * w[MAT + Eval.matIndex(8, 7, 0, 0)], K * w[MAT + Eval.matIndex(5, 4, 0, 0)], K * w[MAT + Eval.matIndex(4, 4, 1, 0)]);
    }

    static void write(float[] w, String file) throws IOException {
        try (DataOutputStream d = new DataOutputStream(new BufferedOutputStream(new FileOutputStream(file)))) {
            for (int i = KING; i < SIZE; i++) d.writeShort((short) Math.max(-20000, Math.min(20000, Math.round(w[i] * K))));
            byte[] v = new byte[PAT];
            for (int i = 0; i < PAT; i++) v[i] = (byte) Math.max(-127, Math.min(127, Math.round(w[i] * K)));
            for (int i = 0, last = 0; i < PAT; ) {
                if (v[i] == 0) { i++; continue; }
                int e = i, z = 0;
                while (e < PAT && e - i < 65000 && z < 8) { z = v[e] == 0 ? z + 1 : 0; e++; }
                e -= z;
                d.writeInt(i - last);
                d.writeShort(e - i);
                d.write(v, i, e - i);
                i = last = e;
            }
            d.writeInt(0);
            d.writeShort(0);
        }
    }
}
