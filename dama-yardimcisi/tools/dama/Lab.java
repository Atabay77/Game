package dama;

import java.io.*;
import java.util.*;
import java.util.concurrent.atomic.*;

/**
 * Deneme tezgâhı.
 *   java dama.Lab match <rus|us> <saniye> <n:düğüm | t:ms> <A> <B>      iki motoru oynatır
 *   java dama.Lab data  <rus|us> <saniye> <düğüm> <A> <dosya> [tohum]   öğrenme için oyun üretir
 * Motor tarifi: puan dosyası ya da 0; ardından virgülle ayarlar, örn. pat1.bin,lmr=0,prob=60,n=300; zayıf rakip: d=3 (derinlik), rnd=20 (yüz hamlede 20 rastgele),
 *   ark=1000000: rakip düşünürken arkada bu kadar konuma bakar; h=5,sap=30: insan gibi; her hamleye 5 derinlikte bakar, puanlarda 30'luk rastgele sapmayla seçer
 * -Dfull=1: oyun, tabloya düşünce bitirilmez, sonuna kadar oynanır (zayıf rakibi yenme denemesi); -Dt=n: iş parçacığı sayısı (4); -Dbas=1: oyunlar baştan başlar; -Dtohum=n; -Dtablo=20: A'nın belleği 2^20 kayıt
 */
public class Lab {
    static final int THREADS = Integer.getInteger("t", 4);
    static final boolean FULL = System.getProperty("full") != null, START = System.getProperty("bas") != null;
    static final Map<Engine, Long> LIMIT = Collections.synchronizedMap(new IdentityHashMap<>());
    static final Map<Engine, Integer> DEPTH = Collections.synchronizedMap(new IdentityHashMap<>()), RANDOM = Collections.synchronizedMap(new IdentityHashMap<>()),
        PONDER = Collections.synchronizedMap(new IdentityHashMap<>()), HUMAN = Collections.synchronizedMap(new IdentityHashMap<>()), NOISE = Collections.synchronizedMap(new IdentityHashMap<>());
    static final Map<Engine, Engine> LOOK = Collections.synchronizedMap(new IdentityHashMap<>());
    static String endsDir = System.getProperty("ends", "veri");

    /** us, rus, geri: kurallar (Gen.US, RUS, BACK). */
    static final String[] RULES = {"us", "rus", "geri"};
    static int rule(String s) { return Arrays.asList(RULES).indexOf(s); }

    static Ends ends(int rule) throws IOException {
        File f = new File(endsDir, RULES[rule] + ".ends");
        try (InputStream in = new BufferedInputStream(new FileInputStream(f))) { return Ends.read(in); }
    }

    static Engine engine(int rule, String spec, Ends ends, int bits) throws IOException {
        String[] p = spec.split(",");
        Eval ev;
        if (p[0].equals("0")) ev = new Eval0(rule);
        else try (InputStream in = new BufferedInputStream(new FileInputStream(p[0]))) { ev = Eval.read(in); }
        Engine e = new Engine(rule, ev, ends, bits);
        for (int i = 1; i < p.length; i++) {
            String k = p[i].substring(0, p[i].indexOf('='));
            int v = Integer.parseInt(p[i].substring(p[i].indexOf('=') + 1));
            switch (k) {
                case "lmr": e.lmr = v != 0; break;
                case "pc": e.probcut = v != 0; break;
                case "prob": e.probMargin = v; break;
                case "fut": e.futility = v; break;
                case "q": e.qLimit = v; break;
                case "ends": if (v == 0) e.ends = null; break;
                case "cont": e.contempt = v; break;
                case "keep": e.keep = v; break;
                case "tut": e.thrift = v; break;
                case "n": LIMIT.put(e, (long) v); break; // bu motorun kendi düğüm sınırı
                case "d": DEPTH.put(e, v); break;
                case "rnd": RANDOM.put(e, v); break;
                case "h": HUMAN.put(e, v); LOOK.put(e, new Engine(rule, ev, ends, 14)); break;
                case "sap": NOISE.put(e, v); break;
                case "ark": PONDER.put(e, v); break;
                default: throw new IllegalArgumentException(k);
            }
        }
        return e;
    }

    /** Rastgele açılış; hamlesi biten ya da alma ortasında kalan açılış kullanılmaz. */
    static long[] opening(Gen g, Random r, int plies) {
        while (true) {
            Engine e = null;
            long[] ms = new long[plies], l = new long[Gen.MAX];
            int own = 0xFFF, opp = 0xFFF00000, k = 0;
            boolean ok = true;
            for (int i = 0; i < plies && ok; i++) {
                int n = g.all(own, opp, k, l);
                if (n == 0) { ok = false; break; }
                long m = ms[i] = l[r.nextInt(n)];
                int cap = (int) m, o = own & ~(1 << Gen.from(m)) | 1 << Gen.to(m), p = opp & ~cap;
                int kk = k & ~cap & ~(1 << Gen.from(m)) | (Gen.kingAfter(m) ? 1 << Gen.to(m) : 0);
                own = Integer.reverse(p); opp = Integer.reverse(o); k = Integer.reverse(kk);
            }
            if (ok && Integer.bitCount(own) == Integer.bitCount(opp) && !g.canCapture(own, opp, k)) return ms;
        }
    }

    /** İnsan gibi: her hamleye biraz bakar, puanları rastgele sapmayla görür. */
    static long human(Engine e, Random r) {
        Engine q = LOOK.get(e);
        long[] l = new long[Gen.MAX];
        int own = e.own(), opp = e.opp(), k = e.kings(), n = e.gen.all(own, opp, k, l), d = HUMAN.get(e);
        long best = 0;
        double top = -1e9;
        for (int i = 0; i < n; i++) {
            long m = l[i];
            int cap = (int) m, from = 1 << Gen.from(m), to = 1 << Gen.to(m);
            q.setPosition(Integer.reverse(opp & ~cap), Integer.reverse(own & ~from | to), Integer.reverse(k & ~cap & ~from | (Gen.kingAfter(m) ? to : 0)));
            int sign = -1;
            for (int j = 0; j < 30; j++) { // tek cevap varsa motor puan vermez: oynayıp sonrasına bakılır
                q.go(1 << 30, Math.max(1, d - 1), Long.MAX_VALUE);
                if (q.depth > 0 || q.best == 0) break;
                q.play(q.best);
                sign = -sign;
            }
            double v = sign * q.score + r.nextGaussian() * NOISE.getOrDefault(e, 0);
            if (v > top) { top = v; best = m; }
        }
        return best;
    }

    /** Oyunun sonucu: 1 = açılıştan sonra sırası gelen A tarafı kazandı ... A gözünden -1, 0, 1. */
    static int game(Engine a, Engine b, long[] open, boolean aFirst, long ms, long nodes, Ends ends, long[] stat, long seed) {
        Random rnd = new Random(seed);
        a.clear(); b.clear();
        for (Engine e : new Engine[]{a, b}) {
            e.setPosition(0xFFF, 0xFFF00000, 0);
            for (long m : open) e.play(m);
        }
        for (int ply = 0; ply < 300; ply++) {
            boolean at = (ply % 2 == 0) == aFirst;
            Engine e = at ? a : b;
            if (e.isDraw()) return 0;
            int own = e.own(), opp = e.opp(), k = e.kings();
            if (!FULL && Integer.bitCount(own | opp) <= 4 && own != 0 && opp != 0 && !e.gen.canCapture(own, opp, k)) {
                int v = ends.probe(own, opp, k);
                return v == 0 ? 0 : ((v & 1) == 0) == at ? 1 : -1;
            }
            long m = HUMAN.containsKey(e) ? human(e, rnd) : e.go(ms, DEPTH.getOrDefault(e, 99), LIMIT.getOrDefault(e, nodes));
            if (m == 0) return at ? -1 : 1;
            if (e.depth > 0) { int q = at ? 0 : 3; stat[q] += e.nodes; stat[q + 1] += e.depth; stat[q + 2]++; }
            if (rnd.nextInt(100) < RANDOM.getOrDefault(e, 0)) { long[] l = new long[Gen.MAX]; m = l[rnd.nextInt(e.gen.all(own, opp, k, l))]; }
            int c = Integer.bitCount((int) m);
            if (c > 1) stat[(at ? 6 : 9) + Math.min(c, 4) - 2]++;
            stat[12]++;
            a.play(m); b.play(m);
            if (at && PONDER.containsKey(e)) { // rakip düşünürken arkada: onun gözünden aranır, bellek dolar
                e.contempt = -e.contempt;
                e.keep = -e.keep;
                e.thrift = -e.thrift;
                e.go(1 << 30, 99, PONDER.get(e));
                e.contempt = -e.contempt;
                e.keep = -e.keep;
                e.thrift = -e.thrift;
            }
        }
        return 0;
    }

    static void match(String[] x) throws Exception {
        int rule = Lab.rule(x[1]);
        long until = System.nanoTime() + Long.parseLong(x[2]) * 1000000000L;
        boolean time = x[3].startsWith("t:");
        long lim = Long.parseLong(x[3].substring(2));
        Ends ends = ends(rule);
        long[] total = new long[13];
        int[] wdl = new int[3], pairs = new int[5];
        AtomicInteger seed = new AtomicInteger(Integer.getInteger("tohum", 1000));
        Thread[] ts = new Thread[THREADS];
        for (int t = 0; t < THREADS; t++) {
            Engine a = engine(rule, x[4], ends, Integer.getInteger("tablo", 18)), b = engine(rule, x[5], ends, 18);
            ts[t] = new Thread(() -> {
                while (System.nanoTime() < until) {
                    Random r = new Random(seed.getAndIncrement() * 7919L);
                    long[] open = START ? new long[0] : opening(a.gen, r, 5 + r.nextInt(6)), st = new long[13];
                    long g = r.nextLong();
                    int r1 = game(a, b, open, true, time ? lim : 1 << 30, time ? Long.MAX_VALUE : lim, ends, st, g);
                    int r2 = game(a, b, open, false, time ? lim : 1 << 30, time ? Long.MAX_VALUE : lim, ends, st, g + 1);
                    synchronized (wdl) {
                        wdl[1 - r1]++; wdl[1 - r2]++; pairs[r1 + r2 + 2]++;
                        for (int i = 0; i < 13; i++) total[i] += st[i];
                    }
                }
            });
            ts[t].start();
        }
        for (Thread t : ts) t.join();
        int n = wdl[0] + wdl[1] + wdl[2], np = n / 2;
        double s = (wdl[0] + wdl[1] / 2.0) / n, var = 0;
        for (int i = 0; i < 5; i++) var += pairs[i] * Math.pow(i / 4.0 - s, 2);
        double se = Math.sqrt(var / np / np);
        System.out.printf("%s  %s  -  %s : +%d =%d -%d  %%%.1f  Elo %.0f (%.0f .. %.0f)  derinlik %.1f / %.1f  dugum %d / %d%n", x[1], new File(x[4]).getName(), new File(x[5]).getName(),
            wdl[0], wdl[1], wdl[2], s * 100, elo(s), elo(s - 2 * se), elo(s + 2 * se), (double) total[1] / Math.max(1, total[2]), (double) total[4] / Math.max(1, total[5]), total[0] / Math.max(1, total[2]), total[3] / Math.max(1, total[5]));
        System.out.printf("   oyun başına bir hamlede alınan 2 / 3 / 4+ taş: A %.2f / %.2f / %.2f, B %.2f / %.2f / %.2f; oyun %.0f yarım hamle%n",
            (double) total[6] / n, (double) total[7] / n, (double) total[8] / n, (double) total[9] / n, (double) total[10] / n, (double) total[11] / n, (double) total[12] / n);
    }

    static double elo(double s) { s = Math.min(0.999, Math.max(0.001, s)); return -400 * Math.log10(1 / s - 1); }

    /** Kayıt: own, opp, kings (int), puan (short), sonuç (byte: -1, 0, 1, 2 = bilinmiyor), hamle no (byte). */
    static void data(String[] x) throws Exception {
        int rule = Lab.rule(x[1]);
        long until = System.nanoTime() + Long.parseLong(x[2]) * 1000000000L;
        long nodes = Long.parseLong(x[3]);
        Ends ends = ends(rule);
        long seed0 = x.length > 6 ? Long.parseLong(x[6]) : 1;
        AtomicLong seed = new AtomicLong(seed0 << 32), games = new AtomicLong(), pos = new AtomicLong();
        long[] res = new long[3];
        try (DataOutputStream out = new DataOutputStream(new BufferedOutputStream(new FileOutputStream(x[5]), 1 << 20))) {
            Thread[] ts = new Thread[THREADS];
            for (int t = 0; t < THREADS; t++) {
                Engine e = engine(rule, x[4], ends, 17);
                ts[t] = new Thread(() -> {
                    int[][] rec = new int[400][];
                    while (System.nanoTime() < until) {
                        Random r = new Random(seed.getAndIncrement() * 0x5DEECE66DL + 11);
                        e.clear();
                        e.setPosition(0xFFF, 0xFFF00000, 0);
                        for (long m : opening(e.gen, r, 3 + r.nextInt(8))) e.play(m);
                        int n = 0, result = 0, clean = 0; // result: ilk kaydedilen tarafın gözünden
                        int ply = 0;
                        for (; ply < 300; ply++) {
                            if (e.isDraw() || e.quietPlies() >= 30) break;
                            int own = e.own(), opp = e.opp(), k = e.kings();
                            boolean cap = e.gen.canCapture(own, opp, k);
                            if (Integer.bitCount(own | opp) <= 4 && own != 0 && opp != 0 && !cap) {
                                int v = ends.probe(own, opp, k);
                                result = v == 0 ? 0 : ((v & 1) == 0) == (ply % 2 == 0) ? 1 : -1;
                                break;
                            }
                            long m = e.go(1 << 30, 40, nodes);
                            if (m == 0) { result = ply % 2 == 0 ? -1 : 1; break; }
                            if (!cap && e.depth > 0) rec[n++] = new int[]{own, opp, k, Math.max(-3000, Math.min(3000, e.score)), ply};
                            if (r.nextInt(40) == 0 && ply > 2) { // ara sıra rastgele hamle: tuhaf konumlar da öğrenilsin
                                long[] l = new long[Gen.MAX];
                                m = l[r.nextInt(e.gen.all(own, opp, k, l))];
                                clean = ply + 1;
                            }
                            e.play(m);
                        }
                        synchronized (out) {
                            try {
                                for (int i = 0; i < n; i++) {
                                    int[] q = rec[i];
                                    out.writeInt(q[0]); out.writeInt(q[1]); out.writeInt(q[2]); out.writeShort(q[3]);
                                    out.writeByte(q[4] < clean ? 2 : q[4] % 2 == 0 ? result : -result);
                                    out.writeByte(q[4] / 3);
                                }
                            } catch (IOException ex) { throw new RuntimeException(ex); }
                            res[result + 1]++;
                        }
                        games.incrementAndGet();
                        pos.addAndGet(n);
                    }
                });
                ts[t].start();
            }
            for (Thread t : ts) t.join();
        }
        System.out.printf("%s: %d oyun, %d konum, sonuc -%d =%d +%d%n", x[5], games.get(), pos.get(), res[0], res[1], res[2]);
    }

    static void speed(String[] x) throws Exception {
        int rule = Lab.rule(x[1]);
        Engine e = engine(rule, x[2], ends(rule), 20);
        for (int i = 0; i < 6; i++) {
            e.clear();
            e.setPosition(0xFFF, 0xFFF00000, 0);
            long t = System.nanoTime();
            long m = e.go(1000, 99, Long.MAX_VALUE);
            System.out.printf("derinlik %d, %d dugum, %.2f M/s, %s-%s puan %d%n", e.depth, e.nodes, e.nodes / 1e6 / ((System.nanoTime() - t) / 1e9), Rules.name(Gen.from(m)), Rules.name(Gen.to(m)), e.score);
        }
    }

    public static void main(String[] a) throws Exception {
        switch (a[0]) {
            case "match": match(a); break;
            case "data": data(a); break;
            case "speed": speed(a); break;
        }
    }
}
