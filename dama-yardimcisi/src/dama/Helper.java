package dama;

/** Bütün zincir: ekran karesi -> tahta -> sıra kimde -> en iyi hamle -> ok. Tek iş parçacığından çağrılır. */
public final class Helper {
    public static final int NO_BOARD = 0, WAIT = 1, MOVE = 2, OVER = 3;
    /** Damın düz taştan en az bu kadar farklı görünmesi beklenir. */
    static final double KING_LOOK = 13;

    public interface Output {
        /** Hamle oku; null: gizle. Koordinatlar verilen karelerin ölçeğindedir. */
        void arrow(Arrow a);
        void state(int s);
    }

    private final Engine[] engines;
    private final Output out;
    public final Tracker tracker = new Tracker();
    public int thinkMillis = 600;
    public long thinkNodes = Long.MAX_VALUE;

    public Reader.Look look;
    private Reader.Board board, last;
    /** Son okunan diliş (deneme için). */
    public byte[] read;
    /** Oyunun üstünde duran düğmemiz (varsa); altındaki kareler okunmaz. */
    public Reader.Mask cover;
    private Arrow arrow, old;
    private long changed, lost = -1, tried = Long.MIN_VALUE / 2, measure;
    private int state = -1;
    /** Son hamlenin puanı (100 = bir taş) ve derinliği. */
    public int score, depth;

    /** engines[0]: hepsi 1 kare, engines[1]: Rus daması. */
    public Helper(Engine[] engines, Output out) {
        this.engines = engines;
        this.out = out;
        for (Engine e : engines) e.contempt = 30; // beraberlik yerine oyunu sürdür
    }

    /** Baştan bak: tahtayı ve oyunu unut (renkler ve kural kalır). */
    public void again() {
        board = last = null;
        tracker.reset();
        show(null, 0);
        set(NO_BOARD);
        tried = Long.MIN_VALUE / 2;
    }

    /** İlk hamle de çabuk gelsin diye motoru boşta biraz çalıştırır. */
    public void warmUp(int millis) {
        Engine e = engines[tracker.rus ? 1 : 0];
        e.setPosition(0xFFF, 0xFFF00000, 0);
        e.go(millis, 60, Long.MAX_VALUE);
        e.clear();
    }

    /** Süren düşünmeyi keser (program kapanırken). */
    public void stop() {
        for (Engine e : engines) e.stop = true;
    }

    public void frame(final Frame f, long now) {
        if (board == null) {
            if (now - tried < 700) return;
            tried = now;
            board = Reader.find(f);
            if (board == null) { set(NO_BOARD); return; }
            if (last != null && Math.abs(last.x - board.x) + Math.abs(last.y - board.y) < .1f * last.cell && Math.abs(last.cell - board.cell) < .02f * last.cell) board = last;
            last = board;
            lost = -1;
            measure = now + 400;
        }
        if (now - changed > 500) old = null;
        if (Reader.check(f, board) < 2) { // başka ekran ya da üstünde pencere var
            if (lost < 0) lost = now;
            if (now - lost > 400) { board = null; show(null, now); set(NO_BOARD); }
            return;
        }
        lost = -1;
        if (now >= measure && arrow == null && old == null) measure = Reader.moved(f, board) ? now + 400 : Long.MAX_VALUE;
        Reader.Look first = null;
        if (look == null) {
            first = look = Reader.learn(f, board, mask);
            if (look == null) { board = null; return; }
        }
        byte[] occ = Reader.read(f, board, look, mask);
        if (!sane(occ)) { // renkler uymuyor: başka oyun olabilir, yeniden öğren
            Reader.Look k = Reader.learn(f, board, mask);
            if (k != null) {
                byte[] o = Reader.read(f, board, k, mask);
                if (sane(o)) { look = first = k; occ = o; }
            }
        }
        int start = start(occ);
        if (start == -1) { // yeni oyunda renkler yer değiştirmiş
            int c = look.mine; look.mine = look.opp; look.opp = c;
            occ = Reader.read(f, board, look, mask);
        }
        if (start != 0 || first != null) {
            if (arrow == null && old == null || first != null) {
                look.manMine = Reader.typical(f, board, occ, 1);
                look.manOpp = Reader.typical(f, board, occ, -1);
            }
        }
        final byte[] o = read = occ;
        boolean news = tracker.see(occ, Reader.glow(f, board, look, occ, mask), now, new Tracker.Kings() {
            @Override public boolean isKing(int s) {
                int[] man = o[s] == 1 ? look.manMine : look.manOpp;
                return man != null && Reader.oddness(f, board, s, man, mask) > KING_LOOK;
            }
        });
        if (!news) return;
        show(null, now);
        if (tracker.turn() != 1) { set(WAIT); return; }
        long t0 = System.nanoTime();
        Rules.Step best = think();
        if (best == null) { set(OVER); return; }
        show(new Arrow(board, best.path, Math.max(1.5f, .02f * board.cell)), now + (System.nanoTime() - t0) / 1000000);
        set(MOVE);
    }

    /** Şimdiki konumda en iyi hamle; hamle yoksa null. */
    Rules.Step think() {
        Engine e = engines[tracker.rus ? 1 : 0];
        tracker.setup(e);
        long m = e.go(thinkMillis, 60, thinkNodes);
        score = e.score;
        depth = e.depth;
        for (Rules.Step s : Rules.legal(tracker.board().clone(), tracker.rus))
            if (s.from() == Gen.from(m) && s.to() == Gen.to(m) && s.captured == Gen.captured(m)) return s;
        return null;
    }

    private static boolean sane(byte[] occ) {
        int m = 0, o = 0, u = 0;
        for (byte b : occ) if (Reader.unsure(b)) u++; else if (b == 1) m++; else if (b == -1) o++;
        return m <= 12 && o <= 12 && u <= 3 && m + o > 0;
    }

    /** 1: oyun başı, -1: oyun başı ama renkler ters, 0: değil. */
    private static int start(byte[] occ) {
        int k = occ[0];
        if (k != 1 && k != -1) return 0;
        for (int s = 0; s < 32; s++) if (occ[s] != (s < 12 ? k : s < 20 ? 0 : -k)) return 0;
        return k;
    }

    private void show(Arrow a, long now) {
        if (a == null && arrow == null) return;
        if (arrow != null) old = arrow;
        arrow = a;
        changed = now;
        out.arrow(a);
    }

    private void set(int s) {
        if (s != state) out.state(state = s);
    }

    /** Ekrandaki okumuz, yeni gizlediğimiz ok ve düğmemiz okumayı şaşırtmasın. */
    private final Reader.Mask mask = new Reader.Mask() {
        @Override public boolean covers(float x, float y) {
            return arrow != null && arrow.covers(x, y) || old != null && old.covers(x, y) || cover != null && cover.covers(x, y);
        }
    };
}
