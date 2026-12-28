package dama;

/** Oyun modları. Motor önce en iyi hamleyi bulur; mod, kazanmayı tehlikeye atmayan hamleler arasından kendi tarzına uyanı seçer. */
public final class Style {
    /** Kazanma; kombo; dalga geçme; kaybeder gibi yapıp kazanma; kaybetse bile büyük kombo. */
    public static final int WIN = 0, COMBO = 1, TEASE = 2, FEIGN = 3, WILD = 4;

    private final Engine e;
    private final int mode;
    private final long[] line = new long[Gen.MAX], replies = new long[Gen.MAX], hits = new long[Gen.MAX];
    private int n;

    private Style(Engine e, int mode) {
        this.e = e;
        this.mode = mode;
        n = e.gen.all(e.own(), e.opp(), e.kings(), line);
    }

    /** Motorun ayarları (konum verildikten sonra, aramadan önce). */
    public static void setup(Engine e, int mode) {
        e.contempt = 30; // beraberlik yerine oyunu sürdür
        e.keep = 3;
        e.thrift = mode == WILD || mode == FEIGN && feigning(e) ? 0 : 15; // taşları boşa verme
        e.combo = mode == COMBO ? 100 : mode == WILD ? Engine.WILD : 0;
    }

    /** Aramadan sonra oynanacak hamle; best, score, depth: aramanın sonucu. En çok bu kadar daha düşünür. */
    public static long pick(Engine e, int mode, long best, int score, int depth, long millis, long nodes) {
        if (mode == WIN || depth == 0) return best;
        Style s = new Style(e, mode);
        e.budget(millis, nodes);
        return mode == COMBO || mode == WILD ? s.combo(best, score, depth) : mode == TEASE ? s.tease(best, score, depth) : s.feign(best, depth);
    }

    // ---- kombo: rakibin akla yakın cevaplarından sonra bir hamlede çok taş alınabilen yer ----

    private long combo(long best, int score, int depth) {
        boolean wild = mode == WILD;
        if (score >= Engine.NEAR || score < (wild ? -Engine.NEAR : -150) || Integer.bitCount((int) best) > (wild ? 2 : 1)) return best;
        double[] v = new double[n];
        for (int i = 0; i < n; i++) v[i] = traps(line[i]);
        double least = 0;
        for (int i = 0; i < n; i++) if (line[i] == best) least = v[i] + (wild ? .1 : .25); // küçük fark için en iyi hamle bırakılmaz
        while (true) {
            int j = -1;
            for (int i = 0; i < n; i++) if (v[i] >= least && (j < 0 || v[i] > v[j])) j = i;
            if (j < 0) return best;
            if (e.holds(line[j], Math.min(score, 500) - (wild ? 150 : 35), depth - 1)) return line[j];
            v[j] = -1;
        }
    }

    /** Bu hamleden sonra beklenen kombo: 2 taş 1, 3 taş 3, 4 taş 5 sayılır; rakibin kötü görünen cevapları az tutulur. */
    private double traps(long m) {
        int own = e.nextOwn(m), opp = e.nextOpp(m), kings = e.nextKings(m); // sıra rakipte
        int k = e.gen.all(own, opp, kings, replies);
        double sum = 0, all = 0;
        int top = Integer.MIN_VALUE;
        int[] v = new int[k];
        for (int i = 0; i < k; i++) top = Math.max(top, v[i] = -e.glance(m, replies[i], 3));
        for (int i = 0; i < k; i++) {
            long r = replies[i];
            int o = Engine.after(opp & ~(int) r), p = Engine.after(own & ~(1 << Gen.from(r)) | 1 << Gen.to(r));
            int q = Engine.after(kings & ~(int) r & ~(1 << Gen.from(r)) | (Gen.kingAfter(r) ? 1 << Gen.to(r) : 0));
            int c = 0;
            if (e.gen.canCapture(o, p, q)) for (int j = e.gen.captures(o, p, q, hits) - 1; j >= 0; j--) c = Math.max(c, Integer.bitCount((int) hits[j]));
            double w = Math.exp((v[i] - top) / 70.);
            all += w;
            if (c > 1) sum += w * (mode == WILD ? c == 2 ? .15 : 3 * (c - 2) * (c - 2) : 2 * c - 3);
        }
        return all == 0 ? 0 : sum / all;
    }

    // ---- dalga geçme: oyun kazanılmışken hemen bitirmez, önce bütün taşlarını dam yapar ----

    private long tease(long best, int score, int depth) {
        int own = e.own(), opp = e.opp(), kings = e.kings();
        if (score < 300 || (own & ~kings) == 0 || e.quietPlies() > 16) return best;
        int now = Engine.material(own, opp, kings);
        int[] v = new int[n];
        for (int i = 0; i < n; i++) {
            long m = line[i];
            boolean man = (kings >>> Gen.from(m) & 1) == 0;
            int o = e.nextOwn(m), p = e.nextOpp(m), k = e.nextKings(m);
            if ((int) m != 0) v[i] = 1000 - 100 * Integer.bitCount((int) m); // almak zorunluysa en azını al
            else if (e.settle(m, 0) < now) v[i] = -1; // taş vermeden
            else v[i] = (man ? 200 + (Gen.kingAfter(m) ? 500 : 20 * (Gen.to(m) >> 2)) : 50) - (e.gen.canCapture(o, p, k) ? 150 : 0);
            if (v[i] >= 0 && !e.gen.canCapture(o, p, k) && !Gen.canStep(o, p, k)) v[i] = 0; // rakibi kilitlemek de bitirmektir
        }
        return first(v, best, Math.min(score, 900) / 2, depth - 1);
    }

    // ---- kaybeder gibi yapma: konumu sağlamken karşılıksız taş verip geride görünür, sonra kazanmaya oynar ----

    /** Gösteri sürüyor mu: bu oyunda daha geride kalmadıysam. */
    private static boolean feigning(Engine e) {
        int d = Integer.bitCount(e.own()) - Integer.bitCount(e.opp());
        return d >= 0 && d <= 3 && Integer.bitCount(e.own()) >= 5 && !e.wasBehind();
    }

    private long feign(long best, int depth) {
        if (!feigning(e) || e.gen.canCapture(e.own(), e.opp(), e.kings())) return best;
        int now = Engine.material(e.own(), e.opp(), e.kings());
        int[] v = new int[n];
        for (int i = 0; i < n; i++) {
            int lost = now - e.settle(line[i], 0);
            v[i] = lost == 2 || lost == 3 ? 4 - lost : -1; // tam bir taş, düz olanı önce
        }
        boolean level = e.kings() == 0 && Integer.bitCount(e.own()) == Integer.bitCount(e.opp());
        return first(v, best, level ? -10 : 50, depth - 1); // eşitken konum dengede kalmalı, öndeyken üstünlük de
    }

    /** Puanı eksi olmayanlardan, en iyiden başlayarak, konumu en az floor değerinde tutan ilk hamle; yoksa other. */
    private long first(int[] v, long other, int floor, int depth) {
        while (true) {
            int j = -1;
            for (int i = 0; i < n; i++) if (v[i] >= 0 && (j < 0 || v[i] > v[j])) j = i;
            if (j < 0) return other;
            if (e.holds(line[j], floor, depth)) return line[j];
            v[j] = -1;
        }
    }
}
