package dama;

import java.io.DataInputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * Konum puanı: sırası gelen tarafın gözünden, 100 = bir taş.
 * Puanı kendi kendine oynanan oyunlardan öğrenilmiş tablolar verir (tools/dama/Train.java):
 * taş kalıpları (3 sütun x 4 satır = 12 kare, her kare boş / benim / rakip), damların yeri, taş sayısı.
 */
public class Eval {
    static final int P6 = 729, PN = P6 * P6;
    /** Alt / üst iki satırın 8 karesinden sol 3 (T0) ya da sağ 3 (T1) sütun, üçlük sayı olarak. */
    static final int[] T0 = new int[256], T1 = new int[256];

    static {
        for (int b = 0; b < 256; b++)
            for (int i = 0, p = 1; i < 6; i++, p *= 3) {
                int bit = i % 3 + (i / 3) * 4;
                if ((b >>> bit & 1) != 0) T0[b] += p;
                if ((b >>> bit + 1 & 1) != 0) T1[b] += p;
            }
    }

    /** Kalıp tabloları: [açılış A, B, C, son A, B, C], her biri PN boyunda, arka arkaya. */
    final short[] pat = new short[6 * PN];
    final short[] king = new short[64];
    final short[] mat = new short[13 * 13 * 16];

    static int matIndex(int om, int pm, int ok, int pk) {
        return ((om * 13 + pm) * 4 + Math.min(ok, 3)) * 4 + Math.min(pk, 3);
    }

    /** Taş çokken 256, 4 taşta 0. */
    static int phase(int pieces) { return pieces >= 24 ? 256 : pieces <= 4 ? 0 : (pieces - 4) * 256 / 20; }

    public int eval(int own, int opp, int kings) {
        int om = own & ~kings, pm = opp & ~kings, ok = own & kings, pk = opp & kings;
        int t = phase(Integer.bitCount(own | opp));
        int mg = 0, eg = 0;
        final int[] t0 = T0, t1 = T1;
        final short[] w = pat;
        int a = om, b = pm;
        int i0 = t0[a & 255] + 2 * t0[b & 255], i1 = t1[a & 255] + 2 * t1[b & 255];
        int m0 = t0[a >>> 8 & 255] + 2 * t0[b >>> 8 & 255], m1 = t1[a >>> 8 & 255] + 2 * t1[b >>> 8 & 255];
        int h0 = t0[a >>> 16 & 255] + 2 * t0[b >>> 16 & 255];
        int x = i0 + P6 * m0, y = PN + i1 + P6 * m1, z = 2 * PN + m0 + P6 * h0;
        mg += w[x] + w[y] + w[z];
        eg += w[x + 3 * PN] + w[y + 3 * PN] + w[z + 3 * PN];
        a = Integer.reverse(pm);
        b = Integer.reverse(om);
        i0 = t0[a & 255] + 2 * t0[b & 255];
        i1 = t1[a & 255] + 2 * t1[b & 255];
        m0 = t0[a >>> 8 & 255] + 2 * t0[b >>> 8 & 255];
        m1 = t1[a >>> 8 & 255] + 2 * t1[b >>> 8 & 255];
        h0 = t0[a >>> 16 & 255] + 2 * t0[b >>> 16 & 255];
        x = i0 + P6 * m0;
        y = PN + i1 + P6 * m1;
        z = 2 * PN + m0 + P6 * h0;
        mg -= w[x] + w[y] + w[z];
        eg -= w[x + 3 * PN] + w[y + 3 * PN] + w[z + 3 * PN];
        for (int k = ok; k != 0; k &= k - 1) {
            int s = Integer.numberOfTrailingZeros(k);
            mg += king[s];
            eg += king[s + 32];
        }
        for (int k = pk; k != 0; k &= k - 1) {
            int s = 31 - Integer.numberOfTrailingZeros(k);
            mg -= king[s];
            eg -= king[s + 32];
        }
        return (mg * t + eg * (256 - t) >> 8) + mat[matIndex(Integer.bitCount(om), Integer.bitCount(pm), Integer.bitCount(ok), Integer.bitCount(pk))];
    }

    /** Dosya: dam ve taş tabloları, sonra her kalıp tablosu için (atla, adet, değerler) dizisi. */
    public static Eval read(InputStream in) throws IOException {
        Eval e = new Eval();
        DataInputStream d = new DataInputStream(in);
        for (int i = 0; i < e.king.length; i++) e.king[i] = d.readShort();
        for (int i = 0; i < e.mat.length; i++) e.mat[i] = d.readShort();
        for (int i = 0; ; ) {
            int skip = d.readInt(), n = d.readUnsignedShort();
            if (n == 0) break;
            i += skip;
            for (int j = 0; j < n; j++) e.pat[i++] = d.readByte();
        }
        return e;
    }
}
