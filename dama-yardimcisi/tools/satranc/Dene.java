package satranc;

import java.util.*;

/** perft: kuralları bilinen sayılarla denetler. hiz: aramayı ölçer. mac: iki ayarı karşılaştırır. */
public class Dene {
    static Pos fen(String f) {
        String[] a = f.split(" ");
        byte[] b = new byte[64];
        Arrays.fill(b, (byte) Pos.NONE);
        int r = 7, c = 0;
        for (char x : a[0].toCharArray())
            if (x == '/') { r--; c = 0; } else if (x <= '8') c += x - '0'; else b[r * 8 + c++] = (byte) "PNBRQKpnbrqk".indexOf(x);
        Pos p = Pos.of(b, a[1].equals("w") ? 0 : 1);
        p.rights = 0;
        for (char x : a[2].toCharArray()) if (x != '-') p.rights |= 1 << "KQkq".indexOf(x);
        p.ep = a[3].equals("-") ? 64 : a[3].charAt(0) - 'a' + 8 * (a[3].charAt(1) - '1');
        p.rehash();
        return p;
    }

    static long perft(Pos p, int d, int[][] l) {
        int n = p.legal(l[d]);
        if (d == 1) return n;
        long s = 0;
        for (int i = 0; i < n; i++) { p.play(l[d][i]); s += perft(p, d - 1, l); p.undo(); }
        return s;
    }

    public static void main(String[] a) {
        if (a[0].equals("perft")) {
            Object[][] t = {{"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -", 5, 4865609L}, {"r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -", 4, 4085603L},
                {"8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -", 6, 11030083L}, {"r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -", 5, 15833292L},
                {"rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -", 4, 2103487L}, {"r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - -", 4, 3894594L}};
            for (Object[] x : t) {
                Pos p = fen((String) x[0]);
                long k = p.key, n = perft(p, (Integer) x[1], new int[8][Pos.MAX]);
                int mg = p.mg;
                p.rehash();
                System.out.println((n == (Long) x[2] && k == p.key && mg == p.mg ? "DOĞRU " : "YANLIŞ ") + n + " " + x[0]);
            }
        } else if (a[0].equals("hiz")) {
            for (String f : new String[]{"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -", "r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P1B2/2PBPN2/PP1N1PPP/R2QK2R w KQ -", "8/8/4k3/3p4/3P1K2/8/6P1/8 w - -",
                "r1b1kb1r/pppp1ppp/5q2/4n3/3KP3/2N3PN/PPP4P/R1BQ1B1R b kq -", "2rr3k/pp3pp1/1nnqbN1p/3pN3/2pP4/2P3Q1/PPB4P/R4RK1 w - -", "4k3/8/8/8/8/8/8/4KQ2 w - -"}) {
                Engine e = new Engine(20);
                Pos p = fen(f);
                e.go(p, 1000, 60, Long.MAX_VALUE);
                System.out.printf("%s puan %d derinlik %d, %.2f M konum  %s%n", Pos.name(e.best), e.score, e.depth, e.nodes / 1e6, f);
            }
        } else if (a[0].equals("mac")) { // mac <saniye> <A düğüm> <B düğüm> <B en çok derinlik>
            long until = System.nanoTime() + Long.parseLong(a[1]) * 1000000000L;
            int w = 0, d = 0, l = 0, bad = 0;
            Engine x = new Engine(18), y = new Engine(18);
            for (int g = 0; System.nanoTime() < until; g++) {
                Random r = new Random(g / 2);
                Pos p = Pos.start();
                int[] q = new int[Pos.MAX];
                for (int i = 0; i < 8; i++) { int n = p.legal(q); if (n == 0) break; p.play(q[r.nextInt(n)]); }
                x.clear(); y.clear();
                int res = 0;
                for (int i = 0; i < 400; i++) {
                    if (p.draw()) break;
                    boolean me = p.stm == (g & 1);
                    Engine e = me ? x : y;
                    int m = e.go(p, 1 << 20, me ? 60 : Integer.parseInt(a[4]), Long.parseLong(a[me ? 2 : 3]));
                    if (m == 0) { if (p.check()) res = me ? -1 : 1; break; }
                    if (!p.play(m)) { bad++; break; }
                }
                if (res > 0) w++; else if (res < 0) l++; else d++;
            }
            System.out.printf("+%d =%d -%d geçersiz %d%n", w, d, l, bad);
        }
    }
}
