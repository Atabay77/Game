package satranc;

import dama.*;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.util.Random;

/** Baştan sona taklit oyun: ekranda taşlar kayar, kareler boyanır, ok ekranda durur; ok doğru anda ve doğru konumda mı? <oyun> <ilk> [orta | foto] (orta: oyun ortasından; foto: o da, görünüş telefonun iki kat büyük ekran görüntüsünden öğrenilir, dosyaya yazılıp okunur) */
public class Oyun {
    static Arrow arrow;
    static int st;

    public static void main(String[] a) throws Exception {
        int games = Integer.parseInt(a[0]), first = Integer.parseInt(a[1]), moves = 0, late = 0, wrong = 0, stuck = 0, won = 0, lost = 0, other = 0;
        boolean middle = a.length > 2;
        long wait = 0;
        for (int g = first; g < first + games; g++) {
            Random r = new Random(g);
            Ekran e = new Ekran(r);
            boolean white = r.nextBoolean();
            Pos p = Pos.start();
            arrow = null;
            Engine bot = new Engine(14);
            Coach c = new Coach(new Engine(16), new Helper.Output() {
                @Override public void board(Reader.Board b) { }
                @Override public void arrow(Arrow x) { arrow = x; }
                @Override public void state(int s) { st = s; }
            });
            c.thinkNodes = 4000;
            long now = 1000;
            int[] l = new int[Pos.MAX];
            if (middle) { // görünüş önceden bilinir, oyun ortasından bakılır
                byte[] s0 = Ekran.screen(p, white);
                boolean photo = a[2].equals("foto");
                c.eye = new Photo(Ekran.frame(photo ? Ekran.half(e.big(2).draw(s0), g % 2 == 0) : e.draw(s0))).chess;
                if (c.eye != null && photo) {
                    java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
                    c.eye.write(new java.io.DataOutputStream(o));
                    c.eye = Eye.read(new java.io.DataInputStream(new java.io.ByteArrayInputStream(o.toByteArray())));
                }
                if (c.eye == null) { System.out.println(g + " öğrenemedi"); continue; }
                for (int i = 0; i < 20 + g % 30; i++) { int n = p.legal(l); if (n == 0) break; int m = l[r.nextInt(n)]; p.play(m); e.mark1 = sc(Pos.from(m), white); e.mark2 = sc(Pos.to(m), white); }
            }
            boolean ok = true;
            int ply = 0;
            for (; ply < (middle ? 30 : 70) && p.legal(l) > 0 && !p.draw(); ply++) {
                boolean me = p.stm == 0 == white;
                byte[] at = Ekran.screen(p, white);
                long t0 = now;
                BufferedImage still = e.draw(at);
                for (int k = 0; k < (me ? 45 : 6 + r.nextInt(10)); k++) {
                    c.frame(frame(still), now += 70);
                    if (me && c.arrow() != null && java.util.Arrays.equals(c.pos.at, p.at)) break;
                }
                if (c.pos == null || !java.util.Arrays.equals(c.pos.at, p.at) || c.pos.stm != p.stm) { if (me) { System.out.println(g + " hamle " + ply + (me ? " ben" : " bot") + ": takip yok, durum " + st + " " + (c.pos == null ? "bilinmiyor" : "farklı") + " taş " + e.men + " tahta " + e.wood + " yazı " + e.font + " kare " + e.cell + diff(c, at, e)); ok = false; break; } }
                int m;
                if (me) {
                    if (c.arrow() == null) { System.out.println(g + " hamle " + ply + ": ok yok"); ok = false; break; }
                    wait += now - t0;
                    moves++;
                    m = 0;
                    int n = p.legal(l);
                    for (int i = 0; i < n; i++) if (Math.abs(arrow.x[0] - e.x - ((sc(Pos.from(l[i]), white) & 7) + .5f) * e.cell) < 4 && Math.abs(arrow.y[0] - e.y - ((sc(Pos.from(l[i]), white) >> 3) + .5f) * e.cell) < 4
                        && Math.abs(arrow.x[1] - e.x - ((sc(Pos.to(l[i]), white) & 7) + .5f) * e.cell) < 4 && Math.abs(arrow.y[1] - e.y - ((sc(Pos.to(l[i]), white) >> 3) + .5f) * e.cell) < 4 && (Pos.promo(l[i]) == 0 || Pos.promo(l[i]) == Pos.Q)) m = l[i];
                    if (m == 0) { System.out.println(g + " hamle " + ply + ": ok kurala uymuyor: " + Pos.name(c.pos == null ? 0 : c.engine.best) + " haklar " + c.pos.rights + " doğrusu " + p.rights + " geçerken " + c.pos.ep + " " + p.ep); wrong++; ok = false; break; }
                    if (r.nextInt(6) == 0) m = l[r.nextInt(n)]; // bazen başka hamle oynar
                } else m = r.nextInt(3) == 0 ? l[r.nextInt(p.legal(l))] : bot.go(p, 1 << 20, 3, 2000);
                int from = sc(Pos.from(m), white), to = sc(Pos.to(m), white);
                if (me) { // taşı seçer: kare boyanır, noktalar çıkar
                    int k1 = e.mark1;
                    e.mark1 = from;
                    e.dot = r.nextLong() & r.nextLong() & r.nextLong();
                    BufferedImage im = e.draw(at);
                    for (int k = r.nextInt(6); k >= 0; k--) c.frame(frame(im), now += 70);
                    e.mark1 = k1;
                    e.dot = 0;
                }
                int steps = 1 + r.nextInt(5);
                e.fly = from;
                for (int k = 1; k <= steps; k++) {
                    float q = k / (steps + 1f);
                    e.fx = e.x + ((from & 7) * (1 - q) + (to & 7) * q + .5f) * e.cell;
                    e.fy = e.y + ((from >> 3) * (1 - q) + (to >> 3) * q + .5f) * e.cell;
                    c.frame(frame(e.draw(at)), now += 70);
                }
                e.fly = -1;
                e.mark1 = from;
                e.mark2 = to;
                p.play(m);
            }
            if (!ok) stuck++;
            else if (p.legal(l) == 0 && p.check()) { if (p.stm == 0 == white) lost++; else won++; }
            else other++;
        }
        System.out.printf("%d oyun: takılan %d, kurala uymayan ok %d, %d hamlede ok; ortalama %.0f ms sonra; mat ettim %d, oldum %d, süren %d%n", games, stuck, wrong, moves, wait / (double) Math.max(1, moves), won, lost, other);
    }

    /** Ekranda duranla okunanın farkı. */
    static String diff(Coach c, byte[] at, Ekran e) {
        if (c.board == null) return " | tahta yok: ayrılık " + Reader.find(Ekran.frame(e.draw(at)), true);
        StringBuilder b = new StringBuilder(" | kalite " + Reader.check(Ekran.frame(e.draw(at)), c.board) + " yer " + c.board.x + "," + c.board.y + "," + c.board.cell + " doğrusu " + e.x + "," + e.y + "," + e.cell + " okunan:");
        for (int s = 0; c.last != null && s < 64; s++) if (c.last[s] != at[s]) b.append(" ").append(s).append("=").append(c.last[s]).append("(").append(at[s]).append(")");
        for (int s = 0; c.pos != null && s < 64; s++) if (c.pos.at[s] != at[c.screen(s)]) b.append(" bildiği ").append(c.screen(s)).append("=").append(c.pos.at[s]);
        return b + " boyalı " + e.mark1 + "," + e.mark2 + " yön " + (c.mine() ? "ben" : "rakip");
    }

    static int sc(int s, boolean white) { return white ? s ^ 56 : s ^ 7; }

    /** Ekrana okumuz da çizilir. */
    static Frame frame(BufferedImage im) {
        if (arrow == null) return Ekran.frame(im);
        final Frame f = Ekran.frame(im);
        final Arrow x = arrow;
        Frame o = new Frame() {
            @Override public int rgb(int a, int b) {
                float d = dist(x, a, b);
                return d < x.line ? 0x1E88FF : f.rgb(a, b);
            }
        };
        o.w = f.w; o.h = f.h;
        return o;
    }

    static float dist(Arrow x, float a, float b) {
        float dx = x.x[1] - x.x[0], dy = x.y[1] - x.y[0], t = Math.max(0, Math.min(1, ((a - x.x[0]) * dx + (b - x.y[0]) * dy) / (dx * dx + dy * dy)));
        float u = a - x.x[0] - t * dx, v = b - x.y[0] - t * dy;
        float ring = Math.abs((float) Math.hypot(a - x.x[0], b - x.y[0]) - x.ring) * 2;
        return Math.min((float) Math.hypot(u, v) * 2, ring);
    }
}
