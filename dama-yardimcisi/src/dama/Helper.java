package dama;

/** Bütün zincir: ekran karesi -> tahta -> sıra kimde -> en iyi hamle -> ok. Tek iş parçacığından çağrılır. */
public final class Helper {
    public static final int NO_BOARD = 0, WAIT = 1, MOVE = 2, OVER = 3;
    /** Damın düz taştan en az bu kadar farklı görünmesi beklenir. */
    static final double KING_LOOK = 13;

    public interface Output {
        /** Tahtanın yeri bulundu ya da düzeltildi. */
        void board(Reader.Board b);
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
    private boolean settled; // tahta yerine oturdu
    private boolean doubt; // renkler gözden geçirilecek
    private boolean due; // bu konum için henüz ok / bekleme gösterilmedi
    /** Son okunan diliş (deneme için). */
    public byte[] read;
    /** Oyunun üstünde duran düğmemiz (varsa); altındaki kareler okunmaz. */
    public Reader.Mask cover;
    private Arrow arrow, old;
    private long changed, lost = -1, odd = -1, next = Long.MIN_VALUE, measure;
    private int state = -1;
    /** Son hamlenin puanı (100 = bir taş) ve derinliği. */
    public int score, depth;

    /** engines[0]: hepsi 1 kare, engines[1]: Rus daması. */
    public Helper(Engine[] engines, Output out) {
        this.engines = engines;
        this.out = out;
        for (Engine e : engines) e.contempt = 30; // beraberlik yerine oyunu sürdür
    }

    /** Baştan bak: tahtayı ve oyunu yeniden tanı, renkleri gözden geçir (kural kalır). */
    public void again(long now) {
        board = last = null;
        doubt = true;
        tracker.reset();
        show(null, now);
        set(NO_BOARD);
        next = Long.MIN_VALUE;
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
            if (now < next) return;
            long t0 = System.nanoTime();
            board = Reader.find(f);
            next = now + Math.max(700, (System.nanoTime() - t0) / 1000000 * 6); // oyun dışındayken telefon ısınmasın
            if (board == null) { set(NO_BOARD); return; }
            if (last != null && Math.abs(last.x - board.x) + Math.abs(last.y - board.y) < .1f * last.cell && Math.abs(last.cell - board.cell) < .02f * last.cell) board = last;
            last = board;
            lost = odd = -1;
            measure = now + 150;
            settled = false;
            due = true;
            out.board(board);
        }
        if (now - changed > 500) old = null;
        if (Reader.check(f, board) < 2) { // başka ekran ya da üstünde pencere var
            if (lost < 0) lost = now;
            if (now - lost > 400) { board = null; show(null, now); set(NO_BOARD); }
            return;
        }
        lost = -1;
        if (now >= measure && arrow == null && old == null) { // tahta açılırken hareket eder: yerine oturmadan okunmaz
            settled = !Reader.moved(f, board);
            measure = settled ? Long.MAX_VALUE : now + 150;
            if (!settled) out.board(board);
        }
        if (!settled) return;
        if (look == null || doubt) {
            Reader.Look k = learn(f);
            if (k == null) return;
            look = k;
            doubt = false;
        }
        byte[] occ = Reader.read(f, board, look, mask);
        if (sane(occ)) odd = -1;
        else if (odd < 0) odd = now;
        else if (now - odd > 1200) { // renkler uymuyor: başka oyun olabilir, yeniden öğren
            odd = now;
            Reader.Look k = learn(f);
            if (k != null) occ = Reader.read(f, board, look = k, mask);
        }
        if (side(occ) < 0) { // yeni oyunda renkler yer değiştirmiş
            look.swap();
            occ = Reader.read(f, board, look, mask);
        }
        if (arrow == null && old == null && Tracker.same(Rules.start(), occ)) { // oyun başında bütün taşlar düzdür
            look.manMine = Reader.typical(f, board, occ, 1);
            look.manOpp = Reader.typical(f, board, occ, -1);
        }
        final byte[] o = read = occ;
        boolean news = tracker.see(occ, Reader.glow(f, board, look, occ, mask), now, new Tracker.Kings() {
            @Override public boolean isKing(int s) {
                int[] man = Reader.guess(o[s]) == 1 ? look.manMine : look.manOpp;
                return man != null && Reader.oddness(f, board, s, man, mask) > KING_LOOK;
            }
        });
        if (news) due = true;
        if (!due || !news && !tracker.holds(occ, now)) return;
        due = false;
        show(null, now);
        if (tracker.turn() != 1) { set(WAIT); return; }
        long t0 = System.nanoTime();
        Rules.Step best = think();
        if (best == null) { set(OVER); return; }
        show(new Arrow(board, best.path, Math.max(1.5f, .02f * board.cell)), now + (System.nanoTime() - t0) / 1000000);
        set(MOVE);
    }

    /** Taşların renklerini tanır: bilinenler hâlâ uyuyorsa onlar kalır, yoksa bu kareden öğrenir. Akla yatkın diliş çıkmazsa null. */
    private Reader.Look learn(Frame f) {
        Reader.Look k = look;
        byte[] o = k == null ? null : Reader.read(f, board, k, mask);
        if (o == null || !sane(o)) {
            if ((k = Reader.learn(f, board, mask)) == null || !sane(o = Reader.read(f, board, k, mask))) return null;
        }
        int side = side(o); // çok taş varsa alttakiler benim; yoksa oyunun ışıklandırdığı renk; o da yoksa önceki bilgi
        if (side == 0) {
            byte[] r = new byte[32];
            for (int s = 0; s < 32; s++) r[s] = (byte) -Reader.guess(o[s]);
            boolean m = (int) Reader.glow(f, board, k, o, mask) != 0, n = (int) Reader.glow(f, board, k, r, mask) != 0;
            if (m != n) side = m ? 1 : -1;
            else if (look != null && Reader.dist(k.mine, look.mine) + Reader.dist(k.opp, look.opp) > Reader.dist(k.mine, look.opp) + Reader.dist(k.opp, look.mine)) side = -1;
        }
        if (side < 0) {
            k.swap();
            o = Reader.read(f, board, k, mask);
        }
        if (look != null && k != look) {
            k.manMine = look.man(k.mine);
            k.manOpp = look.man(k.opp);
        }
        if (k.manMine == null) k.manMine = Reader.typical(f, board, o, 1);
        if (k.manOpp == null) k.manOpp = Reader.typical(f, board, o, -1);
        return k;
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

    /** Oyunun başlarında: 1 benim taşlarım altta, -1 renkler ters; taş azaldıysa 0 (bilinmez). */
    private static int side(byte[] occ) {
        int m = 0, o = 0, mr = 0, or = 0;
        for (int s = 0; s < 32; s++)
            if (occ[s] == 1) { m++; mr += Rules.row(s); }
            else if (occ[s] == -1) { o++; or += Rules.row(s); }
        return m < 9 || o < 9 ? 0 : mr * o < or * m ? 1 : -1;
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
