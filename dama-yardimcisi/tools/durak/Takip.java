package durak;

import java.io.*;
import java.util.*;
import java.util.concurrent.*;

/** Kaydı baştan sona izler: java durak.Takip <durak.bin> <kare klasörü> <ilk> <son> */
public class Takip {
    public static void main(String[] x) throws Exception {
        final byte[] bin = java.nio.file.Files.readAllBytes(new File(x[0]).toPath());
        int a = Integer.parseInt(x[2]), b = Integer.parseInt(x[3]), part = 60;
        ExecutorService ex = Executors.newFixedThreadPool(4);
        List<Future<List<Look.View>>> all = new ArrayList<>();
        for (int i = a; i <= b; i += part) {
            final int p = i, q = Math.min(b + 1, i + part);
            all.add(ex.submit(() -> {
                Look l = Look.read(new ByteArrayInputStream(bin));
                List<Look.View> r = new ArrayList<>();
                for (int k = p; k < q; k++) r.add(l.look(Video.frame(new File(x[1], String.format("f%04d.png", k)), 1170, 540)));
                return r;
            }));
        }
        Game g = new Game();
        boolean asked = false;
        int i = a;
        for (Future<List<Look.View>> f : all)
            for (Look.View v : f.get()) {
                long now = i * 100L;
                boolean n = g.see(v, now), t = g.turn(now);
                if (n || t && !asked) System.out.printf(Locale.ROOT, "%.1f %s%s%n", (i - 1) / 10., g, t ? "  << SIRA BENDE" : "");
                asked = t;
                i++;
            }
        ex.shutdown();
    }
}
