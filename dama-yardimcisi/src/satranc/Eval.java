package satranc;

/** Konum puanı (100 = bir piyon): taş değerleri ve yerleri (bilinen PeSTO tabloları), piyonlar, hareket, şahın güvenliği. */
final class Eval {
    static final int[] PHASE = {0, 1, 1, 2, 4, 0, 0, 1, 1, 2, 4, 0};
    static final int[][] MG = new int[12][64], EG = new int[12][64];
    private static final int[] VM = {82, 337, 365, 477, 1025, 0}, VE = {94, 281, 297, 512, 936, 0};
    // a8'den h1'e, beyaz için
    private static final int[][] TM = {
        {0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23,
            -27, -2, -5, 12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0},
        {-167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18, 22,
            -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17, -28, -19, -23},
        {-29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2,
            -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21},
        {32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20,
            -36, -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26},
        {-28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1,
            -9, -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50},
        {-65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25, -14, -36,
            -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12, -54, 8, -28, 24, 14}};
    private static final int[][] TE = {
        {0, 0, 0, 0, 0, 0, 0, 0, 178, 173, 158, 134, 147, 132, 165, 187, 94, 100, 85, 67, 56, 53, 82, 84, 32, 24, 13, 5, -2, 4, 17, 17,
            13, 9, -3, -7, -7, -8, 3, -1, 4, 7, -6, 1, 0, -5, -1, -8, 13, 8, 8, 10, 13, 0, 2, -7, 0, 0, 0, 0, 0, 0, 0, 0},
        {-58, -38, -13, -28, -31, -27, -63, -99, -25, -8, -25, -2, -9, -25, -24, -52, -24, -20, 10, 9, -1, -9, -19, -41, -17, 3, 22, 22, 22, 11, 8, -18,
            -18, -6, 16, 25, 16, 17, 4, -18, -23, -3, -1, 15, 10, -3, -20, -22, -42, -20, -10, -5, -2, -20, -23, -44, -29, -51, -23, -15, -22, -18, -50, -64},
        {-14, -21, -11, -8, -7, -9, -17, -24, -8, -4, 7, -12, -3, -13, -4, -14, 2, -8, 0, -1, -2, 6, 0, 4, -3, 9, 12, 9, 14, 10, 3, 2,
            -6, 3, 13, 19, 7, 10, -3, -9, -12, -3, 8, 10, 13, 3, -7, -15, -14, -18, -7, -1, 4, -9, -15, -27, -23, -9, -23, -5, -9, -16, -5, -17},
        {13, 10, 18, 15, 12, 12, 8, 5, 11, 13, 13, 11, -3, 3, 8, 3, 7, 7, 7, 5, 4, -3, -5, -3, 4, 3, 13, 1, 2, 1, -1, 2,
            3, 5, 8, 4, -5, -6, -8, -11, -4, 0, -5, -1, -7, -12, -8, -16, -6, -6, 0, 2, -9, -9, -11, -3, -9, 2, 3, -1, -5, -13, 4, -20},
        {-9, 22, 22, 27, 27, 19, 10, 20, -17, 20, 32, 41, 58, 25, 30, 0, -20, 6, 9, 49, 47, 35, 19, 9, 3, 22, 24, 45, 57, 40, 57, 36,
            -18, 28, 19, 47, 31, 34, 39, 23, -16, -27, 15, 6, 9, 17, 10, 5, -22, -23, -30, -16, -16, -23, -36, -32, -33, -28, -22, -43, -5, -32, -20, -41},
        {-74, -35, -18, -18, -11, 15, 4, -17, -12, 17, 14, 17, 17, 38, 23, 11, 10, 17, 23, 15, 20, 45, 44, 13, -8, 22, 24, 27, 26, 33, 26, 3,
            -18, -4, 21, 24, 27, 23, 9, -11, -19, -3, 11, 21, 23, 16, 7, -9, -27, -11, 4, 13, 14, 4, -5, -17, -53, -34, -21, -11, -28, -14, -24, -43}};

    static {
        for (int p = 0; p < 6; p++)
            for (int s = 0; s < 64; s++) {
                MG[p][s] = VM[p] + TM[p][s ^ 56];
                EG[p][s] = VE[p] + TE[p][s ^ 56];
                MG[6 + p][s ^ 56] = -MG[p][s];
                EG[6 + p][s ^ 56] = -EG[p][s];
            }
    }

    private static final long FILE_A = 0x0101010101010101L;
    private static final int[] PASSED_M = {0, 0, 2, 8, 20, 45, 80, 0}, PASSED_E = {0, 8, 14, 30, 55, 95, 150, 0};
    private static final int[] MOVE_M = {0, 4, 4, 2, 1}, MOVE_E = {0, 4, 4, 4, 4}, MOVE_0 = {0, 4, 6, 7, 13}; // kare başına puan, ortalama kare
    private static final int[] RISK = {0, 9, 9, 14, 22}; // şahın çevresine saldırı

    /** Sırası gelenin gözünden puan. */
    static int score(Pos p) {
        int mg = p.mg, eg = p.eg;
        long occ = p.side[0] | p.side[1];
        for (int c = 0; c < 2; c++) {
            int o = c * 6, m = 0, e = 0, risk = 0, hunters = 0;
            long own = p.side[c], mine = p.bb[o], his = p.bb[6 - o], guard = 0;
            int hk = Long.numberOfTrailingZeros(p.bb[(1 - c) * 6 + Pos.K]), mk = Long.numberOfTrailingZeros(p.bb[o + Pos.K]);
            long zone = Pos.king(hk) | 1L << hk;
            for (long b = his; b != 0; b &= b - 1) guard |= Pos.pawn(1 - c, Long.numberOfTrailingZeros(b));
            for (long b = mine; b != 0; b &= b - 1) {
                int s = Long.numberOfTrailingZeros(b), f = s & 7, r = c == 0 ? s >> 3 : 7 - (s >> 3);
                long file = FILE_A << f, near = (f > 0 ? file >>> 1 : 0) | (f < 7 ? file << 1 : 0), front = c == 0 ? r == 7 ? 0 : -1L << (s | 7) + 1 : (1L << (s & 56)) - 1;
                if ((near & mine) == 0) { m -= 10; e -= 12; } // yalnız piyon
                if ((file & front & mine) != 0) { m -= 8; e -= 18; } // arka arkaya
                else if (((near | file) & front & his) == 0) { // geçer piyon
                    m += PASSED_M[r];
                    e += PASSED_E[r];
                    int next = c == 0 ? s + 8 : s - 8;
                    if ((occ & 1L << next) != 0) e -= PASSED_E[r] / 3;
                    e += (dist(hk, next) * 5 - dist(mk, next) * 2) * Math.max(0, r - 2);
                }
            }
            for (int t = Pos.N; t <= Pos.Q; t++)
                for (long b = p.bb[o + t]; b != 0; b &= b - 1) {
                    int s = Long.numberOfTrailingZeros(b);
                    long a = t == Pos.N ? Pos.knight(s) : t == Pos.B ? Pos.bishop(occ, s) : t == Pos.R ? Pos.rook(occ, s) : Pos.bishop(occ, s) | Pos.rook(occ, s);
                    int k = Long.bitCount(a & ~own & ~guard) - MOVE_0[t];
                    m += k * MOVE_M[t];
                    e += k * MOVE_E[t];
                    int z = Long.bitCount(a & zone);
                    if (z > 0) { hunters++; risk += RISK[t] * z; }
                    if (t == Pos.R) {
                        long file = FILE_A << (s & 7);
                        if ((file & mine) == 0) { m += (file & his) == 0 ? 25 : 12; e += 8; }
                    }
                }
            if (Long.bitCount(p.bb[o + Pos.B]) > 1) { m += 25; e += 45; }
            if (hunters > 1) m += risk * Math.min(hunters, 4) / 3;
            int kf = mk & 7, kr = c == 0 ? mk >> 3 : 7 - (mk >> 3);
            if (kr < 2) // şahın önündeki piyonlar
                for (int f = Math.max(0, kf - 1); f <= Math.min(7, kf + 1); f++) {
                    long file = FILE_A << f & mine;
                    if (file == 0) m -= 18;
                    else if ((file & (c == 0 ? 0xFFFF00L : 0xFFFF0000000000L)) == 0) m -= 8;
                }
            mg += c == 0 ? m : -m;
            eg += c == 0 ? e : -e;
        }
        int ph = Math.min(24, p.phase), v = (mg * ph + eg * (24 - ph)) / 24;
        if (p.quiet > 20) v = v * (120 - p.quiet) / 100;
        long strong = v > 0 ? p.bb[0] : p.bb[6];
        if (strong == 0 && p.phase <= 6) { // piyonsuz küçük üstünlük kazandırmaz
            int a = material(p, 0), b = material(p, 1);
            if (Math.abs(a - b) < 400) v /= 4;
        } else if (p.phase == 2 && Long.bitCount(p.bb[Pos.B]) == 1 && Long.bitCount(p.bb[6 + Pos.B]) == 1 && ((p.bb[Pos.B] & 0x55AA55AA55AA55AAL) == 0) != ((p.bb[6 + Pos.B] & 0x55AA55AA55AA55AAL) == 0)) v /= 2; // ters renkli filler
        return (p.stm == 0 ? v : -v) + 10;
    }

    private static int material(Pos p, int c) {
        int v = 0;
        for (int t = 0; t < 5; t++) v += Long.bitCount(p.bb[c * 6 + t]) * VE[t];
        return v;
    }

    private static int dist(int a, int b) { return Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3))); }
}
