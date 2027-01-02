package satranc;

import dama.Frame;
import dama.Reader;
import java.awt.*;
import java.awt.font.GlyphVector;
import java.awt.geom.*;
import java.awt.image.BufferedImage;
import java.util.Random;

/** Taklit satranç ekranı: yazı tiplerindeki taşlarla, başka başka renk ve biçimlerde. */
public class Ekran {
    static final Font[] FONTS = {font("DejaVuSans.ttf", "dejavu"), font("FreeSerif.ttf", "freefont"), font("DejaVuSansMono.ttf", "dejavu")};
    static final int[][] WOOD = {{0xF0D9B5, 0xB58863}, {0xEEEED2, 0x769656}, {0xDEE3E6, 0x8CA2AD}, {0xE8D0A0, 0x7E4E3A}, {0xFFFFFF, 0xA0A0C8}, {0xC9C9C9, 0x6B6B6B}};
    static final int[][] MEN = {{0xFFFFFF, 0x202020}, {0xF8F4E0, 0x5A3A22}, {0xFFF1C8, 0xB01E22}, {0xE8E8E8, 0x3050A0}};

    static Font font(String f, String dir) {
        try { return Font.createFont(Font.TRUETYPE_FONT, new java.io.File("/usr/share/fonts/truetype/" + dir + "/" + f)).deriveFont(200f); } catch (Exception e) { throw new RuntimeException(e); }
    }

    int w = 540, h = 1170, wood, men, font;
    public float x, y, cell;
    float size;
    boolean letters, grain, shade;
    public int mark1 = -1, mark2 = -1; // son hamlenin kareleri
    long dot; // seçilebilir kare noktaları
    int fly = -1; // havadaki taş
    float fx, fy;
    boolean window;

    public Ekran(Random r) {
        wood = r.nextInt(WOOD.length); men = r.nextInt(MEN.length); font = r.nextInt(FONTS.length);
        cell = r.nextInt(3) == 0 ? 67.5f : 54 + r.nextFloat() * 12;
        x = (w - 8 * cell) / 2; y = 250 + r.nextFloat() * 250;
        size = .78f + r.nextFloat() * .16f;
        letters = r.nextBoolean(); grain = r.nextBoolean(); shade = r.nextBoolean();
    }

    /** Aynı ekranın k kat büyüğü (telefonda alınan ekran görüntüsü). */
    public Ekran big(int k) {
        Ekran e = new Ekran(new Random(0));
        e.w = w * k; e.h = h * k; e.wood = wood; e.men = men; e.font = font; e.x = x * k; e.y = y * k; e.cell = cell * k; e.size = size;
        e.letters = letters; e.grain = grain; e.shade = shade;
        return e;
    }

    /** Resmi yarıya küçültür (dört noktanın ortalaması ya da yalnız biri). */
    static BufferedImage half(BufferedImage a, boolean mean) {
        BufferedImage b = new BufferedImage(a.getWidth() / 2, a.getHeight() / 2, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < b.getHeight(); y++)
            for (int x = 0; x < b.getWidth(); x++) {
                int r = 0, g = 0, c = 0;
                for (int k = 0; k < 4; k++) { int v = a.getRGB(2 * x + (mean ? k & 1 : 0), 2 * y + (mean ? k >> 1 : 0)); r += v >> 16 & 255; g += v >> 8 & 255; c += v & 255; }
                b.setRGB(x, y, r / 4 << 16 | g / 4 << 8 | c / 4);
            }
        return b;
    }

    /** Ekrandaki sırayla 64 kare. */
    public BufferedImage draw(byte[] at) {
        BufferedImage im = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = im.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setPaint(new GradientPaint(0, 0, new Color(0x23303C), 0, h, new Color(0x3A2A40)));
        g.fillRect(0, 0, w, h);
        g.setColor(new Color(0xDDDDDD)); g.fillRoundRect(20, 60, 200, 60, 20, 20); g.fillRoundRect(20, h - 150, 120, 60, 20, 20);
        for (int s = 0; s < 64; s++) {
            int t = (s >> 3) + (s & 7) & 1;
            Rectangle2D q = new Rectangle2D.Float(x + (s & 7) * cell, y + (s >> 3) * cell, cell, cell);
            g.setColor(new Color(WOOD[wood][t])); g.fill(q);
            if (grain) { Random r = new Random(s); g.setClip(q); for (int i = 0; i < 9; i++) { g.setColor(new Color(0, 0, 0, 10 + r.nextInt(14))); float a = (float) (q.getX() + r.nextFloat() * cell); g.fill(new Rectangle2D.Float(a, (float) q.getY(), 1 + r.nextFloat() * 4, cell)); } g.setClip(null); }
            if (s == mark1 || s == mark2) { g.setColor(new Color(255, 235, 40, 110)); g.fill(q); }
            if (letters && (s & 7) == 0) { g.setColor(new Color(WOOD[wood][1 - t])); g.setFont(FONTS[0].deriveFont(.2f * cell)); g.drawString("" + (8 - (s >> 3)), (float) q.getX() + 2, (float) q.getY() + .2f * cell); }
            if (letters && s >= 56) { g.setColor(new Color(WOOD[wood][1 - t])); g.setFont(FONTS[0].deriveFont(.2f * cell)); g.drawString("" + (char) ('a' + (s & 7)), (float) q.getX() + .82f * cell, (float) q.getY() + .95f * cell); }
        }
        for (int s = 0; s < 64; s++) if (at[s] != Pos.NONE && s != fly) piece(g, at[s], x + ((s & 7) + .5f) * cell, y + ((s >> 3) + .5f) * cell);
        for (int s = 0; s < 64; s++) if ((dot >>> s & 1) != 0) { g.setColor(new Color(0, 0, 0, 60)); float r = .15f * cell; g.fill(new Ellipse2D.Float(x + ((s & 7) + .5f) * cell - r, y + ((s >> 3) + .5f) * cell - r, 2 * r, 2 * r)); }
        if (fly >= 0) piece(g, at[fly], fx, fy);
        if (window) { g.setColor(new Color(0xF4F4F4)); g.fillRoundRect(60, (int) (y + 2 * cell), w - 120, (int) (4 * cell), 30, 30); }
        g.dispose();
        return im;
    }

    private final BufferedImage[] sprite = new BufferedImage[12];

    /** Taş bir kez, 4 kat büyük çizilir; sonra küçültülüp yerine konur. */
    private void piece(Graphics2D g, int p, float cx, float cy) {
        int k = (int) (1.5f * cell) + 1, z = 4;
        if (sprite[p] == null) {
            sprite[p] = new BufferedImage(k * z, k * z, BufferedImage.TYPE_INT_ARGB);
            Graphics2D q = sprite[p].createGraphics();
            q.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            q.scale(z, z);
            shape(q, p, k / 2f, k / 2f);
            q.dispose();
            BufferedImage half = sprite[p];
            for (int w = k * z / 2; w >= k; w /= 2) {
                BufferedImage o = new BufferedImage(w, w, BufferedImage.TYPE_INT_ARGB);
                Graphics2D h = o.createGraphics();
                h.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                h.drawImage(half, 0, 0, w, w, null);
                h.dispose();
                half = o;
            }
            sprite[p] = half;
        }
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(sprite[p], AffineTransform.getTranslateInstance(cx - k / 2f, cy - k / 2f), null);
    }

    private void shape(Graphics2D g, int p, float cx, float cy) {
        GlyphVector v = FONTS[font].createGlyphVector(g.getFontRenderContext(), "" + (char) (0x265A + new int[]{5, 4, 3, 2, 1, 0}[p % 6]));
        Shape o = v.getOutline();
        Rectangle2D k = FONTS[font].createGlyphVector(g.getFontRenderContext(), "\u265A").getOutline().getBounds2D(), b = o.getBounds2D();
        double z = size * cell / k.getHeight();
        AffineTransform t = new AffineTransform();
        t.translate(cx, cy + size * cell / 2);
        t.scale(z, z);
        t.translate(-b.getCenterX(), -b.getMaxY());
        Shape s = t.createTransformedShape(o);
        Area full = new Area(); // deliklerin içi de taş
        PathIterator it = s.getPathIterator(null);
        Path2D part = null;
        float[] c = new float[6];
        for (; !it.isDone(); it.next()) {
            int q = it.currentSegment(c);
            if (q == PathIterator.SEG_MOVETO) { if (part != null) full.add(new Area(part)); part = new Path2D.Float(); part.moveTo(c[0], c[1]); }
            else if (q == PathIterator.SEG_LINETO) part.lineTo(c[0], c[1]);
            else if (q == PathIterator.SEG_QUADTO) part.quadTo(c[0], c[1], c[2], c[3]);
            else if (q == PathIterator.SEG_CUBICTO) part.curveTo(c[0], c[1], c[2], c[3], c[4], c[5]);
            else part.closePath();
        }
        full.add(new Area(part));
        int body = MEN[men][p / 6], line = p < 6 ? 0x303030 : 0xE0E0E0;
        if (shade) { g.setColor(new Color(0, 0, 0, 50)); g.translate(1.5, 2.5); g.fill(full); g.translate(-1.5, -2.5); }
        g.setPaint(new GradientPaint(0, (float) (cy - cell / 2), new Color(body), 0, (float) (cy + cell / 2), new Color(body).darker()));
        g.fill(full);
        Area in = new Area(full); in.subtract(new Area(s));
        g.setColor(new Color(line)); g.fill(in);
        g.setStroke(new BasicStroke(Math.max(1, cell / 40)));
        g.setColor(new Color(p < 6 ? 0x303030 : 0x101010)); g.draw(full);
    }

    static Frame frame(final BufferedImage im) {
        final int[] px = im.getRGB(0, 0, im.getWidth(), im.getHeight(), null, 0, im.getWidth());
        final int w = im.getWidth();
        Frame f = new Frame() { @Override public int rgb(int a, int b) { return px[b * w + a] & 0xFFFFFF; } };
        f.w = w; f.h = im.getHeight();
        return f;
    }

    public static byte[] screen(Pos p, boolean white) {
        byte[] r = new byte[64];
        for (int s = 0; s < 64; s++) r[s] = p.at[white ? s ^ 56 : s ^ 7];
        return r;
    }

    /** Öğrenme ve okuma denemesi: <görünüş sayısı> <ilk görünüş> [resim klasörü] */
    public static void main(String[] a) throws Exception {
        int looks = Integer.parseInt(a[0]), first = Integer.parseInt(a[1]), noboard = 0, nolearn = 0, wrong = 0, unsure = 0, cells = 0, ok = 0;
        long find = 0, read = 0;
        for (int i = first; i < first + looks; i++) {
            Random r = new Random(i);
            Ekran e = new Ekran(r);
            Pos p = Pos.start();
            boolean white = r.nextBoolean();
            BufferedImage im = e.draw(screen(p, white));
            if (a.length > 2 && i < 60) javax.imageio.ImageIO.write(im, "png", new java.io.File(a[2], "s" + i + ".png"));
            Frame f = frame(im);
            long t = System.nanoTime();
            Reader.Board b = Reader.find(f, true);
            find += System.nanoTime() - t;
            if (b == null || Math.abs(b.x - e.x) + Math.abs(b.y - e.y) + 8 * Math.abs(b.cell - e.cell) > 4) { noboard++; System.out.println(i + " tahta " + (b == null ? "yok" : b.x + "," + b.y + " " + b.cell + " doğrusu " + e.x + "," + e.y + " " + e.cell)); continue; }
            Eye eye = Eye.learn(f, b);
            if (eye == null) { nolearn++; System.out.println(i + " öğrenmedi: taş " + e.men + " tahta " + e.wood + " yazı " + e.font); continue; }
            ok++;
            int[] l = new int[Pos.MAX];
            for (int k = 0; k < 12; k++) {
                int n = p.legal(l);
                if (n == 0) break;
                int m = l[r.nextInt(n)];
                p.play(m);
                e.mark1 = white ? Pos.from(m) ^ 56 : Pos.from(m) ^ 7; e.mark2 = white ? Pos.to(m) ^ 56 : Pos.to(m) ^ 7;
                e.dot = k % 3 == 0 ? r.nextLong() & r.nextLong() & r.nextLong() : 0;
                byte[] want = screen(p, white);
                f = frame(e.draw(want));
                if (a.length > 2 && k == 11) javax.imageio.ImageIO.write(e.draw(want), "png", new java.io.File(a[2], "m" + i + ".png"));
                t = System.nanoTime();
                byte[] got = eye.read(f, b, null);
                read += System.nanoTime() - t;
                for (int s = 0; s < 64; s++) { cells++; if (got[s] == Eye.UNSURE) unsure++; else if (got[s] != want[s]) wrong++; }
            }
        }
        System.out.printf("%d görünüş: tahta bulunamadı %d, öğrenilemedi %d; %d karede yanlış %d, emin değil %d; bulma %.0f ms, okuma %.1f ms%n", looks, noboard, nolearn, cells, wrong, unsure, find / 1e6 / looks, read / 1e6 / Math.max(1, cells / 64));
    }
}
