package satranc;

import dama.Photo;
import java.awt.image.BufferedImage;
import java.io.File;

/** Resimlerdeki oyunu programın tanıdığı gibi tanır: <resim>... */
public class Foto {
    public static void main(String[] a) throws Exception {
        for (String s : a) {
            BufferedImage im = javax.imageio.ImageIO.read(new File(s));
            for (int side = Math.min(im.getWidth(), im.getHeight()); side >= 1000; side /= 2) im = Ekran.half(im, true);
            long t = System.nanoTime();
            Photo p = new Photo(Ekran.frame(im));
            System.out.println((p.chess != null ? "satranç " : p.checkers ? "dama    " : "yok     ") + (System.nanoTime() - t) / 1000000 + " ms  " + new File(s).getName());
        }
    }
}
