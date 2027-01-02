package durak;

/** Bütün kartları belli bir oyun durumu. Oyuncu 0 benim, 1 bot. Hamle: 0-35 kart, PASS = bitir / al. */
final class World {
    static final int PASS = 36;
    /** Saldıran oynar, savunan oynar, savunan alıyor ve saldıran ekleyebilir. */
    static final int ATTACK = 0, DEFEND = 1, ADD = 2;

    final long[] hand = new long[2];
    final int[] deck = new int[36];
    int left, trump, att, phase, played, limit;
    /** Masadaki bütün kartlar ve kapatılmamış olanlar. */
    long table, open;
    /** Bitti mi: -1 sürüyor, 0 / 1 kazanan, 2 berabere. */
    int over = -1;

    void copy(World w) {
        hand[0] = w.hand[0];
        hand[1] = w.hand[1];
        left = w.left;
        System.arraycopy(w.deck, 0, deck, 0, left);
        trump = w.trump;
        att = w.att;
        phase = w.phase;
        played = w.played;
        limit = w.limit;
        table = w.table;
        open = w.open;
        over = w.over;
    }

    int turn() { return phase == DEFEND ? 1 - att : att; }

    static long ranks(long m) {
        long r = (m | m >>> 9 | m >>> 18 | m >>> 27) & 0x1FF;
        return r | r << 9 | r << 18 | r << 27;
    }

    /** Oynanabilir kartlar (PASS ayrıca: pass()). */
    long moves() {
        if (phase == DEFEND) return hand[1 - att] & Cards.over(Long.numberOfTrailingZeros(open), trump);
        if (table == 0) return hand[att];
        return played >= limit ? 0 : hand[att] & ranks(table);
    }

    boolean pass() { return phase != ATTACK || table != 0; }

    /** Destenin üstü dizinin sonunda; koz 0. sırada, en son çekilir. */
    private void draw(int p) {
        while (left > 0 && Long.bitCount(hand[p]) < 6) hand[p] |= 1L << deck[--left];
    }

    private void bout(int next) {
        table = open = 0;
        played = 0;
        phase = ATTACK;
        att = next;
        limit = Math.min(6, Long.bitCount(hand[1 - next]));
        if (left > 0) return;
        if (hand[0] == 0) over = hand[1] == 0 ? 2 : 0;
        else if (hand[1] == 0) over = 1;
    }

    void play(int m) {
        int d = 1 - att;
        if (phase == DEFEND) {
            if (m == PASS) {
                phase = ADD;
                if (moves() == 0) take();
                return;
            }
            table |= 1L << m;
            hand[d] &= ~(1L << m);
            open &= open - 1;
            if (open != 0) return;
            phase = ATTACK;
            if (moves() == 0) beaten(); // eklenecek kart yok
            return;
        }
        if (m == PASS) {
            if (phase == ADD) take(); else beaten();
            return;
        }
        table |= 1L << m;
        hand[att] &= ~(1L << m);
        played++;
        if (phase == ADD) {
            if (moves() == 0) take();
            return;
        }
        open |= 1L << m;
        phase = DEFEND;
    }

    private void beaten() {
        int d = 1 - att;
        draw(att);
        draw(d);
        bout(d);
    }

    private void take() {
        hand[1 - att] |= table;
        draw(att);
        bout(att);
    }

    // ---- hızlı oyuncu: oyunu sonuna kadar oynatmak için ----

    static final class Dice {
        long s;
        Dice(long seed) { s = seed * 0x9E3779B97F4A7C15L | 1; }
        int next(int n) {
            s ^= s << 13;
            s ^= s >>> 7;
            s ^= s << 17;
            return (int) ((s >>> 33) % n);
        }
    }

    /** Rütbesi en küçük kart, önce kozsuzlar. */
    static int low(long m, int trump) {
        long t = Cards.suitMask(trump), p = m & ~t;
        if (p == 0) return m == 0 ? -1 : Long.numberOfTrailingZeros(m);
        int best = -1;
        for (; p != 0; p &= p - 1) {
            int c = Long.numberOfTrailingZeros(p);
            if (best < 0 || c % 9 < best % 9) best = c;
        }
        return best;
    }

    /** Sade ama aklı başında oyuncu. */
    int quick(Dice d) {
        long m = moves(), t = Cards.suitMask(trump);
        if (phase == DEFEND) {
            if (m == 0) return PASS;
            int c = low(m, trump);
            if (c / 9 != trump || left == 0) return c;
            // kozla kapatmak pahalı: küçük kart için büyük koz verilmez
            int a = Long.numberOfTrailingZeros(open);
            if (a / 9 == trump) return c % 9 >= 6 && d.next(3) > 0 ? PASS : c;
            return c % 9 + (left > 8 ? 2 : 0) - a % 9 / 2 + d.next(5) > 7 ? PASS : c;
        }
        if (table == 0) {
            int c = low(m, trump);
            long p = m & ~t; // çift olan küçük rütbe daha iyi
            for (; p != 0; p &= p - 1) {
                int k = Long.numberOfTrailingZeros(p);
                if (c / 9 != trump && k % 9 <= c % 9 + 2 && Long.bitCount(m & ~t & Cards.rankMask(k % 9)) > Long.bitCount(m & ~t & Cards.rankMask(c % 9))) c = k;
            }
            return c;
        }
        if (m == 0) return PASS;
        int c = low(m, trump);
        if (left == 0) return c / 9 == trump && phase == ADD && Long.bitCount(hand[att]) > 1 ? PASS : c;
        if (c / 9 == trump) return PASS;
        return c % 9 + (phase == ADD ? 1 : 0) + d.next(3) > (left > 6 ? 6 : 8) ? PASS : c;
    }
}
