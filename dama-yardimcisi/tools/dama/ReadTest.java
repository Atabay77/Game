package dama;

import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

/** Tek ekran görüntüsünü okur: java dama.ReadTest resim.png */
public class ReadTest {
    static Frame frame(BufferedImage im) {
        final int[] p = im.getRGB(0, 0, im.getWidth(), im.getHeight(), null, 0, im.getWidth());
        Frame f = new Frame() { public int rgb(int x, int y) { return p[y * w + x] & 0xFFFFFF; } };
        f.w = im.getWidth(); f.h = im.getHeight();
        return f;
    }

    static BufferedImage half(BufferedImage im) {
        BufferedImage r = new BufferedImage(im.getWidth() / 2, im.getHeight() / 2, BufferedImage.TYPE_INT_RGB);
        java.awt.Graphics2D g = r.createGraphics();
        g.setRenderingHint(java.awt.RenderingHints.KEY_INTERPOLATION, java.awt.RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(im, 0, 0, r.getWidth(), r.getHeight(), null);
        return r;
    }

    static String text(byte[] o) {
        StringBuilder b = new StringBuilder("me");
        for (int s = 0; s < 32; s++) if (o[s] == 1) b.append(' ').append(Rules.name(s));
        b.append(" | opp");
        for (int s = 0; s < 32; s++) if (o[s] == -1) b.append(' ').append(Rules.name(s));
        for (int s = 0; s < 32; s++) if (o[s] == Reader.UNSURE) b.append(" ?").append(Rules.name(s));
        return b.toString();
    }

    public static void main(String[] a) throws Exception {
        BufferedImage im = ImageIO.read(new File(a[0]));
        for (int z = 0; z < 2; z++) {
            Frame f = frame(z == 0 ? im : half(im));
            Reader.Board b = null;
            long t = 0;
            for (int i = 0; i < 5; i++) { t = System.nanoTime(); b = Reader.find(f); t = System.nanoTime() - t; }
            System.out.printf("%dx%d: arama %.0f ms%n", f.w, f.h, t / 1e6);
            if (b == null) { System.out.println("tahta yok"); continue; }
            System.out.printf("tahta x %.1f y %.1f kare %.2f ayna %b kalite %.1f%n", b.x, b.y, b.cell, b.mirror, b.quality);
            Reader.Look k = Reader.learn(f, b, null);
            System.out.printf("bos %06x benim %06x rakip %06x%n", k.wood, k.mine, k.opp);
            byte[] o = Reader.read(f, b, k, null);
            System.out.println(text(o));
            int g = (int) Reader.glow(f, b, k, o, null);
            System.out.print("oynayabilen:");
            for (int s = 0; s < 32; s++) if ((g >>> s & 1) != 0) System.out.print(" " + Rules.name(s));
            System.out.println();
            for (int who = 1; who >= -1; who -= 2) {
                int[] man = Reader.typical(f, b, o, who);
                StringBuilder q = new StringBuilder();
                for (int s = 0; s < 32; s++) if (o[s] == who) q.append(String.format(" %.1f", Reader.oddness(f, b, s, man, null)));
                System.out.println((who == 1 ? "benim" : "rakip") + " taslarin farki:" + q);
            }
        }
    }
}
