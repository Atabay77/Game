package satranc;

/**
 * Satranç konumu ve hamle üretme. Kareler a1 = 0 … h8 = 63. Taşlar: 0-5 beyaz piyon, at, fil, kale, vezir, şah; 6-11 siyah.
 * Hamle: nereden | nereye << 6 | terfi (1 at … 4 vezir) << 12 | geçerken alma << 15 | rok << 16.
 */
public final class Pos {
    public static final int P = 0, N = 1, B = 2, R = 3, Q = 4, K = 5, NONE = 12;
    public static final int EP = 1 << 15, CASTLE = 1 << 16;
    public static final int MAX = 256; // bir konumda en çok hamle

    private static final long[] KNIGHT = new long[64], KING = new long[64], FILE = new long[64], DIAG = new long[64], ANTI = new long[64], RANK = new long[64];
    private static final long[][] PAWN = new long[2][64];
    private static final long[][] Z = new long[13][64];
    private static final long[] ZC = new long[16], ZE = new long[65];
    private static final long ZS;
    private static final int[] RIGHTS = new int[64]; // bu kareye dokununca kalan rok hakları

    static {
        java.util.Random r = new java.util.Random(20270102);
        for (int p = 0; p < 12; p++) for (int s = 0; s < 64; s++) Z[p][s] = r.nextLong();
        for (int i = 1; i < 16; i++) ZC[i] = r.nextLong();
        for (int i = 0; i < 64; i++) ZE[i] = r.nextLong();
        ZS = r.nextLong();
        for (int s = 0; s < 64; s++) {
            int f = s & 7, q = s >> 3;
            for (int t = 0; t < 64; t++) {
                int a = Math.abs((t & 7) - f), b = Math.abs((t >> 3) - q);
                if (a * b == 2) KNIGHT[s] |= 1L << t;
                if (Math.max(a, b) == 1) KING[s] |= 1L << t;
                if (s == t) continue;
                if (a == 0) FILE[s] |= 1L << t;
                if (b == 0) RANK[s] |= 1L << t;
                if (a == b) if ((t & 7) - f == (t >> 3) - q) DIAG[s] |= 1L << t; else ANTI[s] |= 1L << t;
                if (a == 1 && (t >> 3) - q == 1) PAWN[0][s] |= 1L << t;
                if (a == 1 && (t >> 3) - q == -1) PAWN[1][s] |= 1L << t;
            }
            RIGHTS[s] = 15;
        }
        RIGHTS[4] = 12; RIGHTS[7] = 14; RIGHTS[0] = 13; RIGHTS[60] = 3; RIGHTS[63] = 11; RIGHTS[56] = 7;
    }

    public final long[] bb = new long[12];
    public final byte[] at = new byte[64];
    final long[] side = new long[2];
    public int stm; // 0 beyaz, 1 siyah
    public int rights; // 1 beyaz kısa, 2 beyaz uzun, 4 siyah kısa, 8 siyah uzun
    public int ep; // geçerken alınabilecek kare; yoksa 64
    public long key;
    int mg, eg, phase; // beyazın gözünden puan (Eval tabloları), oyunun evresi
    int n; // oynanan hamle sayısı
    int quiet; // piyon oynanmadan, taş alınmadan geçen hamle
    private final int[] um = new int[1200];
    private final byte[] uc = new byte[1200];
    final long[] uk = new long[1200];
    private final int[] us = new int[1200];

    public Pos() {
        ep = 64;
        java.util.Arrays.fill(at, (byte) NONE);
    }

    public static Pos start() {
        Pos p = new Pos();
        int[] back = {R, N, B, Q, K, B, N, R};
        for (int f = 0; f < 8; f++) { p.put(back[f], f); p.put(P, 8 + f); p.put(6 + P, 48 + f); p.put(6 + back[f], 56 + f); }
        p.rights = 15;
        p.rehash();
        return p;
    }

    /** Taşlardan konum: şah ve kale yerindeyse rok hakkı var sayılır. */
    public static Pos of(byte[] pieces, int stm) {
        Pos p = new Pos();
        for (int s = 0; s < 64; s++) if (pieces[s] != NONE) p.put(pieces[s], s);
        p.stm = stm;
        if (pieces[4] == K) p.rights |= (pieces[7] == R ? 1 : 0) | (pieces[0] == R ? 2 : 0);
        if (pieces[60] == 6 + K) p.rights |= (pieces[63] == 6 + R ? 4 : 0) | (pieces[56] == 6 + R ? 8 : 0);
        p.rehash();
        return p;
    }

    public void copy(Pos o) {
        System.arraycopy(o.bb, 0, bb, 0, 12);
        System.arraycopy(o.at, 0, at, 0, 64);
        side[0] = o.side[0]; side[1] = o.side[1];
        stm = o.stm; rights = o.rights; ep = o.ep; key = o.key; mg = o.mg; eg = o.eg; phase = o.phase; n = o.n; quiet = o.quiet;
        System.arraycopy(o.uk, 0, uk, 0, o.n);
    }

    void rehash() {
        key = ZC[rights] ^ (ep < 64 ? ZE[ep] : 0) ^ (stm == 1 ? ZS : 0);
        for (int s = 0; s < 64; s++) if (at[s] != NONE) key ^= Z[at[s]][s];
    }

    private void put(int p, int s) {
        bb[p] |= 1L << s; side[p / 6] |= 1L << s; at[s] = (byte) p; key ^= Z[p][s];
        mg += Eval.MG[p][s]; eg += Eval.EG[p][s]; phase += Eval.PHASE[p];
    }

    private void take(int s) {
        int p = at[s];
        bb[p] &= ~(1L << s); side[p / 6] &= ~(1L << s); at[s] = NONE; key ^= Z[p][s];
        mg -= Eval.MG[p][s]; eg -= Eval.EG[p][s]; phase -= Eval.PHASE[p];
    }

    public static int from(int m) { return m & 63; }
    public static int to(int m) { return m >> 6 & 63; }
    public static int promo(int m) { return m >> 12 & 7; }

    public static String name(int m) {
        return "" + (char) ('a' + (m & 7)) + (char) ('1' + (m >> 3 & 7)) + (char) ('a' + (m >> 6 & 7)) + (char) ('1' + (m >> 9 & 7)) + (promo(m) == 0 ? "" : "" + "?nbrq".charAt(promo(m)));
    }

    // ---- saldırılar ----

    private static long line(long occ, int s, long mask) {
        long o = occ & mask, b = 1L << s;
        return (o - 2 * b ^ Long.reverse(Long.reverse(o) - 2 * Long.reverse(b))) & mask;
    }

    static long bishop(long occ, int s) { return line(occ, s, DIAG[s]) | line(occ, s, ANTI[s]); }
    static long rook(long occ, int s) { return line(occ, s, FILE[s]) | line(occ, s, RANK[s]); }
    static long knight(int s) { return KNIGHT[s]; }
    static long king(int s) { return KING[s]; }
    static long pawn(int c, int s) { return PAWN[c][s]; }

    /** Bu kareye saldıran bütün taşlar (iki renk). */
    long attackers(int s, long occ) {
        return PAWN[1][s] & bb[P] | PAWN[0][s] & bb[6 + P] | KNIGHT[s] & (bb[N] | bb[6 + N]) | KING[s] & (bb[K] | bb[6 + K])
            | bishop(occ, s) & (bb[B] | bb[Q] | bb[6 + B] | bb[6 + Q]) | rook(occ, s) & (bb[R] | bb[Q] | bb[6 + R] | bb[6 + Q]);
    }

    boolean attacked(int s, int by) {
        int o = by * 6;
        long occ = side[0] | side[1];
        return (PAWN[1 - by][s] & bb[o + P]) != 0 || (KNIGHT[s] & bb[o + N]) != 0 || (KING[s] & bb[o + K]) != 0
            || (bishop(occ, s) & (bb[o + B] | bb[o + Q])) != 0 || (rook(occ, s) & (bb[o + R] | bb[o + Q])) != 0;
    }

    /** Sırası gelen şah altında mı? */
    public boolean check() { return attacked(Long.numberOfTrailingZeros(bb[stm * 6 + K]), 1 - stm); }

    // ---- hamleler ----

    private static int add(int[] l, int n, int from, long to) {
        for (; to != 0; to &= to - 1) l[n++] = from | Long.numberOfTrailingZeros(to) << 6;
        return n;
    }

    /** Kurala uygun gibi görünen hamleler (şahı açıkta bırakanlar elenmemiş). all değilse yalnız almalar ve vezir terfisi. */
    int pseudo(int[] l, boolean all) {
        int n = 0, o = stm * 6, up = stm == 0 ? 8 : -8;
        long own = side[stm], opp = side[1 - stm], occ = own | opp, free = all ? ~own : opp;
        for (long b = bb[o + P]; b != 0; b &= b - 1) {
            int s = Long.numberOfTrailingZeros(b), t = s + up;
            boolean last = t >> 3 == (stm == 0 ? 7 : 0);
            long to = PAWN[stm][s] & opp;
            if ((occ & 1L << t) == 0 && (all || last)) {
                to |= 1L << t;
                if (all && s >> 3 == (stm == 0 ? 1 : 6) && (occ & 1L << t + up) == 0) to |= 1L << t + up;
            }
            if (!last) n = add(l, n, s, to);
            else for (; to != 0; to &= to - 1) for (int q = Q; q >= (all ? N : Q); q--) l[n++] = s | Long.numberOfTrailingZeros(to) << 6 | q << 12;
            if (ep < 64 && (PAWN[stm][s] & 1L << ep) != 0) l[n++] = s | ep << 6 | EP;
        }
        for (long b = bb[o + N]; b != 0; b &= b - 1) { int s = Long.numberOfTrailingZeros(b); n = add(l, n, s, KNIGHT[s] & free); }
        for (long b = bb[o + B] | bb[o + Q]; b != 0; b &= b - 1) { int s = Long.numberOfTrailingZeros(b); n = add(l, n, s, bishop(occ, s) & free); }
        for (long b = bb[o + R] | bb[o + Q]; b != 0; b &= b - 1) { int s = Long.numberOfTrailingZeros(b); n = add(l, n, s, rook(occ, s) & free); }
        int k = Long.numberOfTrailingZeros(bb[o + K]);
        if (k == 64) return n;
        n = add(l, n, k, KING[k] & free);
        if (all && (rights >> 2 * stm & 3) != 0 && !attacked(k, 1 - stm)) {
            if ((rights >> 2 * stm & 1) != 0 && (occ & 0x60L << k - 4) == 0 && !attacked(k + 1, 1 - stm)) l[n++] = k | k + 2 << 6 | CASTLE;
            if ((rights >> 2 * stm & 2) != 0 && (occ & 0x0EL << k - 4) == 0 && !attacked(k - 1, 1 - stm)) l[n++] = k | k - 2 << 6 | CASTLE;
        }
        return n;
    }

    /** Kurala uygun bütün hamleler. */
    public int legal(int[] l) {
        int n = pseudo(l, true), k = 0;
        for (int i = 0; i < n; i++) if (play(l[i])) { l[k++] = l[i]; undo(); }
        return k;
    }

    /** Oynar; şah açıkta kalıyorsa geri alır ve false döner. */
    public boolean play(int m) {
        int s = m & 63, t = m >> 6 & 63, p = at[s], c = (m & EP) != 0 ? at[t ^ 8] : at[t], me = stm;
        um[n] = m;
        uc[n] = (byte) c;
        uk[n] = key;
        us[n++] = rights | ep << 4 | quiet << 11;
        key ^= ZC[rights] ^ (ep < 64 ? ZE[ep] : 0);
        quiet++;
        if (c != NONE) { take((m & EP) != 0 ? t ^ 8 : t); quiet = 0; }
        take(s);
        put(promo(m) == 0 ? p : me * 6 + promo(m), t);
        if ((m & CASTLE) != 0) {
            int a = t > s ? t + 1 : t - 2, b = t > s ? t - 1 : t + 1;
            take(a);
            put(me * 6 + R, b);
        }
        rights &= RIGHTS[s] & RIGHTS[t];
        ep = 64;
        if (p % 6 == P) {
            quiet = 0;
            if ((s ^ t) == 16 && (PAWN[me][(s + t) / 2] & bb[(1 - me) * 6 + P]) != 0) ep = (s + t) / 2;
        }
        key ^= ZC[rights] ^ (ep < 64 ? ZE[ep] : 0) ^ ZS;
        stm = 1 - me;
        if (attacked(Long.numberOfTrailingZeros(bb[me * 6 + K]), 1 - me)) { undo(); return false; }
        return true;
    }

    public void undo() {
        int m = um[--n], s = m & 63, t = m >> 6 & 63, c = uc[n];
        stm = 1 - stm;
        int p = promo(m) == 0 ? at[t] : stm * 6 + P;
        take(t);
        put(p, s);
        if (c != NONE) put(c, (m & EP) != 0 ? t ^ 8 : t);
        if ((m & CASTLE) != 0) {
            int a = t > s ? t + 1 : t - 2, b = t > s ? t - 1 : t + 1;
            take(b);
            put(stm * 6 + R, a);
        }
        rights = us[n] & 15;
        ep = us[n] >> 4 & 127;
        quiet = us[n] >> 11;
        key = uk[n];
    }

    int move(int i) { return um[i]; }

    /** Pas geçer (aramanın denemesi). */
    void pass() {
        um[n] = 0;
        uk[n] = key;
        us[n++] = rights | ep << 4 | quiet << 11;
        key ^= (ep < 64 ? ZE[ep] : 0) ^ ZS;
        ep = 64;
        quiet = 0; // pas üstünden tekrar sayılmaz
        stm = 1 - stm;
    }

    void unpass() {
        stm = 1 - stm;
        ep = us[--n] >> 4 & 127;
        quiet = us[n] >> 11;
        key = uk[n];
    }

    /** Konum tekrarlandı mı, 50 hamle doldu mu, taş yetmiyor mu? */
    boolean draw() {
        if (quiet >= 100) return true;
        for (int i = n - 2; i >= n - quiet && i >= 0; i -= 2) if (uk[i] == key) return true;
        return phase <= 1 && (bb[P] | bb[6 + P] | bb[R] | bb[6 + R] | bb[Q] | bb[6 + Q]) == 0;
    }
}
