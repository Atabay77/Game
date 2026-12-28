package dama;

import java.util.*;
import java.util.concurrent.atomic.*;

/** Oyun modlarını taklit rakibe karşı ölçer: java dama.ModTest <us|rus> <saniye> <düğüm> <A> <rakip> <mod 0-3> [-Dtohum=n] [-Dgoster=n] */
public class ModTest {
    public static void main(String[] x) throws Exception {
        boolean rus = x[0].equals("rus");
        long until = System.nanoTime() + Long.parseLong(x[1]) * 1000000000L, nodes = Long.parseLong(x[2]);
        int mode = Integer.parseInt(x[5]);
        Ends ends = Lab.ends(rus);
        AtomicInteger seed = new AtomicInteger(Integer.getInteger("tohum", 1000)), show = new AtomicInteger(Integer.getInteger("goster", 0));
        double[] st = new double[16];
        int[] top = new int[8];
        Thread[] ts = new Thread[Lab.THREADS];
        for (int t = 0; t < ts.length; t++) {
            Engine a = Lab.engine(rus, x[3], ends, 20), b = Lab.engine(rus, x[4], ends, 18);
            ts[t] = new Thread(() -> {
                while (System.nanoTime() < until) {
                    Random r = new Random(seed.getAndIncrement() * 7919L);
                    boolean first = r.nextBoolean(), says = show.getAndDecrement() > 0;
                    a.clear(); b.clear();
                    long[] open = Lab.opening(a.gen, r, 3 + r.nextInt(4));
                    for (Engine e : new Engine[]{a, b}) { e.setPosition(0xFFF, 0xFFF00000, 0); for (long m : open) e.play(m); }
                    int res = 0, ply = 0, low = 0, behind = 0, kings = 0, moves = 0, gifts = 0;
                    int[] took = new int[8];
                    StringBuilder log = new StringBuilder();
                    for (; ply < 400; ply++) {
                        boolean at = (ply % 2 == 0) == first;
                        Engine e = at ? a : b;
                        if (e.isDraw()) break;
                        long m;
                        if (at) {
                            int d = Integer.bitCount(e.own()) - Integer.bitCount(e.opp()), k = Integer.bitCount(e.own() & e.kings());
                            if (d < 0 && !e.gen.canCapture(e.own(), e.opp(), e.kings())) behind++;
                            low = Math.min(low, d);
                            kings = Math.max(kings, k);
                            moves++;
                            Style.setup(e, mode);
                            m = e.go(1 << 30, 60, nodes);
                            m = Style.pick(e, mode, m, e.score, e.depth, 1 << 30, nodes / 3);
                            if (m != 0 && !e.gen.canCapture(e.own(), e.opp(), e.kings()) && e.settle(m, 0) < Engine.material(e.own(), e.opp(), e.kings())) gifts++;
                        } else m = Lab.human(e, r);
                        if (m == 0) { res = at ? -1 : 1; break; }
                        if (at) took[Math.min(7, Integer.bitCount((int) m))]++;
                        if (says) log.append(at ? " " : " (").append(Rules.name(at ? Gen.from(m) : 31 - Gen.from(m))).append((int) m != 0 ? ":" : "-").append(Rules.name(at ? Gen.to(m) : 31 - Gen.to(m))).append(at ? "[" + e.score + "]" : ")");
                        a.play(m); b.play(m);
                    }
                    synchronized (st) {
                        st[1 - res]++;
                        st[3] += took[2]; st[4] += took[3]; st[5] += took[4] + took[5] + took[6] + took[7];
                        st[6] += kings; st[7] += moves;
                        if (low < 0 && behind > 2) { st[8]++; st[9] += behind; if (res > 0) st[10]++; if (low <= -2) st[11]++; }
                        if (gifts > 0) st[13]++;
                        st[14] += gifts;
                        if (took[2] + took[3] + took[4] + took[5] + took[6] + took[7] > 0) st[12]++;
                        int big = 7; while (big > 0 && took[big] == 0) big--;
                        top[big]++;
                        if (says) System.out.println(res + log.toString());
                    }
                }
            });
            ts[t].start();
        }
        for (Thread t : ts) t.join();
        double n = st[0] + st[1] + st[2];
        System.out.printf(Locale.ROOT, "%s mod %d - %s: %.0f oyun +%.0f =%.0f -%.0f (kazanma %%%.1f, kayıp %%%.1f), %.0f hamle | bir hamlede 2/3/4+ taş %.2f/%.2f/%.2f, kombolu oyun %%%.0f | en çok dam %.1f | taş verilen oyun %%%.0f (%.1f kez) | geride kalınan oyun %%%.0f (%.1f hamle, 2+ taş %%%.0f), onları kazanma %%%.0f%n",
            x[0], mode, x[4].replaceAll(".*/[a-z]*.eval", ""), n, st[0], st[1], st[2], 100 * st[0] / n, 100 * st[2] / n, st[7] / n, st[3] / n, st[4] / n, st[5] / n, 100 * st[12] / n, st[6] / n,
            100 * st[13] / n, st[14] / n, 100 * st[8] / n, st[9] / Math.max(1, st[8]), 100 * st[11] / n, 100 * st[10] / Math.max(1, st[8]));
        StringBuilder q = new StringBuilder("     oyundaki en büyük alma (taş: oyunların yüzdesi):");
        for (int i = 1; i < 8; i++) q.append(String.format(Locale.ROOT, "  %d: %%%.1f", i, 100 * top[i] / n));
        System.out.println(q);
    }
}
