package satranc;

import dama.Arrow;
import dama.Frame;
import dama.Helper;
import dama.Reader;
import java.util.Arrays;

/** Satranç için bütün zincir (damadaki Helper'ın karşılığı): ekran karesi -> tahta -> sıra kimde -> en iyi hamle -> ok. Tek iş parçacığından çağrılır. */
public final class Coach {
    private static final int STILL = 180, LOST = 1500; // ms: diliş bu kadar değişmezse hamle bitmiştir; bu kadar tanınmazsa baştan alınır
    final Engine engine;
    private final Helper.Output out;
    public int thinkMillis = 900;
    public long thinkNodes = Long.MAX_VALUE;
    /** Taşların görünüşü; null: daha öğrenilmedi (ilk dizilişi görünce öğrenir). */
    public Eye eye;
    /** eye ekrandan yeni öğrenildi: saklanmalı. */
    public boolean fresh;
    public Reader.Mask cover;
    public boolean idle;

    Reader.Board board;
    private boolean settled, renew;
    private long changed, lost = -1, next = Long.MIN_VALUE, measure, retry;
    private Arrow arrow, old, hint;
    private int state = -1;
    /** Son okunan diliş (deneme için). */
    byte[] last; // önceki karede okunan diliş
    private long since, odd = -1; // ne zamandır değişmedi; ne zamandır bildiğimiz oyuna uymuyor
    private boolean white = true; // altta beyaz var
    /** Takip edilen oyun; null: bilinmiyor. */
    public Pos pos;
    private boolean guess; // sıranın kimde olduğu kesin değil
    private boolean due;
    public int score, depth;

    public Coach(Engine engine, Helper.Output out) {
        this.engine = engine;
        this.out = out;
    }

    /** Sıra altta oturanda mı? */
    public boolean mine() { return pos != null && pos.stm == 0 == white; }

    public void again(long now) {
        out.board(board = null);
        pos = null;
        last = null;
        odd = -1;
        show(null, now);
        set(Helper.NO_BOARD);
        next = Long.MIN_VALUE;
    }

    public void stop() { engine.stop = true; }

    /** İlk hamle de çabuk gelsin diye motoru boşta biraz çalıştırır. */
    public void warmUp(int millis) {
        engine.go(Pos.start(), millis, 60, Long.MAX_VALUE);
        engine.clear();
    }

    public void frame(Frame f, long now) {
        if (board == null) {
            if (now < next) return;
            long t0 = System.nanoTime();
            board = Reader.find(f, true);
            next = now + Math.max(700, (System.nanoTime() - t0) / 1000000 * 6);
            if (board == null) { set(Helper.NO_BOARD); return; }
            lost = -1;
            measure = now + 150;
            settled = false;
            due = renew = true;
            out.board(board);
        }
        if (now - changed > 500) old = null;
        if (Reader.check(f, board) < 1) {
            if (lost < 0) lost = now;
            if (now - lost > 400) { out.board(board = null); show(null, now); set(Helper.NO_BOARD); }
            return;
        }
        lost = -1;
        if (now >= measure && arrow == null && old == null) {
            settled = !Reader.moved(f, board);
            measure = now + (settled ? 1000 : 150);
            if (!settled) out.board(board);
        }
        if (!settled || idle) return;
        if (eye == null) {
            if (now < retry) return;
            retry = now + 300;
            if ((eye = Eye.learn(f, board)) == null) { set(Helper.NO_BOARD); return; }
            fresh = true;
            renew = false;
        }
        byte[] r = eye.read(f, board, mask);
        if (!Arrays.equals(r, last)) { last = r; since = now; return; }
        if (now - since < STILL) return;
        if (odd >= 0 && now - odd > 700 && arrow == null && old == null) r = near(r); // uzun süredir emin değiliz: en yakın tahminlerle
        if (!follow(r)) {
            if (odd < 0) odd = now;
            if (arrow != null) { // hamle oynanmış ama okun altı okunamıyor olabilir: ok çekilir
                hint = arrow;
                show(null, now);
            }
            if (now - odd < LOST) return;
            hint = null;
            if (now < retry) return;
            retry = now + 600;
            Eye e = Eye.learn(f, board); // başka görünüşte bir oyun başlamış olabilir
            if (e != null) { eye = e; fresh = true; last = null; return; }
            if (!restart(r)) { set(Helper.NO_BOARD); return; }
        }
        odd = -1;
        if (arrow == null && old == null) {
            if (eye.photo && renew) { // fotoğraftan öğrenilen görünüş, oyunun kendi ekranından tazelenir
                renew = false;
                Eye e = Eye.learn(f, board);
                if (e != null) { eye = e; fresh = true; }
            }
            for (int s = 0; s < 64 && !guess; s++)
                if (pos.at[s] % 6 >= Pos.Q && pos.at[s] != Pos.NONE && !eye.tinted[screen(s)] && (cover == null || !cover.covers(board.mx(screen(s) & 7), board.my(screen(s) >> 3)))) fresh |= eye.complete(f, board, screen(s), pos.at[s]);
        }
        if (!due && hint != null) show(hint, now); // konum değişmemiş, ok geri gelir
        hint = null;
        if (!due) return;
        due = false;
        show(null, now);
        int[] l = new int[Pos.MAX];
        if (pos.legal(l) == 0) { set(Helper.OVER); return; }
        if (!mine()) { set(Helper.WAIT); return; }
        long t0 = System.nanoTime();
        int m = engine.go(pos, thinkMillis, 60, thinkNodes);
        score = engine.score;
        depth = engine.depth;
        int a = screen(Pos.from(m)), b = screen(Pos.to(m));
        show(new Arrow(board.cell, new float[]{board.mx(a & 7), board.mx(b & 7)}, new float[]{board.my(a >> 3), board.my(b >> 3)}, Math.max(1.5f, .02f * board.cell)), now + (System.nanoTime() - t0) / 1000000);
        set(Helper.MOVE);
    }

    /** Emin olunamayan karelere en yakın tahmin. Yarım bilinen vezir şaha benzeyebilir; şahın yeri belliyse o vezirdir. */
    private byte[] near(byte[] r) {
        byte[] n = eye.near.clone();
        for (int s = 0; s < 64; s++)
            for (int t = 0; t < 64 && r[s] == Eye.UNSURE && n[s] >= 0 && n[s] % 6 == Pos.K; t++) if (r[t] == n[s]) n[s] -= Pos.K - Pos.Q;
        return n;
    }

    /** Tahtanın karesi ekranda kaçıncı; tersi de aynı işlemdir. */
    int screen(int s) { return white ? s ^ 56 : s ^ 7; }

    /** Ekrandaki diliş bu konum mu? Okunamayan birkaç kare sorun değil. */
    private boolean same(byte[] r, byte[] at) { return same(r, at, at); }

    /** was: hamleden önceki konum; değişen kareler okunmuş olmalı (null: gerekmez). */
    private boolean same(byte[] r, byte[] at, byte[] was) {
        int u = 0;
        for (int s = 0; s < 64; s++) {
            byte b = r[screen(s)];
            if (b == Eye.UNSURE ? was != null && at[s] != was[s] || ++u > 8 : b != at[s]) return false;
        }
        return true;
    }

    /** Diliş bildiğimiz konumsa ya da ondan bir iki hamleyle çıkıyorsa true. Yeni oyun da tanınır. */
    private boolean follow(byte[] r) {
        Pos s = Pos.start();
        for (int k = 0; k < 2; k++) {
            white = !white;
            if ((pos == null || !Arrays.equals(pos.at, s.at)) && same(r, s.at)) {
                engine.clear();
                set(s, false);
                return true;
            }
            if (pos != null && same(r, pos.at)) { // ikinci turda: eski yön; ilk turda uyduysa tahta çevrilmiş
                if (k == 0 && symmetric()) continue;
                due |= k == 0;
                return true;
            }
        }
        if (pos == null) return false;
        if (step(r, pos)) return true;
        if (!guess) return false;
        Pos o = Pos.of(pos.at, 1 - pos.stm); // sıra öbür taraftaymış
        if (!step(r, o)) return false;
        pos = o;
        return true;
    }

    /** İki yönden de aynı görünen diliş (baştaki gibi) tahta çevrilmiş sanılmasın. */
    private boolean symmetric() {
        for (int s = 0; s < 64; s++) if (pos.at[s] != pos.at[s ^ 63]) return false;
        return true;
    }

    /** Tek bir hamle (ya da iki hamle) ekrandakini açıklıyorsa oynar. Okunamayan kareler yüzünden başka bir açıklama da olabiliyorsa beklenir. */
    private boolean step(byte[] r, Pos p) {
        int[] l = new int[Pos.MAX], q = new int[Pos.MAX];
        int n = p.legal(l), a = 0, b = 0, found = 0;
        byte[] was = p.at.clone();
        long end = 0;
        boolean clear = false;
        for (int i = 0; i < n; i++) {
            p.play(l[i]);
            if (same(r, p.at, null)) { found++; a = l[i]; clear = same(r, p.at, was); }
            p.undo();
        }
        boolean one = found > 0;
        for (int i = 0; i < n && !one; i++) { // arada bir hamle kaçmış: rakip çok çabuk oynadı
            if (r[screen(Pos.from(l[i]))] == p.at[Pos.from(l[i])]) continue;
            p.play(l[i]);
            int k = p.legal(q);
            for (int j = 0; j < k; j++) {
                p.play(q[j]);
                if (same(r, p.at, null) && (found == 0 || p.key != end)) { found++; a = l[i]; b = q[j]; end = p.key; clear = same(r, p.at, was); }
                p.undo();
            }
            p.undo();
        }
        if (found != 1 || !clear) return false;
        p.play(a);
        if (!one) p.play(b);
        guess = false;
        due = true;
        return true;
    }

    private void set(Pos p, boolean g) {
        pos = p;
        guess = g;
        due = true;
    }

    /** Oyunun ortasından başlar: dizilişe ve boyalı karelere bakıp sırayı anlar; anlaşılmazsa sıra bende sayılır. */
    private boolean restart(byte[] r) {
        int[] many = new int[2], rows = new int[2];
        int kings = 0;
        for (int s = 0; s < 64; s++) {
            if (r[s] == Eye.UNSURE || r[s] % 6 == Pos.P && r[s] != Pos.NONE && (s < 8 || s >= 56)) return false;
            if (r[s] == Pos.NONE) continue;
            many[r[s] / 6]++;
            rows[r[s] / 6] += s >> 3;
            if (r[s] % 6 == Pos.K) kings += r[s] == Pos.K ? 1 : 100;
        }
        if (kings != 101 || many[0] > 16 || many[1] > 16) return false;
        if (pos == null) white = rows[0] * many[1] >= rows[1] * many[0]; // bildiğimiz oyundan sonra yön aynı kalır
        byte[] at = new byte[64];
        for (int s = 0; s < 64; s++) at[s] = r[screen(s)];
        int me = white ? 0 : 1, turn = turn(at);
        Pos p = Pos.of(at, turn < 0 ? me : turn);
        p.pass();
        boolean bad = p.check(); // sırası gelen şahı alabiliyor: olamaz
        p.unpass();
        if (bad) p = Pos.of(at, 1 - p.stm);
        set(p, turn < 0 && !bad);
        return true;
    }

    /** Boyalı iki kare son hamleyi gösteriyorsa sıra kimde; belli değilse -1. */
    private int turn(byte[] at) {
        int found = -1;
        int[] l = new int[Pos.MAX];
        for (int a = 0; a < 64; a++)
            for (int b = 0; b < 64; b++) {
                if (at[a] != Pos.NONE || at[b] == Pos.NONE || !eye.tinted[screen(a)] || !eye.tinted[screen(b)]) continue;
                byte[] o = at.clone();
                o[a] = at[b];
                o[b] = Pos.NONE;
                int c = at[b] / 6;
                boolean can = false;
                for (int k = 0; k < 2 && !can; k++) { // sessiz hamle ya da alma
                    if (k == 1) o[b] = (byte) (at[b] < 6 ? 6 + Pos.N : Pos.N);
                    Pos p = Pos.of(o, c);
                    int n = p.pseudo(l, true);
                    for (int i = 0; i < n; i++) can |= Pos.from(l[i]) == a && Pos.to(l[i]) == b;
                }
                if (!can) continue;
                if (found == c) return -1;
                found = found < 0 ? 1 - c : found;
            }
        return found;
    }

    private void show(Arrow a, long now) {
        if (a == null && arrow == null) return;
        if (arrow != null) old = arrow;
        arrow = a;
        changed = now;
        out.arrow(a);
    }

    public Arrow arrow() { return arrow; }
    public int state() { return state; }

    private void set(int s) { if (s != state) out.state(state = s); }

    private final Reader.Mask mask = new Reader.Mask() {
        @Override public boolean covers(float x, float y) {
            return arrow != null && arrow.covers(x, y) || old != null && old.covers(x, y) || cover != null && cover.covers(x, y);
        }
    };
}
