package dama.yardimci;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.view.View;
import dama.Arrow;

/** Oyunun üstündeki mavi ok. Ölçüler Arrow'dan gelir; okuyucu aynı yerleri görmezden gelir. */
final class ArrowView extends View {
    static final int BLUE = 0xFF1477F8;
    private final Paint line = new Paint(Paint.ANTI_ALIAS_FLAG), fill = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path way = new Path(), head = new Path();
    private final int[] at = new int[2];
    private Arrow arrow;
    private float scale = 1;

    ArrowView(Context c) {
        super(c);
        line.setStyle(Paint.Style.STROKE);
        line.setStrokeCap(Paint.Cap.ROUND);
        line.setStrokeJoin(Paint.Join.ROUND);
    }

    /** Okun ölçüleri küçültülmüş ekran görüntüsündendir; scale gerçek ekrana çevirir. */
    void show(Arrow a, float scale) {
        arrow = a;
        this.scale = scale;
        setVisibility(a == null ? GONE : VISIBLE);
        invalidate();
    }

    @Override protected void onDraw(Canvas c) {
        Arrow a = arrow;
        if (a == null) return;
        getLocationOnScreen(at); // pencere ekranın tam köşesinden başlamıyor olabilir
        c.save();
        c.translate(-at[0], -at[1]);
        c.scale(scale, scale);
        int n = a.x.length - 1;
        way.rewind();
        way.moveTo(a.startX, a.startY);
        for (int i = 1; i <= n; i++) way.lineTo(a.x[i], a.y[i]);
        float bx = a.x[n] - (n == 1 ? a.startX : a.x[n - 1]), by = a.y[n] - (n == 1 ? a.startY : a.y[n - 1]);
        float len = (float) Math.sqrt(bx * bx + by * by);
        bx /= len;
        by /= len;
        float tx = a.x[n] + bx * a.head * .35f, ty = a.y[n] + by * a.head * .35f, wx = tx - bx * a.head, wy = ty - by * a.head, s = a.head * .6f;
        head.rewind();
        head.moveTo(tx, ty);
        head.lineTo(wx - by * s, wy + bx * s);
        head.lineTo(wx + by * s, wy - bx * s);
        head.close();
        for (int pass = 0; pass < 2; pass++) {
            int color = pass == 0 ? 0xFFFFFFFF : BLUE;
            line.setColor(color);
            fill.setColor(color);
            line.setStrokeWidth(pass == 0 ? a.line * 1.45f : a.line);
            c.drawPath(way, line);
            c.drawCircle(a.x[0], a.y[0], a.ring, line);
            if (pass == 0) {
                line.setStrokeWidth(a.line * .45f);
                c.drawPath(head, line);
            }
            c.drawPath(head, fill);
        }
        c.restore();
    }
}
