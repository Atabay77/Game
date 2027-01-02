package dama;

import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import javax.imageio.ImageIO;

/** Ekran görüntülerinde menüyü ve bitiş ekranını arar: java [-Dw=540] dama.EkranTani veri/ekran.bin <görüntüler> */
public class EkranTani {
    public static void main(String[] a) throws Exception {
        Screens s;
        try (InputStream in = new FileInputStream(a[0])) { s = Screens.read(in); }
        int w = Integer.getInteger("w", 540);
        for (int i = 1; i < a.length; i++) {
            BufferedImage im = ImageIO.read(new File(a[i]));
            final BufferedImage o = new BufferedImage(w, im.getHeight() * w / im.getWidth(), BufferedImage.TYPE_INT_RGB);
            Graphics2D g = o.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.drawImage(im, 0, 0, w, o.getHeight(), null);
            Frame f = new Frame() { @Override public int rgb(int x, int y) { return o.getRGB(x, y) & 0xFFFFFF; } };
            f.w = w;
            f.h = o.getHeight();
            s.find(f);
            long t = System.nanoTime();
            int k = s.find(f);
            System.out.printf("%s: %s %s, %.0f ms%n", new File(a[i]).getName(), new String[]{"-", "BİTİŞ", "MENÜ"}[k], k == 0 ? "" : String.format("%.0f,%.0f (%% ekranın %.1f,%.1f) benzerlik %.2f", s.x, s.y, 100 * s.x / f.w, 100 * s.y / f.h, s.sure), (System.nanoTime() - t) / 1e6);
        }
    }
}
