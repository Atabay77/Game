package dama;

/** Ekranın bir karesi. */
public abstract class Frame {
    public int w, h;

    /** 0xRRGGBB; koordinatlar ekranın içinde olmalı. */
    public abstract int rgb(int x, int y);
}
