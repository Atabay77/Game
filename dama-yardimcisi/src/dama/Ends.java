package dama;

import java.io.DataInputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * Oyun sonu tabloları: tahtada en çok 4 taş kaldığında kesin sonuç ve kazanmaya kaç hamle kaldığı.
 * Değer: 0 = berabere, v > 0: sonuca v-1 yarım hamle var (v-1 tek: sırası gelen kazanır, çift: kaybeder).
 * Alma olan dizilişler tabloda yoktur (arama önce almayı oynar).
 */
public final class Ends {
    public static final int MAX_PIECES = 4;
    static final int[][] BIN = new int[33][4];
    final byte[][] tab = new byte[256][];

    static {
        for (int n = 0; n <= 32; n++) {
            BIN[n][0] = 1;
            for (int k = 1; k < 4; k++) BIN[n][k] = n == 0 ? 0 : BIN[n - 1][k - 1] + BIN[n - 1][k];
        }
    }

    static int key(int om, int ok, int pm, int pk) { return om | ok << 2 | pm << 4 | pk << 6; }

    static int size(int key) {
        return BIN[28][key & 3] * BIN[32][key >> 2 & 3] * BIN[28][key >> 4 & 3] * BIN[32][key >> 6 & 3];
    }

    static int rank(int bits) {
        int r = 0;
        for (int i = 1; bits != 0; bits &= bits - 1, i++) r += BIN[Integer.numberOfTrailingZeros(bits)][i];
        return r;
    }

    static int index(int own, int opp, int kings, int key) {
        int om = own & ~kings, ok = own & kings, pm = (opp & ~kings) >>> 4, pk = opp & kings;
        return ((rank(om) * BIN[32][key >> 2 & 3] + rank(ok)) * BIN[28][key >> 4 & 3] + rank(pm)) * BIN[32][key >> 6 & 3] + rank(pk);
    }

    /** İki tarafta da taş olmalı, toplam en çok 4. */
    public int probe(int own, int opp, int kings) {
        int key = key(Integer.bitCount(own & ~kings), Integer.bitCount(own & kings), Integer.bitCount(opp & ~kings), Integer.bitCount(opp & kings));
        return tab[key][index(own, opp, kings, key)] & 255;
    }

    /** Dosya: sırayla (anahtar, boy, içerik); bittiğinde 0. */
    public static Ends read(InputStream in) throws IOException {
        Ends e = new Ends();
        DataInputStream d = new DataInputStream(in);
        for (int k; (k = d.readUnsignedByte()) != 0; ) {
            e.tab[k] = new byte[size(k)];
            d.readFully(e.tab[k]);
        }
        return e;
    }
}
