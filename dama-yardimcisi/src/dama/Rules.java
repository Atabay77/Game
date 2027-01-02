package dama;

import java.util.ArrayList;
import java.util.List;

/**
 * Kuralların yalın (yavaş) hali: hamlenin bütün yolunu verir. Ekranda ok çizmek, rakibin hamlesini tanımak
 * ve hızlı üreticiyi (Gen) sınamak için.
 */
public final class Rules {
    public static final int EMPTY = 0, MAN = 1, KING = 2; // benim: +, rakibin: -

    /** Bir hamle: path[0] = nereden, sonrakiler = konulan kareler. */
    public static final class Step {
        public final int[] path;
        public final int captured;
        public final boolean king;

        Step(int[] path, int captured, boolean king) {
            this.path = path;
            this.captured = captured;
            this.king = king;
        }

        public int from() { return path[0]; }
        public int to() { return path[path.length - 1]; }

        @Override public String toString() {
            StringBuilder b = new StringBuilder(name(path[0]));
            for (int i = 1; i < path.length; i++) b.append(captured != 0 ? ':' : '-').append(name(path[i]));
            return b.toString();
        }
    }

    public static int row(int s) { return s >> 2; }
    public static int col(int s) { return (s & 3) * 2 + (s >> 2 & 1); }
    public static String name(int s) { return "" + (char) ('a' + col(s)) + (char) ('1' + row(s)); }

    public static int square(int col, int row) {
        return col < 0 || row < 0 || col > 7 || row > 7 || (col + row) % 2 != 0 ? -1 : row * 4 + col / 2;
    }

    private static final int[][] DIRS = {{-1, 1}, {1, 1}, {-1, -1}, {1, -1}};

    /** Aşağıdan yukarı oynayan (artı işaretli) tarafın bütün geçerli hamleleri. */
    public static List<Step> legal(byte[] b, int rule) {
        boolean rus = rule == Gen.RUS;
        List<Step> out = new ArrayList<>();
        for (int s = 0; s < 32; s++)
            if (b[s] > 0) {
                byte p = b[s];
                b[s] = 0;
                jump(b, rule, p == KING, new int[]{s}, 0, out);
                b[s] = p;
            }
        if (!out.isEmpty()) return out;
        for (int s = 0; s < 32; s++) {
            if (b[s] <= 0) continue;
            boolean king = b[s] == KING;
            for (int[] d : DIRS) {
                if (!king && d[1] < 0) continue;
                for (int k = 1; k < 8; k++) {
                    int t = square(col(s) + k * d[0], row(s) + k * d[1]);
                    if (t < 0 || b[t] != 0) break;
                    out.add(new Step(new int[]{s, t}, 0, king || row(t) == 7));
                    if (!king || !rus) break;
                }
            }
        }
        return out;
    }

    /** Almaya devam edilebiliyorsa true. Alınan taşlar hamle bitene kadar tahtada kalır, iki kez alınmaz. */
    private static boolean jump(byte[] b, int rule, boolean king, int[] path, int cap, List<Step> out) {
        boolean rus = rule == Gen.RUS, back = rule != Gen.US;
        int s = path[path.length - 1];
        boolean any = false;
        for (int[] d : DIRS) {
            if (!king && !back && d[1] < 0) continue;
            int k = 1, max = king && rus ? 7 : 1, x = -1;
            for (; k <= max; k++) {
                x = square(col(s) + k * d[0], row(s) + k * d[1]);
                if (x < 0 || b[x] != 0) break;
            }
            if (k > max || x < 0 || b[x] >= 0 || (cap >>> x & 1) != 0) continue;
            List<int[]> ends = new ArrayList<>();
            boolean more = false;
            int taken = cap | 1 << x;
            for (int j = 1; j <= max; j++) {
                int t = square(col(x) + j * d[0], row(x) + j * d[1]);
                if (t < 0 || b[t] != 0) break;
                int[] next = java.util.Arrays.copyOf(path, path.length + 1);
                next[path.length] = t;
                any = true;
                boolean crowned = !king && row(t) == 7;
                if (crowned && !back) {
                    out.add(new Step(next, taken, true));
                    more = true; // bu yol bitti
                    continue;
                }
                if (jump(b, rule, king || crowned, next, taken, out)) more = true;
                else ends.add(next);
            }
            if (!more) for (int[] e : ends) out.add(new Step(e, taken, king || row(e[e.length - 1]) == 7));
        }
        return any;
    }

    /** Hamleyi oynar (tahta çevrilmez). */
    public static byte[] play(byte[] b, Step m) {
        byte[] r = b.clone();
        r[m.from()] = 0;
        for (int s = 0; s < 32; s++) if ((m.captured >>> s & 1) != 0) r[s] = 0;
        r[m.to()] = (byte) (m.king ? KING : MAN);
        return r;
    }

    /** Tahtayı öbür tarafın gözünden verir: 180 derece döner, renkler yer değiştirir. */
    public static byte[] flip(byte[] b) {
        byte[] r = new byte[32];
        for (int s = 0; s < 32; s++) r[31 - s] = (byte) -b[s];
        return r;
    }

    public static byte[] start() {
        byte[] b = new byte[32];
        for (int s = 0; s < 12; s++) {
            b[s] = MAN;
            b[31 - s] = -MAN;
        }
        return b;
    }

    public static int own(byte[] b) {
        int m = 0;
        for (int s = 0; s < 32; s++) if (b[s] > 0) m |= 1 << s;
        return m;
    }

    public static int opp(byte[] b) {
        int m = 0;
        for (int s = 0; s < 32; s++) if (b[s] < 0) m |= 1 << s;
        return m;
    }

    public static int kings(byte[] b) {
        int m = 0;
        for (int s = 0; s < 32; s++) if (b[s] == KING || b[s] == -KING) m |= 1 << s;
        return m;
    }
}
