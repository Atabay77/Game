package dama;

/**
 * Hızlı hamle üretici (bit tahtası). Üç kural.
 *
 * Kareler: 0 = sol alt köşe (a1), her satırda 4 oynanan kare, satır satır yukarı (31 = h8).
 * Sırası gelen taraf hep «own» olur ve YUKARI oynar; hamleden sonra tahta 180 derece çevrilir.
 *
 * Hamle (long): 0-31 alınan taşlar, 32-36 nereden, 37-41 nereye, 42 hamleden sonra dam mı, 43 geri dönülmez (alma ya da taş hamlesi).
 */
public final class Gen {
    public static final int UL = 0, UR = 1, DL = 2, DR = 3;
    /** Komşu kare, yoksa -1. Karşı yön: 3 - d. */
    public static final int[][] NB = new int[4][32];
    /** Bir kareden bir yöne giden bütün kareler. */
    public static final int[][] RAY = new int[4][32];
    public static final int MAX = 128;

    private static final int ODD = 0xF0F0F0F0, EVEN = 0x0F0F0F0F, NOT_L = 0x0E0E0E0E, NOT_R = 0x70707070;

    static {
        for (int s = 0; s < 32; s++) {
            int b = 1 << s;
            int[] to = {ul(b), ur(b), dl(b), dr(b)};
            for (int d = 0; d < 4; d++) NB[d][s] = to[d] == 0 ? -1 : Integer.numberOfTrailingZeros(to[d]);
        }
        for (int d = 0; d < 4; d++)
            for (int s = 0; s < 32; s++)
                for (int t = NB[d][s]; t >= 0; t = NB[d][t]) RAY[d][s] |= 1 << t;
    }

    static int ul(int x) { return (x & NOT_L) << 3 | (x & ODD) << 4; }
    static int ur(int x) { return (x & EVEN) << 4 | (x & NOT_R) << 5; }
    static int dl(int x) { return (x & NOT_L) >>> 5 | (x & ODD) >>> 4; }
    static int dr(int x) { return (x & EVEN) >>> 4 | (x & NOT_R) >>> 3; }

    static int first(int d, int bits) {
        return d < 2 ? Integer.numberOfTrailingZeros(bits) : 31 - Integer.numberOfLeadingZeros(bits);
    }

    public static int from(long m) { return (int) (m >>> 32) & 31; }
    public static int to(long m) { return (int) (m >>> 37) & 31; }
    public static int captured(long m) { return (int) m; }
    public static boolean kingAfter(long m) { return (m >>> 42 & 1) != 0; }
    public static boolean irreversible(long m) { return (m >>> 43 & 1) != 0; }

    static long move(int from, int to, int cap, int king, int irr) {
        return cap & 0xFFFFFFFFL | (long) (from | to << 5 | king << 10 | irr << 11) << 32;
    }

    /** Kurallar: taş yalnız öne alır, dam 1 kare; Rus daması (taş geriye de alır, dam uzağa gider); taş geriye de alır ama dam 1 kare. */
    public static final int US = 0, RUS = 1, BACK = 2;

    public final int rule;
    private final boolean back, fly;
    private int opp, occ, start;
    private long[] out;
    private int n;

    public Gen(int rule) {
        this.rule = rule;
        back = rule != US;
        fly = rule == RUS;
    }

    /** Bütün geçerli hamleler; alma varsa sadece almalar. Hamle sayısını döndürür. */
    public int all(int own, int opp, int kings, long[] out) {
        int c = captures(own, opp, kings, out);
        return c > 0 ? c : quiets(own, opp, kings, out);
    }

    /** Bu taraf alabiliyor mu? */
    public boolean canCapture(int own, int opp, int kings) {
        int empty = ~(own | opp), men = own & ~kings, kg = own & kings;
        if ((ul(ul(men) & opp) & empty) != 0 || (ur(ur(men) & opp) & empty) != 0) return true;
        if (fly) {
            if ((dl(dl(men) & opp) & empty) != 0 || (dr(dr(men) & opp) & empty) != 0) return true;
            int all = own | opp;
            for (; kg != 0; kg &= kg - 1) {
                int s = Integer.numberOfTrailingZeros(kg);
                for (int d = 0; d < 4; d++) {
                    int m = RAY[d][s] & all;
                    if (m == 0) continue;
                    int b = first(d, m);
                    if ((opp >>> b & 1) == 0) continue;
                    int t = NB[d][b];
                    if (t >= 0 && (all >>> t & 1) == 0) return true;
                }
            }
            return false;
        }
        if (back) kg = own; // geriye herkes alır
        return kg != 0 && ((ul(ul(kg) & opp) & empty) != 0 || (ur(ur(kg) & opp) & empty) != 0
                || (dl(dl(kg) & opp) & empty) != 0 || (dr(dr(kg) & opp) & empty) != 0);
    }

    /** Almasız bir hamlesi var mı? */
    public static boolean canStep(int own, int opp, int kings) {
        int empty = ~(own | opp), kg = own & kings;
        return ((ul(own) | ur(own)) & empty) != 0 || kg != 0 && ((dl(kg) | dr(kg)) & empty) != 0;
    }

    public int captures(int own, int opp, int kings, long[] out) {
        int empty = ~(own | opp), men = own & ~kings, kg = own & kings;
        this.opp = opp;
        this.out = out;
        n = 0;
        // alabilecek taşlar: alınan taşın iki yanından geriye bakılır
        int can = dr(dr(empty) & opp) | dl(dl(empty) & opp);
        if (back) can |= ur(ur(empty) & opp) | ul(ul(empty) & opp);
        for (int m = men & can; m != 0; m &= m - 1) {
            start = Integer.numberOfTrailingZeros(m);
            occ = (own | opp) & ~(1 << start);
            if (back) manBack(start, 0); else manUs(start, 0);
        }
        for (; kg != 0; kg &= kg - 1) {
            start = Integer.numberOfTrailingZeros(kg);
            occ = (own | opp) & ~(1 << start);
            if (fly) kingRus(start, 0); else kingUs(start, 0);
        }
        return n;
    }

    private void emit(int to, int cap, int king) {
        long m = move(start, to, cap, king, 1);
        if ((cap & cap - 1) != 0) for (int i = n - 1; i >= 0; i--) if (out[i] == m) return;
        if (n < MAX) out[n++] = m;
    }

    private boolean manBack(int s, int cap) {
        boolean any = false;
        int live = opp & ~cap;
        for (int d = 0; d < 4; d++) {
            int b = NB[d][s];
            if (b < 0 || (live >>> b & 1) == 0) continue;
            int t = NB[d][b];
            if (t < 0 || (occ >>> t & 1) != 0) continue;
            any = true;
            int c = cap | 1 << b;
            if (t >= 28) {
                if (!(fly ? kingRus(t, c) : kingUs(t, c))) emit(t, c, 1);
            } else if (!manBack(t, c)) emit(t, c, 0);
        }
        return any;
    }

    private boolean kingRus(int s, int cap) {
        boolean any = false;
        int live = opp & ~cap;
        for (int d = 0; d < 4; d++) {
            int m = RAY[d][s] & occ;
            if (m == 0) continue;
            int b = first(d, m);
            if ((live >>> b & 1) == 0) continue;
            int land = RAY[d][b], stop = land & occ;
            if (stop != 0) {
                int e = first(d, stop);
                land &= ~(RAY[d][e] | 1 << e);
            }
            if (land == 0) continue;
            any = true;
            int c = cap | 1 << b;
            boolean more = false;
            for (int l = land; l != 0; l &= l - 1) more |= kingRus(Integer.numberOfTrailingZeros(l), c);
            if (!more) for (int l = land; l != 0; l &= l - 1) emit(Integer.numberOfTrailingZeros(l), c, 1);
        }
        return any;
    }

    private boolean manUs(int s, int cap) {
        boolean any = false;
        int live = opp & ~cap;
        for (int d = 0; d < 2; d++) {
            int b = NB[d][s];
            if (b < 0 || (live >>> b & 1) == 0) continue;
            int t = NB[d][b];
            if (t < 0 || (occ >>> t & 1) != 0) continue;
            any = true;
            int c = cap | 1 << b;
            if (t >= 28) emit(t, c, 1);
            else if (!manUs(t, c)) emit(t, c, 0);
        }
        return any;
    }

    private boolean kingUs(int s, int cap) {
        boolean any = false;
        int live = opp & ~cap;
        for (int d = 0; d < 4; d++) {
            int b = NB[d][s];
            if (b < 0 || (live >>> b & 1) == 0) continue;
            int t = NB[d][b];
            if (t < 0 || (occ >>> t & 1) != 0) continue;
            any = true;
            int c = cap | 1 << b;
            if (!kingUs(t, c)) emit(t, c, 1);
        }
        return any;
    }

    public int quiets(int own, int opp, int kings, long[] out) {
        int empty = ~(own | opp), men = own & ~kings, k = 0;
        for (int t = ul(men) & empty; t != 0; t &= t - 1) {
            int to = Integer.numberOfTrailingZeros(t);
            out[k++] = move(NB[DR][to], to, 0, to >= 28 ? 1 : 0, 1);
        }
        for (int t = ur(men) & empty; t != 0; t &= t - 1) {
            int to = Integer.numberOfTrailingZeros(t);
            out[k++] = move(NB[DL][to], to, 0, to >= 28 ? 1 : 0, 1);
        }
        int all = own | opp;
        for (int kg = own & kings; kg != 0; kg &= kg - 1) {
            int s = Integer.numberOfTrailingZeros(kg);
            for (int d = 0; d < 4; d++) {
                int land;
                if (fly) {
                    land = RAY[d][s];
                    int stop = land & all;
                    if (stop != 0) {
                        int e = first(d, stop);
                        land &= ~(RAY[d][e] | 1 << e);
                    }
                } else {
                    int t = NB[d][s];
                    land = t < 0 || (all >>> t & 1) != 0 ? 0 : 1 << t;
                }
                for (; land != 0 && k < MAX; land &= land - 1)
                    out[k++] = move(s, Integer.numberOfTrailingZeros(land), 0, 1, 0);
            }
        }
        return k;
    }
}
