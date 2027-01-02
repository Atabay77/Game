package satranc;

import java.io.*;
import java.util.Random;

/** Motoru, gücü sınırlanmış bir UCI motoruyla (ör. Stockfish) oynatır: <saniye> <bizim ms> <rakip Elo> <rakip ms> <ilk> [program] */
public class Kiyas {
    public static void main(String[] a) throws Exception {
        long until = System.nanoTime() + Long.parseLong(a[0]) * 1000000000L;
        Process p = new ProcessBuilder(a.length > 5 ? a[5] : "/usr/games/stockfish").redirectErrorStream(true).start();
        PrintWriter o = new PrintWriter(p.getOutputStream(), true);
        BufferedReader in = new BufferedReader(new InputStreamReader(p.getInputStream()));
        o.println("uci\nsetoption name UCI_LimitStrength value true\nsetoption name UCI_Elo value " + a[2] + "\nisready");
        while (!in.readLine().equals("readyok"));
        Engine e = new Engine(20);
        int w = 0, d = 0, l = 0;
        long depth = 0, n = 0;
        int[] q = new int[Pos.MAX];
        for (int g = Integer.parseInt(a[4]); System.nanoTime() < until; g++) {
            Pos b = Pos.start();
            StringBuilder s = new StringBuilder("position startpos moves");
            Random r = new Random(g / 2);
            for (int i = 0; i < 4; i++) { int k = b.legal(q), m = q[r.nextInt(k)]; b.play(m); s.append(' ').append(Pos.name(m)); }
            e.clear();
            o.println("ucinewgame");
            int res = 0;
            for (int i = 0; i < 300 && !b.draw(); i++) {
                int k = b.legal(q), m = 0;
                boolean me = b.stm == (g & 1);
                if (k == 0) { if (b.check()) res = me ? -1 : 1; break; }
                if (me) { m = e.go(b, Long.parseLong(a[1]), 60, Long.MAX_VALUE); depth += e.depth; n++; }
                else {
                    o.println(s + "\ngo movetime " + a[3]);
                    String t;
                    do t = in.readLine(); while (!t.startsWith("bestmove"));
                    for (int j = 0; j < k; j++) if (Pos.name(q[j]).equals(t.split(" ")[1])) m = q[j];
                }
                if (!b.play(m)) throw new Exception("geçersiz hamle " + Pos.name(m));
                s.append(' ').append(Pos.name(m));
            }
            if (res > 0) w++; else if (res < 0) l++; else d++;
        }
        o.println("quit");
        System.out.printf("Elo %s rakibe karşı +%d =%d -%d  %%%.0f  ortalama derinlik %.1f%n", a[2], w, d, l, 100 * (w + d / 2.) / (w + d + l), depth / (double) n);
    }
}
