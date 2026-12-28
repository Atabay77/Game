package dama;

/** Oyunun üstüne çizilen ok: taşın çevresinde halka, gideceği yere kadar çizgi. Ölçüler ekran pikseli. */
public final class Arrow implements Reader.Mask {
    public final float[] x, y;
    /** Halkanın yarıçapı, çizgi kalınlığı, ok ucunun boyu. */
    public final float ring, line, head;
    private final float pad;

    public Arrow(Reader.Board b, int[] path, float pad) {
        x = new float[path.length];
        y = new float[path.length];
        for (int i = 0; i < path.length; i++) {
            x[i] = b.cx(path[i]);
            y[i] = b.cy(path[i]);
        }
        ring = .47f * b.cell;
        line = .13f * b.cell;
        head = .36f * b.cell;
        this.pad = pad;
        // çizgi taşın üstünü örtmesin: halkadan başlar
        float dx = x[1] - x[0], dy = y[1] - y[0], l = (float) Math.sqrt(dx * dx + dy * dy);
        startX = x[0] + dx / l * ring;
        startY = y[0] + dy / l * ring;
    }

    public final float startX, startY;

    /** Aynı ok, başka ölçekte (ekran görüntüsü küçültülmüş alınır). */
    @Override public boolean covers(float px, float py) {
        float dx = px - x[0], dy = py - y[0], d = (float) Math.sqrt(dx * dx + dy * dy);
        if (Math.abs(d - ring) < line * .75f + pad) return true;
        for (int i = 1; i < x.length; i++) {
            float ax = i == 1 ? startX : x[i - 1], ay = i == 1 ? startY : y[i - 1], vx = x[i] - ax, vy = y[i] - ay;
            float t = ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy);
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            float ex = px - ax - t * vx, ey = py - ay - t * vy, r = line * .75f + pad;
            if (ex * ex + ey * ey < r * r) return true;
        }
        int n = x.length - 1; // ok ucu
        float bx = x[n] - (n == 1 ? startX : x[n - 1]), by = y[n] - (n == 1 ? startY : y[n - 1]), l = (float) Math.sqrt(bx * bx + by * by);
        bx /= l;
        by /= l;
        float back = (x[n] + bx * head * .35f - px) * bx + (y[n] + by * head * .35f - py) * by, side = Math.abs((px - x[n]) * by - (py - y[n]) * bx);
        return back > -pad - line * .2f && back < head + pad + line * .2f && side < back * .6f + pad + line * .3f;
    }
}
