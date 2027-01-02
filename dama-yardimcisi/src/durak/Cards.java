package durak;

/** Kartlar: 0-35 = renk * 9 + rütbe; renk: sinek, karo, kupa, maça; rütbe: 6 7 8 9 10 В Д К Т. Kümeler 36 bitlik long. */
public final class Cards {
    public static final long ALL = (1L << 36) - 1;

    public static int suit(int c) { return c / 9; }
    public static int rank(int c) { return c % 9; }
    public static long bit(int c) { return 1L << c; }
    public static long suitMask(int s) { return 0x1FFL << 9 * s; }

    /** Aynı rütbedeki dört kart. */
    public static long rankMask(int r) { return 0x8040201L << r; }

    /** a kartını b kapatır mı? */
    public static boolean beats(int b, int a, int trump) {
        return b / 9 == a / 9 ? b % 9 > a % 9 : b / 9 == trump;
    }

    /** a kartını kapatabilen bütün kartlar. */
    public static long over(int a, int trump) {
        int s = a / 9, r = a % 9;
        long m = (0x1FFL & ~((2L << r) - 1)) << 9 * s;
        return s == trump ? m : m | suitMask(trump);
    }

    public static String name(int c) {
        return c < 0 ? "?" : new String[]{"6", "7", "8", "9", "10", "В", "Д", "К", "Т"}[c % 9] + "♣♦♥♠".charAt(c / 9);
    }

    public static String names(long m) {
        StringBuilder s = new StringBuilder();
        for (; m != 0; m &= m - 1) s.append(s.length() > 0 ? " " : "").append(name(Long.numberOfTrailingZeros(m)));
        return s.toString();
    }

    private Cards() { }
}
