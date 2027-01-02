package dama;

import satranc.Eye;

/** Galeriden seçilen ekran görüntüsündeki oyunu tanır. Satrançta oyun yeni başlamış olmalı: taşların görünüşü ilk dizilişten öğrenilir. */
public final class Photo {
    /** Satranç tahtasıysa taşların görünüşü; değilse null. */
    public final Eye chess;
    /** Dama tahtası mı? Damada görünüş saklanmaz, program onu her oyunda ekrandan öğrenir. */
    public final boolean checkers;

    public Photo(Frame f) {
        Reader.Board b = Reader.find(f, true);
        chess = b == null ? null : Eye.learn(f, b);
        if (chess != null) chess.photo = true;
        checkers = chess == null && checkers(f);
    }

    private static boolean checkers(Frame f) {
        Reader.Board b = Reader.find(f);
        if (b == null) return false;
        for (int i = 0; i < 2; i++) {
            Reader.Look k = i == 0 ? Reader.known(f, b) : Reader.learn(f, b, null);
            if (k != null && Helper.sane(Reader.read(f, b, k, null))) return true;
        }
        return false;
    }
}
