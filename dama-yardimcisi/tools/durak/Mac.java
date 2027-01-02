package durak;

import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

/** Motorun kazanma oranı: java durak.Mac <rakip> <oyun> <tur> [tohum]; rakip: zayif, orta, cimri, sert, iyi, sayan, motor:<tur> */
public class Mac {
    /** Bir oyuncunun gördükleri (kart sayma dahil). */
    static final class Eye {
        long known, gone;
    }

    static Brain.Info info(World w, int me, Eye e, int trumpCard) {
        Brain.Info f = new Brain.Info();
        long held = w.hand[me] | w.table | e.gone;
        f.mine = w.hand[me];
        f.bot = e.known & w.hand[1 - me];
        f.unseen = Cards.ALL & ~held & ~f.bot & (w.left > 0 ? ~(1L << trumpCard) : -1L);
        f.table = w.table;
        f.open = w.open;
        f.botCount = Long.bitCount(w.hand[1 - me]);
        f.deck = w.left;
        f.trump = w.trump;
        f.trumpCard = trumpCard;
        f.played = w.played;
        f.limit = w.limit;
        f.attack = w.att == me;
        f.adding = w.phase == World.ADD;
        return f;
    }

    static int weak(World w, Random r) { // kayıttaki bot gibi: rastgele, bazen kapatabileceğini de alır
        long m = w.moves();
        int n = Long.bitCount(m);
        if (n == 0 || w.pass() && r.nextInt(w.phase == World.DEFEND ? 5 : 3) == 0) return World.PASS;
        for (int k = r.nextInt(n); k > 0; k--) m &= m - 1;
        return Long.numberOfTrailingZeros(m);
    }

    static int plain(World w) { // en küçük kart; hep kapatır, hep ekler, koz eklemez
        long m = w.moves();
        int c = World.low(m, w.trump);
        return c < 0 || w.pass() && w.phase != World.DEFEND && c / 9 == w.trump && w.left > 0 ? World.PASS : c;
    }

    static int miser(World w) { // kozunu saklar: deste varken küçük karta koz vermez, büyük kart eklemez
        long m = w.moves(), t = Cards.suitMask(w.trump);
        if (w.left > 0) m = w.table == 0 && (m & ~t) == 0 ? m : w.phase == World.DEFEND && Long.numberOfTrailingZeros(w.open) % 9 >= 5 ? m : m & ~t;
        int c = World.low(m, w.trump);
        return c < 0 || w.pass() && w.phase != World.DEFEND && w.left > 0 && c % 9 > 5 ? World.PASS : c;
    }

    static int fierce(World w) { // bastırır: en çok olan rütbeyle saldırır, her şeyi ekler, hep kapatır
        long m = w.moves(), t = Cards.suitMask(w.trump);
        if (m == 0) return World.PASS;
        if (w.table != 0 || w.phase == World.DEFEND) return World.low(m, w.trump);
        int best = -1, bv = -99;
        for (long k = m; k != 0; k &= k - 1) {
            int c = Long.numberOfTrailingZeros(k), v = 4 * Long.bitCount(m & Cards.rankMask(c % 9)) - c % 9 - (c / 9 == w.trump ? 20 : 0);
            if (v > bv) { bv = v; best = c; }
        }
        return best;
    }

    /** 1: ben (0) kazandım, 0: kaybettim, 0.5 berabere. */
    static double game(String foe, int rounds, long seed, int threads, long millis) {
        Random r = new Random(seed);
        World w = new World();
        List<Integer> d = new ArrayList<>();
        for (int i = 0; i < 36; i++) d.add(i);
        Collections.shuffle(d, r);
        for (int i = 0; i < 36; i++) w.deck[i] = d.get(i);
        w.left = 36;
        int tc = w.deck[0];
        w.trump = tc / 9;
        for (int i = 0; i < 6; i++) for (int p = 0; p < 2; p++) w.hand[p] |= 1L << w.deck[--w.left];
        w.att = r.nextInt(2);
        w.limit = 6;
        Eye[] e = {new Eye(), new Eye()};
        Brain[] b = {new Brain(), new Brain()};
        World.Dice dice = new World.Dice(seed + 77);
        for (int ply = 0; w.over < 0 && ply < 2000; ply++) {
            int p = w.turn(), m;
            if (p == 0) m = b[0].think(info(w, 0, e[0], tc), millis, rounds, threads, seed * 1000 + ply);
            else if (foe.equals("zayif")) m = weak(w, r);
            else if (foe.equals("orta")) m = plain(w);
            else if (foe.equals("cimri")) m = miser(w);
            else if (foe.equals("sert")) m = fierce(w);
            else if (foe.equals("iyi")) m = w.quick(dice);
            else if (foe.equals("sayan")) { // sade oyuncu + deste bitince kusursuz
                Brain.Info f = info(w, 1, e[1], tc);
                m = w.left == 0 ? b[1].think(f, 0, 300, 1, seed * 1000 + ply) : w.quick(dice);
            } else m = b[1].think(info(w, 1, e[1], tc), 0, Integer.parseInt(foe.substring(6)), 1, seed * 7000 + ply);
            long table = w.table | (m < 36 ? 1L << m : 0);
            w.play(m);
            if (w.table == 0) { // el bitti
                long took = table & (w.hand[0] | w.hand[1]);
                if (took == 0) { e[0].gone |= table; e[1].gone |= table; }
                for (int q = 0; q < 2; q++) e[q].known = (e[q].known | table) & w.hand[1 - q];
            }
        }
        return w.over == 0 ? 1 : w.over == 1 ? 0 : .5;
    }

    public static void main(String[] x) throws Exception {
        final String foe = x[0];
        int n = Integer.parseInt(x[1]);
        final int rounds = Integer.parseInt(x[2]);
        final long seed = x.length > 3 ? Long.parseLong(x[3]) : 1;
        final int[] c = new int[3];
        ExecutorService ex = Executors.newFixedThreadPool(4);
        List<Future<Double>> all = new ArrayList<>();
        long t = System.nanoTime();
        for (int i = 0; i < n; i++) { final int g = i; all.add(ex.submit(() -> game(foe, rounds, seed * 100000 + g, 1, 0))); }
        for (Future<Double> f : all) c[(int) (f.get() * 2)]++;
        ex.shutdown();
        double p = (c[2] + .5 * c[1]) / n;
        System.out.printf(Locale.ROOT, "%s, %d tur: kazanma %%%.1f, berabere %%%.1f, kayıp %%%.1f (±%.1f) %.0f sn%n", foe, rounds, 100. * c[2] / n, 100. * c[1] / n, 100. * c[0] / n, 200 * Math.sqrt(p * (1 - p) / n), (System.nanoTime() - t) / 1e9);
    }
}
