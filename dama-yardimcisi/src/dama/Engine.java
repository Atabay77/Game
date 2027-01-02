package dama;

/** Arama: yinelemeli derinleşen alfa-beta. Bir motor tek iş parçacığında kullanılır. */
public final class Engine {
    public static final int WIN = 30000, NEAR = WIN - 1000, MAXPLY = 120;
    private static final int GAME = 512, INF = 32000;

    private static final class Stop extends RuntimeException {
        Stop() { super(null, null, false, false); }
    }

    private static final Stop STOP = new Stop();

    public final Gen gen;
    public final int rule;
    public Eval eval;
    public Ends ends;
    /** Beraberliğin arayan tarafa puanı: -contempt (zayıf rakibe karşı beraberlikten kaçınmak için). */
    public int contempt = 0;
    /** Tahtada duran her taş için arayan tarafa ek puan: gereksiz değiş tokuşla oyun berabereliğe gitmesin. */
    public int keep = 0;
    /** Verilip geri alınmayan taşın bedeli (birim başına; düz taş 2, dam 3 birim): taş vermeden kazanmaya çalışır. Eksi: arayan rakip, bedel yine bana. */
    public int thrift = 0;

    /** Kombo modu: bir hamlede aldığım birden sonraki her taşa ek puan. Eksi: arayan rakip, ek puan yine bana. */
    public int combo = 0;
    /** combo'nun «kaybetse bile büyük kombo» değeri: 3 taş 400, 4 taş 1600, 5 taş 3600 puan. */
    static final int WILD = 1;
    /** Taş vererek ulaşılan kesin kazanç en çok bu kadar eder: zaten öndeyken kısa yoldan bitirmek için taş verilmez. */
    private static final int SOFT = 250;

    private final Engine main; // belleği paylaşılan asıl motor; kendisiyse null
    private final long[] tt;
    private final int ttMask;
    private int age;
    private final long[][] list = new long[MAXPLY + 8][Gen.MAX];
    private final int[][] val = new int[MAXPLY + 8][Gen.MAX];
    private final int[] hist = new int[2048];
    private final long[] killer = new long[2 * (MAXPLY + 8)];
    private final int[] ho = new int[GAME + MAXPLY + 8], hp = new int[GAME + MAXPLY + 8], hk = new int[GAME + MAXPLY + 8], rev = new int[GAME + MAXPLY + 8];
    private int base;
    private int bill, me, ref; // bu aramada bedel (0: taş verilebilir), benim sıramın tekliği, başlarken taş farkım (birim)
    private long salt; // bedel konuma değil başlangıca da bağlı: başka başlangıcın kayıtları bellekte karışmasın
    private long deadline, maxNodes;
    private final int quietLimit;

    public volatile boolean stop;
    public long nodes;
    // son aramanın sonucu
    public long best;
    public int score, depth;

    // arama ayarları (denemelerde değiştirilir)
    public int probMargin = 40, futility = 45, qLimit = 2;
    public boolean lmr = true, probcut = true;

    public Engine(int rule, Eval eval, Ends ends, int ttBits) { this(rule, eval, ends, new long[1 << ttBits], null); }

    /** Aynı belleği kullanan yardımcı: başka iş parçacığında arar, birinin bulduğunu öbürü de görür (kayıtlar tek long, 64 bit makinede bölünmez). */
    public Engine(Engine main) { this(main.rule, main.eval, main.ends, main.tt, main); }

    private Engine(int rule, Eval eval, Ends ends, long[] tt, Engine main) {
        this.rule = rule;
        this.main = main;
        gen = new Gen(rule);
        this.eval = eval;
        this.ends = ends;
        this.tt = tt;
        ttMask = tt.length - 4;
        quietLimit = rule == Gen.RUS ? 30 : 80;
    }

    public void clear() {
        java.util.Arrays.fill(tt, 0);
        java.util.Arrays.fill(hist, 0);
        java.util.Arrays.fill(killer, 0);
    }

    // ---- oyun geçmişi (tekrarı görmek için) ----

    /** Yeni oyun / yeni konum: geçmişi siler. */
    public void setPosition(int own, int opp, int kings) {
        base = 0;
        ho[0] = own;
        hp[0] = opp;
        hk[0] = kings;
        rev[0] = 0;
    }

    /** Konumdan bir hamle oynar; sıra rakibe geçer (tahta çevrilir). */
    public void play(long m) {
        if (base == GAME - 1) setPosition(ho[base], hp[base], hk[base]);
        push(base, m);
        base++;
    }

    /** Öbür motorun konumunu geçmişiyle alır. */
    public void copy(Engine e) {
        base = e.base;
        System.arraycopy(e.ho, 0, ho, 0, base + 1);
        System.arraycopy(e.hp, 0, hp, 0, base + 1);
        System.arraycopy(e.hk, 0, hk, 0, base + 1);
        System.arraycopy(e.rev, 0, rev, 0, base + 1);
    }

    public int own() { return ho[base]; }
    public int opp() { return hp[base]; }
    public int kings() { return hk[base]; }
    public int quietPlies() { return rev[base]; }

    public boolean isDraw() { return rev[base] >= quietLimit || repeated(base, 2); }

    private boolean repeated(int i, int times) {
        int o = ho[i], p = hp[i], k = hk[i], end = Math.max(0, i - rev[i]);
        for (int j = i - 4; j >= end; j -= 2)
            if (ho[j] == o && hp[j] == p && hk[j] == k && --times == 0) return true;
        return false;
    }

    private void push(int i, long m) {
        int from = 1 << Gen.from(m), to = 1 << Gen.to(m), cap = (int) m;
        ho[i + 1] = Integer.reverse(hp[i] & ~cap);
        hp[i + 1] = Integer.reverse(ho[i] & ~from | to);
        hk[i + 1] = Integer.reverse(hk[i] & ~cap & ~from | (Gen.kingAfter(m) ? to : 0));
        rev[i + 1] = Gen.irreversible(m) ? 0 : rev[i] + 1;
    }

    private static long hash(int own, int opp, int k) {
        long h = own & 0xFFFFFFFFL | (long) opp << 32;
        h *= 0x9E3779B97F4A7C15L;
        h ^= h >>> 32;
        h += (k & 0xFFFFFFFFL) * 0xD6E8FEB86659FD93L;
        h *= 0xC2B2AE3D27D4EB4FL;
        return h ^ h >>> 29;
    }

    // Tablo kaydı: 0-15 puan, 16-22 derinlik, 23-24 tür (1 alt, 2 üst, 3 tam), 25-31 hamle sırası, 32-35 yaş, 36-63 denetim
    private int probeSlot(long h) {
        int b = (int) h & ttMask;
        long c = h >>> 36;
        for (int i = b; i < b + 4; i++) if (tt[i] >>> 36 == c && tt[i] != 0) return i;
        return -1;
    }

    private void store(long h, int depth, int type, int score, int move, int ply) {
        if (score > NEAR) score += ply; else if (score < -NEAR) score -= ply;
        int b = (int) h & ttMask, at = b, worst = Integer.MAX_VALUE;
        long c = h >>> 36;
        for (int i = b; i < b + 4; i++) {
            long e = tt[i];
            if (e >>> 36 == c) {
                if (move == 127) move = (int) (e >>> 25) & 127;
                at = i;
                break;
            }
            int v = ((int) (e >>> 16) & 127) - 8 * ((age - (int) (e >>> 32)) & 15);
            if (e == 0) v = -1000;
            if (v < worst) { worst = v; at = i; }
        }
        tt[at] = c << 36 | (long) (age & 15) << 32 | (long) move << 25 | (long) type << 23 | (long) Math.max(depth, 0) << 16 | score & 0xFFFFL;
    }

    private int drawScore(int own, int opp, int kings, int ply) {
        int c = (ply & 1) == 0 ? -contempt : contempt;
        if (bill == 0) return c;
        int f = fine(own, opp, kings, ply, 0); // beraberliğe de taş vererek gidilmez
        return (ply & 1) == me ? c - f : c + f;
    }

    private int value(int own, int opp, int kings, int ply) {
        int k = keep * Integer.bitCount(own | opp), e = eval.eval(own, opp, kings) + ((ply & 1) == 0 ? k : -k);
        if (bill == 0) return e;
        return (ply & 1) == me ? e - fine(own, opp, kings, ply, e) : e + fine(own, opp, kings, ply, -e);
    }

    /** Verip geri alamadığım taşın bedeli; e: benim puanım. Çok öndeyken bir taş eksilince puan pek düşmez, bedel bu yüzden orada büyür. */
    private int fine(int own, int opp, int kings, int ply, int e) {
        int l = lost(own, opp, kings, ply);
        return l <= 0 ? 0 : Math.min(l, 5) * (bill + Math.max(0, e - 100) / 5);
    }

    /** Aramanın başından beri taş farkımdaki kayıp (birim; eksi: kazanç). */
    private int lost(int own, int opp, int kings, int ply) {
        int m = material(own, opp, kings);
        return ref - ((ply & 1) == me ? m : -m);
    }

    private int bonus(long m) {
        int c = Integer.bitCount((int) m), w = Math.abs(combo);
        return w == WILD ? c < 3 ? 0 : Math.min(6000, 400 * (c - 2) * (c - 2)) : w * (c - 1);
    }

    /** Bir hamlede çok taş aldım: sonunda öndeysem ek puan, ama en çok kazancın iki katı; kombo uğruna üstünlük harcanmaz. */
    private int shot(int more, int alpha, int beta, int depth, int ply) {
        int v = -search(-beta, more - alpha, depth, ply, true);
        if (Math.abs(combo) == WILD) return Math.abs(v) < NEAR ? Math.min(v + more, NEAR - 1) : v; // çılgın kombo: sonu ne olursa olsun
        return v > 0 && v < NEAR ? v + Math.min(more, 2 * v) : v;
    }

    private int search(int alpha, int beta, int depth, int ply, boolean cut) {
        int i = base + ply, own = ho[i], opp = hp[i], kings = hk[i];
        if ((++nodes & 511) == 0 && (stop || nodes >= maxNodes || System.nanoTime() - deadline > 0)) throw STOP;
        if (rev[i] >= 4 && (rev[i] >= quietLimit || repeated(i, 1))) return drawScore(own, opp, kings, ply);
        boolean cap = gen.canCapture(own, opp, kings);
        int e = 0;
        if (!cap) {
            if (!Gen.canStep(own, opp, kings)) return ply - WIN; // taşı ya da hamlesi kalmayan kaybeder
            if (ends != null && Integer.bitCount(own | opp) <= Ends.MAX_PIECES) {
                int v = ends.probe(own, opp, kings), l;
                if (v != 0 && bill != 0 && ((v & 1) == 0) == ((ply & 1) == me) && (l = lost(own, opp, kings, ply)) > 1) { // kazanıyorum ama taş vererek
                    int w = Math.max(1, SOFT - bill * l / 2 - Math.min(100, (ply + v) / 2));
                    return (v & 1) == 0 ? w : -w;
                }
                return v == 0 ? drawScore(own, opp, kings, ply) : (v & 1) == 0 ? WIN - ply - v + 1 : v - 1 + ply - WIN;
            }
            if (ply >= MAXPLY) return value(own, opp, kings, ply);
            if (depth <= 0) {
                e = value(own, opp, kings, ply);
                if (depth <= -qLimit || e <= alpha - 60 || e - 160 >= beta || !gen.canCapture(Integer.reverse(opp), Integer.reverse(own), Integer.reverse(kings)))
                    return e >= NEAR ? NEAR - 1 : e <= -NEAR ? 1 - NEAR : e;
            }
        }
        boolean pv = beta - alpha > 1;
        long h = 0;
        int ttMove = 127;
        if (depth > 0) {
            h = hash(own, opp, kings) ^ salt;
            int s = probeSlot(h);
            if (s >= 0) {
                long t = tt[s];
                ttMove = (int) (t >>> 25) & 127;
                int v = (short) t, type = (int) (t >>> 23) & 3;
                if (v > NEAR) v -= ply; else if (v < -NEAR) v += ply;
                if (!pv && ((int) (t >>> 16) & 127) >= depth && (v >= beta ? (type & 1) != 0 : (type & 2) != 0)) return v;
            }
            if (!cap && !pv && beta < NEAR && beta > -NEAR) {
                e = value(own, opp, kings, ply);
                if (depth <= 4 && e - futility * depth >= beta && !gen.canCapture(Integer.reverse(opp), Integer.reverse(own), Integer.reverse(kings))) return e - futility * depth;
                if (probcut && cut && depth >= 5 && e >= beta - 20) {
                    int b2 = beta + probMargin;
                    int v = search(b2 - 1, b2, depth * 5 / 8 - 1, ply, false);
                    if (v >= b2) return v - probMargin;
                }
            }
        }
        long[] l = list[ply];
        int n = cap ? gen.captures(own, opp, kings, l) : gen.quiets(own, opp, kings, l);
        if (ply >= MAXPLY) return value(own, opp, kings, ply);
        int[] sc = val[ply];
        long k1 = killer[2 * ply], k2 = killer[2 * ply + 1];
        int side = (ply & 1) << 10;
        if (n > 1)
            for (int j = 0; j < n; j++) {
                long m = l[j];
                if (j == ttMove) sc[j] = 1 << 30;
                else if (cap) sc[j] = 100 * Integer.bitCount((int) m) + 150 * Integer.bitCount((int) m & kings) + (Gen.kingAfter(m) && (kings >>> Gen.from(m) & 1) == 0 ? 120 : 0);
                else if (Gen.kingAfter(m) && Gen.irreversible(m)) sc[j] = 1 << 28;
                else if (m == k1) sc[j] = 1 << 27;
                else if (m == k2) sc[j] = (1 << 27) - 1;
                else sc[j] = hist[side | (int) (m >>> 32) & 1023];
            }
        int next = n == 1 ? depth : depth - 1; // tek hamle varsa derinlik azalmaz
        int bestV = -INF, bestJ = 127, a0 = alpha;
        for (int c = 0; c < n; c++) {
            int j = 0;
            if (n > 1) {
                int top = Integer.MIN_VALUE;
                for (int q = 0; q < n; q++) if (sc[q] > top) { top = sc[q]; j = q; }
                sc[j] = Integer.MIN_VALUE;
            }
            long m = l[j];
            push(i, m);
            int v, more = combo != 0 && (ply & 1) == me && Integer.bitCount((int) m) > 1 ? bonus(m) : 0;
            if (more > 0) v = shot(more, alpha, beta, next, ply + 1);
            else if (c == 0) v = -search(-beta, -alpha, next, ply + 1, true);
            else {
                int r = 0;
                if (lmr && !cap && depth >= 3 && c >= (pv ? 4 : 2) && !(Gen.kingAfter(m) && Gen.irreversible(m)) && bestV > -NEAR) {
                    r = 1;
                    if (c >= 5 && depth >= 5) r = 2;
                    if (c >= 10 && depth >= 8) r = 3;
                }
                v = -search(-alpha - 1, -alpha, next - r, ply + 1, true);
                if (v > alpha && r > 0) v = -search(-alpha - 1, -alpha, next, ply + 1, true);
                if (v > alpha && v < beta) v = -search(-beta, -alpha, next, ply + 1, true);
            }
            if (v > bestV) {
                bestV = v;
                if (v > alpha) {
                    bestJ = j;
                    alpha = v;
                    if (v >= beta) {
                        if (!cap && depth > 0) {
                            if (m != k1) { killer[2 * ply + 1] = k1; killer[2 * ply] = m; }
                            int hi = side | (int) (m >>> 32) & 1023;
                            if ((hist[hi] += depth * depth) > 1 << 22) for (int q = 0; q < hist.length; q++) hist[q] >>= 1;
                        }
                        break;
                    }
                }
            }
        }
        if (depth > 0) store(h, depth, bestV >= beta ? 1 : bestV > a0 ? 3 : 2, bestV, bestJ, ply);
        return bestV;
    }

    /** Konumda arar; sonuç best / score / depth alanlarında. Hamle yoksa best = 0. */
    public long go(long millis, int maxDepth, long nodeLimit) {
        long t0 = System.nanoTime();
        nodes = 0;
        maxNodes = nodeLimit;
        deadline = t0 + millis * 1000000L;
        age = main == null ? age + 1 : main.age;
        for (int k = 0; k < killer.length; k++) killer[k] = 0;
        for (int k = 0; k < hist.length; k++) hist[k] >>= 3;
        long[] l = new long[Gen.MAX];
        int n = gen.all(ho[base], hp[base], hk[base], l);
        best = n == 0 ? 0 : l[0];
        score = n == 0 ? -WIN : 0;
        depth = 0;
        if (n <= 1) return best;
        me = thrift < 0 || combo < 0 ? 1 : 0;
        bill = rev[base] < 24 ? Math.abs(thrift) : 0; // oyun ilerlemiyorsa kazanmak için taş da verilir
        ref = 0;
        if (bill != 0) {
            int j = base;
            while (j > 0 && gen.canCapture(ho[j], hp[j], hk[j])) j--; // karşılıklı almanın ortasındaysa başlamadan önceki durum
            ref = -lost(ho[j], hp[j], hk[j], base - j);
        }
        salt = (bill == 0 ? 0 : (ref + 64) * 0x9E3779B97F4A7C15L) ^ combo * 0x5851F42D4C957F2DL;
        int[] v = new int[n];
        try {
            for (int d = 1; d <= maxDepth; d++) {
                int lo = -INF, hi = INF, w = 25;
                if (d >= 5 && Math.abs(score) < NEAR) { lo = score - w; hi = score + w; }
                while (true) {
                    int a = lo, bv = -INF;
                    for (int c = 0; c < n; c++) {
                        push(base, l[c]);
                        int x, more = combo > 0 && Integer.bitCount((int) l[c]) > 1 ? bonus(l[c]) : 0;
                        if (more > 0) x = shot(more, a, hi, d - 1, 1);
                        else if (c == 0) x = -search(-hi, -a, d - 1, 1, true);
                        else {
                            x = -search(-a - 1, -a, d - 1, 1, true);
                            if (x > a && x < hi) x = -search(-hi, -a, d - 1, 1, true);
                        }
                        v[c] = x;
                        if (x > bv) {
                            bv = x;
                            if (x > a) {
                                a = x;
                                long m = l[c]; // en iyi hamle başa
                                for (int q = c; q > 0; q--) { l[q] = l[q - 1]; v[q] = v[q - 1]; }
                                l[0] = m;
                                v[0] = x;
                                best = m;
                                score = x;
                                if (x >= hi) break;
                            }
                        }
                    }
                    if (bv <= lo) { hi = Math.min(hi, bv + 1 + w); lo = Math.max(-INF, bv - (w *= 3)); if (w > 1000) lo = -INF; }
                    else if (bv >= hi) { lo = bv - 1; hi = Math.min(INF, bv + (w *= 3)); if (w > 1000) hi = INF; }
                    else { score = bv; break; }
                }
                depth = d;
                if (Math.abs(score) > NEAR && WIN - Math.abs(score) <= d + 2) break; // sonuç kesin
                if (ends != null && Integer.bitCount(ho[base] | hp[base]) <= Ends.MAX_PIECES && !gen.canCapture(ho[base], hp[base], hk[base])) break;
            }
        } catch (Stop s) {
            // süre bitti: son bulunan en iyi hamle geçerli
        }
        return best;
    }

    // ---- modlar için (aramadan sonra, aynı konumda) ----

    void budget(long millis, long nodeLimit) {
        nodes = 0;
        maxNodes = nodeLimit;
        deadline = System.nanoTime() + millis * 1000000L;
    }

    /** Bu hamleden sonra konum bana en az floor eder mi? Süre yetmezse false. */
    boolean holds(long m, int floor, int depth) {
        push(base, m);
        try {
            return -search(-floor, 1 - floor, Math.max(1, depth), 1, true) >= floor;
        } catch (Stop s) {
            return false;
        }
    }

    /** Hamle ve cevabından sonra kısa bir bakışla puanım; süre bittiyse 0. */
    int glance(long m, long reply, int d) {
        push(base, m);
        push(base + 1, reply);
        try {
            return search(-INF, INF, d, 2, true);
        } catch (Stop s) {
            return 0;
        }
    }

    /** Hamleden sonra zorunlu almalar bitince taş durumum (düz taş 2, dam 3); herkes kendi için en iyisini alır. */
    int settle(long m, int ply) {
        push(base + ply, m);
        int i = base + ply + 1, own = ho[i], opp = hp[i], kings = hk[i];
        if (ply > 30 || !gen.canCapture(own, opp, kings)) return -material(own, opp, kings);
        long[] l = new long[Gen.MAX];
        int top = -INF;
        for (int j = gen.captures(own, opp, kings, l) - 1; j >= 0; j--) top = Math.max(top, settle(l[j], ply + 1));
        return -top;
    }

    /** Bu oyunda sıra bendeyken, alma yokken taşım hiç azaldı mı? */
    boolean wasBehind() {
        for (int j = base; j >= 0; j -= 2)
            if (Integer.bitCount(ho[j]) < Integer.bitCount(hp[j]) && !gen.canCapture(ho[j], hp[j], hk[j])) return true;
        return false;
    }

    static int material(int own, int opp, int kings) {
        return 2 * (Integer.bitCount(own) - Integer.bitCount(opp)) + Integer.bitCount(own & kings) - Integer.bitCount(opp & kings);
    }

    static int after(int b) { return Integer.reverse(b); }
    int nextOwn(long m) { return after(opp() & ~(int) m); }
    int nextOpp(long m) { return after(own() & ~(1 << Gen.from(m)) | 1 << Gen.to(m)); }
    int nextKings(long m) { return after(kings() & ~(int) m & ~(1 << Gen.from(m)) | (Gen.kingAfter(m) ? 1 << Gen.to(m) : 0)); }
}
