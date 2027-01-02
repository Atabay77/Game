package dama;

import java.util.*;

/** Taş verirken ne olacağını biliyor mu: rakibin hemen alabileceği taşlar, motorun beklediği ve gerçekte olan. java dama.Feda <us|rus> <saniye> <düğüm> <mod> */
public class Feda {
    public static void main(String[] x) throws Exception {
        int rule = Lab.rule(x[0]);
        long until = System.nanoTime() + Long.parseLong(x[1]) * 1000000000L, nodes = Long.parseLong(x[2]);
        int mode = Integer.parseInt(x[3]);
        Ends ends = Lab.ends(rule);
        Engine a = Lab.engine(rule, "veri/" + x[0] + ".eval", ends, 20), b = Lab.engine(rule, "veri/" + x[0] + ".eval" + x[4], ends, 18);
        int games = 0, wins = 0, losses = 0, moves = 0, blind = 0, other = 0;
        int[][] t = new int[5][8]; // [rakibin bir hamlede alabildiği][sayı, hemen geri alınan, sonra (12 hamle) geri alınan, hâlâ eksik, kazanılan, kaybedilen, kayıp konumda]
        for (int g = Integer.getInteger("tohum", 1); System.nanoTime() < until; g++) {
            Random r = new Random(g * 7919L);
            boolean first = r.nextBoolean();
            a.clear(); b.clear();
            long[] open = Lab.opening(a.gen, r, 3 + r.nextInt(4));
            for (Engine e : new Engine[]{a, b}) { e.setPosition(0xFFF, 0xFFF00000, 0); for (long m : open) e.play(m); }
            List<int[]> wait = new ArrayList<>(); // {sınıf, verilmeden önceki taş farkı, hamle no, durum}
            List<int[]> all = new ArrayList<>();
            int res = 0;
            for (int ply = 0; ply < 400; ply++) {
                boolean at = (ply % 2 == 0) == first;
                Engine e = at ? a : b;
                if (e.isDraw()) break;
                long m;
                if (!at) m = Lab.human(e, r);
                else {
                    boolean quiet = !e.gen.canCapture(e.own(), e.opp(), e.kings());
                    int now = Integer.bitCount(e.own()) - Integer.bitCount(e.opp());
                    for (Iterator<int[]> i = wait.iterator(); quiet && i.hasNext(); ) {
                        int[] w = i.next();
                        if (w[3] == 0) { w[3] = now >= w[1] ? 1 : 2; if (w[3] == 1) { i.remove(); continue; } }
                        if (now >= w[1]) { w[3] = 3; i.remove(); }
                        else if (ply - w[2] >= 24) i.remove();
                    }
                    Style.setup(e, mode);
                    m = e.go(1 << 30, 60, nodes);
                    m = Style.pick(e, mode, m, e.score, e.depth, 1 << 30, nodes / 3);
                    if (m != 0) {
                        moves++;
                        int o = e.nextOwn(m), p = e.nextOpp(m), k = e.nextKings(m), big = 0, n = 0;
                        long[] l = new long[Gen.MAX];
                        if (e.gen.canCapture(o, p, k)) for (n = e.gen.captures(o, p, k, l); n > 0; n--) big = Math.max(big, Integer.bitCount((int) l[n - 1]));
                        byte[] c = new byte[32]; // bağımsız, yavaş kural kodu aynı şeyi görüyor mu
                        for (int s = 0; s < 32; s++) c[s] = (byte) (((o >>> s & 1) - (p >>> s & 1)) * (1 + (k >>> s & 1)));
                        int slow = 0;
                        for (Rules.Step s : Rules.legal(c, rule)) slow = Math.max(slow, Integer.bitCount(s.captured));
                        if (slow != big) blind++;
                        int back = 0; // oyun aslında geriye de aldırıyorsa
                        for (Rules.Step s : Rules.legal(c, Gen.BACK)) back = Math.max(back, Integer.bitCount(s.captured));
                        if (back > big && back > 1) other++;
                        if (quiet && big > 0) {
                            int[] w = {Math.min(big, 4), now, ply, 0, e.score < -60 ? 1 : 0};
                            wait.add(w);
                            all.add(w);
                        }
                    }
                }
                if (m == 0) { res = at ? -1 : 1; break; }
                a.play(m); b.play(m);
            }
            games++;
            if (res > 0) wins++; else if (res < 0) losses++;
            for (int[] w : all) {
                int[] q = t[w[0]];
                q[0]++;
                if (w[3] == 1) q[1]++; else if (w[3] == 3) q[2]++; else q[3]++;
                if (res > 0) q[4]++; else if (res < 0) q[5]++;
                if (w[3] != 1 && w[3] != 3 && w[4] == 1) q[6]++;
            }
        }
        System.out.printf("%s mod %d%s: %d oyun, kazanma %%%d, kayıp %%%d, %d hamle, görülmeyen alma %d; oyun geriye de aldırıyor olsaydı beklenmeyen 2+ taş alması oyun başına %.2f%n", x[0], mode, x[4], games, 100 * wins / games, 100 * losses / games, moves, blind, other / (double) games);
        for (int i = 1; i < 5; i++) if (t[i][0] > 0) System.out.printf("  rakip %d%s taş alabilir: oyun başına %.2f kez | hemen geri aldım %%%d, sonra %%%d, eksik kaldım %%%d (zaten kötü konumdayken %%%d) | oyunu kazandım %%%d, kaybettim %%%d%n",
            i, i == 4 ? "+" : "", t[i][0] / (double) games, 100 * t[i][1] / t[i][0], 100 * t[i][2] / t[i][0], 100 * t[i][3] / t[i][0], 100 * t[i][6] / t[i][0], 100 * t[i][4] / t[i][0], 100 * t[i][5] / t[i][0]);
    }
}
