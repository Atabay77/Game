package dama.yardimci;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.view.View;
import dama.Helper;

/** Ekrandaki küçük yuvarlak düğme: programın ne yaptığını gösterir, dokununca baştan bakar. */
final class ButtonView extends View {
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private final RectF r = new RectF();
    private int state = Helper.NO_BOARD;
    private boolean auto;

    ButtonView(Context c) { super(c); }

    void state(int s) {
        state = s;
        setContentDescription(text(s));
        invalidate();
    }

    /** Otomatik oyun açıksa köşede yeşil nokta durur. */
    void auto(boolean on) {
        auto = on;
        invalidate();
    }

    static String text(int s) {
        return s == Helper.NO_BOARD ? "Tahta aranıyor" : s == Helper.WAIT ? "Rakip bekleniyor" : s == Helper.MOVE ? "Hamle gösteriliyor" : "Oyun bitti";
    }

    @Override protected void onDraw(Canvas c) {
        float u = Math.min(getWidth(), getHeight()) / 48f; // 48 birimlik çizim
        c.save();
        c.scale(u, u);
        p.setStyle(Paint.Style.FILL);
        p.setColor(0x33000000);
        c.drawCircle(24, 25.2f, 21, p);
        p.setColor(state == Helper.MOVE ? ArrowView.BLUE : 0xFF2B211C);
        c.drawCircle(24, 24, 20.5f, p);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        p.setStrokeWidth(1.6f);
        p.setColor(0xFFFFFFFF);
        c.drawCircle(24, 24, 20, p);
        p.setStrokeWidth(3);
        if (state == Helper.NO_BOARD) { // büyüteç
            c.drawCircle(22.5f, 22.5f, 7, p);
            c.drawLine(28, 28, 33, 33, p);
        } else if (state == Helper.WAIT) { // üç nokta
            p.setStyle(Paint.Style.FILL);
            for (int i = -1; i <= 1; i++) c.drawCircle(24 + i * 8, 24, 2.6f, p);
        } else if (state == Helper.MOVE) { // ok
            c.drawLine(16.5f, 31.5f, 25, 23, p);
            path.rewind();
            path.moveTo(34, 14);
            path.lineTo(31.4f, 26.6f);
            path.lineTo(21.4f, 16.6f);
            path.close();
            p.setStyle(Paint.Style.FILL);
            c.drawPath(path, p);
        } else { // baştan
            r.set(16.5f, 16.5f, 31.5f, 31.5f);
            c.drawArc(r, -30, -285, false, p);
            path.rewind();
            path.moveTo(26.2f, 20.6f);
            path.lineTo(31.4f, 20.6f);
            path.lineTo(31.4f, 15.2f);
            c.drawPath(path, p);
        }
        if (auto) {
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xFFFFFFFF);
            c.drawCircle(39.5f, 8.5f, 7, p);
            p.setColor(0xFF2FB463);
            c.drawCircle(39.5f, 8.5f, 5.4f, p);
        }
        c.restore();
    }
}
