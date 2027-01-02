package dama;

/** Bütün zincir: ekran karesi -> tahta -> sıra kimde -> en iyi hamle -> ok. Tek iş parçacığından çağrılır. */
public class Helper {
    public static final int NO_BOARD = 0, WAIT = 1, MOVE = 2, OVER = 3;

    public interface Output {
        /** Tahtanın yeri bulundu ya da düzeltildi; null: tahta artık ekranda yok. */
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
    /** Rakip düşünürken arkada en çok bu kadar bakılır (telefon ısınmasın). */
    private static final int PONDER = 6000;
    private Mates[] mates = {}; // kural başına; boşsa her şey tek iş parçacığında

    public Reader.Look look;
    private Reader.Board board;
    private boolean settled; // tahta yerine oturdu
    private boolean doubt; // renkler gözden geçirilecek
    private boolean sure; // hangi rengin benim olduğu kesin
    private boolean certain; // renkler dolu tahtadan ya da taşların gidişinden belli oldu: baştan bakınca değişmez (az taş kalınca ışıklar yanıltabilir)
    private int votes; // üst üste kaç kare bu renklere (+) ya da tersine (-) işaret etti
    private boolean due; // bu konum için henüz ok / bekleme gösterilmedi
    /** Son okunan diliş (deneme için). */
    public byte[] read;
    /** Oyunun üstünde duran düğmemiz (varsa); altındaki kareler okunmaz. */
    public Reader.Mask cover;
    /** Gizliyken: yalnız tahtanın ekranda olup olmadığına bakılır, taşlar okunmaz, hesap yapılmaz. */
    public boolean idle;
    private int mode;
    private Arrow arrow, old;
    private long changed, lost = -1, odd = -1, next = Long.MIN_VALUE, measure, retry;
    private int state = -1;
    private long move; // son gösterilen hamle
    /** Son hamlenin puanı (100 = bir taş) ve derinliği. */
    public int score, depth;

    /** engines: kural başına bir motor (Gen.US, RUS, BACK). */
    public Helper(Engine[] engines, Output out) {
        this.engines = engines;
        this.out = out;
    }

    /** Düşünürken n iş parçacığı daha yardım etsin; biri de rakip oynayana dek arkada düşünsün. */
    public void mates(int n) {
        mates = new Mates[n > 0 ? engines.length : 0];
        for (int i = 0; i < mates.length; i++) mates[i] = new Mates(engines[i], n);
    }

    /** Arkadaki hesabı durdurur. */
    public void rest() {
        for (Mates m : mates) m.stop();
    }

    /** Asıl motorun durduğu konumda sıra rakipte: arkada onun yerine düşünür. Cevabı gelince bellek dolu olur, aynı sürede daha derine bakılır. */
    private void ponder() {
        int r = tracker.rule;
        if (mates.length == 0 || mates[r].on()) return;
        rest();
        mates[r].start(false, PONDER);
    }

    public int state() { return state; }

    /** Ekranda duran ok; yoksa null. */
    public Arrow arrow() { return arrow; }

    /** Oyun modu (Style). Sıra bendeyse ok yeni moda göre yeniden hesaplanır. */
    public void mode(int m) {
        mode = m;
        due = true;
    }

    /** Baştan bak: tahtayı ve oyunu yeniden tanı, renkleri gözden geçir (kural kalır). */
    public void again(long now) {
        out.board(board = null);
        doubt = true;
        sure = certain;
        votes = 0;
        tracker.reset();
        show(null, now);
        set(NO_BOARD);
        next = Long.MIN_VALUE;
    }

    /** İlk hamle de çabuk gelsin diye motoru boşta biraz çalıştırır. */
    public void warmUp(int millis) {
        Engine e = engines[tracker.rule];
        e.setPosition(0xFFF, 0xFFF00000, 0);
        e.go(millis, 60, Long.MAX_VALUE);
        e.clear();
    }

    long nanos() { return System.nanoTime(); }

    /** Süren düşünmeyi keser (program kapanırken). */
    public void stop() {
        for (Engine e : engines) e.stop = true;
    }

    public void frame(final Frame f, long now) {
        if (board == null) {
            if (now < next) return;
            long t0 = nanos();
            board = Reader.find(f);
            next = now + Math.max(700, (nanos() - t0) / 1000000 * 6); // oyun dışındayken telefon ısınmasın
            if (board == null) { set(NO_BOARD); return; }
            lost = odd = -1;
            measure = now + 150;
            settled = false;
            due = true;
            out.board(board);
        }
        if (now - changed > 500) old = null;
        if (Reader.check(f, board) < 2) { // başka ekran ya da üstünde pencere var
            if (lost < 0) lost = now;
            if (now - lost > 400) { out.board(board = null); show(null, now); set(NO_BOARD); }
            return;
        }
        lost = -1;
        if (now >= measure && arrow == null && old == null) { // tahta açılırken hareket eder: yerine oturmadan okunmaz
            settled = !Reader.moved(f, board);
            measure = settled ? now : now + 150;
            if (!settled) out.board(board);
        }
        if (!settled || idle) return;
        if (look == null || doubt) {
            Reader.Look k = learn(f);
            if (k == null) return;
            if (k != look) sure = certain = false;
            look = k;
            doubt = false;
        }
        byte[] occ = Reader.read(f, board, look, mask);
        int side = side(occ, 9);
        if (side != 0) certain = true;
        boolean middle = side == 0 && !sure; // oyunun ortasında başladık
        if (middle) side = colors(f, occ);
        if (side != 0) sure = true;
        if (side < 0) { // renkler ters: yeni oyunda yer değiştirmiş ya da ortadan başlarken yanlış sanılmış
            look.swap();
            occ = Reader.read(f, board, look, mask);
            if (middle) {
                tracker.reset();
                show(null, now);
            }
        }
        read = occ;
        boolean news = tracker.see(occ, Reader.glow(f, board, look, occ, mask), now, new Tracker.Kings() {
            @Override public boolean isKing(int s) { return Reader.crown(f, board, s, mask); }
        });
        if (news && tracker.stepped()) certain = true;
        if (news || sane(occ) || tracker.holds(occ, now)) odd = -1;
        else if (odd < 0) odd = now;
        else if (now - odd > 1200 && now >= retry) { // renkler uymuyor: başka oyun olabilir, yeniden öğren
            retry = now + 1200;
            Reader.Look k = learn(f);
            byte[] r = k == null ? null : Reader.read(f, board, k, mask);
            boolean lose = r != null && tracker.ready() && !Tracker.same(tracker.board(), r) && !Tracker.same(Rules.start(), r);
            if (lose && now - odd > 4000) tracker.reset(); // uzun süredir bildiğimiz oyun değil
            if (r != null && !(lose && tracker.ready())) {
                if (k != look) certain = false;
                look = k;
            }
        }
        if (news) due = true;
        if (!due || !news && !tracker.holds(occ, now)) return;
        due = false;
        show(null, now);
        if (tracker.turn() != 1) {
            set(WAIT);
            tracker.setup(engines[tracker.rule]);
            Style.setup(engines[tracker.rule], mode);
            ponder();
            return;
        }
        long t0 = nanos();
        Rules.Step best = think();
        if (best == null) { set(OVER); return; }
        show(new Arrow(board, best.path, Math.max(1.5f, .02f * board.cell)), now + (nanos() - t0) / 1000000);
        set(MOVE);
        engines[tracker.rule].play(move);
        ponder();
    }

    /** Taşların renklerini tanır: önce şimdikiler, sonra bildiğimiz oyununkiler, sonra bu kareden öğrenilenler. Akla yatkın diliş çıkmazsa null. */
    private Reader.Look learn(Frame f) {
        Reader.Look k = null;
        byte[] o = null;
        for (int i = 0; i < 3 && o == null; i++) {
            k = i == 0 ? look : i == 1 ? Reader.known(f, board) : Reader.learn(f, board, mask);
            if (k != null && !sane(o = Reader.read(f, board, k, mask))) o = null;
        }
        if (o == null) return null;
        int side = side(o, 9); // çok taş varsa alttakiler benim; yoksa önceki bilgi; o da yoksa yine alttakiler (ışıklar sonra düzeltir)
        if (side == 0 && look == null) side = side(o, 1);
        else if (side == 0 && Reader.dist(k.mine, look.mine) + Reader.dist(k.opp, look.opp) > Reader.dist(k.mine, look.opp) + Reader.dist(k.opp, look.mine)) side = -1;
        if (side < 0) k.swap();
        return k;
    }

    /** Oyunun ortasında hangi renk benim? 1: şimdiki doğru, -1: ters, 0: daha belli değil. Hareket eden taş bir iki kare yanıltabilir: dört kare üst üste aynı çıkmalı. */
    private int colors(Frame f, byte[] occ) {
        int v = home(f, occ);
        if (v == 0) {
            if (lit(f, occ)) v = 1;
            look.swap();
            if (lit(f, Reader.read(f, board, look, mask))) v--; // ikisi de olabiliyorsa belli değil
            look.swap();
        }
        votes = votes * v > 0 ? votes + v : v;
        return Math.abs(votes) < 4 ? 0 : v;
    }

    /** Taçsız taş karşı kenarda duramaz (dam olurdu): en alttaki düz taş benimdir, en üstteki rakibin. 1: böyle, -1: renkler ters, 0: bilinmez. */
    private int home(Frame f, byte[] occ) {
        int n = 0;
        for (int s = 0; s < 32; s++)
            if (Math.abs(occ[s]) == 1 && Rules.row(s) % 7 == 0 && !Reader.crown(f, board, s, mask)) n += Rules.row(s) == 0 ? occ[s] : -occ[s];
        return Integer.signum(n);
    }

    /** Oyunun ışıklandırdığı taşlar, benim sandığım taşlardan oynayabilenlerle aynı mı? */
    private boolean lit(Frame f, byte[] occ) {
        long g = Reader.glow(f, board, look, occ, mask);
        if ((int) g == 0) return false;
        byte[] b = new byte[32];
        for (int s = 0; s < 32; s++) {
            b[s] = Reader.guess(occ[s]);
            if (Rules.row(s) == (b[s] > 0 ? 7 : 0) || Reader.crown(f, board, s, mask)) b[s] *= 2;
        }
        int seen = ~(int) (g >>> 32);
        for (int r = 0; r < 3; r++) if ((Tracker.movers(b, r) & seen) == (int) g) return true;
        return false;
    }

    /** Şimdiki konumda en iyi hamle; hamle yoksa null. */
    Rules.Step think() {
        int r = tracker.rule;
        Engine e = engines[r];
        rest();
        tracker.setup(e);
        Style.setup(e, mode);
        long time = mode == Style.WIN ? thinkMillis : thinkMillis * 3 / 4; // kalanı modun seçimine
        if (mates.length > 0) mates[r].start(true, time);
        e.go(time, 60, thinkNodes);
        Engine d = mates.length > 0 ? mates[r].stop() : e;
        score = d.score;
        depth = d.depth;
        long m = move = Style.pick(e, mode, d.best, score, depth, thinkMillis - time, thinkNodes);
        for (Rules.Step s : Rules.legal(tracker.board().clone(), tracker.rule))
            if (s.from() == Gen.from(m) && s.to() == Gen.to(m) && s.captured == Gen.captured(m)) return s;
        return null;
    }

    private static boolean sane(byte[] occ) {
        int m = 0, o = 0, u = 0;
        for (byte b : occ) if (Reader.hidden(b)) continue; else if (Reader.unsure(b)) u++; else if (b == 1) m++; else if (b == -1) o++;
        return m <= 12 && o <= 12 && u <= 3 && m + o > 0;
    }

    /** 1: benim sanılan taşlar altta, -1: üstte (renkler ters). Bir rengin least taneden az taşı kaldıysa 0 (bilinmez). */
    private static int side(byte[] occ, int least) {
        int m = 0, o = 0, mr = 0, or = 0;
        for (int s = 0; s < 32; s++)
            if (occ[s] == 1) { m++; mr += Rules.row(s); }
            else if (occ[s] == -1) { o++; or += Rules.row(s); }
        return m < least || o < least ? 0 : mr * o < or * m ? 1 : -1;
    }

    private void show(Arrow a, long now) {
        if (a == null && arrow == null) return;
        if (arrow != null) old = arrow;
        arrow = a;
        changed = now;
        out.arrow(a);
    }

    private void set(int s) {
        if (s == NO_BOARD || s == OVER) rest();
        if (s != state) out.state(state = s);
    }

    /** Ekrandaki okumuz, yeni gizlediğimiz ok ve düğmemiz okumayı şaşırtmasın. */
    private final Reader.Mask mask = new Reader.Mask() {
        @Override public boolean covers(float x, float y) {
            return arrow != null && arrow.covers(x, y) || old != null && old.covers(x, y) || cover != null && cover.covers(x, y);
        }
    };
}
