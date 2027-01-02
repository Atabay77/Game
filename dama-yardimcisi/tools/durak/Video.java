package durak;

import java.awt.image.BufferedImage;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import javax.imageio.ImageIO;

/** Kayıttan çıkarılmış kareleri (f0001.png ...) okur ve yazar: java durak.Video <durak.bin> <kare klasörü> <ilk> <son> <adım> */
public class Video {
    static dama.Frame frame(File f, int w, int h) throws IOException {
        final BufferedImage im = ImageIO.read(f);
        final int W = w, H = h;
        final int[] d = new int[W * H]; // telefonun yarı boy karesi gibi
        java.awt.Graphics2D g;
        BufferedImage o = new BufferedImage(W, H, BufferedImage.TYPE_INT_RGB);
        g = o.createGraphics();
        g.setRenderingHint(java.awt.RenderingHints.KEY_INTERPOLATION, java.awt.RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(im, 0, 0, W, H, null);
        o.getRGB(0, 0, W, H, d, 0, W);
        dama.Frame r = new dama.Frame() { @Override public int rgb(int x, int y) { return d[y * W + x] & 0xFFFFFF; } };
        r.w = W;
        r.h = H;
        return r;
    }

    static String text(Look.View v) {
        if (!v.ok) return "oyun yok";
        StringBuilder s = new StringBuilder("el ");
        for (int c : v.hand) s.append(Cards.name(c)).append(' ');
        s.append(v.steady ? "" : "(oynuyor) ").append("| masa");
        for (int i = 0; i < 6; i++) if (v.slot[i] != null) { s.append(' ').append(i).append(':'); for (int c : v.slot[i]) s.append(Cards.name(c)).append(','); }
        return s + " | deste " + v.deck + " koz " + (v.trump < 0 ? "?" : "♣♦♥♠".charAt(v.trump)) + (v.trumpCard < 0 ? "" : Cards.name(v.trumpCard)) + " | " + new String[]{"-", "БЕРУ", "БИТО", "БЕРИ", "başka"}[v.button];
    }

    public static void main(String[] x) throws Exception {
        final byte[] bin = java.nio.file.Files.readAllBytes(new File(x[0]).toPath());
        int a = Integer.parseInt(x[2]), b = Integer.parseInt(x[3]), st = Integer.parseInt(x[4]);
        ExecutorService ex = Executors.newFixedThreadPool(4);
        final ThreadLocal<Look> look = ThreadLocal.withInitial(() -> { try { return Look.read(new ByteArrayInputStream(bin)); } catch (IOException e) { throw new RuntimeException(e); } });
        List<Future<String>> all = new ArrayList<>();
        for (int i = a; i <= b; i += st) {
            final File f = new File(x[1], String.format("f%04d.png", i));
            all.add(ex.submit(() -> { dama.Frame q = frame(f, 1170, 540); long t = System.nanoTime(); Look.View v = look.get().look(q); return text(v) + " | " + (System.nanoTime() - t) / 1000000 + " ms"; }));
        }
        String old = "";
        for (int i = 0; i < all.size(); i++) {
            String s = all.get(i).get(), k = s.substring(0, s.lastIndexOf('|'));
            if (!k.equals(old)) System.out.printf(Locale.ROOT, "%.1f %s%n", (a + i * st - 1) / 10., s);
            old = k;
        }
        ex.shutdown();
    }
}
