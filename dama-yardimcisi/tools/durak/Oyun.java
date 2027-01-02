package durak;

import dama.*;
import java.util.*;

/** Ekran okumasını taklit ederek bütün oyunlar: takip, kart sayma ve işaret doğru mu? java durak.Oyun <durak.bin> <oyun> <ilk> [iz] */
public class Oyun {
    final Random r;
    final Seat seat;
    final boolean trace;
    long now = 1000;
    int[] low = new int[6], top = new int[6];
    long hand;
    int deck, button, trumpCard;
    boolean trumpGone;
    static int asks, worst, lateAsks;
    static long total;

    Oyun(Look l, long seed, boolean trace) {
        r = new Random(seed);
        this.trace = trace;
        l.left = 0;
        l.right = 1820;
        l.height = 922;
        seat = new Seat(l, new Helper.Output() {
            @Override public void board(Reader.Board b) { }
            @Override public void arrow(Arrow a) { }
            @Override public void state(int s) { }
        }, x -> { });
        seat.rounds = 60;
        Arrays.fill(low, -1);
        Arrays.fill(top, -1);
    }

    /** Ekranda şimdi görünen; noise: 1 uçan kart, 2 yanlış okunan yuva. */
    Look.View look(boolean wobble, int fly, boolean wrong) {
        Look.View v = new Look.View();
        v.ok = true;
        int n = Long.bitCount(hand), i = 0;
        v.hand = new int[n];
        v.at = new float[n];
        for (long m = hand; m != 0; m &= m - 1, i++) { v.hand[i] = Long.numberOfTrailingZeros(m); v.at[i] = 25.5f + i * (n < 2 ? 0 : Math.min(241, 1570f / (n - 1))); }
        v.steady = !wobble;
        for (i = 0; i < 6; i++) if (low[i] >= 0) v.slot[i] = top[i] < 0 ? new int[]{low[i]} : new int[]{low[i], top[i]};
        if (fly >= 0 && v.slot[fly] == null) v.slot[fly] = new int[0];
        if (wrong) { // bir yuva yanlış ya da hiç okunamaz
            i = r.nextInt(6);
            if (v.slot[i] != null) v.slot[i] = r.nextInt(3) == 0 ? new int[0] : r.nextBoolean() && v.slot[i].length > 1 ? new int[]{v.slot[i][1]} : new int[]{r.nextInt(36)};
        }
        v.deck = deck;
        v.trump = trumpCard / 9;
        if (deck > 0) v.trumpCard = trumpCard;
        v.button = button;
        return v;
    }

    void feed(Look.View v) {
        String a = seat.game.toString();
        seat.view(v, now);
        if (trace && !a.equals(seat.game.toString())) System.out.println("    " + now + " " + Video.text(v) + "\n      = " + seat.game);
    }

    void still(int ms) { for (long end = now + ms; now < end; now += 70 + r.nextInt(60)) feed(look(false, -1, r.nextInt(25) == 0)); }
    void moving(int ms, int fly) { for (long end = now + ms; now < end; now += 70 + r.nextInt(60)) feed(look(r.nextBoolean(), r.nextInt(3) > 0 ? fly : r.nextInt(6), false)); }

    /** Benden hamle bekleniyor: işaret çıkana dek bekler. */
    int ask(World w, boolean passOnly) throws Exception {
        long t = now;
        while (seat.move < 0) {
            still(100);
            if (now - t > 6000) throw new Exception("işaret yok: " + seat.game + " düğme " + seat.game.button);
        }
        int m = seat.move;
        asks++;
        total += now - t;
        worst = (int) Math.max(worst, now - t);
        if (trace) System.out.println("  " + seat.game + " -> " + (m == Brain.PASS ? "düğme" : Cards.name(m)));
        if (passOnly && seat.game.late && seat.game.deck == 0) return Brain.PASS; // ortadan izleyince botun kart sayısı bilinmez, kart eklenebilir sanılabilir
        if (passOnly ? m != Brain.PASS : m == Brain.PASS ? !w.pass() : (w.moves() >> m & 1) == 0) throw new Exception("geçersiz " + Cards.name(m) + ": " + seat.game);
        return m;
    }

    static long known, gone;

    void check(World w) throws Exception { // saydıklarımız doğru mu
        Game g = seat.game;
        if (g.late) return;
        if (g.gone != gone || (g.bot & ~w.hand[1]) != 0 || (known & w.hand[1] & ~g.bot) != 0 || g.botCount() != Long.bitCount(w.hand[1]))
            throw new Exception("sayım yanlış: " + g + "\n   gerçek bot " + Cards.names(w.hand[1]) + " çıkan " + Cards.names(gone));
    }

    /** Oyunu baştan oynar; start: kaçıncı hamleden sonra izlenmeye başlanır. */
    void game(int start) throws Exception {
        World w = new World();
        List<Integer> d = new ArrayList<>();
        for (int i = 0; i < 36; i++) d.add(i);
        Collections.shuffle(d, r);
        for (int i = 0; i < 36; i++) w.deck[i] = d.get(i);
        w.left = 36;
        trumpCard = w.deck[0];
        w.trump = trumpCard / 9;
        w.att = r.nextInt(2);
        w.limit = 6;
        known = gone = 0;
        button = Look.NONE;
        Arrays.fill(low, -1);
        Arrays.fill(top, -1);
        hand = 0;
        deck = -1;
        for (int i = 0; i < 6; i++) for (int p = 0; p < 2; p++) { w.hand[p] |= 1L << w.deck[--w.left]; hand = w.hand[0]; if (start == 0) moving(150, -1); }
        deck = 24;
        World.Dice dice = new World.Dice(r.nextLong());
        int style = r.nextInt(4);
        for (int ply = 0; w.over < 0; ply++) {
            if (ply < start) { // izlenmeyen bölüm
                long tab = w.table;
                int m = w.turn() == 0 ? w.quick(dice) : Mac.weak(w, r);
                w.play(m);
                if (w.table == 0) { tab |= m < 36 ? 1L << m : 0; known = (known | tab) & w.hand[1]; if ((tab & (w.hand[0] | w.hand[1])) == 0) gone |= tab; }
                if (w.over >= 0) return;
                if (ply == start - 1 && w.table != 0) start++; // el başında başla
                hand = w.hand[0];
                deck = w.left;
                continue;
            }
            int p = w.turn(), m, was = w.phase, att = w.att;
            long hadTable = w.table, hadHand = w.hand[0];
            button = p == 0 ? was == World.DEFEND ? Look.TAKE : was == World.ADD ? Look.GIVE : w.table == 0 ? Look.NONE : Look.DONE : was == World.DEFEND && w.played > 1 && r.nextBoolean() ? Look.DONE : Look.NONE;
            if (p == 0) {
                m = ask(w, false);
                if (w.table == 0) { still(400); m = ask(w, false); check(w); } // kart çekilirken çıkan işaret yenilenir
                if (r.nextInt(6) == 0) { long q = w.moves(); int n = Long.bitCount(q) + (w.pass() ? 1 : 0), k = r.nextInt(n); m = k == Long.bitCount(q) ? World.PASS : pick(q, k); } // işarete uymadım
                still(200 + r.nextInt(900));
            } else {
                still(300 + r.nextInt(900));
                if (seat.move >= 0) throw new Exception("sıra rakipteyken işaret: " + Cards.name(seat.move) + " " + seat.game);
                m = style == 0 ? Mac.weak(w, r) : style == 1 ? Mac.plain(w) : style == 2 ? w.quick(dice) : Mac.fierce(w);
            }
            w.play(m);
            if (m < 36) { // kart masaya uçar
                int s = 0;
                if (p == 0) { hand &= ~(1L << m); }
                if (was == World.DEFEND) while (low[s] < 0 || top[s] >= 0) s++; // kapatılan yuva
                else { int[] order = att == 1 ? new int[]{0, 1, 2, 3, 4, 5} : new int[]{4, 5, 2, 3, 0, 1}; int k = 0; while (low[order[k]] >= 0) k++; s = order[k]; }
                moving(250, s);
                if (was == World.DEFEND) top[s] = m; else low[s] = m;
            }
            if (w.table != 0) continue;
            // el bitti: önce son masa görünür, ben saldırıyorsam düğmeye basmam gerekir
            long tab = hadTable | (m < 36 ? 1L << m : 0);
            boolean took = (tab & (w.hand[0] | w.hand[1])) != 0;
            if (att == 0 && !(p == 0 && m == World.PASS)) {
                button = took ? Look.GIVE : Look.DONE;
                World f = new World();
                ask(f, true);
            }
            if (att == 1 && m < 36) still(r.nextInt(700)); // kapanmış masa biraz durur, bazen görülmez
            if (p == 0 && m == World.PASS || att == 0) { button = Look.OTHER; still(100); }
            if (button == Look.OTHER || r.nextBoolean()) button = Look.NONE; else still(200);
            if (r.nextInt(3) == 0) { int s = r.nextInt(6), a = low[s], b = top[s]; low[s] = top[s] = -1; moving(80, r.nextInt(6)); low[s] = a; top[s] = b; } // kartlar parça parça gider
            Arrays.fill(low, -1);
            Arrays.fill(top, -1);
            button = Look.NONE;
            still(300 + r.nextInt(500));
            long base = took && att == 1 ? hand | tab : hand;
            if (base != hand) { moving(200, 5); hand = base; if (r.nextBoolean()) still(200); }
            if (w.left != deck) { // desteden çekme
                deck = -1;
                moving(80, 1);
                deck = w.left;
                moving(500, 1);
                if (r.nextBoolean()) still(250);
            }
            if (hand != w.hand[0]) { moving(200, 5); hand = w.hand[0]; }
            known = (known | tab) & w.hand[1];
            if (!took) gone |= tab;
            if (w.over >= 0) { still(500); return; }
        }
    }

    static int pick(long m, int k) { for (; k > 0; k--) m &= m - 1; return Long.numberOfTrailingZeros(m); }

    public static void main(String[] x) throws Exception {
        byte[] bin = java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(x[0]));
        int n = Integer.parseInt(x[1]), first = Integer.parseInt(x[2]), bad = 0;
        for (int i = first; i < first + n; i++) {
            Oyun o = new Oyun(Look.read(new java.io.ByteArrayInputStream(bin)), i, x.length > 3);
            try {
                for (int g = 0; g < 3; g++) o.game(g == 0 && i % 4 == 0 ? 3 + i % 20 : 0); // art arda üç oyun, biri ortadan
            } catch (Exception e) {
                bad++;
                if (bad <= 4) System.out.println(i + ": " + e.getMessage());
            }
        }
        System.out.println(n + " x 3 oyun, " + asks + " karar, hata " + bad + ", işaret ortalama " + total / Math.max(1, asks) + " ms, en geç " + worst + " ms sonra");
    }
}
