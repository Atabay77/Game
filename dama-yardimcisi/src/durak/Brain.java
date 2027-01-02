package durak;

/**
 * Durak motoru. Botun elini ve desteyi bilinenlere uygun binlerce kez rastgele tamamlar, hamle ağacını bu oyunlarla büyütür (kart bilgisi eksik oyunlar için MCTS).
 * Deste bitip botun eli kesinleşince sonuna kadar tam hesap yapar.
 */
public final class Brain {
    /** Bilinenler. */
    public static final class Info {
        public long mine, bot, unseen, table, open;
        public int botCount, deck, trump, trumpCard = -1, played, limit;
        public boolean attack, adding;
    }

    /** Sonuç: 0-35 kart, World.PASS = al / bitir. */
    public static final int PASS = World.PASS;
    public double chance;
    public boolean exact;
    public int games;

    // ---- örnekleme ----

    /** Bilinenlere uygun rastgele bir durum. */
    static void deal(Info f, World w, World.Dice d, int[] pool) {
        int n = 0;
        for (long m = f.unseen; m != 0; m &= m - 1) pool[n++] = Long.numberOfTrailingZeros(m);
        for (int i = n - 1; i > 0; i--) { int j = d.next(i + 1), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
        w.hand[0] = f.mine;
        w.hand[1] = f.bot;
        w.left = 0;
        if (f.deck > 0 && f.trumpCard >= 0) w.deck[w.left++] = f.trumpCard;
        int need = f.botCount - Long.bitCount(f.bot), i = 0;
        for (; need > 0 && i < n; need--) w.hand[1] |= 1L << pool[i++];
        while (w.left < f.deck && i < n) w.deck[w.left++] = pool[i++];
        w.trump = f.trump;
        w.att = f.attack ? 0 : 1;
        w.table = f.table;
        w.open = f.open;
        w.played = f.played;
        w.limit = f.limit;
        w.phase = f.adding ? World.ADD : f.open != 0 ? World.DEFEND : World.ATTACK;
        w.over = -1;
    }

    // ---- ağaç ----

    private static final int CAP = 1 << 18;

    private static final class Tree {
        final int[] first = new int[CAP], next = new int[CAP], n = new int[CAP], seen = new int[CAP];
        final byte[] move = new byte[CAP], who = new byte[CAP];
        final float[] sum = new float[CAP]; // hamleyi yapanın puanı
        int size = 1;
        final int[] path = new int[400];
    }

    private static final float C = .4f;
    /** Ağaçta bot bu yüzdeyle sade oyuncu gibi, kalanında en iyisini oynar: gerçek botlara karşı çok daha fazla kazandırır. */
    private static final int PLAIN = 50;

    /** Deste bittikten sonra toplam kart bu kadarsa oyun atılmaz, sonucu hesaplanır. */
    private static final int END = 8;

    private static void grow(Info f, Tree t, World w, World.Dice d, int[] pool, Solver z) {
        deal(f, w, d, pool);
        int node = 0, k = 0;
        boolean leaf = false;
        while (w.over < 0 && !leaf && k < 390) {
            long m = w.moves();
            boolean pass = w.pass();
            if (Long.bitCount(m) + (pass ? 1 : 0) == 1) { w.play(pass ? PASS : Long.numberOfTrailingZeros(m)); continue; } // tek hamle: düğüm gerekmez
            // denenmemiş hamle varsa birini ekle
            long fresh = m;
            if (w.turn() == 1 && d.next(100) < PLAIN) {
                int q = w.quick(d);
                m = fresh = q == PASS ? 0 : 1L << q;
                pass = q == PASS;
            }
            boolean fp = pass;
            int best = -1;
            float bv = -1;
            for (int c = t.first[node]; c != 0; c = t.next[c]) {
                int a = t.move[c];
                if (a == PASS ? !pass : (m >> a & 1) == 0) continue;
                if (a == PASS) fp = false; else fresh &= ~(1L << a);
                t.seen[c]++;
                float v = t.sum[c] / t.n[c] + C * (float) Math.sqrt(Math.log(t.seen[c]) / t.n[c]);
                if (v > bv) { bv = v; best = c; }
            }
            int nf = Long.bitCount(fresh) + (fp ? 1 : 0), a;
            if (nf > 0 && t.size < CAP) {
                int r = d.next(nf);
                if (fp && r == nf - 1) a = PASS;
                else { for (; r > 0; r--) fresh &= fresh - 1; a = Long.numberOfTrailingZeros(fresh); }
                int c = t.size++;
                t.move[c] = (byte) a;
                t.who[c] = (byte) w.turn();
                t.next[c] = t.first[node];
                t.first[node] = c;
                t.seen[c] = 1;
                best = c;
                leaf = true;
            } else if (best < 0) break;
            node = best;
            t.path[k++] = node;
            w.play(t.move[node]);
        }
        for (int i = 0; w.over < 0 && i < 400; i++) {
            if (w.left == 0 && w.table == 0 && Long.bitCount(w.hand[0] | w.hand[1]) <= END) {
                z.nodes = 0;
                int v = z.solve(w, 0, 0, 2);
                if (v >= 0) { w.over = v == 1 ? 2 : v == 2 ? w.att : 1 - w.att; break; }
            }
            w.play(w.quick(d));
        }
        for (int i = 0; i < k; i++) {
            int c = t.path[i];
            t.n[c]++;
            t.sum[c] += w.over == t.who[c] ? 1 : w.over == 1 - t.who[c] ? 0 : .5f;
        }
    }

    // ---- tam hesap (deste bitti, her kart belli) ----

    private static final class Solver {
        final long[] key;
        final byte[] val;
        final World[] st = new World[220];
        long nodes, cap;

        Solver(int bits) {
            key = new long[1 << bits];
            val = new byte[1 << bits];
            for (int i = 0; i < st.length; i++) st[i] = new World();
        }


        /** Sıradakinin sonucu: 2 kazanır, 1 berabere, 0 kaybeder. Sınır aşılırsa istisna yerine -1. */
        int solve(World w, int depth, int alpha, int beta) {
            if (++nodes > cap || depth >= st.length - 1) return -1;
            int me = w.turn();
            long k = 0;
            int slot = 0;
            if (w.table == 0) {
                k = (w.hand[0] * 0x9E3779B97F4A7C15L ^ Long.rotateLeft(w.hand[1] * 0xC2B2AE3D27D4EB4FL, 31)) * 0xFF51AFD7ED558CCDL + w.att;
                if (k == 0) k = 1;
                slot = (int) (k >>> 44) & key.length - 1;
                if (key[slot] == k) {
                    int v = val[slot];
                    if ((v & 3) == 0 || (v & 3) == 1 && v >> 2 >= beta || (v & 3) == 2 && v >> 2 <= alpha) return v >> 2;
                }
            }
            long m = w.moves(), done = 0;
            int best = -1, a0 = alpha;
            World n = st[depth];
            boolean pass = w.pass(), passFirst = w.phase == World.DEFEND ? false : w.phase == World.ADD;
            for (int i = 0; ; i++) {
                int a;
                long rest = m & ~done;
                if (pass && (rest == 0 || passFirst)) { a = PASS; pass = false; }
                else if (rest == 0) break;
                else { a = World.low(rest, w.trump); done |= 1L << a; }
                n.copy(w);
                n.play(a);
                int v;
                if (n.over >= 0) v = n.over == me ? 2 : n.over == 2 ? 1 : 0;
                else if (n.turn() == me) v = solve(n, depth + 1, alpha, beta);
                else { v = solve(n, depth + 1, 2 - beta, 2 - alpha); if (v >= 0) v = 2 - v; }
                if (v < 0) return -1;
                if (v > best) best = v;
                if (best > alpha) alpha = best;
                if (alpha >= beta) break;
            }
            if (w.table == 0) {
                key[slot] = k;
                val[slot] = (byte) (best << 2 | (best >= beta ? 1 : best <= a0 ? 2 : 0));
            }
            return best;
        }
    }

    /** Bütün hamlelerin kesin sonucu {hamle -> 0-2}; yetişmezse null. */
    private int[] exact(World w, long cap) {
        Solver s = new Solver(18);
        s.cap = cap;
        int[] r = new int[37];
        java.util.Arrays.fill(r, -1);
        long m = w.moves() | (w.pass() ? 1L << PASS : 0);
        for (; m != 0; m &= m - 1) {
            int a = Long.numberOfTrailingZeros(m);
            World n = new World();
            n.copy(w);
            n.play(a);
            int v;
            if (n.over >= 0) v = n.over == 0 ? 2 : n.over == 2 ? 1 : 0;
            else { v = s.solve(n, 0, 0, 2); if (v >= 0 && n.turn() != 0) v = 2 - v; }
            if (v < 0) return null;
            r[a] = v;
        }
        return r;
    }

    // ---- karar ----

    /** En iyi hamle. millis: süre; rounds > 0 ise süre yerine oyun sayısı (denemeler için). */
    public int think(final Info f, final long millis, final int rounds, int threads, final long seed) {
        World w = new World();
        deal(f, w, new World.Dice(1), new int[36]);
        exact = false;
        games = 0;
        long m = w.moves();
        if (Long.bitCount(m) + (w.pass() ? 1 : 0) == 1) { chance = -1; return w.pass() ? PASS : Long.numberOfTrailingZeros(m); }
        int[] sure = null;
        if (f.deck == 0 && Long.bitCount(f.bot) + Long.bitCount(f.unseen) == f.botCount) sure = exact(w, rounds > 0 ? 300000 : 3000000);
        if (sure != null) {
            int top = -1;
            for (int v : sure) top = Math.max(top, v);
            exact = true;
            chance = top / 2.;
            if (top == 2) for (int a = 0; a <= PASS; a++) if (sure[a] == 2 && wins(w, a)) return a;
        }
        final Tree[] ts = new Tree[Math.max(1, threads)];
        Thread[] th = new Thread[ts.length];
        final long end = System.nanoTime() + millis * 1000000;
        for (int i = 0; i < ts.length; i++) {
            final int id = i;
            Runnable r = new Runnable() {
                @Override public void run() {
                    Tree t = ts[id] = new Tree();
                    World q = new World();
                    World.Dice d = new World.Dice(seed * 31 + id + 1);
                    int[] pool = new int[36];
                    Solver z = new Solver(16);
                    z.cap = 3000;
                    for (int g = 0; rounds > 0 ? g < rounds : (g & 63) != 0 || System.nanoTime() < end; g++) grow(f, t, q, d, pool, z);
                }
            };
            if (ts.length == 1) r.run(); else (th[i] = new Thread(r)).start();
        }
        double[] n = new double[37], s = new double[37];
        try { for (Thread t : th) if (t != null) t.join(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        for (Tree t : ts) if (t != null) for (int c = t.first[0]; c != 0; c = t.next[c]) { n[t.move[c]] += t.n[c]; s[t.move[c]] += t.sum[c]; games += t.n[c]; }
        int best = -1;
        for (int a = 0; a <= PASS; a++) if (n[a] > 0 && (sure == null || sure[a] == (int) (chance * 2)) && (best < 0 || sure(s[a], n[a]) > sure(s[best], n[best]))) best = a;
        if (best < 0) return w.pass() ? PASS : World.low(m, f.trump);
        if (!exact) chance = s[best] / n[best];
        return best;
    }

    /** Ortalama, az denenmiş hamlede biraz düşük sayılır. */
    private static double sure(double sum, double n) { return sum / n - 1 / Math.sqrt(n); }

    private static boolean wins(World w, int a) {
        World n = new World();
        n.copy(w);
        n.play(a);
        return n.over == 0;
    }
}
