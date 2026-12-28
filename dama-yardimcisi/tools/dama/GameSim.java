package dama;

import java.awt.*;
import java.awt.geom.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.*;
import java.util.List;
import javax.imageio.ImageIO;

/**
 * Oyunun taklidi: kullanıcının gerçek ekran görüntüsünden kesilmiş tahta ve taşlarla, animasyonlu kareler üretir;
 * bütün zinciri (Helper) bu karelerle oynatır. Dam görünüşü bilinmediği için birkaç türlü denenir.
 *   java -Dveri=<us.eval rus.eval us.ends rus.ends klasörü> dama.GameSim <ekran.png> <us|rus> <oyun> <damTürü 0-5> <motor kuralı us|rus> [kare klasörü]
 *   -Dseed=n başka oyunlar, -Dbutton=true düğme hep tahtada, -Dhata=<dosya önü> hatada son kareyi kaydeder
 */
public class GameSim {
    static final float X0 = 88.5f, Y0 = 713.5f, C = 112.86f;
    static BufferedImage empty, emptyHalf; // taşsız ekran
    static BufferedImage[] man = new BufferedImage[2]; // 0 krem, 1 kırmızı
    static final int P = 128;

    public static void cut(BufferedImage im) {
        empty = copy(im);
        Graphics2D g = empty.createGraphics();
        // boş koyu kareler: d2 b4 d4 h4 a5 e5 g5 -> diğerlerinin üstüne
        int[] src = {5, 12, 13, 15, 16, 18, 19};
        for (int s = 0; s < 32; s++) {
            boolean is = false;
            for (int q : src) is |= q == s;
            if (is) continue;
            int q = src[s % src.length], in = 4;
            int sx = Math.round(X0 + Rules.col(q) * C) + in, sy = Math.round(Y0 + (7 - Rules.row(q)) * C) + in, n = Math.round(C) - 2 * in;
            int dx = Math.round(X0 + Rules.col(s) * C) + in, dy = Math.round(Y0 + (7 - Rules.row(s)) * C) + in;
            g.drawImage(im, dx, dy, dx + n, dy + n, sx, sy, sx + n, sy + n, null);
        }
        g.dispose();
        emptyHalf = new BufferedImage(540, 1170, BufferedImage.TYPE_INT_RGB);
        g = emptyHalf.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(empty, 0, 0, 540, 1170, null);
        g.dispose();
        for (int k = 0; k < 2; k++) {
            int s = k == 0 ? 7 : 25; // h2 krem, d... kırmızı (ışıksız taşlar)
            if (k == 1) s = 26;       // e7
            float cx = X0 + (Rules.col(s) + .5f) * C, cy = Y0 + (7 - Rules.row(s) + .5f) * C;
            BufferedImage p = new BufferedImage(P, P, BufferedImage.TYPE_INT_ARGB);
            for (int y = 0; y < P; y++)
                for (int x = 0; x < P; x++) {
                    float ox = x - P / 2f, oy = y - P / 2f;
                    double up = Math.hypot(ox, oy + 8.5), dn = Math.hypot(ox, oy - 1.5);
                    double d = Math.min(up, dn);
                    double a = Math.max(0, Math.min(1, 49.5 - d));
                    if (a <= 0) continue;
                    int c = im.getRGB(Math.round(cx + ox), Math.round(cy + oy)) & 0xFFFFFF;
                    p.setRGB(x, y, (int) (a * 255) << 24 | c);
                }
            man[k] = p;
        }
    }

    static BufferedImage copy(BufferedImage im) {
        BufferedImage r = new BufferedImage(im.getWidth(), im.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = r.createGraphics();
        g.drawImage(im, 0, 0, null);
        g.dispose();
        return r;
    }

    // ---- oyunun durumu ----
    public static class View {
        public byte[] b;             // benim gözümden
        public boolean meCream = true;
        int lastFrom = -1, lastTo = -1;
        public int glow;      // ışıklı taşlarım
        int moving = -1;      // hareket eden taşın karesi (b'de hâlâ orada)
        float mx, my;         // hareket eden taşın yeri (kare birimi)
        int fading;           // silinen taşlar
        float fade = 1;
        int selected = -1;
        int targets;          // seçilen taşın gidebileceği kareler
        int targetLook;       // 0 nokta, 1 bütün kare boyalı, 2 büyük daire
        Arrow arrow;
        int style;
        boolean covered;      // üstünde pencere
        float zoom = 1;       // açılışta büyüyerek gelir
        float bx = -1, by;    // programın yuvarlak düğmesi (yarı boy piksel)
    }

    static void crown(Graphics2D g, float cx, float cy, int style, boolean cream) {
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        float s = 22;
        Path2D p = new Path2D.Float();
        p.moveTo(cx - s, cy + s * .6); p.lineTo(cx - s, cy - s * .4); p.lineTo(cx - s * .45, cy + s * .05); p.lineTo(cx, cy - s * .75);
        p.lineTo(cx + s * .45, cy + s * .05); p.lineTo(cx + s, cy - s * .4); p.lineTo(cx + s, cy + s * .6); p.closePath();
        if (style == 0) { g.setColor(new Color(0xF2B632)); g.fill(p); g.setColor(new Color(0x9A6A10)); g.setStroke(new BasicStroke(2)); g.draw(p); }
        if (style == 1) { g.setColor(cream ? new Color(0xC9B98A) : new Color(0xFFD9D9)); g.fill(p); }
        if (style == 3) { g.setColor(new Color(0x40000000, true)); g.fill(p); g.setColor(cream ? new Color(0xE8DDA8) : new Color(0xA62A30)); g.setStroke(new BasicStroke(3)); g.draw(p); }
        if (style == 5) { // taşın çoğunu örten altın kapak: rengi yanlış okunur
            g.setColor(new Color(0xF2B632)); g.fill(new Ellipse2D.Float(cx - 36, cy - 36, 72, 72));
            g.setColor(new Color(0x9A6A10)); g.fill(p);
        }
        if (style == 4) { g.setColor(new Color(0xF2B632)); g.setStroke(new BasicStroke(8)); g.draw(new Ellipse2D.Float(cx - 26, cy - 26, 52, 52)); }
    }

    static void piece(Graphics2D g, float cx, float cy, boolean cream, boolean king, int style, float alpha) {
        Composite old = g.getComposite();
        if (alpha < 1) g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, Math.max(0, alpha)));
        BufferedImage im = man[cream ? 0 : 1];
        g.drawImage(im, Math.round(cx - P / 2f), Math.round(cy - P / 2f), null);
        if (king) {
            if (style == 2) g.drawImage(im, Math.round(cx - P / 2f), Math.round(cy - P / 2f) - 13, null); // üst üste iki taş
            else crown(g, cx, cy - 8, style, cream);
        }
        g.setComposite(old);
    }

    public static void draw(BufferedImage t, View v) {
        Graphics2D g = t.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        if (v.zoom != 1) {
            g.setColor(new Color(0xD8691E));
            g.fillRect(0, 0, 540, 1170);
            g.translate(270 * (1 - v.zoom), 700 * (1 - v.zoom));
            g.scale(v.zoom, v.zoom);
        }
        g.drawImage(emptyHalf, 0, 0, null);
        g.scale(.5, .5);
        for (int s = 0; s < 32; s++) {
            float x = X0 + Rules.col(s) * C, y = Y0 + (7 - Rules.row(s)) * C, cx = x + C / 2, cy = y + C / 2;
            if (s == v.lastFrom || s == v.lastTo) {
                g.setColor(new Color(0x40F0C030, true));
                g.fill(new Rectangle2D.Float(x + 2, y + 2, C - 4, C - 4));
            }
            if (s == v.lastFrom && v.b[s] == 0) {
                g.setColor(new Color(0xE8BE55));
                g.setStroke(new BasicStroke(6));
                g.draw(new Ellipse2D.Float(cx - 38.5f, cy - 38.5f, 77, 77));
            }
            if (s == v.lastTo && v.b[s] != 0) { g.setColor(new Color(0xD8C050)); g.fill(new Ellipse2D.Float(cx - 51, cy - 47, 102, 102)); }
            if ((v.glow >>> s & 1) != 0 && s != v.moving) {
                g.setPaint(new RadialGradientPaint(cx, cy + 6, 62, new float[]{.6f, 1}, new Color[]{new Color(190, 150, 30, 230), new Color(190, 150, 30, 0)}));
                g.fill(new Ellipse2D.Float(cx - 62, cy - 40, 124, 104));
            }
            if ((v.targets >>> s & 1) != 0) {
                g.setColor(v.targetLook == 1 ? new Color(230, 200, 60, 150) : new Color(255, 225, 110, 220));
                if (v.targetLook == 1) g.fill(new Rectangle2D.Float(x + 1, y + 1, C - 2, C - 2));
                else { float q = v.targetLook == 0 ? 17 : 40; g.fill(new Ellipse2D.Float(cx - q, cy - q, 2 * q, 2 * q)); }
            }
            if (s == v.selected) { g.setColor(new Color(0xFFE070)); g.setStroke(new BasicStroke(5)); g.draw(new Ellipse2D.Float(cx - 53, cy - 55, 106, 106)); }
        }
        for (int s = 0; s < 32; s++) {
            if (v.b[s] == 0 || s == v.moving) continue;
            float cx = X0 + (Rules.col(s) + .5f) * C, cy = Y0 + (7 - Rules.row(s) + .5f) * C;
            piece(g, cx, cy, v.b[s] > 0 == v.meCream, Math.abs(v.b[s]) == 2, v.style, (v.fading >>> s & 1) != 0 ? v.fade : 1);
        }
        if (v.moving >= 0) piece(g, X0 + (v.mx + .5f) * C, Y0 + (7 - v.my + .5f) * C, v.b[v.moving] > 0 == v.meCream, Math.abs(v.b[v.moving]) == 2, v.style, 1);
        if (v.bx > 0) {
            g.setColor(v.arrow == null ? new Color(0x2B211C) : new Color(0x1477F8));
            g.fill(new Ellipse2D.Float(2 * v.bx - 64, 2 * v.by - 64, 128, 128));
            g.setColor(Color.WHITE); g.setStroke(new BasicStroke(5)); g.draw(new Ellipse2D.Float(2 * v.bx - 62, 2 * v.by - 62, 124, 124));
            g.setStroke(new BasicStroke(9)); g.draw(new Line2D.Float(2 * v.bx - 20, 2 * v.by + 20, 2 * v.bx + 20, 2 * v.by - 20));
        }
        if (v.arrow != null) { g.scale(2, 2); arrow(g, v.arrow); g.scale(.5, .5); }
        if (v.covered) { g.setColor(new Color(0xEE303030, true)); g.fill(new RoundRectangle2D.Float(120, 850, 840, 620, 40, 40)); g.setColor(Color.WHITE); g.fill(new RoundRectangle2D.Float(180, 1300, 720, 110, 30, 30)); }
        g.dispose();
    }

    /** Programın çizdiği ok (Android tarafındaki çizimin aynısı), ekran görüntüsüne %80 saydamlıkla girer. */
    static void arrow(Graphics2D g, Arrow a) {
        Composite old = g.getComposite();
        if (a != layerOf) { layerOf = a; layer = paint(a); }
        g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, .8f));
        g.drawImage(layer, 0, 0, null);
        g.setComposite(old);
    }

    static Arrow layerOf;
    static BufferedImage layer;

    static BufferedImage paint(Arrow a) {
        BufferedImage l = new BufferedImage(540, 1170, BufferedImage.TYPE_INT_ARGB);
        Graphics2D q = l.createGraphics();
        q.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        Path2D p = new Path2D.Float();
        p.moveTo(a.startX, a.startY);
        int n = a.x.length - 1;
        for (int i = 1; i <= n; i++) p.lineTo(a.x[i], a.y[i]);
        float bx = a.x[n] - (n == 1 ? a.startX : a.x[n - 1]), by = a.y[n] - (n == 1 ? a.startY : a.y[n - 1]), len = (float) Math.hypot(bx, by);
        bx /= len; by /= len;
        float tx = a.x[n] + bx * a.head * .35f, ty = a.y[n] + by * a.head * .35f, wx = tx - bx * a.head, wy = ty - by * a.head;
        Path2D h = new Path2D.Float();
        h.moveTo(tx, ty); h.lineTo(wx - by * a.head * .6f, wy + bx * a.head * .6f); h.lineTo(wx + by * a.head * .6f, wy - bx * a.head * .6f); h.closePath();
        Shape ring = new Ellipse2D.Float(a.x[0] - a.ring, a.y[0] - a.ring, 2 * a.ring, 2 * a.ring);
        for (int pass = 0; pass < 2; pass++) {
            q.setColor(pass == 0 ? Color.WHITE : new Color(0x1477F8));
            q.setStroke(new BasicStroke(pass == 0 ? a.line * 1.45f : a.line, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            q.draw(p); q.draw(ring);
            if (pass == 0) { q.setStroke(new BasicStroke(a.line * .45f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND)); q.draw(h); }
            q.fill(h);
        }
        q.dispose();
        return l;
    }

    // ---- zaman çizelgesi ----
    final boolean rules, helperRules;
    final Random r;
    final View v = new View();
    final BufferedImage half = new BufferedImage(540, 1170, BufferedImage.TYPE_INT_RGB);
    final Helper h;
    Arrow shown;
    final ArrayDeque<Object[]> lag = new ArrayDeque<>(); // ok ekranda gecikmeli görünür / kaybolur
    long now = 0, busy = 0;
    int frames = 0, state = -1;
    static File dump;
    static final boolean TRACE = Boolean.getBoolean("trace");
    static int dumped;
    String err;

    GameSim(boolean rules, boolean helperRules, Engine[] es, long seed, int style) {
        this.rules = rules;
        this.helperRules = helperRules;
        r = new Random(seed);
        v.style = style;
        h = new Helper(es, new Helper.Output() {
            public void board(Reader.Board b) { // düğme tahtanın üstündeyse kaçar, ekranda biraz sonra görünür
                if (v.bx < 0) return;
                cx = 500; cy = 860;
                lag.add(new Object[]{now + 60 + r.nextInt(150), new float[]{cx, cy}});
            }
            public void arrow(Arrow a) {
                if (a != null) busy = now + (r.nextInt(8) == 0 ? 0 : 600); // telefonda düşünürken kare okunmaz
                shown = a;
                if (TRACE) System.out.println(now + " ok " + (a == null ? "gizle" : Math.round(a.x[0]) + "," + Math.round(a.y[0])));
                lag.add(new Object[]{Math.max(now, busy) + 80, a});
            }
            public void state(int s) { state = s; if (TRACE) System.out.println(now + " durum " + s); }
        });
        h.tracker.rus = helperRules;
        h.thinkMillis = 60000;
        h.thinkNodes = 20000; // hep aynı oyun çıksın diye süre değil düğüm sınırı
        for (Engine e : es) e.clear();
    }

    float cx, cy; // düğmenin programın bildiği yeri (ekrandaki v.bx, v.by biraz geriden gelir)

    /** Yuvarlak düğme önce tahtanın üstünde duruyor. */
    void button(float x, float y) {
        v.bx = cx = x;
        v.by = cy = y;
        h.cover = new Reader.Mask() {
            public boolean covers(float px, float py) { return (px - cx) * (px - cx) + (py - cy) * (py - cy) < 34 * 34; }
        };
    }

    /** Kullanıcı düğmeyi tahtanın üstünden geçirir; bırakınca düğme tahtadan çekilir. */
    void drag() {
        float ax = 44 + r.nextInt(452), ay = 356 + r.nextInt(452);
        for (float t = 0; t <= 1; t += .1f) {
            cx = 500 + (ax - 500) * t; cy = 860 + (ay - 860) * t;
            lag.add(new Object[]{now + 80, new float[]{cx, cy}});
            tick();
        }
        wait(r.nextInt(600));
        cx = 500; cy = 860;
        lag.add(new Object[]{now + 80, new float[]{cx, cy}});
    }

    /** Bir kare ilerle (~70 ms). */
    void tick() {
        now += 60 + r.nextInt(30);
        for (Iterator<Object[]> i = lag.iterator(); i.hasNext(); ) {
            Object[] e = i.next();
            if ((long) e[0] > now) continue;
            i.remove();
            if (e[1] instanceof float[]) { v.bx = ((float[]) e[1])[0]; v.by = ((float[]) e[1])[1]; }
            else v.arrow = (Arrow) e[1];
        }
        draw(half, v);
        final int[] px = ((java.awt.image.DataBufferInt) half.getRaster().getDataBuffer()).getData();
        Frame f = new Frame() { public int rgb(int x, int y) { return px[y * w + x] & 0xFFFFFF; } };
        f.w = 540; f.h = 1170;
        if (now >= busy) h.frame(f, now);
        frames++;
        if (dump != null && dumped < 400) try { ImageIO.write(half, "png", new File(dump, String.format("k%04d.png", dumped++))); } catch (IOException e) { throw new RuntimeException(e); }
    }

    void wait(int ms) { for (long t = now + ms; now < t; ) tick(); }

    /** Hamleyi animasyonla oynar; b benim gözümden, m oynayanın gözünden. */
    void animate(Rules.Step m, boolean mine) {
        int[] path = m.path.clone();
        int cap = m.captured;
        if (!mine) { for (int i = 0; i < path.length; i++) path[i] = 31 - path[i]; cap = Integer.reverse(cap); }
        v.glow = 0;
        if (mine && r.nextInt(2) == 0) { // taşı seçti, gideceği kareler yandı; bazen uzun düşünür
            v.selected = path[0];
            for (Rules.Step k : Rules.legal(v.b.clone(), rules)) if (k.from() == path[0]) v.targets |= 1 << k.path[1];
            wait(r.nextInt(5) == 0 ? 2500 : 120 + r.nextInt(400));
            v.selected = -1;
            v.targets = 0;
        }
        v.lastFrom = v.lastTo = -1;
        v.moving = path[0];
        boolean removeEach = r.nextBoolean();
        int left = cap;
        for (int i = 1; i < path.length; i++) {
            float ax = Rules.col(path[i - 1]), ay = Rules.row(path[i - 1]), bx = Rules.col(path[i]), by = Rules.row(path[i]);
            int dur = 150 + r.nextInt(200);
            for (long t0 = now; now < t0 + dur; ) {
                float t = Math.min(1, (now - t0 + 40) / (float) dur);
                v.mx = ax + (bx - ax) * t; v.my = ay + (by - ay) * t;
                tick();
            }
            v.mx = bx; v.my = by;
            if (removeEach) for (int s = 0; s < 32; s++) if ((left >>> s & 1) != 0) { // üstünden geçileni hemen sil
                float px = Rules.col(s), py = Rules.row(s);
                if (Math.abs((px - ax) * (by - ay) - (py - ay) * (bx - ax)) < .01 && px >= Math.min(ax, bx) && px <= Math.max(ax, bx) && py >= Math.min(ay, by) && py <= Math.max(ay, by)) { v.b[s] = 0; left &= ~(1 << s); }
            }
            if (i < path.length - 1 && r.nextInt(3) == 0) wait(60 + r.nextInt(120));
        }
        int from = path[0], to = path[path.length - 1];
        byte p = v.b[from];
        v.b[from] = 0;
        v.b[to] = p;
        v.moving = -1;
        if (left != 0) { // kalanlar solarak kaybolur
            v.fading = left;
            for (v.fade = 1; v.fade > 0; v.fade -= .3f) tick();
            for (int s = 0; s < 32; s++) if ((left >>> s & 1) != 0) v.b[s] = 0;
            v.fading = 0;
        }
        if (m.king && Math.abs(v.b[to]) == 1) { if (r.nextBoolean()) wait(150); v.b[to] *= 2; }
        v.lastFrom = from;
        v.lastTo = to;
    }

    /** Aynı yardımcıyla ikinci oyun: bitiş penceresi, sonra yeni diziliş (renkler değişebilir). */
    void next() {
        v.covered = true;
        wait(1200);
        v.lastFrom = v.lastTo = -1;
        v.b = Rules.start();
        v.covered = false;
    }

    /** Bir oyun; hata yoksa null. stat: [hamle, doğru okunan, geç kalan ms toplamı, kural değişimi, kazanç...] */
    String play(long[] stat, boolean glow, boolean cream, int startAt) {
        v.meCream = cream;
        byte[] b = Rules.start();
        boolean mine = cream;
        // startAt: oyunun ortasından başlama
        for (int i = 0; i < startAt; i++) {
            byte[] q = mine ? b : Rules.flip(b);
            List<Rules.Step> l = Rules.legal(q.clone(), rules);
            if (l.isEmpty()) return null;
            byte[] n = Rules.play(q, l.get(r.nextInt(l.size())));
            b = mine ? n : Rules.flip(n);
            mine = !mine;
        }
        if (startAt > 0 && !mine) return null;
        v.b = b.clone();
        if (startAt == 0) for (v.zoom = .7f; v.zoom < 1; v.zoom += .01f + r.nextFloat() * .06f) tick();
        v.zoom = 1;
        for (int ply = 0; ply < 160; ply++) {
            byte[] q = mine ? v.b.clone() : Rules.flip(v.b);
            List<Rules.Step> l = Rules.legal(q.clone(), rules);
            int own = 0, opp = 0;
            for (byte x : v.b) if (x > 0) own++; else if (x < 0) opp++;
            if (l.isEmpty() || own == 0 || opp == 0) { stat[mine ? 5 : 4]++; return null; }
            Rules.Step m;
            if (mine) {
                v.glow = 0;
                if (glow) for (Rules.Step s : l) v.glow |= 1 << s.from();
                long t0 = now;
                boolean had = false;
                while (now - t0 < 6000) { // yardımcı doğru konumda bir hamle göstersin
                    tick();
                    if (good()) { had = true; break; }
                }
                stat[0]++;
                if (!had) return "hamle gelmedi, " + where(ply);
                stat[2] += now - t0;
                Rules.Step best = null;
                for (Rules.Step s : l) if (at(s.path[0], 0) && at(s.path[s.path.length - 1], shown.x.length - 1) && s.path.length == shown.x.length) best = s;
                if (best == null) {
                    if (h.tracker.rus == rules) return "gösterilen hamle geçersiz: " + show(v.b);
                    stat[3]++; // yanlış kural sanılıyor: kullanıcı başka hamle oynar
                    best = l.get(r.nextInt(l.size()));
                }
                stat[1]++;
                m = best;
                wait(200 + r.nextInt(900));
                if (r.nextInt(25) == 0) { // üstünde pencere açılıp kapandı
                    v.covered = true; wait(900); v.covered = false;
                    if (!back()) return "pencere kapanınca ok gelmedi, " + where(ply);
                }
                if (r.nextInt(25) == 0) { // kullanıcı «baştan bak»a dokundu
                    h.again(now);
                    if (!back()) return "baştan bakınca ok gelmedi, " + where(ply);
                }
                if (v.bx > 0 && r.nextInt(8) == 0) drag();
            } else {
                m = l.get(r.nextInt(l.size()));
                // oyunun bilgisayarı: alma varsa en çok alanı, yoksa rastgele
                for (Rules.Step s : l) if (Integer.bitCount(s.captured) > Integer.bitCount(m.captured)) m = s;
                wait(r.nextInt(4) == 0 ? 30 : 200 + r.nextInt(700));
            }
            byte[] want = Rules.play(q, m);
            animate(m, mine);
            if (!mine) want = Rules.flip(want);
            if (!Arrays.equals(want, v.b)) return "taklit hatası";
            mine = !mine;
        }
        stat[6]++;
        return null;
    }

    /** Ok ekranda ve doğru konum için mi? */
    boolean good() { return v.arrow != null && v.arrow == shown && h.tracker.ready() && h.tracker.turn() == 1 && Arrays.equals(h.tracker.board(), v.b); }

    /** Ok kaybolduktan sonra kendiliğinden geri geliyor mu? */
    boolean back() {
        wait(200);
        for (long t0 = now; now - t0 < 4000; tick()) if (good()) return true;
        return false;
    }

    String where(int ply) {
        return "yarım hamle " + ply + " tahta " + show(v.b) + " yardımcı " + (h.tracker.ready() ? show(h.tracker.board()) + " sıra " + h.tracker.turn() : "boş") + " durum " + state + " kural " + h.tracker.rus + " okunan " + (h.read == null ? "yok" : show(h.read));
    }

    boolean at(int s, int i) {
        float cx = (X0 + (Rules.col(s) + .5f) * C) / 2, cy = (Y0 + (7 - Rules.row(s) + .5f) * C) / 2;
        return Math.hypot(shown.x[i] - cx, shown.y[i] - cy) < 8;
    }

    static String show(byte[] b) {
        StringBuilder o = new StringBuilder();
        for (int s = 0; s < 32; s++) if (b[s] != 0) o.append(b[s] > 0 ? "+" : "-").append(Math.abs(b[s]) == 2 ? "D" : "").append(Rules.name(s)).append(' ');
        return o.toString().trim();
    }

    public static void main(String[] a) throws Exception {
        cut(ImageIO.read(new File(a[0])));
        boolean rules = a[1].equals("rus"), hr = a[4].equals("rus");
        int games = Integer.parseInt(a[2]), style = Integer.parseInt(a[3]);
        if (a.length > 5) { dump = new File(a[5]); dump.mkdirs(); }
        long[] st = new long[8];
        int bad = 0;
        long fr = 0, t0 = System.nanoTime();
        String veri = System.getProperty("veri") + "/";
        Engine[] es = new Engine[2];
        for (int i = 0; i < 2; i++) {
            Eval ev; Ends en;
            try (InputStream in = new BufferedInputStream(new FileInputStream(veri + (i == 0 ? "us" : "rus") + ".eval"))) { ev = Eval.read(in); }
            try (InputStream in = new BufferedInputStream(new FileInputStream(veri + (i == 0 ? "us" : "rus") + ".ends"))) { en = Ends.read(in); }
            es[i] = new Engine(i == 1, ev, en, 18);
        }
        int only = Integer.getInteger("only", -1);
        for (int i = 0; i < games; i++) {
            if (only >= 0 && i != only) continue;
            GameSim s = new GameSim(rules, hr, es, 100 + i + style * 1000 + Integer.getInteger("seed", 0) * 100000L, style);
            if (i % 3 == 1 || Boolean.getBoolean("button")) s.button(44 + s.r.nextInt(452), 356 + s.r.nextInt(452));
            s.v.targetLook = i % 3;
            String e = s.play(st, i % 3 != 2, i % 4 != 3, i % 5 == 4 ? 20 : 0);
            if (e == null && i % 2 == 1) { // arka arkaya ikinci oyun
                s.next();
                e = s.play(st, i % 3 != 2, i % 4 == 3, 0); // taş renkleri değişti
                if (e != null) e = "2. oyun " + e;
            }
            fr += s.frames;
            if (e != null && System.getProperty("hata") != null) ImageIO.write(s.half, "png", new File(System.getProperty("hata") + "_" + a[1] + style + "_" + i + ".png"));
            if (e != null) { bad++; System.out.println("oyun " + i + (s.v.bx > 0 ? " (düğme tahtada)" : "") + ": " + e); }
        }
        System.out.printf("%s, dam türü %d, yardımcı %s başladı: %d oyun, hatalı %d, hamlem %d, doğru %d, rakip oynadıktan oka kadar ortalama %.0f ms, yanlış kural yüzünden geçersiz ok %d, kazanılan %d, kaybedilen %d, uzayan %d, kare %d, %.0f sn%n",
            a[1], style, a[4], games, bad, st[0], st[1], st[2] / (double) Math.max(1, st[0]), st[3], st[4], st[5], st[6], fr, (System.nanoTime() - t0) / 1e9);
    }
}
