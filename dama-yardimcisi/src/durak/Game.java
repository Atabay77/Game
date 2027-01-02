package durak;

/** Oyunun takibi ve kart sayma: kim saldırıyor, hangi kart kimde, hangisi oyundan çıktı. Kümeler Cards'taki gibi. */
public final class Game {
    /** Elim, botta olduğu bilinenler, oyundan çıkanlar. */
    public long mine, bot, gone;
    public int trump = -1, trumpCard = -1, deck = -1;
    /** Masadaki yuvalar: saldıran ve kapatan kart, yoksa -1. */
    public final int[] low = new int[6], top = new int[6];
    /** Bu elde ben mi saldırıyorum; known: biliniyor mu. */
    public boolean attack, known;
    public int button;
    /** Oyunun başından beri izlenmiyor: çıkan kartlar tam bilinmez. */
    public boolean late;

    /** Masada olduğu bilinen ama yuvası okunamayan kartlarım. */
    private long loose;
    private Look.View prev;
    private long since, empty, odd;
    private boolean done;
    private int lastButton;

    public Game() { reset(); }

    public void reset() {
        mine = bot = gone = 0;
        trump = trumpCard = deck = -1;
        known = false;
        late = true;
        prev = null;
        clear();
    }

    /** Masaya yeniden bakar; sayılan kartlar unutulmaz. */
    void relook() {
        prev = null;
        known = false;
        clear();
    }

    private void clear() {
        java.util.Arrays.fill(low, -1);
        java.util.Arrays.fill(top, -1);
        lastButton = Look.NONE;
        loose = 0;
    }

    public long table() {
        long m = loose;
        for (int i = 0; i < 6; i++) {
            if (low[i] >= 0) m |= Cards.bit(low[i]);
            if (top[i] >= 0) m |= Cards.bit(top[i]);
        }
        return m;
    }

    /** Botun elindeki ya da destedeki, yeri bilinmeyen kartlar. */
    public long unseen() {
        long m = Cards.ALL & ~mine & ~bot & ~gone & ~table();
        return deck > 0 && trumpCard >= 0 ? m & ~Cards.bit(trumpCard) : m;
    }

    /** Botun kart sayısı. */
    public int botCount() {
        int rest = 36 - Math.max(0, deck) - Long.bitCount(mine | gone | table());
        return late && deck > 0 ? Math.min(rest, Math.max(6, Long.bitCount(bot))) : rest;
    }

    private static boolean same(Look.View a, Look.View b) {
        if (a.deck != b.deck || a.button != b.button || !java.util.Arrays.equals(a.hand, b.hand)) return false;
        for (int i = 0; i < 6; i++) if (!java.util.Arrays.equals(a.slot[i], b.slot[i])) return false;
        return true;
    }

    /** Yeni kare. Durum oturup değiştiyse true. */
    public boolean see(Look.View v, long now) {
        if (!v.ok) return false;
        if (prev == null || !same(prev, v)) {
            prev = v;
            since = now;
            done = false;
            return false;
        }
        if (done || now - since < 130 || !v.steady || v.deck < 0) return false;
        for (int[] s : v.slot) if (s != null && s.length == 0) return false; // kart uçuyor
        done = true;
        settle(v, now);
        return true;
    }

    private void settle(Look.View v, long now) {
        long hand = v.handSet(), seen = 0;
        boolean any = false;
        for (int[] s : v.slot) if (s != null) { any = true; for (int c : s) seen |= Cards.bit(c); }
        boolean strange = v.deck > deck && deck >= 0 && v.deck < 23 || (seen & (gone | hand)) != 0 && v.deck == deck;
        if (!strange) odd = 0;
        else {
            if (odd == 0) odd = now;
            done = false;
            if (now - odd < 1500) return; // yanlış okuma olabilir; sürerse doğrudur
        }
        if (v.deck > deck) { // yeni oyun ya da ilk bakış
            reset();
            prev = v;
            done = true;
            late = v.deck + v.hand.length + 6 < 36;
        }
        if (v.trump >= 0 && trump < 0) trump = v.trump;
        if (v.trumpCard >= 0 && trumpCard < 0) trumpCard = v.trumpCard;
        long old = table();
        if (old != 0) {
            boolean goes = false; // aynı el sürüyor mu: eski kartlar görünüyor ya da üstüne kapatan geldi
            for (int i = 0; i < 6; i++) if (low[i] >= 0 && v.slot[i] != null) for (int c : v.slot[i])
                if (c == low[i] || c == top[i] || v.deck == deck && (hand & ~mine) == 0 && Cards.beats(c, low[i], trump)) goes = true;
            if (!goes) sweep(hand);
        }
        if (any && table() == 0) { // elin ilk kartı: soldan başlıyorsa bot, sağdan başlıyorsa ben saldırıyorum
            attack = v.slot[0] == null && v.slot[1] == null && v.slot[4] != null;
            known = true;
        }
        if (any) loose |= mine & ~hand;
        for (int i = 0; i < 6; i++) {
            if (v.slot[i] == null) continue;
            int[] s = v.slot[i];
            if (low[i] < 0 && s.length > 0) {
                low[i] = s[0];
                if (s.length > 1) top[i] = s[1];
            } else for (int c : s) if (c != low[i] && Cards.beats(c, low[i], trump)) top[i] = c;
        }
        loose &= ~hand;
        for (int i = 0; i < 6; i++) loose &= ~((low[i] < 0 ? 0 : Cards.bit(low[i])) | (top[i] < 0 ? 0 : Cards.bit(top[i])));
        if (!attack) for (int i = 0; i < 6; i++) // okunamayan savunma kartım
            if (low[i] >= 0 && top[i] < 0 && loose != 0 && Cards.beats(Long.numberOfTrailingZeros(loose), low[i], trump)) {
                top[i] = Long.numberOfTrailingZeros(loose);
                loose &= loose - 1;
            }
        mine = hand;
        deck = v.deck;
        button = v.button;
        if (button == Look.DONE || button == Look.GIVE) lastButton = button;
        else if (table() != old) lastButton = Look.NONE;
        long held = mine | table();
        bot &= ~held;
        gone &= ~held;
        if (deck == 0 && !late) bot = Cards.ALL & ~held & ~gone; // deste bitti: görünmeyen her kart botta
        else if (deck == 0 && trumpCard >= 0 && (Cards.bit(trumpCard) & (held | gone)) == 0) bot |= Cards.bit(trumpCard);
        if (table() != 0) empty = 0;
        else if (empty == 0) empty = now;
    }

    /** Masa boşaldı: kartlar kime gitti? */
    private void sweep(long hand) {
        boolean open = false;
        for (int i = 0; i < 6; i++) if (low[i] >= 0 && top[i] < 0) open = true;
        long b = table();
        if (attack) {
            boolean took = lastButton == Look.GIVE || lastButton != Look.DONE && open;
            if (took) bot |= b; else gone |= b;
            attack = took;
        } else {
            long played = mine & ~hand; // son kapattığım kart masada görülmemiş olabilir
            boolean took = (hand & b) != 0 || open && played == 0; // kartlar elimde
            if (!took) gone |= b | played;
            attack = !took;
        }
        clear();
        empty = 0;
    }

    /** Şimdi benden bir karar bekleniyor mu? */
    public boolean turn(long now) {
        if (prev == null || !done || trump < 0 || mine == 0 && button != Look.DONE && button != Look.GIVE) return false;
        if (button == Look.TAKE) { for (int i = 0; i < 6; i++) if (low[i] >= 0 && top[i] < 0) return !attack; return false; }
        if (button == Look.GIVE) return attack && table() != 0;
        if (button == Look.DONE) { for (int i = 0; i < 6; i++) if (low[i] >= 0 && top[i] < 0) return false; return attack && table() != 0; }
        return button == Look.NONE && table() == 0 && empty > 0 && now - Math.max(empty, since) > (!known ? 2500 : deck == 0 || Long.bitCount(mine) >= 6 ? 250 : 1200) && (!known || attack);
    }

    @Override public String toString() {
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < 6; i++) if (low[i] >= 0) s.append(' ').append(Cards.name(low[i])).append(top[i] < 0 ? "" : "/" + Cards.name(top[i]));
        return (attack ? "ben saldırıyorum" : "bot saldırıyor") + " | el " + Cards.names(mine) + " | masa" + s + " | deste " + deck + " | botta " + botCount() + ": " + Cards.names(bot) + " | çıkan " + Cards.names(gone);
    }
}
