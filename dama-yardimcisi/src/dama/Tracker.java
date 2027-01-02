package dama;

import java.util.ArrayList;
import java.util.List;

/**
 * Ekrandan okunan dizilişleri oyuna çevirir: kim ne oynadı, sıra kimde, hangi taş dam, hangi kural.
 * Tahta hep benim gözümden: benim taşlarım artı işaretli ve yukarı oynar.
 */
public final class Tracker {
    /** Aynı dizilişin görülmesi gereken süre (ms): beklenen hamle / arada kaçan hamle / beklenmeyen değişiklik. */
    static final long QUICK = 120, MID = 300, SLOW = 700;

    private static final class Node {
        final byte[] pos;
        final int turn;
        final long move; // buraya getiren hamle (oynayanın gözünden); 0 = burada başladı

        Node(byte[] pos, int turn, long move) {
            this.pos = pos;
            this.turn = turn;
            this.move = move;
        }
    }

    /** Taşın görünüşüne göre dam mı? Bilinmiyorsa false. */
    public interface Kings {
        boolean isKing(int square);
    }

    /** Oyunun kuralı (Gen.US, RUS, BACK). */
    public int rule;
    /** Oyunda öbür kurala uyan bir hamle görülürse kural kendiliğinden değişsin mi? */
    public boolean auto = true;

    private final List<Node> line = new ArrayList<>();
    private byte[] seen;
    private long since;
    private int looks; // sıra değişeli kaç kare görüldü
    private long lit; // önceki karedeki ışıklar
    private boolean switched; // bu hamlede ışığa bakıp kural değişti mi

    public boolean ready() { return !line.isEmpty(); }
    public byte[] board() { return line.get(line.size() - 1).pos; }
    /** 1: sıra bende, -1: rakipte. */
    public int turn() { return line.get(line.size() - 1).turn; }

    /** Az önce bir düz taş yürüdü mü? Yalnız ileri yürüyebildiği için renklerin doğru tanındığını gösterir. */
    boolean stepped() {
        long m = line.get(line.size() - 1).move;
        return m != 0 && Gen.captured(m) == 0 && Gen.irreversible(m);
    }

    public void reset() {
        line.clear();
        seen = null;
    }

    /**
     * Yeni okunan diliş. Konum ya da sıra değiştiyse true.
     * @param occ  0 boş, 1 benim, -1 rakip, ya da okunamadı (Reader.unsure)
     * @param glow oyunun «oynayabilir» diye ışıklandırdığı taşlarım (Reader.glow)
     */
    public boolean see(byte[] occ, long glow, long now, Kings look) {
        if (seen == null || !java.util.Arrays.equals(seen, occ)) {
            seen = occ.clone();
            since = now;
        }
        if (glow != lit) { // ışıklar yanıp sönerken bakılmaz
            lit = glow;
            glow = 0;
        }
        int unsure = 0, strange = 0;
        for (int s = 0; s < 32; s++)
            if (Reader.unsure(occ[s]) && !Reader.hidden(occ[s])) if (Reader.full(occ[s])) strange++; else unsure++;
        long age = now - since;
        if (unsure > 3 || unsure > 0 && age < MID) return false; // hareket sürüyor olabilir; durduysa kalanı oyunun gidişinden anlaşılır
        looks++;
        if (ready() && same(board(), occ)) {
            if (turn() == 1 && looks <= 12 && age >= QUICK && rulesFromGlow(occ, glow)) return true;
            if (turn() == -1 && age >= SLOW && lights(occ, glow, rule)) { // oyun beni bekliyor: sıra bende
                add(new Node(board(), 1, 0));
                return true;
            }
            return false;
        }
        if (age < QUICK) return false;
        if (ready()) {
            Node n = line.get(line.size() - 1);
            if (one(n, occ, rule) || other(n, occ, rule)) {
                if (turn() == 1) rulesFromGlow(occ, glow);
                return true;
            }
            if (age < MID) return false;
            if (begins(occ) || two(n, occ, rule)) return true;
            if (age < SLOW) return false;
            for (int r : others())
                if (one(n, occ, r) || other(n, occ, r) || two(n, occ, r)) {
                    rule = r;
                    return true;
                }
            for (int i = line.size() - 2; i >= 0; i--) // oyunda geri alındı
                if (same(line.get(i).pos, occ) && line.get(i).turn == 1) {
                    while (line.size() > i + 1) line.remove(line.size() - 1);
                    looks = 0;
                    return true;
                }
        }
        if (age < (ready() ? SLOW * 2 : QUICK * 2) || unsure + strange > 3) return false;
        if (!ready() && begins(occ)) return true;
        byte[] p = new byte[32];
        int mine = 0, opp = 0;
        for (int s = 0; s < 32; s++) {
            p[s] = Reader.unsure(occ[s]) && ready() ? board()[s] : Reader.guess(occ[s]); // okunamayan karede bilinen taş durur
            if (p[s] == 0 && Reader.full(occ[s]) && (p[s] = Reader.guess(occ[s])) == 0) return false; // kimin taşı belli değil
            if (p[s] > 0) mine++; else if (p[s] < 0) opp++;
        }
        if (mine > 12 || opp > 12 || mine + opp == 0) return false;
        if (ready() && age < 5000) { // taş sayısı artmaz: oyunun seçim ışıkları taş sanılmış olabilir
            if (mid(line.get(line.size() - 1), occ, rule)) return false;
            for (byte b : board()) if (b > 0) mine--; else if (b < 0) opp--;
            if (mine > 0 || opp > 0) return false;
        }
        for (int s = 0; s < 32; s++)
            if (Math.abs(p[s]) == 1)
                if (ready() && Integer.signum(board()[s]) == p[s]) p[s] = board()[s]; // yerinde duran taş neyse odur
                else if (Rules.row(s) == (p[s] > 0 ? 7 : 0) || look != null && look.isKing(s)) p[s] *= 2;
        for (int k = -2; k <= 2 && ready(); k += 4) { // yer değiştiren tek taş damsa hâlâ damdır
            int from = -1, to = -1, n = 0;
            for (int s = 0; s < 32; s++)
                if (p[s] * k <= 0 && board()[s] * k > 0) { from = s; n++; }
                else if (p[s] * k > 0 && board()[s] * k <= 0) { to = s; n += 9; }
            if (n == 10 && board()[from] == k) p[to] = (byte) k;
        }
        line.clear();
        add(new Node(p, 1, 0));
        return true;
    }

    /** Ekranda hâlâ bilinen konum mu duruyor? */
    public boolean holds(byte[] occ, long now) { return ready() && now - since >= QUICK && same(board(), occ); }

    private void add(Node n) {
        line.add(n);
        looks = 0;
        switched = false;
    }

    /** Okunan diliş bu konum mu? Okunamayan kareler, rengi bilinmeyen taş ve damın rengi (üstündeki süs yanıltabilir) sayılmaz. */
    static boolean same(byte[] pos, byte[] occ) {
        for (int s = 0; s < 32; s++)
            if (Reader.full(occ[s]) ? pos[s] == 0 : !Reader.unsure(occ[s]) && (Math.abs(pos[s]) == 2 ? occ[s] == 0 : Integer.signum(pos[s]) != occ[s])) return false;
        return true;
    }

    /** Kaç dam okunandan başka renkte? Dilişi birden çok hamle açıklıyorsa bunun en az olduğu doğrudur. */
    private static int wrong(byte[] pos, byte[] occ) {
        int n = 0;
        for (int s = 0; s < 32; s++) if (Math.abs(pos[s]) == 2 && pos[s] * Reader.guess(occ[s]) < 0) n++;
        return n;
    }

    /** Yeni oyun mu: başlangıç dizilişi ya da rakibin ilk hamlesi? */
    private boolean begins(byte[] occ) {
        Node s = new Node(Rules.start(), 1, 0), m = null;
        if (!same(s.pos, occ) && (m = next(s = new Node(Rules.start(), -1, 0), occ, rule)) == null) return false;
        line.clear();
        add(s);
        if (m != null) add(m);
        return true;
    }

    /** Sırası gelenin bir hamlesi bu dilişi veriyorsa ondan sonraki konum, yoksa null. */
    private static Node next(Node n, byte[] occ, int rules) {
        byte[] b = n.turn == 1 ? n.pos : Rules.flip(n.pos);
        Node best = null;
        for (Rules.Step m : Rules.legal(b.clone(), rules)) {
            byte[] r = Rules.play(b, m);
            if (n.turn != 1) r = Rules.flip(r);
            if (same(r, occ) && (best == null || wrong(r, occ) < wrong(best.pos, occ))) best = new Node(r, -n.turn, code(b, m));
        }
        return best;
    }

    private boolean one(Node n, byte[] occ, int rules) {
        Node k = next(n, occ, rules);
        if (k != null) add(k);
        return k != null;
    }

    /** Baştan bakınca sıra bende sanılır; önce rakip oynadıysa sıra onunmuş. */
    private boolean other(Node n, byte[] occ, int rules) {
        if (n.move != 0 || n.turn != 1) return false;
        Node k = new Node(n.pos, -1, 0), m = next(k, occ, rules);
        if (m == null) return false;
        line.set(line.size() - 1, k);
        add(m);
        return true;
    }

    /** Arada bir kare kaçtıysa: bir hamle ve hemen cevabı. */
    private boolean two(Node n, byte[] occ, int rules) {
        byte[] b = n.turn == 1 ? n.pos : Rules.flip(n.pos);
        Node first = null, best = null;
        for (Rules.Step m : Rules.legal(b.clone(), rules)) {
            byte[] r = Rules.play(b, m);
            Node k = new Node(n.turn != 1 ? Rules.flip(r) : r, -n.turn, code(b, m)), z = next(k, occ, rules);
            if (z == null || best != null && wrong(z.pos, occ) >= wrong(best.pos, occ)) continue;
            first = k;
            best = z;
        }
        if (best == null) return false;
        add(first);
        add(best);
        return true;
    }

    /** Çoklu yemenin ortası mı: taş ara karede bekliyor, hamle bitmedi. Geçilen taşlar kalkmış ya da daha duruyor olabilir. */
    private static boolean mid(Node n, byte[] occ, int rules) {
        byte[] b = n.turn == 1 ? n.pos : Rules.flip(n.pos);
        for (Rules.Step m : Rules.legal(b.clone(), rules))
            for (int i = 1; i < m.path.length - 1; i++) {
                byte[] r = b.clone();
                r[m.from()] = 0;
                r[m.path[i]] = b[m.from()];
                if (n.turn != 1) r = Rules.flip(r);
                int cap = n.turn == 1 ? m.captured : Integer.reverse(m.captured);
                for (int s = 0; s < 32; s++) if ((cap >>> s & 1) != 0 && occ[s] == 0) r[s] = 0;
                if (same(r, occ)) return true;
            }
        return false;
    }

    private static long code(byte[] b, Rules.Step m) {
        return Gen.move(m.from(), m.to(), m.captured, m.king ? 1 : 0, m.captured != 0 || b[m.from()] == Rules.MAN ? 1 : 0);
    }

    /** Benim oynayabilen taşlarım. */
    static int movers(byte[] b, int rules) {
        int f = 0;
        for (Rules.Step m : Rules.legal(b.clone(), rules)) f |= 1 << m.from();
        return f;
    }

    /** Işıklı taşlar bu kuralda oynayabilenlerle aynı mı? Bakılamayan ve rengi yanlış okunan taşlar sayılmaz. */
    private boolean lights(byte[] occ, long glow, int rules) {
        int hidden = (int) (glow >>> 32);
        for (int s = 0; s < 32; s++) if (board()[s] > 0 && occ[s] != 1) hidden |= 1 << s;
        return (int) glow != 0 && (int) glow == (movers(board(), rules) & ~hidden);
    }

    /** Oyunun ışıklandırdığı taşlar sadece öbür kurala uyuyorsa kural odur. */
    private boolean rulesFromGlow(byte[] occ, long glow) {
        if (switched || lights(occ, glow, rule)) return false;
        for (int r : others())
            if (lights(occ, glow, r)) {
                rule = r;
                return switched = true;
            }
        return false;
    }

    /** Şimdiki kural oyuna uymayınca denenecek öbürleri, en yakını önce (uzağa giden dam görülmeden Rus daması sanılmaz). */
    private int[] others() {
        return !auto ? new int[0] : rule == Gen.US ? new int[]{Gen.BACK, Gen.RUS} : rule == Gen.RUS ? new int[]{Gen.BACK, Gen.US} : new int[]{Gen.RUS, Gen.US};
    }

    /** Motoru bu konuma getirir (tekrarları görmesi için bilinen geçmişle). */
    public void setup(Engine e) {
        int i = line.size() - 1;
        while (i > 0 && line.get(i).move != 0) i--;
        Node n = line.get(i);
        byte[] b = n.turn == 1 ? n.pos : Rules.flip(n.pos);
        e.setPosition(Rules.own(b), Rules.opp(b), Rules.kings(b));
        for (i++; i < line.size(); i++) e.play(line.get(i).move);
    }
}
