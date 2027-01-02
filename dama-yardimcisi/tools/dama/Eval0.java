package dama;

/** Öğrenmenin ilk turu için elle yazılmış basit puan. */
public class Eval0 extends Eval {
    static final int[] MAN = {
        8, 6, 10, 4,
        0, 2, 2, 0,
        2, 5, 5, 3,
        5, 9, 9, 4,
        6, 11, 11, 7,
        9, 13, 13, 9,
        16, 18, 18, 16,
        0, 0, 0, 0};
    final int king;

    public Eval0(int rule) { king = rule == Gen.RUS ? 300 : 135; }

    @Override public int eval(int own, int opp, int kings) {
        int v = 3;
        for (int b = own & ~kings; b != 0; b &= b - 1) v += 100 + MAN[Integer.numberOfTrailingZeros(b)];
        for (int b = opp & ~kings; b != 0; b &= b - 1) v -= 100 + MAN[31 - Integer.numberOfTrailingZeros(b)];
        return v + king * (Integer.bitCount(own & kings) - Integer.bitCount(opp & kings));
    }
}
